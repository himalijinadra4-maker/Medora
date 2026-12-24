/**
 * MEDORA RECEPTION PORTAL — SETTINGS & PREFERENCES MODULE (REC-P1-023)
 * Lets the user manage their personal app preferences:
 * 1. Profile Settings (Receptionist administrative credentials, contact details, shift hours, role status, photo)
 * 2. Notification Preferences (Alerts routing: appointments, cancellations, walk-ins, admissions, payments, schedule changes, duplicate detection, identity, consent, referrals)
 * 3. Language (Operational language localization, healthcare standard date & time formats, financial currency)
 * 4. Change Password (Current password, new password min 8 chars, confirmation match, audit logging, 2FA status)
 * 5. Logout (Clear session, audit record, navigate to login)
 */

window.MedoraSettingsHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let activeSection = 'profile'; // 'profile', 'notifications', 'language', 'security', 'audit'
  let auditSearchTerm = '';
  let auditModuleFilter = 'all';

  function render(container, activeTab) {
    if (activeTab) {
      if (['profile', 'shifts', 'leave', 'attendance', 'payslips', 'notifications', 'language', 'preferences', 'security', 'audit'].includes(activeTab)) {
        activeSection = (activeTab === 'preferences') ? 'language' : activeTab;
      } else if (activeTab === 'my-profile') {
        activeSection = 'profile';
      } else if (activeTab === 'availability') {
        activeSection = 'leave';
      } else if (activeTab === 'auth' || activeTab === 'password') {
        activeSection = 'security';
      } else if (activeTab === 'activity') {
        activeSection = 'audit';
      }
    } else if (!activeSection) {
      activeSection = 'profile';
    }

    const store = window.MedoraStore;

    // Mount shared My Availability & Leave module when active
    if (activeSection === 'leave' && window.MedoraAvailabilityLeave) {
      const mountEl = container.querySelector('#reception-al-mount');
      if (mountEl) {
        window.MedoraAvailabilityLeave.mount(mountEl, {
          portalId: 'medora-reception-portal',
          staffId: receptionist.staffId || 'REC-2026-014',
          staffName: receptionist.name || 'Olivia Carter',
          role: receptionist.role || 'Receptionist',
          department: receptionist.department || 'Patient Reception & Admitting Desk',
          workingHours: receptionist.shift || '07:30 AM – 04:30 PM (Morning Shift)',
          getAvailability: () => (store.getState().onlineStatus || 'Online')
        });
      }
    }
    const state = store.getState();
    const receptionist = state.receptionist || {
      name: 'Olivia Carter',
      staffId: 'REC-2026-014',
      role: 'Senior Reception Specialist',
      email: 'olivia.carter@stjude.medora.health',
      phone: '+1 (312) 555-0142',
      facilityName: 'St. Jude Medical Center',
      department: 'Patient Reception & Admitting Desk',
      shift: '07:30 AM – 04:30 PM (Morning Shift)',
      affiliationStatus: 'Licensed & Active',
      roleStatus: 'Active'
    };
    const settings = state.settings || {};
    const auditLogs = store.getFacilityAuditLogs ? store.getFacilityAuditLogs() : (state.auditLogs || []);

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1 style="font-size:22px; font-weight:700; color:var(--heading-color); margin:0;">Settings & Preferences</h1>
          <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">
            Manage receptionist profile, notification preferences, regional language, security credentials and workstation logout.
          </div>
        </div>
      </div>

      <!-- Top Profile Summary Card (Matching Doctor Portal) -->
      <div class="card" style="margin-bottom: 24px; padding: 20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap: 18px;">
            <div class="avatar-circle" id="settings-avatar-container" style="width:64px; height:64px; font-size:20px; flex-shrink:0; border-radius:50%; background:var(--sidebar-bg); color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; border:2px solid var(--kpi-blue-border); overflow:hidden;">
              ${receptionist.avatar ? `<img src="${receptionist.avatar}" style="width:100%; height:100%; object-fit:cover;" />` : 'OC'}
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:10px;">
                <h2 style="font-size:18px; margin:0; font-weight:700; color:var(--heading-color);">${receptionist.name}</h2>
                <span class="badge badge-mint"><span class="badge-dot"></span>Licensed & Active</span>
                <span class="badge ${receptionist.roleStatus === 'Inactive' ? 'badge-warning' : 'badge-mint'}">${receptionist.roleStatus === 'Inactive' ? 'Role: Inactive' : 'Role: Active'}</span>
              </div>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px;">
                Receptionist · Staff ID: <span style="font-family:monospace; font-weight:600; color:var(--text-primary);">${receptionist.staffId || 'REC-2026-014'}</span> · Shift: <span>${receptionist.shift || '07:30 AM – 04:30 PM (Morning Shift)'}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Assigned Hospital / Facility: <strong>${receptionist.facilityName || 'St. Jude Medical Center'}</strong> · Department of <strong>${receptionist.department || 'Patient Reception & Admitting Desk'}</strong>
              </div>
            </div>
          </div>
          <div>
            <button class="btn btn-secondary btn-sm" id="btn-update-photo">
              Upload Profile Picture
            </button>
            <input type="file" id="input-upload-avatar" accept="image/*" style="display:none;" />
          </div>
        </div>
      </div>

      <!-- Two-Column Settings Layout (Matching Doctor Portal) -->
      <div style="display:grid; grid-template-columns: 280px 1fr; gap: 24px; align-items: start;">
        <!-- Left: Compact Settings Navigation Card -->
        <div class="card" style="padding: 8px 0; overflow:hidden;">
          <div style="padding: 8px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
            Personal & Station Preferences
          </div>

          <div class="settings-nav-item ${activeSection === 'profile' ? 'active' : ''}" data-section="profile">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('user')} <span>Profile Settings</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'shifts' ? 'active' : ''}" data-section="shifts">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('clock')} <span>Shift Details</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'leave' ? 'active' : ''}" data-section="leave">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('clock')} <span>Leave &amp; Holidays</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'attendance' ? 'active' : ''}" data-section="attendance">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('clock')} <span>My Attendance</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'payslips' ? 'active' : ''}" data-section="payslips">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('billing') || icons.get('fileText') || icons.get('clock')} <span>My Payslips</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'notifications' ? 'active' : ''}" data-section="notifications">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('bell')} <span>Notification Preferences</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'language' ? 'active' : ''}" data-section="language">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('globe')} <span>Language</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'security' ? 'active' : ''}" data-section="security">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('lock')} <span>Change Password</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'audit' ? 'active' : ''}" data-section="audit">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('audit')} <span>Audit Log</span>
            </span>
            <span style="color:var(--text-muted);">${icons.get('chevronRight')}</span>
          </div>

          <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>

          <div class="settings-nav-item" id="btn-settings-signout" style="color:var(--critical); cursor:pointer;">
            <span style="display:flex; align-items:center; gap:10px;">
              ${icons.get('logOut')} <strong>Logout</strong>
            </span>
          </div>
        </div>

        <!-- Right: Selected Settings Content Card -->
        <div class="card" id="settings-content-card" style="padding: 24px;">
          ${renderSectionContent(receptionist, settings, auditLogs)}
        </div>
      </div>
    `;

    attachListeners(container, receptionist, settings, auditLogs);
  }

  function renderSectionContent(receptionist, settings, auditLogs) {
    // 1B. HR SELF-SERVICE TABS (Shift Details, Leave & Holidays, My Attendance, My Payslips)
    if (['shifts', 'leave', 'attendance', 'payslips'].includes(activeSection) && window.MedoraSettingsV2 && typeof window.MedoraSettingsV2.renderPanel === 'function') {
      return window.MedoraSettingsV2.renderPanel(activeSection, {
        name: receptionist.name || 'Olivia Carter',
        accountId: receptionist.staffId || 'REC-2026-014',
        staffId: receptionist.staffId || 'REC-2026-014',
        employeeId: receptionist.staffId || 'REC-2026-014',
        role: receptionist.role || 'Senior Reception Specialist',
        department: receptionist.department || 'Patient Reception & Admitting Desk',
        email: receptionist.email || 'olivia.carter@stjude.medora.health',
        phone: receptionist.phone || '',
        shift: receptionist.shift || '07:30 AM – 04:30 PM',
        hospital: receptionist.facilityName || 'St. Jude Medical Center',
        currency: 'GHS'
      }, {
        portal: 'medora-reception-portal',
        onRefresh: () => { if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh(); }
      });
    }
    if (activeSection === 'leave') {
      return '<div id="reception-al-mount"></div>';
    }

    // 1. PROFILE SETTINGS
    if (activeSection === 'profile') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0; font-weight:600;">Profile Settings</h3>
              <div style="font-size:12px; color:var(--text-secondary);">Administrative staff credentials, institutional contact details, operational shift hours and role status</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-profile">Save Profile Settings</button>
          </div>

          <form id="profile-form">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Full Legal Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="rec-name" value="${receptionist.name || 'Olivia Carter'}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Medora Staff ID (Read-only)</label>
                <input type="text" class="form-control" id="rec-staff-id" value="${receptionist.staffId || 'REC-2026-014'}" readonly style="background:var(--app-bg); color:var(--text-secondary);" />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Institutional Email <span class="required">*</span></label>
                <input type="email" class="form-control" id="rec-email" value="${receptionist.email || 'olivia.carter@stjude.medora.health'}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Number <span class="required">*</span></label>
                <input type="text" class="form-control" id="rec-phone" value="${receptionist.phone || '+1 (312) 555-0142'}" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Assigned Hospital / Facility (Read-only)</label>
                <input type="text" class="form-control" id="rec-facility" value="${receptionist.facilityName || 'St. Jude Medical Center'}" readonly style="background:var(--app-bg); color:var(--heading-color); font-weight:600;" />
              </div>
              <div class="form-group">
                <label class="form-label">Department <span class="required">*</span></label>
                <input type="text" class="form-control" id="rec-dept" value="${receptionist.department || 'Patient Reception & Admitting Desk'}" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Working Hours / Shift <span class="required">*</span></label>
                <input type="text" class="form-control" id="rec-hours" value="${receptionist.shift || '07:30 AM – 04:30 PM (Morning Shift)'}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Affiliation Status (Read-only)</label>
                <input type="text" class="form-control" id="rec-affiliation" value="${receptionist.affiliationStatus || 'Licensed & Active'}" readonly style="background:var(--app-bg); color:var(--text-secondary);" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Role Status (Active / Inactive)</label>
              <select class="form-control" id="rec-role-status">
                <option value="Active" ${receptionist.roleStatus !== 'Inactive' ? 'selected' : ''}>Active (Front Desk Operations Authorized)</option>
                <option value="Inactive" ${receptionist.roleStatus === 'Inactive' ? 'selected' : ''}>Inactive (On Leave / Suspended)</option>
              </select>
            </div>
          </form>
        </div>
      `;
    }

    // 2. NOTIFICATION PREFERENCES
    if (activeSection === 'notifications') {
      const notifState = settings.notifications || {};
      const prefs = [
        { id: 'notif-appts', key: 'newAppointment', label: 'New Appointment Bookings', desc: 'Alert when a patient books a new consultation slot', checked: notifState.newAppointment !== false },
        { id: 'notif-cancel', key: 'appointmentCancellation', label: 'Appointment Cancellations', desc: 'Instant notice when appointments are cancelled or rescheduled', checked: notifState.appointmentCancellation !== false },
        { id: 'notif-walkin', key: 'walkinRegistration', label: 'Walk-in Registrations & Emergency Arrivals', desc: 'Notify desk when urgent triage or walk-in queue tokens are issued', checked: notifState.walkinRegistration !== false },
        { id: 'notif-adm', key: 'admissionRequest', label: 'Admission Requests', desc: 'Urgent notices for emergency or elective bed placement requests', checked: notifState.admissionRequest !== false },
        { id: 'notif-payments', key: 'paymentPending', label: 'Pending Payments & Billing', desc: 'Reminders for outstanding consultation, package and registration invoices', checked: notifState.paymentPending !== false },
        { id: 'notif-schedules', key: 'doctorScheduleChanges', label: 'Doctor Schedule Changes', desc: 'Alerts when physician clinic hours, leave or delay notices occur', checked: notifState.doctorScheduleChanges !== false },
        { id: 'notif-dups', key: 'duplicateAlert', label: 'Duplicate Patient Alerts', desc: 'Mandatory safety alert when matching National ID, phone or biometric records exist', checked: true, mandatory: true },
        { id: 'notif-identity', key: 'identityAlert', label: 'Identity Verification Alerts', desc: 'Mandatory NIR biometric handshake anomaly notices and flag checks', checked: true, mandatory: true },
        { id: 'notif-consent', key: 'consentPending', label: 'Pending Consent & Document Warnings', desc: 'Alert when scheduled procedure or treatment consent remains missing', checked: notifState.consentPending !== false },
        { id: 'notif-referrals', key: 'referralAlert', label: 'Referral Alerts', desc: 'Incoming specialist referral requests requiring intake scheduling', checked: notifState.referralAlert !== false }
      ];

      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0; font-weight:600;">Notification Preferences</h3>
              <div style="font-size:12px; color:var(--text-secondary);">Manage operational alerts, reception chimes and clinical safety push notifications for your front-desk role</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-notifications">Save Notification Preferences</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:12px;">
            ${prefs.map(p => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:var(--app-bg); border:1px solid var(--border-light); border-radius:8px;">
                <div>
                  <div style="font-weight:600; font-size:13px; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
                    ${p.label}
                    ${p.mandatory ? `<span class="badge badge-critical" style="font-size:10px;">Mandatory Safety Alert</span>` : ''}
                  </div>
                  <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">${p.desc}</div>
                </div>
                <input type="checkbox" id="${p.id}" data-key="${p.key}" ${p.checked ? 'checked' : ''} ${p.mandatory ? 'disabled title="Mandatory safety alerts cannot be disabled"' : ''} style="width:18px; height:18px; cursor:${p.mandatory ? 'not-allowed' : 'pointer'};" />
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // 3. LANGUAGE
    if (activeSection === 'language' || activeSection === 'preferences') {
      const currentLang = settings.language || 'English (US & Ghana Healthcare Standard)';
      const currentDateFormat = settings.dateFormat || 'DD/MM/YYYY (Ghana Standard: 30/11/2026)';
      const currentTimeFormat = settings.timeFormat || '12-Hour AM/PM (e.g. 09:30 AM)';
      const currentApptView = settings.appointmentView || "Today's Schedule Table";

      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0; font-weight:600;">Language & Regional Preferences</h3>
              <div style="font-size:12px; color:var(--text-secondary);">Regional localization, healthcare standard date & time formatting, and default display preferences</div>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-save-preferences">Save Language Preferences</button>
          </div>

          <form id="preferences-form">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Operational Language</label>
                <select class="form-control" id="pref-lang">
                  <option value="English (US & Ghana Healthcare Standard)" ${currentLang.includes('Ghana Healthcare') ? 'selected' : ''}>English (US & Ghana Healthcare Standard)</option>
                  <option value="English (UK Healthcare Standard)" ${currentLang.includes('UK') ? 'selected' : ''}>English (UK Healthcare Standard)</option>
                  <option value="French (West Africa Regional)" ${currentLang.includes('French') ? 'selected' : ''}>French (West Africa Regional)</option>
                  <option value="Twi (Akan Dialect Prototype)" ${currentLang.includes('Twi') ? 'selected' : ''}>Twi (Akan Dialect Prototype)</option>
                  <option value="Ga (Regional Prototype)" ${currentLang.includes('Ga') ? 'selected' : ''}>Ga (Regional Prototype)</option>
                  <option value="Ewe (Regional Prototype)" ${currentLang.includes('Ewe') ? 'selected' : ''}>Ewe (Regional Prototype)</option>
                </select>
                <div style="font-size:11px; color:var(--text-muted); margin-top:3px;">Select your preferred UI display language for front-desk terminology.</div>
              </div>
              <div class="form-group">
                <label class="form-label">Date Format</label>
                <select class="form-control" id="pref-date-fmt">
                  <option value="DD/MM/YYYY (Ghana Standard: 30/11/2026)" ${currentDateFormat.includes('DD/MM/YYYY') ? 'selected' : ''}>DD/MM/YYYY (Ghana Standard: 30/11/2026)</option>
                  <option value="YYYY-MM-DD (ISO Standard: 2026-11-30)" ${currentDateFormat.includes('YYYY-MM-DD') ? 'selected' : ''}>YYYY-MM-DD (ISO Standard: 2026-11-30)</option>
                  <option value="MM/DD/YYYY (US Standard: 11/30/2026)" ${currentDateFormat.includes('MM/DD/YYYY') ? 'selected' : ''}>MM/DD/YYYY (US Standard: 11/30/2026)</option>
                </select>
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Time Format</label>
                <select class="form-control" id="pref-time-fmt">
                  <option value="12-Hour AM/PM (e.g. 09:30 AM)" ${currentTimeFormat.includes('12-Hour') ? 'selected' : ''}>12-Hour AM/PM (e.g. 09:30 AM)</option>
                  <option value="24-Hour Military (e.g. 09:30, 14:15)" ${currentTimeFormat.includes('24-Hour') ? 'selected' : ''}>24-Hour Military (e.g. 09:30, 14:15)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Default Financial Currency (Standardized)</label>
                <input type="text" class="form-control" id="pref-currency" value="GHS — Ghana Cedi (Demonstration Standard)" disabled style="background:var(--app-bg); color:var(--text-secondary);" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Default Appointment Schedule View</label>
              <select class="form-control" id="pref-appt-view">
                <option value="Today's Schedule Table" ${currentApptView === "Today's Schedule Table" ? 'selected' : ''}>Today's Schedule Table</option>
                <option value="Calendar Grid View" ${currentApptView === "Calendar Grid View" ? 'selected' : ''}>Calendar Grid View</option>
                <option value="Doctor Availability Matrix" ${currentApptView === "Doctor Availability Matrix" ? 'selected' : ''}>Doctor Availability Matrix</option>
              </select>
            </div>
          </form>
        </div>
      `;
    }

    // 4. CHANGE PASSWORD & SECURITY
    if (activeSection === 'security') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0; font-weight:600;">Change Password & Station Security</h3>
              <div style="font-size:12px; color:var(--text-secondary);">Front-desk workstation credentials, password rotation and two-factor authentication</div>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:18px;">
            <div class="card" style="padding:16px; background:var(--app-bg); border:1px solid var(--border-light);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <div>
                  <strong style="font-size:13.5px;">Institutional Two-Factor Authentication (2FA / OTP)</strong>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Mandatory SMS OTP verification active for front-desk workstation logins.</div>
                </div>
                <span class="badge badge-mint"><span class="badge-dot"></span>2FA Active</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-muted);">
                Managed under St. Jude Hospital HIPAA & Ghana Data Protection Security Policy.
              </div>
            </div>

            <div class="card" style="padding:16px;">
              <h4 style="font-size:14px; margin:0 0 12px 0; font-weight:600;">Change Station Password</h4>
              <form id="change-password-form">
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label">Current Password <span class="required">*</span></label>
                  <input type="password" class="form-control" id="change-pwd-current" required placeholder="Enter current station password..." />
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
                  <div class="form-group">
                    <label class="form-label">New Password <span class="required">*</span></label>
                    <input type="password" class="form-control" id="change-pwd-new" minlength="8" required placeholder="At least 8 characters..." />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Confirm New Password <span class="required">*</span></label>
                    <input type="password" class="form-control" id="change-pwd-confirm" minlength="8" required placeholder="Confirm new password..." />
                  </div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px;">
                  <span style="font-size:11.5px; color:var(--text-muted);">Minimum 8 characters with letters and numbers</span>
                  <button type="submit" class="btn btn-primary btn-sm">Update Password</button>
                </div>
              </form>
            </div>

            <!-- Workstation Session & Logout Card -->
            <div class="card" style="padding:16px; background:var(--app-bg); border:1px solid var(--border-light);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                <div>
                  <h4 style="font-size:13.5px; margin:0 0 6px 0; font-weight:600;">Workstation Session & Clearance</h4>
                  <div style="font-size:12px; color:var(--text-secondary); line-height:1.5;">
                    Station IP: <strong>192.168.1.14 (Front Desk Terminal 1)</strong><br />
                    Security Clearance: <strong>Tier 2 (Reception Administration & Patient Records Intake)</strong><br />
                    Session Status: <strong style="color:var(--success);">Active & Synchronized</strong>
                  </div>
                </div>
                <div>
                  <button type="button" class="btn btn-outline-danger btn-sm" id="btn-security-logout" style="display:flex; align-items:center; gap:6px;">
                    ${icons.get('logOut')} Logout of Station
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 5. AUDIT LOG
    if (activeSection === 'audit') {
      let filteredAudit = auditLogs;
      if (auditModuleFilter !== 'all') {
        filteredAudit = filteredAudit.filter(a => (a.module || '').toLowerCase().includes(auditModuleFilter.toLowerCase()));
      }
      if (auditSearchTerm) {
        const q = auditSearchTerm.toLowerCase();
        filteredAudit = filteredAudit.filter(a => 
          (a.action || '').toLowerCase().includes(q) ||
          (a.recordRef || '').toLowerCase().includes(q) ||
          (a.staffName || '').toLowerCase().includes(q) ||
          (a.module || '').toLowerCase().includes(q)
        );
      }

      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0; font-weight:600;">Audit & Activity Trail</h3>
              <div style="font-size:12px; color:var(--text-secondary);">Immutable institutional record of receptionist logins, registrations, appointments and payment activities (Read-only)</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="btn-export-audit">
              ${icons.get('download')} Export Audit Log
            </button>
          </div>

          <!-- Audit Filters -->
          <div style="display:flex; gap:12px; margin-bottom:16px; flex-wrap:wrap;">
            <div style="position:relative; flex:1; min-width:240px;">
              <span style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
                ${icons.get('search')}
              </span>
              <input type="text" class="form-control" id="audit-search-input" 
                     placeholder="Search action, record reference, staff..." 
                     value="${auditSearchTerm}" style="padding-left:32px; height:34px;" />
            </div>

            <select class="form-control" id="audit-module-filter" style="width:190px; height:34px;">
              <option value="all" ${auditModuleFilter === 'all' ? 'selected' : ''}>All Modules</option>
              <option value="Registration" ${auditModuleFilter === 'Registration' ? 'selected' : ''}>Patient Registration</option>
              <option value="Appointment" ${auditModuleFilter === 'Appointment' ? 'selected' : ''}>Appointments</option>
              <option value="Billing" ${auditModuleFilter === 'Billing' ? 'selected' : ''}>Billing & Payments</option>
              <option value="Queue" ${auditModuleFilter === 'Queue' ? 'selected' : ''}>Queue Management</option>
              <option value="Admission" ${auditModuleFilter === 'Admission' ? 'selected' : ''}>Admissions</option>
              <option value="Authentication" ${auditModuleFilter === 'Authentication' ? 'selected' : ''}>Authentication & Logins</option>
              <option value="Settings" ${auditModuleFilter === 'Settings' ? 'selected' : ''}>Settings & Preferences</option>
            </select>
          </div>

          <!-- Audit Table -->
          <div style="border:1px solid var(--border-color); border-radius:6px; overflow:hidden;">
            <div class="table-responsive">
              <table class="table" style="font-size:12px;">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Staff Name</th>
                    <th>Module</th>
                    <th>Action</th>
                    <th>Record Reference</th>
                    <th>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredAudit.length === 0 ? `
                    <tr>
                      <td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">
                        No audit records match the selected filter.
                      </td>
                    </tr>
                  ` : filteredAudit.map(a => `
                    <tr>
                      <td style="white-space:nowrap; font-family:monospace;">${a.timestamp || a.time}</td>
                      <td><strong>${a.staffName || a.user}</strong></td>
                      <td><span class="badge badge-neutral">${a.module || 'System'}</span></td>
                      <td>${a.action}</td>
                      <td style="font-family:monospace; max-width:200px;">${a.recordRef || a.details || '—'}</td>
                      <td>
                        <span class="badge badge-mint"><span class="badge-dot"></span>${a.outcome || 'Success'}</span>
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

    return '';
  }

  function attachListeners(container, receptionist, settings, auditLogs) {
    const store = window.MedoraStore;

    // Mount shared My Availability & Leave module when active
    if (activeSection === 'leave' && window.MedoraAvailabilityLeave) {
      const mountEl = container.querySelector('#reception-al-mount');
      if (mountEl) {
        window.MedoraAvailabilityLeave.mount(mountEl, {
          portalId: 'medora-reception-portal',
          staffId: receptionist.staffId || 'REC-2026-014',
          staffName: receptionist.name || 'Olivia Carter',
          role: receptionist.role || 'Receptionist',
          department: receptionist.department || 'Patient Reception & Admitting Desk',
          workingHours: receptionist.shift || '07:30 AM – 04:30 PM (Morning Shift)',
          getAvailability: () => (store.getState().onlineStatus || 'Online')
        });
      }
    }

    // Navigation items
    container.querySelectorAll('.settings-nav-item[data-section]').forEach(item => {
      item.onclick = (e) => {
        activeSection = e.currentTarget.getAttribute('data-section');
        render(container, activeSection);
      };
    });

    // 5. Logout Buttons (left navigation + security card)
    const signoutBtn = container.querySelector('#btn-settings-signout');
    if (signoutBtn) {
      signoutBtn.onclick = () => {
        window.MedoraActions.logoutAction();
      };
    }
    const secLogoutBtn = container.querySelector('#btn-security-logout');
    if (secLogoutBtn) {
      secLogoutBtn.onclick = () => {
        window.MedoraActions.logoutAction();
      };
    }

    // Upload / Update Profile Photo
    const photoBtn = container.querySelector('#btn-update-photo');
    const avatarInput = container.querySelector('#input-upload-avatar');
    if (photoBtn && avatarInput) {
      photoBtn.onclick = () => {
        avatarInput.click();
      };
      avatarInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (loadEvent) => {
            const dataUrl = loadEvent.target.result;
            const state = store.getState();
            state.receptionist.avatar = dataUrl;
            store.save();
            store.addAuditLog('Staff Profile', 'Upload Profile Picture', `${state.receptionist.name} (${state.receptionist.staffId})`, 'Avatar photo successfully updated');
            components.showToast('Profile photo updated successfully.', 'success');
            render(container, activeSection);
          };
          reader.readAsDataURL(file);
        }
      };
    }

    // 1. Save Profile Settings
    const saveProfileBtn = container.querySelector('#btn-save-profile');
    if (saveProfileBtn) {
      saveProfileBtn.onclick = (e) => {
        e.preventDefault();
        const nameEl = container.querySelector('#rec-name');
        const emailEl = container.querySelector('#rec-email');
        const phoneEl = container.querySelector('#rec-phone');
        const deptEl = container.querySelector('#rec-dept');
        const hoursEl = container.querySelector('#rec-hours');
        const roleStatusEl = container.querySelector('#rec-role-status');

        if (!nameEl.value.trim() || !emailEl.value.trim() || !phoneEl.value.trim()) {
          components.showToast('Please fill out all required profile fields.', 'warning');
          return;
        }

        const name = nameEl.value.trim();
        const email = emailEl.value.trim();
        const phone = phoneEl.value.trim();
        const dept = deptEl ? deptEl.value.trim() : 'Patient Reception & Admitting Desk';
        const hours = hoursEl ? hoursEl.value.trim() : '07:30 AM – 04:30 PM (Morning Shift)';
        const roleStatus = roleStatusEl ? roleStatusEl.value : 'Active';

        const state = store.getState();
        state.receptionist.name = name;
        state.receptionist.email = email;
        state.receptionist.phone = phone;
        state.receptionist.department = dept;
        state.receptionist.shift = hours;
        state.receptionist.roleStatus = roleStatus;
        store.save();
        store.addAuditLog('Staff Profile', 'Save Profile Settings', `${state.receptionist.staffId} (${name})`, `Updated profile: Role ${roleStatus}, Dept: ${dept}`);
        components.showToast('Receptionist profile settings updated successfully.', 'success');
        render(container, activeSection);
      };
    }

    // 2. Save Notification Preferences
    const saveNotifBtn = container.querySelector('#btn-save-notifications');
    if (saveNotifBtn) {
      saveNotifBtn.onclick = () => {
        const state = store.getState();
        if (!state.settings) state.settings = {};
        if (!state.settings.notifications) state.settings.notifications = {};

        const checkboxes = container.querySelectorAll('#settings-content-card input[type="checkbox"][data-key]');
        checkboxes.forEach(cb => {
          const key = cb.getAttribute('data-key');
          state.settings.notifications[key] = cb.checked;
        });

        // Also sync root flags for backwards-compatibility
        const notifAppt = container.querySelector('#notif-appts');
        if (notifAppt) state.settings.notifyNewAppointment = notifAppt.checked;
        const notifWalkin = container.querySelector('#notif-walkin');
        if (notifWalkin) state.settings.notifyEmergencyWalkin = notifWalkin.checked;
        const notifConsent = container.querySelector('#notif-consent');
        if (notifConsent) state.settings.notifyMissingConsent = notifConsent.checked;
        const notifSchedules = container.querySelector('#notif-schedules');
        if (notifSchedules) state.settings.notifyDoctorDelay = notifSchedules.checked;

        store.save();
        store.addAuditLog('Settings', 'Update Notification Preferences', `${receptionist.name} (${receptionist.staffId})`, 'Front-desk notification preferences updated');
        components.showToast('Notification preferences successfully saved.', 'success');
      };
    }

    // 3. Save Language Preferences
    const savePrefBtn = container.querySelector('#btn-save-preferences');
    if (savePrefBtn) {
      savePrefBtn.onclick = (e) => {
        e.preventDefault();
        const langEl = container.querySelector('#pref-lang');
        const dateFmtEl = container.querySelector('#pref-date-fmt');
        const timeFmtEl = container.querySelector('#pref-time-fmt');
        const apptViewEl = container.querySelector('#pref-appt-view');

        const state = store.getState();
        if (!state.settings) state.settings = {};

        const chosenLang = langEl ? langEl.value : 'English (US & Ghana Healthcare Standard)';
        state.settings.language = chosenLang;
        if (dateFmtEl) state.settings.dateFormat = dateFmtEl.value;
        if (timeFmtEl) state.settings.timeFormat = timeFmtEl.value;
        if (apptViewEl) state.settings.appointmentView = apptViewEl.value;

        store.save();
        store.addAuditLog('Settings', 'Update Language Preferences', `${receptionist.name} (${receptionist.staffId})`, `Language set to: ${chosenLang}`);
        components.showToast('Language and regional preferences successfully saved.', 'success');
      };
    }

    // 4. Change Password
    const changePwdForm = container.querySelector('#change-password-form');
    if (changePwdForm) {
      changePwdForm.onsubmit = (e) => {
        e.preventDefault();
        const curr = container.querySelector('#change-pwd-current').value;
        const newPwd = container.querySelector('#change-pwd-new').value;
        const confPwd = container.querySelector('#change-pwd-confirm').value;

        if (!curr) {
          components.showToast('Please enter your current password.', 'warning');
          return;
        }
        if (newPwd.length < 8) {
          components.showToast('New password must be at least 8 characters long.', 'warning');
          return;
        }
        if (newPwd !== confPwd) {
          components.showToast('New passwords do not match. Please verify.', 'critical');
          return;
        }

        const state = store.getState();
        if (!state.receptionist) state.receptionist = {};
        state.receptionist.password = newPwd;
        store.save();
        store.addAuditLog('Authentication', 'Change Password', `${receptionist.name} (${receptionist.staffId})`, 'Workstation credentials updated');
        components.showToast('Workstation password successfully updated.', 'success');
        changePwdForm.reset();
      };
    }

    // Audit Search & Filter
    const auditSearchInput = container.querySelector('#audit-search-input');
    if (auditSearchInput) {
      auditSearchInput.oninput = (e) => {
        auditSearchTerm = e.target.value;
        const contentCard = container.querySelector('#settings-content-card');
        if (contentCard) contentCard.innerHTML = renderSectionContent(receptionist, settings, auditLogs);
        attachAuditListeners(container, receptionist, settings, auditLogs);
      };
    }

    const auditModFilter = container.querySelector('#audit-module-filter');
    if (auditModFilter) {
      auditModFilter.onchange = (e) => {
        auditModuleFilter = e.target.value;
        const contentCard = container.querySelector('#settings-content-card');
        if (contentCard) contentCard.innerHTML = renderSectionContent(receptionist, settings, auditLogs);
        attachAuditListeners(container, receptionist, settings, auditLogs);
      };
    }

    // Export Audit Log
    const exportAuditBtn = container.querySelector('#btn-export-audit');
    if (exportAuditBtn) {
      exportAuditBtn.onclick = () => {
        components.exportCSV(auditLogs, 'Medora_Reception_Audit_Trail.csv');
      };
    }
  }

  function attachAuditListeners(container, receptionist, settings, auditLogs) {
    const auditSearchInput = container.querySelector('#audit-search-input');
    if (auditSearchInput) {
      auditSearchInput.oninput = (e) => {
        auditSearchTerm = e.target.value;
        const contentCard = container.querySelector('#settings-content-card');
        if (contentCard) contentCard.innerHTML = renderSectionContent(receptionist, settings, auditLogs);
        attachAuditListeners(container, receptionist, settings, auditLogs);
      };
    }

    const auditModFilter = container.querySelector('#audit-module-filter');
    if (auditModFilter) {
      auditModFilter.onchange = (e) => {
        auditModuleFilter = e.target.value;
        const contentCard = container.querySelector('#settings-content-card');
        if (contentCard) contentCard.innerHTML = renderSectionContent(receptionist, settings, auditLogs);
        attachAuditListeners(container, receptionist, settings, auditLogs);
      };
    }

    const exportAuditBtn = container.querySelector('#btn-export-audit');
    if (exportAuditBtn) {
      exportAuditBtn.onclick = () => {
        window.MedoraComponents.exportCSV(auditLogs, 'Medora_Reception_Audit_Trail.csv');
      };
    }
  }

  return { render };
})();
