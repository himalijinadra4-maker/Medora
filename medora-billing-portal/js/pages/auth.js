/**
 * MEDORA BILLING PORTAL — AUTHENTICATION MODULE (BILL-P1-001)
 * Includes Login, Show/Hide Password, Remember Me, Quick Demo Sign In,
 * MFA/OTP Verification, Multi-step Forgot/Reset Password, and Onboarding with Approval Required.
 */

window.MedoraAuthPage = (function() {
  'use strict';

  function render(container) {
    let authStep = 'login'; // 'login' | 'otp' | 'signup' | 'approval_pending' | 'forgot' | 'forgot_otp' | 'forgot_new_password'
    let pendingUser = null;
    let resetEmail = 'james.miller@stjude-health.org';
    let loginIdentity = 'BILL-2026-018';
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    function updateView() {
      container.innerHTML = `
        <div id="auth-root">
          <div class="auth-wrapper" style="max-width: ${authStep === 'signup' ? '540px' : '450px'};">
            <div class="auth-header">
              <div class="auth-logo-badge">${ic('brand')}</div>
              <h1 class="auth-title">MEDORA — Billing Portal</h1>
              <div class="auth-subtitle">Healthcare Revenue, Cashiering & Finance Workstation</div>
            </div>

            ${renderStepForm()}

            <div class="auth-security-note">
              <strong>Frontend Demonstration Authentication Notice:</strong><br />
              Authentication, OTP verification, and role permissions are simulated locally for demonstration. Production deployment requires backend identity & access control.
            </div>
          </div>
        </div>
      `;
      attachEvents();
    }

    function renderStepForm() {
      if (authStep === 'login') {
        return `
          <div class="auth-demo-box">
            <div class="auth-demo-badge">${ic('sparkles')} <span>Demo Billing Officer Credentials:</span></div>
            <div style="font-family:monospace; font-size:11.5px; color:#1F2926;">
              James Miller: <strong>BILL-2026-018</strong> · Grace Mensah: <strong>BILL-2026-004</strong><br />
              Password: <strong>Billing2026!</strong>
            </div>
          </div>

          <form id="form-billing-login">
            <div class="form-group">
              <label class="form-label">Email or Staff ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="auth-username" value="${esc(loginIdentity)}" placeholder="BILL-2026-018 or staff email" required />
            </div>

            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label class="form-label" style="margin:0;">Password <span class="required">*</span></label>
                <a href="javascript:void(0)" id="link-forgot-pwd" style="font-size:11.5px; color:var(--mint-text); font-weight:500;">Forgot Password?</a>
              </div>
              <div style="position:relative;">
                <input type="password" class="form-control" id="auth-password" value="Billing2026!" placeholder="Enter password" required />
                <button type="button" id="auth-toggle-pwd" title="Show/Hide Password" style="position:absolute; right:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); background:none; border:none; display:flex;">
                  ${ic('eye')}
                </button>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="auth-remember" checked />
                <span>Remember Me on this workstation</span>
              </label>
            </div>

            <div style="display:flex; flex-direction:column; gap:10px;">
              <button type="submit" class="btn btn-primary btn-lg w-full">
                ${ic('lock')} Login (MFA Required)
              </button>
              <button type="button" class="btn btn-secondary btn-lg w-full" id="btn-instant-demo">
                ${ic('check')} Quick Demo One-Click Sign In
              </button>
            </div>

            <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--border-light); text-align:center; font-size:12.5px; color:var(--text-secondary);">
              New billing staff member? <a href="javascript:void(0)" id="link-to-signup" style="font-weight:600; color:var(--mint-text); text-decoration:underline;">Request Account Onboarding</a>
            </div>
          </form>
        `;
      }

      if (authStep === 'otp') {
        return `
          <div>
            <div style="font-size:13px; margin-bottom:14px; text-align:center; color:var(--text-secondary);">
              <strong>Multi-Factor Authentication (MFA):</strong> A simulated 6-digit OTP verification code has been dispatched for <strong>${esc(loginIdentity)}</strong>.
            </div>
            <form id="form-otp-verify">
              <div class="form-group">
                <label class="form-label" style="text-align:center;">Enter 6-Digit OTP Verification Code</label>
                <input type="text" class="form-control" id="auth-otp-input" value="482910" maxlength="6" style="text-align:center; letter-spacing:5px; font-size:18px; font-weight:700;" required />
                <div class="form-hint" style="text-align:center; margin-top:6px;">Simulated Demo OTP: <strong>482910</strong></div>
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full" style="margin-top:8px;">
                ${ic('shield')} Verify OTP & Open Finance Dashboard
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
            <h2 style="font-size:16px; font-weight:700; margin-bottom:2px;">Billing Staff Onboarding Request</h2>
            <p style="font-size:12px; color:var(--text-secondary);">Self-registration does not grant financial permissions. Finance Administration approval is mandatory.</p>
          </div>
          <form id="form-billing-signup">
            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">First Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-fname" placeholder="e.g. Michael" required />
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Last Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-lname" placeholder="e.g. Osei" required />
              </div>
            </div>
            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Requested Role <span class="required">*</span></label>
                <select class="form-control" id="reg-role" required>
                  <option value="Billing Clerk (Read-Only / Entry)">Billing Clerk (Limited)</option>
                  <option value="Billing Officer">Billing Officer</option>
                  <option value="Cashier">Cashier</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Assigned Facility <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-facility" value="St. Jude Medical Center" readonly />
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
                <span>I understand financial permissions are withheld until approved by Finance Administration.</span>
              </label>
            </div>
            <button type="submit" class="btn btn-primary btn-lg w-full">Submit Onboarding Request</button>
            <div style="text-align:center; margin-top:14px; font-size:12.5px; color:var(--text-secondary);">
              Already registered? <a href="javascript:void(0)" id="link-back-login" style="font-weight:600; color:var(--mint-text); text-decoration:underline;">Back to Login</a>
            </div>
          </form>
        `;
      }

      if (authStep === 'approval_pending') {
        const u = pendingUser || { name: 'New Billing Staff', role: 'Billing Clerk', facility: 'St. Jude Medical Center' };
        return `
          <div style="text-align:center; padding:8px 0;">
            <div style="width:52px; height:52px; border-radius:50%; background:var(--warning-bg); color:var(--warning-text); display:inline-flex; align-items:center; justify-content:center; margin-bottom:12px;">
              ${ic('clock')}
            </div>
            <h2 style="font-size:17px; font-weight:700; margin-bottom:6px;">Finance Admin Approval Required</h2>
            <div style="margin-bottom:14px;">${MedoraComponents.renderBadge('Pending Authorization')}</div>
            <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:8px; padding:14px; font-size:12px; text-align:left; margin-bottom:16px; line-height:1.55;">
              <div><strong>Applicant:</strong> ${esc(u.name)}</div>
              <div><strong>Requested Role:</strong> ${esc(u.role)}</div>
              <div><strong>Facility:</strong> ${esc(u.facility)}</div>
              <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-light); color:var(--critical-text); font-weight:500;">
                Financial Privileges Withheld: Self-registered accounts cannot access invoices, payments, refunds, or approvals until verified.
              </div>
            </div>
            <button type="button" class="btn btn-secondary w-full" id="link-back-login">Return to Login Screen</button>
          </div>
        `;
      }

      if (authStep === 'forgot') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Forgot Password</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">Enter your institutional email to receive a simulated recovery OTP.</p>
            <form id="form-forgot-email">
              <div class="form-group">
                <label class="form-label">Registered Email <span class="required">*</span></label>
                <input type="email" class="form-control" id="forgot-email-input" value="${esc(resetEmail)}" required />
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
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Verify Recovery OTP</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">Enter simulated OTP sent to <strong>${esc(resetEmail)}</strong></p>
            <form id="form-forgot-otp">
              <div class="form-group">
                <label class="form-label" style="text-align:center;">6-Digit OTP</label>
                <input type="text" class="form-control" id="forgot-otp-val" value="482910" maxlength="6" style="text-align:center; letter-spacing:5px; font-size:18px; font-weight:700;" required />
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full">Verify OTP</button>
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
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">Set a new password for your Billing Portal account.</p>
            <form id="form-forgot-reset">
              <div class="form-group">
                <label class="form-label">New Password (min 8 chars) <span class="required">*</span></label>
                <input type="password" class="form-control" id="reset-pwd-1" minlength="8" required />
              </div>
              <div class="form-group">
                <label class="form-label">Confirm Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reset-pwd-2" minlength="8" required />
              </div>
              <button type="submit" class="btn btn-primary btn-lg w-full">Update Password & Return to Login</button>
            </form>
          </div>
        `;
      }
    }

    function completeLogin(identity) {
      const login = MedoraStore.signInDemo(identity);
      if (!login.ok) {
        MedoraComponents.showToast(login.error, 'error');
        authStep = 'login';
        updateView();
        return;
      }
      const staff = MedoraStore.getStaffProfile();
      MedoraStore.addAuditLog({
        category: 'User Login',
        action: 'Billing Staff Sign In',
        relatedRecord: staff.staffId,
        description: `${staff.name} signed in to MEDORA Billing Portal (Demo Auth).`
      });
      window.location.hash = '#dashboard';
      MedoraApp.renderAuthenticatedApp();
      MedoraComponents.showToast(`Welcome, ${staff.name} (${staff.staffId}).`, 'success');
    }

    function attachEvents() {
      const loginForm = container.querySelector('#form-billing-login');
      if (loginForm) {
        loginForm.onsubmit = (e) => {
          e.preventDefault();
          const u = container.querySelector('#auth-username').value.trim();
          const p = container.querySelector('#auth-password').value;
          if (!u || !p) {
            MedoraComponents.showToast('Please enter Staff ID/Email and password.', 'warning');
            return;
          }
          loginIdentity = u;
          authStep = 'otp';
          updateView();
        };
      }

      const togglePwd = container.querySelector('#auth-toggle-pwd');
      if (togglePwd) {
        togglePwd.onclick = () => {
          const inp = container.querySelector('#auth-password');
          inp.type = inp.type === 'password' ? 'text' : 'password';
        };
      }

      const quickDemo = container.querySelector('#btn-instant-demo');
      if (quickDemo) quickDemo.onclick = () => completeLogin();

      const otpForm = container.querySelector('#form-otp-verify');
      if (otpForm) {
        otpForm.onsubmit = (e) => {
          e.preventDefault();
          const code = container.querySelector('#auth-otp-input').value.trim();
          if (code !== '482910') {
            MedoraComponents.showToast('Enter a valid 6-digit OTP code (demo: 482910).', 'error');
            return;
          }
          completeLogin(loginIdentity);
        };
      }

      const linkSignup = container.querySelector('#link-to-signup');
      if (linkSignup) linkSignup.onclick = () => { authStep = 'signup'; updateView(); };

      const signupForm = container.querySelector('#form-billing-signup');
      if (signupForm) {
        signupForm.onsubmit = (e) => {
          e.preventDefault();
          const p1 = container.querySelector('#reg-pass').value;
          const p2 = container.querySelector('#reg-pass2').value;
          if (p1 !== p2) { MedoraComponents.showToast('Passwords do not match.', 'error'); return; }
          pendingUser = {
            name: `${container.querySelector('#reg-fname').value.trim()} ${container.querySelector('#reg-lname').value.trim()}`,
            role: container.querySelector('#reg-role').value,
            facility: container.querySelector('#reg-facility').value
          };
          authStep = 'approval_pending';
          updateView();
        };
      }

      const linkForgot = container.querySelector('#link-forgot-pwd');
      if (linkForgot) linkForgot.onclick = () => { authStep = 'forgot'; updateView(); };

      const forgotForm = container.querySelector('#form-forgot-email');
      if (forgotForm) {
        forgotForm.onsubmit = (e) => {
          e.preventDefault();
          resetEmail = container.querySelector('#forgot-email-input').value.trim();
          authStep = 'forgot_otp';
          updateView();
        };
      }

      const forgotOtp = container.querySelector('#form-forgot-otp');
      if (forgotOtp) {
        forgotOtp.onsubmit = (e) => {
          e.preventDefault();
          authStep = 'forgot_new_password';
          updateView();
        };
      }

      const forgotReset = container.querySelector('#form-forgot-reset');
      if (forgotReset) {
        forgotReset.onsubmit = (e) => {
          e.preventDefault();
          const p1 = container.querySelector('#reset-pwd-1').value;
          const p2 = container.querySelector('#reset-pwd-2').value;
          if (p1 !== p2) { MedoraComponents.showToast('Passwords do not match.', 'error'); return; }
          MedoraComponents.showToast('Password updated (demonstration). Please sign in.', 'success');
          authStep = 'login';
          updateView();
        };
      }

      container.querySelectorAll('#link-back-login').forEach(el => {
        el.onclick = () => { authStep = 'login'; updateView(); };
      });
    }

    updateView();
  }

  return { render };
})();
