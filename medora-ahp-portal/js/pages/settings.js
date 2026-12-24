/**
 * MEDORA AHP PORTAL — SETTINGS & PROFILE (AHP-P1-002 / AHP-P1-015)
 * Full-width profile header card, vertical settings nav on left, content on right.
 * Strictly includes only required AHP sections.
 */

window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'view-profile';

  const NAV_GROUPS = [
    {
      title: 'Professional Profile & Credentials',
      items: [
        { id: 'view-profile', label: 'View Profile' },
        { id: 'edit-personal', label: 'Edit Personal Information' },
        { id: 'discipline', label: 'Discipline / Sub-Specialty' },
        { id: 'verification', label: 'Registration Council Verification Status' },
        { id: 'facilities', label: 'Affiliated Facilities' },
        { id: 'independent', label: 'Independent Practice Mode' }
      ]
    },
    {
      title: 'Account & Notifications',
      items: [
        { id: 'notifications', label: 'Notification Preferences' },
        { id: 'language', label: 'Language' }
      ]
    },
    {
      title: 'Security & Authentication',
      items: [
        { id: 'password', label: 'Change Password' }
      ]
    },
    {
      title: 'Schedule & Availability',
      items: [
        { id: 'working-hours', label: 'Working Hours' },
        { id: 'shifts', label: 'Shift Details' },
        { id: 'leave', label: 'Leave & Holidays' },
        { id: 'attendance', label: 'My Attendance' },
        { id: 'payslips', label: 'My Payslips' }
      ]
    }
  ];

  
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
        window.MedoraSettingsV2.render(inner, (typeof u !== 'undefined' && u ? { name: u.name || 'AHP Clinician', employeeId: u.id || u.employeeId || '', role: u.role || 'Allied Health Professional', department: u.department || 'Allied Health', email: u.email || 'ahp@medora.org' } : { name: 'AHP Clinician', employeeId: '', role: 'Allied Health Professional', department: 'Allied Health' }), { portal: 'medora-ahp-portal' });
      }
    } catch (_e) {}
  }

  function render(container, params) {
    /* duplicate bottom HR settings mount disabled */
    if (params && params.section) activeSection = params.section;
    const u = MedoraStore.getCurrentUser();
    const fac = MedoraStore.getActiveFacility();
    const esc = MedoraComponents.esc;
    const initials = u.fullName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Settings &amp; Preferences</h1>
          <div class="text-sub">Manage your AHP profile, credentials, notifications, security, and working hours.</div>
        </div>
      </div>

      <!-- Full-width Professional Profile Header Card -->
      <div class="ahp-settings-profile-card">
        <div class="flex items-center gap-4">
          <div style="width:58px;height:58px;border-radius:50%;overflow:hidden;background:#E5E5E5;border:1px solid #BDBDBD;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:700;color:#171717;flex-shrink:0;">
            ${u.photoDataUrl ? `<img src="${u.photoDataUrl}" class="avatar-photo" style="width:100%;height:100%;" alt="" />` : esc(initials)}
          </div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h2 style="margin:0;">${esc(u.fullName)}${u.title ? ', ' + esc(u.title) : ''}</h2>
              ${MedoraComponents.renderBadge(u.verificationStatus)}
            </div>
            <div class="text-sub" style="margin-top:3px;">
              <strong>${esc(u.discipline)}</strong> · ID: <span class="text-mono">${esc(u.id)}</span> · Active Facility: <strong>${esc(fac.name)}</strong>
            </div>
          </div>
        </div>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          Update Photo
          <input type="file" id="set-photo-input" accept="image/*" style="display:none;" />
        </label>
      </div>

      <!-- Two-Column Settings Shell -->
      <div class="ahp-settings-layout">
        <nav class="ahp-settings-nav">
          ${NAV_GROUPS.map(g => `
            <div class="ahp-settings-group-title">${g.title}</div>
            ${g.items.map(it => `
              <button type="button" class="ahp-settings-nav-btn ${activeSection === it.id ? 'active' : ''}" onclick="SettingsPage.selectSection('${it.id}')">
                <span>${it.label}</span>
              </button>
            `).join('')}
          `).join('')}
          <div class="ahp-settings-signout">
            <button type="button" onclick="MedoraApp.handleLogout()">
              ${MedoraComponents.getIcon('logout')} Sign Out of MEDORA
            </button>
          </div>
        </nav>

        <div class="card" id="ahp-settings-content">
          ${renderSectionContent(activeSection, u, fac)}
        </div>
      </div>
    `;

    const photoInput = document.getElementById('set-photo-input');
    if (photoInput) {
      photoInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          MedoraStore.updateProfile({ photoDataUrl: reader.result });
          MedoraComponents.showToast('Profile photo updated.', 'success');
          render(container);
        };
        reader.readAsDataURL(file);
      };
    }

    bindSectionEvents(container, activeSection, u);
  }

  function renderSectionContent(sec, u, fac) {
    const esc = MedoraComponents.esc;
    const s = MedoraStore.getSettings();
    const facs = MedoraStore.getAuthorizedFacilities();
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    if (['shifts', 'leave', 'attendance', 'payslips'].includes(sec) && window.MedoraSettingsV2 && typeof window.MedoraSettingsV2.renderPanel === 'function') {
      const isInd = !!u.independentPracticeMode || /independent/i.test(String(fac.name || ''));
      return window.MedoraSettingsV2.renderPanel(sec, {
        name: u.fullName || 'AHP Clinician',
        accountId: u.id || 'AHP-2026-001',
        staffId: u.id || 'AHP-2026-001',
        employeeId: u.id || 'AHP-2026-001',
        role: u.discipline || 'Allied Health Professional',
        department: u.department || 'Allied Health & Rehabilitation',
        email: u.email || '',
        phone: u.phone || '',
        shift: u.workingHours || '08:00 AM – 05:00 PM',
        hospital: fac.name || 'St. Jude Medical Center',
        currency: 'GHS',
        isIndependent: isInd
      }, { portal: 'medora-ahp-portal', onRefresh: () => SettingsPage.selectSection(sec) });
    }

    if (sec === 'view-profile') {
      return `
        <div class="card-header"><div class="card-title">View Profile</div></div>
        <div class="ahp-form-grid">
          <div><span class="text-sub">Full Name</span><div class="semibold">${esc(u.fullName)}</div></div>
          <div><span class="text-sub">Professional ID</span><div class="semibold text-mono">${esc(u.id)}</div></div>
          <div><span class="text-sub">Registered Email</span><div>${esc(u.email)}</div></div>
          <div><span class="text-sub">Phone Number</span><div>${esc(u.phone)}</div></div>
          <div><span class="text-sub">Registered Discipline</span><div class="semibold">${esc(u.discipline)}</div></div>
          <div><span class="text-sub">Sub-Specialty</span><div>${esc(u.subSpecialty)}</div></div>
          <div><span class="text-sub">Registration Council</span><div>${esc(u.registrationCouncil)}</div></div>
          <div><span class="text-sub">Verification Status</span><div>${MedoraComponents.renderBadge(u.verificationStatus)}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Active Facility Context</span><div class="semibold">${esc(fac.name)} (${esc(fac.type)})</div></div>
        </div>
      `;
    }
    if (sec === 'edit-personal') {
      return `
        <div class="card-header"><div class="card-title">Edit Personal Information</div></div>
        <form id="set-personal-form">
          <div class="form-group"><label class="form-label">Full Name <span class="required">*</span></label><input class="form-control" id="sp-name" value="${esc(u.fullName)}" required /></div>
          <div class="form-group"><label class="form-label">Professional ID (verified)</label><input class="form-control text-mono" value="${esc(u.id)}" readonly /></div>
          <div class="form-group"><label class="form-label">Email (verified)</label><input class="form-control" value="${esc(u.email)}" readonly /></div>
          <div class="form-group"><label class="form-label">Phone Number</label><input class="form-control" id="sp-phone" value="${esc(u.phone)}" /></div>
          <button type="submit" class="btn btn-primary btn-sm">Save Personal Information</button>
        </form>
      `;
    }
    if (sec === 'discipline') {
      return `
        <div class="card-header"><div class="card-title">Discipline / Sub-Specialty</div></div>
        <div class="form-group"><label class="form-label">Registered Discipline</label><input class="form-control" value="${esc(u.discipline)}" readonly /></div>
        <div class="form-group"><label class="form-label">Sub-Specialty</label><input class="form-control" value="${esc(u.subSpecialty)}" readonly /></div>
        <div class="ahp-proto-note">Verified discipline controls which clinical assessment templates are loaded. Discipline changes require formal verification and cannot be edited directly.</div>
      `;
    }
    if (sec === 'verification') {
      return `
        <div class="card-header"><div class="card-title">Registration Council Verification Status</div></div>
        <div class="ahp-form-grid">
          <div><span class="text-sub">Registration Council</span><div class="semibold">${esc(u.registrationCouncil)}</div></div>
          <div><span class="text-sub">Registration Number</span><div class="semibold text-mono">${esc(u.registrationNumber)}</div></div>
          <div><span class="text-sub">Verification Status</span><div>${MedoraComponents.renderBadge(u.verificationStatus)}</div></div>
        </div>
        <div class="ahp-proto-note">Registration credentials are read-only and verified by the issuing council.</div>
      `;
    }
    if (sec === 'facilities') {
      return `
        <div class="card-header"><div class="card-title">Affiliated Facilities</div></div>
        <table class="table">
          <thead><tr><th>Facility Name</th><th>Type</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>${facs.map(f => `<tr><td class="semibold">${esc(f.name)}</td><td>${esc(f.type)}</td><td>${esc(f.role)}</td><td>${MedoraComponents.renderBadge(f.status)}</td></tr>`).join('')}</tbody>
        </table>
      `;
    }
    if (sec === 'independent') {
      return `
        <div class="card-header"><div class="card-title">Independent Practice Mode</div></div>
        <div class="form-group"><span class="text-sub">Authorization Status</span><div style="margin-top:4px;">${MedoraComponents.renderBadge(u.independentPracticeAuthorized ? 'Authorized' : 'Not Authorized')}</div></div>
        <div class="form-group"><span class="text-sub">Practice Information</span><div style="margin-top:4px;">${esc(u.independentPracticeInfo)}</div></div>
        ${u.independentPracticeAuthorized ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraApp.requestContextSwitch('FAC-IND')">Switch to Independent Practice Mode</button>` : '<div class="ahp-proto-note">Independent Practice Mode is available only when authorized.</div>'}
      `;
    }
    if (sec === 'notifications') {
      return `
        <div class="card-header"><div class="card-title">Notification Preferences</div></div>
        <form id="set-notif-form">
          ${toggleRow('ntf-ses', 'Session Reminders', s.notifSession, false)}
          ${toggleRow('ntf-tsk', 'Task Notifications', s.notifTask, false)}
          ${toggleRow('ntf-ref', 'Referral Notifications', s.notifReferral, false)}
          ${toggleRow('ntf-cp', 'Care Plan Follow-ups', s.notifCarePlan, false)}
          ${toggleRow('ntf-msg', 'Message Notifications', s.notifMessage, false)}
          <div style="border-top:1px solid var(--border-light);margin:10px 0;padding-top:8px;">
            ${toggleRow('ntf-safe', 'Mandatory Clinical Safety Alerts (locked)', true, true)}
            ${toggleRow('ntf-fac', 'Facility-Switch Audible & Banner Alerts (locked)', true, true)}
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px;">Save Preferences</button>
        </form>
      `;
    }
    if (sec === 'language') {
      return `
        <div class="card-header"><div class="card-title">Language</div></div>
        <div class="form-group" style="max-width:320px;">
          <label class="form-label">Portal Language</label>
          <select class="form-control" id="set-lang">
            <option ${s.language === 'English (US)' ? 'selected' : ''}>English (US)</option>
            <option ${s.language === 'English (UK)' ? 'selected' : ''}>English (UK)</option>
            <option ${s.language === 'French' ? 'selected' : ''}>French</option>
            <option ${s.language === 'Spanish' ? 'selected' : ''}>Spanish</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-save-lang">Save Language</button>
      `;
    }
    if (sec === 'password') {
      return `
        <div class="card-header"><div class="card-title">Change Password</div></div>
        <form id="set-pw-form" style="max-width:420px;">
          <div class="form-group"><label class="form-label">Current Password <span class="required">*</span></label><input type="password" class="form-control" id="sp-cur" required /></div>
          <div class="form-group"><label class="form-label">New Password <span class="required">*</span></label><input type="password" class="form-control" id="sp-new" placeholder="Minimum 8 characters" required /></div>
          <div class="form-group"><label class="form-label">Confirm New Password <span class="required">*</span></label><input type="password" class="form-control" id="sp-cnf" required /></div>
          <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
        </form>
      `;
    }
    // working-hours
    return `
      <div class="card-header"><div class="card-title">Working Hours</div></div>
      <form id="set-hours-form" style="max-width:520px;">
        <div class="form-group">
          <label class="form-label">Working Days</label>
          <div style="display:flex;gap:12px;flex-wrap:wrap;padding:6px 0;">
            ${days.map(d => `<label style="display:flex;align-items:center;gap:5px;font-size:12.5px;"><input type="checkbox" class="wh-day" value="${d}" ${(u.workingHours.days || []).includes(d) ? 'checked' : ''} style="accent-color:#262626;" /> ${d}</label>`).join('')}
          </div>
        </div>
        <div class="ahp-form-grid">
          <div class="form-group"><label class="form-label">Start Time</label><input type="time" class="form-control" id="wh-start" value="${esc(u.workingHours.start)}" /></div>
          <div class="form-group"><label class="form-label">End Time</label><input type="time" class="form-control" id="wh-end" value="${esc(u.workingHours.end)}" /></div>
        </div>
        <div class="form-group"><label class="form-label">Availability</label><select class="form-control" id="wh-avail"><option ${u.workingHours.availability === 'Available' ? 'selected' : ''}>Available</option><option ${u.workingHours.availability === 'Limited' ? 'selected' : ''}>Limited</option><option ${u.workingHours.availability === 'On Leave' ? 'selected' : ''}>On Leave</option></select></div>
        <button type="submit" class="btn btn-primary btn-sm">Save Working Hours</button>
      </form>
    `;
  }

  function bindSectionEvents(container, sec) {
    const pf = document.getElementById('set-personal-form');
    if (pf) pf.onsubmit = (e) => {
      e.preventDefault();
      MedoraStore.updateProfile({ fullName: document.getElementById('sp-name').value, phone: document.getElementById('sp-phone').value });
      MedoraComponents.showToast('Personal information updated.', 'success');
      render(container);
    };
    const nf = document.getElementById('set-notif-form');
    if (nf) nf.onsubmit = (e) => {
      e.preventDefault();
      MedoraStore.updateSettings({
        notifSession: document.getElementById('ntf-ses').checked,
        notifTask: document.getElementById('ntf-tsk').checked,
        notifReferral: document.getElementById('ntf-ref').checked,
        notifCarePlan: document.getElementById('ntf-cp').checked,
        notifMessage: document.getElementById('ntf-msg').checked
      });
      MedoraComponents.showToast('Notification preferences saved.', 'success');
    };
    const langBtn = document.getElementById('btn-save-lang');
    if (langBtn) langBtn.onclick = () => {
      const val = document.getElementById('set-lang').value;
      MedoraStore.updateSettings({ language: val });
      MedoraComponents.showToast(`Language updated to ${val}.`, 'success');
    };
    const pwf = document.getElementById('set-pw-form');
    if (pwf) pwf.onsubmit = (e) => {
      e.preventDefault();
      const c = document.getElementById('sp-cur').value;
      const n = document.getElementById('sp-new').value;
      const k = document.getElementById('sp-cnf').value;
      if (n !== k) { MedoraComponents.showToast('New passwords do not match.', 'error'); return; }
      const res = MedoraStore.changePassword(c, n);
      if (!res.ok) { MedoraComponents.showToast(res.message, 'error'); return; }
      e.target.reset();
      MedoraComponents.showToast('Password updated (simulated).', 'success');
    };
    const whf = document.getElementById('set-hours-form');
    if (whf) whf.onsubmit = (e) => {
      e.preventDefault();
      const selDays = [];
      document.querySelectorAll('.wh-day:checked').forEach(el => selDays.push(el.value));
      MedoraStore.updateProfile({
        workingHours: { days: selDays, start: document.getElementById('wh-start').value, end: document.getElementById('wh-end').value, availability: document.getElementById('wh-avail').value }
      });
      MedoraComponents.showToast('Working hours updated.', 'success');
    };
  }

  function toggleRow(id, label, checked, disabled) {
    return `
      <label style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;font-size:12.5px;color:${disabled ? 'var(--text-secondary)' : 'var(--text-primary)'};cursor:${disabled ? 'not-allowed' : 'pointer'};">
        <span>${label}</span>
        <input type="checkbox" id="${id}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} style="accent-color:#262626;" />
      </label>
    `;
  }

  function selectSection(sec) {
    activeSection = sec;
    MedoraRouter.resolve();
  }

  return { render, selectSection };
})();
