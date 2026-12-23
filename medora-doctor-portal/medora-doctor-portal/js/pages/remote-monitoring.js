/**
 * MEDORA DOCTOR PORTAL — REMOTE PATIENT MONITORING (RPM)
 */

window.RemoteMonitoringPage = (function() {
  'use strict';

  let currentTab = 'all';
  let trendTimeframe = '7d'; // 'today', '7d', '30d'

  function render(container, params) {
    if (!MedoraStore.isRpmEnabled()) {
      const facility = MedoraStore.getActiveFacility();
      container.innerHTML = `
        <div class="card" style="padding: 36px 28px; text-align:center; max-width:560px; margin:40px auto;">
          <div style="width:52px; height:52px; border-radius:50%; background:var(--bg-muted); color:var(--text-secondary); display:inline-flex; align-items:center; justify-content:center; margin-bottom:14px;">
            ${MedoraComponents.Icons.lock || MedoraComponents.Icons.alert}
          </div>
          <h2 style="margin:0 0 8px 0; font-size:18px;">Remote Patient Monitoring is not enabled for this facility.</h2>
          <p class="text-sub" style="margin:0 0 18px 0;">
            Current workspace: <strong>${facility.name}</strong>${facility.isPrivatePractice ? ' (Private Practice)' : ''}. Switch to an RPM-enabled facility (such as St. Jude Medical Center or Hope Valley Clinic) to access remote telemetry streams and enrolled RPM patients.
          </p>
          <button class="btn btn-primary" onclick="MedoraRouter.navigate('dashboard')">Return to Clinical Overview</button>
        </div>
      `;
      return;
    }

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
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom: 22px;">
        <div>
          <h1>Remote Patient Monitoring</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Ongoing RPM enrollments, manual vital readings and clinical trend surveillance for <strong>${facility.name}</strong>.
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <button class="btn btn-primary" id="btn-add-manual-reading-overview">
            ${MedoraComponents.getIcon('plus')} Add Manual Reading
          </button>
        </div>
      </div>

      <!-- Primary Entry Method Banner -->
      <div style="background:#FAFBFB; border:1px solid #DFE4E1; border-left:4px solid var(--facility-primary); border-radius:6px; padding:10px 14px; margin-bottom:18px; font-size:12px; color:var(--text-secondary);">
        <strong style="color:var(--text-primary);">Primary Monitoring Method — Manual Entry:</strong>
        Clinicians and care staff can log patient readings directly without requiring paired hardware. Architecture remains ready for future integrations (Apple Watch, Samsung Watch, Bluetooth BP monitors, and glucometers).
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
                  <td>
                    <strong>${r.condition}</strong>
                    ${(r.duration || r.frequency) ? `<div class="text-sub" style="font-size:11px; margin-top:2px;">${[r.frequency, r.duration].filter(Boolean).join(' · ')}</div>` : ''}
                  </td>
                  <td><span class="tag-chip">${r.device}</span></td>
                  <td>
                    <strong style="font-size:13px;">${r.latestReading}</strong>
                    ${r.lastReadingSource === 'Manual Entry' ? `<div style="margin-top:3px;"><span class="badge badge-neutral" style="font-size:10px;">Manual Entry</span></div>` : ''}
                  </td>
                  <td class="text-sub">
                    <div>${r.lastSync}</div>
                    ${r.lastRecordedBy ? `<div style="font-size:11px;">By ${r.lastRecordedBy}</div>` : ''}
                  </td>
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

    const addManualBtn = container.querySelector('#btn-add-manual-reading-overview');
    if (addManualBtn) {
      addManualBtn.onclick = () => openAddManualReadingModal(null, null, () => {
        renderMonitoringOverview(container);
      });
    }
  }

  function extractNumericPlotValue(historyItem) {
    if (typeof historyItem.numericValue === 'number' && !isNaN(historyItem.numericValue)) {
      return historyItem.numericValue;
    }
    const raw = String(historyItem.value || '');
    const m = raw.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  function buildTrendChartModel(rpm, timeframe) {
    const history = Array.isArray(rpm.history) ? rpm.history : [];
    const primaryType = rpm.lastReadingType || (history[0] && history[0].type) || 'Blood Pressure';
    const matchingEntries = history
      .filter(h => (h.type || '').toLowerCase() === primaryType.toLowerCase())
      .map(h => ({
        label: String(h.date || '').replace(/^\d{4}-/, ''),
        val: extractNumericPlotValue(h),
        flag: h.flag || 'Normal',
        isManual: h.source === 'Manual Entry'
      }))
      .filter(p => p.val !== null)
      .reverse();

    let points = [];
    if (timeframe === 'today') {
      points = matchingEntries.slice(-6);
    } else if (timeframe === '7d') {
      points = matchingEntries.slice(-8);
    } else {
      points = matchingEntries.slice(-10);
    }

    if (points.length === 0) {
      points = timeframe === 'today'
        ? [{ label: '06:00 AM', val: 132, flag: 'Normal', isManual: false }, { label: '09:00 AM', val: 138, flag: 'Normal', isManual: false }]
        : [{ label: 'Baseline', val: 130, flag: 'Normal', isManual: false }, { label: 'Current', val: 136, flag: 'Normal', isManual: false }];
    }

    const vals = points.map(p => p.val);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const span = Math.max(10, maxVal - minVal);

    return {
      metricLabel: primaryType,
      points: points.map(p => ({
        ...p,
        heightPct: Math.round(Math.min(100, Math.max(24, 24 + ((p.val - minVal) / span) * 68)))
      }))
    };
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

    const chartModel = buildTrendChartModel(rpm, trendTimeframe);

    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom: 16px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('remote-patient-monitoring')">
          ${MedoraComponents.getIcon('chevronLeft')} Back to RPM Overview
        </button>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" id="btn-add-manual-reading-detail">
            ${MedoraComponents.getIcon('plus')} Add Manual Reading
          </button>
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
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h2 style="font-size:17px;">${patient.name}</h2>
                <span class="tag-chip">${patient.id}</span>
                <span class="tag-chip">${patient.age}y ${patient.gender}</span>
                <span class="tag-chip">${rpm.enrollmentId || rpm.id}</span>
              </div>
              <div class="text-sub" style="margin-top:2px;">
                Condition: <strong>${rpm.condition}</strong> · Method/Device: <strong>${rpm.device}</strong>
                ${(rpm.frequency || rpm.duration) ? ` · ${[rpm.frequency, rpm.duration].filter(Boolean).join(' · ')}` : ''}
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; color:var(--text-secondary);">
              Latest Reading (${rpm.lastSync})
              ${rpm.lastReadingSource === 'Manual Entry' ? `<span class="badge badge-neutral" style="margin-left:4px; font-size:10px;">Manual Entry</span>` : ''}
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--text-primary);">${rpm.latestReading}</div>
            <div style="font-size:11.5px; font-weight:600; color:${rpm.alertStatus.toLowerCase().includes('critical') || rpm.alertStatus.toLowerCase().includes('abnormal') ? 'var(--critical)' : (rpm.alertStatus.toLowerCase().includes('elevation') || rpm.alertStatus.toLowerCase().includes('exceeded') || rpm.alertStatus.toLowerCase().includes('deviation') || rpm.alertStatus.toLowerCase().includes('fluid') ? 'var(--warning-text)' : 'var(--mint-text)')};">${rpm.alertStatus}</div>
            ${rpm.lastRecordedBy ? `<div class="text-sub" style="font-size:11px;">Recorded by: ${rpm.lastRecordedBy}</div>` : ''}
          </div>
        </div>
      </div>

      <!-- Trend Chart Card with Filters -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div class="card-title">
            ${MedoraComponents.getIcon('activity')} Physiological Trend & Monitoring Analytics
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-sm ${trendTimeframe === 'today' ? 'btn-primary' : 'btn-secondary'}" id="btn-trend-today">Today</button>
            <button class="btn btn-sm ${trendTimeframe === '7d' ? 'btn-primary' : 'btn-secondary'}" id="btn-trend-7d">Last 7 Days</button>
            <button class="btn btn-sm ${trendTimeframe === '30d' ? 'btn-primary' : 'btn-secondary'}" id="btn-trend-30d">Last 30 Days</button>
          </div>
        </div>

        <!-- Dynamic Monitoring Trend Chart -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:20px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div style="font-size:11.5px; color:var(--text-secondary);">Active Trend Metric: <strong>${chartModel.metricLabel}</strong></div>
            <div style="font-size:11px; color:var(--text-muted);">Updated automatically with Manual Entry & clinical telemetry records</div>
          </div>
          <div style="display:flex; align-items:flex-end; gap:16px; height:165px; padding:10px 0; border-bottom:1px solid #CCC; overflow-x:auto;">
            ${chartModel.points.map(p => {
              const isCritical = p.flag === 'Critical';
              const isWarning = ['High', 'Warning', 'Low'].includes(p.flag);
              const barColor = isCritical ? 'var(--critical)' : (isWarning ? 'var(--warning-text)' : 'var(--mint-text)');
              return `
                <div style="flex:1; min-width:62px; display:flex; flex-direction:column; align-items:center; height:100%; justify-content:flex-end;">
                  <span style="font-size:11px; font-weight:700; color:${isCritical ? 'var(--critical)' : 'var(--text-primary)'}; margin-bottom:4px;">${p.val}</span>
                  <div style="width:100%; max-width:34px; background:${barColor}; height:${p.heightPct}%; border-radius:4px 4px 0 0; transition:height 0.3s ease;"></div>
                  <span style="font-size:10px; color:var(--text-secondary); margin-top:6px; text-align:center; white-space:nowrap;">${p.label}</span>
                  ${p.isManual ? `<span style="font-size:9px; color:var(--facility-primary); font-weight:600;">Manual</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Reading History Table -->
        <h4 style="font-size:13px; font-weight:600; margin-bottom:8px;">RPM Reading History</h4>
        <div class="table-responsive">
          <table class="table" style="font-size:12px;">
            <thead>
              <tr>
                <th>Reading Timestamp</th>
                <th>Reading Metric</th>
                <th>Observed Value</th>
                <th>Clinical Threshold Flag</th>
                <th>Source</th>
                <th>Recorded By / Notes</th>
              </tr>
            </thead>
            <tbody>
              ${(rpm.history || []).map(h => `
                <tr>
                  <td>${h.date}</td>
                  <td><strong>${h.type}</strong></td>
                  <td style="font-weight:600; font-size:13px;">${h.value}</td>
                  <td>${MedoraComponents.renderBadge(h.flag)}</td>
                  <td>
                    ${h.source === 'Manual Entry'
                      ? `<span class="badge badge-neutral">Manual Entry</span>`
                      : `<span class="text-sub">${h.source || rpm.device}</span>`}
                  </td>
                  <td class="text-sub">
                    <div>${h.recordedBy || 'Automated Sync'}</div>
                    ${h.notes ? `<div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">Note: ${h.notes}</div>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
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

    const addManualDetailBtn = container.querySelector('#btn-add-manual-reading-detail');
    if (addManualDetailBtn) {
      addManualDetailBtn.onclick = () => openAddManualReadingModal(patientId, rpm.enrollmentId || rpm.id, () => {
        renderPatientMonitoringDetails(container, patientId);
      });
    }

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

  function openAddManualReadingModal(presetPatientId = null, presetEnrollmentId = null, onSaved = null) {
    if (!MedoraStore.isRpmEnabled()) {
      MedoraComponents.showToast('Remote Patient Monitoring is not enabled for this facility.', 'warning');
      return;
    }

    const facility = MedoraStore.getActiveFacility();
    const patients = MedoraStore.getPatients();
    const rpmRecords = MedoraStore.getRemoteMonitoring();
    const doctor = MedoraStore.getDoctorProfile();
    const defaultRecorder = `${doctor.name || 'Dr. Sarah Bennett, MD'} (${doctor.medoraId || 'MED-DOC-001'})`;

    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    const enrolledMap = {};
    rpmRecords.forEach(r => {
      if (!enrolledMap[r.patientId]) enrolledMap[r.patientId] = r;
    });

    const selectedPatientId = presetPatientId || (rpmRecords[0] && rpmRecords[0].patientId) || (patients[0] && patients[0].id) || '';

    MedoraComponents.openModal({
      title: 'Add Manual RPM Reading',
      size: 'md',
      bodyHtml: `
        <form id="manual-rpm-form" novalidate>
          <div id="rpm-man-error" style="display:none; background:#FEF2F2; color:#991B1B; border:1px solid #FCA5A5; border-radius:6px; padding:9px 12px; margin-bottom:14px; font-size:12px;"></div>

          <div style="background:#F8FAFC; border:1px solid var(--border-light); border-radius:6px; padding:8px 12px; margin-bottom:14px; font-size:11.5px; color:var(--text-secondary);">
            Active Facility: <strong>${facility.name}</strong> · Source Label: <strong>Manual Entry</strong>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient <span class="required">*</span></label>
              <select class="form-control" id="rpm-man-patient" ${presetPatientId ? 'disabled' : ''}>
                ${patients.map(p => {
                  const rpmRec = enrolledMap[p.id];
                  const label = rpmRec ? `${p.name} (${p.id} · ${rpmRec.id})` : `${p.name} (${p.id} · New Manual RPM)`;
                  return `<option value="${p.id}" ${p.id === selectedPatientId ? 'selected' : ''}>${label}</option>`;
                }).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Reading Type <span class="required">*</span></label>
              <select class="form-control" id="rpm-man-type">
                <option value="Blood Pressure">Blood Pressure (Systolic / Diastolic)</option>
                <option value="Heart Rate">Heart Rate (bpm)</option>
                <option value="Blood Glucose">Blood Glucose</option>
                <option value="Oxygen Saturation (SpO2)">Oxygen Saturation (SpO2 %)</option>
                <option value="Body Temperature">Body Temperature</option>
                <option value="Weight">Weight (kg)</option>
                <option value="Respiratory Rate">Respiratory Rate (breaths/min)</option>
              </select>
            </div>
          </div>

          <!-- Dynamic Vital Inputs (only active reading type group is visible) -->
          <div id="rpm-vital-fields" style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:12px 14px; margin-bottom:12px;">
            <div data-vital-group="Blood Pressure" style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Systolic (mmHg) <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-sbp" min="40" max="300" step="1" placeholder="e.g. 128" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Diastolic (mmHg) <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-dbp" min="20" max="200" step="1" placeholder="e.g. 82" />
              </div>
            </div>

            <div data-vital-group="Heart Rate" style="display:none;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Heart Rate (bpm) <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-hr" min="25" max="250" step="1" placeholder="e.g. 74" />
              </div>
            </div>

            <div data-vital-group="Blood Glucose" style="display:none; grid-template-columns: 2fr 1fr; gap:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Blood Glucose Reading <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-glucose" min="1" max="800" step="0.1" placeholder="e.g. 136" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Unit</label>
                <select class="form-control" id="rpm-man-glucose-unit">
                  <option value="mg/dL" selected>mg/dL</option>
                  <option value="mmol/L">mmol/L</option>
                </select>
              </div>
            </div>

            <div data-vital-group="Oxygen Saturation (SpO2)" style="display:none;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Oxygen Saturation (SpO2 %) <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-spo2" min="50" max="100" step="1" placeholder="e.g. 97" />
              </div>
            </div>

            <div data-vital-group="Body Temperature" style="display:none; grid-template-columns: 2fr 1fr; gap:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Body Temperature <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-temp" min="30" max="112" step="0.1" placeholder="e.g. 98.6 or 37.0" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Unit</label>
                <select class="form-control" id="rpm-man-temp-unit">
                  <option value="°F" selected>°F</option>
                  <option value="°C">°C</option>
                </select>
              </div>
            </div>

            <div data-vital-group="Weight" style="display:none;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Weight (kg) <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-weight" min="2" max="400" step="0.1" placeholder="e.g. 74.5" />
              </div>
            </div>

            <div data-vital-group="Respiratory Rate" style="display:none;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Respiratory Rate (breaths/min) <span class="required">*</span></label>
                <input type="number" class="form-control" id="rpm-man-rr" min="4" max="60" step="1" placeholder="e.g. 16" />
              </div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Reading Date & Time <span class="required">*</span></label>
              <input type="datetime-local" class="form-control" id="rpm-man-datetime" value="${localIso}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recorded By <span class="required">*</span></label>
              <input type="text" class="form-control" id="rpm-man-recorded-by" value="${defaultRecorder}" required />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Optional Notes</label>
            <textarea class="form-control" id="rpm-man-notes" rows="2" placeholder="Optional clinical observations, patient posture, fasting status, or home cuff notes..."></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" type="button" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" type="button" id="btn-save-manual-rpm">Save Reading</button>
      `,
      onRender: (modalEl) => {
        const typeSelect = modalEl.querySelector('#rpm-man-type');
        const groups = modalEl.querySelectorAll('[data-vital-group]');
        const errBox = modalEl.querySelector('#rpm-man-error');

        function syncVisibleFields() {
          const activeType = typeSelect.value;
          groups.forEach(g => {
            const match = g.getAttribute('data-vital-group') === activeType;
            const useGrid = match && (activeType === 'Blood Pressure' || activeType === 'Blood Glucose' || activeType === 'Body Temperature');
            g.style.display = match ? (useGrid ? 'grid' : 'block') : 'none';
          });
          if (errBox) errBox.style.display = 'none';
        }

        typeSelect.addEventListener('change', syncVisibleFields);
        syncVisibleFields();

        modalEl.querySelector('#btn-save-manual-rpm').onclick = () => {
          const patientId = modalEl.querySelector('#rpm-man-patient').value;
          const readingType = typeSelect.value;
          const dateTime = modalEl.querySelector('#rpm-man-datetime').value;
          const recordedBy = modalEl.querySelector('#rpm-man-recorded-by').value.trim();
          const notes = modalEl.querySelector('#rpm-man-notes').value.trim();

          const metrics = {};
          if (readingType === 'Blood Pressure') {
            metrics.systolic = modalEl.querySelector('#rpm-man-sbp').value;
            metrics.diastolic = modalEl.querySelector('#rpm-man-dbp').value;
          } else if (readingType === 'Heart Rate') {
            metrics.heartRate = modalEl.querySelector('#rpm-man-hr').value;
          } else if (readingType === 'Blood Glucose') {
            metrics.bloodGlucose = modalEl.querySelector('#rpm-man-glucose').value;
            metrics.glucoseUnit = modalEl.querySelector('#rpm-man-glucose-unit').value;
          } else if (readingType === 'Oxygen Saturation (SpO2)') {
            metrics.spo2 = modalEl.querySelector('#rpm-man-spo2').value;
          } else if (readingType === 'Body Temperature') {
            metrics.temperature = modalEl.querySelector('#rpm-man-temp').value;
            metrics.temperatureUnit = modalEl.querySelector('#rpm-man-temp-unit').value;
          } else if (readingType === 'Weight') {
            metrics.weightKg = modalEl.querySelector('#rpm-man-weight').value;
          } else if (readingType === 'Respiratory Rate') {
            metrics.respiratoryRate = modalEl.querySelector('#rpm-man-rr').value;
          }

          const res = MedoraStore.addManualRpmReading({
            patientId,
            enrollmentId: presetEnrollmentId || (enrolledMap[patientId] && enrolledMap[patientId].id) || null,
            readingType,
            metrics,
            dateTime,
            recordedBy,
            notes
          });

          if (!res || !res.ok) {
            errBox.textContent = (res && res.error) || 'Unable to save manual reading. Please check your entries.';
            errBox.style.display = 'block';
            return;
          }

          MedoraComponents.closeModal();
          const sevNote = res.ruleResult && res.ruleResult.severity
            ? ` · Alert rule triggered: ${res.ruleResult.alertStatus}`
            : '';
          MedoraComponents.showToast(`Manual RPM reading saved (${res.reading.value})${sevNote}`, res.ruleResult && res.ruleResult.severity ? 'warning' : 'success');

          if (typeof onSaved === 'function') {
            onSaved(res);
          } else {
            const pageContainer = document.getElementById('page-content');
            if (pageContainer) render(pageContainer);
          }
        };
      }
    });
  }

  return { render, openAddManualReadingModal };
})();
