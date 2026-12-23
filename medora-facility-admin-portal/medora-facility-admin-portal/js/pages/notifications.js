/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — NOTIFICATIONS (HADM-P1-023)
 * Centralized notifications across all 10 required categories.
 * Unresolved critical emergency alerts cannot be silently dismissed.
 */

window.MedoraNotificationsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let catFilter = 'All';
  let readFilter = 'All';

  const categories = [
    'All', 'Emergency Alerts', 'Appointment Alerts', 'Lab Ready', 'Imaging Ready',
    'Pharmacy Alerts', 'Admission Alerts', 'Billing Alerts', 'Escalation Notifications',
    'RPM Alerts', 'Care Program Alerts'
  ];

  function render(container) {
    const store = window.MedoraStore;
    const state = store.getState();

    const filtered = state.notifications.filter(n => {
      const mc = catFilter === 'All' || n.category === catFilter;
      const mr = readFilter === 'All' || (readFilter === 'Unread' ? !n.read : n.read);
      return mc && mr;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Notifications Center</h1>
          <p class="page-subtitle">Operational alerts across departments. Unresolved critical emergencies remain pinned.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-mark-all-read">Mark Non-Critical Read</button>
        </div>
      </div>

      <div class="filter-bar">
        <select class="form-control" id="ntf-cat-filter">
          ${categories.map(c => `<option value="${c}" ${catFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
        <select class="form-control" id="ntf-read-filter">
          <option value="All" ${readFilter === 'All' ? 'selected' : ''}>All Statuses</option>
          <option value="Unread" ${readFilter === 'Unread' ? 'selected' : ''}>Unread Only</option>
          <option value="Read" ${readFilter === 'Read' ? 'selected' : ''}>Read Only</option>
        </select>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Title & Operational Description</th>
                <th>Priority</th>
                <th>Date / Time</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(n => {
                const isCrit = n.priority === 'Critical';
                return `
                  <tr class="${isCrit ? 'emergency-row-critical' : ''}">
                    <td><span class="badge ${isCrit ? 'badge-critical' : 'badge-neutral'}">${n.category}</span></td>
                    <td>
                      <div style="font-weight:${n.read ? '500' : '700'}; color:${isCrit ? '#991B1B' : 'inherit'};">${n.title}</div>
                      <div style="font-size:12px; color:var(--text-secondary);">${n.description}</div>
                    </td>
                    <td><span class="badge ${isCrit ? 'badge-critical' : (n.priority === 'High' ? 'badge-warning' : 'badge-neutral')}">${n.priority}</span></td>
                    <td class="text-mono" style="font-size:12px;">${n.date} ${n.time}</td>
                    <td><span class="badge ${n.read ? 'badge-neutral' : 'badge-mint'}">${n.read ? 'Read' : 'Unread'}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm btn-ntf-open" data-route="${n.targetRoute}">Open Module</button>
                      ${!n.cannotDismissUntilResolved ? `<button type="button" class="btn btn-secondary btn-sm btn-ntf-toggle" data-id="${n.id}">${n.read ? 'Mark Unread' : 'Mark Read'}</button>` : '<span class="text-mono" style="font-size:11px;color:#B91C1C;margin-left:6px;">Pinned</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('ntf-cat-filter')?.addEventListener('change', (e) => { catFilter = e.target.value; render(container); });
    document.getElementById('ntf-read-filter')?.addEventListener('change', (e) => { readFilter = e.target.value; render(container); });

    document.getElementById('btn-mark-all-read')?.addEventListener('click', () => {
      store.update(s => {
        s.notifications.forEach(n => {
          if (!n.cannotDismissUntilResolved) n.read = true;
        });
      });
      comp.showToast('Non-critical notifications marked read.');
    });

    container.querySelectorAll('.btn-ntf-open').forEach(btn => {
      btn.addEventListener('click', () => {
        window.MedoraRouter.navigate(btn.getAttribute('data-route'));
      });
    });

    container.querySelectorAll('.btn-ntf-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const n = s.notifications.find(x => x.id === id);
          if (n && !n.cannotDismissUntilResolved) n.read = !n.read;
        });
      });
    });
  }

  return { render };
})();
