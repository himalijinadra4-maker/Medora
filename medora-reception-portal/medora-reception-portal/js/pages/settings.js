/**
 * MEDORA RECEPTION PORTAL — SETTINGS WORKSPACE (REC-P1-023)
 * Provides tabs for:
 * 1. Profile Settings
 * 2. Notification Preferences
 * 3. Language & Regional Preferences
 * 4. Change Password
 * 5. Logout
 */

window.MedoraSettingsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let activeTab = 'profile'; // 'profile' | 'notifications' | 'language' | 'security'

  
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
        const recProf = (window.MedoraStore && window.MedoraStore.getState) ? (window.MedoraStore.getState().receptionist || {}) : {};
        window.MedoraSettingsV2.render(inner, {
          name: recProf.name || 'Reception Officer',
          accountId: recProf.staffId || recProf.id || '',
          employeeId: recProf.staffId || recProf.id || '',
          role: recProf.role || 'Receptionist',
          department: recProf.department || 'Front Desk & Reception',
          email: recProf.email || ''
        }, { portal: 'medora-reception-portal' });
      }
    } catch (_e) {}
  }

  function render(container, initialTab) {
    setTimeout(() => _mountMedoraHrSettingsV2(container), 0);
    const store = window.MedoraStore;
    const state = store.getState();
    const receptionist = state.receptionist || {};
    const settings = state.settings || {};

    if (initialTab && ['profile', 'notifications', 'language', 'security'].includes(initialTab)) {
      activeTab = initialTab;
    }

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Settings & Preferences</h1>
            <p class="page-subtitle">Configure front-desk receptionist profile, notification preferences, regional language, password and session logout.</p>
          </div>
        </div>

        <!-- 5 Tabs Header -->
        <div class="tabs-header">
          <button class="tab-btn ${activeTab === 'profile' ? 'active' : ''}" data-tab="profile">
            Profile Settings
          </button>
          <button class="tab-btn ${activeTab === 'notifications' ? 'active' : ''}" data-tab="notifications">
            Notification Preferences
          </button>
          <button class="tab-btn ${activeTab === 'language' ? 'active' : ''}" data-tab="language">
            Language
          </button>
          <button class="tab-btn ${activeTab === 'security' ? 'active' : ''}" data-tab="security">
            Change Password
          </button>
        </div>

        <div class="card" style="max-width:840px;">
          ${renderTabContent()}
        </div>
      `;

      attachEvents();
    }

    function renderTabContent() {
      // 1. Profile Settings
      if (activeTab === 'profile') {
        return `
          <form id="settings-profile-form">
            <div style="font-weight:600; font-size:14px; margin-bottom:14px;">Receptionist Profile Settings</div>
            
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">Full Legal Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="set-rec-name" value="${receptionist.name || 'Olivia Carter'}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Staff ID (Read-only)</label>
                <input type="text" class="form-control" value="${receptionist.staffId || 'REC-2026-014'}" readonly style="background:#F5F5F5;" />
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">Institutional Email <span class="required">*</span></label>
                <input type="email" class="form-control" id="set-rec-email" value="${receptionist.email || 'olivia.carter@stjude.medora.health'}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Number <span class="required">*</span></label>
                <input type="text" class="form-control" id="set-rec-phone" value="${receptionist.phone || '+1 (312) 555-0142'}" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">Assigned Facility</label>
                <input type="text" class="form-control" value="${receptionist.facilityName || 'St. Jude Medical Center'}" readonly style="background:#F5F5F5;" />
              </div>
              <div class="form-group">
                <label class="form-label">Department <span class="required">*</span></label>
                <input type="text" class="form-control" id="set-rec-dept" value="${receptionist.department || 'Patient Reception & Admitting Desk'}" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">Working Hours / Shift <span class="required">*</span></label>
                <input type="text" class="form-control" id="set-rec-shift" value="${receptionist.shift || '07:30 AM – 04:30 PM (Morning Shift)'}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Role Status</label>
                <select class="form-control" id="set-rec-status">
                  <option value="Active" ${receptionist.roleStatus !== 'Inactive' ? 'selected' : ''}>Active</option>
                  <option value="Inactive" ${receptionist.roleStatus === 'Inactive' ? 'selected' : ''}>Inactive</option>
                </select>
              </div>
            </div>

            <div style="display:flex; justify-content:flex-end; margin-top:20px;">
              <button type="submit" class="btn btn-primary">
                ${icons.get('check')} Save Profile Settings
              </button>
            </div>
          </form>
        `;
      }

      // 2. Notification Preferences
      if (activeTab === 'notifications') {
        const notifState = settings.notifications || {};
        return `
          <form id="settings-notif-form">
            <div style="font-weight:600; font-size:14px; margin-bottom:14px;">Workstation Notification Preferences</div>
            
            <div style="display:flex; flex-direction:column; gap:12px;">
              <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:#FAFBFB; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
                <div>
                  <div style="font-weight:600; font-size:13px;">New Appointment Bookings</div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">Receive alert when clinic confirms consultation slots</div>
                </div>
                <input type="checkbox" id="set-notif-appt" ${notifState.newAppointment !== false ? 'checked' : ''} style="width:18px; height:18px;" />
              </label>

              <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:#FAFBFB; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
                <div>
                  <div style="font-weight:600; font-size:13px;">Appointment Cancellations</div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">Alert when an appointment slot is cancelled or rescheduled</div>
                </div>
                <input type="checkbox" id="set-notif-cancel" ${notifState.appointmentCancellation !== false ? 'checked' : ''} style="width:18px; height:18px;" />
              </label>

              <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:#FAFBFB; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
                <div>
                  <div style="font-weight:600; font-size:13px;">Walk-in Registrations & Emergency Arrivals</div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">Display banner when emergency walk-ins or priority arrivals are issued</div>
                </div>
                <input type="checkbox" id="set-notif-emergency" ${notifState.walkinRegistration !== false ? 'checked' : ''} style="width:18px; height:18px;" />
              </label>

              <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:#FAFBFB; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
                <div>
                  <div style="font-weight:600; font-size:13px;">Pending Consent & Document Warnings</div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">Warn when check-in is attempted with missing consent forms</div>
                </div>
                <input type="checkbox" id="set-notif-consent" ${notifState.consentPending !== false ? 'checked' : ''} style="width:18px; height:18px;" />
              </label>

              <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:#FAFBFB; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
                <div>
                  <div style="font-weight:600; font-size:13px;">Doctor Schedule Changes & Delays</div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">Alerts when clinic hours change or delays occur</div>
                </div>
                <input type="checkbox" id="set-notif-delay" ${notifState.doctorScheduleChanges !== false ? 'checked' : ''} style="width:18px; height:18px;" />
              </label>
            </div>

            <div style="display:flex; justify-content:flex-end; margin-top:20px;">
              <button type="submit" class="btn btn-primary">
                ${icons.get('check')} Save Notification Preferences
              </button>
            </div>
          </form>
        `;
      }

      // 3. Language
      if (activeTab === 'language') {
        const currentLang = settings.language || 'English (US & Ghana Healthcare Standard)';
        const currentDateFormat = settings.dateFormat || 'DD/MM/YYYY (Ghana Standard: 30/11/2026)';
        const currentTimeFormat = settings.timeFormat || '12-Hour AM/PM (e.g. 09:30 AM)';

        return `
          <form id="settings-lang-form">
            <div style="font-weight:600; font-size:14px; margin-bottom:14px;">Regional Language & Formatting</div>

            <div class="form-group" style="margin-bottom:14px;">
              <label class="form-label">Operational Language</label>
              <select class="form-control" id="set-language-select">
                <option value="English (US & Ghana Healthcare Standard)" ${currentLang.includes('Ghana Healthcare') ? 'selected' : ''}>English (US & Ghana Healthcare Standard)</option>
                <option value="English (UK Healthcare Standard)" ${currentLang.includes('UK') ? 'selected' : ''}>English (UK Healthcare Standard)</option>
                <option value="French (West Africa Regional)" ${currentLang.includes('French') ? 'selected' : ''}>French (West Africa Regional)</option>
                <option value="Twi (Akan Dialect Prototype)" ${currentLang.includes('Twi') ? 'selected' : ''}>Twi (Akan Dialect Prototype)</option>
                <option value="Ga (Regional Prototype)" ${currentLang.includes('Ga') ? 'selected' : ''}>Ga (Regional Prototype)</option>
                <option value="Ewe (Regional Prototype)" ${currentLang.includes('Ewe') ? 'selected' : ''}>Ewe (Regional Prototype)</option>
              </select>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">Date Format</label>
                <select class="form-control" id="set-date-format">
                  <option value="DD/MM/YYYY (Ghana Standard: 30/11/2026)" ${currentDateFormat.includes('DD/MM/YYYY') ? 'selected' : ''}>DD/MM/YYYY (Ghana Standard: 30/11/2026)</option>
                  <option value="YYYY-MM-DD (ISO Standard: 2026-11-30)" ${currentDateFormat.includes('YYYY-MM-DD') ? 'selected' : ''}>YYYY-MM-DD (ISO Standard: 2026-11-30)</option>
                  <option value="MM/DD/YYYY (US Standard: 11/30/2026)" ${currentDateFormat.includes('MM/DD/YYYY') ? 'selected' : ''}>MM/DD/YYYY (US Standard: 11/30/2026)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Time Format</label>
                <select class="form-control" id="set-time-format">
                  <option value="12-Hour AM/PM (e.g. 09:30 AM)" ${currentTimeFormat.includes('12-Hour') ? 'selected' : ''}>12-Hour AM/PM (e.g. 09:30 AM)</option>
                  <option value="24-Hour Military (e.g. 09:30, 14:15)" ${currentTimeFormat.includes('24-Hour') ? 'selected' : ''}>24-Hour Military (e.g. 09:30, 14:15)</option>
                </select>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:18px;">
              <label class="form-label">Default Financial Currency</label>
              <input type="text" class="form-control" value="GHS — Ghana Cedi (Demonstration Standard)" disabled style="background:#EEEEEE;" />
            </div>

            <div style="display:flex; justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">
                ${icons.get('check')} Save Language Preferences
              </button>
            </div>
          </form>
        `;
      }

      // 4. Change Password & 5. Logout
      if (activeTab === 'security') {
        return `
          <form id="settings-pwd-form">
            <div style="font-weight:600; font-size:14px; margin-bottom:14px;">Change Password & Station Security</div>
            
            <div class="form-group" style="margin-bottom:14px;">
              <label class="form-label">Current Master Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="set-curr-pwd" placeholder="Enter current master password..." required />
            </div>

            <div class="form-group" style="margin-bottom:14px;">
              <label class="form-label">New Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="set-new-pwd" minlength="8" placeholder="Min. 8 characters with symbol & number" required />
            </div>

            <div class="form-group" style="margin-bottom:14px;">
              <label class="form-label">Confirm New Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="set-confirm-pwd" minlength="8" placeholder="Confirm new password..." required />
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:14px; border-top:1px solid var(--border-light);">
              <button type="button" class="btn btn-outline-danger" onclick="MedoraActions.logoutAction()">
                ${icons.get('logOut')} Logout of Station
              </button>
              <button type="submit" class="btn btn-primary">
                Update Password
              </button>
            </div>
          </form>
        `;
      }

      return '';
    }

    function attachEvents() {
      container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      // Profile Form
      const profileForm = document.getElementById('settings-profile-form');
      if (profileForm) {
        profileForm.onsubmit = (e) => {
          e.preventDefault();
          state.receptionist.name = document.getElementById('set-rec-name').value.trim();
          state.receptionist.email = document.getElementById('set-rec-email').value.trim();
          state.receptionist.phone = document.getElementById('set-rec-phone').value.trim();
          state.receptionist.department = document.getElementById('set-rec-dept').value.trim();
          state.receptionist.shift = document.getElementById('set-rec-shift').value.trim();
          state.receptionist.roleStatus = document.getElementById('set-rec-status').value;
          store.save();
          store.addAuditLog('Staff Profile', 'Save Profile Settings', `${state.receptionist.staffId} (${state.receptionist.name})`, 'Updated profile');
          components.showToast('Receptionist profile settings updated successfully.', 'success');
        };
      }

      // Notifications Form
      const notifForm = document.getElementById('settings-notif-form');
      if (notifForm) {
        notifForm.onsubmit = (e) => {
          e.preventDefault();
          if (!state.settings) state.settings = {};
          if (!state.settings.notifications) state.settings.notifications = {};
          state.settings.notifications.newAppointment = document.getElementById('set-notif-appt').checked;
          state.settings.notifications.appointmentCancellation = document.getElementById('set-notif-cancel').checked;
          state.settings.notifications.walkinRegistration = document.getElementById('set-notif-emergency').checked;
          state.settings.notifications.consentPending = document.getElementById('set-notif-consent').checked;
          state.settings.notifications.doctorScheduleChanges = document.getElementById('set-notif-delay').checked;
          store.save();
          store.addAuditLog('Settings', 'Update Notification Preferences', `${state.receptionist.name} (${state.receptionist.staffId})`, 'Updated');
          components.showToast('Notification preferences saved successfully.', 'success');
        };
      }

      // Language Form
      const langForm = document.getElementById('settings-lang-form');
      if (langForm) {
        langForm.onsubmit = (e) => {
          e.preventDefault();
          if (!state.settings) state.settings = {};
          state.settings.language = document.getElementById('set-language-select').value;
          state.settings.dateFormat = document.getElementById('set-date-format').value;
          state.settings.timeFormat = document.getElementById('set-time-format').value;
          store.save();
          store.addAuditLog('Settings', 'Update Language Preferences', `${state.receptionist.name} (${state.receptionist.staffId})`, `Language set to ${state.settings.language}`);
          components.showToast('Language preferences saved successfully.', 'success');
        };
      }

      // Password Form
      const pwdForm = document.getElementById('settings-pwd-form');
      if (pwdForm) {
        pwdForm.onsubmit = (e) => {
          e.preventDefault();
          const curr = document.getElementById('set-curr-pwd').value;
          const newPwd = document.getElementById('set-new-pwd').value;
          const conf = document.getElementById('set-confirm-pwd').value;
          if (newPwd.length < 8) {
            components.showToast('New password must be at least 8 characters.', 'warning');
            return;
          }
          if (newPwd !== conf) {
            components.showToast('New passwords do not match.', 'critical');
            return;
          }
          if (!state.receptionist) state.receptionist = {};
          state.receptionist.password = newPwd;
          store.save();
          store.addAuditLog('Authentication', 'Change Password', `${state.receptionist.name} (${state.receptionist.staffId})`, 'Success');
          components.showToast('Workstation password updated successfully.', 'success');
          pwdForm.reset();
        };
      }
    }

    updateView();
  }

  return { render };
})();
