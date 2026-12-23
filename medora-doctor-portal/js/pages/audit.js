/**
 * MEDORA DOCTOR PORTAL — AUDIT & ACTIVITY LOG
 */

window.AuditPage = (function() {
  'use strict';

  let searchTerm = '';
  let moduleFilter = 'all';

  function render(container) {
    const facility = MedoraStore.getActiveFacility();
    const allActivities = MedoraStore.getAuditLogs();

    let filtered = allActivities;

    if (moduleFilter !== 'all') {
      filtered = filtered.filter(a => a.module.toLowerCase() === moduleFilter.toLowerCase());
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(a => 
        a.action.toLowerCase().includes(q) ||
        a.record.toLowerCase().includes(q) ||
        a.details.toLowerCase().includes(q) ||
        a.module.toLowerCase().includes(q)
      );
    }

    const clinicalActionsCount = allActivities.filter(a => a.module === 'Consultations' || a.module === 'Prescriptions' || a.module === 'Diagnostic Orders').length;
    const securityCount = allActivities.filter(a => a.module === 'Authentication' || a.module === 'Facility Management').length;

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Audit & Activity</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Immutable demonstration audit trail of clinical actions, electronic prescriptions, orders and security events at <strong>${facility.name}</strong>.
          </div>
        </div>
        <button class="btn btn-secondary" onclick="AuditPage.exportCsv()">
          ${MedoraComponents.getIcon('fileText')} Export Audit CSV
        </button>
      </div>

      <!-- Filter Controls -->
      <div class="filter-bar">
        <div class="filter-left">
          <div class="search-box">
            ${MedoraComponents.getIcon('search')}
            <input type="text" class="form-control" id="audit-search-input" placeholder="Search audit logs..." value="${searchTerm}" />
          </div>
          <select class="select-filter" id="audit-module-filter">
            <option value="all" ${moduleFilter === 'all' ? 'selected' : ''}>All Clinical Modules</option>
            <option value="Consultations" ${moduleFilter === 'Consultations' ? 'selected' : ''}>Consultations</option>
            <option value="Prescriptions" ${moduleFilter === 'Prescriptions' ? 'selected' : ''}>Prescriptions</option>
            <option value="Diagnostic Orders" ${moduleFilter === 'Diagnostic Orders' ? 'selected' : ''}>Diagnostic Orders</option>
            <option value="Tasks & Referrals" ${moduleFilter === 'Tasks & Referrals' ? 'selected' : ''}>Tasks & Referrals</option>
            <option value="Clinical Alerts" ${moduleFilter === 'Clinical Alerts' ? 'selected' : ''}>Clinical Alerts</option>
            <option value="Authentication" ${moduleFilter === 'Authentication' ? 'selected' : ''}>Authentication</option>
          </select>
        </div>
      </div>

      <!-- Audit Table -->
      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Activity ID</th>
                <th>Timestamp</th>
                <th>Physician / User</th>
                <th>Module</th>
                <th>Action Performed</th>
                <th>Associated Record</th>
                <th>Audit Status</th>
                <th style="text-align:right;">Details</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(act => `
                <tr>
                  <td><strong class="text-mono">${act.id}</strong></td>
                  <td class="text-sub">${act.time}</td>
                  <td><strong>${act.user}</strong></td>
                  <td><span class="tag-chip">${act.module}</span></td>
                  <td class="semibold">${act.action}</td>
                  <td><strong class="text-mono" style="font-size:12px;">${act.record}</strong></td>
                  <td>${MedoraComponents.renderBadge(act.status)}</td>
                  <td style="text-align:right;">
                    <button class="btn btn-secondary btn-sm" onclick="AuditPage.openDetailsModal('${act.id}')">
                      View Log
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    attachListeners(container);
  }

  function attachListeners(container) {
    const searchInput = container.querySelector('#audit-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        render(container);
      };
    }

    const modSelect = container.querySelector('#audit-module-filter');
    if (modSelect) {
      modSelect.onchange = (e) => {
        moduleFilter = e.target.value;
        render(container);
      };
    }
  }

  function openDetailsModal(actId) {
    const act = MedoraStore.getAuditLogs().find(a => a.id === actId);
    if (!act) return;

    const bodyHtml = `
      <div>
        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong>${act.action}</strong><br>
              <span class="text-sub">Log ID: ${act.id} · Timestamp: ${act.time}</span>
            </div>
            ${MedoraComponents.renderBadge(act.status)}
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px; font-size:12.5px;">
          <div><span class="text-sub">Operator:</span><br><strong>${act.user}</strong></div>
          <div><span class="text-sub">Clinical Module:</span><br><strong>${act.module}</strong></div>
          <div><span class="text-sub">Associated Record:</span><br><strong class="text-mono">${act.record}</strong></div>
          <div><span class="text-sub">Facility Context:</span><br><strong>${MedoraStore.getActiveFacility().name}</strong></div>
        </div>

        <div style="margin-bottom:14px;">
          <span class="text-sub">Audit Event Narrative:</span>
          <div style="background:#F4FAF7; border-left:3px solid var(--mint-text); border-radius:0 6px 6px 0; padding:10px; font-size:12.5px; margin-top:4px;">
            ${act.details}
          </div>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: `Audit Activity Record — ${act.id}`,
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function exportCsv() {
    const logs = MedoraStore.getAuditLogs();
    const headers = ['Activity ID', 'Timestamp', 'User', 'Module', 'Action', 'Record', 'Status', 'Details'];
    const rows = logs.map(l => [
      l.id,
      `"${l.time}"`,
      `"${l.user}"`,
      `"${l.module}"`,
      `"${l.action}"`,
      `"${l.record}"`,
      `"${l.status}"`,
      `"${l.details.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `medora_audit_${MedoraStore.getActiveFacilityId()}_export.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    MedoraComponents.showToast('Audit log exported to CSV.', 'success');
  }

  return {
    render,
    openDetailsModal,
    exportCsv
  };
})();
