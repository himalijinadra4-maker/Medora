/**
 * MEDORA PLATFORM SUPPORT PANEL — INTEGRATION MONITORING MODULE (PSUP-P1-006)
 * Monitoring-only external interfaces, HL7/FHIR queue, Payment, SMS, and Email gateways.
 */

window.IntegrationMonitoringPage = (function() {
  'use strict';

  let activeTab = 'overview';

  const EXTRA_TELEMETRY = {
    'INT-01': {
      failureReason: 'TLS 1.3 handshake timeout (> 4200ms) with Quest Diagnostics LIS endpoint on HL7 ORU^R01 ingestion.',
      detailNote: 'Endpoint: lis-fhir.quest-sandbox.internal (Redacted) · Queue Depth: 3 pending messages'
    },
    'INT-02': {
      failureReason: '',
      detailNote: 'Response Time: 210 ms · Settlement TLS certificate rotated and verified (12/12 health probes passed)'
    },
    'INT-03': {
      failureReason: 'Upstream SMS carrier reporting 14% OTP delivery failures and elevated latency (> 8.5s).',
      detailNote: 'Successful: 412 · Pending: 9 · Carrier Route: US-Healthcare-OTP'
    },
    'INT-04': {
      failureReason: '',
      detailNote: 'Successful: 1,284 · Pending: 0 · SMTP/TLS relay operating within nominal latency'
    }
  };

  function render(container, params = {}) {
    if (params.tab) activeTab = params.tab;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Integration Monitoring</h1>
          <div class="text-sub" style="margin-top:4px;">Monitoring-only view of external systems, HL7/FHIR queues, payment, SMS, and email gateways.</div>
        </div>
        <span class="tag-chip">Read-Only Monitoring</span>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" onclick="IntegrationMonitoringPage.setTab('overview')">API Status</button>
        <button type="button" class="tab-btn ${activeTab === 'hl7' ? 'active' : ''}" onclick="IntegrationMonitoringPage.setTab('hl7')">HL7/FHIR Queue</button>
        <button type="button" class="tab-btn ${activeTab === 'payment' ? 'active' : ''}" onclick="IntegrationMonitoringPage.setTab('payment')">Payment Gateway</button>
        <button type="button" class="tab-btn ${activeTab === 'sms' ? 'active' : ''}" onclick="IntegrationMonitoringPage.setTab('sms')">SMS Gateway</button>
        <button type="button" class="tab-btn ${activeTab === 'email' ? 'active' : ''}" onclick="IntegrationMonitoringPage.setTab('email')">Email Gateway</button>
      </div>

      <div class="card">
        <div class="table-responsive">
          ${renderTab()}
        </div>
      </div>
    `;
  }

  function resolveTicket(id, explicitTicket) {
    const active = MedoraStore.findActiveTicketByIncident('', id);
    return explicitTicket || (active ? active.id : '');
  }

  function actionCell(tabType, id, title, status, desc, explicitTicket) {
    const ticket = resolveTicket(id, explicitTicket);
    const isHealthy = ['operational', 'processed', 'queued'].includes((status || '').toLowerCase());

    let secondBtn = '';
    if (ticket) {
      secondBtn = `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${ticket}')">View Linked Ticket (${ticket})</button>`;
    } else if (!isHealthy) {
      secondBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.openCreateModal({title:'${title.replace(/'/g, "\\'")} failure', category:'Integration Failure', priority:'High', affectedPortal:'All Portals / Platform-Wide', facilityId:'all', linkedServiceId:'${id}', description:'${desc.replace(/'/g, "\\'")}'})">Create Support Ticket</button>`;
    }

    return `
      <button type="button" class="btn btn-secondary btn-sm" onclick="IntegrationMonitoringPage.openDetailsModal('${tabType}', '${id}')">View Details</button>
      ${secondBtn}
    `;
  }

  function openDetailsModal(tabType, recordId) {
    let record = null;
    let fields = [];
    let failureReason = '';
    let detailNote = '';
    let linkedTicket = '';
    let createTitle = '';

    if (tabType === 'hl7') {
      const m = MedoraData.HL7_QUEUE.find(x => x.id === recordId);
      if (!m) return;
      record = m;
      linkedTicket = resolveTicket(m.id, m.linkedTicket);
      createTitle = `${m.id} HL7/FHIR Failure`;
      const isFail = m.status === 'Failed';
      failureReason = isFail ? m.errorSummary : '';
      detailNote = `Message ID: ${m.id} · Payload redacted per clinical privacy policy`;
      fields = [
        ['Integration Name', m.type],
        ['Connected System', `${m.source} → ${m.destination}`],
        ['Integration Type', 'HL7 v2 / FHIR Message'],
        ['Current Status', MedoraComponents.renderBadge(m.status)],
        ['Last Successful Comm', m.status === 'Processed' ? m.receivedAt : '2026-12-18 06:58 AM'],
        ['Last Health Check', m.receivedAt],
        ['Failed Requests', `<span class="text-mono">${isFail ? 1 : 0}</span>`]
      ];
    } else {
      const i = MedoraData.INTEGRATIONS.find(x => x.id === recordId);
      if (!i) return;
      record = i;
      const extra = EXTRA_TELEMETRY[i.id] || { failureReason: '', detailNote: '' };
      linkedTicket = resolveTicket(i.id, i.linkedTicket);
      createTitle = `${i.name} Integration Failure`;
      failureReason = i.status !== 'Operational' ? extra.failureReason : '';
      detailNote = extra.detailNote;
      fields = [
        ['Integration Name', i.name],
        ['Connected System', i.connectedSystem],
        ['Integration Type', i.type],
        ['Current Status', MedoraComponents.renderBadge(i.status)],
        ['Last Successful Comm', i.lastSuccess],
        ['Last Health Check', i.lastCheck],
        ['Failed Requests', `<span class="text-mono">${i.failedRequests}</span>`]
      ];
    }

    const isUnhealthy = !['operational', 'processed', 'queued'].includes((record.status || '').toLowerCase());

    MedoraComponents.openModal({
      title: `Integration Details — ${fields[0][1]}`,
      size: 'lg',
      bodyHtml: `
        <div class="security-notice">
          ${MedoraComponents.getIcon('integrations')}
          <div>Read-only integration telemetry. Configuration edits and unrestricted clinical payloads are disabled.</div>
        </div>
        <div class="detail-info-grid-4" style="margin-bottom:16px;">
          ${fields.map(([lbl, val]) => `
            <div>
              <div class="info-field-label">${lbl}</div>
              <div class="info-field-value">${val}</div>
            </div>
          `).join('')}
        </div>
        ${detailNote ? `<div class="text-sub" style="margin-bottom:14px;">${detailNote}</div>` : ''}
        ${failureReason ? `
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
            ${linkedTicket
              ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('tickets?id=${linkedTicket}')">View Linked Ticket (${linkedTicket})</button>`
              : (isUnhealthy
                ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); TicketsPage.openCreateModal({title:'${createTitle.replace(/'/g, "\\'")}', category:'Integration Failure', priority:'High', affectedPortal:'All Portals / Platform-Wide', facilityId:'all', linkedServiceId:'${recordId}', description:'${(failureReason || detailNote).replace(/'/g, "\\'")}'})">Create Support Ticket</button>`
                : `<span class="text-sub">No active support ticket</span>`)}
          </div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function renderTab() {
    if (activeTab === 'overview') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Integration Name</th>
              <th>Connected System</th>
              <th>Integration Type</th>
              <th>Status</th>
              <th>Last Successful Comm</th>
              <th>Failed Requests</th>
              <th>Last Health Check</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.INTEGRATIONS.map(i => `
              <tr>
                <td class="semibold">${i.name}</td>
                <td>${i.connectedSystem}</td>
                <td>${i.type}</td>
                <td>${MedoraComponents.renderBadge(i.status)}</td>
                <td>${i.lastSuccess}</td>
                <td class="text-mono">${i.failedRequests}</td>
                <td>${i.lastCheck}</td>
                <td style="text-align:right; white-space:nowrap;">${actionCell('overview', i.id, i.name, i.status, `${i.name} (${i.type}) status: ${i.status}, failed requests: ${i.failedRequests}.`, i.linkedTicket)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'hl7') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Message ID</th>
              <th>Message Type</th>
              <th>Source System</th>
              <th>Destination System</th>
              <th>Received Date</th>
              <th>Processing Status</th>
              <th>Error Summary (Redacted)</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.HL7_QUEUE.map(m => `
              <tr>
                <td class="text-mono semibold">${m.id}</td>
                <td class="semibold">${m.type}</td>
                <td>${m.source}</td>
                <td>${m.destination}</td>
                <td>${m.receivedAt}</td>
                <td>${MedoraComponents.renderBadge(m.status)}</td>
                <td>${m.errorSummary}</td>
                <td style="text-align:right; white-space:nowrap;">${actionCell('hl7', m.id, m.id + ' HL7/FHIR', m.status, m.errorSummary, m.linkedTicket)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'payment') {
      const p = MedoraData.INTEGRATIONS[1];
      return `
        <table class="table">
          <thead><tr><th>Gateway Name</th><th>Connection Status</th><th>Last Successful Request</th><th>Failed Requests</th><th>Response Time</th><th>Related Incident</th><th style="text-align:right;">Action</th></tr></thead>
          <tbody>
            <tr>
              <td class="semibold">${p.name}</td>
              <td>${MedoraComponents.renderBadge(p.status)}</td>
              <td>${p.lastSuccess}</td>
              <td class="text-mono">${p.failedRequests}</td>
              <td class="text-mono">210 ms</td>
              <td class="text-mono">${p.linkedTicket || '-'}</td>
              <td style="text-align:right; white-space:nowrap;">${actionCell('payment', p.id, p.name, p.status, 'MedPay Card Gateway healthy after TLS rotation.', p.linkedTicket)}</td>
            </tr>
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'sms') {
      const s = MedoraData.INTEGRATIONS[2];
      return `
        <table class="table">
          <thead><tr><th>Gateway Name</th><th>Delivery Status</th><th>Successful</th><th>Failed</th><th>Pending</th><th>Last Checked</th><th>Error Details</th><th style="text-align:right;">Action</th></tr></thead>
          <tbody>
            <tr>
              <td class="semibold">${s.name}</td>
              <td>${MedoraComponents.renderBadge(s.status)}</td>
              <td class="text-mono">412</td>
              <td class="text-mono">${s.failedRequests}</td>
              <td class="text-mono">9</td>
              <td>${s.lastCheck}</td>
              <td>Carrier OTP latency > 8.5s</td>
              <td style="text-align:right; white-space:nowrap;">${actionCell('sms', s.id, s.name, s.status, 'Twilio Healthcare SMS reporting 14 OTP delivery failures.', s.linkedTicket)}</td>
            </tr>
          </tbody>
        </table>
      `;
    }
    const em = MedoraData.INTEGRATIONS[3];
    return `
      <table class="table">
        <thead><tr><th>Gateway Name</th><th>Delivery Status</th><th>Successful</th><th>Failed</th><th>Pending</th><th>Last Checked</th><th>Error Details</th><th style="text-align:right;">Action</th></tr></thead>
        <tbody>
          <tr>
            <td class="semibold">${em.name}</td>
            <td>${MedoraComponents.renderBadge(em.status)}</td>
            <td class="text-mono">1,284</td>
            <td class="text-mono">0</td>
            <td class="text-mono">0</td>
            <td>${em.lastCheck}</td>
            <td>None</td>
            <td style="text-align:right; white-space:nowrap;">${actionCell('email', em.id, em.name, em.status, 'SendGrid Clinical Mail operating normally.', '')}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  return {
    render,
    openDetailsModal,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); }
  };
})();
