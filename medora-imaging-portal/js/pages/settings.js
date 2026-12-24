/**
 * MEDORA IMAGING PORTAL — SETTINGS & PREFERENCES MODULE
 * Matches Doctor Portal two-column Settings layout:
 * Top staff profile card + Left settings navigation (6 items) + Right section content.
 * Includes Imaging Staff Profile & Credentials, Account & Notifications (critical safety locked),
 * Security & Authentication, Language & Preferences, Audit & Activity Trail (all 6 categories, read-only),
 * and Sign Out of MEDORA.
 */

window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'profile'; // 'profile' | 'notifications' | 'security' | 'language' | 'audit'
  let auditSearch = '';
  let auditCategory = 'all';
  let auditDate = 'all';

  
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
        window.MedoraSettingsV2.render(inner, (typeof staff !== 'undefined' && staff ? { name: staff.name || 'Imaging Tech', employeeId: staff.id || staff.employeeId || '', role: staff.role || 'Imaging Technologist', department: staff.department || 'Radiology & Imaging', email: staff.email || 'imaging@medora.org' } : { name: 'Imaging Tech', employeeId: '', role: 'Imaging Technologist', department: 'Radiology & Imaging' }), { portal: 'medora-imaging-portal' });
      }
    } catch (_e) {}
  }

  function render(container, params = {}) {
    /* duplicate bottom HR settings mount disabled */
    if (params && params.section) activeSection = params.section;
    const staff = MedoraStore.getStaffProfile();
    const settings = MedoraStore.getState().settings;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    const initials = (staff.name || 'DM').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase();
    const avatarHtml = staff.avatar
      ? `<img src="${staff.avatar}" alt="${esc(staff.name)}" class="staff-photo" style="width:64px; height:64px; border-radius:50%; object-fit:cover; border:2px solid var(--border-color);" />`
      : `<div style="width:64px; height:64px; border-radius:50%; background:#272A28; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700;">${esc(initials)}</div>`;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Settings & Preferences</h1>
          <p class="page-subtitle">Imaging staff credentials, notification safety rules, authentication security, preferences, and audit trail.</p>
        </div>
      </div>

      <!-- Top Imaging Staff Profile Card -->
      <div class="card" style="margin-bottom:24px; padding:20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:18px;">
            ${avatarHtml}
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:18px; margin:0;">${esc(staff.name)}</h2>
                <span class="badge badge-mint"><span class="badge-dot"></span>${esc(staff.status || 'Verified & Active')}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                ${esc(staff.designation)} · Staff ID: <span class="text-mono semibold" style="color:var(--text-primary);">${esc(staff.staffId)}</span> · Reg: <span class="text-mono">${esc(staff.registrationNumber)}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Department: <strong>${esc(staff.department)}</strong> · Assigned Center: <strong>${esc(staff.assignedCenter)}</strong>
              </div>
            </div>
          </div>
          <div>
            <input type="file" id="settings-photo-input" accept="image/*" style="display:none;" />
            <button type="button" class="btn btn-secondary btn-sm" id="btn-settings-photo">${ic('upload')} Update Photo</button>
          </div>
        </div>
      </div>

      <!-- Two-Column Settings Layout -->
      <div style="display:grid; grid-template-columns:280px minmax(0, 1fr); gap:24px; align-items:start;">
        <div class="card" style="padding:8px 0; overflow:hidden;">
          <div style="padding:8px 16px; font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em;">
            Settings & Governance
          </div>

          <div class="settings-nav-item ${activeSection === 'profile' ? 'active' : ''}" onclick="SettingsPage.switchSection('profile')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('user')} <span>Profile Settings</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'shifts' ? 'active' : ''}" onclick="SettingsPage.switchSection('shifts')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('appointments')} <span>Shift Details</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'leave' ? 'active' : ''}" onclick="SettingsPage.switchSection('leave')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('appointments')} <span>Leave &amp; Holidays</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'attendance' ? 'active' : ''}" onclick="SettingsPage.switchSection('attendance')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('clock') || ic('appointments')} <span>My Attendance</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'payslips' ? 'active' : ''}" onclick="SettingsPage.switchSection('payslips')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('billing-status') || ic('shield')} <span>My Payslips</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'notifications' ? 'active' : ''}" onclick="SettingsPage.switchSection('notifications')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('bell')} <span>Notification Preferences</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'language' ? 'active' : ''}" onclick="SettingsPage.switchSection('language')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('settings')} <span>Language &amp; Preferences</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'security' ? 'active' : ''}" onclick="SettingsPage.switchSection('security')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('lock')} <span>Security &amp; Authentication</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'audit' ? 'active' : ''}" onclick="SettingsPage.switchSection('audit')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('shield')} <span>Audit Log</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>

          <div class="settings-nav-item" onclick="MedoraApp.logout()" style="color:var(--critical);">
            <span style="display:flex; align-items:center; gap:10px;">${ic('logOut')} <strong>Sign Out of MEDORA</strong></span>
          </div>
        </div>

        <div class="card" style="padding:24px;">
          ${renderSectionBody(staff, settings)}
        </div>
      </div>
    `;

    attachListeners(container, staff, settings);
    const leaveButton = container.querySelector('#apply-imaging-leave');
    if (leaveButton) leaveButton.onclick = () => openLeaveRequest(staff, container);
  }


  function openLeaveRequest(staff, container) {
    const today = MedoraData.getRelDate(0);
    MedoraComponents.openModal({
      title: 'Apply for Leave',
      bodyHtml: `<form id="imaging-leave-form">
        <label class="form-label" for="imaging-leave-type">Leave Type</label>
        <select class="form-control" id="imaging-leave-type" required><option value="">Select type</option>
          <option>Annual Leave</option><option>Personal Leave</option><option>Other</option></select>
        <div class="form-grid"><div><label class="form-label" for="imaging-leave-start">Start Date</label>
          <input class="form-control" id="imaging-leave-start" type="date" min="${today}" required></div>
          <div><label class="form-label" for="imaging-leave-end">End Date</label>
          <input class="form-control" id="imaging-leave-end" type="date" min="${today}" required></div></div>
        <label class="form-label" for="imaging-leave-reason">Reason</label>
        <textarea class="form-control" id="imaging-leave-reason" required></textarea></form>`,
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>' +
        '<button type="submit" form="imaging-leave-form" class="btn btn-primary">Submit Request</button>',
      onRender: overlay => {
        const field = key => overlay.querySelector('#imaging-leave-' + key).value.trim();
        overlay.querySelector('#imaging-leave-form').onsubmit = event => {
          event.preventDefault();
          const [type, startDate, endDate, reason] = ['type', 'start', 'end', 'reason'].map(field);
          if (!type || !reason || !startDate || !endDate || startDate < today || endDate < startDate) {
            return MedoraComponents.showToast('Enter a leave type, a valid date range, and a reason.', 'warning');
          }
          const requests = MedoraStore.getState().leaveRequests;
          if (requests.some(item => item.staffId === staff.staffId && ['Pending', 'Approved'].includes(item.status) &&
            item.startDate <= endDate && item.endDate >= startDate)) {
            return MedoraComponents.showToast('A leave request already covers part of this date range.', 'warning');
          }
          const id = 'LEAVE-' + crypto.randomUUID();
          const newReq = { id, staffId: staff.staffId, staffName: staff.name || '', role: staff.designation || 'Imaging Staff', department: 'Imaging & Radiology', type, startDate, endDate, reason, status: 'Pending', sourcePortal: 'medora-imaging-portal' };
          requests.unshift(newReq);
          if (window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
            try {
              window.MedoraBridge.upsert('leaveRequests', Object.assign({ employeeId: staff.staffId }, newReq), 'medora-imaging-portal');
              if (typeof window.MedoraBridge.notify === 'function') {
                window.MedoraBridge.notify({ title: 'Leave Request Pending — ' + (staff.name || staff.staffId), targetPortal: 'hr-payroll', sourcePortal: 'medora-imaging-portal', details: type + ' (' + startDate + ' to ' + endDate + ')' });
              }
            } catch (_e) {}
          }
          MedoraStore.addAuditLog({ activity: 'Leave Request Submitted', recordId: id, module: 'Settings', details: startDate + ' to ' + endDate });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          render(container, { section: 'leave' });
        };
      }
    });
  }

  function renderSectionBody(staff, settings) {
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;



    if (['shifts', 'leave', 'attendance', 'payslips'].includes(activeSection) && window.MedoraSettingsV2 && typeof window.MedoraSettingsV2.renderPanel === 'function') {
      return window.MedoraSettingsV2.renderPanel(activeSection, {
        name: staff.name || 'Daniel Mensah',
        accountId: staff.staffId || 'IMG-2026-018',
        staffId: staff.staffId || 'IMG-2026-018',
        employeeId: staff.staffId || 'IMG-2026-018',
        role: staff.designation || staff.operationalRole || 'Imaging Staff',
        department: staff.department || 'Radiology & Imaging',
        email: staff.email || '',
        phone: staff.phone || '',
        shift: staff.workingHours || '08:30 AM – 04:30 PM',
        hospital: staff.assignedCenter || 'St. Jude Medical Center',
        currency: 'GHS'
      }, { portal: 'medora-imaging-portal', onRefresh: () => SettingsPage.switchSection(activeSection) });
    }
    if (activeSection === 'leave') {
      const requests = MedoraStore.getState().leaveRequests.filter(item => item.staffId === staff.staffId);
      const today = MedoraData.getRelDate(0);
      const approved = requests.filter(item => item.status === 'Approved' && item.endDate >= today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
      const history = [...requests].sort((a, b) => b.startDate.localeCompare(a.startDate));
      const hours = staff.staffId === MedoraData.staffProfile.staffId ? MedoraData.staffProfile.workingHours :
        MedoraData.imagingTechnicians.find(item => item.id === staff.staffId)?.workingHours;
      const dateLabel = value => new Date(value + 'T12:00:00Z')
        .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      const availability = MedoraStore.getOnlineStatus();
      return `<div class="leave-settings">
        <div class="leave-settings-header">
          <div><h2>My Availability &amp; Leave</h2>
            <p class="text-sub">View your working hours and track your leave requests.</p></div>
          <button type="button" class="btn btn-primary btn-sm" id="apply-imaging-leave">Apply for Leave</button>
        </div>
        <dl class="leave-settings-summary">
          <div><dt>Assigned working hours</dt><dd>${esc(hours || 'Not recorded')}</dd></div>
          <div><dt>Current portal availability</dt><dd>${MedoraComponents.renderBadge(availability)}</dd></div>
        </dl>
        <section class="leave-settings-section" aria-labelledby="upcoming-leave-heading">
          <h3 id="upcoming-leave-heading">Upcoming approved leave</h3>
          ${approved.length ? `<ul class="leave-approved-list">${approved.map(item => `<li>
            <strong>${esc(item.type)}</strong><span>${esc(dateLabel(item.startDate))}${item.endDate !== item.startDate ? ' – ' + esc(dateLabel(item.endDate)) : ''}</span>
          </li>`).join('')}</ul>` : '<p class="leave-settings-empty text-sub">No upcoming approved leave.</p>'}
        </section>
        <section class="leave-settings-section" aria-labelledby="leave-history-heading">
          <h3 id="leave-history-heading">My leave requests</h3>
          ${history.length ? `<div class="table-responsive"><table class="table leave-settings-table">
            <thead><tr><th scope="col">Leave type</th><th scope="col">Start date</th><th scope="col">End date</th><th scope="col">Status</th></tr></thead>
            <tbody>${history.map(item => `<tr><td>${esc(item.type)}</td><td>${esc(dateLabel(item.startDate))}</td><td>${esc(dateLabel(item.endDate))}</td>
              <td>${item.status === 'Rejected' ? '<span class="badge badge-critical"><span class="badge-dot"></span>Rejected</span>' : MedoraComponents.renderBadge(item.status)}</td></tr>`).join('')}</tbody>
          </table></div>` : '<p class="leave-settings-empty text-sub">No leave requests submitted.</p>'}
        </section>
      </div>`;
    }
    if (activeSection === 'profile') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Imaging Staff Profile & Credentials</h3>
              <div class="text-sub">Authorized personal contact fields are editable; institutional registration and center privileges are protected.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-set-profile">Save Changes</button>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Full Legal Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="set-name" value="${esc(staff.name)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Registration Number (Read Only)</label>
              <input type="text" class="form-control text-mono" value="${esc(staff.registrationNumber)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Staff ID (Read Only)</label>
              <input type="text" class="form-control text-mono" value="${esc(staff.staffId)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Designation (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.designation)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Email <span class="required">*</span></label>
              <input type="email" class="form-control" id="set-email" value="${esc(staff.email)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Number <span class="required">*</span></label>
              <input type="tel" class="form-control" id="set-phone" value="${esc(staff.phone)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Department (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.department)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Imaging Center (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.assignedCenter)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Working Hours (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.workingHours)}" readonly />
            </div>
          </div>
        </div>
      `;
    }

    if (activeSection === 'notifications') {
      const items = [
        { id: 'pref-new-orders', key: 'notifyNewOrders', title: 'New Imaging Orders', desc: 'Alert when ordering physicians submit new X-Ray, CT, MRI, Ultrasound, Mammography, or Fluoroscopy requests.', locked: false },
        { id: 'pref-appts', key: 'notifyAppointments', title: 'Appointment Notifications', desc: 'Notify on patient check-in, reschedules, and room queue assignments.', locked: false },
        { id: 'pref-urgent', key: 'notifyUrgentExams', title: 'Urgent Examinations & Critical Findings (Mandatory Clinical Safety)', desc: 'Critical safety notifications cannot be disabled by workstation preferences.', locked: true },
        { id: 'pref-verif', key: 'notifyVerificationReq', title: 'Report Verification Requests', desc: 'Alert when diagnostic reports are submitted for verification or finalized.', locked: false },
        { id: 'pref-doc-msg', key: 'notifyDoctorMessages', title: 'Doctor Messages', desc: 'Alert on order clarifications and secure messages from ordering physicians.', locked: false },
        { id: 'pref-pat-msg', key: 'notifyPatientMessages', title: 'Patient Messages', desc: 'Alert on simulated patient arrival and preparation communication updates.', locked: false },
        { id: 'pref-audio', key: 'audibleCriticalAlert', title: 'Audible Critical Finding Alert Tone', desc: 'Play browser Web Audio chime when critical findings require attention.', locked: false }
      ];

      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Account & Notifications</h3>
              <div class="text-sub">Configure operational alerts. Critical safety notifications remain locked ON.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-notifs">Save Preferences</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            ${items.map(it => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; gap:12px;">
                <div>
                  <strong style="font-size:13px;">${it.title}</strong>
                  <div class="text-sub">${it.desc}</div>
                </div>
                <label class="switch">
                  <input type="checkbox" id="${it.id}" ${settings[it.key] || it.locked ? 'checked' : ''} ${it.locked ? 'disabled' : ''} />
                  <span class="slider"></span>
                </label>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (activeSection === 'security') {
      return `
        <div>
          <div style="margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <h3 style="font-size:16px; margin:0 0 2px 0;">Security & Authentication</h3>
            <div class="text-sub">Password management, Multi-Factor Authentication (MFA), and active workstation sessions.</div>
          </div>

          <div class="card" style="padding:16px; background:#FAFBFB; margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <strong style="font-size:13.5px;">Multi-Factor Authentication (MFA)</strong>
                <div class="text-sub">6-digit OTP verification enforced at login (simulated institutional gateway).</div>
              </div>
              <span class="badge badge-mint">MFA Enabled</span>
            </div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:16px;">
            <h4 style="font-size:14px; margin:0 0 12px 0;">Change Password</h4>
            <form id="sec-change-pwd-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Current Password</label>
                  <input type="password" class="form-control" id="sec-cur-pwd" required />
                </div>
                <div class="form-group">
                  <label class="form-label">New Password (min 8 chars)</label>
                  <input type="password" class="form-control" id="sec-new-pwd" minlength="8" required />
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Update Password</button>
            </form>
          </div>

          <div class="card" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h4 style="font-size:14px; margin:0;">Active Sessions</h4>
              <button type="button" class="btn btn-outline-danger btn-sm" onclick="MedoraApp.logout()">Logout Current Session</button>
            </div>
            <div style="font-size:12.5px; color:var(--text-secondary);">
              <strong>Current Workstation:</strong> St. Jude Radiology Console · ${esc(staff.staffId)} · Status: <span class="badge badge-mint">Active</span>
            </div>
          </div>
        </div>
      `;
    }

    if (activeSection === 'language') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Language & Preferences</h3>
              <div class="text-sub">Configure workstation display language and date/time formatting.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-lang">Save Preferences</button>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Interface Language</label>
              <select class="form-control" id="pref-lang">
                <option value="English (US / International)" ${settings.language === 'English (US / International)' ? 'selected' : ''}>English (US / International)</option>
                <option value="English (UK / Ghana)" ${settings.language === 'English (UK / Ghana)' ? 'selected' : ''}>English (UK / Ghana)</option>
                <option value="French (Français)" ${settings.language === 'French (Français)' ? 'selected' : ''}>French (Français)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Time Display Format</label>
              <select class="form-control" id="pref-timefmt">
                <option value="12-Hour (AM/PM)" ${settings.timeFormat === '12-Hour (AM/PM)' ? 'selected' : ''}>12-Hour (AM/PM)</option>
                <option value="24-Hour (ISO)" ${settings.timeFormat === '24-Hour (ISO)' ? 'selected' : ''}>24-Hour (ISO)</option>
              </select>
            </div>
          </div>
        </div>
      `;
    }

    // Audit & Activity Trail (Read-Only, all 6 categories)
    const logs = MedoraStore.getState().auditLogs || [];
    let filtered = logs.filter(l => {
      if (auditCategory !== 'all' && l.category !== auditCategory) return false;
      if (auditDate === 'today' && !(l.time || '').includes(MedoraData.today)) return false;
      if (auditDate === 'yesterday' && !(l.time || '').includes(MedoraData.yesterday)) return false;
      if (auditSearch) {
        const q = auditSearch.toLowerCase();
        return (
          (l.user || '').toLowerCase().includes(q) ||
          (l.activity || '').toLowerCase().includes(q) ||
          (l.recordId || '').toLowerCase().includes(q) ||
          (l.module || '').toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; padding-bottom:12px; border-bottom:1px solid var(--border-light); flex-wrap:wrap; gap:10px;">
          <div>
            <h3 style="font-size:16px; margin:0 0 2px 0;">Audit & Activity Trail (Read-Only)</h3>
            <div class="text-sub">Prototype demonstration trail stored in browser localStorage (not tamper-proof production WORM storage).</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-export-audit">${ic('download')} Export CSV</button>
        </div>

        <div style="display:flex; gap:10px; margin-bottom:14px; flex-wrap:wrap;">
          <div class="search-input-wrapper" style="min-width:220px;">
            <span class="search-icon">${ic('search')}</span>
            <input type="text" class="form-control" id="audit-search-inp" placeholder="Search user, activity, record ID..." value="${esc(auditSearch)}" style="height:34px; font-size:12px;" />
          </div>
          <select class="form-control" id="audit-cat-sel" style="width:auto; min-width:200px; height:34px; font-size:12px;">
            <option value="all" ${auditCategory === 'all' ? 'selected' : ''}>All 6 Audit Categories</option>
            <option value="Imaging Order History" ${auditCategory === 'Imaging Order History' ? 'selected' : ''}>Imaging Order History</option>
            <option value="Image Upload History" ${auditCategory === 'Image Upload History' ? 'selected' : ''}>Image Upload History</option>
            <option value="Report Creation History" ${auditCategory === 'Report Creation History' ? 'selected' : ''}>Report Creation History</option>
            <option value="Report Verification History" ${auditCategory === 'Report Verification History' ? 'selected' : ''}>Report Verification History</option>
            <option value="User Activity" ${auditCategory === 'User Activity' ? 'selected' : ''}>User Activity</option>
            <option value="Login History" ${auditCategory === 'Login History' ? 'selected' : ''}>Login History</option>
          </select>
          <select class="form-control" id="audit-date-sel" style="width:auto; height:34px; font-size:12px;">
            <option value="all" ${auditDate === 'all' ? 'selected' : ''}>All Dates</option>
            <option value="today" ${auditDate === 'today' ? 'selected' : ''}>Today</option>
            <option value="yesterday" ${auditDate === 'yesterday' ? 'selected' : ''}>Yesterday</option>
          </select>
        </div>

        <div class="table-responsive" style="border:1px solid var(--border-light); border-radius:6px; max-height:420px; overflow-y:auto;">
          <table class="table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>User</th>
                <th>Activity</th>
                <th>Record ID</th>
                <th>Module</th>
                <th>Action Details</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:24px;">No audit records match your filters.</td></tr>` :
                filtered.map(a => `
                  <tr>
                    <td class="text-sub" style="white-space:nowrap; font-size:11.5px;">${esc(a.time)}</td>
                    <td style="font-size:12px;">${esc(a.user)}</td>
                    <td class="semibold" style="font-size:12px;">${esc(a.activity)}</td>
                    <td class="text-mono" style="font-size:11.5px;">${esc(a.recordId)}</td>
                    <td><span class="tag-chip" style="font-size:10.5px;">${esc(a.module)}</span></td>
                    <td style="font-size:11.5px; color:var(--text-secondary); max-width:260px;">${esc(a.details)}</td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function attachListeners(container, staff, settings) {
    const photoBtn = container.querySelector('#btn-settings-photo');
    const photoInp = container.querySelector('#settings-photo-input');
    if (photoBtn && photoInp) {
      photoBtn.onclick = () => photoInp.click();
      photoInp.onchange = (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = (ev) => {
          MedoraStore.updateStaffProfile({ avatar: ev.target.result });
          MedoraComponents.showToast('Profile photo updated and synchronized.', 'success');
          render(container);
        };
        r.readAsDataURL(f);
      };
    }

    const saveProf = container.querySelector('#btn-save-set-profile');
    if (saveProf) {
      saveProf.onclick = () => {
        const name = container.querySelector('#set-name').value.trim();
        const email = container.querySelector('#set-email').value.trim();
        const phone = container.querySelector('#set-phone').value.trim();
        if (!name || !email || !phone) { MedoraComponents.showToast('Please fill all required fields.', 'warning'); return; }
        MedoraStore.updateStaffProfile({ name, email, phone });
        MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Settings Profile Updated', recordId: staff.staffId, module: 'Settings', details: `Updated profile (${name}, ${email}).` });
        MedoraComponents.showToast('Imaging staff profile updated across portal.', 'success');
        render(container);
      };
    }

    const saveNotifs = container.querySelector('#btn-save-notifs');
    if (saveNotifs) {
      saveNotifs.onclick = () => {
        settings.notifyNewOrders = container.querySelector('#pref-new-orders').checked;
        settings.notifyAppointments = container.querySelector('#pref-appts').checked;
        settings.notifyUrgentExams = true; // Mandatory clinical safety
        settings.notifyVerificationReq = container.querySelector('#pref-verif').checked;
        settings.notifyDoctorMessages = container.querySelector('#pref-doc-msg').checked;
        settings.notifyPatientMessages = container.querySelector('#pref-pat-msg').checked;
        settings.audibleCriticalAlert = container.querySelector('#pref-audio').checked;
        MedoraStore.saveState();
        MedoraComponents.showToast('Notification preferences saved (critical safety alerts remain enabled).', 'success');
      };
    }

    const pwdForm = container.querySelector('#sec-change-pwd-form');
    if (pwdForm) {
      pwdForm.onsubmit = (e) => {
        e.preventDefault();
        const key = 'medora-demo-password-' + staff.staffId;
        if (container.querySelector('#sec-cur-pwd').value !== (sessionStorage.getItem(key) || 'Imaging2026!')) {
          return MedoraComponents.showToast('Current password is incorrect.', 'warning');
        }
        sessionStorage.setItem(key, container.querySelector('#sec-new-pwd').value);
        MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Password Updated (Simulated)', recordId: staff.staffId, module: 'Settings', details: 'Password changed in Security settings.' });
        MedoraComponents.showToast('Password updated for current demo session.', 'success');
        pwdForm.reset();
      };
    }

    const saveLang = container.querySelector('#btn-save-lang');
    if (saveLang) {
      saveLang.onclick = () => {
        settings.language = container.querySelector('#pref-lang').value;
        settings.timeFormat = container.querySelector('#pref-timefmt').value;
        MedoraStore.saveState();
        MedoraComponents.showToast('Language and display preferences saved.', 'success');
      };
    }

    const aSearch = container.querySelector('#audit-search-inp');
    const aCat = container.querySelector('#audit-cat-sel');
    const aDate = container.querySelector('#audit-date-sel');
    if (aSearch) aSearch.oninput = (e) => { auditSearch = e.target.value; render(container); };
    if (aCat) aCat.onchange = (e) => { auditCategory = e.target.value; render(container); };
    if (aDate) aDate.onchange = (e) => { auditDate = e.target.value; render(container); };

    const expAudit = container.querySelector('#btn-export-audit');
    if (expAudit) {
      expAudit.onclick = () => {
        const logs = MedoraStore.getState().auditLogs || [];
        let csv = 'Date & Time,User,Activity,Record ID,Module,Action Details\n';
        logs.forEach(l => {
          csv += `"${l.time}","${l.user}","${l.activity}","${l.recordId}","${l.module}","${(l.details || '').replace(/"/g, '""')}"\n`;
        });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `medora-imaging-audit-${MedoraData.today}.csv`;
        a.click();
        MedoraComponents.showToast('Audit trail exported as CSV.', 'success');
      };
    }
  }

  function switchSection(sec) {
    activeSection = sec;
    const c = document.getElementById('page-content');
    if (c) render(c);
  }

  return { render, switchSection };
})();
