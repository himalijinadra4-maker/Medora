/**
 * MEDORA DOCTOR PORTAL — SETTINGS & PREFERENCES MODULE
 * Clean vertically organized settings list, physician credentials, consultation fees,
 * comprehensive schedule & availability suite, clinical defaults, integrated audit trail & sign out.
 */

window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'profile'; // 'profile', 'preferences', 'security', 'clinical', 'schedule', 'audit'
  let activeScheduleTab = 'calendar'; // 'calendar', 'working-hours', 'block-time', 'leave', 'availability'
  let calendarView = 'month'; // 'month', 'week', 'day'
  let calendarDate = new Date(2026, 10, 30); // Default to Nov 30, 2026 (portal simulation baseline)
  let auditSearchTerm = '';
  let auditModuleFilter = 'all';

  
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
        window.MedoraSettingsV2.render(inner, (typeof doctor !== 'undefined' && doctor ? { name: doctor.name, employeeId: doctor.id || doctor.employeeId || '', role: 'Doctor', department: doctor.department || 'Clinical Medicine', email: doctor.email || 'doctor@medora.org' } : { name: 'Attending Doctor', employeeId: '', role: 'Doctor', department: 'Clinical Medicine' }), { portal: 'medora-doctor-portal' });
      }
    } catch (_e) {}
  }

  function render(container, params = {}) {
    setTimeout(() => _mountMedoraHrSettingsV2(container), 0);
    if (params && params.section) {
      activeSection = params.section;
    }
    if (params && params.tab) {
      activeScheduleTab = params.tab;
    }

    const doctor = MedoraStore.getDoctorProfile ? MedoraStore.getDoctorProfile() : MedoraData.doctorProfile;
    const settings = MedoraStore.getSettings();
    const facility = MedoraStore.getActiveFacility();
    if (!facility.isPrivatePractice && (activeSection === 'practice-fees' || activeSection === 'practice-services')) {
      activeSection = 'profile';
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Settings & Preferences</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Physician Credentials, Schedule & Availability, Security Configurations, Clinical Defaults & System Audit Log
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
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:18px; margin:0;">${doctor.name}</h2>
                <span class="badge badge-mint">Licensed & Verified</span>
                <span class="badge badge-neutral" style="font-family:monospace;">Medora ID: ${doctor.medoraId || 'MED-DOC-001'}</span>
                <span class="badge badge-neutral">Role: ${doctor.role || 'Doctor'}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                ${doctor.title} · <span style="font-family:monospace; font-weight:600; color:var(--text-primary);">${doctor.license}</span> · NPI: <span style="font-family:monospace;">${doctor.npi}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Active Workspace: <strong>${facility.name}</strong>${facility.isPrivatePractice ? ' (Private Practice)' : ''} · Department of <strong>${doctor.department}</strong>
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
        <!-- Left: Clean Vertically Organized Settings Menu List (Strict Ordered Sequence 1 to 7) -->
        <div class="card" style="padding: 8px 0; overflow:hidden;">
          <div style="padding: 8px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
            Settings & Governance
          </div>

          <!-- 1. Doctor Profile & Credentials -->
          <div class="settings-nav-item ${activeSection === 'profile' ? 'active' : ''}" onclick="SettingsPage.switchSection('profile')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('user')} <span>Doctor Profile & Credentials</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <!-- 2. Account & Notifications -->
          <div class="settings-nav-item ${activeSection === 'preferences' ? 'active' : ''}" onclick="SettingsPage.switchSection('preferences')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('settings')} <span>Account & Notifications</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <!-- 3. Security & Authentication -->
          <div class="settings-nav-item ${activeSection === 'security' ? 'active' : ''}" onclick="SettingsPage.switchSection('security')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('lock')} <span>Security & Authentication</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <!-- 4. Clinical Preferences & Defaults -->
          <div class="settings-nav-item ${activeSection === 'clinical' ? 'active' : ''}" onclick="SettingsPage.switchSection('clinical')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('prescriptions')} <span>Clinical Preferences & Defaults</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <!-- 5. Schedule & Availability -->
          <div class="settings-nav-item ${activeSection === 'schedule' ? 'active' : ''}" onclick="SettingsPage.switchSection('schedule')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('calendar')} <span>Schedule & Availability</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          <!-- 6. Audit & Activity Trail -->
          <div class="settings-nav-item ${activeSection === 'audit' ? 'active' : ''}" onclick="SettingsPage.switchSection('audit')">
            <span style="display:flex; align-items:center; gap:10px;">
              ${MedoraComponents.getIcon('audit-activity')} <span>Audit & Activity Trail</span>
            </span>
            <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
          </div>

          ${facility.isPrivatePractice ? `
            <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>
            <div style="padding: 6px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
              Independent Practice
            </div>
            <div class="settings-nav-item ${activeSection === 'practice-fees' ? 'active' : ''}" onclick="SettingsPage.switchSection('practice-fees')">
              <span style="display:flex; align-items:center; gap:10px;">
                ${MedoraComponents.getIcon('billing-payments')} <span>Practice Profile, Fees &amp; Payments</span>
              </span>
              <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
            </div>
            <div class="settings-nav-item ${activeSection === 'practice-services' ? 'active' : ''}" onclick="SettingsPage.switchSection('practice-services')">
              <span style="display:flex; align-items:center; gap:10px;">
                ${MedoraComponents.getIcon('remote-patient-monitoring')} <span>Services (Telehealth &amp; RPM)</span>
              </span>
              <span style="color:var(--text-muted);">${MedoraComponents.getIcon('chevronRight')}</span>
            </div>
          ` : ''}

          <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>

          <!-- 7. Sign Out of MEDORA -->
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
      const fees = (MedoraStore.getFacilityFeeSchedule && MedoraStore.getFacilityFeeSchedule(facility.id)) || doctor.consultationFees || {
        inPerson: '$150.00',
        teleconsultation: '$110.00',
        followUp: '$75.00',
        currency: 'USD ($)',
        applicableFacility: `${facility.name} — ${facility.type || 'Inpatient & Ambulatory Services'}`
      };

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
                <label class="form-label">Medora ID (Single Identity)</label>
                <input type="text" class="form-control" value="${doctor.medoraId || 'MED-DOC-001'}" readonly style="background:#F3F4F6; font-family:monospace; font-weight:600;" />
              </div>
              <div class="form-group">
                <label class="form-label">Account Role</label>
                <input type="text" class="form-control" value="${doctor.role || 'Doctor'}" readonly style="background:#F3F4F6;" />
              </div>
            </div>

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

            <div class="form-group" style="margin-bottom:16px;">
              <label class="form-label">Authorized Workspaces (Single Login)</label>
              <div style="display:flex; flex-wrap:wrap; gap:6px; padding:8px 10px; background:#F3F4F6; border:1px solid var(--border-light); border-radius:6px;">
                ${(MedoraStore.getFacilities ? MedoraStore.getFacilities() : []).map(f => `
                  <span class="badge ${f.id === facility.id ? 'badge-mint' : 'badge-neutral'}">${f.name}${f.isPrivatePractice ? ' (Private)' : ''}</span>
                `).join('')}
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

            <div class="form-group" style="margin-bottom:16px;">
              <label class="form-label">Physician Biography & Clinical Statement</label>
              <textarea class="form-control" id="doc-bio" rows="3">${doctor.bio || 'Attending Physician specializing in preventative cardiology, hypertension management, and adult chronic disease care.'}</textarea>
            </div>

            <!-- SECTION 1: CONSULTATION FEES (READ-ONLY SECTION BELOW BIOGRAPHY) -->
            <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border-light);">
              <div style="margin-bottom: 14px;">
                <h4 style="font-size: 14.5px; margin: 0 0 3px 0; font-weight: 600; color: var(--text-primary);">Consultation Fees</h4>
                <div class="text-sub" style="font-size: 12px;">Standard institutionally approved fee schedule for clinical encounters (View-Only)</div>
              </div>

              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
                <div class="form-group">
                  <label class="form-label">In-Person Consultation Fee</label>
                  <input type="text" class="form-control" value="${fees.inPerson}" readonly style="background:#F3F4F6; cursor:not-allowed;" />
                </div>
                <div class="form-group">
                  <label class="form-label">Teleconsultation Fee</label>
                  <input type="text" class="form-control" value="${fees.teleconsultation}" readonly style="background:#F3F4F6; cursor:not-allowed;" />
                </div>
              </div>

              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
                <div class="form-group">
                  <label class="form-label">Follow-up Consultation Fee</label>
                  <input type="text" class="form-control" value="${fees.followUp}" readonly style="background:#F3F4F6; cursor:not-allowed;" />
                </div>
                <div class="form-group">
                  <label class="form-label">Currency</label>
                  <input type="text" class="form-control" value="${fees.currency}" readonly style="background:#F3F4F6; cursor:not-allowed;" />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Applicable Healthcare Facility</label>
                <input type="text" class="form-control" value="${facility.name} — ${facility.type || 'Inpatient & Ambulatory Services'}" readonly style="background:#F3F4F6; cursor:not-allowed;" />
              </div>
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
                Managed by ${facility.name} Identity Gateway. Single Medora ID (${doctor.medoraId || 'MED-DOC-001'}) authentication active across authorized facilities.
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
    } else if (activeSection === 'practice-fees' && facility.isPrivatePractice) {
      const ip = MedoraStore.getIndependentPracticeSettings();
      const methodsList = ['Cash', 'Card', 'Bank Transfer', 'Mobile Money'];
      const accepted = (ip.paymentSettings && ip.paymentSettings.acceptedMethods) || methodsList;
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Independent Practice Profile, Fees &amp; Payment Settings</h3>
              <div class="text-sub">Configure private outpatient clinic details, consultation pricing, slot duration, and payment settlement methods.</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-practice-fees">Save Practice Configuration</button>
          </div>

          <form id="practice-fees-form" onsubmit="return false;">
            <h4 style="font-size:13.5px; margin:0 0 10px 0;">Practice Profile</h4>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:14px; margin-bottom:16px;">
              <div class="form-group" style="margin:0;">
                <label class="form-label">Practice Name</label>
                <input type="text" class="form-control" id="ip-practice-name" value="${ip.practiceProfile.practiceName || ''}" />
              </div>
              <div class="form-group" style="margin:0;">
                <label class="form-label">Practice Phone</label>
                <input type="text" class="form-control" id="ip-clinic-phone" value="${ip.practiceProfile.clinicPhone || ''}" />
              </div>
              <div class="form-group" style="margin:0;">
                <label class="form-label">Practice Email</label>
                <input type="email" class="form-control" id="ip-clinic-email" value="${ip.practiceProfile.clinicEmail || ''}" />
              </div>
              <div class="form-group" style="margin:0;">
                <label class="form-label">Practice Address</label>
                <input type="text" class="form-control" id="ip-clinic-address" value="${ip.practiceProfile.clinicAddress || ''}" />
              </div>
            </div>

            <div style="border-top:1px solid var(--border-light); padding-top:16px; margin-bottom:16px;">
              <h4 style="font-size:13.5px; margin:0 0 4px 0;">Consultation Fees (Editable)</h4>
              <div class="text-sub" style="font-size:11.5px; margin-bottom:12px;">New invoices generated in Independent Practice use these fees. Previously issued invoices retain their historical amounts unchanged.</div>
              <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:14px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">In-Person Consultation ($)</label>
                  <input type="number" step="0.01" min="0" class="form-control" id="ip-fee-inperson" value="${Number(ip.consultationFees.inPerson || 140)}" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Teleconsultation ($)</label>
                  <input type="number" step="0.01" min="0" class="form-control" id="ip-fee-tele" value="${Number(ip.consultationFees.teleconsultation || 100)}" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Follow-up Consultation ($)</label>
                  <input type="number" step="0.01" min="0" class="form-control" id="ip-fee-followup" value="${Number(ip.consultationFees.followUp || 70)}" />
                </div>
              </div>
            </div>

            <div style="border-top:1px solid var(--border-light); padding-top:16px; margin-bottom:16px;">
              <h4 style="font-size:13.5px; margin:0 0 10px 0;">Appointment &amp; Payment Settings</h4>
              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:14px; margin-bottom:12px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Slot Duration (Minutes)</label>
                  <select class="form-control" id="ip-slot-duration">
                    ${[15, 20, 30, 45, 60].map(m => `<option value="${m}" ${Number(ip.appointmentSettings.slotDurationMinutes) === m ? 'selected' : ''}>${m} minutes</option>`).join('')}
                  </select>
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Default Payment Method</label>
                  <select class="form-control" id="ip-default-pay-method">
                    ${methodsList.map(m => `<option value="${m}" ${ip.paymentSettings.defaultMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-group" style="margin:0;">
                <label class="form-label">Accepted Private Payment Methods</label>
                <div style="display:flex; gap:14px; flex-wrap:wrap; margin-top:4px;">
                  ${methodsList.map(m => `
                    <label style="display:flex; align-items:center; gap:6px; font-size:12.5px; cursor:pointer;">
                      <input type="checkbox" name="ip-pay-method" value="${m}" ${accepted.includes(m) ? 'checked' : ''} style="accent-color:#30343B;" /> ${m}
                    </label>
                  `).join('')}
                </div>
              </div>
            </div>
          </form>
        </div>
      `;
    } else if (activeSection === 'practice-services' && facility.isPrivatePractice) {
      const ip = MedoraStore.getIndependentPracticeSettings();
      const rpmRecordsCount = MedoraStore.getRemoteMonitoring ? MedoraStore.getRemoteMonitoring().length : 0;
      return `
        <div>
          <div style="margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <h3 style="font-size:16px; margin:0 0 2px 0;">Independent Practice Optional Services</h3>
            <div class="text-sub">Enable or disable virtual telemedicine and optional standalone Remote Patient Monitoring (RPM) for your private practice.</div>
          </div>

          <div class="card" style="padding:16px 18px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="font-size:13.5px; display:block;">Telemedicine Consultations</strong>
              <span class="text-sub" style="font-size:12px;">Allow booking video teleconsultations and opening virtual rooms in Independent Practice.</span>
            </div>
            <label class="switch">
              <input type="checkbox" id="ip-toggle-telemedicine" ${ip.services.telemedicineEnabled !== false ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <div class="card" style="padding:16px 18px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="font-size:13.5px; display:block;">Remote Patient Monitoring (Optional Standalone Module)</strong>
              <span class="text-sub" style="font-size:12px;">
                Adds Remote Patient Monitoring to the Independent Practice sidebar.
                ${rpmRecordsCount > 0 ? `<strong>${rpmRecordsCount} preserved patient monitoring record(s)</strong> currently exist in archive.` : ''}
              </span>
            </div>
            <label class="switch">
              <input type="checkbox" id="ip-toggle-rpm" ${ip.services.rpmEnabled ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
        </div>
      `;
    } else if (activeSection === 'schedule') {
      // SECTION 2: SCHEDULE & AVAILABILITY (COMPLETE 5-TAB SUITE)
      return renderScheduleAndAvailabilityContent(facility);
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
              <option value="Schedule & Availability" ${auditModuleFilter === 'Schedule & Availability' ? 'selected' : ''}>Schedule & Availability</option>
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

  // =========================================================================
  // SCHEDULE & AVAILABILITY CONTENT RENDERER (5 TABS)
  // =========================================================================
  function renderScheduleAndAvailabilityContent(facility) {
    const blockedTimes = MedoraStore.getBlockedTimes ? MedoraStore.getBlockedTimes() : [];
    const leaveRequests = MedoraStore.getLeaveRequests ? MedoraStore.getLeaveRequests() : [];

    return `
      <div>
        <!-- Heading & Subtitle -->
        <div style="margin-bottom: 20px; padding-bottom: 14px; border-bottom: 1px solid var(--border-light);">
          <h3 style="font-size: 18px; margin: 0 0 4px 0; font-weight: 700; color: var(--text-primary);">Schedule & Availability</h3>
          <div class="text-sub" style="font-size: 13px;">Manage your clinical calendar, working hours, blocked time, leave requests and consultation availability.</div>
        </div>

        <!-- 5 Functional Tabs Navigation -->
        <div class="tabs-header" style="margin-bottom: 22px; display: flex; align-items: center; gap: 14px; border-bottom: 1px solid var(--border-color); overflow-x: auto; white-space: nowrap;">
          <button class="tab-btn ${activeScheduleTab === 'calendar' ? 'active' : ''}" onclick="SettingsPage.switchScheduleTab('calendar')" style="height: 40px;">
            ${MedoraComponents.getIcon('calendar')} Calendar
          </button>
          <button class="tab-btn ${activeScheduleTab === 'working-hours' ? 'active' : ''}" onclick="SettingsPage.switchScheduleTab('working-hours')" style="height: 40px;">
            ${MedoraComponents.getIcon('clock')} Working Hours
          </button>
          <button class="tab-btn ${activeScheduleTab === 'block-time' ? 'active' : ''}" onclick="SettingsPage.switchScheduleTab('block-time')" style="height: 40px;">
            ${MedoraComponents.getIcon('xCircle')} Block Time <span class="tab-count">${blockedTimes.length}</span>
          </button>
          <button class="tab-btn ${activeScheduleTab === 'leave' ? 'active' : ''}" onclick="SettingsPage.switchScheduleTab('leave')" style="height: 40px;">
            ${MedoraComponents.getIcon('user')} Leave Management <span class="tab-count">${leaveRequests.length}</span>
          </button>
          <button class="tab-btn ${activeScheduleTab === 'availability' ? 'active' : ''}" onclick="SettingsPage.switchScheduleTab('availability')" style="height: 40px;">
            ${MedoraComponents.getIcon('check')} Availability
          </button>
        </div>

        <!-- Sub-Tab Content -->
        <div id="schedule-subtab-container">
          ${activeScheduleTab === 'calendar' ? renderScheduleCalendarTab() :
            activeScheduleTab === 'working-hours' ? renderScheduleWorkingHoursTab() :
            activeScheduleTab === 'block-time' ? renderScheduleBlockTimeTab() :
            activeScheduleTab === 'leave' ? renderScheduleLeaveTab() :
            renderScheduleAvailabilityTab()}
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // A. CALENDAR TAB
  // -------------------------------------------------------------------------
  function renderScheduleCalendarTab() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const monthTitle = `${monthNames[month]} ${year}`;

    return `
      <div>
        <!-- Calendar Toolbar -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 16px; flex-wrap:wrap; gap: 12px;">
          <!-- Navigation -->
          <div style="display:flex; align-items:center; gap: 8px;">
            <button class="btn btn-secondary btn-sm" onclick="SettingsPage.prevCalendar()" style="height: 32px; padding: 0 10px;" title="Previous">
              ${MedoraComponents.getIcon('chevronLeft')}
            </button>
            <button class="btn btn-secondary btn-sm" onclick="SettingsPage.todayCalendar()" style="height: 32px; font-weight: 600;">
              Today
            </button>
            <button class="btn btn-secondary btn-sm" onclick="SettingsPage.nextCalendar()" style="height: 32px; padding: 0 10px;" title="Next">
              ${MedoraComponents.getIcon('chevronRight')}
            </button>
            <h4 style="margin: 0 0 0 8px; font-size: 16px; font-weight: 700; color: var(--text-primary);">${monthTitle}</h4>
          </div>

          <!-- View Switcher -->
          <div style="display:inline-flex; background: #F1F5F9; border-radius: 6px; padding: 2px;">
            <button class="btn btn-sm ${calendarView === 'month' ? 'btn-primary' : 'btn-secondary'}" onclick="SettingsPage.setCalendarView('month')" style="height: 28px; font-size: 12px; border:none; ${calendarView === 'month' ? '' : 'background:transparent;'}">Month</button>
            <button class="btn btn-sm ${calendarView === 'week' ? 'btn-primary' : 'btn-secondary'}" onclick="SettingsPage.setCalendarView('week')" style="height: 28px; font-size: 12px; border:none; ${calendarView === 'week' ? '' : 'background:transparent;'}">Week</button>
            <button class="btn btn-sm ${calendarView === 'day' ? 'btn-primary' : 'btn-secondary'}" onclick="SettingsPage.setCalendarView('day')" style="height: 28px; font-size: 12px; border:none; ${calendarView === 'day' ? '' : 'background:transparent;'}">Day</button>
          </div>
        </div>

        <!-- Legend Bar (Subtle green, red, neutral gray indicators) -->
        <div style="display:flex; align-items:center; gap:16px; margin-bottom:14px; font-size:12px; color:var(--text-secondary); flex-wrap:wrap; padding: 8px 12px; background:#F8FAFC; border-radius:6px; border:1px solid #E2E8F0;">
          <span style="font-weight:600; color:var(--text-primary);">Legend:</span>
          <span style="display:inline-flex; align-items:center; gap:5px;">
            <span style="width:8px; height:8px; border-radius:50%; background:#10B981;"></span> In-Person Consultation
          </span>
          <span style="display:inline-flex; align-items:center; gap:5px;">
            <span style="width:8px; height:8px; border-radius:50%; background:#3B82F6;"></span> Teleconsultation
          </span>
          <span style="display:inline-flex; align-items:center; gap:5px;">
            <span style="width:8px; height:8px; border-radius:50%; background:#6B7280;"></span> Follow-up Review
          </span>
          <span style="display:inline-flex; align-items:center; gap:5px;">
            <span style="width:8px; height:8px; border-radius:50%; background:#EF4444;"></span> Blocked Time
          </span>
          <span style="display:inline-flex; align-items:center; gap:5px;">
            <span style="width:8px; height:8px; border-radius:50%; background:#F59E0B;"></span> Approved Leave
          </span>
        </div>

        <!-- Dynamic Calendar Grid Area -->
        ${calendarView === 'month' ? renderMonthCalendar(year, month) :
          calendarView === 'week' ? renderWeekCalendar(calendarDate) :
          renderDayCalendar(calendarDate)}
      </div>
    `;
  }

  function getEventsForDate(dateStr) {
    const allAppointments = MedoraStore.getAppointments ? MedoraStore.getAppointments() : [];
    const allFollowUps = MedoraStore.getFollowUps ? MedoraStore.getFollowUps() : [];
    const allBlocked = MedoraStore.getBlockedTimes ? MedoraStore.getBlockedTimes() : [];
    const allLeaves = MedoraStore.getLeaveRequests ? MedoraStore.getLeaveRequests() : [];

    const appointments = allAppointments.filter(a => a.date === dateStr);
    const followUps = allFollowUps.filter(f => f.date === dateStr);
    const blocked = allBlocked.filter(b => b.date === dateStr && b.status === 'Active');
    const leaves = allLeaves.filter(l => l.status === 'Approved' && dateStr >= l.startDate && dateStr <= l.endDate);

    return { appointments, followUps, blocked, leaves };
  }

  function renderMonthCalendar(year, month) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const prevMonthDays = new Date(year, month, 0).getDate();
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let html = `
      <div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden; background:#FFFFFF;">
        <!-- Day Labels Header -->
        <div style="display:grid; grid-template-columns: repeat(7, 1fr); background:#F8FAFC; border-bottom:1px solid #E2E8F0; text-align:center;">
          ${dayLabels.map(d => `<div style="padding:10px 4px; font-size:12px; font-weight:600; color:var(--text-secondary); text-transform:uppercase;">${d}</div>`).join('')}
        </div>
        <!-- Days Grid -->
        <div style="display:grid; grid-template-columns: repeat(7, 1fr); border-collapse:collapse;">
    `;

    // Previous month padding days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const pDay = prevMonthDays - i;
      html += `
        <div style="min-height:95px; padding:6px; border-right:1px solid #F1F5F9; border-bottom:1px solid #F1F5F9; background:#FAFAFA; color:#94A3B8;">
          <div style="font-size:11.5px; font-weight:500;">${pDay}</div>
        </div>
      `;
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isToday = dateStr === '2026-11-30';
      const events = getEventsForDate(dateStr);
      const totalEvents = events.appointments.length + events.blocked.length + events.leaves.length + events.followUps.length;

      html += `
        <div style="min-height:105px; padding:6px; border-right:1px solid #E2E8F0; border-bottom:1px solid #E2E8F0; background:${isToday ? '#F0FDF4' : '#FFFFFF'}; position:relative;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <span style="font-size:12px; font-weight:${isToday ? '700' : '600'}; ${isToday ? 'background:#10B981; color:#fff; width:22px; height:22px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center;' : 'color:var(--text-primary);'}">
              ${day}
            </span>
            ${isToday ? `<span style="font-size:10px; font-weight:600; color:#059669; text-transform:uppercase;">Today</span>` : ''}
          </div>

          <div style="display:flex; flex-direction:column; gap:3px;">
            <!-- Approved Leave Pill -->
            ${events.leaves.map(l => `
              <div onclick="SettingsPage.openViewLeaveModal('${l.id}')" title="Approved Leave: ${l.leaveType} (${l.reason})" style="background:rgba(245, 158, 11, 0.12); color:#B45309; border:1px solid rgba(245, 158, 11, 0.25); border-radius:4px; padding:2px 5px; font-size:10.5px; font-weight:600; cursor:pointer; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                🏖️ ${l.leaveType.split('/')[0]}
              </div>
            `).join('')}

            <!-- Blocked Time Pill -->
            ${events.blocked.map(b => `
              <div onclick="SettingsPage.openViewBlockedTimeModal('${b.id}')" title="Blocked: ${b.reason} (${b.start}-${b.end})" style="background:rgba(239, 68, 68, 0.1); color:#DC2626; border:1px solid rgba(239, 68, 68, 0.25); border-radius:4px; padding:2px 5px; font-size:10.5px; font-weight:600; cursor:pointer; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                🚫 ${b.allDay ? 'All Day' : b.start} ${b.reason}
              </div>
            `).join('')}

            <!-- Appointments Pills -->
            ${events.appointments.slice(0, 2).map(a => {
              const isTele = a.type && a.type.toLowerCase().includes('tele');
              return `
                <div onclick="SettingsPage.openAppointmentModal('${a.id}')" title="${a.patientName} (${a.time}) — ${a.type}" style="background:${isTele ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)'}; color:${isTele ? '#1D4ED8' : '#047857'}; border:1px solid ${isTele ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)'}; border-radius:4px; padding:2px 5px; font-size:10.5px; font-weight:500; cursor:pointer; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                  ${isTele ? '📹' : '🩺'} ${a.time.split(' ')[0]} ${a.patientName.split(' ')[0]}
                </div>
              `;
            }).join('')}

            ${totalEvents > 3 ? `
              <div onclick="SettingsPage.openDayView('${dateStr}')" style="font-size:10px; color:var(--text-muted); cursor:pointer; font-weight:600; text-align:right; margin-top:1px;">
                +${totalEvents - 2} more
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    // Next month padding days to complete grid
    const totalRendered = firstDayIndex + daysInMonth;
    const nextDays = (7 - (totalRendered % 7)) % 7;
    for (let i = 1; i <= nextDays; i++) {
      html += `
        <div style="min-height:95px; padding:6px; border-right:1px solid #F1F5F9; border-bottom:1px solid #F1F5F9; background:#FAFAFA; color:#94A3B8;">
          <div style="font-size:11.5px; font-weight:500;">${i}</div>
        </div>
      `;
    }

    html += `</div></div>`;
    return html;
  }

  function renderWeekCalendar(baseDate) {
    // Determine start of week (Sunday)
    const current = new Date(baseDate);
    const dayOfWeek = current.getDay();
    const sunday = new Date(current);
    sunday.setDate(current.getDate() - dayOfWeek);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      weekDays.push(d);
    }

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return `
      <div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden; background:#FFFFFF;">
        <div style="display:grid; grid-template-columns: repeat(7, 1fr); background:#F8FAFC; border-bottom:1px solid #E2E8F0; text-align:center;">
          ${weekDays.map(d => {
            const dateStr = d.toISOString().split('T')[0];
            const isToday = dateStr === '2026-11-30';
            return `
              <div style="padding:10px 4px; border-right:1px solid #E2E8F0; ${isToday ? 'background:#F0FDF4;' : ''}">
                <div style="font-size:11.5px; font-weight:600; color:var(--text-secondary); text-transform:uppercase;">${dayNames[d.getDay()].slice(0, 3)}</div>
                <div style="font-size:14px; font-weight:700; color:${isToday ? '#059669' : 'var(--text-primary)'}; margin-top:2px;">${d.getDate()}</div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="display:grid; grid-template-columns: repeat(7, 1fr); min-height:360px;">
          ${weekDays.map(d => {
            const dateStr = d.toISOString().split('T')[0];
            const isToday = dateStr === '2026-11-30';
            const events = getEventsForDate(dateStr);

            return `
              <div style="padding:8px 6px; border-right:1px solid #E2E8F0; background:${isToday ? '#FAFDFB' : '#FFFFFF'}; display:flex; flex-direction:column; gap:6px;">
                <!-- Leaves -->
                ${events.leaves.map(l => `
                  <div onclick="SettingsPage.openViewLeaveModal('${l.id}')" style="background:#FEF3C7; border:1px solid #FCD34D; border-radius:6px; padding:6px; font-size:11px; cursor:pointer;">
                    <div style="font-weight:700; color:#92400E;">🏖️ ${l.leaveType}</div>
                    <div class="text-sub truncate" style="color:#B45309;">${l.reason}</div>
                  </div>
                `).join('')}

                <!-- Blocked -->
                ${events.blocked.map(b => `
                  <div onclick="SettingsPage.openViewBlockedTimeModal('${b.id}')" style="background:#FEE2E2; border:1px solid #FCA5A5; border-radius:6px; padding:6px; font-size:11px; cursor:pointer;">
                    <div style="font-weight:700; color:#991B1B;">🚫 ${b.allDay ? 'All-Day Block' : b.start + ' - ' + b.end}</div>
                    <div class="text-sub truncate" style="color:#B91C1C;">${b.reason}</div>
                  </div>
                `).join('')}

                <!-- Appointments -->
                ${events.appointments.map(a => {
                  const isTele = a.type && a.type.toLowerCase().includes('tele');
                  return `
                    <div onclick="SettingsPage.openAppointmentModal('${a.id}')" style="background:${isTele ? '#EFF6FF' : '#ECFDF5'}; border:1px solid ${isTele ? '#BFDBFE' : '#A7F3D0'}; border-radius:6px; padding:6px; font-size:11.5px; cursor:pointer;">
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;">
                        <span style="font-weight:700; color:${isTele ? '#1E40AF' : '#065F46'};">${a.time}</span>
                        ${MedoraComponents.renderBadge(a.consultationStatus || a.encounterStatus || 'Scheduled')}
                      </div>
                      <div class="semibold truncate" style="color:var(--text-primary);">${a.patientName}</div>
                      <div class="text-sub truncate" style="font-size:10.5px;">${a.type}</div>
                    </div>
                  `;
                }).join('')}

                ${events.appointments.length === 0 && events.blocked.length === 0 && events.leaves.length === 0 ? `
                  <div style="font-size:11px; color:#94A3B8; text-align:center; padding-top:20px;">No scheduled events</div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderDayCalendar(baseDate) {
    const dateStr = baseDate.toISOString().split('T')[0];
    const events = getEventsForDate(dateStr);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const formatted = `${dayNames[baseDate.getDay()]}, ${baseDate.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}`;

    const hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

    return `
      <div>
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <h4 style="font-size:15px; margin:0; font-weight:700;">${formatted}</h4>
            <div class="text-sub" style="font-size:12px; margin-top:2px;">${events.appointments.length} Consultations · ${events.blocked.length} Blocked Slots · ${events.leaves.length} Leave Events</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="SettingsPage.openAddBlockedTimeModal('${dateStr}')">
            ${MedoraComponents.getIcon('plus')} Block Time on this Day
          </button>
        </div>

        <!-- Approved Leave Banner if any -->
        ${events.leaves.map(l => `
          <div style="background:#FEF3C7; border:1px solid #FCD34D; border-radius:8px; padding:12px 16px; margin-bottom:14px; display:flex; align-items:center; gap:12px;">
            <div style="font-size:22px;">🏖️</div>
            <div>
              <strong style="color:#92400E; font-size:13.5px;">Physician on Approved Leave: ${l.leaveType}</strong>
              <div style="font-size:12px; color:#B45309;">${l.reason} · Duration: ${l.startDate} to ${l.endDate} (${l.totalDays} days)</div>
            </div>
          </div>
        `).join('')}

        <!-- Hourly Schedule Table -->
        <div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden; background:#FFFFFF;">
          ${hours.map(h => {
            const hNum = parseInt(h.split(':')[0], 10);
            const hourApts = events.appointments.filter(a => {
              const aH = a.time.includes('PM') && !a.time.startsWith('12') ? parseInt(a.time.split(':')[0], 10) + 12 : parseInt(a.time.split(':')[0], 10);
              return aH === hNum;
            });
            const hourBlocked = events.blocked.filter(b => {
              if (b.allDay) return true;
              const bStartH = parseInt(b.start.split(':')[0], 10);
              const bEndH = parseInt(b.end.split(':')[0], 10);
              return hNum >= bStartH && hNum < bEndH;
            });

            return `
              <div style="display:grid; grid-template-columns: 90px 1fr; border-bottom:1px solid #F1F5F9; min-height:56px;">
                <div style="padding:12px; background:#F8FAFC; border-right:1px solid #E2E8F0; font-family:monospace; font-size:12px; font-weight:600; color:var(--text-secondary);">
                  ${hNum > 12 ? (hNum - 12) + ':00 PM' : (hNum === 12 ? '12:00 PM' : hNum + ':00 AM')}
                </div>
                <div style="padding:8px 12px; display:flex; flex-direction:column; gap:6px; justify-content:center;">
                  ${hourBlocked.map(b => `
                    <div onclick="SettingsPage.openViewBlockedTimeModal('${b.id}')" style="background:#FEE2E2; border:1px solid #FCA5A5; border-radius:4px; padding:6px 10px; font-size:12px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
                      <span style="font-weight:700; color:#991B1B;">🚫 Blocked: ${b.reason}</span>
                      <span style="color:#B91C1C; font-size:11px;">${b.allDay ? 'All-Day' : b.start + ' - ' + b.end}</span>
                    </div>
                  `).join('')}

                  ${hourApts.map(a => `
                    <div onclick="SettingsPage.openAppointmentModal('${a.id}')" style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:4px; padding:6px 10px; font-size:12px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
                      <div>
                        <strong style="color:#065F46;">${a.time} — ${a.patientName}</strong>
                        <span class="text-sub" style="margin-left:8px; font-size:11px;">(${a.type} · ${a.room || 'Room 3A'})</span>
                      </div>
                      ${MedoraComponents.renderBadge(a.consultationStatus || a.encounterStatus || 'Scheduled')}
                    </div>
                  `).join('')}

                  ${hourApts.length === 0 && hourBlocked.length === 0 ? `
                    <span style="font-size:11.5px; color:#CBD5E1;">Available Clinical Consultation Slot</span>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // B. WORKING HOURS TAB
  // -------------------------------------------------------------------------
  function renderScheduleWorkingHoursTab() {
    const workingHours = MedoraStore.getWorkingHours ? MedoraStore.getWorkingHours() : [];

    return `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h4 style="font-size:15px; margin:0 0 2px 0; font-weight:700;">Weekly Working Hours Schedule</h4>
            <div class="text-sub" style="font-size:12.5px;">Configure active clinical working days, shift intervals, and midday break thresholds.</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="SettingsPage.saveWorkingHoursHandler()" style="height:32px;">
            ${MedoraComponents.getIcon('check')} Save Working Hours
          </button>
        </div>

        <div class="card" style="padding:0; overflow:hidden; border:1px solid #E2E8F0;">
          <div class="table-responsive">
            <table class="table" style="margin:0;">
              <thead>
                <tr>
                  <th style="width:140px;">Day</th>
                  <th style="width:130px;">Status</th>
                  <th>Shift Start Time</th>
                  <th>Shift End Time</th>
                  <th>Break Start Time</th>
                  <th>Break End Time</th>
                </tr>
              </thead>
              <tbody>
                ${workingHours.map((wh, idx) => `
                  <tr style="${!wh.enabled ? 'background:#F8FAFC; opacity:0.75;' : ''}">
                    <td class="semibold" style="font-size:13px;">${wh.day}</td>
                    <td>
                      <label class="switch">
                        <input type="checkbox" id="wh-toggle-${idx}" ${wh.enabled ? 'checked' : ''} onchange="SettingsPage.toggleDayEnabled(${idx})" />
                        <span class="slider"></span>
                      </label>
                      <span style="font-size:12px; margin-left:6px; font-weight:600; color:${wh.enabled ? 'var(--mint-text)' : 'var(--text-muted)'};">
                        ${wh.enabled ? 'Active' : 'Off'}
                      </span>
                    </td>
                    <td>
                      <input type="time" class="form-control" id="wh-start-${idx}" value="${wh.start || '08:00'}" ${!wh.enabled ? 'disabled' : ''} style="height:32px; font-size:12.5px; width:120px;" />
                    </td>
                    <td>
                      <input type="time" class="form-control" id="wh-end-${idx}" value="${wh.end || '17:00'}" ${!wh.enabled ? 'disabled' : ''} style="height:32px; font-size:12.5px; width:120px;" />
                    </td>
                    <td>
                      <input type="time" class="form-control" id="wh-bstart-${idx}" value="${wh.breakStart || '12:00'}" ${!wh.enabled ? 'disabled' : ''} style="height:32px; font-size:12.5px; width:120px;" />
                    </td>
                    <td>
                      <input type="time" class="form-control" id="wh-bend-${idx}" value="${wh.breakEnd || '13:00'}" ${!wh.enabled ? 'disabled' : ''} style="height:32px; font-size:12.5px; width:120px;" />
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // C. BLOCK TIME TAB
  // -------------------------------------------------------------------------
  function renderScheduleBlockTimeTab() {
    const blockedTimes = MedoraStore.getBlockedTimes ? MedoraStore.getBlockedTimes() : [];

    return `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h4 style="font-size:15px; margin:0 0 2px 0; font-weight:700;">Blocked Consultation Time</h4>
            <div class="text-sub" style="font-size:12.5px;">Block off clinical time slots for procedure blocks, department meetings, grand rounds or administrative duties.</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="SettingsPage.openAddBlockedTimeModal()" style="height:32px;">
            ${MedoraComponents.getIcon('plus')} Block Time
          </button>
        </div>

        ${blockedTimes.length === 0 ? `
          <div class="card" style="padding: 40px; text-align: center; color: var(--text-secondary);">
            <div style="font-size: 28px; margin-bottom: 8px;">⏱️</div>
            <h4 style="font-size: 15px; margin-bottom: 4px;">No Blocked Consultation Slots</h4>
            <p class="text-sub">You have no active blocked time slots. Your full working hours are open for appointments.</p>
          </div>
        ` : `
          <div class="card" style="padding:0; overflow:hidden; border:1px solid #E2E8F0;">
            <div class="table-responsive">
              <table class="table" style="margin:0;">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time Interval</th>
                    <th>Reason for Blocking</th>
                    <th>Notes & Context</th>
                    <th>Status</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${blockedTimes.map(b => `
                    <tr>
                      <td class="semibold" style="font-size:12.5px; white-space:nowrap;">${b.date}</td>
                      <td style="font-family:monospace; font-size:12px; white-space:nowrap;">
                        ${b.allDay ? '<span class="tag-chip" style="font-weight:600;">All-Day Block</span>' : `${b.start} — ${b.end}`}
                      </td>
                      <td>
                        <span class="badge badge-critical" style="font-size:11px; padding:3px 7px;">${b.reason}</span>
                      </td>
                      <td class="text-sub truncate" style="max-width:220px; font-size:12px;" title="${b.notes || ''}">
                        ${b.notes || '—'}
                      </td>
                      <td>${MedoraComponents.renderBadge(b.status || 'Active')}</td>
                      <td style="text-align:right;">
                        <div style="display:inline-flex; gap:6px;">
                          <button class="btn btn-secondary btn-sm" onclick="SettingsPage.openViewBlockedTimeModal('${b.id}')" title="View Details" style="height:28px; padding:0 8px;">
                            ${MedoraComponents.getIcon('eye')}
                          </button>
                          <button class="btn btn-secondary btn-sm" onclick="SettingsPage.openEditBlockedTimeModal('${b.id}')" title="Edit Block" style="height:28px; padding:0 8px;">
                            ${MedoraComponents.getIcon('edit')}
                          </button>
                          <button class="btn btn-sm btn-outline-danger" onclick="SettingsPage.confirmRemoveBlockedTime('${b.id}')" title="Remove Block" style="height:28px; padding:0 8px;">
                            ${MedoraComponents.getIcon('trash')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `}
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // D. LEAVE MANAGEMENT TAB
  // -------------------------------------------------------------------------
  function renderScheduleLeaveTab() {
    const leaveRequests = MedoraStore.getLeaveRequests ? MedoraStore.getLeaveRequests() : [];

    return `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h4 style="font-size:15px; margin:0 0 2px 0; font-weight:700;">Physician Leave Management</h4>
            <div class="text-sub" style="font-size:12.5px;">Submit and review annual vacation, conference CME, and medical leave requests. Approved leaves automatically block calendar availability.</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="SettingsPage.openAddLeaveModal()" style="height:32px;">
            ${MedoraComponents.getIcon('plus')} Request Leave
          </button>
        </div>

        ${leaveRequests.length === 0 ? `
          <div class="card" style="padding: 40px; text-align: center; color: var(--text-secondary);">
            <div style="font-size: 28px; margin-bottom: 8px;">🏖️</div>
            <h4 style="font-size: 15px; margin-bottom: 4px;">No Leave Records Filed</h4>
            <p class="text-sub">No vacation, conference, or medical leave requests have been submitted.</p>
          </div>
        ` : `
          <div class="card" style="padding:0; overflow:hidden; border:1px solid #E2E8F0;">
            <div class="table-responsive">
              <table class="table" style="margin:0;">
                <thead>
                  <tr>
                    <th>Leave ID</th>
                    <th>Leave Type</th>
                    <th>Duration</th>
                    <th>Total Days</th>
                    <th>Clinical Reason</th>
                    <th>Approval Status</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${leaveRequests.map(l => `
                    <tr>
                      <td><strong class="text-mono" style="font-size:11.5px;">${l.id}</strong></td>
                      <td class="semibold" style="font-size:12.5px;">${l.leaveType}</td>
                      <td style="font-size:12px; white-space:nowrap;">${l.startDate} → ${l.endDate}</td>
                      <td><span class="tag-chip" style="font-weight:600;">${l.totalDays} Day${l.totalDays > 1 ? 's' : ''}</span></td>
                      <td class="text-sub truncate" style="max-width:200px; font-size:12px;" title="${l.reason}">${l.reason}</td>
                      <td>
                        <span class="badge ${l.status === 'Approved' ? 'badge-mint' : (l.status === 'Pending' ? 'badge-warning' : 'badge-critical')}">
                          <span class="badge-dot"></span>${l.status}
                        </span>
                      </td>
                      <td style="text-align:right;">
                        <div style="display:inline-flex; gap:6px;">
                          <button class="btn btn-secondary btn-sm" onclick="SettingsPage.openViewLeaveModal('${l.id}')" title="View Leave Details" style="height:28px; padding:0 8px;">
                            ${MedoraComponents.getIcon('eye')} View
                          </button>
                          ${l.status === 'Pending' ? `
                            <button class="btn btn-secondary btn-sm" onclick="SettingsPage.confirmCancelLeave('${l.id}')" title="Cancel Leave Request" style="height:28px; padding:0 8px; color:var(--critical);">
                              Cancel
                            </button>
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `}
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // E. AVAILABILITY TAB
  // -------------------------------------------------------------------------
  function renderScheduleAvailabilityTab() {
    const availability = MedoraStore.getAvailabilitySettings ? MedoraStore.getAvailabilitySettings() : {};
    const statusInfo = MedoraStore.getDoctorAvailabilityStatus ? MedoraStore.getDoctorAvailabilityStatus('2026-11-30', '10:00') : { available: true, status: 'Available', reason: 'Open for Consultations' };
    const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const activeDays = availability.availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    return `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h4 style="font-size:15px; margin:0 0 2px 0; font-weight:700;">Consultation Availability</h4>
            <div class="text-sub" style="font-size:12.5px;">Manage consultation modalities, active clinical days, time slot durations, and live availability status.</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="SettingsPage.saveAvailabilityHandler()" style="height:32px;">
            ${MedoraComponents.getIcon('check')} Save Availability
          </button>
        </div>

        <!-- Live Status Card (Respects working hours, blocked time, approved leave) -->
        <div class="card" style="padding:16px 20px; margin-bottom:20px; background:${statusInfo.available ? '#F0FDF4' : '#FEF2F2'}; border:1px solid ${statusInfo.available ? '#BBF7D0' : '#FECACA'};">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <div style="width:36px; height:36px; border-radius:50%; background:${statusInfo.available ? '#10B981' : '#EF4444'}; color:#fff; display:flex; align-items:center; justify-content:center; font-size:18px;">
                ${statusInfo.available ? '✓' : '✕'}
              </div>
              <div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <strong style="font-size:14px; color:${statusInfo.available ? '#065F46' : '#991B1B'};">
                    Status: ${statusInfo.status} for Consultations
                  </strong>
                  <span class="badge ${statusInfo.available ? 'badge-mint' : 'badge-critical'}">${statusInfo.status}</span>
                </div>
                <div style="font-size:12px; color:${statusInfo.available ? '#047857' : '#B91C1C'}; margin-top:2px;">
                  ${statusInfo.reason}
                </div>
              </div>
            </div>
            <div style="font-size:11.5px; color:var(--text-secondary);">
              Baseline Check: <strong>Nov 30, 2026 · 10:00 AM</strong>
            </div>
          </div>
        </div>

        <!-- Consultation Modality Toggles -->
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:16px; margin-bottom:20px;">
          <div class="card" style="padding:16px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="font-size:13px; display:block;">In-Person Consultations</strong>
              <span class="text-sub" style="font-size:11.5px;">Clinic examination room visits</span>
            </div>
            <label class="switch">
              <input type="checkbox" id="avail-in-person" ${availability.inPerson !== false ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <div class="card" style="padding:16px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="font-size:13px; display:block;">Teleconsultations</strong>
              <span class="text-sub" style="font-size:11.5px;">Virtual video consultation rooms</span>
            </div>
            <label class="switch">
              <input type="checkbox" id="avail-tele" ${availability.telemedicine !== false ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <div class="card" style="padding:16px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="font-size:13px; display:block;">Follow-up Reviews</strong>
              <span class="text-sub" style="font-size:11.5px;">Post-op and lab follow-up slots</span>
            </div>
            <label class="switch">
              <input type="checkbox" id="avail-followup" ${availability.followUp !== false ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
        </div>

        <!-- Available Consultation Days -->
        <div class="card" style="padding:16px 20px; margin-bottom:20px;">
          <h4 style="font-size:13.5px; margin:0 0 10px 0; font-weight:600;">Available Consultation Days</h4>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            ${allDays.map(d => {
              const isSelected = activeDays.includes(d);
              return `
                <button type="button" class="btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}" onclick="SettingsPage.toggleAvailabilityDay('${d}')" style="height:32px; font-size:12.5px;">
                  ${isSelected ? '✓ ' : ''}${d}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Consultation Slot Durations -->
        <div class="card" style="padding:16px 20px; margin-bottom:20px;">
          <h4 style="font-size:13.5px; margin:0 0 10px 0; font-weight:600;">Consultation Slot Duration</h4>
          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
            ${[15, 20, 30, 45, 60].map(dur => `
              <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:13px;">
                <input type="radio" name="avail-slot-duration" value="${dur}" ${(availability.slotDuration || 30) === dur ? 'checked' : ''} />
                <span>${dur} Minutes</span>
              </label>
            `).join('')}
          </div>
        </div>

        <!-- Consultation Time Slots Overview -->
        <div class="card" style="padding:16px 20px;">
          <h4 style="font-size:13.5px; margin:0 0 6px 0; font-weight:600;">Standard Daily Booking Slots</h4>
          <div class="text-sub" style="font-size:12px; margin-bottom:12px;">Pre-configured slots populated for patients during active working days:</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${(availability.consultationSlots || ['08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM']).map(slot => `
              <span class="tag-chip" style="font-family:monospace; font-size:11.5px; padding:4px 8px; font-weight:600;">${slot}</span>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // ACTIONS, HANDLERS & MODALS FOR SCHEDULE & AVAILABILITY
  // =========================================================================

  function switchSection(sectionName) {
    activeSection = sectionName;
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function switchScheduleTab(tabName) {
    activeScheduleTab = tabName;
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function prevCalendar() {
    if (calendarView === 'month') {
      calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
    } else if (calendarView === 'week') {
      calendarDate = new Date(calendarDate.getTime() - 7 * 86400000);
    } else {
      calendarDate = new Date(calendarDate.getTime() - 86400000);
    }
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function nextCalendar() {
    if (calendarView === 'month') {
      calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
    } else if (calendarView === 'week') {
      calendarDate = new Date(calendarDate.getTime() + 7 * 86400000);
    } else {
      calendarDate = new Date(calendarDate.getTime() + 86400000);
    }
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function todayCalendar() {
    calendarDate = new Date(2026, 10, 30);
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function setCalendarView(view) {
    calendarView = view;
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openDayView(dateStr) {
    calendarDate = new Date(dateStr + 'T00:00:00');
    calendarView = 'day';
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openAppointmentModal(appointmentId) {
    const allAppointments = MedoraStore.getAppointments ? MedoraStore.getAppointments() : [];
    const appt = allAppointments.find(a => a.id === appointmentId);
    if (!appt) return;

    MedoraComponents.openModal({
      title: `Consultation Details — ${appt.patientName}`,
      bodyHtml: `
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <span class="semibold" style="font-size:15px; color:var(--text-primary);">${appt.patientName}</span>
              <span class="text-sub" style="font-size:12px; margin-left:8px;">(${appt.patientId} · ${appt.mrn || 'MRN-10294'})</span>
            </div>
            ${MedoraComponents.renderBadge(appt.consultationStatus || appt.encounterStatus || 'Scheduled')}
          </div>
          <div style="font-size:12.5px; color:var(--text-secondary);">
            Clinical Facility: <strong>${MedoraStore.getActiveFacility().name}</strong> · ${appt.room || 'Clinic Consultation Room'}
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Consultation Modality</label>
            <input type="text" class="form-control" value="${appt.type}" readonly style="background:#F3F4F6;" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Scheduled Date & Time</label>
            <input type="text" class="form-control" value="${appt.date} · ${appt.time}" readonly style="background:#F3F4F6;" />
          </div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label class="form-label">Clinical Reason for Visit</label>
          <input type="text" class="form-control" value="${appt.reason || 'Routine Comprehensive Health Review'}" readonly style="background:#F3F4F6;" />
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Consent & Encounter Status</label>
          <div style="display:flex; gap:8px; align-items:center; margin-top:4px;">
            <span class="badge badge-mint">Patient Consent: Approved</span>
            <span class="badge badge-neutral">Check-in: ${appt.checkInStatus || 'Completed'}</span>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('patients?patientId=${appt.patientId}');">
          ${MedoraComponents.getIcon('eye')} Open Full Patient Chart
        </button>
      `
    });
  }

  function openAddBlockedTimeModal(dateDefault = '') {
    const todayStr = dateDefault || '2026-12-01';

    MedoraComponents.openModal({
      title: 'Block Clinical Consultation Time',
      bodyHtml: `
        <form id="block-time-form" onsubmit="return false;">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Date to Block <span class="required" style="color:var(--critical);">*</span></label>
            <input type="date" class="form-control" id="blk-date" value="${todayStr}" required />
          </div>

          <div style="margin-bottom:12px;">
            <label style="display:inline-flex; align-items:center; gap:8px; font-size:13px; cursor:pointer;">
              <input type="checkbox" id="blk-allday" onchange="SettingsPage.toggleAllDayBlock(this.checked)" />
              <strong style="color:var(--text-primary);">All-Day Block (08:00 AM — 06:00 PM)</strong>
            </label>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;" id="blk-time-row">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Start Time <span class="required" style="color:var(--critical);">*</span></label>
              <input type="time" class="form-control" id="blk-start" value="12:00" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">End Time <span class="required" style="color:var(--critical);">*</span></label>
              <input type="time" class="form-control" id="blk-end" value="14:00" required />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Reason for Blocking <span class="required" style="color:var(--critical);">*</span></label>
            <select class="form-control" id="blk-reason" required>
              <option value="Clinical Department Staff Meeting & Case Review">Clinical Department Staff Meeting & Case Review</option>
              <option value="Surgery / Procedure Block">Surgery / Procedure Block</option>
              <option value="Academic / Grand Rounds">Academic / Grand Rounds</option>
              <option value="Emergency On-Call Duty">Emergency On-Call Duty</option>
              <option value="Hospital Accreditation & Audit Review">Hospital Accreditation & Audit Review</option>
              <option value="Personal / Administrative Duty">Personal / Administrative Duty</option>
              <option value="Other Clinical Unavailability">Other Clinical Unavailability</option>
            </select>
          </div>

          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">Additional Notes & Context</label>
            <textarea class="form-control" id="blk-notes" rows="2" placeholder="Describe administrative purpose or coverage notes..."></textarea>
          </div>

          <div id="blk-conflict-notice" style="display:none; background:#FEF3C7; border:1px solid #FCD34D; border-radius:6px; padding:10px 12px; font-size:12px; color:#92400E; margin-bottom:10px;"></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="SettingsPage.confirmAddBlockedTime()" style="background:#DC2626; color:#fff;">Confirm Block</button>
      `
    });
  }

  function toggleAllDayBlock(checked) {
    const row = document.getElementById('blk-time-row');
    if (row) {
      row.style.opacity = checked ? '0.5' : '1';
      row.querySelectorAll('input').forEach(i => i.disabled = checked);
    }
  }

  function confirmAddBlockedTime() {
    const date = document.getElementById('blk-date').value;
    const allDay = document.getElementById('blk-allday').checked;
    const start = allDay ? '08:00' : document.getElementById('blk-start').value;
    const end = allDay ? '18:00' : document.getElementById('blk-end').value;
    const reason = document.getElementById('blk-reason').value;
    const notes = document.getElementById('blk-notes').value;

    if (!date) {
      MedoraComponents.showToast('Please select a valid date.', 'warning');
      return;
    }
    if (!allDay && start >= end) {
      MedoraComponents.showToast('Start time must be earlier than end time.', 'warning');
      return;
    }

    // Conflict Check against existing consultations
    const allApts = MedoraStore.getAppointments ? MedoraStore.getAppointments() : [];
    const conflicts = allApts.filter(a => a.date === date);

    if (conflicts.length > 0) {
      MedoraComponents.showToast(`Warning: ${conflicts.length} existing appointment(s) fall on ${date}. Block created without cancelling appointments.`, 'warning');
    }

    MedoraStore.addBlockedTime({
      date: date,
      start: start,
      end: end,
      allDay: allDay,
      reason: reason,
      notes: notes,
      status: 'Active'
    });

    MedoraComponents.closeModal();
    MedoraComponents.showToast(`Time slot blocked successfully for ${date}.`, 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openEditBlockedTimeModal(id) {
    const allBlocked = MedoraStore.getBlockedTimes ? MedoraStore.getBlockedTimes() : [];
    const item = allBlocked.find(b => b.id === id);
    if (!item) return;

    MedoraComponents.openModal({
      title: `Edit Blocked Time — ${item.id}`,
      bodyHtml: `
        <form id="edit-block-form" onsubmit="return false;">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Date</label>
            <input type="date" class="form-control" id="edit-blk-date" value="${item.date}" required />
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Start Time</label>
              <input type="time" class="form-control" id="edit-blk-start" value="${item.start}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">End Time</label>
              <input type="time" class="form-control" id="edit-blk-end" value="${item.end}" required />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Reason</label>
            <input type="text" class="form-control" id="edit-blk-reason" value="${item.reason}" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Notes</label>
            <textarea class="form-control" id="edit-blk-notes" rows="2">${item.notes || ''}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="SettingsPage.confirmSaveEditedBlock('${item.id}')">Save Changes</button>
      `
    });
  }

  function confirmSaveEditedBlock(id) {
    const date = document.getElementById('edit-blk-date').value;
    const start = document.getElementById('edit-blk-start').value;
    const end = document.getElementById('edit-blk-end').value;
    const reason = document.getElementById('edit-blk-reason').value;
    const notes = document.getElementById('edit-blk-notes').value;

    if (start >= end) {
      MedoraComponents.showToast('Start time must be earlier than end time.', 'warning');
      return;
    }

    MedoraStore.updateBlockedTime(id, { date, start, end, reason, notes });
    MedoraComponents.closeModal();
    MedoraComponents.showToast('Blocked time slot updated successfully.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function confirmRemoveBlockedTime(id) {
    MedoraComponents.confirmDialog(
      'Remove Blocked Time Slot',
      'Are you sure you want to remove this blocked time slot? The schedule will immediately be marked as available for new consultations.',
      'Remove Block',
      () => {
        MedoraStore.removeBlockedTime(id);
        MedoraComponents.showToast('Blocked time removed. Slot is now available.', 'success');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      }
    );
  }

  function openViewBlockedTimeModal(id) {
    const allBlocked = MedoraStore.getBlockedTimes ? MedoraStore.getBlockedTimes() : [];
    const b = allBlocked.find(item => item.id === id);
    if (!b) return;

    MedoraComponents.openModal({
      title: `Blocked Time Details — ${b.id}`,
      bodyHtml: `
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:14px; margin-bottom:14px;">
          <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">Reason for Blocking</div>
          <div style="font-size:14.5px; font-weight:700; color:var(--critical); margin-top:2px;">🚫 ${b.reason}</div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Date</label>
            <input type="text" class="form-control" value="${b.date}" readonly style="background:#F3F4F6;" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Time Interval</label>
            <input type="text" class="form-control" value="${b.allDay ? 'All-Day Block' : b.start + ' — ' + b.end}" readonly style="background:#F3F4F6;" />
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Physician Notes</label>
          <textarea class="form-control" rows="3" readonly style="background:#F3F4F6;">${b.notes || 'No additional notes provided.'}</textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function openAddLeaveModal() {
    MedoraComponents.openModal({
      title: 'Submit Physician Leave Request',
      bodyHtml: `
        <form id="leave-request-form" onsubmit="return false;">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Leave Type <span class="required" style="color:var(--critical);">*</span></label>
            <select class="form-control" id="lev-type" required>
              <option value="Annual / Vacation Leave">Annual / Vacation Leave</option>
              <option value="CME / Medical Conference">CME / Medical Conference</option>
              <option value="Medical / Sick Leave">Medical / Sick Leave</option>
              <option value="Personal / Administrative Leave">Personal / Administrative Leave</option>
              <option value="Bereavement / Compassionate">Bereavement / Compassionate</option>
            </select>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Start Date <span class="required" style="color:var(--critical);">*</span></label>
              <input type="date" class="form-control" id="lev-start" value="2026-12-15" onchange="SettingsPage.calcLeaveDays()" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">End Date <span class="required" style="color:var(--critical);">*</span></label>
              <input type="date" class="form-control" id="lev-end" value="2026-12-17" onchange="SettingsPage.calcLeaveDays()" required />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Total Duration (Calculated)</label>
            <input type="text" class="form-control" id="lev-days" value="3 Days" readonly style="background:#F3F4F6;" />
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Clinical / Personal Reason <span class="required" style="color:var(--critical);">*</span></label>
            <input type="text" class="form-control" id="lev-reason" placeholder="e.g. Attending AHA Scientific Sessions or Family Vacation" required />
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Coverage Arrangements & Additional Notes</label>
            <textarea class="form-control" id="lev-notes" rows="2" placeholder="Specify clinical colleague providing inpatient cross-coverage..."></textarea>
          </div>

          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:6px; padding:10px 12px; font-size:12px; color:#1E40AF;">
            ℹ️ <strong>Governance Notice:</strong> Submitted leave requests are dispatched to the Clinical Medical Director for institutional approval. The doctor cannot self-approve leave requests.
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="SettingsPage.confirmAddLeave()">Submit Leave Request</button>
      `
    });
  }

  function calcLeaveDays() {
    const s = document.getElementById('lev-start');
    const e = document.getElementById('lev-end');
    const d = document.getElementById('lev-days');
    if (s && e && d && s.value && e.value) {
      const diff = Math.round((new Date(e.value) - new Date(s.value)) / 86400000) + 1;
      d.value = diff > 0 ? `${diff} Day${diff > 1 ? 's' : ''}` : 'Invalid Range';
    }
  }

  function confirmAddLeave() {
    const type = document.getElementById('lev-type').value;
    const start = document.getElementById('lev-start').value;
    const end = document.getElementById('lev-end').value;
    const reason = document.getElementById('lev-reason').value;
    const notes = document.getElementById('lev-notes').value;

    if (!start || !end || !reason) {
      MedoraComponents.showToast('Please provide start date, end date, and reason.', 'warning');
      return;
    }
    if (start > end) {
      MedoraComponents.showToast('Start date must be before or equal to end date.', 'warning');
      return;
    }

    const diff = Math.round((new Date(end) - new Date(start)) / 86400000) + 1;

    MedoraStore.addLeaveRequest({
      leaveType: type,
      startDate: start,
      endDate: end,
      totalDays: Math.max(1, diff),
      reason: reason,
      notes: notes
    });

    MedoraComponents.closeModal();
    MedoraComponents.showToast('Leave request submitted with PENDING approval status.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openViewLeaveModal(id) {
    const allLeaves = MedoraStore.getLeaveRequests ? MedoraStore.getLeaveRequests() : [];
    const l = allLeaves.find(item => item.id === id);
    if (!l) return;

    MedoraComponents.openModal({
      title: `Leave Record — ${l.id}`,
      bodyHtml: `
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <span class="semibold" style="font-size:14px;">${l.leaveType}</span>
              <div class="text-sub" style="font-size:12px; margin-top:2px;">${l.startDate} to ${l.endDate} (${l.totalDays} Total Days)</div>
            </div>
            <span class="badge ${l.status === 'Approved' ? 'badge-mint' : (l.status === 'Pending' ? 'badge-warning' : 'badge-critical')}">
              <span class="badge-dot"></span>${l.status}
            </span>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Stated Reason for Leave</label>
          <input type="text" class="form-control" value="${l.reason}" readonly style="background:#F3F4F6;" />
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Clinical Coverage / Additional Notes</label>
          <textarea class="form-control" rows="2" readonly style="background:#F3F4F6;">${l.notes || 'Cross-coverage arranged with department on-call clinician.'}</textarea>
        </div>

        <div style="font-size:11.5px; color:var(--text-secondary); background:#FAFBFB; border:1px solid #E2E8F0; border-radius:6px; padding:8px 12px;">
          Submitted Date: <strong>${l.submittedAt || '2026-11-20'}</strong> · Institutional Approval Status: <strong>${l.status}</strong>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function confirmCancelLeave(id) {
    MedoraComponents.confirmDialog(
      'Cancel Leave Request',
      'Are you sure you want to withdraw this pending leave request?',
      'Cancel Leave',
      () => {
        MedoraStore.cancelLeaveRequest(id);
        MedoraComponents.showToast('Leave request withdrawn successfully.', 'success');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      }
    );
  }

  function toggleDayEnabled(idx) {
    const workingHours = MedoraStore.getWorkingHours ? MedoraStore.getWorkingHours() : [];
    if (workingHours[idx]) {
      const toggle = document.getElementById(`wh-toggle-${idx}`);
      workingHours[idx].enabled = toggle ? toggle.checked : !workingHours[idx].enabled;
      MedoraStore.saveWorkingHours(workingHours);
      const currentContainer = document.getElementById('page-content');
      if (currentContainer) render(currentContainer);
    }
  }

  function saveWorkingHoursHandler() {
    const workingHours = MedoraStore.getWorkingHours ? MedoraStore.getWorkingHours() : [];
    const updated = JSON.parse(JSON.stringify(workingHours));

    for (let idx = 0; idx < updated.length; idx++) {
      const toggle = document.getElementById(`wh-toggle-${idx}`);
      const start = document.getElementById(`wh-start-${idx}`);
      const end = document.getElementById(`wh-end-${idx}`);
      const bstart = document.getElementById(`wh-bstart-${idx}`);
      const bend = document.getElementById(`wh-bend-${idx}`);

      if (toggle) updated[idx].enabled = toggle.checked;
      if (start) updated[idx].start = start.value;
      if (end) updated[idx].end = end.value;
      if (bstart) updated[idx].breakStart = bstart.value;
      if (bend) updated[idx].breakEnd = bend.value;

      // Validation
      if (updated[idx].enabled) {
        if (!updated[idx].start || !updated[idx].end) {
          MedoraComponents.showToast(`Please specify start and end hours for ${updated[idx].day}.`, 'warning');
          return;
        }
        if (updated[idx].start >= updated[idx].end) {
          MedoraComponents.showToast(`Invalid hours for ${updated[idx].day}: Shift end time must be after start time.`, 'warning');
          return;
        }
        if (updated[idx].breakStart && updated[idx].breakEnd) {
          if (updated[idx].breakStart >= updated[idx].breakEnd) {
            MedoraComponents.showToast(`Invalid break hours for ${updated[idx].day}: Break end must be after break start.`, 'warning');
            return;
          }
        }
      }
    }

    MedoraStore.saveWorkingHours(updated);
    MedoraComponents.showToast('Weekly working hours successfully saved and synchronized.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function toggleAvailabilityDay(dayName) {
    const availability = MedoraStore.getAvailabilitySettings ? MedoraStore.getAvailabilitySettings() : {};
    let days = availability.availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    if (days.includes(dayName)) {
      days = days.filter(d => d !== dayName);
    } else {
      days.push(dayName);
    }
    availability.availableDays = days;
    MedoraStore.saveAvailabilitySettings(availability);
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function saveAvailabilityHandler() {
    const availability = MedoraStore.getAvailabilitySettings ? MedoraStore.getAvailabilitySettings() : {};

    const inPerson = document.getElementById('avail-in-person');
    const tele = document.getElementById('avail-tele');
    const followup = document.getElementById('avail-followup');
    const slotDurationRadio = document.querySelector('input[name="avail-slot-duration"]:checked');

    if (inPerson) availability.inPerson = inPerson.checked;
    if (tele) availability.telemedicine = tele.checked;
    if (followup) availability.followUp = followup.checked;
    if (slotDurationRadio) availability.slotDuration = parseInt(slotDurationRadio.value, 10);

    MedoraStore.saveAvailabilitySettings(availability);
    MedoraComponents.showToast('Consultation availability preferences updated successfully.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  // =========================================================================
  // LISTENERS & AUDIT / LOGOUT HELPERS
  // =========================================================================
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

    const btnSavePractice = container.querySelector('#btn-save-practice-fees');
    if (btnSavePractice) {
      btnSavePractice.onclick = () => {
        const selectedMethods = Array.from(container.querySelectorAll('input[name="ip-pay-method"]:checked')).map(cb => cb.value);
        MedoraStore.saveIndependentPracticeSettings({
          practiceProfile: {
            practiceName: container.querySelector('#ip-practice-name').value.trim(),
            clinicPhone: container.querySelector('#ip-clinic-phone').value.trim(),
            clinicEmail: container.querySelector('#ip-clinic-email').value.trim(),
            clinicAddress: container.querySelector('#ip-clinic-address').value.trim()
          },
          consultationFees: {
            inPerson: parseFloat(container.querySelector('#ip-fee-inperson').value || '140'),
            teleconsultation: parseFloat(container.querySelector('#ip-fee-tele').value || '100'),
            followUp: parseFloat(container.querySelector('#ip-fee-followup').value || '70')
          },
          appointmentSettings: {
            slotDurationMinutes: parseInt(container.querySelector('#ip-slot-duration').value || '30', 10)
          },
          paymentSettings: {
            acceptedMethods: selectedMethods.length > 0 ? selectedMethods : ['Card'],
            defaultMethod: container.querySelector('#ip-default-pay-method').value
          }
        });
        MedoraComponents.showToast('Independent Practice profile, fees, and payment settings saved. Prior invoices remain unchanged.', 'success');
        render(container);
      };
    }

    const teleToggle = container.querySelector('#ip-toggle-telemedicine');
    if (teleToggle) {
      teleToggle.onchange = (e) => {
        MedoraStore.saveIndependentPracticeSettings({ services: { telemedicineEnabled: e.target.checked } });
        MedoraComponents.showToast(`Private practice Telemedicine ${e.target.checked ? 'enabled' : 'disabled'}.`, 'success');
      };
    }

    const rpmToggle = container.querySelector('#ip-toggle-rpm');
    if (rpmToggle) {
      rpmToggle.onchange = (e) => {
        const nextVal = e.target.checked;
        const hasRecords = (MedoraStore.getRemoteMonitoring && MedoraStore.getRemoteMonitoring().length > 0);
        if (!nextVal && hasRecords) {
          e.target.checked = true;
          MedoraComponents.confirmDialog(
            'Disable Remote Patient Monitoring?',
            'Active or historical RPM monitoring records exist for your Independent Practice patients. Disabling RPM removes it from navigation for care continuity protection while preserving all historical patient records. Continue?',
            'Disable RPM',
            () => {
              MedoraStore.setIndependentPracticeRpmEnabled(false);
              MedoraComponents.showToast('Optional RPM disabled; historical records remain preserved.', 'info');
              render(container);
            }
          );
          return;
        }
        MedoraStore.setIndependentPracticeRpmEnabled(nextVal);
        MedoraComponents.showToast(`Optional RPM ${nextVal ? 'enabled' : 'disabled'} in Independent Practice.`, 'success');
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
    switchScheduleTab,
    prevCalendar,
    nextCalendar,
    todayCalendar,
    setCalendarView,
    openDayView,
    openAppointmentModal,
    openAddBlockedTimeModal,
    toggleAllDayBlock,
    confirmAddBlockedTime,
    openEditBlockedTimeModal,
    confirmSaveEditedBlock,
    confirmRemoveBlockedTime,
    openViewBlockedTimeModal,
    openAddLeaveModal,
    calcLeaveDays,
    confirmAddLeave,
    openViewLeaveModal,
    confirmCancelLeave,
    toggleDayEnabled,
    saveWorkingHoursHandler,
    toggleAvailabilityDay,
    saveAvailabilityHandler,
    confirmLogout,
    exportAuditCsv
  };
})();
