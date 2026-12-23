/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — SETTINGS & PREFERENCES
 * Matches Doctor Portal Settings visual layout + Platform Audit Logs (CQO-P1-009).
 */
window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'profile'; // 'profile' | 'notifications' | 'security' | 'preferences' | 'schedule' | 'my-activity' | 'audit-logs'
  let auditTab = 'ledger'; // 'ledger' | 'hash-chain' | 'retention' | 'dsr'
  let auditSearch = '';
  let auditPortal = 'all';

  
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
        window.MedoraSettingsV2.render(inner, (typeof officer !== 'undefined' && officer ? { name: officer.name || 'Compliance Officer', employeeId: officer.id || officer.employeeId || '', role: officer.role || 'Compliance & Quality Officer', department: officer.department || 'Quality & Compliance', email: officer.email || 'compliance@medora.org' } : { name: 'Compliance Officer', employeeId: '', role: 'Compliance & Quality Officer', department: 'Quality & Compliance' }), { portal: 'medora-compliance-quality-portal' });
      }
    } catch (_e) {}
  }

  function render(container, params = {}) {
    setTimeout(() => _mountMedoraHrSettingsV2(container), 0);
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const officer = state.officer;
    const facility = S.getActiveFacility();

    if (params.section) activeSection = params.section;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Settings &amp; Preferences</h1>
          <div class="text-sub" style="margin-top:4px;">
            Officer Credentials, Security Configurations, Governance Preferences &amp; Platform Audit Logs
          </div>
        </div>
      </div>

      <!-- Top Profile Summary Card (Doctor Portal Reference) -->
      <div class="card" style="margin-bottom: 22px; padding: 20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:18px;">
            <div style="width:64px; height:64px; border-radius:50%; background:#25282E; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:600; flex-shrink:0;">
              ${C.esc(officer.initials)}
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:18px; margin:0;">${C.esc(officer.name)}</h2>
                <span class="badge badge-mint">${C.esc(officer.status)}</span>
                <span class="badge badge-neutral text-mono">Officer ID: ${C.esc(officer.medoraId)}</span>
                <span class="badge badge-neutral">${C.esc(officer.role)}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                ${C.esc(officer.designation)} · Employee ID: <span class="text-mono semibold">${C.esc(officer.employeeId)}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Assigned Facility: <strong>${C.esc(facility.name)}</strong> (${C.esc(facility.branch)}) · Department: <strong>${C.esc(officer.department)}</strong>
              </div>
            </div>
          </div>
          <div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Profile photo synchronized with MEDORA directory.', 'info')">Update Photo</button>
          </div>
        </div>
      </div>

      <!-- Two-Column Settings Layout -->
      <div style="display:grid; grid-template-columns: 250px 1fr; gap: 20px; align-items: start;">
        <div class="card" style="padding: 8px 0; overflow:hidden;">
          <div style="padding: 8px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
            Settings &amp; Governance
          </div>
          ${navItem('profile', 'user', 'Officer Profile & Credentials')}
          ${navItem('notifications', 'bell', 'Account & Notifications')}
          ${navItem('security', 'lock', 'Security & Authentication')}
          ${navItem('preferences', 'globe', 'Language & Preferences')}
          ${navItem('schedule', 'calendar', 'Schedule & Availability')}
          ${navItem('my-activity', 'activity', 'My Activity Trail')}
          ${navItem('audit-logs', 'shield', 'Platform Audit Logs')}
          <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>
          <div class="settings-nav-item" id="settings-signout" style="color:var(--critical);">
            <span style="display:flex; align-items:center; gap:10px;">${I.get('logOut')} <strong>Sign Out of MEDORA</strong></span>
          </div>
        </div>

        <div class="card" style="padding: 24px; min-width:0;">
          ${renderRightContent(state, officer, facility)}
        </div>
      </div>
    `;

    container.querySelectorAll('.settings-nav-item[data-sec]').forEach(el => {
      el.onclick = () => { activeSection = el.dataset.sec; render(container); };
    });
    container.querySelector('#settings-signout').onclick = () => {
      if (confirm('Sign out of MEDORA Compliance & Quality Officer Portal?')) {
        S.logout();
        window.MedoraApp.renderShell();
      }
    };
    bindSectionEvents(container, state, officer);
  }

  function navItem(id, icon, label) {
    const I = window.MedoraIcons;
    return `
      <div class="settings-nav-item ${activeSection === id ? 'active' : ''}" data-sec="${id}">
        <span style="display:flex; align-items:center; gap:10px;">${I.get(icon)} <span>${label}</span></span>
        <span style="color:var(--text-muted);">${I.get('chevronRight')}</span>
      </div>
    `;
  }

  function renderRightContent(state, officer, facility) {
    const C = window.MedoraComponents;
    if (activeSection === 'profile') {
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
          <div><h3 style="font-size:16px; margin:0;">Officer Profile &amp; Credentials</h3><div class="text-sub">Role, facility authorization, and permissions are managed by Platform Governance</div></div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-save-officer-profile">Save Profile</button>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">MEDORA Officer ID</label><input type="text" class="form-control text-mono" value="${C.esc(officer.medoraId)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Account Role</label><input type="text" class="form-control" value="${C.esc(officer.role)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Full Legal Name</label><input type="text" class="form-control" id="prof-name" value="${C.esc(officer.name)}" /></div>
          <div class="form-group"><label class="form-label">Employee / Staff ID</label><input type="text" class="form-control text-mono" value="${C.esc(officer.employeeId)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Professional Designation</label><input type="text" class="form-control" id="prof-desig" value="${C.esc(officer.designation)}" /></div>
          <div class="form-group"><label class="form-label">Assigned Facility</label><input type="text" class="form-control" value="${C.esc(facility.name)} (${C.esc(facility.branch)})" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Department</label><input type="text" class="form-control" value="${C.esc(officer.department)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Institutional Email</label><input type="email" class="form-control" id="prof-email" value="${C.esc(officer.email)}" /></div>
          <div class="form-group"><label class="form-label">Contact Number</label><input type="text" class="form-control" id="prof-phone" value="${C.esc(officer.phone)}" /></div>
          <div class="form-group"><label class="form-label">Professional Qualifications</label><input type="text" class="form-control" id="prof-qual" value="${C.esc(officer.qualifications)}" /></div>
        </div>
      `;
    }

    if (activeSection === 'notifications') {
      const n = state.settings.notifications;
      const items = [
        ['incidents', 'Incident & Near-Miss Notifications'],
        ['capaReminders', 'CAPA Due & Escalation Reminders'],
        ['sopReminders', 'SOP Acknowledgment Reminders'],
        ['accreditationReminders', 'Accreditation Renewal Reminders'],
        ['regulatoryDeadlines', 'Regulatory Deadline Reminders'],
        ['suspiciousAccess', 'Suspicious Patient Access Notifications'],
        ['emailEnabled', 'Email Notifications'],
        ['inAppEnabled', 'In-App Notifications']
      ];
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
          <div><h3 style="font-size:16px; margin:0;">Account &amp; Notifications</h3><div class="text-sub">Critical compliance alerts remain enabled and cannot be silently disabled.</div></div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-save-notifs">Save Preferences</button>
        </div>
        ${items.map(([k, label]) => `
          <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--border-light); cursor:pointer;">
            <span>${label}</span>
            <input type="checkbox" class="notif-pref-chk" data-key="${k}" ${n[k] ? 'checked' : ''} />
          </label>
        `).join('')}
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 0;">
          <span><strong>Critical Compliance Alerts</strong> (Mandatory Governance Policy)</span>
          <input type="checkbox" checked disabled />
        </div>
      `;
    }

    if (activeSection === 'security') {
      return `
        <h3 style="font-size:16px; margin:0 0 14px 0;">Security &amp; Authentication</h3>
        <div class="detail-section">
          <div class="detail-section-title">Change Password</div>
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Current Password</label><input type="password" class="form-control" id="sec-cur-pwd" /></div>
            <div class="form-group"><label class="form-label">New Password</label><input type="password" class="form-control" id="sec-new-pwd" /></div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="sec-update-pwd">Update Password</button>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">MFA &amp; Active Sessions (Simulated)</div>
          <p class="text-sub" style="margin-bottom:10px;">Multi-Factor Authentication: <span class="badge badge-success">Enabled (Authenticator OTP)</span></p>
          <p class="text-sub" style="margin-bottom:10px;">Current Session: Chrome / Windows 11 · St. Jude Medical Center (Ridge Main Campus) · Last Login: ${C.esc(state.auth.lastLogin)}</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('All other simulated sessions signed out.', 'info')">Sign Out Other Sessions</button>
        </div>
      `;
    }

    if (activeSection === 'preferences') {
      const p = state.settings.preferences;
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
          <h3 style="font-size:16px; margin:0;">Language &amp; Preferences</h3>
          <button type="button" class="btn btn-primary btn-sm" id="btn-save-prefs">Save Preferences</button>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Language</label><select class="form-control" id="pref-lang"><option selected>${C.esc(p.language)}</option></select></div>
          <div class="form-group"><label class="form-label">Date Format</label><select class="form-control" id="pref-date"><option value="YYYY-MM-DD" ${p.dateFormat === 'YYYY-MM-DD' ? 'selected' : ''}>YYYY-MM-DD</option><option value="DD/MM/YYYY" ${p.dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>DD/MM/YYYY</option></select></div>
          <div class="form-group"><label class="form-label">Time Format</label><select class="form-control" id="pref-time"><option value="24-hour" ${p.timeFormat === '24-hour' ? 'selected' : ''}>24-hour</option><option value="12-hour" ${p.timeFormat === '12-hour' ? 'selected' : ''}>12-hour</option></select></div>
          <div class="form-group"><label class="form-label">Time Zone</label><input type="text" class="form-control" id="pref-tz" value="${C.esc(p.timeZone)}" /></div>
        </div>
      `;
    }

    if (activeSection === 'schedule') {
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
          <div><h3 style="font-size:16px; margin:0;">Schedule &amp; Availability</h3><div class="text-sub">Personal operational availability for compliance reviews and escalations</div></div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-save-sched">Save Availability</button>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Working Days</label><input type="text" class="form-control" id="sch-days" value="${C.esc(officer.workingDays)}" /></div>
          <div class="form-group"><label class="form-label">Working Hours</label><input type="text" class="form-control" id="sch-hours" value="${C.esc(officer.workingHours)}" /></div>
          <div class="form-group"><label class="form-label">Availability Status</label><select class="form-control" id="sch-avail"><option value="Online" ${officer.availability === 'Online' ? 'selected' : ''}>Online</option><option value="Offline" ${officer.availability === 'Offline' ? 'selected' : ''}>Offline</option></select></div>
          <div class="form-group"><label class="form-label">Leave Status</label><input type="text" class="form-control" id="sch-leave" value="${C.esc(officer.leaveStatus)}" /></div>
        </div>
        <div class="form-group"><label class="form-label">Availability Notes</label><textarea class="form-control" id="sch-notes">${C.esc(officer.availabilityNotes)}</textarea></div>
      `;
    }

    if (activeSection === 'my-activity') {
      return `
        <h3 style="font-size:16px; margin:0 0 12px 0;">My Activity Trail (Read-Only)</h3>
        <div class="table-wrap">
          <table class="medora-table">
            <thead><tr><th>Activity</th><th>Related Reference</th><th>Date &amp; Time</th><th>Device / Session</th><th>Outcome</th></tr></thead>
            <tbody>
              ${state.myActivityTrail.map(a => `
                <tr>
                  <td class="semibold">${C.esc(a.activity)}</td>
                  <td class="text-mono">${C.esc(a.ref)}</td>
                  <td>${C.esc(a.timestamp)}</td>
                  <td>${C.esc(a.device)}</td>
                  <td>${C.renderBadge(a.outcome)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // 7. PLATFORM AUDIT LOGS (CQO-P1-009)
    return renderPlatformAuditLogs(state);
  }

  function renderPlatformAuditLogs(state) {
    const C = window.MedoraComponents;
    return `
      <h3 style="font-size:16px; margin:0 0 4px 0;">Platform Audit Logs (CQO-P1-009)</h3>
      <div class="text-sub" style="margin-bottom:14px;">Read-only, append-only cross-portal audit ledger, cryptographic hash verification, 7-year retention, and Data Subject Request tracking.</div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${auditTab === 'ledger' ? 'active' : ''}" data-atab="ledger">Immutable Audit Ledger</button>
        <button type="button" class="tab-item ${auditTab === 'hash-chain' ? 'active' : ''}" data-atab="hash-chain">Hash-Chain Verification</button>
        <button type="button" class="tab-item ${auditTab === 'retention' ? 'active' : ''}" data-atab="retention">7-Year Retention Status</button>
        <button type="button" class="tab-item ${auditTab === 'dsr' ? 'active' : ''}" data-atab="dsr">Data Subject Requests</button>
      </div>

      ${auditTab === 'ledger' ? renderAuditLedger(state) :
        auditTab === 'hash-chain' ? renderHashChain(state) :
        auditTab === 'retention' ? renderRetention(state) :
        renderDsr(state)}
    `;
  }

  function renderAuditLedger(state) {
    const C = window.MedoraComponents;
    const q = auditSearch.toLowerCase();
    const list = state.platformAuditLogs.filter(l => {
      if (auditPortal !== 'all' && l.portal !== auditPortal) return false;
      if (q && !`${l.id} ${l.user} ${l.action} ${l.record}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return `
      <div class="filter-bar">
        <div class="filter-search-wrap"><input type="text" id="aud-search" placeholder="Search Audit ID, User, Action..." value="${C.esc(auditSearch)}" style="padding-left:12px;" /></div>
        <select class="filter-control" id="aud-portal">
          <option value="all">All Portals</option>
          ${['Doctor Portal', 'Reception Portal', 'Nursing Portal', 'Pharmacy Portal', 'Billing & Finance Portal', 'Compliance & Quality Portal'].map(p => `
            <option value="${p}" ${auditPortal === p ? 'selected' : ''}>${p}</option>
          `).join('')}
        </select>
      </div>
      <div class="table-wrap">
        <table class="medora-table">
          <thead><tr><th>Event ID</th><th>Timestamp</th><th>User</th><th>Source Portal</th><th>Action</th><th>Record</th><th>Outcome</th><th>Integrity</th></tr></thead>
          <tbody>
            ${list.map(l => `
              <tr>
                <td class="text-mono">${C.esc(l.id)}</td>
                <td>${C.esc(l.timestamp)}</td>
                <td>${C.esc(l.user)}</td>
                <td>${C.esc(l.portal)}</td>
                <td>${C.esc(l.action)}</td>
                <td class="text-mono">${C.esc(l.record)}</td>
                <td>${C.renderBadge(l.outcome)}</td>
                <td>${C.renderBadge(l.integrity)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderHashChain(state) {
    const C = window.MedoraComponents;
    const h = state.hashChainState;
    return `
      <div class="detail-section">
        <div class="detail-section-title">Cryptographic Hash-Chain Verification</div>
        <div class="detail-grid">
          <div><div class="detail-item-label">Ledger Reference</div><div class="detail-item-value text-mono">${C.esc(h.ledgerRef)}</div></div>
          <div><div class="detail-item-label">Audit Event Count</div><div class="detail-item-value">${state.platformAuditLogs.length}</div></div>
          <div><div class="detail-item-label">Last Verification Date</div><div class="detail-item-value">${C.esc(h.lastVerified)}</div></div>
          <div><div class="detail-item-label">Verification Status</div><div class="detail-item-value">${C.renderBadge(h.status)}</div></div>
          <div><div class="detail-item-label">Previous Hash</div><div class="detail-item-value text-mono">${C.esc(h.previousHash)}</div></div>
          <div><div class="detail-item-label">Current SHA-256 Digest</div><div class="detail-item-value text-mono">${C.esc(h.currentHash)}</div></div>
        </div>
        <p style="margin-top:10px;" class="text-sub"><strong>Findings:</strong> ${C.esc(h.findings)}</p>
        <button type="button" class="btn btn-primary btn-sm" id="btn-run-hash" style="margin-top:12px;">Run Integrity Verification</button>
      </div>
    `;
  }

  function renderRetention(state) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        <table class="medora-table">
          <thead><tr><th>Record Category</th><th>Oldest Record</th><th>Latest Record</th><th>Retention Requirement</th><th>Archive Status</th><th>Compliance</th></tr></thead>
          <tbody>
            ${state.retentionPolicies.map(r => `
              <tr>
                <td class="semibold">${C.esc(r.category)}</td>
                <td>${C.esc(r.oldest)}</td>
                <td>${C.esc(r.latest)}</td>
                <td>${C.esc(r.requirement)}</td>
                <td>${C.esc(r.archiveStatus)}</td>
                <td>${C.renderBadge(r.complianceStatus)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDsr(state) {
    const C = window.MedoraComponents;
    return `
      <div class="card" style="margin-bottom:12px;"><div class="card-body" style="padding:10px 14px; font-size:12px;">
        <strong>Policy Deadlines:</strong> 3-day acknowledgment deadline and 30-day fulfillment deadline from received date. (Distinct from patient clinical consent.)
      </div></div>
      <div class="table-wrap">
        <table class="medora-table">
          <thead><tr><th>Request ID</th><th>Requester</th><th>Type</th><th>Received</th><th>Ack Due (3d)</th><th>Fulfillment Due (30d)</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${state.dataSubjectRequests.map(d => `
              <tr>
                <td class="text-mono semibold">${C.esc(d.id)}</td>
                <td class="text-mono">${C.esc(d.requesterId)}</td>
                <td>${C.esc(d.requestType)}</td>
                <td>${C.esc(d.receivedDate)}</td>
                <td>${C.esc(d.ackDueDate)}</td>
                <td>${C.esc(d.fulfillmentDueDate)}</td>
                <td>${C.renderBadge(d.status)}</td>
                <td style="display:flex; gap:6px;">
                  ${!d.acknowledgedDate ? `<button type="button" class="btn btn-secondary btn-sm btn-dsr-ack" data-id="${d.id}">Record Ack</button>` : ''}
                  ${d.status !== 'Fulfilled' ? `<button type="button" class="btn btn-primary btn-sm btn-dsr-fulfill" data-id="${d.id}">Fulfill</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function bindSectionEvents(container, state, officer) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;

    const saveProf = container.querySelector('#btn-save-officer-profile');
    if (saveProf) {
      saveProf.onclick = () => {
        officer.name = container.querySelector('#prof-name').value.trim() || officer.name;
        officer.designation = container.querySelector('#prof-desig').value.trim();
        officer.email = container.querySelector('#prof-email').value.trim();
        officer.phone = container.querySelector('#prof-phone').value.trim();
        officer.qualifications = container.querySelector('#prof-qual').value.trim();
        S.logActivity('Updated Officer Profile', officer.medoraId, 'Success');
        S.save();
        C.showToast('Officer profile saved.', 'success');
        window.MedoraApp.renderShell();
      };
    }

    const saveNotifs = container.querySelector('#btn-save-notifs');
    if (saveNotifs) {
      saveNotifs.onclick = () => {
        container.querySelectorAll('.notif-pref-chk').forEach(chk => {
          state.settings.notifications[chk.dataset.key] = chk.checked;
        });
        S.save();
        C.showToast('Notification preferences updated.', 'success');
      };
    }

    const updPwd = container.querySelector('#sec-update-pwd');
    if (updPwd) {
      updPwd.onclick = () => {
        const cur = container.querySelector('#sec-cur-pwd').value;
        const nw = container.querySelector('#sec-new-pwd').value;
        const res = S.changePassword(cur, nw);
        if (!res.ok) C.showToast(res.error, 'error');
        else C.showToast('Password updated successfully.', 'success');
      };
    }

    const savePrefs = container.querySelector('#btn-save-prefs');
    if (savePrefs) {
      savePrefs.onclick = () => {
        state.settings.preferences.dateFormat = container.querySelector('#pref-date').value;
        state.settings.preferences.timeFormat = container.querySelector('#pref-time').value;
        state.settings.preferences.timeZone = container.querySelector('#pref-tz').value;
        S.save();
        C.showToast('Preferences saved.', 'success');
      };
    }

    const saveSched = container.querySelector('#btn-save-sched');
    if (saveSched) {
      saveSched.onclick = () => {
        officer.workingDays = container.querySelector('#sch-days').value;
        officer.workingHours = container.querySelector('#sch-hours').value;
        officer.availability = container.querySelector('#sch-avail').value;
        officer.leaveStatus = container.querySelector('#sch-leave').value;
        officer.availabilityNotes = container.querySelector('#sch-notes').value;
        S.save();
        C.showToast('Availability updated.', 'success');
        window.MedoraApp.renderShell();
      };
    }

    container.querySelectorAll('[data-atab]').forEach(b => {
      b.onclick = () => { auditTab = b.dataset.atab; render(container); };
    });
    const as = container.querySelector('#aud-search'); if (as) as.oninput = e => { auditSearch = e.target.value; render(container); };
    const ap = container.querySelector('#aud-portal'); if (ap) ap.onchange = e => { auditPortal = e.target.value; render(container); };
    const hashBtn = container.querySelector('#btn-run-hash');
    if (hashBtn) {
      hashBtn.onclick = async () => {
        await S.runHashChainVerification();
        C.showToast('SHA-256 hash-chain verification completed.', 'success');
        render(container);
      };
    }
    container.querySelectorAll('.btn-dsr-ack').forEach(b => {
      b.onclick = () => {
        const d = state.dataSubjectRequests.find(x => x.id === b.dataset.id);
        if (d) { d.acknowledgedDate = S.todayStr(); d.status = 'In Progress'; S.logActivity('Acknowledged DSR', d.id, 'Success'); S.save(); C.showToast(`${d.id} acknowledged.`, 'success'); render(container); }
      };
    });
    container.querySelectorAll('.btn-dsr-fulfill').forEach(b => {
      b.onclick = () => {
        const d = state.dataSubjectRequests.find(x => x.id === b.dataset.id);
        if (!d) return;
        C.showModal({
          title: `Fulfill Data Subject Request — ${d.id}`,
          size: 'sm',
          bodyHtml: `
            <div class="form-group">
              <label class="form-label">Fulfillment Evidence / Note <span class="required">*</span></label>
              <textarea class="form-control" id="dsr-ev" required placeholder="Required supporting evidence or delivery receipt reference..."></textarea>
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
            <button type="button" class="btn btn-primary" id="dsr-confirm">Record Fulfillment</button>
          `,
          onOpen: m => {
            m.querySelector('#dsr-confirm').onclick = () => {
              const ev = m.querySelector('#dsr-ev').value.trim();
              if (!ev) { C.showToast('Supporting evidence or note is required.', 'error'); return; }
              d.status = 'Fulfilled';
              d.fulfillmentEvidence = ev;
              if (!d.acknowledgedDate) d.acknowledgedDate = S.todayStr();
              S.logActivity('Fulfilled Data Subject Request', d.id, 'Fulfilled');
              S.save();
              C.closeModal();
              C.showToast(`${d.id} fulfilled.`, 'success');
              render(container);
            };
          }
        });
      };
    });
  }

  return { render };
})();
