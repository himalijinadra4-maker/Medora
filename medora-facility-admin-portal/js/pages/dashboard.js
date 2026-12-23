/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — DASHBOARD (HADM-P1-001)
 * Centralized operational KPIs computed from shared store, clickable cards,
 * permission-based Quick Actions, Recent Notifications, Announcements & Attention Queue.
 */

window.MedoraDashboardPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const state = store.getState();
    const today = window.MedoraData.dates.today;
    const fin = store.getFinancialSummary();

    const totalPatients = state.patients.length;
    const todaysAppts = state.appointments.filter(a => a.date === today).length;
    const activeDoctors = state.staff.filter(s => s.role === 'Doctor' && s.status === 'Active' && s.availability !== 'On Leave').length;
    const nursesOnDuty = state.staff.filter(s => s.role === 'Nurse' && s.availability === 'On Duty').length;
    const pendingLab = state.labOrders.filter(l => l.status === 'Pending' || l.status === 'Delayed' || l.status === 'In Progress').length;
    const pendingImg = state.imagingOrders.filter(i => i.status === 'Pending' || i.status === 'In Progress').length;
    const pharmacyOrders = state.pharmacyOrders.length;
    const activeAdmissions = state.admissions.filter(a => a.status === 'Active').length;
    const discharges = state.admissions.filter(a => a.status === 'Discharged' || a.clinicalDischargeStatus === 'Cleared by Doctor').length;

    const kpis = [
      { label: 'Total Patients', value: totalPatients, meta: 'Registered in facility', icon: 'patients', route: 'patient-management' },
      { label: "Today's Appointments", value: todaysAppts, meta: 'Scheduled & walk-in', icon: 'appointments', route: 'appointments/list' },
      { label: 'Active Doctors', value: activeDoctors, meta: 'Available on roster', icon: 'staff', route: 'staff-management/doctors' },
      { label: 'Nurses on Duty', value: nursesOnDuty, meta: 'Assigned to shifts', icon: 'clock', route: 'staff-management/scheduling' },
      { label: 'Pending Lab Orders', value: pendingLab, meta: 'Operational queue', icon: 'laboratory', route: 'department-ops/laboratory' },
      { label: 'Pending Imaging Orders', value: pendingImg, meta: 'Operational records', icon: 'eye', route: 'department-ops/imaging' },
      { label: 'Pharmacy Orders', value: pharmacyOrders, meta: 'Dispensing workflow', icon: 'pharmacy', route: 'department-ops/pharmacy' },
      { label: 'Admissions', value: activeAdmissions, meta: 'Active IPD patients', icon: 'beds', route: 'opd-ipd-beds/ipd' },
      { label: 'Discharges', value: discharges, meta: 'Cleared & completed', icon: 'check', route: 'opd-ipd-beds/discharge' },
      { label: 'Revenue Summary', value: comp.formatCurrency(fin.collectedRevenue), meta: 'Verified collections', icon: 'reports', route: 'billing-payments/overview' },
      { label: 'Outstanding Bills', value: comp.formatCurrency(fin.outstandingAmount), meta: `${fin.outstandingCount} open invoices`, icon: 'billing', route: 'billing-payments/invoices', alert: fin.outstandingCount > 0 }
    ];

    const quickActions = [
      { label: 'Register Patient', icon: 'patients', route: 'patient-management/register', perm: ['Patient Administration', 'create'] },
      { label: 'Add Staff', icon: 'staff', route: 'staff-management/add', perm: ['Staff Management', 'create'] },
      { label: 'Create Department', icon: 'departments', route: 'hospital-management/departments', perm: ['Departments', 'create'] },
      { label: 'Book Appointment', icon: 'appointments', route: 'appointments/book', perm: ['Appointments', 'create'] },
      { label: 'View Bed Availability', icon: 'beds', route: 'opd-ipd-beds/beds', perm: ['OPD / IPD / Beds', 'view'] },
      { label: 'Assign Task', icon: 'tasks', route: 'task-management/assign', perm: ['Task Management', 'create'] },
      { label: 'View Reports', icon: 'reports', route: 'reports', perm: ['Reports', 'view'] },
      { label: 'Open Emergency Queue', icon: 'emergency', route: 'emergency', perm: ['Emergency Workflow', 'view'], danger: true }
    ].filter(qa => store.hasPermission(qa.perm[0], qa.perm[1]));

    const attentionItems = [
      ...state.emergencyQueue.filter(e => e.isCritical && e.responseStatus !== 'Resolved').map(e => ({
        type: 'Critical Emergency', ref: e.id, detail: `${(store.getPatient(e.patientId) || {}).name || e.patientId} — ${e.escalationStatus}`, route: 'emergency', badge: 'badge-critical'
      })),
      ...state.tasks.filter(t => t.status === 'Escalated').map(t => ({
        type: 'Escalated Task', ref: t.id, detail: t.title, route: 'task-management', badge: 'badge-warning'
      })),
      ...state.exceptionalAccessRequests.filter(r => r.accessStatus === 'Pending Approval').map(r => ({
        type: 'Exceptional Access', ref: r.id, detail: `Pending Medical Director / Compliance review (${r.patientId})`, route: 'privacy-compliance/exceptional', badge: 'badge-warning'
      })),
      ...state.pharmacyInventory.filter(i => i.status === 'Low Stock').map(i => ({
        type: 'Low Stock', ref: i.id, detail: `${i.itemName} (${i.stockLevel} left)`, route: 'department-ops/pharmacy', badge: 'badge-warning'
      }))
    ];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Hospital Operations Dashboard</h1>
          <p class="page-subtitle">${state.hospitalProfile.name} • ${store.getActiveBranchName()} • Operational Overview</p>
        </div>
        <div class="page-header-actions">
          <span class="badge badge-neutral">${icons.get('clock')} Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      <!-- 11 Operational KPI Cards (All Clickable) -->
      <div class="stats-grid-compact">
        ${kpis.map(k => `
          <div class="stat-card clickable ${k.alert ? 'warning-stat' : ''}" data-nav="${k.route}" title="Click to open ${k.label}">
            <div class="stat-top">
              <span class="stat-label">${k.label}</span>
              <div class="stat-icon-wrapper">${icons.get(k.icon)}</div>
            </div>
            <div class="stat-bottom">
              <div class="stat-value" style="font-size:20px;">${k.value}</div>
              <div class="stat-meta">${k.meta}</div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Quick Actions -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div class="card-title">${icons.get('sliders')}<span>Quick Actions</span></div>
          <span class="text-sub">Permission-scoped operational shortcuts</span>
        </div>
        <div style="padding:14px 18px; display:flex; flex-wrap:wrap; gap:8px;">
          ${quickActions.map(qa => `
            <button type="button" class="btn ${qa.danger ? 'btn-danger' : 'btn-secondary'} btn-sm" data-nav="${qa.route}">
              ${icons.get(qa.icon)} ${qa.label}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Operational Attention Table + Recent Notifications & Announcements -->
      <div class="split-grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${icons.get('alertTriangle')}<span>Operational Items Requiring Attention</span></div>
            <span class="badge badge-neutral">${attentionItems.length} Items</span>
          </div>
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Ref</th>
                  <th>Operational Detail</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${attentionItems.length ? attentionItems.map(item => `
                  <tr>
                    <td><span class="badge ${item.badge}">${item.type}</span></td>
                    <td class="text-mono" style="font-size:12px;">${item.ref}</td>
                    <td style="font-size:12.5px;">${item.detail}</td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm" data-nav="${item.route}">Review</button></td>
                  </tr>
                `).join('') : `<tr><td colspan="4" style="text-align:center; padding:18px; color:var(--text-secondary);">No pending operational escalations.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <div class="card-header">
              <div class="card-title">${icons.get('bell')}<span>Recent Notifications</span></div>
              <a href="#/notifications" class="btn btn-secondary btn-sm">View All</a>
            </div>
            <div style="padding:10px 16px;">
              ${state.notifications.slice(0, 4).map(n => `
                <div style="padding:8px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; gap:10px; align-items:flex-start;">
                  <div>
                    <div style="font-size:12.5px; font-weight:${n.read ? '500' : '600'}; color:${n.priority === 'Critical' ? '#B91C1C' : 'var(--text-primary)'};">
                      ${n.title}
                    </div>
                    <div style="font-size:11.5px; color:var(--text-secondary);">${n.category} • ${n.time}</div>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" data-nav="${n.targetRoute}">Open</button>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">${icons.get('messages')}<span>System Announcements</span></div>
              <a href="#/communication/announcements" class="btn btn-secondary btn-sm">Manage</a>
            </div>
            <div style="padding:12px 16px;">
              ${state.announcements.slice(0, 2).map(a => `
                <div style="padding:8px 0; border-bottom:1px solid var(--border-light);">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong style="font-size:12.5px;">${a.title}</strong>
                    <span class="badge badge-neutral">${a.audience}</span>
                  </div>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">${a.message}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => {
        window.MedoraRouter.navigate(el.getAttribute('data-nav'));
      });
    });
  }

  return { render };
})();
