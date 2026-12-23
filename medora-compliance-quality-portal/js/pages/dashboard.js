/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — DASHBOARD (CQO-P1-002)
 */
window.DashboardPage = (function() {
  'use strict';

  function render(container) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();
    const m = S.getDashboardMetrics();

    // Build Operational Items Requiring Attention from live records
    const attentionItems = [];
    state.fraudFlags.filter(f => f.facilityId === facility.id && !['Resolved', 'Dismissed — No Violation Found'].includes(f.status)).forEach(f => {
      attentionItems.push({
        category: 'Billing Fraud',
        refId: f.id,
        description: f.summary,
        priority: f.priority,
        dueDate: f.detectedDate.slice(0, 10),
        status: f.status,
        route: 'fraud',
        param: { highlightId: f.id }
      });
    });
    state.capas.filter(c => c.facilityId === facility.id && (c.status === 'Overdue' || c.status === 'Pending Verification')).forEach(c => {
      attentionItems.push({
        category: 'CAPA',
        refId: c.id,
        description: c.title,
        priority: c.priority,
        dueDate: c.dueDate,
        status: c.status,
        route: 'incidents-capa',
        param: { tab: 'capa', highlightId: c.id }
      });
    });
    state.sopAcknowledgments.filter(a => a.facilityId === facility.id && a.status === 'Pending').slice(0, 2).forEach(a => {
      attentionItems.push({
        category: 'SOP Acknowledgment',
        refId: a.sopId,
        description: `Unacknowledged ${a.version}: ${a.sopTitle} (${a.staffName})`,
        priority: 'Medium',
        dueDate: a.dueDate,
        status: a.status,
        route: 'sops',
        param: { tab: 'acknowledgments', highlightId: a.sopId }
      });
    });
    state.suspiciousAccessReports.filter(r => r.facilityId === facility.id && !r.status.startsWith('Closed')).forEach(r => {
      attentionItems.push({
        category: 'Patient Data Access',
        refId: r.id,
        description: r.reportedReason,
        priority: r.priority,
        dueDate: r.reportedDate,
        status: r.status,
        route: 'patient-access',
        param: { tab: 'suspicious', highlightId: r.id }
      });
    });
    state.accreditations.filter(a => a.facilityId === facility.id && a.status !== 'Accredited').forEach(a => {
      attentionItems.push({
        category: 'Accreditation',
        refId: a.id,
        description: `${a.targetName} — ${a.standard}`,
        priority: 'High',
        dueDate: a.renewalDueDate,
        status: a.status,
        route: 'accreditation',
        param: { highlightId: a.id }
      });
    });

    const regDeadlines = state.regulatoryReports.filter(r => r.facilityId === facility.id && r.status !== 'Submitted');
    const recentNotifs = state.notifications.filter(n => n.facilityId === facility.id).slice(0, 4);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Compliance &amp; Quality Dashboard</h1>
          <div class="text-sub" style="margin-top:4px;">
            Monitor compliance risks, quality incidents, corrective actions, accreditation and regulatory obligations for <strong>${C.esc(facility.name)}</strong> (${C.esc(facility.branch)}).
          </div>
        </div>
      </div>

      <!-- 5 Required Indicator Cards -->
      <div class="kpi-grid-5">
        <div class="kpi-card" data-nav="incidents-capa" data-param='{"tab":"capa","status":"Open"}'>
          <div class="kpi-card-top">
            <span class="kpi-label">Open CAPA Tasks</span>
            <span class="kpi-icon-box">${I.get('incidents')}</span>
          </div>
          <div class="kpi-value">${m.openCapasCount}</div>
          <div class="kpi-meta">${m.overdueCapasCount} overdue task(s)</div>
        </div>

        <div class="kpi-card" data-nav="fraud" data-param='{"status":"active"}'>
          <div class="kpi-card-top">
            <span class="kpi-label">Fraud Detection Flags</span>
            <span class="kpi-icon-box">${I.get('fraud')}</span>
          </div>
          <div class="kpi-value">${m.fraudFlagsCount}</div>
          <div class="kpi-meta">Suspected anomalies under review</div>
        </div>

        <div class="kpi-card" data-nav="incidents-capa" data-param='{"tab":"incidents","status":"Open"}'>
          <div class="kpi-card-top">
            <span class="kpi-label">Pending Incident Reports</span>
            <span class="kpi-icon-box">${I.get('activity')}</span>
          </div>
          <div class="kpi-value">${m.pendingIncidentsCount}</div>
          <div class="kpi-meta">Incidents &amp; near-misses open</div>
        </div>

        <div class="kpi-card" data-nav="sops" data-param='{"tab":"acknowledgments"}'>
          <div class="kpi-card-top">
            <span class="kpi-label">SOP Read-Acknowledgment</span>
            <span class="kpi-icon-box">${I.get('sops')}</span>
          </div>
          <div class="kpi-value">${m.sopAckPercent}%</div>
          <div class="kpi-meta">${m.sopAckPendingCount} pending staff sign-off(s)</div>
        </div>

        <div class="kpi-card" data-nav="regulatory" data-param='{"tab":"deadlines"}'>
          <div class="kpi-card-top">
            <span class="kpi-label">Regulatory Deadlines</span>
            <span class="kpi-icon-box">${I.get('regulatory')}</span>
          </div>
          <div class="kpi-value">${m.upcomingRegCount}</div>
          <div class="kpi-meta">Upcoming filings due</div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div class="card-title">Quick Actions</div>
        </div>
        <div class="card-body" style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="qa-report-incident">${I.get('plus')} Report Incident</button>
          <button type="button" class="btn btn-secondary btn-sm" id="qa-create-capa">${I.get('plus')} Create CAPA</button>
          <button type="button" class="btn btn-secondary btn-sm" id="qa-review-fraud">${I.get('fraud')} Review Fraud Flags</button>
          <button type="button" class="btn btn-secondary btn-sm" id="qa-publish-sop">${I.get('sops')} Publish SOP</button>
          <button type="button" class="btn btn-secondary btn-sm" id="qa-review-acc">${I.get('accreditation')} Review Accreditation</button>
          <button type="button" class="btn btn-secondary btn-sm" id="qa-gen-reg">${I.get('regulatory')} Generate Regulatory Report</button>
          <button type="button" class="btn btn-secondary btn-sm" id="qa-review-access">${I.get('access')} Review Patient Data Access</button>
        </div>
      </div>

      <!-- Operational Items Requiring Attention -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div class="card-title">Operational Items Requiring Attention (${attentionItems.length})</div>
        </div>
        <div class="table-wrap" style="border:none; border-radius:0;">
          ${attentionItems.length ? `
            <table class="medora-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Reference ID</th>
                  <th>Description</th>
                  <th>Priority</th>
                  <th>Due / Detected</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${attentionItems.map((item, idx) => `
                  <tr>
                    <td><span class="semibold">${C.esc(item.category)}</span></td>
                    <td class="text-mono">${C.esc(item.refId)}</td>
                    <td>${C.esc(item.description)}</td>
                    <td>${C.renderBadge(item.priority)}</td>
                    <td>${C.esc(item.dueDate)}</td>
                    <td>${C.renderBadge(item.status)}</td>
                    <td><button type="button" class="btn btn-secondary btn-sm btn-review-item" data-idx="${idx}">Review</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : C.renderEmptyState('All operational compliance items are up to date.')}
        </div>
      </div>

      <!-- Lower 2-Column Grid: Upcoming Regulatory Deadlines & Notifications/Announcements -->
      <div style="display:grid; grid-template-columns: 1.3fr 1fr; gap:18px;">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Upcoming Regulatory Deadlines</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('regulatory', {tab:'deadlines'})">View All</button>
          </div>
          <div class="table-wrap" style="border:none; border-radius:0;">
            ${regDeadlines.length ? `
              <table class="medora-table">
                <thead>
                  <tr>
                    <th>Authority</th>
                    <th>Report Name</th>
                    <th>Period</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${regDeadlines.map(r => `
                    <tr>
                      <td>${C.esc(r.authority)}</td>
                      <td>${C.esc(r.name)}</td>
                      <td>${C.esc(r.periodLabel)}</td>
                      <td>${C.esc(r.dueDate)}</td>
                      <td>${C.renderBadge(r.status)}</td>
                      <td><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('regulatory', {highlightId:'${r.id}'})">Open</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : C.renderEmptyState('No upcoming regulatory deadlines for this facility.')}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <div class="card-header">
              <div class="card-title">Recent Notifications</div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('messages', {tab:'notifications'})">View All</button>
            </div>
            <div class="card-body" style="padding:10px 16px;">
              ${recentNotifs.length ? recentNotifs.map(n => `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:9px 0; border-bottom:1px solid var(--border-light);">
                  <div style="min-width:0;">
                    <div style="font-size:12.5px; font-weight:${n.read ? '500' : '600'};">${C.esc(n.title)}</div>
                    <div class="text-sub" style="font-size:11.5px;">${C.esc(n.type)} · ${C.esc(n.time)}</div>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('${n.targetRoute}', {highlightId:'${n.targetId}'})">Open</button>
                </div>
              `).join('') : '<div class="text-sub">No recent notifications.</div>'}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">System Announcements</div>
            </div>
            <div class="card-body" style="padding:12px 16px;">
              ${state.announcements.map(a => `
                <div style="padding:8px 0; border-bottom:1px solid var(--border-light);">
                  <div class="semibold" style="font-size:12.5px;">${C.esc(a.title)}</div>
                  <div class="text-sub" style="margin-top:2px;">${C.esc(a.message)}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">Target: ${C.esc(a.target)} · Published ${C.esc(a.date)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('.kpi-card').forEach(card => {
      card.onclick = () => {
        window.MedoraRouter.navigate(card.dataset.nav, JSON.parse(card.dataset.param));
      };
    });

    container.querySelectorAll('.btn-review-item').forEach(btn => {
      btn.onclick = () => {
        const item = attentionItems[Number(btn.dataset.idx)];
        window.MedoraRouter.navigate(item.route, item.param);
      };
    });

    container.querySelector('#qa-report-incident').onclick = () => window.MedoraRouter.navigate('incidents-capa', { openModal: 'report-incident' });
    container.querySelector('#qa-create-capa').onclick = () => window.MedoraRouter.navigate('incidents-capa', { tab: 'capa', openModal: 'create-capa' });
    container.querySelector('#qa-review-fraud').onclick = () => window.MedoraRouter.navigate('fraud');
    container.querySelector('#qa-publish-sop').onclick = () => window.MedoraRouter.navigate('sops', { openModal: 'publish-sop' });
    container.querySelector('#qa-review-acc').onclick = () => window.MedoraRouter.navigate('accreditation');
    container.querySelector('#qa-gen-reg').onclick = () => window.MedoraRouter.navigate('regulatory', { openModal: 'generate-report' });
    container.querySelector('#qa-review-access').onclick = () => window.MedoraRouter.navigate('patient-access');
  }

  return { render };
})();
