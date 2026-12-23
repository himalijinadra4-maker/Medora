/**
 * MEDORA PLATFORM SUPPORT PANEL — BACKUP & RECOVERY MONITORING (PSUP-P1-007)
 * Read-only backup monitoring, restore test logs, and recovery alerts.
 */

window.BackupRecoveryPage = (function() {
  'use strict';

  let activeTab = 'status';

  function render(container, params = {}) {
    if (params.tab) activeTab = params.tab;
    const recoveryAlerts = MedoraStore.getAlerts().filter(a => a.id === 'ALT-2001' || a.title.toLowerCase().includes('backup'));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Backup &amp; Recovery Monitoring</h1>
          <div class="text-sub" style="margin-top:4px;">Read-only monitoring of scheduled backups, restore verification tests, and recovery alerts.</div>
        </div>
        <span class="tag-chip">Read-Only · Recovery Requires Separate Authorization</span>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'status' ? 'active' : ''}" onclick="BackupRecoveryPage.setTab('status')">Backup Status</button>
        <button type="button" class="tab-btn ${activeTab === 'tests' ? 'active' : ''}" onclick="BackupRecoveryPage.setTab('tests')">Restore Tests</button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="BackupRecoveryPage.setTab('history')">Backup History</button>
        <button type="button" class="tab-btn ${activeTab === 'alerts' ? 'active' : ''}" onclick="BackupRecoveryPage.setTab('alerts')">Recovery Alerts <span class="tab-count">${recoveryAlerts.length}</span></button>
      </div>

      <div class="card">
        <div class="table-responsive">
          ${renderTab(recoveryAlerts)}
        </div>
      </div>
    `;
  }

  function renderTab(recoveryAlerts) {
    if (activeTab === 'status') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Backup Job Name</th>
              <th>Type</th>
              <th>Scheduled Time</th>
              <th>Last Successful Backup</th>
              <th>Next Scheduled</th>
              <th>Backup Size</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.BACKUP_JOBS.map(b => {
              const activeTicket = b.linkedTicket || (MedoraStore.findActiveTicketByIncident('', b.id) || {}).id || '';
              return `
              <tr>
                <td class="semibold">${b.name}</td>
                <td>${b.type}</td>
                <td>${b.schedule}</td>
                <td>${b.lastSuccess}</td>
                <td>${b.nextBackup}</td>
                <td class="text-mono">${b.size}</td>
                <td>${MedoraComponents.renderBadge(b.status)}</td>
                <td style="text-align:right; white-space:nowrap;">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="BackupRecoveryPage.openBackupDetails('${b.id}')">View Details</button>
                  ${activeTicket
                    ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${activeTicket}')">View Linked Ticket (${activeTicket})</button>`
                    : (b.status === 'Failed' ? `<button type="button" class="btn btn-primary btn-sm" onclick="BackupRecoveryPage.createTicketForBackup('${b.id}')">Create Support Ticket</button>` : '')}
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'tests') {
      return `
        <table class="table">
          <thead><tr><th>Test ID</th><th>Backup Reference</th><th>Test Date</th><th>Tested By</th><th>Recovery Duration</th><th>Test Result</th><th>Verification Notes</th></tr></thead>
          <tbody>
            ${MedoraData.RESTORE_TESTS.map(r => `
              <tr>
                <td class="text-mono semibold">${r.id}</td>
                <td class="text-mono">${r.backupRef}</td>
                <td>${r.testDate}</td>
                <td>${r.testedBy}</td>
                <td class="text-mono">${r.duration}</td>
                <td>${MedoraComponents.renderBadge(r.result)}</td>
                <td>${r.notes}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'history') {
      return `
        <table class="table">
          <thead><tr><th>Backup ID</th><th>Type</th><th>Started At</th><th>Completed At</th><th>Duration</th><th>Status</th><th>Error Details</th></tr></thead>
          <tbody>
            ${MedoraData.BACKUP_HISTORY.map(h => `
              <tr>
                <td class="text-mono semibold">${h.id}</td>
                <td>${h.type}</td>
                <td>${h.startedAt}</td>
                <td>${h.completedAt}</td>
                <td class="text-mono">${h.duration}</td>
                <td>${MedoraComponents.renderBadge(h.status)}</td>
                <td>${h.errorDetails}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    return `
      <table class="table">
        <thead><tr><th>Alert ID</th><th>Affected Backup</th><th>Failure Reason</th><th>Severity</th><th>Detected Date</th><th>Ack Status</th><th>Related Ticket</th><th style="text-align:right;">Actions</th></tr></thead>
        <tbody>
          ${recoveryAlerts.map(a => `
            <tr>
              <td class="text-mono semibold">${a.id}</td>
              <td class="semibold">${a.affectedService}</td>
              <td>${a.summary}</td>
              <td>${MedoraComponents.renderBadge(a.severity)}</td>
              <td>${a.detectedAt}</td>
              <td>${MedoraComponents.renderBadge(a.acknowledged ? 'Acknowledged' : 'Pending')}</td>
              <td class="text-mono">${a.linkedTicketId || '-'}</td>
              <td style="text-align:right; white-space:nowrap;">
                ${!a.acknowledged ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraStore.acknowledgeAlert('${a.id}'); BackupRecoveryPage.render(document.getElementById('page-content'));">Acknowledge</button>` : ''}
                ${a.linkedTicketId ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${a.linkedTicketId}')">View Ticket</button>` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function getFailureReason(b) {
    if (b.status !== 'Failed') return '';
    return b.failureReason || 'Snapshot staging volume quota exceeded (94% capacity threshold reached; exit code 28).';
  }

  function createTicketForBackup(jobId) {
    const b = MedoraData.BACKUP_JOBS.find(x => x.id === jobId);
    if (!b) return;
    TicketsPage.openCreateModal({
      title: `Backup failure: ${b.name} (${b.id})`,
      category: 'Backup & Recovery',
      priority: 'Critical',
      affectedPortal: 'All Portals / Platform-Wide',
      facilityId: 'all',
      linkedServiceId: b.id,
      description: getFailureReason(b)
    });
  }

  function openBackupDetails(jobId) {
    const b = MedoraData.BACKUP_JOBS.find(x => x.id === jobId);
    if (!b) return;
    const isFailed = b.status === 'Failed';
    const failureReason = getFailureReason(b);
    const activeTicket = b.linkedTicket || (MedoraStore.findActiveTicketByIncident('', b.id) || {}).id || '';

    MedoraComponents.openModal({
      title: `Backup Job Details — ${b.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="security-notice">
          ${MedoraComponents.getIcon('backup')}
          <div>Read-only backup monitoring record. Direct backup execution or database restoration requires separate authorization.</div>
        </div>
        <div class="detail-info-grid-4" style="margin-bottom:16px;">
          <div><div class="info-field-label">Backup Job ID</div><div class="info-field-value text-mono semibold">${b.id}</div></div>
          <div><div class="info-field-label">Backup Name</div><div class="info-field-value semibold">${b.name}</div></div>
          <div><div class="info-field-label">Backup Type</div><div class="info-field-value">${b.type}</div></div>
          <div><div class="info-field-label">Current Status</div><div class="info-field-value">${MedoraComponents.renderBadge(b.status)}</div></div>
          <div><div class="info-field-label">Scheduled Time</div><div class="info-field-value">${b.schedule}</div></div>
          <div><div class="info-field-label">Last Successful Backup</div><div class="info-field-value">${b.lastSuccess}</div></div>
          <div><div class="info-field-label">Next Scheduled Backup</div><div class="info-field-value">${b.nextBackup}</div></div>
          <div><div class="info-field-label">Backup Size</div><div class="info-field-value text-mono">${b.size}</div></div>
        </div>
        ${isFailed ? `
          <div class="security-notice security-critical" style="margin-bottom:14px;">
            ${MedoraComponents.getIcon('alertTriangle')}
            <div>
              <div class="info-field-label" style="color:var(--critical-text);">Failure Reason</div>
              <div style="margin-top:2px;">${failureReason}</div>
            </div>
          </div>
        ` : ''}
        <div style="padding-top:10px; border-top:1px solid var(--border-light);">
          <div class="info-field-label">Linked Support Ticket</div>
          <div style="margin-top:6px;">
            ${activeTicket
              ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('tickets?id=${activeTicket}')">View Linked Ticket (${activeTicket})</button>`
              : (isFailed
                ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); BackupRecoveryPage.createTicketForBackup('${b.id}')">Create Support Ticket</button>`
                : `<span class="text-sub">No active support ticket</span>`)}
          </div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  return {
    render,
    openBackupDetails,
    createTicketForBackup,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); }
  };
})();
