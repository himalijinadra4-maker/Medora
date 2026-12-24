/**
 * MEDORA IMAGING PORTAL — AUTHENTICATION MODULE
 * Includes Login, Show/Hide Password, Remember Me, Quick Demo, MFA/OTP Verification,
 * Multi-step Forgot/Reset Password, and Staff Sign Up with Approval-Required state.
 */

window.MedoraAuthPage = (function() {
  'use strict';

  function render(container) {
    let authStep = 'login'; // 'login' | 'otp' | 'signup' | 'approval_pending' | 'forgot' | 'forgot_otp' | 'forgot_new_password'
    let pendingUser = null;
    let resetEmail = 'daniel.mensah@stjude-health.org';
    const base = MedoraData.staffProfile;
    const ACCOUNTS = [
      { ...base, name: 'Dr. Kwame Mensah', staffId: 'IMG-2026-010', email: 'kwame.mensah@stjude-health.org', designation: 'Imaging Department Head', operationalRole: 'Imaging Department Head', authorizedModalities: ['ALL'], permissions: { ...base.permissions, canViewGhanaCard: true, canManageStaff: true, canViewBilling: true, canViewConsent: true } },
      { ...base, operationalRole: 'Imaging Coordinator', authorizedModalities: ['ALL'], permissions: { ...base.permissions, canViewGhanaCard: true, canManageStaff: true, canViewBilling: true, canViewConsent: true } },
      { ...base, name: 'Kofi Asante', staffId: 'IMG-2026-021', email: 'kofi.asante@stjude-health.org', designation: 'MRI Technician', operationalRole: 'MRI Technician', authorizedModalities: ['MRI'], registrationNumber: 'RAD-MRI-2021', permissions: { ...base.permissions, canViewGhanaCard: false, canManageStaff: false, canViewBilling: false, canViewConsent: false } },
      { ...base, name: 'Abena Boateng', staffId: 'IMG-2026-022', email: 'abena.boateng@stjude-health.org', designation: 'CT Scan Technician', operationalRole: 'CT Scan Technician', authorizedModalities: ['CT Scan'], registrationNumber: 'RAD-CT-2022', permissions: { ...base.permissions, canViewGhanaCard: false, canManageStaff: false, canViewBilling: false, canViewConsent: false } },
      { ...base, name: 'Yaw Osei', staffId: 'IMG-2026-023', email: 'yaw.osei@stjude-health.org', designation: 'X-Ray Technician', operationalRole: 'X-Ray Technician', authorizedModalities: ['X-ray'], registrationNumber: 'RAD-XR-2023', permissions: { ...base.permissions, canViewGhanaCard: false, canManageStaff: false, canViewBilling: false, canViewConsent: false } },
      { ...base, name: 'Ama Darko', staffId: 'IMG-2026-024', email: 'ama.darko@stjude-health.org', designation: 'Ultrasound Technician / Sonographer', operationalRole: 'Ultrasound Technician / Sonographer', authorizedModalities: ['Ultrasound'], registrationNumber: 'RAD-US-2024', permissions: { ...base.permissions, canViewGhanaCard: false, canManageStaff: false, canViewBilling: false, canViewConsent: false } },
      { ...base, name: 'Efua Nyarko', staffId: 'IMG-2026-025', email: 'efua.nyarko@stjude-health.org', designation: 'Mammography Technician', operationalRole: 'Mammography Technician', authorizedModalities: ['Mammography'], registrationNumber: 'RAD-MG-2025', permissions: { ...base.permissions, canViewGhanaCard: false, canManageStaff: false, canViewBilling: false, canViewConsent: false } }
    ];
    const findAccount = identity => ACCOUNTS.find(account =>
      [account.staffId, account.email].some(value => value.toLowerCase() === String(identity || '').trim().toLowerCase()));
    const passwordKey = account => 'medora-demo-password-' + account.staffId;
    let selectedRole = 'Imaging Coordinator';
    const defaultAcct = ACCOUNTS.find(a => a.operationalRole === selectedRole) || ACCOUNTS[0];
    let loginIdentity = defaultAcct ? defaultAcct.email : '';

    const ic = MedoraComponents.getIcon;

    function updateView() {
      container.innerHTML = `
        <div id="auth-root">
          <div class="auth-wrapper" style="max-width: ${authStep === 'signup' ? '540px' : '450px'};">
            <div class="auth-header">
              <div class="auth-logo-badge">${ic('brand')}</div>
              <h1 class="auth-title">MEDORA — Imaging Portal</h1>
              <div class="auth-subtitle">Radiology & Diagnostic Imaging Workstation</div>
            </div>

            ${renderStepForm()}

            <div class="auth-security-note">
              <strong>Demonstration Prototype Notice:</strong><br />
              Authentication, OTP verification, and clinical role clearance are simulated locally for demonstration.
            </div>
          </div>
        </div>
      `;

      attachEvents();
    }

    function renderStepForm() {
      if (authStep === 'login') {
        return `
          <form id="form-imaging-login">
            <div class="form-group">
              <label class="form-label" for="auth-role">Select Role <span class="required">*</span></label>
              <select class="form-control" id="auth-role" required>
                <option value="">-- Select Role --</option>
                ${ACCOUNTS.map(a => `<option value="${MedoraComponents.escapeHtml(a.operationalRole)}" ${a.operationalRole === selectedRole ? 'selected' : ''}>${MedoraComponents.escapeHtml(a.operationalRole)}</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="auth-username">Email ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="auth-username" value="${MedoraComponents.escapeHtml(loginIdentity)}" placeholder="Enter your email ID or staff ID" required autocomplete="off" />
            </div>

            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label class="form-label" for="auth-password" style="margin:0;">Password <span class="required">*</span></label>
                <a href="javascript:void(0)" id="link-forgot-pwd" style="font-size:11.5px; color:var(--mint-text); font-weight:500;">Forgot Password?</a>
              </div>
              <div style="position:relative;">
                <input type="password" class="form-control" id="auth-password" value="${MedoraComponents.escapeHtml(defaultAcct ? (sessionStorage.getItem(passwordKey(defaultAcct)) || 'Imaging2026!') : '')}" placeholder="Enter password" required autocomplete="off" />
                <button type="button" id="auth-toggle-pwd" title="Show/Hide Password" style="position:absolute; right:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); background:none; border:none; display:flex;">
                  ${ic('eye')}
                </button>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="auth-remember" />
                <span>Remember Me on this workstation</span>
              </label>
            </div>

            <div style="display:flex; flex-direction:column; gap:10px;">
              <button type="submit" class="btn btn-primary btn-lg w-full">
                ${ic('lock')} Login (MFA Required)
              </button>
            </div>

            <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--border-light); text-align:center; font-size:12.5px; color:var(--text-secondary);">
              New imaging staff member? <a href="javascript:void(0)" id="link-to-signup" style="font-weight:600; color:var(--mint-text); text-decoration:underline;">Sign Up</a>
            </div>
          </form>
        `;
      }

      if (authStep === 'otp') {
        return `
          <div>
            <div style="font-size:13px; margin-bottom:14px; text-align:center; color:var(--text-secondary);">
              <strong>Multi-Factor Authentication (MFA):</strong> A simulated 6-digit OTP verification code has been dispatched for <strong>${MedoraComponents.escapeHtml(loginIdentity)}</strong>.
            </div>
            <form id="form-otp-verify">
              <div class="form-group">
                <label class="form-label" style="text-align:center;">Enter 6-Digit OTP Verification Code</label>
                <input type="text" class="form-control" id="auth-otp-input" value="482910" maxlength="6" style="text-align:center; letter-spacing:5px; font-size:18px; font-weight:700;" required />
                <div class="form-hint" style="text-align:center; margin-top:6px;">Simulated Demo OTP: <strong>482910</strong></div>
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full" style="margin-top:8px;">
                ${ic('shield')} Verify OTP & Sign In
              </button>
            </form>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Login</a>
            </div>
          </div>
        `;
      }

      if (authStep === 'signup') {
        return `
          <div style="margin-bottom:14px; text-align:center;">
            <h2 style="font-size:16px; font-weight:700; margin-bottom:2px;">Imaging Staff Registration</h2>
            <p style="font-size:12px; color:var(--text-secondary);">New accounts require Radiology Administration approval before receiving clinical privileges.</p>
          </div>
          <form id="form-imaging-signup">
            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">First Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-fname" placeholder="e.g. Kwesi" required />
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Last Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-lname" placeholder="e.g. Boateng" required />
              </div>
            </div>

            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Professional Registration No. <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-prof-num" placeholder="e.g. RAD-GH-2026-0891" required />
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Designation <span class="required">*</span></label>
                <select class="form-control" id="reg-designation" required>
                  <option value="Radiographer">Radiographer</option>
                  <option value="Senior Radiographer">Senior Radiographer</option>
                  <option value="CT/MRI Technologist">CT/MRI Technologist</option>
                  <option value="Sonographer">Sonographer</option>
                </select>
              </div>
            </div>

            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Department <span class="required">*</span></label>
                <select class="form-control" id="reg-dept" required>
                  <option value="Radiology & Imaging">Radiology & Imaging</option>
                  <option value="Diagnostic Ultrasound">Diagnostic Ultrasound</option>
                  <option value="Interventional Radiology">Interventional Radiology</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Assigned Imaging Center <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-center" value="St. Jude Medical Center" required />
              </div>
            </div>

            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Institutional Email <span class="required">*</span></label>
                <input type="email" class="form-control" id="reg-email" placeholder="staff@stjude-health.org" required />
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Contact Number <span class="required">*</span></label>
                <input type="tel" class="form-control" id="reg-phone" placeholder="+233 24 555 0199" required />
              </div>
            </div>

            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reg-pass" minlength="8" required />
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Confirm Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reg-pass2" minlength="8" required />
              </div>
            </div>

            <div style="margin:8px 0 14px 0;">
              <label style="display:flex; align-items:flex-start; gap:8px; font-size:11.5px; cursor:pointer; color:var(--text-secondary);">
                <input type="checkbox" id="reg-terms" required style="margin-top:2px;" />
                <span>I confirm my professional registration is active and understand clinical privileges require administrator approval.</span>
              </label>
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full">Submit Registration Request</button>
            <div style="text-align:center; margin-top:14px; font-size:12.5px; color:var(--text-secondary);">
              Already registered? <a href="javascript:void(0)" id="link-back-login" style="font-weight:600; color:var(--mint-text); text-decoration:underline;">Back to Login</a>
            </div>
          </form>
        `;
      }

      if (authStep === 'approval_pending') {
        const u = pendingUser || { name: 'New Imaging Staff', regNumber: 'RAD-GH-PENDING', department: 'Radiology & Imaging', center: 'St. Jude Medical Center' };
        return `
          <div style="text-align:center; padding:8px 0;">
            <div style="width:52px; height:52px; border-radius:50%; background:var(--warning-bg); color:var(--warning-text); display:inline-flex; align-items:center; justify-content:center; margin-bottom:12px;">
              ${ic('clock')}
            </div>
            <h2 style="font-size:17px; font-weight:700; margin-bottom:6px;">Administrator Approval Required</h2>
            <div style="margin-bottom:14px;">${MedoraComponents.renderBadge('Pending Clinical Clearance')}</div>

            <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:8px; padding:14px; font-size:12px; text-align:left; margin-bottom:16px; line-height:1.55;">
              <div><strong>Applicant:</strong> ${MedoraComponents.escapeHtml(u.name)}</div>
              <div><strong>Registration No.:</strong> <span class="text-mono">${MedoraComponents.escapeHtml(u.regNumber)}</span></div>
              <div><strong>Department:</strong> ${MedoraComponents.escapeHtml(u.department)}</div>
              <div><strong>Center:</strong> ${MedoraComponents.escapeHtml(u.center)}</div>
              <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-light); color:var(--critical-text); font-weight:500;">
                Clinical Privileges Withheld: New imaging staff accounts cannot access patient records, verify patients, or perform examinations until verified by Radiology Governance.
              </div>
            </div>

            <button type="button" class="btn btn-secondary w-full" id="link-back-login">
              Return to Login Screen
            </button>
          </div>
        `;
      }

      if (authStep === 'forgot') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Forgot Password</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">Enter your institutional email or Staff ID to receive a simulated OTP recovery code.</p>
            <form id="form-forgot-email">
              <div class="form-group">
                <label class="form-label">Registered Email <span class="required">*</span></label>
                <input type="email" class="form-control" id="forgot-email-input" value="${MedoraComponents.escapeHtml(resetEmail)}" required />
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full">Send Recovery OTP</button>
            </form>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Login</a>
            </div>
          </div>
        `;
      }

      if (authStep === 'forgot_otp') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">OTP Verification</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:14px;">Simulated recovery OTP dispatched to <strong>${MedoraComponents.escapeHtml(resetEmail)}</strong>.</p>
            <form id="form-forgot-otp">
              <div class="form-group">
                <label class="form-label" style="text-align:center;">6-Digit Recovery OTP</label>
                <input type="text" class="form-control" id="forgot-otp-val" value="482910" maxlength="6" style="text-align:center; letter-spacing:5px; font-size:18px; font-weight:700;" required />
                <div class="form-hint" style="text-align:center;">Simulated OTP: <strong>482910</strong></div>
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full">Verify Code</button>
            </form>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Login</a>
            </div>
          </div>
        `;
      }

      if (authStep === 'forgot_new_password') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Reset Password</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:14px;">Set a new password for your MEDORA Imaging account.</p>
            <form id="form-reset-password">
              <div class="form-group">
                <label class="form-label">New Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reset-p1" value="Imaging2026!" minlength="8" required />
              </div>
              <div class="form-group">
                <label class="form-label">Confirm New Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reset-p2" value="Imaging2026!" minlength="8" required />
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full">Update Password & Return to Login</button>
            </form>
          </div>
        `;
      }

      return '';
    }

    function completeLogin(staffOverride) {
      if (staffOverride) {
        MedoraStore.updateStaffProfile(staffOverride);
      }
      MedoraStore.setAuthenticated(true);
      const staff = MedoraStore.getStaffProfile();
      MedoraStore.addAuditLog({
        category: 'Login History',
        activity: 'Imaging Staff Sign-In',
        recordId: staff.staffId,
        module: 'Authentication',
        details: `${staff.name} (${staff.designation}) authenticated into MEDORA Imaging Portal.`
      });
      MedoraComponents.showToast(`Welcome, ${staff.name} (${staff.designation}).`, 'success');
      window.location.hash = MedoraStore.isTechnician() ? '#technician-worklist' : '#dashboard';
      MedoraApp.renderAuthenticatedApp();
    }

    function attachEvents() {
      const togglePwd = document.getElementById('auth-toggle-pwd');
      if (togglePwd) {
        let shown = false;
        togglePwd.onclick = () => {
          const inp = document.getElementById('auth-password');
          shown = !shown;
          inp.type = shown ? 'text' : 'password';
          togglePwd.innerHTML = shown ? ic('eyeOff') : ic('eye');
        };
      }

      const roleSel = document.getElementById('auth-role');
      if (roleSel) {
        roleSel.onchange = () => {
          selectedRole = roleSel.value;
          const acct = ACCOUNTS.find(a => a.operationalRole === selectedRole);
          const userInp = document.getElementById('auth-username');
          const pwdInp = document.getElementById('auth-password');
          if (acct) {
            loginIdentity = acct.email;
            if (userInp) userInp.value = acct.email;
            if (pwdInp) pwdInp.value = sessionStorage.getItem(passwordKey(acct)) || 'Imaging2026!';
          } else {
            loginIdentity = '';
            if (userInp) userInp.value = '';
            if (pwdInp) pwdInp.value = '';
          }
        };
      }

      const loginForm = document.getElementById('form-imaging-login');
      if (loginForm) {
        loginForm.onsubmit = (e) => {
          e.preventDefault();
          selectedRole = document.getElementById('auth-role').value.trim();
          loginIdentity = document.getElementById('auth-username').value.trim();
          const pwd = document.getElementById('auth-password').value;
          if (!selectedRole) {
            return MedoraComponents.showToast('Please select your assigned role.', 'warning');
          }
          const account = findAccount(loginIdentity);
          if (!account || pwd !== (sessionStorage.getItem(passwordKey(account)) || 'Imaging2026!')) {
            return MedoraComponents.showToast('Invalid email/staff ID or password.', 'error');
          }
          if (account.operationalRole !== selectedRole) {
            return MedoraComponents.showToast(`Selected role does not match this account's assigned role.`, 'error');
          }
          authStep = 'otp';
          updateView();
        };
      }

      const otpForm = document.getElementById('form-otp-verify');
      if (otpForm) {
        otpForm.onsubmit = (e) => {
          e.preventDefault();
          const code = document.getElementById('auth-otp-input').value.trim();
          if (code !== '482910') {
            MedoraComponents.showToast('Please enter a 6-digit verification code.', 'warning');
            return;
          }
          const acct = findAccount(loginIdentity);
          if (!acct || (selectedRole && acct.operationalRole !== selectedRole)) {
            return MedoraComponents.showToast('Role verification failed. Please log in again.', 'error');
          }
          completeLogin(acct);
        };
      }

      const toSignup = document.getElementById('link-to-signup');
      if (toSignup) {
        toSignup.onclick = () => {
          authStep = 'signup';
          updateView();
        };
      }

      const forgotLink = document.getElementById('link-forgot-pwd');
      if (forgotLink) {
        forgotLink.onclick = () => {
          authStep = 'forgot';
          updateView();
        };
      }

      document.querySelectorAll('#link-back-login').forEach(el => {
        el.onclick = () => {
          authStep = 'login';
          updateView();
        };
      });

      const signupForm = document.getElementById('form-imaging-signup');
      if (signupForm) {
        signupForm.onsubmit = (e) => {
          e.preventDefault();
          const p1 = document.getElementById('reg-pass').value;
          const p2 = document.getElementById('reg-pass2').value;
          if (p1 !== p2) {
            MedoraComponents.showToast('Passwords do not match.', 'error');
            return;
          }
          pendingUser = {
            name: `${document.getElementById('reg-fname').value.trim()} ${document.getElementById('reg-lname').value.trim()}`,
            registrationNumber: document.getElementById('reg-prof-num').value.trim(),
            regNumber: document.getElementById('reg-prof-num').value.trim(),
            designation: document.getElementById('reg-designation').value,
            department: document.getElementById('reg-dept').value,
            center: document.getElementById('reg-center').value.trim(),
            assignedCenter: document.getElementById('reg-center').value.trim(),
            email: document.getElementById('reg-email').value.trim(),
            phone: document.getElementById('reg-phone').value.trim()
          };
          MedoraStore.addAuditLog({
            user: pendingUser.name,
            category: 'User Activity',
            activity: 'New Imaging Account Submitted',
            recordId: pendingUser.regNumber,
            module: 'Authentication',
            details: 'Account queued for Radiology Administrator clearance; clinical privileges withheld.'
          });
          authStep = 'approval_pending';
          updateView();
        };
      }

      const forgotEmailForm = document.getElementById('form-forgot-email');
      if (forgotEmailForm) {
        forgotEmailForm.onsubmit = (e) => {
          e.preventDefault();
          resetEmail = document.getElementById('forgot-email-input').value.trim();
          MedoraComponents.showToast(`Simulated OTP sent to ${resetEmail}.`, 'info');
          if (!findAccount(resetEmail)) return MedoraComponents.showToast('Enter a known demo account.', 'warning');
          authStep = 'forgot_otp';
          updateView();
        };
      }

      const forgotOtpForm = document.getElementById('form-forgot-otp');
      if (forgotOtpForm) {
        forgotOtpForm.onsubmit = (e) => {
          e.preventDefault();
          if (forgotOtpForm.querySelector('input').value !== '482910') return MedoraComponents.showToast('Enter the displayed recovery code.', 'warning');
          authStep = 'forgot_new_password';
          updateView();
        };
      }

      const resetPwdForm = document.getElementById('form-reset-password');
      if (resetPwdForm) {
        resetPwdForm.onsubmit = (e) => {
          e.preventDefault();
          const p1 = document.getElementById('reset-p1').value;
          const p2 = document.getElementById('reset-p2').value;
          if (p1 !== p2) {
            MedoraComponents.showToast('Passwords do not match.', 'error');
            return;
          }
          sessionStorage.setItem(passwordKey(findAccount(resetEmail)), p1);
          MedoraStore.addAuditLog({
            user: resetEmail,
            category: 'User Activity',
            activity: 'Password Reset Completed (Simulated)',
            recordId: resetEmail,
            module: 'Authentication',
            details: 'Password updated via simulated OTP verification.'
          });
          MedoraComponents.showToast('Password reset successfully. Please sign in.', 'success');
          authStep = 'login';
          updateView();
        };
      }
    }

    updateView();
  }

  return { render };
})();
