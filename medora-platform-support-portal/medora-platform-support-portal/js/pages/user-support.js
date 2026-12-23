/**
 * MEDORA PLATFORM SUPPORT PANEL — USER SUPPORT MODULE (PSUP-P1-002)
 * Account recovery, identity verification workflow, and full user account details.
 */

window.UserSupportPage = (function() {
  'use strict';

  let activeTab = 'all';
  let searchQuery = '';
  let roleFilter = 'all';
  let statusFilter = 'all';

  function render(container, params = {}) {
    if (params.id) {
      renderUserDetail(container, params.id);
      return;
    }
    if (params.tab) {
      activeTab = params.tab;
    }

    const users = MedoraStore.getUsers();
    const lockedUsers = users.filter(u => u.accountStatus === 'Locked');
    const recRequests = MedoraStore.getRecoveryRequests();
    const recHistory = MedoraStore.getRecoveryHistory();

    let filteredUsers = users.filter(u => {
      if (activeTab === 'locked' && u.accountStatus !== 'Locked') return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!u.name.toLowerCase().includes(q) && !u.medoraId.toLowerCase().includes(q) && !u.staffId.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      }
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.accountStatus !== statusFilter) return false;
      return true;
    });

    const roles = ['Doctor', 'Reception', 'Nurse', 'Laboratory', 'Pharmacy', 'Billing', 'Compliance Officer'];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>User Support &amp; Account Recovery</h1>
          <div class="text-sub" style="margin-top:4px;">Assist MEDORA staff with login issues, locked accounts, password recovery, and MFA resets.</div>
        </div>
      </div>

      <div class="security-notice">
        ${MedoraComponents.getIcon('shield')}
        <div><strong>Mandatory Identity Verification:</strong> All account recovery actions (Password Reset, Unlock Account, Reset MFA) require simulated identity verification and are logged in Audit &amp; Activity. Platform Support cannot view passwords or edit clinical permissions.</div>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'all' ? 'active' : ''}" onclick="UserSupportPage.setTab('all')">All Users <span class="tab-count">${users.length}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'locked' ? 'active' : ''}" onclick="UserSupportPage.setTab('locked')">Locked Accounts <span class="tab-count">${lockedUsers.length}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'requests' ? 'active' : ''}" onclick="UserSupportPage.setTab('requests')">Account Recovery Requests <span class="tab-count">${recRequests.length}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="UserSupportPage.setTab('history')">Recovery History <span class="tab-count">${recHistory.length}</span></button>
      </div>

      ${(activeTab === 'all' || activeTab === 'locked') ? `
        <div class="filter-bar">
          <input type="text" class="filter-input" id="usr-search" value="${searchQuery}" placeholder="Search name, MEDORA ID, Staff ID, email..." oninput="UserSupportPage.setSearch(this.value)" />
          <select class="filter-select" onchange="UserSupportPage.setRole(this.value)">
            <option value="all">All Roles</option>
            ${roles.map(r => `<option value="${r}" ${roleFilter === r ? 'selected' : ''}>${r}</option>`).join('')}
          </select>
          <select class="filter-select" onchange="UserSupportPage.setStatus(this.value)">
            <option value="all">All Account Statuses</option>
            <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Locked" ${statusFilter === 'Locked' ? 'selected' : ''}>Locked</option>
          </select>
        </div>

        <div class="card">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>User Name</th>
                  <th>MEDORA ID</th>
                  <th>Staff ID</th>
                  <th>Role</th>
                  <th>Facility</th>
                  <th>Registered Email</th>
                  <th>Account Status</th>
                  <th>MFA Status</th>
                  <th>Last Login</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredUsers.length ? filteredUsers.map(u => `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(u.name, 30)}
                        <span class="semibold">${u.name}</span>
                      </div>
                    </td>
                    <td class="text-mono">${u.medoraId}</td>
                    <td class="text-mono">${u.staffId}</td>
                    <td>${u.role}</td>
                    <td>${u.facility}</td>
                    <td class="truncate" style="max-width:180px;" title="${u.email}">${u.email}</td>
                    <td>${MedoraComponents.renderBadge(u.accountStatus)}</td>
                    <td>${MedoraComponents.renderBadge(u.mfaStatus)}</td>
                    <td>${u.lastLogin}</td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('user-support?id=${u.id}')">View Details</button>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="10" class="text-sub">No matching user accounts found.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${activeTab === 'requests' ? `
        <div class="card">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>User Name</th>
                  <th>MEDORA ID</th>
                  <th>Facility</th>
                  <th>Request Type</th>
                  <th>Submitted</th>
                  <th>Ticket</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${recRequests.map(r => `
                  <tr>
                    <td class="text-mono semibold">${r.id}</td>
                    <td class="semibold">${r.userName}</td>
                    <td class="text-mono">${r.medoraId}</td>
                    <td>${r.facility}</td>
                    <td>${r.requestType}</td>
                    <td>${r.submittedAt}</td>
                    <td><a href="javascript:void(0)" class="text-mono semibold" style="text-decoration:underline;" onclick="MedoraRouter.navigate('tickets?id=${r.ticketId}')">${r.ticketId}</a></td>
                    <td>${MedoraComponents.renderBadge(r.status)}</td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('user-support?id=${r.userId}')">Open Account</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${activeTab === 'history' ? `
        <div class="card">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Record ID</th>
                  <th>User</th>
                  <th>MEDORA ID</th>
                  <th>Action Performed</th>
                  <th>Verification Method</th>
                  <th>Ticket</th>
                  <th>Performed By</th>
                  <th>Timestamp</th>
                  <th>Outcome</th>
                </tr>
              </thead>
              <tbody>
                ${recHistory.map(h => `
                  <tr>
                    <td class="text-mono">${h.id}</td>
                    <td class="semibold">${h.userName}</td>
                    <td class="text-mono">${h.medoraId}</td>
                    <td>${h.action}</td>
                    <td>${h.method}</td>
                    <td class="text-mono">${h.ticketId}</td>
                    <td>${h.performedBy}</td>
                    <td>${h.timestamp}</td>
                    <td>${MedoraComponents.renderBadge(h.outcome)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  }

  function renderUserDetail(container, userId) {
    const user = MedoraStore.getUserById(userId);
    if (!user) {
      container.innerHTML = `<div class="card card-padded"><p>User record not found.</p><button class="btn btn-secondary" onclick="MedoraRouter.navigate('user-support')">Back to User Support</button></div>`;
      return;
    }

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex; align-items:center; gap:12px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('user-support')">
            ${MedoraComponents.getIcon('chevronLeft')} Back
          </button>
          <div>
            <h1>User Account Details</h1>
            <div class="text-sub">Technical identity &amp; access support record (Clinical data &amp; permissions restricted)</div>
          </div>
        </div>
      </div>

      <!-- Profile Summary Card -->
      <div class="card card-padded" style="margin-bottom:18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:16px;">
            ${MedoraComponents.renderAvatar(user.name, 56)}
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="margin:0;">${user.name}</h2>
                ${MedoraComponents.renderBadge(user.accountStatus)}
              </div>
              <div class="text-sub" style="margin-top:4px;">
                MEDORA ID: <span class="text-mono semibold">${user.medoraId}</span> · Staff ID: <span class="text-mono semibold">${user.staffId}</span> · Role: <strong>${user.role}</strong> · ${user.facility}
              </div>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="UserSupportPage.openRecoveryModal('${user.id}', 'Reset Password')">
              ${MedoraComponents.getIcon('key')} Reset Password
            </button>
            <button type="button" class="btn btn-primary btn-sm" ${user.accountStatus !== 'Locked' ? 'disabled title="Available only for locked accounts"' : ''} onclick="UserSupportPage.openRecoveryModal('${user.id}', 'Unlock Account')">
              ${MedoraComponents.getIcon('lock')} Unlock Account
            </button>
            <button type="button" class="btn btn-outline-dark btn-sm" onclick="UserSupportPage.openRecoveryModal('${user.id}', 'Reset MFA')">
              ${MedoraComponents.getIcon('shield')} Reset MFA
            </button>
          </div>
        </div>
      </div>

      <!-- Balanced 4-Column Account Information Grid -->
      <div class="card card-padded" style="margin-bottom:18px;">
        <h3 style="margin-bottom:14px;">Account Information</h3>
        <div class="detail-info-grid-4">
          <div>
            <div class="info-field-label">Registered Email</div>
            <div class="info-field-email" title="${user.email}">${user.email}</div>
          </div>
          <div>
            <div class="info-field-label">Assigned Portal</div>
            <div class="info-field-value">${user.assignedPortal}</div>
          </div>
          <div>
            <div class="info-field-label">Account Status</div>
            <div class="info-field-value">${MedoraComponents.renderBadge(user.accountStatus)}</div>
          </div>
          <div>
            <div class="info-field-label">MFA Status</div>
            <div class="info-field-value">${MedoraComponents.renderBadge(user.mfaStatus)}</div>
          </div>
          <div>
            <div class="info-field-label">Associated Facilities</div>
            <div class="info-field-value">${user.associatedFacilities.join(', ')}</div>
          </div>
          <div>
            <div class="info-field-label">Last Successful Login</div>
            <div class="info-field-value">${user.lastLogin}</div>
          </div>
          <div>
            <div class="info-field-label">Recent Failed Attempts</div>
            <div class="info-field-value" style="${user.failedAttempts >= 3 ? 'color:var(--critical-text); font-weight:700;' : ''}">${user.failedAttempts}${user.failedAttempts >= 3 ? ' (Security Threshold Exceeded)' : ''}</div>
          </div>
          <div>
            <div class="info-field-label">Clinical Access Scope</div>
            <div class="info-field-value text-sub">Restricted (Read-Only Support View)</div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid-2">
        <!-- Active Sessions -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('devices')} Active &amp; Recent Sessions</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>IP Address</th>
                  <th>Started</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${user.activeSessions.length ? user.activeSessions.map(s => `
                  <tr>
                    <td class="semibold">${s.deviceName}</td>
                    <td class="text-mono">${s.ip}</td>
                    <td>${s.startedAt}</td>
                    <td>${MedoraComponents.renderBadge(s.status)}</td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('device-management?id=${s.deviceId}')">View Details</button>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="5" class="text-sub">No active sessions recorded.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Linked Support Tickets -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('tickets')} Linked Support Tickets</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${user.linkedTickets.length ? user.linkedTickets.map(tid => {
                  const t = MedoraStore.getTicketById(tid);
                  return t ? `
                    <tr>
                      <td class="text-mono semibold">${t.id}</td>
                      <td class="truncate" style="max-width:200px;">${t.title}</td>
                      <td>${MedoraComponents.renderBadge(t.status)}</td>
                      <td style="text-align:right;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${t.id}')">View Details</button>
                      </td>
                    </tr>
                  ` : '';
                }).join('') : `<tr><td colspan="4" class="text-sub">No linked support tickets.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Previous Support Actions -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">${MedoraComponents.getIcon('clock')} Previous Support Actions</div>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Action</th>
                <th>Performed By</th>
                <th>Ticket Ref</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              ${user.supportActions.length ? user.supportActions.map(sa => `
                <tr>
                  <td>${sa.date}</td>
                  <td class="semibold">${sa.action}</td>
                  <td>${sa.by}</td>
                  <td class="text-mono">${sa.ticket}</td>
                  <td>${sa.reason}</td>
                </tr>
              `).join('') : `<tr><td colspan="5" class="text-sub">No prior account recovery actions recorded.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openRecoveryModal(userId, actionType) {
    const user = MedoraStore.getUserById(userId);
    if (!user) return;
    if (actionType === 'Unlock Account' && user.accountStatus !== 'Locked') {
      MedoraComponents.showToast('Unlock Account is available only for locked accounts.');
      return;
    }

    let verified = false;
    const isResetPass = actionType === 'Reset Password';
    const isUnlock = actionType === 'Unlock Account';
    const isResetMfa = actionType === 'Reset MFA';

    const noticeText = isResetPass
      ? 'Simulates sending a secure password recovery link to the registered contact. Existing passwords are never displayed.'
      : isUnlock
        ? 'Unlocks the locked staff account after identity verification without automatically resetting password or MFA.'
        : 'Invalidates existing MFA enrollment and requires secure re-enrollment. Mandatory MFA cannot be permanently disabled.';

    const reasonLabel = isResetPass
      ? 'Password Recovery Reason'
      : isUnlock
        ? 'Unlock Reason'
        : 'MFA Reset Reason';

    const submitLabel = isResetPass
      ? 'Send Password Reset Link'
      : isUnlock
        ? 'Confirm Account Unlock'
        : 'Confirm MFA Reset';

    const extraInfoHtml = isUnlock
      ? `
        <div><div class="info-field-label">Current Account Status</div><div>${MedoraComponents.renderBadge(user.accountStatus)}</div></div>
        <div><div class="info-field-label">Account Lock Reason</div><div class="info-field-value">${user.lockReason || 'Multiple failed login attempts'}</div></div>
        <div><div class="info-field-label">Recent Failed Attempts</div><div class="info-field-value" style="color:var(--critical-text); font-weight:700;">${user.failedAttempts}</div></div>
      `
      : isResetMfa
        ? `<div><div class="info-field-label">Current MFA Status</div><div>${MedoraComponents.renderBadge(user.mfaStatus)}</div></div>`
        : '';

    MedoraComponents.openModal({
      title: `${actionType} — Identity Verification`,
      bodyHtml: `
        <div class="security-notice">
          ${MedoraComponents.getIcon('shield')}
          <div>${noticeText}</div>
        </div>

        <div class="detail-info-grid" style="margin-bottom:16px; background:#FAFAFA; padding:12px; border-radius:8px; border:1px solid var(--border-color);">
          <div><div class="info-field-label">Selected User</div><div class="semibold">${user.name}</div></div>
          <div><div class="info-field-label">MEDORA ID</div><div class="text-mono semibold">${user.medoraId}</div></div>
          <div><div class="info-field-label">Action</div><div class="semibold">${actionType}</div></div>
          ${extraInfoHtml}
        </div>

        <div class="form-group">
          <label class="form-label">Approved Identity Verification Method <span class="required">*</span></label>
          <select class="form-control" id="rec-ver-method">
            <option value="Registered Email + Simulated OTP">Registered Email + Simulated OTP</option>
            <option value="Supervisor Callback + Staff ID">Supervisor Callback + Staff ID</option>
            <option value="Facility Manager Confirmation">Facility Manager Confirmation</option>
          </select>
        </div>

        <div class="form-group" style="display:flex; align-items:center; justify-content:space-between; background:#F4F4F4; padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
          <div>
            <div class="info-field-label">Verification Status</div>
            <div id="rec-ver-status-text" class="semibold">Pending Simulated Verification</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-complete-ver">Complete Verification</button>
        </div>

        <div class="form-group">
          <label class="form-label">Related Ticket Reference (If Applicable)</label>
          <input type="text" class="form-control text-mono" id="rec-ticket-ref" value="${user.linkedTickets[0] || ''}" placeholder="e.g. TKT-1001" />
        </div>

        <div class="form-group" id="fg-rec-reason">
          <label class="form-label">${reasonLabel} <span class="required">*</span></label>
          <textarea class="form-control" id="rec-reason" placeholder="Document the verified reason..."></textarea>
          <div class="form-error-msg">Please enter a ${reasonLabel.toLowerCase()}.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-recovery" disabled>${submitLabel}</button>
      `,
      onRender: (overlay) => {
        const verBtn = overlay.querySelector('#btn-complete-ver');
        const statusTxt = overlay.querySelector('#rec-ver-status-text');
        const confirmBtn = overlay.querySelector('#btn-confirm-recovery');

        verBtn.addEventListener('click', () => {
          verified = true;
          statusTxt.textContent = 'Verified (Simulated)';
          verBtn.textContent = 'Verified ✓';
          verBtn.disabled = true;
          confirmBtn.disabled = false;
        });

        confirmBtn.addEventListener('click', () => {
          if (!verified) return;
          const reason = overlay.querySelector('#rec-reason').value.trim();
          if (!reason) {
            overlay.querySelector('#fg-rec-reason').classList.add('has-error');
            return;
          }
          const method = overlay.querySelector('#rec-ver-method').value;
          const ticketRef = overlay.querySelector('#rec-ticket-ref').value.trim();
          MedoraStore.performUserRecovery(user.id, actionType, method, ticketRef, reason);
          MedoraComponents.closeModal();
          const toastMsg = isResetPass
            ? `Simulated password reset link sent to ${user.email}.`
            : `${actionType} completed (Simulated) & logged to Audit.`;
          MedoraComponents.showToast(toastMsg);
          renderUserDetail(document.getElementById('page-content'), user.id);
        });
      }
    });
  }

  return {
    render,
    openRecoveryModal,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); },
    setSearch: (q) => { searchQuery = q; render(document.getElementById('page-content')); },
    setRole: (r) => { roleFilter = r; render(document.getElementById('page-content')); },
    setStatus: (s) => { statusFilter = s; render(document.getElementById('page-content')); }
  };
})();
