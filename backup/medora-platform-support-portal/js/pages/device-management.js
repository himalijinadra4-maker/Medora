/**
 * MEDORA PLATFORM SUPPORT PANEL — DEVICE MANAGEMENT MODULE (PSUP-P1-005)
 * Simplified per PSUP-P1-005: Registered Devices, Device Activity History,
 * Enroll Device, Remote Logout, and Authorized Remote Wipe (Simulated).
 */

window.DeviceManagementPage = (function() {
  'use strict';

  let activeTab = 'registered';
  let searchQuery = '';

  function render(container, params = {}) {
    if (params.id) {
      renderDeviceDetail(container, params.id);
      return;
    }
    if (params.tab) activeTab = params.tab;

    const devices = MedoraStore.getDevices();
    const filteredDevices = devices.filter(d => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return d.id.toLowerCase().includes(q) || d.name.toLowerCase().includes(q) || (d.associatedUser || '').toLowerCase().includes(q) || d.department.toLowerCase().includes(q);
    });

    const activityRows = [];
    devices.forEach(d => {
      d.activityHistory.forEach(ev => {
        activityRows.push({ deviceId: d.id, deviceName: d.name, user: d.associatedUser || '-', time: ev.time, event: ev.event });
      });
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Device Management</h1>
          <div class="text-sub" style="margin-top:4px;">Monitor registered tablets, mobile devices, desktops, and workstations across authorized facilities.</div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" onclick="DeviceManagementPage.openEnrollModal()">
            ${MedoraComponents.getIcon('plus')} Enroll Device
          </button>
        </div>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'registered' ? 'active' : ''}" onclick="DeviceManagementPage.setTab('registered')">Registered Devices <span class="tab-count">${devices.length}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="DeviceManagementPage.setTab('history')">Device Activity History</button>
      </div>

      ${activeTab === 'registered' ? `
        <div class="filter-bar">
          <input type="text" class="filter-input" value="${searchQuery}" placeholder="Search device ID, name, department..." oninput="DeviceManagementPage.setSearch(this.value)" />
        </div>
        <div class="card">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Device ID</th>
                  <th>Device Name</th>
                  <th>Type</th>
                  <th>Operating System</th>
                  <th>Associated User</th>
                  <th>Department</th>
                  <th>Facility</th>
                  <th>Enrollment Date</th>
                  <th>Last Active</th>
                  <th>Device Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredDevices.map(d => `
                  <tr>
                    <td class="text-mono semibold">${d.id}</td>
                    <td class="semibold">${d.name}</td>
                    <td>${d.type}</td>
                    <td>${d.os}</td>
                    <td>${d.associatedUser || '<span class="text-sub">None</span>'}</td>
                    <td>${d.department}</td>
                    <td>${d.facility}</td>
                    <td>${d.enrollmentDate}</td>
                    <td>${d.lastActive}</td>
                    <td>${MedoraComponents.renderBadge(d.status)}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('device-management?id=${d.id}')">View Details</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="card">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Device ID</th>
                  <th>Device Name</th>
                  <th>Associated User</th>
                  <th>Timestamp</th>
                  <th>Activity Event</th>
                </tr>
              </thead>
              <tbody>
                ${activityRows.map(row => `
                  <tr>
                    <td class="text-mono semibold">${row.deviceId}</td>
                    <td class="semibold">${row.deviceName}</td>
                    <td>${row.user}</td>
                    <td>${row.time}</td>
                    <td>${row.event}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  }

  function renderDeviceDetail(container, deviceId) {
    const d = MedoraStore.getDeviceById(deviceId);
    if (!d) {
      container.innerHTML = `<div class="card card-padded"><p>Device not found.</p><button class="btn btn-secondary" onclick="MedoraRouter.navigate('device-management')">Back</button></div>`;
      return;
    }

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex; align-items:center; gap:12px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('device-management')">
            ${MedoraComponents.getIcon('chevronLeft')} Back
          </button>
          <div>
            <div style="display:flex; align-items:center; gap:10px;">
              <h1 style="margin:0;">${d.name}</h1>
              ${MedoraComponents.renderBadge(d.status)}
            </div>
            <div class="text-sub">Device ID: <span class="text-mono semibold">${d.id}</span> · ${d.facility}</div>
          </div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="DeviceManagementPage.openRemoteLogoutModal('${d.id}')">Remote Logout</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="DeviceManagementPage.openRemoteWipeModal('${d.id}')">Remote Wipe</button>
        </div>
      </div>

      <div class="card card-padded" style="margin-bottom:18px;">
        <h3 style="margin-bottom:14px;">Device Identification &amp; Registration</h3>
        <div class="detail-info-grid-4">
          <div><div class="info-field-label">Device ID</div><div class="info-field-value text-mono">${d.id}</div></div>
          <div><div class="info-field-label">Device Type</div><div class="info-field-value">${d.type}</div></div>
          <div><div class="info-field-label">Operating System</div><div class="info-field-value">${d.os}</div></div>
          <div><div class="info-field-label">Associated User (Read-Only)</div><div class="info-field-value">${d.associatedUser || 'None'}</div></div>
          <div><div class="info-field-label">Department</div><div class="info-field-value">${d.department}</div></div>
          <div><div class="info-field-label">Facility</div><div class="info-field-value">${d.facility}</div></div>
          <div><div class="info-field-label">Active Session Status</div><div class="info-field-value">${MedoraComponents.renderBadge(d.sessionStatus)}</div></div>
          <div><div class="info-field-label">Enrollment Status</div><div class="info-field-value">${MedoraComponents.renderBadge(d.enrollmentStatus)} (${d.enrollmentDate})</div></div>
        </div>
        <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border-light);">
          <div class="info-field-label">Security Capabilities</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
            ${d.securityCapabilities.map(c => `<span class="tag-chip">${c}</span>`).join('')}
          </div>
        </div>
      </div>

      ${d.wipeRequest ? `
        <div class="card card-padded" style="margin-bottom:18px; border:1px solid var(--critical-border); border-left:4px solid var(--critical); background:var(--critical-bg);">
          <h3 style="margin-bottom:12px; color:var(--critical-text);">Remote Wipe Authorization &amp; Status (Simulated)</h3>
          <div class="detail-info-grid-4">
            <div><div class="info-field-label">Wipe Scope</div><div class="info-field-value">${d.wipeRequest.wipeScope}</div></div>
            <div><div class="info-field-label">Requested By</div><div class="info-field-value">${d.wipeRequest.requestedBy}</div></div>
            <div><div class="info-field-label">Authorization Status</div><div class="info-field-value">${MedoraComponents.renderBadge(d.wipeRequest.authStatus)}</div></div>
            <div><div class="info-field-label">Authorization Reference</div><div class="info-field-value">${d.wipeRequest.authorizedBy || 'Pending Authorization'}</div></div>
            <div><div class="info-field-label">Related Ticket</div><div class="info-field-value text-mono">${d.wipeRequest.ticketId}</div></div>
            <div><div class="info-field-label">Execution Status</div><div class="info-field-value">${MedoraComponents.renderBadge(d.wipeRequest.executionStatus)}</div></div>
          </div>
          <div style="margin-top:10px;"><span class="info-field-label">Reason:</span> ${d.wipeRequest.reason}</div>
          <div style="margin-top:14px; display:flex; gap:10px; flex-wrap:wrap;">
            ${d.wipeRequest.authStatus === 'Pending Authorization' ? `
              <button type="button" class="btn btn-secondary btn-sm" onclick="DeviceManagementPage.recordAuthorization('${d.id}')">Record Security Authorization (Simulated)</button>
            ` : ''}
            ${d.wipeRequest.authStatus === 'Authorized' && d.wipeRequest.executionStatus !== 'Executed (Simulated)' ? `
              <button type="button" class="btn btn-danger btn-sm" onclick="DeviceManagementPage.confirmExecuteWipe('${d.id}')">Confirm &amp; Execute Simulated Wipe</button>
            ` : ''}
          </div>
        </div>
      ` : ''}

      <div class="dashboard-grid-2">
        <div class="card card-padded">
          <h3 style="margin-bottom:12px;">Device Activity History</h3>
          <div class="timeline-list">
            ${d.activityHistory.map(ev => `
              <div class="timeline-item">
                <span class="timeline-dot"></span>
                <div><div class="semibold">${ev.event}</div><div class="text-sub">${ev.time}</div></div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card card-padded">
          <h3 style="margin-bottom:12px;">Linked Support Tickets</h3>
          ${d.linkedTickets.length ? d.linkedTickets.map(tid => {
            const t = MedoraStore.getTicketById(tid);
            return t ? `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--border-light);">
                <div>
                  <div class="text-mono semibold">${t.id}</div>
                  <div class="text-sub">${t.title}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${t.id}')">View</button>
              </div>
            ` : '';
          }).join('') : `<div class="text-sub">No linked support tickets.</div>`}
        </div>
      </div>
    `;
  }

  function openEnrollModal() {
    MedoraComponents.openModal({
      title: 'Enroll New Device',
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group" id="fg-dev-name">
            <label class="form-label">Device Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="dev-name" placeholder="e.g. Nursing Tablet 4C" />
            <div class="form-error-msg">Device name is required.</div>
          </div>
          <div class="form-group">
            <label class="form-label">Device Type <span class="required">*</span></label>
            <select class="form-control" id="dev-type">
              <option value="Mobile">Mobile</option>
              <option value="Tablet">Tablet</option>
              <option value="Workstation">Workstation</option>
            </select>
          </div>
          <div class="form-group" id="fg-dev-ident">
            <label class="form-label">Device Identifier <span class="required">*</span></label>
            <input type="text" class="form-control text-mono" id="dev-ident" placeholder="Serial / MDM UUID" />
            <div class="form-error-msg">Device identifier is required.</div>
          </div>
          <div class="form-group">
            <label class="form-label">Operating System <span class="required">*</span></label>
            <input type="text" class="form-control" id="dev-os" value="iPadOS 18.0" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Facility <span class="required">*</span></label>
          <select class="form-control" id="dev-fac">
            ${MedoraData.FACILITIES.filter(f => f.id !== 'all').map(f => `<option value="${f.id}">${f.name}</option>`).join('')}
          </select>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-enroll-save">Enroll Device</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-enroll-save').addEventListener('click', () => {
          const name = overlay.querySelector('#dev-name').value.trim();
          const ident = overlay.querySelector('#dev-ident').value.trim();
          overlay.querySelector('#fg-dev-name').classList.toggle('has-error', !name);
          overlay.querySelector('#fg-dev-ident').classList.toggle('has-error', !ident);
          if (!name || !ident) return;
          MedoraStore.enrollDevice({
            name,
            type: overlay.querySelector('#dev-type').value,
            identifier: ident,
            os: overlay.querySelector('#dev-os').value.trim(),
            facilityId: overlay.querySelector('#dev-fac').value
          });
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Device "${name}" enrolled.`);
          render(document.getElementById('page-content'));
        });
      }
    });
  }

  function openRemoteLogoutModal(deviceId) {
    const d = MedoraStore.getDeviceById(deviceId);
    MedoraComponents.openModal({
      title: `Remote Logout — ${d.name}`,
      bodyHtml: `
        <div class="security-notice">${MedoraComponents.getIcon('lock')}<div>Simulates terminating the active MEDORA session on <strong>${d.name}</strong>${d.associatedUser ? ` (Associated User: ${d.associatedUser})` : ''}.</div></div>
        <div class="form-group" id="fg-rl-reason">
          <label class="form-label">Reason &amp; Confirmation Note <span class="required">*</span></label>
          <textarea class="form-control" id="rl-reason" placeholder="Enter reason for remote session termination..."></textarea>
          <div class="form-error-msg">Reason is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-rl-confirm">Confirm Remote Logout</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-rl-confirm').addEventListener('click', () => {
          const reason = overlay.querySelector('#rl-reason').value.trim();
          if (!reason) { overlay.querySelector('#fg-rl-reason').classList.add('has-error'); return; }
          MedoraStore.remoteLogoutDevice(deviceId, reason);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Simulated remote logout completed.');
          renderDeviceDetail(document.getElementById('page-content'), deviceId);
        });
      }
    });
  }

  function openRemoteWipeModal(deviceId) {
    const d = MedoraStore.getDeviceById(deviceId);
    if (d.wipeRequest) {
      MedoraComponents.showToast('A remote wipe request is already active on this device.');
      return;
    }
    MedoraComponents.openModal({
      title: `Request Remote Wipe (Simulated) — ${d.name}`,
      bodyHtml: `
        <div class="security-notice security-critical">${MedoraComponents.getIcon('alertTriangle')}<div><strong>Critical Security Action:</strong> Remote Wipe cannot execute without valid authorization and confirmation. All wipe actions are simulated and audit-logged.</div></div>
        <div class="form-group">
          <label class="form-label">Related Security Ticket</label>
          <input type="text" class="form-control text-mono" id="rw-ticket" value="${d.linkedTickets[0] || ''}" placeholder="e.g. TKT-1005" />
        </div>
        <div class="form-group" id="fg-rw-reason">
          <label class="form-label">Wipe Justification <span class="required">*</span></label>
          <textarea class="form-control" id="rw-reason" placeholder="Explain why remote wipe is required..."></textarea>
          <div class="form-error-msg">Justification is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" id="btn-rw-submit">Submit Wipe Request</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-rw-submit').addEventListener('click', () => {
          const reason = overlay.querySelector('#rw-reason').value.trim();
          if (!reason) { overlay.querySelector('#fg-rw-reason').classList.add('has-error'); return; }
          MedoraStore.requestRemoteWipe(deviceId, reason, overlay.querySelector('#rw-ticket').value.trim());
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Remote wipe request recorded; awaiting authorization.');
          renderDeviceDetail(document.getElementById('page-content'), deviceId);
        });
      }
    });
  }

  function recordAuthorization(deviceId) {
    MedoraComponents.openModal({
      title: 'Record Security Authorization (Simulated)',
      bodyHtml: `
        <div class="security-notice security-critical">${MedoraComponents.getIcon('shield')}<div>Enter authorization reference before simulated Remote Wipe can be confirmed.</div></div>
        <div class="form-group" id="fg-auth-ref">
          <label class="form-label">Authorization Reference <span class="required">*</span></label>
          <input type="text" class="form-control text-mono" id="wipe-auth-ref" value="AUTH-SEC-2026-105" />
          <div class="form-error-msg">Authorization reference is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-auth">Authorize Wipe</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-auth').addEventListener('click', () => {
          const ref = overlay.querySelector('#wipe-auth-ref').value.trim();
          if (!ref) { overlay.querySelector('#fg-auth-ref').classList.add('has-error'); return; }
          MedoraStore.approveRemoteWipe(deviceId, ref);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Security authorization recorded.');
          renderDeviceDetail(document.getElementById('page-content'), deviceId);
        });
      }
    });
  }

  function confirmExecuteWipe(deviceId) {
    MedoraComponents.openModal({
      title: 'Confirm Simulated Remote Wipe',
      bodyHtml: `
        <div class="security-notice security-critical">${MedoraComponents.getIcon('alertTriangle')}<div>This will execute a simulated remote wipe of MEDORA app data on device <strong>${deviceId}</strong> and log the action to the audit trail.</div></div>
        <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer;">
          <input type="checkbox" id="chk-wipe-exec" /> I confirm authorization is verified and want to execute this simulated wipe.
        </label>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" id="btn-exec-wipe" disabled>Execute Simulated Wipe</button>
      `,
      onRender: (overlay) => {
        const chk = overlay.querySelector('#chk-wipe-exec');
        const btn = overlay.querySelector('#btn-exec-wipe');
        chk.addEventListener('change', () => { btn.disabled = !chk.checked; });
        btn.addEventListener('click', () => {
          MedoraStore.executeRemoteWipe(deviceId);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Simulated remote wipe executed and audited.');
          renderDeviceDetail(document.getElementById('page-content'), deviceId);
        });
      }
    });
  }

  return {
    render,
    openEnrollModal,
    openRemoteLogoutModal,
    openRemoteWipeModal,
    recordAuthorization,
    confirmExecuteWipe,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); },
    setSearch: (q) => { searchQuery = q; render(document.getElementById('page-content')); }
  };
})();
