/**
 * MEDORA DOCTOR PORTAL — CLINICAL ALERTS & ESCALATION WORKFLOW
 * Real-time clinical surveillance, multidisciplinary escalation pathways, and timeline audit.
 */

window.ClinicalAlertsPage = (function() {
  'use strict';

  let currentTab = 'all'; // 'all', 'critical', 'warning', 'escalations', 'resolved'
  let searchTerm = '';

  function render(container, params = {}) {
    if (params && params.tab) {
      currentTab = params.tab;
    }

    const facility = MedoraStore.getActiveFacility();
    const allAlerts = MedoraStore.getAlerts();
    const escalations = MedoraStore.getEscalations();

    const criticalCount = allAlerts.filter(a => a.severity === 'Critical' && !a.resolved).length;
    const warningCount = allAlerts.filter(a => a.severity === 'Warning' && !a.resolved).length;
    const resolvedCount = allAlerts.filter(a => a.resolved).length;

    let filtered = allAlerts;
    if (currentTab === 'critical') filtered = allAlerts.filter(a => a.severity === 'Critical' && !a.resolved);
    if (currentTab === 'warning') filtered = allAlerts.filter(a => a.severity === 'Warning' && !a.resolved);
    if (currentTab === 'resolved') filtered = allAlerts.filter(a => a.resolved);

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(a => 
        (a.patientName || '').toLowerCase().includes(q) ||
        (a.patientId || '').toLowerCase().includes(q) ||
        (a.type || '').toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q)
      );
    }

    container.innerHTML = `
      <!-- Header (No top stats cards per specification) -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Clinical Alerts & Escalation Desk</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Critical Laboratory Flags, Biometric Threshold Anomalies & Departmental Escalations at <strong>${facility.name}</strong>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tab-nav" style="margin-bottom: 18px;">
        <button class="tab-item ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
          All Alerts (${allAlerts.length})
        </button>
        <button class="tab-item ${currentTab === 'critical' ? 'active' : ''}" data-tab="critical">
          Critical Alerts (${criticalCount})
        </button>
        <button class="tab-item ${currentTab === 'warning' ? 'active' : ''}" data-tab="warning">
          Warnings (${warningCount})
        </button>
        <button class="tab-item ${currentTab === 'escalations' ? 'active' : ''}" data-tab="escalations">
          Escalation History (${escalations.length})
        </button>
        <button class="tab-item ${currentTab === 'resolved' ? 'active' : ''}" data-tab="resolved">
          Resolved Alerts (${resolvedCount})
        </button>
      </div>

      <!-- Search Toolbar -->
      <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="position:relative; width: 100%; max-width: 400px;">
            <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
              ${MedoraComponents.getIcon('search')}
            </span>
            <input type="text" class="form-control" id="alt-search-input" 
                   placeholder="Search alert type, patient name, description..." 
                   value="${searchTerm}" style="padding-left: 36px; height: 36px;" />
          </div>
          <div style="font-size: 12px; color: var(--text-secondary);">
            Showing <strong>${currentTab === 'escalations' ? escalations.length : filtered.length}</strong> alert records
          </div>
        </div>
      </div>

      <!-- Main Content Area -->
      ${currentTab === 'escalations' ? renderEscalationsTimeline(escalations) : renderAlertsTable(filtered)}
    `;

    attachListeners(container);
  }

  function renderAlertsTable(alerts) {
    if (alerts.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">✓</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Active Alerts</div>
          <div style="font-size: 12px;">All clinical triggers have been addressed or resolved.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Patient Details</th>
                <th>Alert Category</th>
                <th>Clinical Trigger & Description</th>
                <th>Severity</th>
                <th>Timestamp</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${alerts.map(a => `
                <tr style="${!a.acknowledged && a.severity === 'Critical' ? 'background:#FFFBFB;' : ''}">
                  <td><strong class="text-mono">${a.id}</strong></td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(a.patientName, null, 28)}
                      <div>
                        <div class="semibold">${a.patientName}</div>
                        <div class="text-sub">${a.patientId} · <span style="font-family:monospace;">${a.mrn || ('MRN-' + (a.patientId ? a.patientId.replace('P-', '') : '10294'))}</span></div>
                      </div>
                    </div>
                  </td>
                  <td><strong>${a.type}</strong></td>
                  <td style="max-width:300px; font-size:12px; line-height:1.4;">
                    ${a.description}
                  </td>
                  <td>
                    <span class="badge ${a.severity === 'Critical' ? 'badge-critical' : 'badge-warning'}">
                      <span class="badge-dot"></span>${a.severity}
                    </span>
                  </td>
                  <td style="font-size:12px; color:var(--text-secondary);">${a.time}</td>
                  <td>
                    ${a.resolved ? `<span class="badge badge-mint">Resolved</span>` : (a.status === 'Escalated' ? `<span class="badge badge-critical">Escalated</span>` : (a.acknowledged ? `<span class="badge badge-neutral">Acknowledged</span>` : `<span class="badge badge-critical">Unacknowledged</span>`))}
                  </td>
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px;">
                      ${!a.acknowledged && !a.resolved && a.status !== 'Escalated' ? `
                        <button class="btn btn-primary btn-sm" onclick="ClinicalAlertsPage.acknowledge('${a.id}')" title="Acknowledge clinical alert">
                          Acknowledge
                        </button>
                      ` : ''}
                      ${a.status === 'Escalated' ? `
                        <span style="font-size:11.5px; color:var(--critical); font-weight:600; padding:4px 8px; background:rgba(220,38,38,0.06); border-radius:4px; display:inline-flex; align-items:center; gap:4px;">
                          → Assigned: ${a.assignedRecipient ? a.assignedRecipient.split(',')[0] : 'Specialist'}
                        </span>
                      ` : ''}
                      ${!a.resolved ? `
                        <button class="btn btn-secondary btn-sm" onclick="ClinicalAlertsPage.openEscalationModal('${a.id}')" title="Escalate alert to specialist or charge nurse">
                          Escalate
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="ClinicalAlertsPage.openResolveModal('${a.id}')" title="Resolve and document clinical action">
                          Resolve
                        </button>
                      ` : `
                        <span style="font-size:11.5px; color:var(--text-muted); font-style:italic;">Resolved</span>
                      `}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderEscalationsTimeline(escalations) {
    if (escalations.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">📈</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Escalation History</div>
          <div style="font-size: 12px;">No alerts have been escalated yet.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 20px 24px;">
        <h3 style="font-size:15px; margin:0 0 16px 0;">Multi-Tier Clinical Escalation Timeline</h3>
        <div class="timeline">
          ${escalations.map(esc => {
            const alertType = esc.alertType || esc.escalationType || esc.type || esc.reason || 'Clinical Escalation';
            const recipient = esc.recipient || esc.escalatedTo || esc.assignedRecipient || 'Specialist';
            const timestamp = esc.timestamp || esc.date || 'Today';
            return `
            <div style="border-left: 2px solid var(--border-color); padding-left: 20px; margin-left: 8px; position:relative; margin-bottom: 24px;">
              <div style="position:absolute; left:-6px; top:0; width:10px; height:10px; border-radius:50%; background:${esc.priority === 'High' || esc.priority === 'Critical' ? 'var(--critical)' : 'var(--mint-text)'};"></div>
              <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:4px;">
                <span class="semibold" style="font-size:13.5px;">${alertType} — Escalated to ${recipient}</span>
                <span style="font-size:11px; color:var(--text-muted);">${timestamp}</span>
              </div>
              <div class="text-sub" style="margin-bottom:6px;">
                Patient: <strong>${esc.patientName}</strong> (${esc.patientId}) · Initiated by: <strong>${esc.escalatedBy || 'Dr. Sarah Bennett, MD'}</strong> · Priority: <span class="tag-chip">${esc.priority || 'High'}</span>
              </div>
              <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px; font-size:12px; line-height:1.45;">
                <strong style="color:var(--text-primary);">Mandatory Clinical Escalation Reason:</strong>
                <p style="margin:2px 0 0 0; color:var(--text-secondary);">${esc.reason}</p>
              </div>
            </div>
          `;}).join('')}
        </div>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });

    const searchInput = container.querySelector('#alt-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }
  }

  function acknowledge(alertId) {
    MedoraStore.acknowledgeAlert(alertId);
    MedoraComponents.showToast('Clinical alert acknowledged and recorded in audit trail.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openEscalationModal(alertId) {
    const alert = MedoraStore.getAlerts().find(a => a.id === alertId);
    if (!alert) return;
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;

    MedoraComponents.openModal({
      title: isPrivate ? 'Escalate / Refer Clinical Alert' : 'Escalate Clinical Alert',
      bodyHtml: `
        <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12px; color:#991B1B;">
          <strong>Escalating Alert:</strong> ${alert.patientName} (${alert.patientId}) — ${alert.description}
        </div>
        <form id="escalation-form">
          <div class="form-group">
            <label class="form-label">${isPrivate ? 'Authorized External Recipient / Escalation Pathway' : 'Escalate Recipient / Department'} <span class="required">*</span></label>
            <select class="form-control" id="esc-recipient" required>
              ${isPrivate ? `
                <option value="">-- Select authorized hospital ED or specialist --</option>
                <option value="St. Jude Medical Center Emergency Department">St. Jude Medical Center Emergency Department</option>
                <option value="Mercy General Hospital Emergency Department">Mercy General Hospital Emergency Department</option>
                <option value="External Specialist Consultation Desk">External Specialist Consultation Desk</option>
                <option value="Primary Physician Immediate Direct Outreach">Primary Physician Immediate Direct Outreach</option>
              ` : `
                <option value="Rapid Response Team (RRT)">Rapid Response Team (RRT - Floor 4)</option>
                <option value="Inpatient Cardiology Fellow On-Call">Inpatient Cardiology Fellow On-Call</option>
                <option value="ICU Attending Intensivist">ICU Attending Intensivist</option>
                <option value="Charge Nurse / Triage Station">Charge Nurse / Triage Station</option>
                <option value="Pathology Laboratory Medical Director">Pathology Laboratory Medical Director</option>
              `}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Escalation Urgency Level <span class="required">*</span></label>
            <select class="form-control" id="esc-priority" required>
              <option value="Stat">Stat (Immediate critical bedside response)</option>
              <option value="High" selected>High (Respond within 15 minutes)</option>
              <option value="Urgent">Urgent (Respond within 1 hour)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Mandatory Clinical Escalation Reason <span class="required">*</span></label>
            <textarea class="form-control" id="esc-reason" rows="3" 
                      placeholder="Explain the critical hemodynamic or laboratory trigger requiring urgent interdisciplinary intervention..." required></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-escalate" style="background:var(--critical); border-color:var(--critical);">Confirm Escalation</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-escalate').onclick = () => {
          const recipient = modalEl.querySelector('#esc-recipient').value;
          const priority = modalEl.querySelector('#esc-priority').value;
          const reason = modalEl.querySelector('#esc-reason').value.trim();

          if (!recipient) {
            MedoraComponents.showToast('Please choose an authorized recipient before confirming escalation.', 'error');
            return;
          }
          if (!reason) {
            MedoraComponents.showToast('Please provide an escalation reason.', 'error');
            return;
          }

          MedoraStore.addEscalation({
            alertId: alert.id,
            alertType: alert.type,
            patientName: alert.patientName,
            patientId: alert.patientId,
            recipient: recipient,
            priority: priority,
            reason: reason
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Alert escalated to ${recipient}. Priority: ${priority}.`, 'success');

          currentTab = 'escalations';
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  function openResolveModal(alertId) {
    const alert = MedoraStore.getAlerts().find(a => a.id === alertId);
    if (!alert) return;

    MedoraComponents.openModal({
      title: 'Resolve Clinical Alert',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Clinical Resolution Notes <span class="required">*</span></label>
          <textarea class="form-control" id="resolve-notes" rows="3" placeholder="Document clinical action taken, bedside review findings, and follow-up orders..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-resolve">Resolve Alert</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-resolve').onclick = () => {
          const notes = modalEl.querySelector('#resolve-notes').value.trim();
          if (!notes) {
            MedoraComponents.showToast('Resolution notes required.', 'error');
            return;
          }
          MedoraStore.resolveAlert(alertId, notes);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Alert resolved and archived.', 'success');
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  return {
    render,
    acknowledge,
    openEscalationModal,
    openResolveModal
  };
})();
