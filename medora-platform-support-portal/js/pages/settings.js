/**
 * MEDORA PLATFORM SUPPORT PANEL — SETTINGS, PROFILE & AUDIT LOG REVIEW (PSUP-P1-011 & PSUP-P1-008)
 * Matches MEDORA two-column Settings & Profile structure.
 */

window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'profile'; // 'profile', 'security', 'leave', 'notifications', 'audit'
  let activeLeaveTab = 'requests'; // 'requests', 'history', 'availability'
  let activeAuditTab = 'activity'; // 'activity', 'login', 'config'
  let isEditingProfile = false;

  
  function _mountMedoraHrSettingsV2(container) {
    try {
      if (!container || !window.MedoraSettingsV2) return;
      let host = container.querySelector('#medoraHrSettingsV2Mount');
      if (!host) {
        host = document.createElement('div');
        host.id = 'medoraHrSettingsV2Mount';
        host.style.marginTop = '18px';
        const header = document.createElement('div');
        header.style.cssText = 'font-size:12px;font-weight:700;color:#6B7280;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;';
        header.textContent = 'HR Profile, Shifts & Leave (Synced)';
        const inner = document.createElement('div');
        host.appendChild(header);
        host.appendChild(inner);
        container.appendChild(host);
        const sup = (window.MedoraStore && window.MedoraStore.getProfile) ? (window.MedoraStore.getProfile() || {}) : {};
        window.MedoraSettingsV2.render(inner, {
          name: sup.name || 'Platform Support Engineer',
          accountId: sup.id || sup.employeeId || sup.staffId || '',
          employeeId: sup.id || sup.employeeId || sup.staffId || '',
          role: sup.role || 'Platform Support',
          department: sup.department || 'IT & Platform Support',
          email: sup.email || ''
        }, { portal: 'medora-platform-support-portal' });
      }
    } catch (_e) {}
  }

  function render(container, params = {}) {
    /* duplicate bottom HR settings mount disabled */
    if (params.section) {
      activeSection = params.section;
    }
    const profile = MedoraStore.getProfile();
    const facility = MedoraStore.getActiveFacility();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Settings &amp; Governance</h1>
          <div class="text-sub" style="margin-top:4px;">Profile Settings, Account &amp; Security, Notification Preferences, and Read-Only Audit &amp; Activity Logs.</div>
        </div>
      </div>

      <!-- Profile Header Card (Consistent with MEDORA Doctor & Reception Portals) -->
      <div class="card card-padded" style="margin-bottom:20px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:16px;">
            ${MedoraComponents.renderAvatar(profile.name, 62)}
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="margin:0;">${profile.name}</h2>
                ${MedoraComponents.renderBadge(profile.accountStatus)}
                <span class="tag-chip text-mono">Staff ID: ${profile.staffId}</span>
                <span class="tag-chip">${profile.role}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                Department: <strong>${profile.department}</strong> · MFA: <strong>${profile.mfaStatus}</strong> · Last Login: ${profile.lastLogin}
              </div>
              <div class="text-sub" style="margin-top:2px;">
                Authorized Scope: <strong>${facility.name}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Two-Column Settings Layout -->
      <div class="settings-layout">
        <div class="card" style="padding:8px 0;">
          <div style="padding:8px 16px; font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em;">Settings Navigation</div>
          <div class="settings-nav-item ${activeSection === 'profile' ? 'active' : ''}" onclick="SettingsPage.switchSection('profile')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('user')} Profile Settings</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'shifts' ? 'active' : ''}" onclick="SettingsPage.switchSection('shifts')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('calendar')} Shift Details</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'leave' ? 'active' : ''}" onclick="SettingsPage.switchSection('leave')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('calendar')} Leave &amp; Holidays</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'attendance' ? 'active' : ''}" onclick="SettingsPage.switchSection('attendance')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('clock') || MedoraComponents.getIcon('calendar')} My Attendance</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'payslips' ? 'active' : ''}" onclick="SettingsPage.switchSection('payslips')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('shield')} My Payslips</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'notifications' ? 'active' : ''}" onclick="SettingsPage.switchSection('notifications')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('bell')} Notification Preferences</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'security' ? 'active' : ''}" onclick="SettingsPage.switchSection('security')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('lock')} Security &amp; Authentication</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
          <div class="settings-nav-item ${activeSection === 'audit' ? 'active' : ''}" onclick="SettingsPage.switchSection('audit')">
            <span style="display:flex; align-items:center; gap:10px;">${MedoraComponents.getIcon('shield')} Audit Log</span>
            ${MedoraComponents.getIcon('chevronRight')}
          </div>
        </div>

        <div class="card card-padded">
          ${renderSectionContent(profile)}
        </div>
      </div>
    `;
  }

  function renderSectionContent(profile) {
    if (['shifts', 'leave', 'attendance', 'payslips'].includes(activeSection) && window.MedoraSettingsV2 && typeof window.MedoraSettingsV2.renderPanel === 'function') {
      return window.MedoraSettingsV2.renderPanel(activeSection, {
        name: profile.name || 'Platform Support Officer',
        accountId: profile.staffId || 'PSUP-2026-001',
        staffId: profile.staffId || 'PSUP-2026-001',
        employeeId: profile.staffId || 'PSUP-2026-001',
        role: profile.role || 'Platform Support Officer',
        department: profile.department || 'Platform & IT Support',
        email: profile.email || '',
        phone: profile.phone || '',
        shift: profile.workingHours || '08:00 AM – 05:00 PM',
        hospital: 'St. Jude Medical Center',
        currency: 'GHS'
      }, { portal: 'medora-platform-support-portal', onRefresh: () => SettingsPage.switchSection(activeSection) });
    }
    if (activeSection === 'profile') {
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h3>Profile Settings</h3>
            <div class="text-sub">Only permitted personal contact details may be updated. Staff ID, role, and facility access are read-only.</div>
          </div>
          ${!isEditingProfile ? `<button type="button" class="btn btn-secondary btn-sm" onclick="SettingsPage.toggleEditProfile(true)">Edit Profile</button>` : ''}
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-control" id="prof-name" value="${profile.name}" ${isEditingProfile ? '' : 'readonly'} />
          </div>
          <div class="form-group">
            <label class="form-label">Staff ID (Read-Only)</label>
            <input type="text" class="form-control text-mono" value="${profile.staffId}" readonly disabled />
          </div>
          <div class="form-group">
            <label class="form-label">Role (Read-Only)</label>
            <input type="text" class="form-control" value="${profile.role}" readonly disabled />
          </div>
          <div class="form-group">
            <label class="form-label">Department (Read-Only)</label>
            <input type="text" class="form-control" value="${profile.department}" readonly disabled />
          </div>
          <div class="form-group">
            <label class="form-label">Registered Email</label>
            <input type="email" class="form-control" id="prof-email" value="${profile.email}" ${isEditingProfile ? '' : 'readonly'} />
          </div>
          <div class="form-group">
            <label class="form-label">Phone Number</label>
            <input type="text" class="form-control" id="prof-phone" value="${profile.phone}" ${isEditingProfile ? '' : 'readonly'} />
          </div>
          <div class="form-group">
            <label class="form-label">Account Status</label>
            <input type="text" class="form-control" value="${profile.accountStatus}" readonly disabled />
          </div>
          <div class="form-group">
            <label class="form-label">MFA Status</label>
            <input type="text" class="form-control" value="${profile.mfaStatus}" readonly disabled />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Associated Facilities (Read-Only)</label>
          <input type="text" class="form-control" value="${profile.associatedFacilities.join(', ')}" readonly disabled />
        </div>

        <div class="form-group">
          <label class="form-label">Last Login</label>
          <input type="text" class="form-control" value="${profile.lastLogin}" readonly disabled />
        </div>

        ${isEditingProfile ? `
          <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:16px;">
            <button type="button" class="btn btn-secondary" onclick="SettingsPage.toggleEditProfile(false)">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="SettingsPage.saveProfile()">Save Changes</button>
          </div>
        ` : ''}
      `;
    }

    if (activeSection === 'security') {
      return `
        <h3 style="margin-bottom:4px;">Account &amp; Security</h3>
        <div class="text-sub" style="margin-bottom:16px;">Manage password rotation, mandatory MFA status, and active session controls.</div>

        <div class="security-notice">
          ${MedoraComponents.getIcon('shield')}
          <div><strong>Mandatory MFA Policy:</strong> Multi-Factor Authentication is enforced for all Platform Support officers and cannot be disabled.</div>
        </div>

        <div class="detail-info-grid" style="margin-bottom:18px; padding:14px; background:#FAFAFA; border:1px solid var(--border-color); border-radius:8px;">
          <div><div class="info-field-label">MFA Status</div><div>${MedoraComponents.renderBadge('Enabled (Mandatory)')}</div></div>
          <div><div class="info-field-label">Current Session</div><div class="semibold">Support Workstation 01 (Active)</div></div>
          <div><div class="info-field-label">Last Authenticated</div><div>${profile.lastLogin}</div></div>
        </div>

        <h4 style="margin-bottom:10px;">Change Password (Simulated)</h4>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Current Password</label>
            <input type="password" class="form-control" id="sec-curr-pass" placeholder="Enter current password" />
          </div>
          <div class="form-group">
            <label class="form-label">New Password</label>
            <input type="password" class="form-control" id="sec-new-pass" placeholder="Minimum 8 characters" />
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:8px;">
          <button type="button" class="btn btn-primary" onclick="SettingsPage.changePassword()">Update Password</button>
          <button type="button" class="btn btn-secondary" onclick="MedoraApp.logout()">${MedoraComponents.getIcon('logOut')} Sign Out</button>
        </div>
      `;
    }

    if (activeSection === 'leave') {
      return renderLeaveAvailabilitySection();
    }

    if (activeSection === 'notifications') {
      const prefs = MedoraStore.getNotificationPrefs();
      return `
        <h3 style="margin-bottom:4px;">Notification Preferences</h3>
        <div class="text-sub" style="margin-bottom:16px;">Configure technical operational alerts. Mandatory critical notifications remain enabled by policy.</div>

        <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:18px;">
          <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:8px;">
            <div><div class="semibold">Ticket Assignment Notifications</div><div class="text-sub">Notify when tickets are assigned or escalated to you</div></div>
            <input type="checkbox" id="pref-tickets" ${prefs.ticketAssignments ? 'checked' : ''} />
          </label>
          <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:8px;">
            <div><div class="semibold">Integration Alerts</div><div class="text-sub">HL7/FHIR, SMS, Payment, and Email gateway alerts</div></div>
            <input type="checkbox" id="pref-integrations" ${prefs.integrationAlerts ? 'checked' : ''} />
          </label>
          <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:8px; background:#F8F8F8;">
            <div><div class="semibold">Server Alerts (Mandatory)</div><div class="text-sub">Critical platform availability &amp; API outages</div></div>
            <input type="checkbox" checked disabled />
          </label>
          <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:8px; background:#F8F8F8;">
            <div><div class="semibold">Backup Alerts (Mandatory)</div><div class="text-sub">Scheduled backup failures and recovery warnings</div></div>
            <input type="checkbox" checked disabled />
          </label>
          <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:8px; background:#F8F8F8;">
            <div><div class="semibold">Security Notifications (Mandatory)</div><div class="text-sub">Account lockouts, MFA resets, and remote wipe requests</div></div>
            <input type="checkbox" checked disabled />
          </label>
        </div>
        <button type="button" class="btn btn-primary" onclick="SettingsPage.saveNotifPrefs()">Save Preferences</button>
      `;
    }

    // Audit & Activity (PSUP-P1-008)
    const auditLogs = MedoraStore.getAuditLogs();
    const loginHist = MedoraStore.getLoginHistory();
    const cfgChanges = MedoraStore.getConfigChanges();

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3>Audit &amp; Activity (Read-Only)</h3>
          <div class="text-sub">Immutable technical support audit trail. Editing or deleting audit records is disabled.</div>
        </div>
        <span class="tag-chip">Read-Only Ledger</span>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeAuditTab === 'activity' ? 'active' : ''}" onclick="SettingsPage.setAuditTab('activity')">Support Activity Log <span class="tab-count">${auditLogs.length}</span></button>
        <button type="button" class="tab-btn ${activeAuditTab === 'login' ? 'active' : ''}" onclick="SettingsPage.setAuditTab('login')">Login History <span class="tab-count">${loginHist.length}</span></button>
        <button type="button" class="tab-btn ${activeAuditTab === 'config' ? 'active' : ''}" onclick="SettingsPage.setAuditTab('config')">Configuration Changes <span class="tab-count">${cfgChanges.length}</span></button>
      </div>

      <div class="table-responsive">
        ${activeAuditTab === 'activity' ? `
          <table class="table">
            <thead><tr><th>Audit ID</th><th>Staff Name</th><th>Staff ID</th><th>Action Performed</th><th>Affected User / Device</th><th>Ticket</th><th>Timestamp</th><th>Outcome</th><th style="text-align:right;">Action</th></tr></thead>
            <tbody>
              ${auditLogs.map(a => `
                <tr>
                  <td class="text-mono semibold">${a.id}</td>
                  <td>${a.staffName}</td>
                  <td class="text-mono">${a.staffId}</td>
                  <td class="semibold">${a.action}</td>
                  <td>${a.target}</td>
                  <td class="text-mono">${a.ticketId}</td>
                  <td>${a.timestamp}</td>
                  <td>${MedoraComponents.renderBadge(a.outcome)}</td>
                  <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm" onclick="SystemMonitoringPage.viewDetails('${a.id} — ${a.action}', 'Performed by ${a.staffName} (${a.staffId}) on ${a.target}. Outcome: ${a.outcome}.')">View Details</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : activeAuditTab === 'login' ? `
          <table class="table">
            <thead><tr><th>User / Staff ID</th><th>Login Date</th><th>Login Result</th><th>Device</th><th>Session Status</th><th>Security Info</th></tr></thead>
            <tbody>
              ${loginHist.map(l => `
                <tr>
                  <td class="semibold">${l.userId}</td>
                  <td>${l.date}</td>
                  <td>${MedoraComponents.renderBadge(l.result)}</td>
                  <td>${l.device}</td>
                  <td>${MedoraComponents.renderBadge(l.sessionStatus)}</td>
                  <td>${l.securityInfo}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : `
          <table class="table">
            <thead><tr><th>Change ID</th><th>Configuration Name</th><th>Changed By</th><th>Change Date</th><th>Summary</th><th>Auth Ref</th><th>Outcome</th></tr></thead>
            <tbody>
              ${cfgChanges.map(c => `
                <tr>
                  <td class="text-mono semibold">${c.id}</td>
                  <td class="semibold">${c.name}</td>
                  <td>${c.changedBy}</td>
                  <td>${c.date}</td>
                  <td>${c.summary}</td>
                  <td class="text-mono">${c.authRef}</td>
                  <td>${MedoraComponents.renderBadge(c.outcome)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    `;
  }

  function renderLeaveAvailabilitySection() {
    const profile = MedoraStore.getProfile();
    const isOnline = profile.onlineStatus !== 'Offline';
    const allLeaves = MedoraStore.getLeaveRequests();
    const upcomingApproved = allLeaves.filter(l => l.status === 'Approved');

    return `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:18px; flex-wrap:wrap; gap:12px;">
        <div>
          <h3>My Availability &amp; Leave</h3>
          <div class="text-sub" style="margin-top:2px;">View your working hours and track your leave requests.</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="SettingsPage.openApplyLeaveModal()">
          ${MedoraComponents.getIcon('plus')} Apply for Leave
        </button>
      </div>

      <!-- Two Compact Overview Cards -->
      <div class="form-grid-2" style="margin-bottom:20px;">
        <div class="stat-card" style="min-height:92px;">
          <div class="stat-top">
            <span class="stat-label">Assigned Working Hours</span>
            <div class="stat-icon-wrapper">${MedoraComponents.getIcon('clock')}</div>
          </div>
          <div class="stat-value" style="font-size:18px;">08:00 AM – 05:00 PM</div>
          <div class="stat-meta">Monday – Friday · Platform Support Shift</div>
        </div>

        <div class="stat-card alt-kpi" style="min-height:92px;">
          <div class="stat-top">
            <span class="stat-label">Current Portal Availability</span>
            <div class="stat-icon-wrapper">${MedoraComponents.getIcon('user')}</div>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin:6px 0 4px 0;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="width:9px; height:9px; border-radius:50%; background:${isOnline ? '#202020' : '#999999'}; display:inline-block;"></span>
              <span class="stat-value" style="font-size:18px; margin:0;">${isOnline ? 'Online' : 'Offline'}</span>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.updateOnlineStatus('${isOnline ? 'Offline' : 'Online'}'); SettingsPage.switchSection('leave');">
              Set ${isOnline ? 'Offline' : 'Online'}
            </button>
          </div>
          <div class="stat-meta">Synchronized with top-bar availability</div>
        </div>
      </div>

      <!-- Upcoming Approved Leave -->
      <div style="margin-bottom:20px;">
        <h4 style="font-size:13.5px; font-weight:600; margin-bottom:10px;">Upcoming Approved Leave</h4>
        ${upcomingApproved.length ? `
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${upcomingApproved.slice(0, 2).map(l => `
              <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:8px; background:#FAFAFA; flex-wrap:wrap; gap:8px;">
                <div>
                  <div class="semibold">${l.leaveType} <span class="text-sub">(${l.startDate} → ${l.endDate})</span></div>
                  <div class="text-sub">${l.reason}</div>
                </div>
                ${MedoraComponents.renderBadge(l.status)}
              </div>
            `).join('')}
          </div>
        ` : `<div class="text-sub" style="padding:12px 14px; border:1px solid var(--border-color); border-radius:8px; background:#FAFAFA;">No upcoming approved leave scheduled.</div>`}
      </div>

      <!-- My Leave Requests Table -->
      <div>
        <h4 style="font-size:13.5px; font-weight:600; margin-bottom:10px;">My Leave Requests</h4>
        <div class="card" style="box-shadow:none;">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Leave Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${allLeaves.map(l => `
                  <tr>
                    <td class="semibold">${l.leaveType}</td>
                    <td>${l.startDate}</td>
                    <td>${l.endDate}</td>
                    <td>${MedoraComponents.renderBadge(l.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openApplyLeaveModal() {
    MedoraComponents.openModal({
      title: 'Apply for Leave',
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Leave Type</label>
            <select class="form-control" id="lv-type">
              <option>Annual Leave</option><option>Sick Leave</option><option>Casual Leave</option><option>Emergency Leave</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Handoff Backup Officer</label>
            <select class="form-control" id="lv-handoff">
              ${MedoraData.TEAM_MEMBERS.filter(m => m !== 'Unassigned' && !m.includes('Alex Morgan')).map(m => `<option value="${m}">${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" id="fg-lv-start">
            <label class="form-label">Start Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="lv-start" value="2026-12-28" />
          </div>
          <div class="form-group" id="fg-lv-end">
            <label class="form-label">End Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="lv-end" value="2026-12-29" />
          </div>
        </div>
        <div class="form-group" id="fg-lv-reason">
          <label class="form-label">Reason <span class="required">*</span></label>
          <textarea class="form-control" id="lv-reason" placeholder="Provide operational handoff notes or leave reason..."></textarea>
          <div class="form-error-msg">Reason is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-leave">Submit Leave Request</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-submit-leave').addEventListener('click', () => {
          const reason = overlay.querySelector('#lv-reason').value.trim();
          const startDate = overlay.querySelector('#lv-start').value;
          const endDate = overlay.querySelector('#lv-end').value;
          if (!reason || !startDate || !endDate) {
            overlay.querySelector('#fg-lv-reason').classList.toggle('has-error', !reason);
            return;
          }
          const rec = MedoraStore.applyLeave({
            leaveType: overlay.querySelector('#lv-type').value,
            startDate,
            endDate,
            reason,
            handoffOfficer: overlay.querySelector('#lv-handoff').value
          });
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Leave request ${rec.id} submitted.`);
          render(document.getElementById('page-content'));
        });
      }
    });
  }

  function viewLeaveDetails(leaveId) {
    const l = MedoraStore.getLeaveRequests().find(x => x.id === leaveId);
    if (!l) return;
    MedoraComponents.openModal({
      title: `Leave Request — ${l.id}`,
      bodyHtml: `
        <div class="detail-info-grid" style="margin-bottom:12px;">
          <div><div class="info-field-label">Leave Type</div><div class="semibold">${l.leaveType}</div></div>
          <div><div class="info-field-label">Duration</div><div>${l.startDate} → ${l.endDate} (${l.totalDays}d)</div></div>
          <div><div class="info-field-label">Status</div><div>${MedoraComponents.renderBadge(l.status)}</div></div>
        </div>
        <div class="info-field-label">Handoff Officer</div>
        <div style="margin-bottom:10px;">${l.handoffOfficer}</div>
        <div class="info-field-label">Reason</div>
        <p style="margin-top:4px;">${l.reason}</p>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  return {
    render,
    switchSection: (sec) => { activeSection = sec; isEditingProfile = false; render(document.getElementById('page-content')); },
    setLeaveTab: (t) => { activeLeaveTab = t; render(document.getElementById('page-content')); },
    openApplyLeaveModal,
    viewLeaveDetails,
    saveAvailability: () => {
      const workingDays = Array.from(document.querySelectorAll('.avail-day-chk:checked')).map(c => c.value);
      MedoraStore.updateAvailabilitySettings({
        shiftHours: document.getElementById('avail-shift').value,
        handoffBackupOfficer: document.getElementById('avail-handoff').value,
        workingDays,
        onCallRotation: document.getElementById('avail-oncall').checked,
        autoRouteTicketsWhenUnavailable: document.getElementById('avail-autoroute').checked
      });
      MedoraComponents.showToast('Staff availability settings saved.');
    },
    setAuditTab: (t) => { activeAuditTab = t; render(document.getElementById('page-content')); },
    toggleEditProfile: (flag) => { isEditingProfile = flag; render(document.getElementById('page-content')); },
    saveProfile: () => {
      const profile = MedoraStore.getProfile();
      const name = document.getElementById('prof-name').value.trim();
      const email = document.getElementById('prof-email').value.trim();
      const phone = document.getElementById('prof-phone').value.trim();
      if (!name || !email) {
        MedoraComponents.showToast('Full Name and Registered Email are required.');
        return;
      }

      const emailChanged = email !== profile.email;
      const phoneChanged = phone !== profile.phone;

      if (!emailChanged && !phoneChanged) {
        MedoraStore.updateProfile({ name, email, phone });
        isEditingProfile = false;
        MedoraComponents.showToast('Profile updated.');
        render(document.getElementById('page-content'));
        return;
      }

      const changedLabels = [
        emailChanged ? `Registered Email (${email})` : '',
        phoneChanged ? `Phone Number (${phone})` : ''
      ].filter(Boolean).join(' and ');

      MedoraComponents.openModal({
        title: 'Verify Contact Change (Simulated)',
        bodyHtml: `
          <div class="security-notice">
            ${MedoraComponents.getIcon('shield')}
            <div>Verification is required before updating ${changedLabels}. Simulated OTP code: <strong class="text-mono">482910</strong></div>
          </div>
          <div class="form-group" id="fg-prof-otp">
            <label class="form-label">6-Digit Verification Code <span class="required">*</span></label>
            <input type="text" class="form-control text-mono" id="prof-otp-input" value="482910" maxlength="6" placeholder="Enter 6-digit code" />
            <div class="form-error-msg">Enter a valid 6-digit verification code.</div>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-verify-prof-save">Verify &amp; Save Changes</button>
        `,
        onRender: (overlay) => {
          overlay.querySelector('#btn-verify-prof-save').addEventListener('click', () => {
            const code = overlay.querySelector('#prof-otp-input').value.trim();
            if (!/^\d{6}$/.test(code)) {
              overlay.querySelector('#fg-prof-otp').classList.add('has-error');
              return;
            }
            MedoraStore.updateProfile({ name, email, phone });
            isEditingProfile = false;
            MedoraComponents.closeModal();
            MedoraComponents.showToast('Contact change verified & profile updated.');
            render(document.getElementById('page-content'));
          });
        }
      });
    },
    changePassword: () => {
      const curr = document.getElementById('sec-curr-pass').value;
      const next = document.getElementById('sec-new-pass').value;
      if (!curr || next.length < 8) {
        MedoraComponents.showToast('Enter current password and a new password (min 8 chars).');
        return;
      }
      MedoraStore.updateProfile({});
      document.getElementById('sec-curr-pass').value = '';
      document.getElementById('sec-new-pass').value = '';
      MedoraComponents.showToast('Password updated (Simulated).');
    },
    saveNotifPrefs: () => {
      MedoraStore.updateNotificationPrefs({
        ticketAssignments: document.getElementById('pref-tickets').checked,
        integrationAlerts: document.getElementById('pref-integrations').checked
      });
      MedoraComponents.showToast('Notification preferences saved.');
    }
  };
})();
