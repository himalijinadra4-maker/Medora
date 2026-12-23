/**
 * MEDORA DOCTOR PORTAL — SETTINGS & PREFERENCES MODULE
 * Clean vertically organized settings list, physician credentials, clinical defaults, integrated audit trail & sign out.
 */

window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'profile'; // 'profile', 'preferences', 'security', 'clinical', 'audit'
  let auditSearchTerm = '';
  let auditModuleFilter = 'all';

  function render(container, params = {}) {
    if (params && params.section) {
      activeSection = params.section;
    }

    const doctor = MedoraData.doctorProfile;
    const settings = MedoraStore.getSettings();
    const facility = MedoraStore.getActiveFacility();

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Settings & Preferences</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Physician Credentials, Security Configurations, Clinical Defaults & System Audit Log
          </div>
        </div>
      </div>

      <!-- Doctor Profile Header Card -->
      <div class="card" style="margin-bottom: 24px; padding: 20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap: 18px;">
            <div class="avatar-circle" style="width:64px; height:64px; font-size:22px; flex-shrink:0;">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <rect width="64" height="64" rx="32" fill="#272A28"/>
                <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-size="20" font-weight="600" font-family="Inter, sans-serif">SB</text>
              </svg>
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:10px;">
                <h2 style="font-size:18px; margin:0;">${doctor.name}</h2>
                <span class="badge badge-mint">Licensed & Verified</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                ${doctor.title} · <span style="font-family:monospace; font-weight:600; color:var(--text-primary);">${doctor.license}</span> · NPI: <span style="font-family:monospace;">${doctor.npi}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Active Facility: <strong>${facility.name}</strong> · Department of <strong>${doctor.department}</strong>
              </div>
            </div>
          </div>
          <div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Profile photo update synchronized with hospital directory.', 'info')">
              Update Photo
            </button>
          </div>
        </div>
      </div>

      <!-- Clean Vertically Organized Settings Layout -->
      <div style="display:grid; grid-template-columns: 280px 1fr; gap: 24px; align-items: start;">
        <!-- Left: Clean Vertically Organized Settings Menu List -->
        <div class="card" style="padding: 8px 0; overflow:hidden;">
          <div style="padding: 8px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
            Settings & Governance
          </div>

          <div class="settings-nav-item ${activeSection === 'profile' ? 'active' : ''}" onclick="SettingsPage.switchSection('profile')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('user')} <span>Doctor Profile & Credentials</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'preferences' ? 'active' : ''}" onclick="SettingsPage.switchSection('preferences')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('settings')} <span>Account & Notifications</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'security' ? 'active' : ''}" onclick="SettingsPage.switchSection('security')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('lock')} <span>Security & Authentication</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'clinical' ? 'active' : ''}" onclick="SettingsPage.switchSection('clinical')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('prescriptions')} <span>Clinical Preferences & Defaults</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'audit' ? 'active' : ''}" onclick="SettingsPage.switchSection('audit')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('audit-activity')} <span>Audit & Activity Trail</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>

          <div class="settings-nav-item" onclick="SettingsPage.confirmLogout()" style="color:var(--critical);">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('logOut')} <strong>Sign Out of MEDORA</strong>
            </span>
          </div>
        </div>

        <!-- Right: Active Section Content -->
        <div class="card" style="padding: 24px;">
          ${renderActiveSectionContent(doctor, settings, facility)}
        </div>
      </div>
    `;

    attachListeners(container, doctor, settings);
  }

  function renderActiveSectionContent(doctor, settings, facility) {
    if (activeSection === 'profile') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Doctor Profile & Credentials</h3>
              <div class="text-sub">Institutional physician identity, board certifications and contact numbers</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-profile">Save Profile</button>
          </div>

          <form id="profile-settings-form">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Full Legal Name</label>
                <input type="text" class="form-control" id="doc-fullname" value="${doctor.name}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Medical License ID</label>
                <input type="text" class="form-control" value="${doctor.license}" readonly style="background:#F3F4F6;" />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Institutional Email</label>
                <input type="email" class="form-control" id="doc-email" value="${doctor.email}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Hospital Extension / Phone</label>
                <input type="text" class="form-control" id="doc-phone" value="${doctor.phone}" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Primary Specialty</label>
                <input type="text" class="form-control" id="doc-specialty" value="${doctor.specialty}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Clinical Department</label>
                <input type="text" class="form-control" id="doc-dept" value="${doctor.department}" required />
              </div>
            </div>

            <div class="form-group" style="margin-bottom:16px;">
              <label class="form-label">Academic Degrees & Board Certifications</label>
              <input type="text" class="form-control" id="doc-qual" value="${doctor.qualifications || 'MD, FACC, Board Certified in Internal Medicine & Cardiovascular Disease'}" />
            </div>

            <div class="form-group">
              <label class="form-label">Physician Biography & Clinical Statement</label>
              <textarea class="form-control" id="doc-bio" rows="3">${doctor.bio || 'Attending Physician specializing in preventative cardiology, hypertension management, and adult chronic disease care.'}</textarea>
            </div>
          </form>
        </div>
      `;
    } else if (activeSection === 'preferences') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Account & Notification Preferences</h3>
              <div class="text-sub">Manage clinical alert thresholds, SMS dispatch, and desktop notification sounds</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-prefs">Save Preferences</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:18px;">
            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              <div>
                <strong style="font-size:13px;">Critical Laboratory Value Popups</strong>
                <div class="text-sub">Show high-priority red banner on dashboard when troponin or NT-proBNP exceed thresholds.</div>
              </div>
              <input type="checkbox" id="pref-crit-alerts" checked style="width:18px; height:18px;" />
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              <div>
                <strong style="font-size:13px;">Prescription Renewal SMS Alerts</strong>
                <div class="text-sub">Send simulated SMS to clinical mobile when patients request medication refills.</div>
              </div>
              <input type="checkbox" id="pref-sms" checked style="width:18px; height:18px;" />
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              <div>
                <strong style="font-size:13px;">Telemedicine Waiting Room Audio Chime</strong>
                <div class="text-sub">Play subtle audio alert when scheduled patient enters virtual waiting room.</div>
              </div>
              <input type="checkbox" id="pref-chime" checked style="width:18px; height:18px;" />
            </div>
          </div>
        </div>
      `;
    } else if (activeSection === 'security') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Security & Authentication</h3>
              <div class="text-sub">Physician credential protection, two-factor authentication, and active login sessions</div>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:18px;">
            <div class="card" style="padding:16px; background:#FAFBFB; border:1px solid var(--border-light);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <div>
                  <strong style="font-size:13.5px;">Institutional Two-Factor Authentication (2FA)</strong>
                  <div class="text-sub">Mandatory biometric / hardware security key verification active.</div>
                </div>
                <span class="badge badge-mint">2FA Enabled</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary);">
                Managed by St. Jude Health Identity Gateway. Certified FIPS-140-2 compliance demonstration.
              </div>
            </div>

            <div class="card" style="padding:16px;">
              <h4 style="font-size:14px; margin:0 0 12px 0;">Change Account Password</h4>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Current Password</label>
                <input type="password" class="form-control" placeholder="••••••••" />
              </div>
              <div class="form-group" style="margin-bottom:14px;">
                <label class="form-label">New Physician Password</label>
                <input type="password" class="form-control" placeholder="Min. 8 characters with numbers and symbols" />
              </div>
              <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Password updated in demo session.', 'success')">
                Update Password
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (activeSection === 'clinical') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Clinical Preferences & Defaults</h3>
              <div class="text-sub">Default prescription refill counts, consultation slot durations, and formulary preferences</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-clinical-prefs">Save Defaults</button>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
            <div class="form-group">
              <label class="form-label">Default Consultation Slot Duration</label>
              <select class="form-control" id="pref-slot-duration">
                <option value="15">15 Minutes (Brief Follow-up)</option>
                <option value="30" selected>30 Minutes (Standard Consultation)</option>
                <option value="45">45 Minutes (Comprehensive Review)</option>
                <option value="60">60 Minutes (Initial Intake)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Default Prescription Refill Count</label>
              <select class="form-control" id="pref-default-refills">
                <option value="0">0 Refills (Single Fill)</option>
                <option value="1">1 Refill</option>
                <option value="2" selected>2 Refills</option>
                <option value="3">3 Refills (90-Day Maintenance)</option>
              </select>
            </div>
          </div>
        </div>
      `;
    } else if (activeSection === 'audit') {
      // COMPLETE INTEGRATED AUDIT & ACTIVITY VIEW INSIDE SETTINGS
      const allActivities = MedoraStore.getAuditLogs();
      let filtered = allActivities;

      if (auditModuleFilter !== 'all') {
        filtered = filtered.filter(a => a.module.toLowerCase() === auditModuleFilter.toLowerCase());
      }

      if (auditSearchTerm) {
        const q = auditSearchTerm.toLowerCase();
        filtered = filtered.filter(a => 
          (a.action || '').toLowerCase().includes(q) ||
          (a.record || '').toLowerCase().includes(q) ||
          (a.details || '').toLowerCase().includes(q) ||
          (a.module || '').toLowerCase().includes(q)
        );
      }

      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Institutional Audit & Activity Log</h3>
              <div class="text-sub">Immutable demonstration audit trail of clinical actions, prescriptions, and security events</div>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="SettingsPage.exportAuditCsv()">
              ${MedoraComponents.getIcon('download')} Export Audit CSV
            </button>
          </div>

          <!-- Audit Filters Bar -->
          <div style="display:flex; gap:12px; margin-bottom:14px; flex-wrap:wrap;">
            <div style="position:relative; flex:1; min-width:240px;">
              <span style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
                ${MedoraComponents.getIcon('search')}
              </span>
              <input type="text" class="form-control" id="set-audit-search" placeholder="Search audit logs..." value="${auditSearchTerm}" style="padding-left:32px; height:34px; font-size:12px;" />
            </div>
            <select class="form-control" id="set-audit-filter" style="width:200px; height:34px; font-size:12px;">
              <option value="all" ${auditModuleFilter === 'all' ? 'selected' : ''}>All Clinical Modules</option>
              <option value="Consultations" ${auditModuleFilter === 'Consultations' ? 'selected' : ''}>Consultations</option>
              <option value="Prescriptions" ${auditModuleFilter === 'Prescriptions' ? 'selected' : ''}>Prescriptions</option>
              <option value="Diagnostic Orders" ${auditModuleFilter === 'Diagnostic Orders' ? 'selected' : ''}>Diagnostic Orders</option>
              <option value="Tasks & Referrals" ${auditModuleFilter === 'Tasks & Referrals' ? 'selected' : ''}>Tasks & Referrals</option>
              <option value="Clinical Alerts" ${auditModuleFilter === 'Clinical Alerts' ? 'selected' : ''}>Clinical Alerts</option>
              <option value="Consent Management" ${auditModuleFilter === 'Consent Management' ? 'selected' : ''}>Consent Management</option>
              <option value="Authentication" ${auditModuleFilter === 'Authentication' ? 'selected' : ''}>Authentication</option>
            </select>
          </div>

          <!-- Audit Table -->
          <div class="table-responsive" style="border:1px solid var(--border-light); border-radius:6px; max-height:440px; overflow-y:auto;">
            <table class="table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Module</th>
                  <th>Action Performed</th>
                  <th>Associated Record</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(act => `
                  <tr>
                    <td class="text-sub" style="font-size:11.5px; white-space:nowrap;">${act.time}</td>
                    <td><span class="tag-chip" style="font-size:10.5px;">${act.module}</span></td>
                    <td class="semibold" style="font-size:12px;">${act.action}</td>
                    <td style="font-family:monospace; font-size:11px;">${act.record}</td>
                    <td>${MedoraComponents.renderBadge(act.status)}</td>
                    <td class="truncate" style="max-width:240px; font-size:11.5px; color:var(--text-secondary);" title="${act.details}">
                      ${act.details}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
  }

  function switchSection(sectionName) {
    activeSection = sectionName;
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function attachListeners(container, doctor, settings) {
    const btnSaveProfile = container.querySelector('#btn-save-profile');
    if (btnSaveProfile) {
      btnSaveProfile.onclick = () => {
        const name = container.querySelector('#doc-fullname').value;
        const email = container.querySelector('#doc-email').value;
        const phone = container.querySelector('#doc-phone').value;
        const specialty = container.querySelector('#doc-specialty').value;
        const dept = container.querySelector('#doc-dept').value;
        const qual = container.querySelector('#doc-qual').value;
        const bio = container.querySelector('#doc-bio').value;

        MedoraStore.updateDoctorProfile({
          name: name,
          email: email,
          phone: phone,
          specialty: specialty,
          department: dept,
          qualifications: qual,
          bio: bio
        });

        MedoraComponents.showToast('Doctor profile changes saved successfully.', 'success');
        render(container);
      };
    }

    const auditSearch = container.querySelector('#set-audit-search');
    if (auditSearch) {
      auditSearch.oninput = (e) => {
        auditSearchTerm = e.target.value;
        render(container);
      };
    }

    const auditFilter = container.querySelector('#set-audit-filter');
    if (auditFilter) {
      auditFilter.onchange = (e) => {
        auditModuleFilter = e.target.value;
        render(container);
      };
    }
  }

  function confirmLogout() {
    MedoraComponents.confirmDialog(
      'Sign Out of MEDORA Doctor Portal',
      'Are you sure you want to end your active physician session? All unsaved consultation drafts should be signed or saved before logging out.',
      'Sign Out',
      () => {
        MedoraApp.logout();
      }
    );
  }

  function exportAuditCsv() {
    const logs = MedoraStore.getAuditLogs();
    let csv = 'Timestamp,Module,Action,Record,Status,Details\n';
    logs.forEach(l => {
      csv += `"${l.time}","${l.module}","${l.action}","${l.record}","${l.status}","${(l.details || '').replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medora-audit-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    MedoraComponents.showToast('Audit trail exported as CSV.', 'success');
  }

  return {
    render,
    switchSection,
    confirmLogout,
    exportAuditCsv
  };
})();
