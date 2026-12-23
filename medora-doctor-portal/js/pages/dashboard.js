/**
 * MEDORA DOCTOR PORTAL — CLINICAL OVERVIEW DASHBOARD
 * High-fidelity clinical command center with 10 interactive summary cards and multi-column clinical worklists.
 */

window.DashboardPage = (function() {
  'use strict';

  function render(container) {
    const facility = MedoraStore.getActiveFacility();
    const rpmEnabled = MedoraStore.isRpmEnabled();
    const metrics = MedoraStore.getSummaryMetrics();
    const appointments = MedoraStore.getAppointments().slice(0, 5);
    const alerts = MedoraStore.getAlerts().filter(a => !a.resolved).slice(0, 4);
    const rxRequests = MedoraStore.getPrescriptionRequests().slice(0, 5);
    const patients = MedoraStore.getPatients().slice(0, 5);
    const labs = MedoraStore.getLabOrders().slice(0, 4);
    const carePlans = MedoraStore.getCarePlans().slice(0, 3);

    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;

    container.innerHTML = `
      <!-- Page Header (Top-right Patient Directory & Start Consultation buttons removed per specification) -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1 class="clinical-overview-heading">${isPrivate ? 'Private Practice Overview' : 'Clinical Overview'}</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Active Workspace: <strong>${facility.name}</strong>${facility.isPrivatePractice ? ' <span class="badge badge-neutral" style="margin-left:4px;">Private Practice</span>' : ''} · ${metrics.todayAppointments} Today's Consultations · ${metrics.criticalAlerts} Unresolved Critical Alerts
          </div>
        </div>
      </div>

      <!-- Interactive Clickable Summary Cards -->
      ${isPrivate ? `
        <div class="dashboard-stats-grid">
          ${MedoraComponents.renderSummaryCard('appointments', "Today's Appointments", metrics.todayAppointments, 'Private clinic visits today', '', 'appointments')}
          ${MedoraComponents.renderSummaryCard('patients', 'Total Patients', metrics.totalPatients || 0, 'Registered private practice patients', '', 'patients')}
          ${MedoraComponents.renderSummaryCard('clock', 'Pending Consultations', metrics.pendingConsultations || 0, 'Scheduled or waiting review', 'mint-stat', 'appointments')}
          ${MedoraComponents.renderSummaryCard('check', 'Completed Consultations', metrics.completedConsultations || 0, 'Finalized clinic encounters', '', 'patients?tab=consultations')}
          ${MedoraComponents.renderSummaryCard('billing-payments', "Today's Earnings", `$${Number(metrics.todayEarnings || 0).toFixed(2)}`, 'Direct payments collected today', 'mint-stat', 'billing-payments')}
          ${MedoraComponents.renderSummaryCard('fileText', 'Pending Payments', `$${Number(metrics.pendingPaymentsAmount || 0).toFixed(2)}`, `${metrics.pendingInvoicesCount || 0} open / partial invoice(s)`, (metrics.pendingInvoicesCount || 0) > 0 ? 'alert-stat' : '', 'billing-payments?tab=pending')}
          ${MedoraComponents.renderSummaryCard('clock', 'Upcoming Follow-ups', metrics.upcomingFollowUps, 'Due patient follow-ups', '', 'patients')}
          ${MedoraComponents.renderSummaryCard('clinical-alerts', 'Critical Alerts', metrics.criticalAlerts, 'Immediate physician attention', metrics.criticalAlerts > 0 ? 'alert-stat' : '', 'clinical-alerts')}
          ${MedoraComponents.renderSummaryCard('diagnostic-orders', 'Diagnostic Reports', metrics.readyDiagnostics, 'External results & orders', '', 'diagnostic-orders')}
          ${MedoraComponents.renderSummaryCard('tasks-referrals', 'Pending Tasks', metrics.pendingTasks, 'Personal clinic actions', '', 'tasks-referrals')}
          ${rpmEnabled ? MedoraComponents.renderSummaryCard('remote-patient-monitoring', 'RPM Alerts', metrics.rpmAlerts, 'Optional RPM biometrics', metrics.rpmAlerts > 0 ? 'alert-stat' : '', 'remote-patient-monitoring') : ''}
        </div>
      ` : `
        <div class="dashboard-stats-grid">
          ${MedoraComponents.renderSummaryCard('appointments', "Today's Appointments", metrics.todayAppointments, 'Scheduled clinic encounters', '', 'appointments')}
          ${MedoraComponents.renderSummaryCard('clinical-alerts', 'Critical Alerts', metrics.criticalAlerts, 'Immediate physician attention', metrics.criticalAlerts > 0 ? 'alert-stat' : '', 'clinical-alerts')}
          ${MedoraComponents.renderSummaryCard('diagnostic-orders', 'Diagnostic Reports', metrics.readyDiagnostics, 'Ready for clinical review', '', 'diagnostic-orders')}
          ${MedoraComponents.renderSummaryCard('tasks-referrals', 'Pending Tasks', metrics.pendingTasks, 'Multidisciplinary actions', 'mint-stat', 'tasks-referrals')}
          ${MedoraComponents.renderSummaryCard('care-management', 'Care Programs', metrics.carePrograms, 'Active disease pathways', '', 'care-management')}
          ${MedoraComponents.renderSummaryCard('clock', 'Upcoming Follow-ups', metrics.upcomingFollowUps, 'Due patient follow-ups', '', 'patients')}
          ${MedoraComponents.renderSummaryCard('patients', 'Recent Patients', metrics.recentPatients, 'Encountered this week', '', 'patients')}
          ${rpmEnabled ? MedoraComponents.renderSummaryCard('remote-patient-monitoring', 'RPM Alerts', metrics.rpmAlerts, 'Biometric threshold flags', metrics.rpmAlerts > 0 ? 'alert-stat' : '', 'remote-patient-monitoring') : ''}
          ${MedoraComponents.renderSummaryCard('tasks-referrals', 'Escalated Tasks', metrics.escalatedTasks, 'High urgency escalations', metrics.escalatedTasks > 0 ? 'alert-stat' : '', 'tasks-referrals')}
          ${MedoraComponents.renderSummaryCard('appointments', 'Pending Consultations', metrics.pendingConsultationRequests, 'Awaiting physician review', 'mint-stat', 'appointments')}
        </div>
      `}

      <!-- Primary Grid: Consultations & Critical Alerts -->
      <div class="dashboard-grid" style="margin-bottom: 20px;">
        <!-- Left: Today's Scheduled Consultations -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${MedoraComponents.getIcon('appointments')} Today's Scheduled Consultations
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('appointments')">View All</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Type</th>
                  <th>Chief Complaint</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${appointments.map(apt => `
                  <tr>
                    <td class="semibold">${apt.time}</td>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(apt.patientName, null, 28)}
                        <div>
                          <div class="semibold">${apt.patientName}</div>
                          <div class="text-sub">${apt.patientId} · <span style="font-family:monospace;">${apt.mrn || ('MRN-' + (apt.patientId ? apt.patientId.replace('P-', '') : '10294'))}</span></div>
                        </div>
                      </div>
                    </td>
                    <td><span class="tag-chip">${apt.type.replace(' Consultation', '')}</span></td>
                    <td class="truncate" style="max-width:180px;" title="${apt.reason}">${apt.reason}</td>
                    <td>${MedoraComponents.renderBadge(apt.checkInStatus)}</td>
                    <td style="text-align:right;">
                      ${apt.type.includes('Video') ? `
                        <button class="btn btn-mint btn-sm" onclick="MedoraRouter.navigate('patients?tab=telemedicine&patientId=${apt.patientId}')">
                          ${MedoraComponents.getIcon('videoOn')} Join Call
                        </button>
                      ` : `
                        <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${apt.patientId}&tab=consultations')">
                          Start
                        </button>
                      `}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right: Clinical Attention Required -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${MedoraComponents.getIcon('alertTriangle')} Clinical Attention Required
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('clinical-alerts')">Alerts Desk</button>
          </div>
          <div>
            ${alerts.length === 0 ? `
              <div style="text-align:center; padding: 24px 0; color:var(--text-secondary); font-size:12.5px;">
                All patient clinical alerts acknowledged or resolved.
              </div>
            ` : alerts.map(a => `
              <div class="alert-attention-card">
                <div>
                  <div style="display:flex; align-items:center; gap:6px; margin-bottom:2px;">
                    <strong style="font-size:12.5px; color:${a.severity === 'Critical' ? 'var(--critical)' : 'var(--warning-text)'};">${a.severity.toUpperCase()}: ${a.type}</strong>
                    <span class="tag-chip" style="font-size:10px;">${a.patientId}</span>
                  </div>
                  <div style="font-size:12px; font-weight:600; color:var(--text-primary); margin-bottom:2px;">${a.patientName}</div>
                  <div style="font-size:11.5px; color:#4B5563; line-height:1.35;">${a.description}</div>
                  <div style="font-size:10.5px; color:var(--text-muted); margin-top:4px;">${a.time}</div>
                </div>
                <div>
                  ${!a.acknowledged ? `
                    <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.acknowledgeBannerAlert('${a.id}')">
                      Acknowledge
                    </button>
                  ` : `<span style="font-size:11px; color:var(--mint-text); font-weight:600;">Acknowledged</span>`}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Secondary Row: Prescription Requests & Recent Patients -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(480px, 1fr)); gap: 20px; margin-bottom: 20px;">
        <!-- Prescription Requests Section -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${MedoraComponents.getIcon('prescriptions')} Prescription Requests
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('prescriptions?tab=requests')">View All</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Requested Medication</th>
                  <th>Clinical Reason</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${rxRequests.map(req => `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(req.patientName, null, 26)}
                        <div>
                          <div class="semibold">${req.patientName}</div>
                          <div class="text-sub">${req.patientId}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="semibold">${req.requestedMedication}</div>
                      <div class="text-sub">${req.requestedDosage || 'Standard Refill'} · Req: ${req.requestDate}</div>
                    </td>
                    <td class="truncate" style="max-width:140px;" title="${req.reason}">${req.reason}</td>
                    <td>${MedoraComponents.renderBadge(req.status)}</td>
                    <td style="text-align:right;">
                      ${req.status === 'Pending Review' ? `
                        <div style="display:flex; justify-content:flex-end; gap:4px;">
                          <button class="btn btn-mint btn-sm" onclick="DashboardPage.approveRx('${req.id}')" title="Approve Refill">
                            Approve
                          </button>
                          <button class="btn btn-secondary btn-sm" onclick="DashboardPage.declineRx('${req.id}')" title="Decline">
                            Decline
                          </button>
                        </div>
                      ` : `
                        <span style="font-size:11px; color:var(--text-muted);">${req.status}</span>
                      `}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Recent Patients Directory Section -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${MedoraComponents.getIcon('patients')} Recent Patients
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients')">Patient Directory</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>MRN & Identifiers</th>
                  <th>Primary Conditions</th>
                  <th>Flags</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${patients.map(p => `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(p.name, null, 28)}
                        <div>
                          <div class="semibold">${p.name}</div>
                          <div class="text-sub">${p.age}y · ${p.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style="font-family:monospace; font-size:11.5px; font-weight:600;">${p.mrn || ('MRN-' + (p.id ? p.id.replace('P-', '') : '10294'))}</span>
                      <div class="text-sub">${p.id}</div>
                    </td>
                    <td class="truncate" style="max-width:150px;">${p.conditions[0]}</td>
                    <td>
                      ${p.flags ? p.flags.slice(0, 1).map(f => `<span class="badge ${f === 'High Risk' ? 'badge-critical' : 'badge-neutral'}">${f}</span>`).join('') : ''}
                    </td>
                    <td style="text-align:right;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${p.id}')">
                        ${MedoraComponents.getIcon('eye')} Chart
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Tertiary Row: Diagnostics & Follow-ups -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(480px, 1fr)); gap: 20px;">
        <!-- Recent Laboratory & Imaging Diagnostics -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${MedoraComponents.getIcon('diagnostic-orders')} Recent Laboratory & Imaging
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('diagnostic-orders')">View All</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Diagnostic Test / Study</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${labs.map(l => `
                  <tr>
                    <td>
                      <div class="semibold">${l.patientName}</div>
                      <div class="text-sub">${l.patientId}</div>
                    </td>
                    <td>
                      <div class="semibold">${l.tests ? l.tests[0] : (l.test || 'Diagnostic Test')}</div>
                      <div class="text-sub">${l.id} · Req: ${l.orderDate}</div>
                    </td>
                    <td><span class="tag-chip">${l.priority}</span></td>
                    <td>${MedoraComponents.renderBadge(l.status)}</td>
                    <td style="text-align:right;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openLabResultsModal('${l.id}')">
                        Results
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Upcoming Follow-ups & Care Plans -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${MedoraComponents.getIcon('care-management')} Active Care Plans & Follow-ups
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('care-management')">Care Plans</button>
          </div>
          <div>
            ${carePlans.map(cp => `
              <div style="padding: 12px 0; border-bottom: 1px solid var(--border-light);">
                <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:4px;">
                  <span class="semibold" style="font-size:13px;">${cp.patientName}</span>
                  <span class="text-sub">Next Encounter: <strong>${cp.nextFollowUp}</strong></span>
                </div>
                <div class="text-sub" style="margin-bottom:6px;">${cp.title} · ${cp.stage || 'Maintenance Phase'}</div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <div class="progress-bar-container" style="flex:1;">
                    <div class="progress-bar-fill mint" style="width: ${cp.progress}%;"></div>
                  </div>
                  <span style="font-size:11px; font-weight:600; color:var(--mint-text);">${cp.progress}%</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function approveRx(reqId) {
    MedoraStore.approvePrescriptionRequest(reqId);
    MedoraComponents.showToast('Prescription renewal authorized and transmitted to pharmacy.', 'success');
    const mainContainer = document.getElementById('page-content');
    if (mainContainer) render(mainContainer);
  }

  function declineRx(reqId) {
    MedoraComponents.openModal({
      title: 'Decline Prescription Request',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Reason for Declining <span class="required">*</span></label>
          <textarea class="form-control" id="decline-rx-reason" rows="3" placeholder="Enter clinical reason (e.g., patient requires in-person lab check before renewal)..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-decline-rx">Decline Request</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-decline-rx').onclick = () => {
          const reason = modalEl.querySelector('#decline-rx-reason').value.trim();
          if (!reason) {
            MedoraComponents.showToast('Please provide a reason for declining.', 'error');
            return;
          }
          MedoraStore.declinePrescriptionRequest(reqId, reason);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Prescription request declined.', 'info');
          const mainContainer = document.getElementById('page-content');
          if (mainContainer) render(mainContainer);
        };
      }
    });
  }

  return {
    render,
    approveRx,
    declineRx
  };
})();
