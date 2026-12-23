/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — AUTHENTICATION SCREEN
 * Simulated Login, MFA Verification, Password Recovery, and Invitation-Based Onboarding.
 * Note: Frontend demonstration only — does not provide production-level security.
 */

window.MedoraAuthPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  function render(container) {
    let authStep = 'login'; // 'login' | 'mfa' | 'forgot' | 'forgot_reset' | 'invite'
    let errorMsg = '';
    let infoMsg = '';
    let pendingEmail = 'elena.vance@stjude-health.org';

    function updateView() {
      container.innerHTML = `
        <div id="auth-root">
          <div class="auth-wrapper" style="max-width:460px;">
            <div class="auth-header">
              <div class="auth-logo-badge">
                ${icons.get('brand')}
              </div>
              <h1 class="auth-title">MEDORA</h1>
              <div class="auth-subtitle">Hospital Administrator / Facility Administrator Portal</div>
            </div>

            ${errorMsg ? `<div style="background:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;padding:9px 12px;border-radius:6px;font-size:12px;margin-bottom:14px;">${errorMsg}</div>` : ''}
            ${infoMsg ? `<div style="background:#F0FDF4;border:1px solid #BBF7D0;color:#15803D;padding:9px 12px;border-radius:6px;font-size:12px;margin-bottom:14px;">${infoMsg}</div>` : ''}

            ${renderStepForm()}

            <div class="auth-security-note">
              Authorized Institutional Access • St. Jude Medical Center<br />
              Frontend Demonstration Mode — Simulated authentication and audit logging.
            </div>
          </div>
        </div>
      `;
      attachEvents();
    }

    function renderStepForm() {
      if (authStep === 'login') {
        return `
          <div class="auth-demo-banner">
            <strong>Facility Administrator Demo</strong>
            <span>Pre-filled with Elena Vance (ADM-2026-004) at St. Jude Medical Center.</span>
            <button type="button" class="btn auth-demo-btn" id="btn-demo-signin">
              ${icons.get('check')} Quick Demo Sign In
            </button>
          </div>

          <form id="form-admin-login">
            <div class="form-group">
              <label class="form-label">Email or Authorized User ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="auth-userid" value="elena.vance@stjude-health.org" placeholder="e.g. ADM-2026-004 or institutional email" required />
            </div>

            <div class="form-group">
              <label class="form-label">Password <span class="required">*</span></label>
              <div style="position:relative;">
                <input type="password" class="form-control" id="auth-password" value="MedoraAdmin#2026" required />
                <button type="button" id="btn-toggle-pwd" class="btn-icon-only" style="position:absolute; right:4px; top:2px; height:32px; border:none; background:transparent;" title="Show/Hide Password">
                  ${icons.get('eye')}
                </button>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="auth-remember" checked />
                <span>Remember Me</span>
              </label>
              <a href="javascript:void(0)" id="link-forgot" style="color:var(--text-secondary); text-decoration:none;">Forgot Password?</a>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; height:38px;">
              ${icons.get('lock')} Sign In
            </button>

            <div style="text-align:center; margin-top:16px; font-size:12px; color:var(--text-secondary);">
              Have an institutional invitation token?
              <a href="javascript:void(0)" id="link-invite" style="font-weight:600; color:var(--text-primary); text-decoration:underline;">Activate Invited Account</a>
            </div>
          </form>
        `;
      }

      if (authStep === 'mfa') {
        return `
          <form id="form-mfa">
            <h2 style="font-size:16px; font-weight:600; margin-bottom:6px; text-align:center;">Multi-Factor Verification</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">
              Enter the 6-digit verification code for <strong>${pendingEmail}</strong>.<br />
              <span class="text-mono">(Demo code: <strong>482910</strong>)</span>
            </p>
            <div class="form-group">
              <label class="form-label">Verification Code <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="mfa-code" value="482910" maxlength="6" required style="text-align:center; font-size:16px; letter-spacing:4px;" />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-bottom:10px;">
              ${icons.get('shieldCheck')} Verify & Open Dashboard
            </button>
            <button type="button" id="btn-back-login" class="btn btn-secondary" style="width:100%;">Back to Sign In</button>
          </form>
        `;
      }

      if (authStep === 'forgot') {
        return `
          <form id="form-forgot">
            <h2 style="font-size:16px; font-weight:600; margin-bottom:6px; text-align:center;">Password Recovery</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">
              Enter your authorized institutional email to receive a simulated recovery code.
            </p>
            <div class="form-group">
              <label class="form-label">Institutional Email <span class="required">*</span></label>
              <input type="email" class="form-control" id="forgot-email" value="${pendingEmail}" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-bottom:10px;">Send Recovery Code</button>
            <button type="button" id="btn-back-login" class="btn btn-secondary" style="width:100%;">Back to Sign In</button>
          </form>
        `;
      }

      if (authStep === 'forgot_reset') {
        return `
          <form id="form-forgot-reset">
            <h2 style="font-size:16px; font-weight:600; margin-bottom:6px; text-align:center;">Set New Password</h2>
            <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">
              Demo Recovery Code: <strong class="text-mono">739204</strong>
            </p>
            <div class="form-group">
              <label class="form-label">Recovery Code <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="reset-code" value="739204" required />
            </div>
            <div class="form-group">
              <label class="form-label">New Password (min 8 characters) <span class="required">*</span></label>
              <input type="password" class="form-control" id="reset-new-pwd" required />
            </div>
            <div class="form-group">
              <label class="form-label">Confirm Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="reset-confirm-pwd" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-bottom:10px;">Update Password</button>
            <button type="button" id="btn-back-login" class="btn btn-secondary" style="width:100%;">Cancel</button>
          </form>
        `;
      }

      // Invitation-based / approval-based onboarding only
      return `
        <form id="form-invite">
          <h2 style="font-size:16px; font-weight:600; margin-bottom:6px; text-align:center;">Institutional Invitation Onboarding</h2>
          <p style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:16px;">
            Public self-registration is disabled for Facility Administrators. Enter your hospital-issued invitation token for approval.
          </p>
          <div class="form-group">
            <label class="form-label">Invitation Token <span class="required">*</span></label>
            <input type="text" class="form-control text-mono" id="invite-token" placeholder="e.g. INV-SJMC-2026-884" required />
          </div>
          <div class="form-group">
            <label class="form-label">Institutional Email <span class="required">*</span></label>
            <input type="email" class="form-control" id="invite-email" placeholder="name@stjude-health.org" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-bottom:10px;">Submit for Institutional Verification</button>
          <button type="button" id="btn-back-login" class="btn btn-secondary" style="width:100%;">Back to Sign In</button>
        </form>
      `;
    }

    function completeSignIn() {
      const store = window.MedoraStore;
      store.update(s => {
        s.auth.isAuthenticated = true;
        s.auth.mfaVerified = true;
        store.addAuditLog('Login History', 'Authentication', 'Success', 'Facility Administrator signed in (simulated MFA).');
      });
      window.location.hash = '#/dashboard';
    }

    function attachEvents() {
      const toggleBtn = document.getElementById('btn-toggle-pwd');
      const pwdInput = document.getElementById('auth-password');
      if (toggleBtn && pwdInput) {
        toggleBtn.addEventListener('click', () => {
          const isPwd = pwdInput.type === 'password';
          pwdInput.type = isPwd ? 'text' : 'password';
          toggleBtn.innerHTML = icons.get(isPwd ? 'eyeOff' : 'eye');
        });
      }

      const demoBtn = document.getElementById('btn-demo-signin');
      if (demoBtn) {
        demoBtn.addEventListener('click', () => {
          completeSignIn();
        });
      }

      const loginForm = document.getElementById('form-admin-login');
      if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
          e.preventDefault();
          errorMsg = '';
          infoMsg = '';
          const uid = document.getElementById('auth-userid').value.trim();
          const pwd = document.getElementById('auth-password').value;
          if (!uid || pwd.length < 6) {
            errorMsg = 'Please enter a valid authorized User ID/Email and password (at least 6 characters).';
            updateView();
            return;
          }
          pendingEmail = uid;
          const mfaEnabled = window.MedoraStore.getState().adminProfile.mfaEnabled;
          if (mfaEnabled) {
            authStep = 'mfa';
            updateView();
          } else {
            completeSignIn();
          }
        });
      }

      const mfaForm = document.getElementById('form-mfa');
      if (mfaForm) {
        mfaForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const code = document.getElementById('mfa-code').value.trim();
          if (code !== '482910') {
            errorMsg = 'Invalid MFA code. Use demonstration code 482910.';
            updateView();
            return;
          }
          completeSignIn();
        });
      }

      const forgotLink = document.getElementById('link-forgot');
      if (forgotLink) {
        forgotLink.addEventListener('click', () => {
          errorMsg = ''; infoMsg = ''; authStep = 'forgot'; updateView();
        });
      }

      const inviteLink = document.getElementById('link-invite');
      if (inviteLink) {
        inviteLink.addEventListener('click', () => {
          errorMsg = ''; infoMsg = ''; authStep = 'invite'; updateView();
        });
      }

      const backBtn = document.getElementById('btn-back-login');
      if (backBtn) {
        backBtn.addEventListener('click', () => {
          errorMsg = ''; infoMsg = ''; authStep = 'login'; updateView();
        });
      }

      const forgotForm = document.getElementById('form-forgot');
      if (forgotForm) {
        forgotForm.addEventListener('submit', (e) => {
          e.preventDefault();
          pendingEmail = document.getElementById('forgot-email').value.trim();
          errorMsg = '';
          infoMsg = `Simulated recovery code sent to ${pendingEmail}.`;
          authStep = 'forgot_reset';
          updateView();
        });
      }

      const resetForm = document.getElementById('form-forgot-reset');
      if (resetForm) {
        resetForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const code = document.getElementById('reset-code').value.trim();
          const p1 = document.getElementById('reset-new-pwd').value;
          const p2 = document.getElementById('reset-confirm-pwd').value;
          if (code !== '739204') {
            errorMsg = 'Invalid recovery code (demo code: 739204).';
            updateView();
            return;
          }
          if (p1.length < 8 || p1 !== p2) {
            errorMsg = 'Password must be at least 8 characters and match confirmation.';
            updateView();
            return;
          }
          errorMsg = '';
          infoMsg = 'Demonstration password updated. Please sign in.';
          authStep = 'login';
          updateView();
        });
      }

      const inviteForm = document.getElementById('form-invite');
      if (inviteForm) {
        inviteForm.addEventListener('submit', (e) => {
          e.preventDefault();
          errorMsg = '';
          infoMsg = 'Invitation token submitted for institutional approval. You will be notified once activated.';
          authStep = 'login';
          updateView();
        });
      }
    }

    updateView();
  }

  return { render };
})();
