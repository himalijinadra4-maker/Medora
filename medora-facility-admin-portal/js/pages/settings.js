/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — SETTINGS & PREFERENCES
 * Covers HADM-P1-027 (Facility Settings), HADM-P1-028 (Security),
 * HADM-P1-029 (Document Management), and HADM-P1-030 (Master Management).
 * Matches MEDORA Doctor Portal's two-column Settings & Profile layout, icons, and typography.
 */

window.MedoraSettingsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeSection = 'profile';
  let activeMasterCat = 'Specialties';
  let masterSearch = '';
  let docSearch = '';
  let docCatFilter = 'All';
  let auditSearch = '';

  const MASTER_CATEGORIES = [
    'Specialties',
    'Departments',
    'Consultation Types',
    'Appointment Types',
    'Payment Methods',
    'Insurance Providers',
    'Laboratory Test Master',
    'Imaging Test Master',
    'Medicine Categories'
  ];

  const personalSections = [
    { id: 'profile', label: 'Profile Settings', icon: 'user' },
    { id: 'shifts', label: 'Shift Details', icon: 'calendar' },
    { id: 'my-leave', label: 'Leave & Holidays', icon: 'calendar' },
    { id: 'attendance', label: 'My Attendance', icon: 'clock' },
    { id: 'payslips', label: 'My Payslips', icon: 'creditCard' },
    { id: 'notifications', label: 'Notification Preferences', icon: 'bell' },
    { id: 'language', label: 'Language & Preferences', icon: 'globe' },
    { id: 'security', label: 'Security & Authentication', icon: 'lock' }
  ];

  const facilitySections = [
    { id: 'facility', label: 'Facility Configuration', icon: 'hospital' },
    { id: 'pricing', label: 'Facility Service Pricing', icon: 'billing' },
    { id: 'masters', label: 'Master Management', icon: 'sliders' },
    { id: 'documents', label: 'Document Management', icon: 'fileText' },
    { id: 'audit', label: 'Audit & Activity Trail', icon: 'audit' }
  ];

  const allSectionIds = [...personalSections, ...facilitySections].map(s => s.id);

  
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
        const adm = (window.MedoraStore && window.MedoraStore.getState) ? (window.MedoraStore.getState().adminProfile || {}) : {};
        window.MedoraSettingsV2.render(inner, {
          name: adm.name || 'Facility Administrator',
          accountId: adm.id || adm.employeeId || adm.staffId || '',
          employeeId: adm.id || adm.employeeId || adm.staffId || '',
          role: adm.role || 'Facility Administrator',
          department: adm.department || 'Administration',
          email: adm.email || ''
        }, { portal: 'medora-facility-admin-portal' });
      }
    } catch (_e) {}
  }

  function render(container, subTab) {
    /* duplicate bottom HR settings mount disabled */
    if (subTab && allSectionIds.includes(subTab)) {
      activeSection = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();
    const admin = state.adminProfile;
    const initials = admin.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    const renderNavItem = (sec) => {
      const isAct = activeSection === sec.id;
      return `
        <button type="button" class="settings-nav-item ${isAct ? 'active' : ''}" data-sec="${sec.id}">
          <span style="display:flex; align-items:center; gap:10px;">
            ${icons.get(sec.icon)} <span>${sec.label}</span>
          </span>
          <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
        </button>
      `;
    };

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Settings & Preferences</h1>
          <p class="page-subtitle">Administrator Credentials, Availability & Leave, Security, Facility Configuration, Masters & Audit Trail</p>
        </div>
      </div>

      <!-- Top Profile Summary Card (Exact Doctor Portal Pattern) -->
      <div class="card" style="margin-bottom:22px; padding:20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:18px;">
            <div class="avatar-circle" style="width:64px; height:64px; border-radius:50%; background:#272A28; color:#fff; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:600; border:1px solid var(--border-color); overflow:hidden; flex-shrink:0;">
              ${admin.avatar ? `<img src="${admin.avatar}" style="width:100%;height:100%;object-fit:cover;" />` : initials}
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:18px; margin:0; font-weight:600;">${admin.name}</h2>
                <span class="badge badge-mint">${admin.accountStatus}</span>
                <span class="badge badge-neutral" style="font-family:monospace;">Admin ID: ${admin.adminId}</span>
                <span class="badge badge-neutral">${admin.assignedRole}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                ${admin.designation} · ${admin.email} · ${admin.phone}
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Assigned Hospital: <strong>${admin.assignedHospital}</strong> · Active Branch: <strong>${store.getActiveBranchName()}</strong>
              </div>
            </div>
          </div>
          <div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-admin-avatar">${icons.get('upload')} Update Photo</button>
            <input type="file" id="input-admin-avatar" accept="image/*" style="display:none;" />
          </div>
        </div>
      </div>

      <!-- Two-Column Settings Layout (Matching Doctor Portal) -->
      <div style="display:grid; grid-template-columns: 280px 1fr; gap: 24px; align-items:start;">
        <div class="card" style="padding:8px 0; overflow:hidden;">
          <div style="padding:8px 16px 4px; font-size:10.5px; font-weight:600; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.06em;">
            Personal Settings
          </div>
          ${personalSections.map(renderNavItem).join('')}

          <div style="border-top:1px solid var(--border-light); margin:6px 0;"></div>
          <div style="padding:6px 16px 4px; font-size:10.5px; font-weight:600; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.06em;">
            Facility Settings
          </div>
          ${facilitySections.map(renderNavItem).join('')}

          <div style="border-top:1px solid var(--border-light); margin:6px 0;"></div>
          <button type="button" class="settings-nav-item" data-sec="signout" style="color:var(--critical);">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('logOut')} <span>Sign Out</span>
            </span>
          </button>
        </div>

        <div id="settings-detail-panel"></div>
      </div>
    `;

    document.getElementById('btn-upload-admin-avatar')?.addEventListener('click', () => {
      document.getElementById('input-admin-avatar').click();
    });
    document.getElementById('input-admin-avatar')?.addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        store.update(s => {
          s.adminProfile.avatar = reader.result;
          store.addAuditLog('Profile Photo', 'Settings', 'Updated', 'Updated administrator profile photo.');
        });
        comp.showToast('Profile photo updated.');
      };
      reader.readAsDataURL(f);
    });

    container.querySelectorAll('.settings-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const sec = btn.getAttribute('data-sec');
        if (sec === 'signout') { comp.signOut(); return; }
        activeSection = sec;
        render(container);
      });
    });

    const panel = document.getElementById('settings-detail-panel');
    if (activeSection === 'profile') renderAdminProfile(panel, store, state);
    if (['shifts', 'my-leave', 'attendance', 'payslips'].includes(activeSection) && window.MedoraSettingsV2 && typeof window.MedoraSettingsV2.renderPanel === 'function') {
      const adm = state.admin || {};
      const hrTab = activeSection === 'my-leave' ? 'leave' : activeSection;
      panel.innerHTML = window.MedoraSettingsV2.renderPanel(hrTab, {
        name: adm.name || 'Facility Administrator',
        accountId: adm.staffId || adm.employeeId || 'ADM-2026-001',
        staffId: adm.staffId || adm.employeeId || 'ADM-2026-001',
        employeeId: adm.employeeId || adm.staffId || 'ADM-2026-001',
        role: adm.role || 'Facility Administrator',
        department: adm.department || 'Hospital Administration',
        email: adm.email || '',
        phone: adm.phone || '',
        shift: adm.workingHours || '08:00 AM – 05:00 PM',
        hospital: (state.facility && state.facility.name) || 'St. Jude Medical Center',
        currency: 'GHS'
      }, { portal: 'medora-facility-admin-portal', onRefresh: () => render(container) });
      return;
    }
    if (activeSection === 'notifications') renderNotifPrefs(panel, store, state);
    if (activeSection === 'security') renderSecurity(panel, store, state);
    if (activeSection === 'language') renderLanguage(panel, store, state);
    if (activeSection === 'my-leave') renderMyAvailabilityAndLeave(panel, store, state);
    if (activeSection === 'facility') renderFacilityConfig(panel, store, state);
    if (activeSection === 'pricing') renderServicePricing(panel, store, state);
    if (activeSection === 'masters') renderMasterManagement(panel, store, state);
    if (activeSection === 'documents') renderDocuments(panel, store, state);
    if (activeSection === 'audit') renderAuditTrail(panel, store, state);
  }

  function renderAdminProfile(el, store, state) {
    const a = state.adminProfile;
    el.innerHTML = `
      <div class="card" style="padding:20px;">
        <h3 style="margin-bottom:14px;">Administrator Profile & Credentials</h3>
        <form id="form-admin-profile">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="ap-name" value="${a.name}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Administrator ID (Read-Only)</label>
              <input type="text" class="form-control text-mono" value="${a.adminId}" disabled />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Role (Read-Only)</label>
              <input type="text" class="form-control" value="${a.assignedRole}" disabled />
            </div>
            <div class="form-group">
              <label class="form-label">Designation (Read-Only)</label>
              <input type="text" class="form-control" value="${a.designation}" disabled />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Hospital (Read-Only)</label>
              <input type="text" class="form-control" value="${a.assignedHospital}" disabled />
            </div>
            <div class="form-group">
              <label class="form-label">Active Branch (Read-Only)</label>
              <input type="text" class="form-control" value="${store.getActiveBranchName()}" disabled />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address <span class="required">*</span></label>
              <input type="email" class="form-control" id="ap-email" value="${a.email}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Number <span class="required">*</span></label>
              <input type="text" class="form-control" id="ap-phone" value="${a.phone}" required />
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:14px;">
            <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
          </div>
        </form>
      </div>
    `;
    document.getElementById('form-admin-profile').addEventListener('submit', (e) => {
      e.preventDefault();
      store.update(s => {
        s.adminProfile.name = document.getElementById('ap-name').value.trim();
        s.adminProfile.email = document.getElementById('ap-email').value.trim();
        s.adminProfile.phone = document.getElementById('ap-phone').value.trim();
        store.addAuditLog('Profile Update', 'Settings', 'Updated', 'Updated administrator contact details.');
      });
      comp.showToast('Administrator profile updated.');
    });
  }

  function renderNotifPrefs(el, store, state) {
    const n = state.settings.notifications;
    el.innerHTML = `
      <div class="card" style="padding:20px;">
        <h3 style="margin-bottom:6px;">Account & Notification Preferences</h3>
        <p class="text-sub" style="margin-bottom:16px;">Critical emergency alerts are locked and cannot be disabled through ordinary preferences.</p>
        <form id="form-notif-prefs" style="display:grid; gap:10px;">
          <label style="display:flex; align-items:center; gap:8px; font-size:13px;"><input type="checkbox" checked disabled /> <strong>Critical Emergency & Safety Alerts (Mandatory — Locked)</strong></label>
          <label style="display:flex; align-items:center; gap:8px; font-size:13px;"><input type="checkbox" id="np-appt" ${n.appointmentAlerts ? 'checked' : ''} /> Appointment & Schedule Alerts</label>
          <label style="display:flex; align-items:center; gap:8px; font-size:13px;"><input type="checkbox" id="np-lab" ${n.labReady ? 'checked' : ''} /> Laboratory Operational Alerts</label>
          <label style="display:flex; align-items:center; gap:8px; font-size:13px;"><input type="checkbox" id="np-phm" ${n.pharmacyAlerts ? 'checked' : ''} /> Pharmacy & Low Stock Alerts</label>
          <label style="display:flex; align-items:center; gap:8px; font-size:13px;"><input type="checkbox" id="np-adm" ${n.admissionAlerts ? 'checked' : ''} /> Admission & Discharge Alerts</label>
          <label style="display:flex; align-items:center; gap:8px; font-size:13px;"><input type="checkbox" id="np-bil" ${n.billingAlerts ? 'checked' : ''} /> Billing & Payment Alerts</label>
          <div style="display:flex; justify-content:flex-end; margin-top:10px;">
            <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
          </div>
        </form>
      </div>
    `;
    document.getElementById('form-notif-prefs').addEventListener('submit', (e) => {
      e.preventDefault();
      store.update(s => {
        s.settings.notifications.appointmentAlerts = document.getElementById('np-appt').checked;
        s.settings.notifications.labReady = document.getElementById('np-lab').checked;
        s.settings.notifications.pharmacyAlerts = document.getElementById('np-phm').checked;
        s.settings.notifications.admissionAlerts = document.getElementById('np-adm').checked;
        s.settings.notifications.billingAlerts = document.getElementById('np-bil').checked;
      });
      comp.showToast('Notification preferences saved.');
    });
  }

  function renderSecurity(el, store, state) {
    el.innerHTML = `
      <div style="display:grid; gap:18px;">
        <div class="card" style="padding:20px;">
          <h3 style="margin-bottom:8px;">Personal Security & Multi-Factor Authentication</h3>
          <p class="text-sub" style="margin-bottom:14px;">Facility-wide security policies are governed separately under Roles & Governance.</p>
          <form id="form-sec-pwd" style="max-width:440px;">
            <div class="form-group"><label class="form-label">Current Password</label><input type="password" class="form-control" id="sec-curr" required /></div>
            <div class="form-group"><label class="form-label">New Password (min 8 characters)</label><input type="password" class="form-control" id="sec-new" required /></div>
            <div class="form-group"><label class="form-label">Confirm New Password</label><input type="password" class="form-control" id="sec-conf" required /></div>
            <div class="form-group">
              <label style="display:flex; align-items:center; gap:8px; font-size:13px;">
                <input type="checkbox" id="sec-mfa" ${state.adminProfile.mfaEnabled ? 'checked' : ''} /> Enable Multi-Factor Authentication (MFA)
              </label>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Update Security Settings</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">${icons.get('lock')}<span>Active Sessions & Device Login History</span></div></div>
          <div class="table-wrapper">
            <table class="table">
              <thead><tr><th>Device</th><th>Location / IP</th><th>Last Active</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>
                ${state.auth.activeSessions.map(ses => `
                  <tr>
                    <td><strong>${ses.device}</strong></td>
                    <td style="font-size:12px;">${ses.location} (<span class="text-mono">${ses.ip}</span>)</td>
                    <td style="font-size:12px;">${ses.lastActive}</td>
                    <td style="text-align:right;">
                      ${ses.current ? '<span class="badge badge-mint">Current</span>' : `<button type="button" class="btn btn-outline-danger btn-xs btn-revoke-ses" data-id="${ses.id}">Revoke</button>`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('form-sec-pwd')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const np = document.getElementById('sec-new').value;
      const cp = document.getElementById('sec-conf').value;
      if (np.length < 8 || np !== cp) {
        comp.showToast('New password must be at least 8 characters and match confirmation.', 'error');
        return;
      }
      store.update(s => {
        s.adminProfile.mfaEnabled = document.getElementById('sec-mfa').checked;
        store.addAuditLog('Security Update', 'Security', 'Updated', 'Updated personal password & MFA configuration.');
      });
      comp.showToast('Security configuration updated.');
    });

    el.querySelectorAll('.btn-revoke-ses').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          s.auth.activeSessions = s.auth.activeSessions.filter(x => x.id !== id);
          store.addAuditLog('Session Revoked', 'Security', 'Revoked', `Revoked session ${id}.`);
        });
        comp.showToast('Session revoked.');
      });
    });
  }

  function renderLanguage(el, store, state) {
    el.innerHTML = `
      <div class="card" style="padding:20px;">
        <h3 style="margin-bottom:14px;">Language & Regional Preferences</h3>
        <form id="form-lang" style="max-width:440px;">
          <div class="form-group">
            <label class="form-label">Operational Language</label>
            <select class="form-control" id="lp-lang">
              <option value="English (US / International)" ${state.settings.language.includes('English') ? 'selected' : ''}>English (US / International)</option>
              <option value="French (Français)" ${state.settings.language.includes('French') ? 'selected' : ''}>French (Français)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Date Format</label>
            <select class="form-control" id="lp-date">
              <option value="YYYY-MM-DD" ${state.settings.dateFormat === 'YYYY-MM-DD' ? 'selected' : ''}>YYYY-MM-DD</option>
              <option value="DD/MM/YYYY" ${state.settings.dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>DD/MM/YYYY</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
        </form>
      </div>
    `;
    document.getElementById('form-lang').addEventListener('submit', (e) => {
      e.preventDefault();
      store.update(s => {
        s.settings.language = document.getElementById('lp-lang').value;
        s.settings.dateFormat = document.getElementById('lp-date').value;
      });
      comp.showToast('Preferences saved.');
    });
  }

  function renderMyAvailabilityAndLeave(el, store, state) {
    const requests = state.adminLeaveRequests || [];
    el.innerHTML = `
      <div class="card" style="padding:20px; margin-bottom:18px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
          <div>
            <h3 style="margin:0;">My Availability & Leave</h3>
            <div class="text-sub" style="margin-top:2px;">Leave requests require approval via the configured facility approval hierarchy (self-approval disabled).</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-admin-req-leave">${icons.get('plus')} Request Leave</button>
        </div>
        <div class="split-grid-3" style="padding:12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px;">
          <div><strong>Working Days:</strong> Mon – Fri</div>
          <div><strong>Working Hours:</strong> 08:00 – 17:00</div>
          <div><strong>Current Status:</strong> <span class="badge badge-success">${state.ui.onlineStatus || 'Online'} / Available</span></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('calendar')}<span>My Leave Requests & History</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Request ID</th><th>Leave Type</th><th>Period</th><th>Duration</th><th>Reason</th><th>Status</th></tr></thead>
            <tbody>
              ${requests.length ? requests.map(r => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${r.id}</td>
                  <td>${r.leaveType}</td>
                  <td class="text-mono" style="font-size:12px;">${r.startDate} – ${r.endDate}</td>
                  <td>${r.durationMode}</td>
                  <td style="font-size:12.5px;">${r.reason}</td>
                  <td><span class="badge ${r.status === 'Approved' ? 'badge-success' : (r.status === 'Rejected' ? 'badge-critical' : 'badge-warning')}">${r.status}</span></td>
                </tr>
              `).join('') : `<tr><td colspan="6" style="text-align:center; padding:18px; color:var(--text-muted);">No leave requests submitted yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-admin-req-leave')?.addEventListener('click', () => {
      const today = window.MedoraData.dates.today;
      comp.openModal({
        title: 'Request Administrative Leave',
        width: '500px',
        bodyHtml: `
          <form id="form-admin-leave">
            <div class="split-grid-2">
              <div class="form-group">
                <label class="form-label">Leave Type <span class="required">*</span></label>
                <select class="form-control" id="al-type">
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Personal Leave">Personal Leave</option>
                  <option value="Official Duty / Training">Official Duty / Training</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Duration Mode</label>
                <select class="form-control" id="al-mode">
                  <option value="Full Day">Full Day</option>
                  <option value="Partial Day">Partial Day</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Start Date <span class="required">*</span></label>
                <input type="date" class="form-control" id="al-start" value="${today}" required />
              </div>
              <div class="form-group">
                <label class="form-label">End Date <span class="required">*</span></label>
                <input type="date" class="form-control" id="al-end" value="${today}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Reason <span class="required">*</span></label>
              <textarea class="form-control" id="al-reason" rows="2" required placeholder="Reason for leave request..."></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Supporting Document (Optional)</label>
              <input type="file" class="form-control" id="al-doc" />
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Submit Request</button>
            </div>
          </form>
        `,
        onMount: () => {
          document.getElementById('form-admin-leave').addEventListener('submit', (e) => {
            e.preventDefault();
            const start = document.getElementById('al-start').value;
            const end = document.getElementById('al-end').value;
            if (end < start) { comp.showToast('End Date cannot precede Start Date.', 'error'); return; }
            const reqId = 'ALV-' + Math.floor(100 + Math.random() * 899);
            const leaveTypeVal = document.getElementById('al-type').value;
            const reasonVal = document.getElementById('al-reason').value.trim();
            store.update(s => {
              s.adminLeaveRequests.unshift({
                id: reqId,
                leaveType: leaveTypeVal,
                durationMode: document.getElementById('al-mode').value,
                startDate: start,
                endDate: end,
                reason: reasonVal,
                status: 'Pending'
              });
              store.addAuditLog('Leave Request', 'Settings', 'Submitted', `Submitted administrator leave request ${reqId} (${start} – ${end}) to approval hierarchy.`);
            });
            if (window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
              try {
                const adm = (state && state.admin) || {};
                const sid = adm.staffId || adm.employeeId || 'ADM-001';
                window.MedoraBridge.upsert('leaveRequests', {
                  id: reqId,
                  staffId: sid,
                  employeeId: sid,
                  staffName: adm.name || 'Facility Administrator',
                  role: 'Facility Administrator',
                  department: 'Administration',
                  type: leaveTypeVal,
                  startDate: start,
                  endDate: end,
                  reason: reasonVal,
                  status: 'Pending',
                  sourcePortal: 'medora-facility-admin-portal'
                }, 'medora-facility-admin-portal');
                if (typeof window.MedoraBridge.notify === 'function') {
                  window.MedoraBridge.notify({ title: 'Leave Request Pending — ' + (adm.name || sid), targetPortal: 'hr-payroll', sourcePortal: 'medora-facility-admin-portal', details: `${leaveTypeVal} (${start} to ${end})` });
                }
              } catch (_e) {}
            }
            comp.closeModal();
            comp.showToast('Leave request submitted to approval hierarchy.');
          });
        }
      });
    });
  }

  function renderFacilityConfig(el, store, state) {
    const h = state.hospitalProfile;
    el.innerHTML = `
      <div class="card" style="padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <h3 style="margin:0;">Facility Configuration (HADM-P1-027)</h3>
          <a href="#/hospital-management" class="btn btn-secondary btn-xs" style="text-decoration:none;">Open Hospital & Departments</a>
        </div>
        <form id="form-fac-cfg">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Hospital Name (Read-Only)</label>
              <input type="text" class="form-control" value="${h.name}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Active Departments</label>
              <input type="text" class="form-control" value="${state.departments.length} Configured Departments" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Default Appointment Slot Duration (mins)</label>
              <input type="number" class="form-control" id="fc-dur" value="${h.workingHours.appointmentDurationMins}" min="5" max="120" required />
            </div>
            <div class="form-group">
              <label class="form-label">Facility Tax Rate (%)</label>
              <input type="number" step="0.1" class="form-control" id="fc-tax" value="${h.billingRules.taxRatePercent}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Daily Bed Charge Cutoff Hour</label>
              <input type="time" class="form-control" id="fc-cutoff" value="${h.billingRules.dailyBedChargeCutoffHour}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Currency</label>
              <input type="text" class="form-control text-mono" value="${h.billingRules.currency}" disabled />
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:14px;">
            <button type="submit" class="btn btn-primary btn-sm">Save Facility Configuration</button>
          </div>
        </form>
      </div>
    `;
    document.getElementById('form-fac-cfg').addEventListener('submit', (e) => {
      e.preventDefault();
      store.update(s => {
        s.hospitalProfile.workingHours.appointmentDurationMins = Number(document.getElementById('fc-dur').value);
        s.hospitalProfile.billingRules.taxRatePercent = Number(document.getElementById('fc-tax').value);
        s.hospitalProfile.billingRules.dailyBedChargeCutoffHour = document.getElementById('fc-cutoff').value;
        store.addAuditLog('Facility Config', 'Settings', 'Updated', 'Updated facility operational & billing rules.');
      });
      comp.showToast('Facility configuration saved.');
    });
  }

  let spSearch = '', spDept = 'All', spCat = 'All', spStatus = 'All';

  function renderServicePricing(el, store, state) {
    const depts = ['All', ...new Set(state.servicePricing.map(s => s.department))];
    const cats = ['All', ...new Set(state.servicePricing.map(s => s.category))];
    const filtered = state.servicePricing.filter(sp => {
      const q = spSearch.toLowerCase();
      if (q && !sp.name.toLowerCase().includes(q) && !sp.code.toLowerCase().includes(q)) return false;
      if (spDept !== 'All' && sp.department !== spDept) return false;
      if (spCat !== 'All' && sp.category !== spCat) return false;
      if (spStatus !== 'All' && sp.status !== spStatus) return false;
      return true;
    });

    el.innerHTML = `
      ${comp.renderRestrictedNotice('Historical Finalized Invoices Preserved', 'Updating facility service prices applies according to effective dates for future charges only. Finalized invoices remain unchanged.')}

      <div class="filter-bar" style="justify-content:space-between; margin-top:14px; gap:10px; flex-wrap:wrap;">
        <div style="display:flex; gap:8px; flex-wrap:wrap; flex:1; align-items:center;">
          <div class="search-input-wrap" style="min-width:210px; max-width:260px;">
            ${icons.get('search')}
            <input type="text" class="form-control" id="sp-search" placeholder="Search service name or code..." value="${spSearch}" />
          </div>
          <select class="form-control" id="sp-dept" style="max-width:165px;">
            ${depts.map(d => `<option value="${d}" ${spDept === d ? 'selected' : ''}>${d === 'All' ? 'All Departments' : d}</option>`).join('')}
          </select>
          <select class="form-control" id="sp-cat" style="max-width:165px;">
            ${cats.map(c => `<option value="${c}" ${spCat === c ? 'selected' : ''}>${c === 'All' ? 'All Categories' : c}</option>`).join('')}
          </select>
          <select class="form-control" id="sp-status" style="max-width:130px;">
            <option value="All">All Statuses</option>
            <option value="Active" ${spStatus === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Inactive" ${spStatus === 'Inactive' ? 'selected' : ''}>Inactive</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-sp-clear">Clear Filters</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-add-service-charge">${icons.get('plus')} Add Service Charge</button>
      </div>

      <div class="card" style="margin-top:12px;">
        <div class="card-header"><div class="card-title">${icons.get('billing')}<span>Facility Service Pricing (${filtered.length})</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr><th>Service Code</th><th>Service Name</th><th>Department</th><th>Unit</th><th>Configured Rate</th><th>Effective Date</th><th>Status</th><th style="text-align:right;">Actions</th></tr>
            </thead>
            <tbody>
              ${filtered.map(sp => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${sp.code}</td>
                  <td><strong>${sp.name}</strong><div style="font-size:11px; color:var(--text-secondary);">${sp.category}</div></td>
                  <td style="font-size:12px;">${sp.department}</td>
                  <td style="font-size:12px;">${sp.unit || 'Per Visit'}</td>
                  <td class="text-mono" style="font-weight:600;">${sp.currency} ${sp.price.toFixed(2)}</td>
                  <td class="text-mono" style="font-size:12px;">${sp.effectiveDate || window.MedoraData.dates.today}</td>
                  <td><span class="badge ${sp.status === 'Active' ? 'badge-success' : 'badge-warning'}">${sp.status}</span></td>
                  <td style="text-align:right; white-space:nowrap;">
                    <button type="button" class="btn btn-secondary btn-xs btn-edit-price" data-code="${sp.code}">Edit Price</button>
                    <button type="button" class="btn btn-secondary btn-xs btn-price-hist" data-code="${sp.code}">History</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('sp-search')?.addEventListener('input', (e) => {
      spSearch = e.target.value; renderServicePricing(el, store, store.getState());
      const s = document.getElementById('sp-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('sp-dept')?.addEventListener('change', (e) => { spDept = e.target.value; renderServicePricing(el, store, store.getState()); });
    document.getElementById('sp-cat')?.addEventListener('change', (e) => { spCat = e.target.value; renderServicePricing(el, store, store.getState()); });
    document.getElementById('sp-status')?.addEventListener('change', (e) => { spStatus = e.target.value; renderServicePricing(el, store, store.getState()); });
    document.getElementById('btn-sp-clear')?.addEventListener('click', () => { spSearch = ''; spDept = 'All'; spCat = 'All'; spStatus = 'All'; renderServicePricing(el, store, store.getState()); });

    document.getElementById('btn-add-service-charge')?.addEventListener('click', () => {
      const autoCode = 'SRV-' + Math.floor(100 + Math.random() * 899);
      const curr = state.hospitalProfile.billingRules.currency || 'GHS';
      const catOpts = ['Registration', 'Consultation', 'Follow-up', 'Emergency', 'Admission', 'Ward / Bed', 'ICU', 'Private Room', 'Laboratory', 'Imaging', 'Procedure'];
      comp.openModal({
        title: 'Add Service Charge',
        width: '580px',
        bodyHtml: `
          <form id="form-add-sc">
            <div class="split-grid-2">
              <div class="form-group">
                <label class="form-label">Service Code</label>
                <input type="text" class="form-control text-mono" id="sc-code" value="${autoCode}" readonly />
              </div>
              <div class="form-group">
                <label class="form-label">Service Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="sc-name" placeholder="e.g. Specialist Follow-up" required />
              </div>
              <div class="form-group">
                <label class="form-label">Department <span class="required">*</span></label>
                ${comp.renderSearchableSelect({
                  id: 'sc-dept',
                  value: state.departments[0]?.name || 'General Medicine',
                  placeholder: 'Select department...',
                  searchPlaceholder: 'Search department...',
                  options: state.departments.map(d => ({ value: d.name, label: d.name, searchText: d.name }))
                })}
              </div>
              <div class="form-group">
                <label class="form-label">Service Category <span class="required">*</span></label>
                ${comp.renderSearchableSelect({
                  id: 'sc-cat',
                  value: 'Consultation',
                  placeholder: 'Select category...',
                  searchPlaceholder: 'Search category...',
                  options: catOpts.map(c => ({ value: c, label: c, searchText: c }))
                })}
              </div>
              <div class="form-group">
                <label class="form-label">Configured Rate (${curr}) <span class="required">*</span></label>
                <input type="number" step="0.01" min="0" class="form-control" id="sc-rate" required />
              </div>
              <div class="form-group">
                <label class="form-label">Charging Unit <span class="required">*</span></label>
                <select class="form-control" id="sc-unit">
                  <option value="Per Visit">Per Visit</option>
                  <option value="Per Session">Per Session</option>
                  <option value="Per Day">Per Day</option>
                  <option value="Per Test">Per Test</option>
                  <option value="Per Procedure">Per Procedure</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Effective Date <span class="required">*</span></label>
                <input type="date" class="form-control" id="sc-eff" value="${window.MedoraData.dates.today}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" id="sc-status">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Service Description (Optional)</label>
              <input type="text" class="form-control" id="sc-desc" placeholder="Optional billing rule notes..." />
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Service Charge</button>
            </div>
          </form>
        `,
        onMount: (overlay) => {
          comp.bindSearchableSelects(overlay);
          document.getElementById('form-add-sc').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('sc-name').value.trim();
            const rate = Number(document.getElementById('sc-rate').value);
            if (!name || isNaN(rate) || rate < 0) { comp.showToast('Valid service name and non-negative rate required.', 'error'); return; }
            if (state.servicePricing.some(x => x.name.toLowerCase() === name.toLowerCase())) {
              comp.showToast('A service charge with this name already exists.', 'error');
              return;
            }
            comp.closeModal();
            store.update(s => {
              s.servicePricing.unshift({
                code: autoCode, name,
                department: document.getElementById('sc-dept').value,
                category: document.getElementById('sc-cat').value,
                unit: document.getElementById('sc-unit').value,
                price: rate, currency: curr,
                effectiveDate: document.getElementById('sc-eff').value,
                status: document.getElementById('sc-status').value,
                history: []
              });
              store.addAuditLog('Service Pricing', 'Settings', 'Created', `Created service charge ${autoCode}: ${name} (${curr} ${rate.toFixed(2)}).`);
            });
            comp.showToast(`Service charge ${autoCode} saved.`);
          });
        }
      });
    });

    el.querySelectorAll('.btn-edit-price').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-code');
        const sp = state.servicePricing.find(x => x.code === code);
        comp.openModal({
          title: `Edit Service Price — ${sp.code}`,
          width: '480px',
          bodyHtml: `
            <form id="form-edit-price">
              <div class="split-grid-2" style="padding:8px 10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12px; margin-bottom:12px;">
                <div><strong>Service:</strong> ${sp.name}</div>
                <div><strong>Department:</strong> ${sp.department}</div>
                <div><strong>Current Rate:</strong> ${sp.currency} ${sp.price.toFixed(2)}</div>
                <div><strong>Code:</strong> <span class="text-mono">${sp.code}</span></div>
              </div>
              <div class="split-grid-2">
                <div class="form-group">
                  <label class="form-label">New Configured Rate (${sp.currency}) <span class="required">*</span></label>
                  <input type="number" step="0.01" min="0" class="form-control" id="sp-new-price" value="${sp.price}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Effective Date <span class="required">*</span></label>
                  <input type="date" class="form-control" id="sp-eff-date" value="${sp.effectiveDate || window.MedoraData.dates.today}" required />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Reason for Price Change <span class="required">*</span></label>
                <input type="text" class="form-control" id="sp-reason" placeholder="e.g. Annual tariff adjustment" required />
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Update Price</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('form-edit-price').addEventListener('submit', (e) => {
              e.preventDefault();
              const newPrice = Number(document.getElementById('sp-new-price').value);
              const effDate = document.getElementById('sp-eff-date').value;
              const reason = document.getElementById('sp-reason').value.trim();
              comp.closeModal();
              store.update(s => {
                const target = s.servicePricing.find(x => x.code === code);
                if (target) {
                  if (!Array.isArray(target.history)) target.history = [];
                  target.history.unshift({
                    prevRate: `${target.currency} ${target.price.toFixed(2)}`,
                    newRate: `${target.currency} ${newPrice.toFixed(2)}`,
                    effectiveDate: effDate,
                    changedBy: s.adminProfile.name,
                    reason,
                    timestamp: window.MedoraData.dates.today
                  });
                  target.price = newPrice;
                  target.effectiveDate = effDate;
                }
                store.addAuditLog('Service Pricing', 'Settings', 'Updated', `Updated ${code} price to ${sp.currency} ${newPrice.toFixed(2)} effective ${effDate}. Reason: ${reason}`);
              });
              comp.showToast(`Updated ${code} price.`);
            });
          }
        });
      });
    });

    el.querySelectorAll('.btn-price-hist').forEach(btn => {
      btn.addEventListener('click', () => {
        const sp = state.servicePricing.find(x => x.code === btn.getAttribute('data-code'));
        if (!sp) return;
        const hist = sp.history || [];
        comp.openModal({
          title: `Price Revision History — ${sp.code}`,
          width: '540px',
          bodyHtml: hist.length ? `
            <div class="table-wrapper">
              <table class="table">
                <thead><tr><th>Previous</th><th>New Rate</th><th>Effective</th><th>Changed By</th><th>Reason</th></tr></thead>
                <tbody>
                  ${hist.map(h => `<tr><td class="text-mono">${h.prevRate}</td><td class="text-mono">${h.newRate}</td><td class="text-mono">${h.effectiveDate}</td><td>${h.changedBy}</td><td>${h.reason}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="text-sub">No price revisions recorded yet for ${sp.name}.</div>`,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function renderMasterManagement(el, store, state) {
    MASTER_CATEGORIES.forEach(cat => {
      if (!Array.isArray(state.masterData[cat])) state.masterData[cat] = [];
    });
    const items = (state.masterData[activeMasterCat] || []).filter(i =>
      !masterSearch || i.name.toLowerCase().includes(masterSearch.toLowerCase()) || i.code.toLowerCase().includes(masterSearch.toLowerCase())
    );

    el.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between;">
        <div style="display:flex; gap:8px; flex-wrap:wrap; flex:1;">
          <select class="form-control" id="mst-cat-sel" style="max-width:240px;">
            ${MASTER_CATEGORIES.map(c => `<option value="${c}" ${activeMasterCat === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <div class="search-input-wrap" style="min-width:260px; flex:1; max-width:340px;">
            ${icons.get('search')}
            <input type="text" class="form-control" id="mst-search" placeholder="Search master code or name..." value="${masterSearch}" />
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-add-master">${icons.get('plus')} Add Record</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('sliders')}<span>${activeMasterCat} Master</span></div>
          <span class="text-sub">Platform-wide records are read-only; deactivation preserves historical records</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Code</th><th>Name</th><th>Scope</th><th>Status</th><th style="text-align:right;">Actions</th></tr></thead>
            <tbody>
              ${items.length ? items.map(i => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${i.code}</td>
                  <td><strong>${i.name}</strong></td>
                  <td><span class="badge badge-neutral">${i.scope}</span></td>
                  <td><span class="badge ${i.status === 'Active' ? 'badge-success' : 'badge-warning'}">${i.status}</span></td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${i.scope === 'Facility' ? `
                      <button type="button" class="btn btn-secondary btn-xs btn-edit-mst" data-id="${i.id}">Edit</button>
                      <button type="button" class="btn btn-secondary btn-xs btn-toggle-mst" data-id="${i.id}">${i.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                    ` : '<span class="text-muted" style="font-size:11.5px;">Platform Locked</span>'}
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="5" style="text-align:center; padding:18px; color:var(--text-muted);">No records found in ${activeMasterCat}.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('mst-cat-sel')?.addEventListener('change', (e) => { activeMasterCat = e.target.value; renderMasterManagement(el, store, store.getState()); });
    document.getElementById('mst-search')?.addEventListener('input', (e) => {
      masterSearch = e.target.value;
      renderMasterManagement(el, store, store.getState());
      const sEl = document.getElementById('mst-search');
      if (sEl) { sEl.focus(); sEl.setSelectionRange(sEl.value.length, sEl.value.length); }
    });

    document.getElementById('btn-add-master')?.addEventListener('click', () => openMasterRecordModal(store, state, null));
    el.querySelectorAll('.btn-edit-mst').forEach(btn => {
      btn.addEventListener('click', () => {
        const rec = state.masterData[activeMasterCat].find(x => x.id === btn.getAttribute('data-id'));
        if (rec) openMasterRecordModal(store, state, rec);
      });
    });

    el.querySelectorAll('.btn-toggle-mst').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = state.masterData[activeMasterCat].find(x => x.id === id);
        if (!item || item.scope !== 'Facility') return;
        if (item.status === 'Active') {
          comp.confirmAction({
            title: `Deactivate ${item.name}`,
            message: `Deactivate <strong>${item.name}</strong> (${item.code})? Historical records will be preserved.`,
            confirmLabel: 'Deactivate',
            danger: true,
            onConfirm: () => {
              store.update(s => {
                const target = s.masterData[activeMasterCat].find(x => x.id === id);
                if (target) target.status = 'Inactive';
                store.addAuditLog('Master Data', 'Master Management', 'Deactivated', `Deactivated ${activeMasterCat} record ${item.code}.`);
              });
              comp.showToast('Master record deactivated.');
            }
          });
        } else {
          store.update(s => {
            const target = s.masterData[activeMasterCat].find(x => x.id === id);
            if (target) target.status = 'Active';
            store.addAuditLog('Master Data', 'Master Management', 'Activated', `Activated ${activeMasterCat} record ${item.code}.`);
          });
          comp.showToast('Master record activated.');
        }
      });
    });
  }

  function openMasterRecordModal(store, state, existing = null) {
    comp.openModal({
      title: existing ? `Edit ${activeMasterCat} Record` : `Add ${activeMasterCat} Record`,
      width: '420px',
      bodyHtml: `
        <form id="form-mst-rec">
          <div class="form-group"><label class="form-label">Code <span class="required">*</span></label><input type="text" class="form-control text-mono" id="mst-code" value="${existing ? existing.code : ''}" required /></div>
          <div class="form-group"><label class="form-label">Name <span class="required">*</span></label><input type="text" class="form-control" id="mst-name" value="${existing ? existing.name : ''}" required /></div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Changes' : 'Add Record'}</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-mst-rec').addEventListener('submit', (e) => {
          e.preventDefault();
          const code = document.getElementById('mst-code').value.trim().toUpperCase();
          const name = document.getElementById('mst-name').value.trim();
          const list = state.masterData[activeMasterCat] || [];
          const dup = list.some(x => (!existing || x.id !== existing.id) && (x.code.toUpperCase() === code || x.name.toLowerCase() === name.toLowerCase()));
          if (dup) { comp.showToast('Duplicate master code or name prevented.', 'error'); return; }
          store.update(s => {
            if (existing) {
              const target = s.masterData[activeMasterCat].find(x => x.id === existing.id);
              if (target) { target.code = code; target.name = name; }
              store.addAuditLog('Master Data', 'Master Management', 'Updated', `Updated ${activeMasterCat} record ${code}.`);
            } else {
              s.masterData[activeMasterCat].push({ id: 'MST-' + Math.floor(100 + Math.random() * 899), code, name, scope: 'Facility', status: 'Active' });
              store.addAuditLog('Master Data', 'Master Management', 'Created', `Added ${activeMasterCat} record ${code}.`);
            }
          });
          comp.closeModal();
          comp.showToast(existing ? 'Master record updated.' : 'Master record added.');
        });
      }
    });
  }

  function renderDocuments(el, store, state) {
    const cats = ['All', 'Licenses & Registration', 'Clinical Governance SOP', 'Compliance & Privacy', 'Facility Policies'];
    const filtered = state.documents.filter(d => {
      const mc = docCatFilter === 'All' || d.category === docCatFilter;
      const mq = !docSearch || d.name.toLowerCase().includes(docSearch.toLowerCase());
      return mc && mq;
    });

    el.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <input type="text" class="form-control" id="doc-search" placeholder="Search institutional documents..." value="${docSearch}" style="min-width:240px;" />
          <select class="form-control" id="doc-cat-filter">
            ${cats.map(c => `<option value="${c}" ${docCatFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-upload-doc">${icons.get('upload')} Upload Document</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('fileText')}<span>Institutional Document Repository</span></div>
          <span class="text-sub">For hospital licenses, policies, and guidelines only (not patient medical records)</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Document Name</th><th>Category</th><th>Uploaded By</th><th>Date</th><th>Type</th><th style="text-align:right;">Action</th></tr></thead>
            <tbody>
              ${filtered.map(d => `
                <tr>
                  <td><strong>${d.name}</strong><div style="font-size:11.5px; color:var(--text-secondary);">${d.description}</div></td>
                  <td><span class="badge badge-neutral">${d.category}</span></td>
                  <td>${d.uploadedBy}</td>
                  <td class="text-mono" style="font-size:12px;">${d.uploadDate}</td>
                  <td class="text-mono" style="font-size:12px;">${d.fileType}</td>
                  <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm btn-dl-doc" data-id="${d.id}">${icons.get('download')} Download</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('doc-search')?.addEventListener('input', (e) => { docSearch = e.target.value; renderDocuments(el, store, store.getState()); });
    document.getElementById('doc-cat-filter')?.addEventListener('change', (e) => { docCatFilter = e.target.value; renderDocuments(el, store, store.getState()); });

    document.getElementById('btn-upload-doc')?.addEventListener('click', () => {
      comp.openModal({
        title: 'Upload Institutional Document',
        bodyHtml: `
          <form id="form-up-doc">
            <div class="form-group"><label class="form-label">Document Name <span class="required">*</span></label><input type="text" class="form-control" id="ud-name" required /></div>
            <div class="form-group">
              <label class="form-label">Category</label>
              <select class="form-control" id="ud-cat">
                <option value="Licenses & Registration">Licenses & Registration</option>
                <option value="Facility Policies">Facility Policies</option>
                <option value="Compliance & Privacy">Compliance & Privacy</option>
                <option value="Clinical Governance SOP">Clinical Governance SOP</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Select File <span class="required">*</span></label><input type="file" class="form-control" id="ud-file" required /></div>
            <div class="form-group"><label class="form-label">Description</label><input type="text" class="form-control" id="ud-desc" /></div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Upload Document</button>
            </div>
          </form>
        `,
        onMount: () => {
          document.getElementById('form-up-doc').addEventListener('submit', (e) => {
            e.preventDefault();
            const file = document.getElementById('ud-file').files[0];
            store.update(s => {
              s.documents.unshift({
                id: 'DOC-FAC-' + Math.floor(10 + Math.random() * 89),
                name: document.getElementById('ud-name').value.trim(),
                category: document.getElementById('ud-cat').value,
                uploadedBy: s.adminProfile.name,
                uploadDate: window.MedoraData.dates.today,
                fileType: file ? (file.name.split('.').pop() || 'FILE').toUpperCase() : 'PDF',
                status: 'Active',
                description: document.getElementById('ud-desc').value.trim() || 'Institutional document'
              });
              store.addAuditLog('Document Upload', 'Document Management', 'Uploaded', 'Uploaded institutional document.');
            });
            comp.closeModal();
            comp.showToast('Institutional document uploaded.');
          });
        }
      });
    });

    el.querySelectorAll('.btn-dl-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = state.documents.find(x => x.id === btn.getAttribute('data-id'));
        const blob = new Blob([`MEDORA INSTITUTIONAL DOCUMENT\nName: ${d.name}\nCategory: ${d.category}\nUploaded By: ${d.uploadedBy}\nDate: ${d.uploadDate}\nDescription: ${d.description}`], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${d.id}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        comp.showToast(`Downloaded ${d.name}.`);
      });
    });
  }

  function renderAuditTrail(el, store, state) {
    const logs = (state.auditLogs || []).filter(l =>
      !auditSearch ||
      l.eventType.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.department.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.detail.toLowerCase().includes(auditSearch.toLowerCase())
    );
    el.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between;">
        <div class="search-input-wrap" style="min-width:280px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="set-aud-search" placeholder="Search audit events..." value="${auditSearch}" />
        </div>
        <span class="badge badge-neutral">${icons.get('lock')} Immutable Read-Only Audit Trail</span>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('audit')}<span>Audit & Activity Trail (${logs.length})</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Timestamp</th><th>Event</th><th>Actor</th><th>Department</th><th>Outcome</th><th>Detail</th></tr></thead>
            <tbody>
              ${logs.slice(0, 50).map(l => `
                <tr>
                  <td class="text-mono" style="font-size:11.5px;">${l.timestamp}</td>
                  <td><strong>${l.eventType}</strong></td>
                  <td style="font-size:12px;">${l.actor}</td>
                  <td style="font-size:12px;">${l.department}</td>
                  <td><span class="badge badge-neutral">${l.outcome}</span></td>
                  <td style="font-size:12px;">${l.detail}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('set-aud-search')?.addEventListener('input', (e) => {
      auditSearch = e.target.value;
      renderAuditTrail(el, store, store.getState());
      const sEl = document.getElementById('set-aud-search');
      if (sEl) { sEl.focus(); sEl.setSelectionRange(sEl.value.length, sEl.value.length); }
    });
  }

  return { render };
})();
