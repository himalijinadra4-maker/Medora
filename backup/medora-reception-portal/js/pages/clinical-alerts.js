/**
 * MEDORA RECEPTION PORTAL — CLINICAL ALERTS & RECEPTION COORDINATION MODULE
 * Reception-scoped surveillance, acknowledgement workflow, and administrative staff coordination.
 * Reception staff can View, Acknowledge, and Notify Staff — clinical resolution and clinical
 * escalation remain restricted to authorized healthcare professionals.
 */

window.MedoraClinicalAlertsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let currentTab = 'all'; // 'all' | 'critical' | 'pending' | 'acknowledged' | 'staff-notified' | 'resolved' | 'notifications'
  let searchQuery = '';
  let severityFilter = 'all';
  let typeFilter = 'all';
  let statusFilter = 'all';

  const DEPARTMENT_OPTIONS = [
    'Doctors',
    'Nursing / Triage',
    'Emergency Department',
    'Laboratory',
    'Radiology & Imaging',
    'Pharmacy',
    'Admissions',
    'Patient Administration',
    'Billing Department',
    'Specialist Referrals'
  ];

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getStatus(alert) {
    const store = window.MedoraStore;
    if (store && store.getCanonicalAlertStatus) {
      return store.getCanonicalAlertStatus(alert);
    }
    if (alert && (alert.resolved === true || alert.status === 'Resolved')) return 'Resolved';
    if (alert && (alert.staffNotified === true || alert.status === 'Staff Notified')) return 'Staff Notified';
    if (alert && (alert.acknowledged === true || alert.status === 'Acknowledged')) return 'Acknowledged';
    return 'Pending Acknowledgement';
  }

  function isRestricted(alert) {
    const store = window.MedoraStore;
    return !!(store && store.isAlertConsentRestricted && store.isAlertConsentRestricted(alert));
  }

  function getStaffDirectoryForDepartment(department) {
    const store = window.MedoraStore;
    const doctors = (store && store.getFacilityDoctors) ? store.getFacilityDoctors() : [];

    const directory = {
      'Doctors': doctors.length
        ? doctors.map(d => ({
            value: `${d.name} (${d.department})`,
            label: `${d.name} — ${d.department}${d.room ? ' · ' + d.room : ''}`
          }))
        : [
            { value: 'Dr. Sarah Bennett (General Medicine)', label: 'Dr. Sarah Bennett — General Medicine' },
            { value: 'Dr. Robert Chen (Cardiology)', label: 'Dr. Robert Chen — Cardiology' },
            { value: 'Dr. Amina Diallo (Pediatrics)', label: 'Dr. Amina Diallo — Pediatrics' },
            { value: 'Dr. Michael Taylor (Orthopedics)', label: 'Dr. Michael Taylor — Orthopedics' },
            { value: 'Dr. Emily Stone (Neurology)', label: 'Dr. Emily Stone — Neurology' }
          ],
      'Nursing / Triage': [
        { value: 'Sister Clara (Triage Nurse Lead)', label: 'Sister Clara — Triage Nurse Lead' },
        { value: 'Nurse Brenda Miller (Outpatient Clinical Nurse)', label: 'Nurse Brenda Miller — Outpatient Clinical Nurse' },
        { value: 'Staff Nurse Kofi Arthur (Intake & Triage Nursing)', label: 'Staff Nurse Kofi Arthur — Intake & Triage Nursing' }
      ],
      'Emergency Department': [
        { value: 'Emergency Triage Desk Lead (Bay 1)', label: 'Emergency Triage Desk Lead — Bay 1' },
        { value: 'Staff Nurse Kofi Arthur (Emergency Nursing Desk)', label: 'Staff Nurse Kofi Arthur — Emergency Nursing Desk' },
        { value: 'On-Call Emergency Coordinator', label: 'On-Call Emergency Coordinator — Acute Intake' }
      ],
      'Laboratory': [
        { value: 'Samuel Owusu (Chief Medical Technologist)', label: 'Samuel Owusu — Chief Medical Technologist (Central Lab)' },
        { value: 'Phlebotomy Station Coordinator (Window 1)', label: 'Phlebotomy Station Coordinator — Window 1' }
      ],
      'Radiology & Imaging': [
        { value: 'Radiology & Imaging Desk Coordinator', label: 'Radiology & Imaging Desk Coordinator' },
        { value: 'Senior Radiographer (CT & Ultrasound Suite)', label: 'Senior Radiographer — CT & Ultrasound Suite' }
      ],
      'Pharmacy': [
        { value: 'Outpatient Pharmacy Desk Lead (Counter 3)', label: 'Outpatient Pharmacy Desk Lead — Counter 3' },
        { value: 'George Lamptey (Clinical Pharmacist)', label: 'George Lamptey — Clinical Pharmacist (Inpatient Dispensary)' }
      ],
      'Admissions': [
        { value: 'Bed Management & Ward Control Lead', label: 'Bed Management & Ward Control Lead' },
        { value: 'Inpatient Admissions Coordinator (Ward C)', label: 'Inpatient Admissions Coordinator — Ward C' }
      ],
      'Patient Administration': [
        { value: 'Sister Beatrice (Reception & Access Supervisor)', label: 'Sister Beatrice — Reception & Access Supervisor' },
        { value: 'Patient Identity & Privacy Compliance Officer', label: 'Patient Identity & Privacy Compliance Officer' }
      ],
      'Billing Department': [
        { value: 'Central Cashier & Billing Officer (Window 1)', label: 'Central Cashier & Billing Officer — Window 1' },
        { value: 'Linda Osei (Billing Supervisor)', label: 'Linda Osei — Billing Supervisor' },
        { value: 'NHIS Insurance Verification Officer', label: 'NHIS Insurance Verification Officer' }
      ],
      'Specialist Referrals': [
        { value: 'Specialist Referrals Coordinator', label: 'Specialist Referrals Coordinator' },
        { value: 'Inter-Facility Transfer & Referral Desk', label: 'Inter-Facility Transfer & Referral Desk' }
      ]
    };

    return directory[department] || directory['Doctors'];
  }

  function inferDefaultDepartment(alertDept) {
    const d = (alertDept || '').toLowerCase();
    if (d.includes('emergency')) return 'Emergency Department';
    if (d.includes('triage') || d.includes('nurs')) return 'Nursing / Triage';
    if (d.includes('admission') || d.includes('ward') || d.includes('bed')) return 'Admissions';
    if (d.includes('lab')) return 'Laboratory';
    if (d.includes('radio') || d.includes('imag')) return 'Radiology & Imaging';
    if (d.includes('pharm')) return 'Pharmacy';
    if (d.includes('patient admin') || d.includes('admin') || d.includes('reception')) return 'Patient Administration';
    if (d.includes('bill') || d.includes('cashier')) return 'Billing Department';
    if (d.includes('referral') || d.includes('transfer')) return 'Specialist Referrals';
    return 'Doctors';
  }

  function renderSeverityBadge(severity) {
    if (severity === 'Critical') {
      return `<span class="badge badge-critical"><span class="badge-dot"></span>Critical</span>`;
    }
    return `<span class="badge badge-warning"><span class="badge-dot"></span>${escapeHtml(severity || 'Warning')}</span>`;
  }

  function renderStatusBadge(status) {
    if (status === 'Resolved') {
      return `<span class="badge badge-success"><span class="badge-dot"></span>Resolved</span>`;
    }
    if (status === 'Staff Notified') {
      return `<span class="badge badge-neutral ca-badge-notified"><span class="badge-dot"></span>Staff Notified</span>`;
    }
    if (status === 'Acknowledged') {
      return `<span class="badge badge-mint"><span class="badge-dot"></span>Acknowledged</span>`;
    }
    return `<span class="badge badge-warning"><span class="badge-dot"></span>Pending Ack</span>`;
  }

  function splitDateTime(timeStr) {
    if (!timeStr) return { date: '—', time: '' };
    const parts = String(timeStr).trim().split(/\s+/);
    if (parts.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(parts[0])) {
      return { date: parts[0], time: parts.slice(1).join(' ') };
    }
    return { date: timeStr, time: '' };
  }

  function getFilteredAlerts(allAlerts) {
    return allAlerts.filter(a => {
      const status = getStatus(a);

      // Tab filter
      if (currentTab === 'critical' && (a.severity !== 'Critical' || status === 'Resolved')) return false;
      if (currentTab === 'pending' && status !== 'Pending Acknowledgement') return false;
      if (currentTab === 'acknowledged' && status !== 'Acknowledged') return false;
      if (currentTab === 'staff-notified' && status !== 'Staff Notified') return false;
      if (currentTab === 'resolved' && status !== 'Resolved') return false;

      // Severity filter
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;

      // Type filter
      const alertTypeText = `${a.title || ''} ${a.type || ''}`.toLowerCase();
      if (typeFilter !== 'all' && !alertTypeText.includes(typeFilter.toLowerCase())) return false;

      // Status filter
      if (statusFilter !== 'all' && status !== statusFilter) return false;

      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        const restricted = isRestricted(a);
        const matchesName = !restricted && (a.patientName || '').toLowerCase().includes(q);
        const matchesId = !restricted && (a.patientId || '').toLowerCase().includes(q);
        const matchesMrn = !restricted && (a.mrn || '').toLowerCase().includes(q);
        const matchesTitle = (a.title || a.type || '').toLowerCase().includes(q);
        const matchesDesc = !restricted && (a.description || '').toLowerCase().includes(q);
        const matchesAlertId = (a.id || '').toLowerCase().includes(q);
        const matchesDept = (a.department || '').toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesMrn && !matchesTitle && !matchesDesc && !matchesAlertId && !matchesDept) {
          return false;
        }
      }
      return true;
    });
  }

  function getFilteredStaffNotifications(staffNotifications) {
    return staffNotifications.filter(n => {
      if (severityFilter !== 'all' && n.alertSeverity !== severityFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        const haystack = [
          n.id, n.alertId, n.alertTitle, n.patientName, n.mrn,
          n.department, n.staffMember, n.notes, n.sentBy
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  function render(container, tabParam = null) {
    if (tabParam) {
      currentTab = tabParam === 'escalations' ? 'notifications' : tabParam;
    }

    const store = window.MedoraStore;
    const allAlerts = store.getClinicalAlerts ? store.getClinicalAlerts() : [];
    const staffNotifications = store.getStaffNotifications ? store.getStaffNotifications() : [];

    const criticalCount = allAlerts.filter(a => a.severity === 'Critical' && getStatus(a) !== 'Resolved').length;
    const pendingAckCount = allAlerts.filter(a => getStatus(a) === 'Pending Acknowledgement').length;
    const ackCount = allAlerts.filter(a => getStatus(a) === 'Acknowledged').length;
    const staffNotifiedCount = allAlerts.filter(a => getStatus(a) === 'Staff Notified').length;
    const resolvedCount = allAlerts.filter(a => getStatus(a) === 'Resolved').length;

    const filteredAlerts = getFilteredAlerts(allAlerts);
    const filteredLogs = getFilteredStaffNotifications(staffNotifications);
    const visibleCount = currentTab === 'notifications' ? filteredLogs.length : filteredAlerts.length;

    container.innerHTML = `
      <div class="clinical-alerts-page">
        <!-- Page Header -->
        <div class="ca-page-header">
          <div>
            <h1 class="ca-page-title">Clinical Alerts</h1>
            <p class="ca-page-subtitle">
              Monitor priority patient alerts, acknowledge reception safety notices, and coordinate with authorized hospital staff.
            </p>
          </div>
          <div class="ca-header-actions">
            <button class="btn btn-secondary btn-sm" id="btn-refresh-alerts">
              ${icons.get('search')} Refresh Surveillance
            </button>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="tabs-header ca-tabs" id="clinical-alerts-tabs">
          <button class="tab-btn ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
            All Alerts <span class="tab-count">${allAlerts.length}</span>
          </button>
          <button class="tab-btn ${currentTab === 'critical' ? 'active' : ''}" data-tab="critical">
            Critical <span class="tab-count ca-count-critical">${criticalCount}</span>
          </button>
          <button class="tab-btn ${currentTab === 'pending' ? 'active' : ''}" data-tab="pending">
            Pending Acknowledgement <span class="tab-count">${pendingAckCount}</span>
          </button>
          <button class="tab-btn ${currentTab === 'acknowledged' ? 'active' : ''}" data-tab="acknowledged">
            Acknowledged <span class="tab-count">${ackCount}</span>
          </button>
          <button class="tab-btn ${currentTab === 'staff-notified' ? 'active' : ''}" data-tab="staff-notified">
            Staff Notified <span class="tab-count">${staffNotifiedCount}</span>
          </button>
          <button class="tab-btn ${currentTab === 'resolved' ? 'active' : ''}" data-tab="resolved">
            Resolved <span class="tab-count">${resolvedCount}</span>
          </button>
          <button class="tab-btn ${currentTab === 'notifications' ? 'active' : ''}" data-tab="notifications">
            Notification History <span class="tab-count">${staffNotifications.length}</span>
          </button>
        </div>

        <!-- Search & Filters Toolbar -->
        <div class="card ca-filter-card">
          <div class="ca-filter-row">
            <div class="ca-filter-controls">
              <div class="ca-search-wrap">
                <span class="ca-search-icon">${icons.get('search')}</span>
                <input type="text" class="form-control ca-search-input" id="alert-search-input"
                       placeholder="Search patient, MRN, alert ID or description..."
                       value="${escapeHtml(searchQuery)}" />
              </div>

              <select class="form-control ca-select" id="alert-severity-filter">
                <option value="all" ${severityFilter === 'all' ? 'selected' : ''}>All Severities</option>
                <option value="Critical" ${severityFilter === 'Critical' ? 'selected' : ''}>Critical</option>
                <option value="Warning" ${severityFilter === 'Warning' ? 'selected' : ''}>Warning</option>
              </select>

              ${currentTab !== 'notifications' ? `
                <select class="form-control ca-select ca-select-type" id="alert-type-filter">
                  <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>All Alert Types</option>
                  <option value="Emergency Intake" ${typeFilter === 'Emergency Intake' ? 'selected' : ''}>Emergency Intake</option>
                  <option value="Admission Request" ${typeFilter === 'Admission Request' ? 'selected' : ''}>Admission Request</option>
                  <option value="Identity Mismatch" ${typeFilter === 'Identity Mismatch' ? 'selected' : ''}>Identity Mismatch</option>
                  <option value="Consent" ${typeFilter === 'Consent' ? 'selected' : ''}>Missing Consent</option>
                  <option value="Triage" ${typeFilter === 'Triage' ? 'selected' : ''}>Triage Coordination</option>
                  <option value="Transfer" ${typeFilter === 'Transfer' ? 'selected' : ''}>Patient Transfer</option>
                </select>

                <select class="form-control ca-select ca-select-status" id="alert-status-filter">
                  <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                  <option value="Pending Acknowledgement" ${statusFilter === 'Pending Acknowledgement' ? 'selected' : ''}>Pending Acknowledgement</option>
                  <option value="Acknowledged" ${statusFilter === 'Acknowledged' ? 'selected' : ''}>Acknowledged</option>
                  <option value="Staff Notified" ${statusFilter === 'Staff Notified' ? 'selected' : ''}>Staff Notified</option>
                  <option value="Resolved" ${statusFilter === 'Resolved' ? 'selected' : ''}>Resolved</option>
                </select>
              ` : ''}
            </div>

            <div class="ca-record-count" id="ca-record-count">
              Showing <strong>${visibleCount}</strong> ${visibleCount === 1 ? 'record' : 'records'}
            </div>
          </div>
        </div>

        <!-- Main Content Area -->
        <div id="clinical-alerts-content-area">
          ${currentTab === 'notifications'
            ? renderStaffNotificationsTable(filteredLogs)
            : renderAlertsTable(filteredAlerts)}
        </div>
      </div>
    `;

    attachListeners(container);
  }

  function renderActionButtons(alert) {
    const status = getStatus(alert);
    const id = escapeHtml(alert.id);

    // STRICT ROLE-BASED CONDITIONAL RENDERING:
    // Resolved -> View ONLY (never Acknowledge, Notify Staff, Escalate, or Resolve)
    if (status === 'Resolved') {
      return `
        <div class="ca-actions-group">
          <button type="button" class="btn btn-secondary btn-sm ca-action-btn" onclick="window.MedoraClinicalAlertsPage.openAlertDetailsModal('${id}')" title="View Alert Details">
            View
          </button>
        </div>
      `;
    }

    // Pending Acknowledgement -> View + Acknowledge
    if (status === 'Pending Acknowledgement') {
      return `
        <div class="ca-actions-group">
          <button type="button" class="btn btn-secondary btn-sm ca-action-btn" onclick="window.MedoraClinicalAlertsPage.openAlertDetailsModal('${id}')" title="View Alert Details">
            View
          </button>
          <button type="button" class="btn btn-primary btn-sm ca-action-btn" onclick="window.MedoraClinicalAlertsPage.openAcknowledgeModal('${id}')" title="Acknowledge Alert">
            Acknowledge
          </button>
        </div>
      `;
    }

    // Acknowledged or Staff Notified -> View + Notify Staff
    return `
      <div class="ca-actions-group">
        <button type="button" class="btn btn-secondary btn-sm ca-action-btn" onclick="window.MedoraClinicalAlertsPage.openAlertDetailsModal('${id}')" title="View Alert Details">
          View
        </button>
        <button type="button" class="btn btn-primary btn-sm ca-action-btn" onclick="window.MedoraClinicalAlertsPage.openNotifyStaffModal('${id}')" title="Notify Hospital Staff for Coordination">
          Notify Staff
        </button>
      </div>
    `;
  }

  function renderAlertsTable(alerts) {
    if (!alerts || alerts.length === 0) {
      return `
        <div class="card ca-empty-state">
          <div class="ca-empty-icon">${icons.get('check')}</div>
          <div class="ca-empty-title">No Clinical Alerts Found</div>
          <div class="ca-empty-sub">No alert records match the selected tab and filter criteria.</div>
        </div>
      `;
    }

    return `
      <div class="card ca-table-card">
        <div class="table-responsive">
          <table class="table clinical-alerts-table">
            <thead>
              <tr>
                <th class="ca-col-id">Alert ID</th>
                <th class="ca-col-patient">Patient &amp; MRN</th>
                <th class="ca-col-desc">Alert Description</th>
                <th class="ca-col-severity">Severity</th>
                <th class="ca-col-dept">Dept &amp; Time</th>
                <th class="ca-col-status">Status</th>
                <th class="ca-col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${alerts.map(a => {
                const status = getStatus(a);
                const restricted = isRestricted(a);
                const isPendingCritical = a.severity === 'Critical' && status === 'Pending Acknowledgement';
                const dt = splitDateTime(a.time);
                const displayName = restricted ? 'Consent Restricted' : (a.patientName || 'Unknown Patient');
                const displayMrn = restricted ? 'MRN-RESTRICTED' : (a.mrn || a.patientId || '—');
                const displayTitle = a.title || a.type || 'Clinical Alert';
                const displayDesc = restricted
                  ? 'Clinical details restricted under active patient consent preferences.'
                  : (a.description || '');

                return `
                  <tr class="${isPendingCritical ? 'ca-row-critical-pending' : ''}">
                    <td class="ca-col-id">
                      <span class="text-mono ca-alert-id">${escapeHtml(a.id)}</span>
                    </td>
                    <td class="ca-col-patient">
                      <div class="ca-patient-cell">
                        ${components.renderAvatar(restricted ? 'CR' : a.patientName, 28)}
                        <div class="ca-patient-meta">
                          <div class="ca-patient-name" title="${escapeHtml(displayName)}">${restricted ? escapeHtml(displayName) : components.renderPatientNameLink(displayName, a.patientId, a.mrn)}</div>
                          <div class="text-mono ca-patient-mrn">${escapeHtml(displayMrn)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="ca-col-desc">
                      <div class="ca-alert-title">${escapeHtml(displayTitle)}</div>
                      <div class="ca-alert-desc">${escapeHtml(displayDesc)}</div>
                    </td>
                    <td class="ca-col-severity">${renderSeverityBadge(a.severity)}</td>
                    <td class="ca-col-dept">
                      <div class="ca-dept-text">${escapeHtml(a.department || '—')}</div>
                      <div class="ca-time-clock">${escapeHtml(dt.date)}${dt.time ? ' · ' + escapeHtml(dt.time) : ''}</div>
                    </td>
                    <td class="ca-col-status">${renderStatusBadge(status)}</td>
                    <td class="ca-col-actions">${renderActionButtons(a)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderStaffNotificationsTable(logs) {
    if (!logs || logs.length === 0) {
      return `
        <div class="card ca-empty-state">
          <div class="ca-empty-icon">${icons.get('bell')}</div>
          <div class="ca-empty-title">No Staff Notifications Logged</div>
          <div class="ca-empty-sub">Administrative coordination notices sent via Notify Staff will appear here.</div>
        </div>
      `;
    }

    return `
      <div class="card ca-table-card">
        <div class="table-responsive">
          <table class="table clinical-alerts-table ca-history-table">
            <thead>
              <tr>
                <th class="ca-col-id">Ref ID</th>
                <th class="ca-col-patient">Patient &amp; MRN</th>
                <th>Related Alert</th>
                <th>Notified Department &amp; Staff</th>
                <th class="ca-col-desc">Coordination Notes</th>
                <th>Sent By &amp; Timestamp</th>
                <th class="ca-col-status">Status</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map(n => {
                const dt = splitDateTime(n.timestamp);
                return `
                  <tr>
                    <td class="ca-col-id">
                      <span class="text-mono ca-alert-id">${escapeHtml(n.id)}</span>
                    </td>
                    <td class="ca-col-patient">
                      <div class="ca-patient-cell">
                        ${components.renderAvatar(n.patientName, 26)}
                        <div class="ca-patient-meta">
                          <div class="ca-patient-name">${components.renderPatientNameLink(n.patientName || '—', n.patientId, n.mrn)}</div>
                          <div class="text-mono ca-patient-mrn">${escapeHtml(n.mrn || n.patientId || '—')}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="text-mono ca-alert-id">${escapeHtml(n.alertId)}</div>
                      <div class="ca-alert-desc">${escapeHtml(n.alertTitle || '—')}</div>
                      <div style="margin-top:4px;">${renderSeverityBadge(n.alertSeverity)}</div>
                    </td>
                    <td>
                      <div class="ca-alert-title">${escapeHtml(n.staffMember)}</div>
                      <div class="ca-alert-desc">${escapeHtml(n.department)}</div>
                    </td>
                    <td class="ca-col-desc">
                      <div class="ca-alert-desc" style="color:var(--text-primary);">${escapeHtml(n.notes)}</div>
                    </td>
                    <td>
                      <div class="ca-dept-text" style="font-weight:500;">${escapeHtml(n.sentBy)}</div>
                      <div class="ca-time-clock">${escapeHtml(dt.date)}${dt.time ? ' · ' + escapeHtml(dt.time) : ''}</div>
                    </td>
                    <td class="ca-col-status">
                      ${renderStatusBadge(n.status === 'Resolved' ? 'Resolved' : 'Staff Notified')}
                      <div class="ca-sim-tag">Simulated Log</div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function updateTableOnly(container) {
    const store = window.MedoraStore;
    const allAlerts = store.getClinicalAlerts ? store.getClinicalAlerts() : [];
    const staffNotifications = store.getStaffNotifications ? store.getStaffNotifications() : [];
    const contentArea = container.querySelector('#clinical-alerts-content-area');
    const countEl = container.querySelector('#ca-record-count');

    if (currentTab === 'notifications') {
      const filteredLogs = getFilteredStaffNotifications(staffNotifications);
      if (contentArea) contentArea.innerHTML = renderStaffNotificationsTable(filteredLogs);
      if (countEl) countEl.innerHTML = `Showing <strong>${filteredLogs.length}</strong> ${filteredLogs.length === 1 ? 'record' : 'records'}`;
    } else {
      const filteredAlerts = getFilteredAlerts(allAlerts);
      if (contentArea) contentArea.innerHTML = renderAlertsTable(filteredAlerts);
      if (countEl) countEl.innerHTML = `Showing <strong>${filteredAlerts.length}</strong> ${filteredAlerts.length === 1 ? 'record' : 'records'}`;
    }
  }

  function attachListeners(container) {
    // Tab switching
    container.querySelectorAll('#clinical-alerts-tabs .tab-btn').forEach(btn => {
      btn.onclick = (e) => {
        currentTab = e.currentTarget.getAttribute('data-tab');
        render(container);
      };
    });

    // Search input (updates table without destroying input focus)
    const searchInput = container.querySelector('#alert-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        updateTableOnly(container);
      };
    }

    // Filter selectors
    const sevSelect = container.querySelector('#alert-severity-filter');
    if (sevSelect) {
      sevSelect.onchange = (e) => {
        severityFilter = e.target.value;
        updateTableOnly(container);
      };
    }

    const typeSelect = container.querySelector('#alert-type-filter');
    if (typeSelect) {
      typeSelect.onchange = (e) => {
        typeFilter = e.target.value;
        updateTableOnly(container);
      };
    }

    const statSelect = container.querySelector('#alert-status-filter');
    if (statSelect) {
      statSelect.onchange = (e) => {
        statusFilter = e.target.value;
        updateTableOnly(container);
      };
    }

    // Refresh button
    const refreshBtn = container.querySelector('#btn-refresh-alerts');
    if (refreshBtn) {
      refreshBtn.onclick = () => {
        components.showToast('Clinical surveillance feed refreshed.', 'info');
        render(container);
      };
    }
  }

  // --- 2. ACKNOWLEDGE CONFIRMATION MODAL ---
  function openAcknowledgeModal(alertId) {
    const store = window.MedoraStore;
    const alerts = store.getClinicalAlerts ? store.getClinicalAlerts() : [];
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return;

    const status = getStatus(alert);
    if (status === 'Resolved') {
      components.showToast(`Alert ${alert.id} is already clinically resolved.`, 'info');
      return;
    }
    if (status !== 'Pending Acknowledgement') {
      components.showToast(`Alert ${alert.id} has already been acknowledged.`, 'info');
      return;
    }

    const restricted = isRestricted(alert);
    const displayName = restricted ? '[Consent Restricted Patient]' : alert.patientName;
    const displayMrn = restricted ? 'MRN-RESTRICTED' : (alert.mrn || alert.patientId);
    const displayDesc = restricted
      ? 'Detailed clinical description is masked per active patient consent restrictions.'
      : alert.description;
    const receptionist = store.getState().receptionist || { name: 'Receptionist', staffId: '' };

    components.showModal({
      title: `Confirm Alert Acknowledgement — ${escapeHtml(alert.id)}`,
      bodyHtml: `
        <div class="ca-modal-stack">
          <div class="ca-modal-summary">
            <div class="ca-modal-summary-top">
              <div>
                <div class="ca-modal-summary-title">${escapeHtml(alert.title || alert.type)}</div>
                <div class="ca-modal-summary-sub">
                  <strong>${escapeHtml(displayName)}</strong> · <span class="text-mono">${escapeHtml(displayMrn)}</span>
                </div>
              </div>
              ${renderSeverityBadge(alert.severity)}
            </div>
            <div class="ca-modal-summary-desc">${escapeHtml(displayDesc)}</div>
            <div class="ca-modal-meta-inline">
              <span><strong>Alert ID:</strong> <span class="text-mono">${escapeHtml(alert.id)}</span></span>
              <span><strong>Department:</strong> ${escapeHtml(alert.department)}</span>
              <span><strong>Generated:</strong> ${escapeHtml(alert.time)}</span>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ack-alert-note">Acknowledgement Note (Optional)</label>
            <textarea class="form-control" id="ack-alert-note" rows="3"
                      placeholder="Add optional reception desk intake or handoff note..."></textarea>
          </div>

          <div class="ca-scope-notice">
            <strong>Reception Acknowledgement Policy:</strong> Confirming records your identity
            (<strong>${escapeHtml(receptionist.name)} · ${escapeHtml(receptionist.staffId)}</strong>) and timestamp.
            Acknowledging an alert does <strong>not</strong> resolve it — clinical alerts remain open until resolved by an authorized healthcare professional.
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-ack-alert">Confirm Acknowledgement</button>
      `
    });

    const confirmBtn = document.getElementById('btn-confirm-ack-alert');
    if (confirmBtn) {
      confirmBtn.onclick = () => {
        const noteEl = document.getElementById('ack-alert-note');
        const note = noteEl ? noteEl.value.trim() : '';
        const res = store.acknowledgeClinicalAlert(alert.id, note);
        components.closeModal();

        if (res && res.duplicate) {
          components.showToast(`Alert ${alert.id} was already acknowledged.`, 'info');
          return;
        }
        if (res && res.alert) {
          components.showToast(
            `Alert ${alert.id} acknowledged. Use "Notify Staff" to coordinate with clinical teams.`,
            'success'
          );
        }
      };
    }
  }

  // --- 3. NOTIFY STAFF MODAL (Administrative Coordination) ---
  function openNotifyStaffModal(alertId) {
    const store = window.MedoraStore;
    const alerts = store.getClinicalAlerts ? store.getClinicalAlerts() : [];
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return;

    const status = getStatus(alert);
    if (status === 'Resolved') {
      components.showToast(`Alert ${alert.id} is already resolved and cannot be modified.`, 'info');
      return;
    }
    if (status === 'Pending Acknowledgement') {
      components.showToast(`Please acknowledge alert ${alert.id} before notifying staff.`, 'warning');
      return;
    }

    const restricted = isRestricted(alert);
    const displayName = restricted ? '[Consent Restricted Patient]' : alert.patientName;
    const displayMrn = restricted ? 'MRN-RESTRICTED' : (alert.mrn || alert.patientId);
    const defaultDept = inferDefaultDepartment(alert.department);

    components.showModal({
      title: `Notify Staff — Administrative Coordination`,
      sizeClass: 'modal-lg',
      bodyHtml: `
        <form id="notify-staff-form" class="ca-modal-stack" novalidate>
          <!-- Auto-populated Read-Only Alert Context -->
          <div class="ca-readonly-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient Name</label>
              <input type="text" class="form-control ca-readonly-input" value="${escapeHtml(displayName)}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient MRN</label>
              <input type="text" class="form-control text-mono ca-readonly-input" value="${escapeHtml(displayMrn)}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Alert ID</label>
              <input type="text" class="form-control text-mono ca-readonly-input" value="${escapeHtml(alert.id)}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Alert Severity (Read-Only)</label>
              <div class="ca-readonly-severity">
                ${renderSeverityBadge(alert.severity)}
                <span class="ca-readonly-hint">Controlled by clinical system</span>
              </div>
            </div>
            <div class="form-group ca-span-2" style="margin-bottom:0;">
              <label class="form-label">Alert Title</label>
              <input type="text" class="form-control ca-readonly-input" value="${escapeHtml(alert.title || alert.type)}" readonly />
            </div>
          </div>

          <!-- Department & Filtered Staff Selection -->
          <div class="ca-form-two-col">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="notify-staff-dept">Select Department <span class="ca-req">*</span></label>
              <select class="form-control" id="notify-staff-dept" required>
                ${DEPARTMENT_OPTIONS.map(dept => `
                  <option value="${escapeHtml(dept)}" ${dept === defaultDept ? 'selected' : ''}>${escapeHtml(dept)}</option>
                `).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="notify-staff-member">Select Staff Member <span class="ca-req">*</span></label>
              <select class="form-control" id="notify-staff-member" required></select>
            </div>
          </div>

          <!-- Required Coordination Notes -->
          <div class="form-group" id="notify-notes-group" style="margin-bottom:0;">
            <label class="form-label" for="notify-staff-notes">Coordination Notes <span class="ca-req">*</span></label>
            <textarea class="form-control" id="notify-staff-notes" rows="3" required
                      placeholder="Provide front-desk location, waiting status, intake readiness, or administrative coordination instructions..."></textarea>
            <div class="ca-field-error" id="notify-notes-error" style="display:none;">
              Please enter coordination notes before sending the notification.
            </div>
          </div>

          <!-- Simulation & Scope Notice -->
          <div class="ca-scope-notice">
            <strong>Simulated Demo Coordination:</strong> Submitting logs this administrative notification locally in MEDORA and syncs it with Messages &amp; Alerts.
            No external hospital communication is transmitted, and the original clinical severity and unresolved alert status remain unchanged.
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-send-staff-notification">Send Notification</button>
      `
    });

    const deptSelect = document.getElementById('notify-staff-dept');
    const staffSelect = document.getElementById('notify-staff-member');
    const notesInput = document.getElementById('notify-staff-notes');
    const notesError = document.getElementById('notify-notes-error');
    const notesGroup = document.getElementById('notify-notes-group');

    function populateStaffDropdown() {
      if (!deptSelect || !staffSelect) return;
      const list = getStaffDirectoryForDepartment(deptSelect.value);
      staffSelect.innerHTML = list.map(item => `
        <option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>
      `).join('');
    }

    if (deptSelect) {
      deptSelect.onchange = populateStaffDropdown;
      populateStaffDropdown();
    }

    if (notesInput) {
      notesInput.oninput = () => {
        if (notesInput.value.trim()) {
          if (notesError) notesError.style.display = 'none';
          if (notesGroup) notesGroup.classList.remove('has-error');
        }
      };
    }

    const sendBtn = document.getElementById('btn-send-staff-notification');
    if (sendBtn) {
      sendBtn.onclick = () => {
        const department = deptSelect ? deptSelect.value : '';
        const staffMember = staffSelect ? staffSelect.value : '';
        const notes = notesInput ? notesInput.value.trim() : '';

        if (!notes) {
          if (notesError) notesError.style.display = 'block';
          if (notesGroup) notesGroup.classList.add('has-error');
          if (notesInput) notesInput.focus();
          components.showToast('Coordination notes are required to notify staff.', 'warning');
          return;
        }

        const result = store.notifyStaffForClinicalAlert(alert.id, {
          department,
          staffMember,
          notes
        });

        if (result && result.record) {
          components.closeModal();
          components.showToast(
            `Simulated notification logged for ${staffMember} (${department}) and synced to Messages & Alerts.`,
            'success'
          );
        } else {
          components.showToast((result && result.error) || 'Unable to log staff notification.', 'warning');
        }
      };
    }
  }

  // --- 5. VIEW ALERT DETAILS MODAL ---
  function openAlertDetailsModal(alertId) {
    const store = window.MedoraStore;
    const alerts = store.getClinicalAlerts ? store.getClinicalAlerts() : [];
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return;

    const status = getStatus(alert);
    const restricted = isRestricted(alert);
    const displayName = restricted ? '[Consent Restricted Patient]' : alert.patientName;
    const displayMrn = restricted ? 'MRN-RESTRICTED' : (alert.mrn || alert.patientId);
    const displayDesc = restricted
      ? 'Clinical details are hidden in accordance with active patient consent restrictions.'
      : alert.description;

    const history = Array.isArray(alert.staffNotifications) ? alert.staffNotifications : [];
    const id = escapeHtml(alert.id);

    let footerActions = `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`;
    if (status === 'Pending Acknowledgement') {
      footerActions += `
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraClinicalAlertsPage.openAcknowledgeModal('${id}');">
          Acknowledge
        </button>
      `;
    } else if (status === 'Acknowledged' || status === 'Staff Notified') {
      footerActions += `
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraClinicalAlertsPage.openNotifyStaffModal('${id}');">
          Notify Staff
        </button>
      `;
    }
    // Resolved alerts intentionally show Close ONLY.

    components.showModal({
      title: `Alert Details — ${escapeHtml(alert.id)}`,
      sizeClass: 'modal-lg',
      bodyHtml: `
        <div class="ca-modal-stack">
          ${restricted ? `
            <div class="ca-consent-banner">
              ${icons.get('shieldCheck')}
              <span><strong>Patient Consent Restriction Active:</strong> Restricted patient identifiers and clinical details are masked for Reception staff.</span>
            </div>
          ` : ''}

          <!-- Header Summary -->
          <div class="ca-detail-header">
            <div>
              <div class="ca-detail-title">${escapeHtml(alert.title || alert.type)}</div>
              <div class="ca-detail-sub">
                Alert ID: <strong class="text-mono">${escapeHtml(alert.id)}</strong> · Generated: ${escapeHtml(alert.time)}
              </div>
            </div>
            <div class="ca-detail-badges">
              ${renderSeverityBadge(alert.severity)}
              ${renderStatusBadge(status)}
            </div>
          </div>

          <!-- Permitted Core Metadata Grid -->
          <div class="ca-detail-grid">
            <div class="ca-detail-item">
              <div class="ca-detail-label">Patient Name</div>
              <div class="ca-detail-value">${escapeHtml(displayName)}</div>
            </div>
            <div class="ca-detail-item">
              <div class="ca-detail-label">Patient MRN</div>
              <div class="ca-detail-value text-mono">${escapeHtml(displayMrn)}</div>
            </div>
            <div class="ca-detail-item">
              <div class="ca-detail-label">Responsible Department</div>
              <div class="ca-detail-value">${escapeHtml(alert.department || '—')}</div>
            </div>
            <div class="ca-detail-item">
              <div class="ca-detail-label">Current Alert Status</div>
              <div class="ca-detail-value">${escapeHtml(status)}</div>
            </div>
            <div class="ca-detail-item">
              <div class="ca-detail-label">Acknowledged By</div>
              <div class="ca-detail-value">${alert.acknowledgedBy ? escapeHtml(alert.acknowledgedBy) : '<span class="text-muted">Pending Acknowledgement</span>'}</div>
            </div>
            <div class="ca-detail-item">
              <div class="ca-detail-label">Acknowledgement Date &amp; Time</div>
              <div class="ca-detail-value">${alert.acknowledgedAt ? escapeHtml(alert.acknowledgedAt) : '<span class="text-muted">—</span>'}</div>
            </div>
          </div>

          <!-- Alert Description -->
          <div class="ca-detail-section">
            <div class="ca-detail-section-title">Alert Description</div>
            <div class="ca-detail-body-text">${escapeHtml(displayDesc)}</div>
            ${alert.acknowledgementNote ? `
              <div class="ca-ack-note-box">
                <strong>Acknowledgement Note:</strong> ${escapeHtml(alert.acknowledgementNote)}
              </div>
            ` : ''}
          </div>

          <!-- Staff Notification History & Coordination Notes -->
          <div class="ca-detail-section">
            <div class="ca-detail-section-title">
              Staff Notification History &amp; Coordination Notes (${history.length})
            </div>
            ${history.length === 0 ? `
              <div class="ca-detail-empty">No staff coordination notifications have been sent for this alert.</div>
            ` : `
              <div class="ca-history-list">
                ${history.map(item => `
                  <div class="ca-history-item">
                    <div class="ca-history-item-head">
                      <div>
                        <strong>${escapeHtml(item.staffMember)}</strong>
                        <span class="ca-history-dept">· ${escapeHtml(item.department)}</span>
                      </div>
                      <span class="ca-history-time">${escapeHtml(item.timestamp)}</span>
                    </div>
                    <div class="ca-history-notes">${escapeHtml(item.notes)}</div>
                    <div class="ca-history-footer">
                      <span>Sent by: ${escapeHtml(item.sentBy)}</span>
                      <span class="ca-sim-pill">Simulated Demo Record</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <!-- Clinical Resolution Information -->
          <div class="ca-detail-section">
            <div class="ca-detail-section-title">Clinical Resolution Status</div>
            ${status === 'Resolved' ? `
              <div class="ca-detail-grid" style="margin-bottom:${alert.resolutionNotes ? '10px' : '0'};">
                <div class="ca-detail-item">
                  <div class="ca-detail-label">Resolved By</div>
                  <div class="ca-detail-value">${escapeHtml(alert.resolvedBy || 'Authorized Clinical Professional')}</div>
                </div>
                <div class="ca-detail-item">
                  <div class="ca-detail-label">Resolution Date &amp; Time</div>
                  <div class="ca-detail-value">${escapeHtml(alert.resolvedAt || '—')}</div>
                </div>
              </div>
              ${alert.resolutionNotes && !restricted ? `
                <div class="ca-detail-body-text">${escapeHtml(alert.resolutionNotes)}</div>
              ` : ''}
            ` : `
              <div class="ca-detail-empty">
                Unresolved — Clinical resolution is restricted to authorized healthcare professionals.
              </div>
            `}
          </div>

          <!-- Role Permission & Privacy Notice -->
          <div class="ca-scope-notice">
            <strong>Reception Access Scope:</strong> Detailed clinical findings, diagnostic results, physician orders, and clinical resolution controls are restricted for reception staff in accordance with role permissions and patient consent policies.
          </div>
        </div>
      `,
      footerHtml: footerActions
    });
  }

  return {
    render,
    openAcknowledgeModal,
    openNotifyStaffModal,
    openAlertDetailsModal
  };
})();
