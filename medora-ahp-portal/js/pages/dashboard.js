/**
 * MEDORA AHP PORTAL — DASHBOARD (AHP-P1-003)
 * 4 clickable KPI cards, Today's Sessions, Pending Tasks, Care Plan Follow-ups,
 * and Notifications & Critical Alerts. No financial/revenue cards.
 */

window.DashboardPage = (function() {
  'use strict';

  function render(container) {
    const fac = MedoraStore.getActiveFacility();
    const user = MedoraStore.getCurrentUser();
    const metrics = MedoraStore.getDashboardMetrics();
    const today = MedoraAHPData.TODAY;
    const todaysSessions = MedoraStore.getSessions()
      .filter(s => s.date === today)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const pendingTasks = MedoraStore.getTasks().filter(t => t.status !== 'Completed').slice(0, 5);
    const followUps = MedoraStore.getTherapyPlans().filter(p => p.status === 'Active').slice(0, 5);
    const alerts = MedoraStore.getNotifications().slice(0, 6);

    const esc = MedoraComponents.esc;

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>${fac.isPrivatePractice ? 'Independent Practice Dashboard' : 'Allied Health Dashboard'}</h1>
          <div class="text-sub" style="margin-top:3px;">
            Welcome back, <strong>${esc(user.fullName)}</strong> (${esc(user.discipline)}) · Active Context: <strong>${esc(fac.name)}</strong>
          </div>
        </div>
        <div class="ahp-page-header-actions">
          <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('assessments?action=new')">${MedoraComponents.getIcon('plus')} New Assessment</button>
          <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('scheduling?action=book')">${MedoraComponents.getIcon('scheduling')} Book Session</button>
        </div>
      </div>

      <!-- 4 Clickable KPI Cards -->
      <div class="ahp-kpi-grid">
        ${MedoraComponents.renderSummaryCard('scheduling', "Today's Sessions", metrics.todaysSessions, 'Scheduled for ' + today, 'scheduling?filter=today')}
        ${MedoraComponents.renderSummaryCard('patients', 'Assigned Patients', metrics.assignedPatients, 'Authorized caseload in context', 'patients')}
        ${MedoraComponents.renderSummaryCard('tasks', 'Pending Tasks', metrics.pendingTasks, 'Assigned or in progress', 'tasks')}
        ${MedoraComponents.renderSummaryCard('therapy', 'Care Plan Follow-ups', metrics.carePlanFollowUps, 'Active plans with review dates', 'therapy-plans')}
      </div>

      <!-- Today's Sessions + Notifications & Alerts -->
      <div class="ahp-grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('scheduling')} Today's Sessions</div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('scheduling')">View Schedule</button>
          </div>
          ${todaysSessions.length === 0 ? `
            <div class="ahp-empty-state">${MedoraComponents.getIcon('scheduling')}<div>No sessions scheduled today in this facility context.</div></div>
          ` : `
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Patient</th>
                    <th>Session Type</th>
                    <th>Mode</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${todaysSessions.map(s => `
                    <tr>
                      <td class="semibold">${esc(s.startTime)}</td>
                      <td>
                        <div class="semibold">${esc(s.patientName)}</div>
                        <div class="text-sub text-mono">${esc(s.mrn)}</div>
                      </td>
                      <td>${esc(s.type)}</td>
                      <td>${MedoraComponents.renderBadge(s.mode)}</td>
                      <td>${MedoraComponents.renderBadge(s.status)}</td>
                      <td style="text-align:right; white-space:nowrap;">
                        ${s.status === 'Completed'
                          ? `<button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('assessments?tab=session-notes&patientId=${s.patientId}')">View Docs</button>`
                          : s.mode === 'Virtual'
                            ? `<button class="btn btn-mint btn-sm" onclick="MedoraRouter.navigate('telemedicine?sessionId=${s.id}')">Join Session</button>`
                            : `<button class="btn btn-primary btn-sm" onclick="MedoraStore.updateSessionStatus('${s.id}','In Progress'); MedoraRouter.navigate('scheduling?view=session&id=${s.id}')">Start Session</button>`
                        }
                        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('scheduling?id=${s.id}')">Details</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('alert')} Notifications &amp; Alerts</div>
          </div>
          ${alerts.length === 0 ? `
            <div class="ahp-empty-state"><div>No alerts for this context.</div></div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${alerts.map(a => `
                <div style="padding:10px 12px; border:1px solid var(--border-light); border-left:3px solid ${a.severity === 'critical' ? '#DC2626' : a.severity === 'warning' ? '#D97706' : '#A3A3A3'}; border-radius:6px; background:${a.severity === 'critical' ? '#FEF2F2' : a.severity === 'warning' ? '#FFFBEB' : '#FAFAFA'}; cursor:pointer;" onclick="MedoraStore.markNotificationRead('${a.id}'); MedoraRouter.navigate('${a.route || 'dashboard'}')">
                  <div style="display:flex; justify-content:space-between; gap:8px;">
                    <span class="semibold" style="font-size:12.5px;">${esc(a.title)}</span>
                    <span class="text-muted" style="font-size:11px;">${esc(a.time)}</span>
                  </div>
                  <div class="text-sub" style="margin-top:2px;">${esc(a.detail)}</div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <!-- Pending Tasks + Care Plan Follow-ups -->
      <div class="ahp-grid-equal">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('tasks')} Pending Tasks</div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tasks')">View All</button>
          </div>
          ${pendingTasks.length === 0 ? `<div class="ahp-empty-state">No pending tasks.</div>` : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Task Name</th><th>Patient</th><th>Priority</th><th>Due Date</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${pendingTasks.map(t => `
                    <tr>
                      <td class="semibold">${esc(t.title)}</td>
                      <td>${esc(t.patientName)}</td>
                      <td>${MedoraComponents.renderBadge(t.priority)}</td>
                      <td>${esc(t.dueDate)}</td>
                      <td>${MedoraComponents.renderBadge(t.isOverdue ? 'Overdue' : t.status)}</td>
                      <td><button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tasks?id=${t.id}')">View Task</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('therapy')} Care Plan Follow-ups</div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans')">View All</button>
          </div>
          ${followUps.length === 0 ? `<div class="ahp-empty-state">No active care plan follow-ups.</div>` : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Patient</th><th>Therapy Plan</th><th>Follow-up</th><th>Goal Progress</th><th>Action</th></tr></thead>
                <tbody>
                  ${followUps.map(p => {
                    const total = p.goals.length || 0;
                    const done = p.goals.filter(g => g.progressStatus === 'Achieved').length;
                    const pct = total ? Math.round((done / total) * 100) : 0;
                    return `
                      <tr>
                        <td class="semibold">${esc(p.patientName)}</td>
                        <td>${esc(p.title)}</td>
                        <td>${esc(p.reviewDate || '—')}</td>
                        <td>
                          <div class="ahp-progress-wrap">
                            <div class="ahp-progress-bar"><div class="ahp-progress-fill" style="width:${pct}%"></div></div>
                            <span class="text-sub">${done}/${total}</span>
                          </div>
                        </td>
                        <td><button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?id=${p.id}')">View Plan</button></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  }

  return { render };
})();
