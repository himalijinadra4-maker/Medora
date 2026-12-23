/**
 * MEDORA RECEPTION PORTAL — COMPLETE AUTHENTICATION SCREEN (MODULE 001)
 * Fulfills all documented authentication requirements:
 * 1. Receptionist Login with Show/Hide password, Remember Me, Quick Demo Login
 * 2. Complete Receptionist Sign-up form with required field validation
 * 3. Simulated Staff Verification & Administrator Approval workflow
 * 4. Multi-step Forgot Password workflow (Email -> OTP -> New Password)
 * 5. Multi-Factor Authentication (MFA / OTP) verification
 * 6. Session persistence and clean audit logging
 */

window.MedoraAuthPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  function render(container) {
    let authStep = 'login'; // 'login' | 'signup' | 'approval_pending' | 'otp' | 'forgot' | 'forgot_otp' | 'forgot_new_password'
    let pendingUser = null;
    let resetEmail = 'olivia.carter@stjude-health.org';

    function updateView() {
      container.innerHTML = `
        <div id="auth-root">
          <div class="auth-wrapper" style="max-width: ${authStep === 'signup' ? '540px' : '460px'};">
            <div class="auth-header">
              <div class="auth-logo-badge">
                <img src="assets/logo/medorea-logo.png" alt="MEDOREA" style="height: 44px; width: auto; max-width: 220px; object-fit: contain; display: block;" />
              </div>
              <div class="auth-subtitle">Reception Portal — Front Desk Access & Patient Intake</div>
            </div>

            ${renderStepForm()}

            <div class="auth-security-note">
              Secure Healthcare Access Protocol • Role-Based Administrative Clearance Level 2<br />
              All login and access events are recorded to the Reception Audit Trail.
            </div>
          </div>
        </div>
      `;

      attachEvents();
    }

    function renderStepForm() {
      // 1. LOGIN SCREEN
      if (authStep === 'login') {
        return `
          <!-- Quick Demo Instant Access Banner -->
          <div class="auth-demo-banner">
            <strong>Interactive Client Demonstration</strong>
            <span>Pre-configured with Senior Receptionist credentials (Olivia Carter, REC-2026-014). Click below for instant dashboard access.</span>
            <button class="btn auth-demo-btn" id="btn-instant-demo">
              ${icons.get('check')} Quick Demo Login
            </button>
          </div>

          <form id="form-receptionist-login">
            <div class="form-group">
              <label class="form-label">Email or Staff ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="auth-username" value="olivia.carter@stjude-health.org" placeholder="e.g. REC-2026-014 or staff email" required />
            </div>

            <div class="form-group">
              <label class="form-label">Password <span class="required">*</span></label>
              <div style="position:relative;">
                <input type="password" class="form-control" id="auth-password" value="MedoraReception#2026" required />
                <button type="button" id="auth-toggle-pwd" class="btn-icon-only" style="position:absolute; right:4px; top:2px; height:32px; border:none; background:transparent;" title="Show/Hide Password">
                  ${icons.get('eye')}
                </button>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="auth-remember" checked />
                <span>Remember Me on this workstation</span>
              </label>
              <a href="javascript:void(0)" id="link-forgot-pwd" style="color:var(--primary-btn); font-weight:500; text-decoration:none;">Forgot Password?</a>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; height:38px;">
              ${icons.get('lock')} Sign In
            </button>

            <div style="text-align:center; margin-top:16px; font-size:12.5px; color:var(--text-secondary);">
              Don't have an account? <a href="javascript:void(0)" id="link-to-signup" style="font-weight:600; color:var(--primary-btn); text-decoration:underline;">Sign Up</a>
            </div>
          </form>
        `;
      }

      // 2. SIGN UP SCREEN (Complete receptionist registration form)
      if (authStep === 'signup') {
        return `
          <div style="margin-bottom:16px;">
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Receptionist Registration</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-top:0;">Register for front-desk access and patient admission management.</p>
          </div>

          <form id="form-receptionist-signup">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="form-group">
                <label class="form-label">First Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="signup-first-name" placeholder="First Name" required />
              </div>
              <div class="form-group">
                <label class="form-label">Last Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="signup-last-name" placeholder="Last Name" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Hospital Email Address <span class="required">*</span></label>
              <input type="email" class="form-control" id="signup-email" placeholder="staff.name@hospital.org" required />
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="form-group">
                <label class="form-label">Mobile Number <span class="required">*</span></label>
                <input type="tel" class="form-control" id="signup-phone" placeholder="+1 (312) 555-0100" required />
              </div>
              <div class="form-group">
                <label class="form-label">Employee ID <span class="required">*</span></label>
                <input type="text" class="form-control" id="signup-emp-id" placeholder="e.g. REC-2026-088" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Hospital / Clinic Affiliation <span class="required">*</span></label>
              <select class="form-control" id="signup-facility" required>
                <option value="st-jude">St. Jude Medical Center</option>
                <option value="metro-gen">Metro General Hospital</option>
                <option value="highland">Medora Highland Clinic</option>
              </select>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="form-group">
                <label class="form-label">Department <span class="required">*</span></label>
                <select class="form-control" id="signup-department" required>
                  <option value="Patient Access & Front Desk Operations">Patient Access & Front Desk Operations</option>
                  <option value="Emergency Admissions Desk">Emergency Admissions Desk</option>
                  <option value="Outpatient Specialty Front Desk">Outpatient Specialty Front Desk</option>
                  <option value="Central Registration Wing">Central Registration Wing</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Designation <span class="required">*</span></label>
                <select class="form-control" id="signup-designation" required>
                  <option value="Receptionist">Receptionist</option>
                  <option value="Senior Receptionist">Senior Receptionist</option>
                  <option value="Front Desk Supervisor">Front Desk Supervisor</option>
                  <option value="Intake & Admission Specialist">Intake & Admission Specialist</option>
                </select>
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="form-group">
                <label class="form-label">Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="signup-password" minlength="8" required />
              </div>
              <div class="form-group">
                <label class="form-label">Confirm Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="signup-confirm-password" minlength="8" required />
              </div>
            </div>

            <div class="form-group" style="margin-top:4px;">
              <label style="display:flex; align-items:flex-start; gap:8px; font-size:12px; cursor:pointer;">
                <input type="checkbox" id="signup-terms" required style="margin-top:2px;" />
                <span>I agree to the Healthcare Data Privacy Policy, HIPAA/NIR compliance rules, and Hospital Staff Terms of Service.</span>
              </label>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-top:10px;">
              Create Account
            </button>

            <div style="text-align:center; margin-top:14px; font-size:12.5px; color:var(--text-secondary);">
              Already have an account? <a href="javascript:void(0)" id="link-to-signin" style="font-weight:600; color:var(--primary-btn); text-decoration:underline;">Sign In</a>
            </div>
          </form>
        `;
      }

      // 3. SIMULATED STAFF VERIFICATION & ADMINISTRATOR APPROVAL WORKFLOW
      if (authStep === 'approval_pending') {
        const u = pendingUser || { name: 'New Staff', employeeId: 'REC-2026-PENDING', facility: 'St. Jude Medical Center' };
        return `
          <div style="text-align:center; padding:10px 0;">
            <div style="width:52px; height:52px; border-radius:50%; background:var(--kpi-blue-bg); border:1px solid var(--kpi-blue-border); color:var(--primary-btn); display:inline-flex; align-items:center; justify-content:center; margin-bottom:14px;">
              ${icons.get('clock')}
            </div>
            <h2 style="font-size:17px; font-weight:700; margin-bottom:6px; color:var(--heading-color);">Staff Registration Submitted</h2>
            <div class="badge badge-warning" style="margin-bottom:14px;">Administrative Clearance Pending</div>

            <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:14px; font-size:12px; text-align:left; margin-bottom:18px; line-height:1.5;">
              <div><strong>Staff Name:</strong> ${u.name}</div>
              <div><strong>Employee ID:</strong> ${u.employeeId}</div>
              <div><strong>Facility:</strong> ${u.facility}</div>
              <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-color); color:var(--text-secondary);">
                <strong>ADMINISTRATIVE NOTICE:</strong> Newly registered staff do not automatically receive unrestricted access to confidential electronic health records. Account credentials must be audited and verified by Front-Desk Administration.
              </div>
            </div>

            <!-- Demo Simulation Action -->
            <button class="btn btn-primary" id="btn-simulate-admin-approval" style="width:100%; height:38px; margin-bottom:10px;">
              ${icons.get('badgeCheck')} [Demo Mode] Simulate Admin Approval & Sign In
            </button>

            <button class="btn btn-secondary" id="btn-back-to-login-after-signup" style="width:100%;">
              Return to Sign In
            </button>
          </div>
        `;
      }

      // 4. MFA / OTP STEP FOR STANDARD LOGIN
      if (authStep === 'otp') {
        return `
          <div>
            <div style="font-size:13px; margin-bottom:14px; text-align:center; color:var(--text-secondary);">
              Multi-Factor Authentication (MFA): A simulated verification code has been dispatched to <strong>olivia.carter@stjude-health.org</strong>
            </div>
            <div class="form-group">
              <label class="form-label" style="text-align:center;">Enter 6-Digit Verification Code</label>
              <input type="text" class="form-control" id="auth-otp-input" value="714209" style="text-align:center; letter-spacing:4px; font-size:18px; font-weight:700;" maxlength="6" />
              <div class="form-hint" style="text-align:center; margin-top:4px;">Demo OTP Code: <strong>714209</strong></div>
            </div>
            <button class="btn btn-primary" id="btn-verify-otp" style="width:100%; height:38px; margin-top:8px;">
              ${icons.get('shieldCheck')} Verify & Enter Reception Portal
            </button>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Sign In</a>
            </div>
          </div>
        `;
      }

      // 5. FORGOT PASSWORD — STEP 1: ENTER EMAIL
      if (authStep === 'forgot') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Reset Password</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-top:0; margin-bottom:16px;">
              Enter your registered staff email address to receive a verification OTP code.
            </p>
            <form id="form-forgot-email">
              <div class="form-group">
                <label class="form-label">Registered Hospital Email <span class="required">*</span></label>
                <input type="email" class="form-control" id="auth-reset-email" value="${resetEmail}" required />
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-top:8px;">
                Send Verification OTP
              </button>
            </form>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Sign In</a>
            </div>
          </div>
        `;
      }

      // 6. FORGOT PASSWORD — STEP 2: VERIFY OTP
      if (authStep === 'forgot_otp') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Enter Recovery OTP</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-top:0; margin-bottom:14px;">
              A simulated One-Time Password was sent to <strong>${resetEmail}</strong>.
            </p>
            <form id="form-forgot-otp">
              <div class="form-group">
                <label class="form-label" style="text-align:center;">6-Digit OTP Code</label>
                <input type="text" class="form-control" id="forgot-otp-input" value="714209" style="text-align:center; letter-spacing:4px; font-size:18px; font-weight:700;" maxlength="6" required />
                <div class="form-hint" style="text-align:center; margin-top:4px;">Demo OTP Code: <strong>714209</strong></div>
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-top:8px;">
                Verify Code & Set New Password
              </button>
            </form>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Sign In</a>
            </div>
          </div>
        `;
      }

      // 7. FORGOT PASSWORD — STEP 3: CREATE NEW PASSWORD
      if (authStep === 'forgot_new_password') {
        return `
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:4px; text-align:center;">Create New Password</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-top:0; margin-bottom:14px;">
              Choose a secure password with at least 8 characters.
            </p>
            <form id="form-new-password">
              <div class="form-group">
                <label class="form-label">New Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reset-new-password" value="MedoraSecure#2026" minlength="8" required />
              </div>
              <div class="form-group">
                <label class="form-label">Confirm New Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reset-confirm-password" value="MedoraSecure#2026" minlength="8" required />
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-top:8px;">
                Update Password & Return to Login
              </button>
            </form>
            <div style="text-align:center; margin-top:14px;">
              <a href="javascript:void(0)" id="link-back-login" style="font-size:12px; color:var(--text-secondary);">Back to Sign In</a>
            </div>
          </div>
        `;
      }

      return '';
    }

    function attachEvents() {
      const store = window.MedoraStore;
      const components = window.MedoraComponents;

      // Instant Demo Login
      const demoBtn = document.getElementById('btn-instant-demo');
      if (demoBtn) {
        demoBtn.onclick = () => {
          store.login({
            name: 'Olivia Carter',
            staffId: 'REC-2026-014',
            role: 'Senior Receptionist',
            department: 'Patient Access & Front Desk Operations'
          });
          components.showToast('Demo Access Granted. Welcome, Olivia Carter.', 'success');
          window.location.hash = '#dashboard';
        };
      }

      // Password toggle
      const togglePwd = document.getElementById('auth-toggle-pwd');
      if (togglePwd) {
        togglePwd.onclick = () => {
          const input = document.getElementById('auth-password');
          if (input.type === 'password') {
            input.type = 'text';
          } else {
            input.type = 'password';
          }
        };
      }

      // Login form submit
      const loginForm = document.getElementById('form-receptionist-login');
      if (loginForm) {
        loginForm.onsubmit = (e) => {
          e.preventDefault();
          const emailInput = document.getElementById('auth-username').value.trim();
          authStep = 'otp';
          updateView();
        };
      }

      // OTP Verification
      const otpBtn = document.getElementById('btn-verify-otp');
      if (otpBtn) {
        otpBtn.onclick = () => {
          const otpVal = document.getElementById('auth-otp-input').value.trim();
          if (otpVal.length < 6) {
            components.showToast('Please enter the 6-digit OTP verification code.', 'warning');
            return;
          }
          store.login({
            name: 'Olivia Carter',
            staffId: 'REC-2026-014',
            role: 'Senior Receptionist',
            department: 'Patient Access & Front Desk Operations'
          });
          components.showToast('Authentication Verified. Welcome, Olivia Carter.', 'success');
          window.location.hash = '#dashboard';
        };
      }

      // Links to Signup / Signin
      const toSignup = document.getElementById('link-to-signup');
      if (toSignup) {
        toSignup.onclick = () => {
          authStep = 'signup';
          updateView();
        };
      }

      const toSignin = document.getElementById('link-to-signin');
      if (toSignin) {
        toSignin.onclick = () => {
          authStep = 'login';
          updateView();
        };
      }

      const backLink = document.getElementById('link-back-login');
      if (backLink) {
        backLink.onclick = () => {
          authStep = 'login';
          updateView();
        };
      }

      // Sign-up Form Submit
      const signupForm = document.getElementById('form-receptionist-signup');
      if (signupForm) {
        signupForm.onsubmit = (e) => {
          e.preventDefault();
          const p1 = document.getElementById('signup-password').value;
          const p2 = document.getElementById('signup-confirm-password').value;
          if (p1 !== p2) {
            components.showToast('Passwords do not match. Please re-enter.', 'critical');
            return;
          }

          const fname = document.getElementById('signup-first-name').value.trim();
          const lname = document.getElementById('signup-last-name').value.trim();
          const email = document.getElementById('signup-email').value.trim();
          const phone = document.getElementById('signup-phone').value.trim();
          const empId = document.getElementById('signup-emp-id').value.trim();
          const facSelect = document.getElementById('signup-facility');
          const facilityName = facSelect.options[facSelect.selectedIndex].text;
          const dept = document.getElementById('signup-department').value;
          const desig = document.getElementById('signup-designation').value;

          pendingUser = {
            name: `${fname} ${lname}`,
            email,
            phone,
            employeeId: empId,
            facility: facilityName,
            department: dept,
            role: desig
          };

          store.addAuditLog('Staff Registration', 'Receptionist Account Created', `${pendingUser.name} (${empId})`, 'Pending Administrator Verification');
          components.showToast('Registration submitted! Clearance verification required.', 'warning');
          authStep = 'approval_pending';
          updateView();
        };
      }

      // Simulated Admin Approval & Sign In
      const approveBtn = document.getElementById('btn-simulate-admin-approval');
      if (approveBtn) {
        approveBtn.onclick = () => {
          const user = pendingUser || {
            name: 'Kofi Mensah-Arthur',
            employeeId: 'REC-2026-088',
            department: 'Patient Access & Front Desk Operations',
            role: 'Receptionist'
          };
          store.login({
            name: user.name,
            staffId: user.employeeId,
            role: user.role,
            department: user.department,
            email: user.email
          });
          store.addAuditLog('Authentication', 'Administrator Clearance Approval', `${user.name} (${user.employeeId})`, 'Authorized for Front-Desk Duty');
          components.showToast(`Administrative clearance granted. Welcome to MEDORA, ${user.name}!`, 'success');
          window.location.hash = '#dashboard';
        };
      }

      const backAfterSignup = document.getElementById('btn-back-to-login-after-signup');
      if (backAfterSignup) {
        backAfterSignup.onclick = () => {
          authStep = 'login';
          updateView();
        };
      }

      // Forgot Password Link
      const forgotLink = document.getElementById('link-forgot-pwd');
      if (forgotLink) {
        forgotLink.onclick = () => {
          authStep = 'forgot';
          updateView();
        };
      }

      // Forgot Email Submit
      const forgotEmailForm = document.getElementById('form-forgot-email');
      if (forgotEmailForm) {
        forgotEmailForm.onsubmit = (e) => {
          e.preventDefault();
          resetEmail = document.getElementById('auth-reset-email').value.trim();
          components.showToast(`Simulated OTP code dispatched to ${resetEmail}`, 'success');
          authStep = 'forgot_otp';
          updateView();
        };
      }

      // Forgot OTP Submit
      const forgotOtpForm = document.getElementById('form-forgot-otp');
      if (forgotOtpForm) {
        forgotOtpForm.onsubmit = (e) => {
          e.preventDefault();
          components.showToast('OTP verified! Please set your new password.', 'success');
          authStep = 'forgot_new_password';
          updateView();
        };
      }

      // Forgot New Password Submit
      const newPwdForm = document.getElementById('form-new-password');
      if (newPwdForm) {
        newPwdForm.onsubmit = (e) => {
          e.preventDefault();
          const np1 = document.getElementById('reset-new-password').value;
          const np2 = document.getElementById('reset-confirm-password').value;
          if (np1 !== np2) {
            components.showToast('Passwords do not match. Please verify.', 'critical');
            return;
          }
          store.addAuditLog('Authentication', 'Password Reset Completed', resetEmail, 'Success via OTP Verification');
          components.showToast('Password updated successfully! Please sign in with your new credentials.', 'success');
          authStep = 'login';
          updateView();
        };
      }
    }

    updateView();
  }

  return { render };
})();
