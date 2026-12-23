/**
 * MEDORA IMAGING PORTAL — CRITICAL FINDINGS MODULE
 * High-priority clinical safety workflow:
 * Flag Critical Finding, Notify Ordering Doctor, Notify Relevant Department,
 * Escalate, View Acknowledgement History.
 * Never auto-acknowledges after sending a notification; separates imaging notification
 * from actual / explicitly labelled simulated ordering physician acknowledgement.
 */

window.CriticalFindingsPage = (function() {
  'use strict';

  let activeTab = 'all'; // 'all' | 'pending' | 'acknowledged' | 'history'

  function render(container, params = {}) {
    if (params && params.tab) activeTab = params.tab;
    const findings = MedoraStore.getState().criticalFindings || [];
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    let filtered = findings;
    if (activeTab === 'pending') filtered = findings.filter(f => f.acknowledgementStatus !== 'Acknowledged');
    else if (activeTab === 'acknowledged') filtered = findings.filter(f => f.acknowledgementStatus === 'Acknowledged');

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Critical Findings</h1>
          <p class="page-subtitle">High-priority clinical safety alerts, urgent physician notification, escalation, and acknowledgement tracking.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.triggerAudibleCriticalChime()">
            ${ic('volume')} Test Audible Alert
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button type="button" class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-cftab="all">
          All Critical Findings <span class="tab-count">${findings.length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" data-cftab="pending">
          Pending Acknowledgement <span class="tab-count">${findings.filter(f => f.acknowledgementStatus !== 'Acknowledged').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'acknowledged' ? 'active' : ''}" data-cftab="acknowledged">
          Acknowledged <span class="tab-count">${findings.filter(f => f.acknowledgementStatus === 'Acknowledged').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-cftab="history">
          Critical Case History <span class="tab-count">${findings.length}</span>
        </button>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Examination</th>
                <th>Critical Finding</th>
                <th>Severity</th>
                <th>Ordering Doctor</th>
                <th>Notification Time</th>
                <th>Acknowledgement Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-secondary);">No critical findings in this category.</td></tr>
              ` : filtered.map(cf => {
                const pending = cf.acknowledgementStatus !== 'Acknowledged';
                return `
                  <tr style="${pending ? 'background:#FFF8F8;' : ''}">
                    <td class="text-mono semibold" style="color:${pending ? 'var(--critical)' : 'var(--text-primary)'};">${esc(cf.id)}</td>
                    <td>${MedoraComponents.renderPatientNameLink(cf.patientName, cf.patientId)}</td>
                    <td class="text-mono" style="font-size:12px;">${esc(cf.mrn)}</td>
                    <td>${esc(cf.examination)}</td>
                    <td style="max-width:240px; font-size:12px;">${esc(MedoraStore.getPatientConsentState(cf.patientId).isAuthorized ? cf.finding : 'Clinical detail restricted')}</td>
                    <td>${MedoraComponents.renderBadge(cf.severity)}</td>
                    <td>${esc(cf.orderingDoctor)}</td>
                    <td style="font-size:11.5px; white-space:nowrap;">${esc(cf.notificationTime)}</td>
                    <td>${MedoraComponents.renderBadge(cf.acknowledgementStatus)}</td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end; flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="CriticalFindingsPage.openDetailsModal('${cf.id}')">View Details</button>
                        <button class="btn btn-secondary btn-sm" onclick="CriticalFindingsPage.openHistoryModal('${cf.id}')">History</button>
                        ${pending ? `<button class="btn btn-secondary btn-sm" onclick="CriticalFindingsPage.notifyDoctor('${cf.id}')">Notify Doctor</button>
                        <button class="btn btn-secondary btn-sm" onclick="CriticalFindingsPage.notifyDepartment('${cf.id}')">Notify Department</button>
                        <button class="btn btn-outline-danger btn-sm" onclick="CriticalFindingsPage.openEscalateModal('${cf.id}')">Escalate</button>` : ''}
                      </div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    container.querySelectorAll('[data-cftab]').forEach(button => {
      button.onclick = () => render(container, { tab: button.dataset.cftab });
    });
  }

  function findAlert(id) {
    return MedoraStore.getState().criticalFindings.find(alert => alert.id === id);
  }

  function recordCommunication(alert, action) {
    const staff = MedoraStore.getStaffProfile();
    alert.history ||= [];
    alert.history.unshift({ time: MedoraStore.nowTimeStr(), actor: staff.name, action });
    MedoraStore.addAuditLog({ category: 'User Activity', activity: action, recordId: alert.id, module: 'Critical Findings', details: alert.orderId });
    MedoraStore.saveState();
    MedoraComponents.showToast(action, 'success');
    MedoraRouter.handleRouteChange();
  }

  function notifyDoctor(id) {
    const alert = findAlert(id);
    if (!alert || alert.acknowledgementStatus === 'Acknowledged') return;
    MedoraStore.sendClarificationToDoctor(alert.orderingDoctor, alert.orderId, alert.patientName,
      'Critical Alert ' + alert.id, 'Review the linked alert in the authorized clinical workflow.');
    recordCommunication(alert, 'Doctor notification recorded (demo)');
  }

  function notifyDepartment(id) {
    const alert = findAlert(id);
    if (!alert || alert.acknowledgementStatus === 'Acknowledged') return;
    MedoraStore.addNotification({ type: 'Critical Alert', title: 'Department notification recorded (demo)',
      message: alert.id + ' · ' + alert.relevantDepartment, route: 'critical-findings' });
    recordCommunication(alert, 'Department notification recorded (demo)');
  }

  function openEscalateModal(id) {
    const alert = findAlert(id);
    if (!alert || alert.acknowledgementStatus === 'Acknowledged') return;
    MedoraComponents.openModal({
      title: 'Escalate Critical Alert',
      bodyHtml: '<label class="form-label" for="escalation-reason">Operational reason</label><textarea class="form-control" id="escalation-reason"></textarea>',
      footerHtml: '<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="save-escalation">Record Escalation</button>',
      onRender: overlay => {
        overlay.querySelector('#save-escalation').onclick = () => {
          const reason = overlay.querySelector('#escalation-reason').value.trim();
          if (!reason) return MedoraComponents.showToast('Enter the escalation reason.', 'warning');
          alert.escalationReason = reason;
          MedoraComponents.closeModal();
          recordCommunication(alert, 'Escalation recorded (demo)');
        };
      }
    });
  }

  function openDetailsModal(id) {
    const alert = findAlert(id);
    if (!alert) return;
    const esc = MedoraComponents.escapeHtml;
    const findings = MedoraStore.getPatientConsentState(alert.patientId).isAuthorized ? alert.finding : 'Clinical detail restricted';
    MedoraComponents.openModal({
      title: 'Critical Alert · ' + id,
      bodyHtml: `<p>${esc(alert.patientName)} · ${esc(alert.mrn)} · ${esc(alert.orderId)}</p>
        <p>${esc(alert.examination)} · ${esc(alert.orderingDoctor)}</p>
        <p>${esc(findings)}</p>
        <p>${MedoraComponents.renderBadge(alert.acknowledgementStatus)} · ${esc(alert.acknowledgedBy || 'Awaiting physician response')}</p>
        <p>${esc(alert.acknowledgementTime || '')}</p>`
    });
  }
  function openHistoryModal(cfId) {
    const cf = (MedoraStore.getState().criticalFindings || []).find(f => f.id === cfId);
    if (!cf) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Communication & Acknowledgement History — ${cf.id}`,
      bodyHtml: `
        <div style="margin-bottom:10px;">
          <strong>Status:</strong> ${MedoraComponents.renderBadge(cf.acknowledgementStatus)}
        </div>
        ${(cf.history || []).map(h => `
          <div style="padding:10px 0; border-bottom:1px solid var(--border-light); font-size:12.5px;">
            <div class="semibold">${esc(h.action)}</div>
            <div class="text-sub">${esc(h.actor)} · ${esc(h.time)}</div>
          </div>
        `).join('')}
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  return {
    render,
    notifyDoctor,
    notifyDepartment,
    openEscalateModal,
    openDetailsModal,
    openHistoryModal
  };
})();

