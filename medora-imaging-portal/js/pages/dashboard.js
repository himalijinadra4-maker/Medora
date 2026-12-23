/**
 * MEDORA IMAGING PORTAL — IMAGING OVERVIEW DASHBOARD
 * Compact clickable stat cards, Today's Imaging Activity table with tabs & quick actions,
 * Recent Notifications, and Critical Findings Requiring Attention.
 */

window.DashboardPage = (function() {
  'use strict';

  let activeActivityTab = 'all'; // 'all' | 'scheduled' | 'awaiting' | 'in-progress' | 'completed' | 'urgent'

  function render(container, params = {}) {
    if (params && params.tab) {
      activeActivityTab = params.tab;
    }

    const state = MedoraStore.getState();
    const metrics = MedoraStore.getSummaryMetrics();
    const orders = state.imagingOrders || [];
    const notifications = (state.notifications || []).slice(0, 5);
    const criticalFindings = (state.criticalFindings || []).filter(f => f.acknowledgementStatus !== 'Acknowledged');

    const today = MedoraData.getRelDate(0);
    const activeOrders = new Set(state.appointments.filter(a => a.date === today && a.status !== 'Cancelled').map(a => a.orderId));
    const todayOrders = orders.filter(o => o.orderDate === today || activeOrders.has(o.id));

    // Filter orders for Today's Imaging Activity
    let filteredOrders = todayOrders;
    if (activeActivityTab === 'scheduled') {
      filteredOrders = todayOrders.filter(o => o.orderStatus === 'Scheduled');
    } else if (activeActivityTab === 'awaiting') {
      filteredOrders = todayOrders.filter(o => o.orderStatus === 'Awaiting Scan');
    } else if (activeActivityTab === 'in-progress') {
      filteredOrders = todayOrders.filter(o => o.orderStatus === 'In Progress');
    } else if (activeActivityTab === 'completed') {
      filteredOrders = todayOrders.filter(o => o.orderStatus === 'Completed');
    } else if (activeActivityTab === 'urgent') {
      filteredOrders = todayOrders.filter(o => o.priority === 'Urgent' || o.priority === 'STAT');
    }

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Imaging Overview</h1>
          <p class="page-subtitle">Manage imaging requests, scheduled examinations, patient verification and report tracking.</p>
        </div>
      </div>

      <!-- Dashboard metrics -->
      <div class="dashboard-stats-grid">
        ${MedoraComponents.renderSummaryCard('imaging-orders', 'Total Orders', orders.length, 'All dates', '', 'imaging-orders?tab=all')}
        ${MedoraComponents.renderSummaryCard('clock', 'Pending Orders', metrics.pendingRequests, 'Awaiting scheduling or verification', metrics.pendingRequests > 0 ? 'warning-stat' : '', 'imaging-orders?tab=pending')}
        ${MedoraComponents.renderSummaryCard('appointments', 'Scheduled Patients', metrics.scheduledPatients, 'Booked imaging appointments', '', 'check-in-preparation?tab=today')}
        ${MedoraComponents.renderSummaryCard('patients', 'Patients Waiting', state.appointments.filter(a => ['Checked-In', 'Verified'].includes(a.status)).length, 'Checked in and awaiting examination', '', 'check-in-preparation?tab=queue')}
        ${MedoraComponents.renderSummaryCard('clock', 'Scans In Progress', state.studies.filter(s => s.studyStatus === 'In Progress').length, 'Active examinations', '', 'scan-management?tab=in-progress')}
        ${MedoraComponents.renderSummaryCard('check', 'Completed Scans', metrics.completedScans, 'Examinations completed', 'mint-stat', 'imaging-reports?tab=completed')}
        ${MedoraComponents.renderSummaryCard('fileText', 'Pending Reports', (metrics.pendingReports + metrics.awaitingVerification), 'Includes reports awaiting verification', (metrics.pendingReports + metrics.awaitingVerification) > 0 ? 'warning-stat' : '', 'imaging-reports?tab=pending-reports')}
        ${MedoraComponents.renderSummaryCard('alertTriangle', 'Urgent Cases', metrics.urgentRequests, 'STAT / Urgent priority studies', metrics.urgentRequests > 0 ? 'alert-stat' : '', 'imaging-orders?priority=urgent')}
        ${MedoraComponents.renderSummaryCard('settings', 'Equipment Availability', ImagingWorkflow.equipment().filter(item => item.status === 'Available').length, 'Available rooms', '', 'equipment-management')}
      </div>

      <!-- Today's Imaging Activity -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header" style="margin-bottom:10px;">
          <div class="card-title">${ic('imaging-orders')} Today's Imaging Activity</div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders')">View All Orders</button>
        </div>

        <div class="tabs-header" style="margin-bottom:14px;">
          <button type="button" class="tab-btn ${activeActivityTab === 'all' ? 'active' : ''}" data-dtab="all">
            All Orders <span class="tab-count">${todayOrders.length}</span>
          </button>
          <button type="button" class="tab-btn ${activeActivityTab === 'scheduled' ? 'active' : ''}" data-dtab="scheduled">
            Scheduled <span class="tab-count">${todayOrders.filter(o => o.orderStatus === 'Scheduled').length}</span>
          </button>
          <button type="button" class="tab-btn ${activeActivityTab === 'awaiting' ? 'active' : ''}" data-dtab="awaiting">
            Awaiting Scan <span class="tab-count">${todayOrders.filter(o => o.orderStatus === 'Awaiting Scan').length}</span>
          </button>
          <button type="button" class="tab-btn ${activeActivityTab === 'in-progress' ? 'active' : ''}" data-dtab="in-progress">
            In Progress <span class="tab-count">${todayOrders.filter(o => o.orderStatus === 'In Progress').length}</span>
          </button>
          <button type="button" class="tab-btn ${activeActivityTab === 'completed' ? 'active' : ''}" data-dtab="completed">
            Completed <span class="tab-count">${todayOrders.filter(o => o.orderStatus === 'Completed').length}</span>
          </button>
          <button type="button" class="tab-btn ${activeActivityTab === 'urgent' ? 'active' : ''}" data-dtab="urgent">
            Urgent <span class="tab-count">${todayOrders.filter(o => o.priority === 'Urgent' || o.priority === 'STAT').length}</span>
          </button>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Examination</th>
                <th>Imaging Modality</th>
                <th>Ordering Doctor</th>
                <th>Scheduled Time</th>
                <th>Priority</th>
                <th>Status</th>
                <th style="text-align:right;">Quick Action</th>
              </tr>
            </thead>
            <tbody>
              ${filteredOrders.length === 0 ? `
                <tr><td colspan="10" style="text-align:center; padding:24px; color:var(--text-secondary);">No imaging activity in this filter.</td></tr>
              ` : filteredOrders.slice(0, 5).map(o => `
                <tr>
                  <td class="text-mono semibold">${esc(o.id)}</td>
                  <td>${MedoraComponents.renderPatientNameLink(o.patientName, o.patientId)}</td>
                  <td class="text-mono" style="font-size:12px;">${esc(o.mrn)}</td>
                  <td>${esc(o.examination)}</td>
                  <td><span class="tag-chip">${esc(o.modality)}</span></td>
                  <td>${esc(o.orderingDoctor)}</td>
                  <td>${esc(o.scheduledTime || 'Unscheduled')}</td>
                  <td>${MedoraComponents.renderBadge(o.priority)}</td>
                  <td>${MedoraComponents.renderBadge(ImagingWorkflow.orderLifecycle(o))}</td>
                  <td style="text-align:right;">${renderQuickAction(o)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Bottom Grid: Recent Notifications & Critical Findings Requiring Attention -->
      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('alertTriangle')} Critical Findings Requiring Attention</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('critical-findings')">Critical Findings Desk</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Alert ID</th>
                  <th>Patient</th>
                  <th>Critical Finding</th>
                  <th>Ordering Doctor</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${criticalFindings.length === 0 ? `
                  <tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-secondary);">No critical findings pending acknowledgement.</td></tr>
                ` : criticalFindings.map(cf => `
                  <tr style="background:#FFFBFB;">
                    <td class="text-mono semibold" style="color:var(--critical);">${esc(cf.id)}</td>
                    <td>
                      ${MedoraComponents.renderPatientNameLink(cf.patientName, cf.patientId)}
                      <div class="text-sub text-mono">${esc(cf.mrn)}</div>
                    </td>
                    <td style="max-width:240px;">
                      <div class="semibold" style="font-size:12px;">${esc(cf.examination)}</div>
                      <div class="text-sub">${esc(MedoraStore.getPatientConsentState(cf.patientId).isAuthorized ? cf.finding : 'Clinical detail restricted')}</div>
                    </td>
                    <td>${esc(cf.orderingDoctor)}</td>
                    <td>${MedoraComponents.renderBadge(cf.acknowledgementStatus)}</td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-outline-danger btn-sm" onclick="MedoraRouter.navigate('critical-findings')">Manage Alert</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('bell')} Recent Notifications</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('messages-alerts?tab=notifications')">View All</button>
          </div>
          <div>
            ${notifications.map(n => `
              <div style="padding:10px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; gap:10px; align-items:flex-start;">
                <div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    ${!n.read ? `<span style="width:7px; height:7px; border-radius:50%; background:var(--mint-text);"></span>` : ''}
                    <strong style="font-size:12.5px;">${esc(n.title)}</strong>
                  </div>
                  <div class="text-sub" style="margin-top:2px;">${esc(n.message)}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${esc(n.type)} · ${esc(n.time)}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.openNotificationRoute('${n.id}', '${n.route}')">Open</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-dtab]').forEach(btn => {
      btn.onclick = () => {
        activeActivityTab = btn.getAttribute('data-dtab');
        render(container);
      };
    });
  }

  function renderQuickAction(order) {
    const state = MedoraStore.getState();
    const apt = (state.appointments || []).find(a => (a.orderId === order.id || a.id === order.appointmentId) && a.status !== 'Cancelled');
    const consent = MedoraStore.getPatientConsentState(order.patientId);
    const verifiedStudy = consent.isAuthorized
      ? (state.studies || []).find(s => s.orderId === order.id && s.reportStatus === 'Verified Report' && s.reportId)
      : null;

    if (order.orderStatus === 'Pending Request') {
      return `
        <div class="table-actions" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders?orderId=${order.id}')">View Details</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?scheduleOrder=${order.id}')">Schedule Appointment</button>
        </div>
      `;
    }
    if (order.orderStatus === 'Scheduled' || order.orderStatus === 'Awaiting Scan' || order.orderStatus === 'In Progress') {
      return `
        <div class="table-actions" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders?orderId=${order.id}')">View Details</button>
          ${apt ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${apt.id}')">View Appointment</button>` : ''}
        </div>
      `;
    }
    if (order.orderStatus === 'Completed') {
      return `
        <div class="table-actions" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders?orderId=${order.id}')">View Details</button>
          ${verifiedStudy ? `<button type="button" class="btn btn-mint btn-sm" onclick="MedoraRouter.navigate('imaging-reports?studyId=${verifiedStudy.id}&mode=report')">View Report</button>` : ''}
        </div>
      `;
    }
    return `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders?orderId=${order.id}')">View Details</button>`;
  }

  return { render };
})();
