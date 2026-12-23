/**
 * MEDORA RECEPTION PORTAL — DASHBOARD / RECEPTION OVERVIEW
 * Simplified operational dashboard for receptionist workflow:
 * - 12 Clickable Stat Cards (core operations + compact priority alerts)
 * - Single unified "Today's Patient Activity" table with filtering (All, Scheduled, Walk-ins, Waiting)
 * - Inpatient Admissions Overview
 */

window.MedoraDashboardPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let activeActivityFilter = 'all'; // 'all' | 'scheduled' | 'walkin' | 'waiting'

  function render(container) {
    const store = window.MedoraStore;
    const stats = store.getDashboardStats();
    const adms = store.getFacilityAdmissions();

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Reception Overview</h1>
          <p class="page-subtitle">Manage patient arrivals, appointments, queue, and daily front-desk operations for St. Jude Medical Center.</p>
        </div>
      </div>

      <!-- Primary Operational Stat Cards (Clickable) -->
      <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); margin-bottom: 16px;">
        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#appointments'" title="View Today's Appointments">
          <div class="stat-top">
            <span class="stat-label">Today's Appointments</span>
            <div class="stat-icon-wrapper">${icons.get('appointments')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.todayAppointments}</span>
            <span class="stat-meta">${icons.get('clock')} Active schedule</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#queue?tab=walkins'" title="Open Walk-in Intake">
          <div class="stat-top">
            <span class="stat-label">Walk-in Patients</span>
            <div class="stat-icon-wrapper">${icons.get('walkins')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.walkinPatients}</span>
            <span class="stat-meta">Front-desk intake</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#queue'" title="Open Live Queue">
          <div class="stat-top">
            <span class="stat-label">Waiting Patients</span>
            <div class="stat-icon-wrapper">${icons.get('queue')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.waitingPatients}</span>
            <span class="stat-meta">In queue lounge</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#queue?tab=checkin'" title="View Checked-in Patients">
          <div class="stat-top">
            <span class="stat-label">Checked-in Patients</span>
            <div class="stat-icon-wrapper">${icons.get('check')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.checkedInPatients}</span>
            <span class="stat-meta" style="color:var(--success);">Intake confirmed</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#patients'" title="Open Patients & Registration">
          <div class="stat-top">
            <span class="stat-label">New Registrations</span>
            <div class="stat-icon-wrapper">${icons.get('registration')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.newRegistrations}</span>
            <span class="stat-meta">Master index</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#admissions'" title="Open Admissions Management">
          <div class="stat-top">
            <span class="stat-label">Admissions Today</span>
            <div class="stat-icon-wrapper">${icons.get('admissions')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.admissionsToday}</span>
            <span class="stat-meta">Bed assigned</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#admissions?tab=emergency'" title="View Emergency Admissions">
          <div class="stat-top">
            <span class="stat-label">Emergency Admissions</span>
            <div class="stat-icon-wrapper">${icons.get('alertTriangle')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value" style="color:var(--critical);">${stats.emergencyAdmissions}</span>
            <span class="stat-meta">Priority triage</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#billing?tab=pending'" title="Open Pending Billing">
          <div class="stat-top">
            <span class="stat-label">Pending Payments</span>
            <div class="stat-icon-wrapper">${icons.get('billing')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${stats.pendingPayments}</span>
            <span class="stat-meta">Invoices pending</span>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="location.hash='#messages-alerts?tab=notifications'" title="View Unread Reception Notifications">
          <div class="stat-top">
            <span class="stat-label">Notifications</span>
            <div class="stat-icon-wrapper">${icons.get('bell')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value" style="color:var(--critical);">${stats.unreadNotifications || 0}</span>
            <span class="stat-meta">Unread desk notices</span>
          </div>
        </div>
      </div>

      <!-- Priority & Operational Cards (Clickable) -->
      <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); margin-bottom: 24px;">
        <div class="stat-card" style="cursor:pointer; padding: 12px 14px; background: #FAFAFA; border: 1px solid #DDDDDD;" onclick="location.hash='#patients?filter=pending-id'" title="Review Patients with Pending ID Verification">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; font-weight:600; color:#333333;">Pending Identity Verification</span>
            <span class="badge badge-warning" style="font-size:11px;">${stats.pendingIdentityVerification}</span>
          </div>
          <div style="font-size:11px; color:#666666; margin-top:6px;">National ID / Biometric NIR review</div>
        </div>

        <div class="stat-card" style="cursor:pointer; padding: 12px 14px; background: #FAFAFA; border: 1px solid #DDDDDD;" onclick="location.hash='#patients?tab=duplicates'" title="Review Potential Duplicate Patients">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; font-weight:600; color:#333333;">Duplicate Patient Alerts</span>
            <span class="badge badge-critical" style="font-size:11px;">${stats.duplicatePatientRecords}</span>
          </div>
          <div style="font-size:11px; color:#666666; margin-top:6px;">Merge & audit duplicate profiles</div>
        </div>

        <div class="stat-card" style="cursor:pointer; padding: 12px 14px; background: #FAFAFA; border: 1px solid #DDDDDD;" onclick="location.hash='#consent-management?tab=missing'" title="Review Missing / Expired Consent Forms">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; font-weight:600; color:#333333;">Pending Consent Forms</span>
            <span class="badge badge-warning" style="font-size:11px;">${stats.missingConsentForms}</span>
          </div>
          <div style="font-size:11px; color:#666666; margin-top:6px;">Treatment & procedural consent</div>
        </div>

        <div class="stat-card" style="cursor:pointer; padding: 12px 14px; background: #FAFAFA; border: 1px solid #DDDDDD;" onclick="location.hash='#coordination?tab=referrals'" title="View Inbound Referrals Awaiting Intake">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; font-weight:600; color:#333333;">Pending Referral Appointments</span>
            <span class="badge badge-neutral" style="font-size:11px;">${stats.pendingReferralScheduling}</span>
          </div>
          <div style="font-size:11px; color:#666666; margin-top:6px;">External clinic referral letters</div>
        </div>

        <div class="stat-card" style="cursor:pointer; padding: 12px 14px; background: #FAFAFA; border: 1px solid #DDDDDD;" onclick="location.hash='#reports'" title="Open Daily Operational & Financial Reports">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; font-weight:600; color:#333333;">Daily Statistics</span>
            <span style="font-size:12px; font-weight:700; color:var(--success);">GHS ${stats.dailyCollections}</span>
          </div>
          <div style="font-size:11px; color:#666666; margin-top:6px;">Today's front-desk collections</div>
        </div>
      </div>

      <!-- Today's Patient Activity Combined Section -->
      <div class="card" style="margin-bottom: 24px;">
        <div class="card-header" style="flex-wrap: wrap; gap: 12px;">
          <div class="card-title">
            ${icons.get('appointments')}
            <span>Today's Patient Activity</span>
          </div>

          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <!-- Filter buttons -->
            <div class="btn-group" style="display:inline-flex; border:1px solid #DDDDDD; border-radius:4px; overflow:hidden;">
              <button class="btn btn-sm ${activeActivityFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" id="filter-act-all" style="border-radius:0; border:none;">
                All Patients
              </button>
              <button class="btn btn-sm ${activeActivityFilter === 'scheduled' ? 'btn-primary' : 'btn-secondary'}" id="filter-act-scheduled" style="border-radius:0; border:none; border-left:1px solid #DDDDDD;">
                Scheduled Appointments
              </button>
              <button class="btn btn-sm ${activeActivityFilter === 'walkin' ? 'btn-primary' : 'btn-secondary'}" id="filter-act-walkin" style="border-radius:0; border:none; border-left:1px solid #DDDDDD;">
                Walk-in Patients
              </button>
              <button class="btn btn-sm ${activeActivityFilter === 'waiting' ? 'btn-primary' : 'btn-secondary'}" id="filter-act-waiting" style="border-radius:0; border:none; border-left:1px solid #DDDDDD;">
                Waiting Patients
              </button>
              <button class="btn btn-sm ${activeActivityFilter === 'checkedin' ? 'btn-primary' : 'btn-secondary'}" id="filter-act-checkedin" style="border-radius:0; border:none; border-left:1px solid #DDDDDD;">
                Checked-in Patients
              </button>
            </div>

            <button class="btn btn-secondary btn-sm" id="dash-btn-call-next" title="Call Next Waiting Patient">
              ${icons.get('bell')} Call Next
            </button>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Type</th>
                <th>Time / Wait Duration</th>
                <th>Assigned Doctor & Dept</th>
                <th>Status</th>
                <th style="text-align:right;">Quick Action</th>
              </tr>
            </thead>
            <tbody id="patient-activity-tbody">
              ${renderPatientActivityRows(activeActivityFilter)}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Inpatient Admission Overview (Compact) -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            ${icons.get('admissions')}
            <span>Inpatient Admission Overview</span>
          </div>
          <div class="card-actions">
            <a href="#admissions" class="btn btn-secondary btn-sm">Manage Beds & Wards</a>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Admission ID</th>
                <th>Patient</th>
                <th>Ward / Room</th>
                <th>Bed</th>
                <th>Guardian Contact</th>
                <th>Discharge Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${renderAdmissionsRows(adms.slice(0, 4))}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;
    attachEvents(container);
  }

  function getUnifiedPatientActivity(filter) {
    const store = window.MedoraStore;
    const today = new Date().toISOString().split('T')[0];
    const appts = store.getFacilityAppointments().filter(a => a.date === today);
    const queues = store.getFacilityQueue();
    const walkins = store.getFacilityWalkins();
    const patients = store.getFacilityPatients();

    let list = [];

    // 1. Add Appointments
    appts.forEach(a => {
      list.push({
        id: a.id,
        patientId: a.patientId,
        patientName: a.patientName,
        mrn: a.mrn || 'MRN-RECORD',
        type: a.type || 'General Consultation',
        category: 'scheduled',
        timeText: a.time || 'Today',
        doctorName: a.doctorName || 'Attending Physician',
        department: a.department || 'Outpatient',
        status: a.status || 'Scheduled',
        token: null
      });
    });

    // 2. Add Queue / Walk-ins
    queues.forEach(q => {
      const isWalkin = walkins.some(w => w.token === q.token);
      // check if this patient already listed under appointment with same status
      const existing = list.find(item => item.mrn === q.mrn && item.category === 'scheduled');
      if (existing) {
        // update existing with queue status if active
        if (q.status === 'Waiting' || q.status === 'Serving') {
          existing.status = q.status === 'Serving' ? 'In Consultation' : 'Waiting';
          existing.timeText = `${existing.timeText} (${q.waitingDuration || 'Waiting'})`;
          existing.token = q.token;
        }
      } else {
        list.push({
          id: q.token,
          patientId: q.patientId,
          patientName: q.patientName,
          mrn: q.mrn || 'MRN-RECORD',
          type: isWalkin ? 'Walk-in Intake' : 'Outpatient Visit',
          category: isWalkin ? 'walkin' : 'waiting',
          timeText: q.waitingDuration || q.arrivalTime || 'Waiting',
          doctorName: q.doctorName || 'Attending Physician',
          department: q.department || 'General Practice',
          status: q.status === 'Serving' ? 'In Consultation' : q.status,
          token: q.token
        });
      }
    });

    // 3. Apply active patient consent protection & mask restricted categories (Safety Note)
    const consentRecords = store.getFacilityConsentRecords();
    list.forEach(item => {
      const patient = patients.find(p => p.id === item.patientId || p.mrn === item.mrn);
      const consent = consentRecords.find(c => c.patientId === item.patientId || c.mrn === item.mrn);
      const isRestricted = (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
                           (consent && (consent.status === 'Restricted' || consent.privacyRestricted));
      if (isRestricted) {
        item.consentRestricted = true;
      }
    });

    // Filter
    if (filter === 'scheduled') {
      list = list.filter(item => item.category === 'scheduled');
    } else if (filter === 'walkin') {
      list = list.filter(item => item.category === 'walkin' || item.type.includes('Walk-in'));
    } else if (filter === 'waiting') {
      list = list.filter(item => item.status === 'Waiting' || item.status === 'Now Serving');
    } else if (filter === 'checkedin') {
      list = list.filter(item => item.status === 'Checked-in' || item.status === 'Checked In' || item.status === 'In Consultation');
    }

    return list;
  }

  function renderPatientActivityRows(filter) {
    const list = getUnifiedPatientActivity(filter);
    if (!list.length) {
      return `<tr><td colspan="7" style="text-align:center; padding:24px; color:#666666;">No patient activity matching the selected filter.</td></tr>`;
    }

    return list.map(item => {
      const badge = getActivityStatusBadge(item.status);
      const actionBtn = getContextualAction(item);

      return `
        <tr>
          <td>
            <div style="font-weight:600; color:#111111;">
              ${components.renderPatientNameLink(item.patientName, item.patientId, item.mrn)}
              ${item.consentRestricted ? `<span class="badge badge-warning" style="font-size:10px; margin-left:6px;" title="Active patient consent restriction: sensitive categories masked"><span class="badge-dot"></span>Consent Protected</span>` : ''}
            </div>
          </td>
          <td class="text-mono" style="font-size:12px; color:#555555;">${item.mrn}</td>
          <td>
            ${item.consentRestricted ?
              `<span class="badge badge-neutral" style="font-size:11px;" title="Specific service category masked per patient consent preferences">[Restricted Service]</span>` :
              `<span class="badge badge-neutral" style="font-size:11px;">${item.type}</span>`
            }
          </td>
          <td style="white-space:nowrap; font-size:12px; color:#333333;">${item.timeText}</td>
          <td>
            <div style="font-size:12.5px; font-weight:500;">${item.doctorName}</div>
            <div style="font-size:11px; color:#777777;">${item.department}</div>
          </td>
          <td>${badge}</td>
          <td style="text-align:right; white-space:nowrap;">
            <div class="table-actions" style="justify-content:flex-end;">
              ${actionBtn}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function getActivityStatusBadge(status) {
    switch (status) {
      case 'Checked-in':
      case 'Checked In':
        return `<span class="badge badge-success"><span class="badge-dot"></span>Checked-in</span>`;
      case 'Waiting':
        return `<span class="badge badge-warning"><span class="badge-dot"></span>Waiting</span>`;
      case 'In Consultation':
      case 'Serving':
      case 'Now Serving':
        return `<span class="badge badge-success"><span class="badge-dot"></span>In Consultation</span>`;
      case 'Consultation Finished':
      case 'Ready for Check-out':
        return `<span class="badge badge-warning">Ready for Check-out</span>`;
      case 'Completed':
      case 'Completed Visit':
        return `<span class="badge badge-neutral">Completed</span>`;
      case 'Scheduled':
        return `<span class="badge badge-neutral">Scheduled</span>`;
      case 'Cancelled':
        return `<span class="badge badge-critical">Cancelled</span>`;
      default:
        return `<span class="badge badge-neutral">${status}</span>`;
    }
  }

  function getContextualAction(item) {
    const st = item.status;
    if (st === 'Scheduled' || st === 'Confirmed') {
      return `
        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCheckinModal('${item.id}')" title="Check-in Patient">
          Check-in
        </button>
      `;
    } else if (st === 'Waiting') {
      const tok = item.token || item.id;
      return `
        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.callSpecificPatient('${tok}')" title="Call Patient to Desk/Room">
          Call Patient
        </button>
      `;
    } else if (st === 'In Consultation' || st === 'Serving' || st === 'Now Serving') {
      const pid = (item.patientId || item.mrn || '').replace(/'/g, "\\'");
      const pname = (item.patientName || '').replace(/'/g, "\\'");
      return `
        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openPatientProfile('${pid}', '${pname}')" title="View In-Consultation Status">
          View Status
        </button>
      `;
    } else if (st === 'Consultation Finished' || st === 'Ready for Check-out') {
      return `
        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCheckoutModal('${item.token || item.id}')" title="Check-out Patient">
          Check-out
        </button>
      `;
    } else {
      const pid = (item.patientId || item.mrn || '').replace(/'/g, "\\'");
      const pname = (item.patientName || '').replace(/'/g, "\\'");
      return `
        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openPatientProfile('${pid}', '${pname}')" title="View Patient Details">
          View Details
        </button>
      `;
    }
  }

  function renderAdmissionsRows(records) {
    if (!records || !records.length) {
      return `<tr><td colspan="7" style="text-align:center; padding:20px; color:#666666;">No active admissions found.</td></tr>`;
    }

    return records.map(adm => `
      <tr>
        <td class="text-mono" style="font-weight:600;">${adm.id}</td>
        <td style="font-weight:600;">${components.renderPatientNameLink(adm.patientName, adm.patientId, adm.mrn)}</td>
        <td>${adm.ward} / ${adm.room}</td>
        <td><span class="badge badge-neutral" style="font-weight:700;">${adm.bed}</span></td>
        <td style="font-size:11.5px; color:#555555;">${adm.guardian}</td>
        <td><span class="badge badge-warning">${adm.dischargeCoordination}</span></td>
        <td style="text-align:right;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferBedModal('${adm.id}')">
            Transfer
          </button>
        </td>
      </tr>
    `).join('');
  }

  function attachEvents(container) {
    // Filter buttons
    const filterAll = container.querySelector('#filter-act-all');
    const filterSched = container.querySelector('#filter-act-scheduled');
    const filterWalk = container.querySelector('#filter-act-walkin');
    const filterWait = container.querySelector('#filter-act-waiting');
    const filterChecked = container.querySelector('#filter-act-checkedin');
    const tbody = container.querySelector('#patient-activity-tbody');

    function setActiveBtn(btn) {
      [filterAll, filterSched, filterWalk, filterWait, filterChecked].forEach(b => {
        if (b) {
          b.className = 'btn btn-sm btn-secondary';
        }
      });
      if (btn) btn.className = 'btn btn-sm btn-primary';
    }

    if (filterAll) {
      filterAll.onclick = () => {
        activeActivityFilter = 'all';
        setActiveBtn(filterAll);
        if (tbody) tbody.innerHTML = renderPatientActivityRows('all');
      };
    }
    if (filterSched) {
      filterSched.onclick = () => {
        activeActivityFilter = 'scheduled';
        setActiveBtn(filterSched);
        if (tbody) tbody.innerHTML = renderPatientActivityRows('scheduled');
      };
    }
    if (filterWalk) {
      filterWalk.onclick = () => {
        activeActivityFilter = 'walkin';
        setActiveBtn(filterWalk);
        if (tbody) tbody.innerHTML = renderPatientActivityRows('walkin');
      };
    }
    if (filterWait) {
      filterWait.onclick = () => {
        activeActivityFilter = 'waiting';
        setActiveBtn(filterWait);
        if (tbody) tbody.innerHTML = renderPatientActivityRows('waiting');
      };
    }
    if (filterChecked) {
      filterChecked.onclick = () => {
        activeActivityFilter = 'checkedin';
        setActiveBtn(filterChecked);
        if (tbody) tbody.innerHTML = renderPatientActivityRows('checkedin');
      };
    }

    const callNextBtn = container.querySelector('#dash-btn-call-next');
    if (callNextBtn) {
      callNextBtn.onclick = () => window.MedoraActions.handleCallNextPatient();
    }
  }

  return { render };
})();
