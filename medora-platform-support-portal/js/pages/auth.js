/**
 * MEDORA PLATFORM SUPPORT PANEL — AUTHENTICATION MODULE (PSUP-P1-001)
 * Simulated Login, Mandatory MFA Verification, and Password Recovery Flow.
 * Public sign-up is intentionally omitted for privileged Platform Support accounts.
 */

window.AuthPage = (function() {
  'use strict';

  const DEMO_ID = 'MED-PSUP-001';
  const DEMO_EMAIL = 'alex.morgan@medora-platform.org';
  const DEMO_PASS = 'Support2026!';
  const DEMO_MFA = '482910';

  function render(root, mode = 'login') {
    if (!root) return;
    if (mode === 'mfa') {
      renderMfaStep(root);
    } else if (mode === 'forgot') {
      renderForgotStep1(root);
    } else {
      renderLoginStep(root);
    }
  }

  function brandHeaderHtml(title, subtitle) {
    return `
      <div class="auth-header">
        <div style="display:inline-flex; align-items:center; gap:10px; background:#222222; padding:8px 14px; border-radius:10px; margin-bottom:14px;">
          <div class="brand-badge">${MedoraComponents.getIcon('brand')}</div>
          <div class="brand-info" style="text-align:left;">
            <span class="brand-name">MEDORA</span>
            <span class="brand-sub">PLATFORM SUPPORT</span>
          </div>
        </div>
        <h1 class="auth-title">${title}</h1>
        <div class="auth-subtitle">${subtitle}</div>
      </div>
    `;
  }

  function renderLoginStep(root) {
    const remembered = localStorage.getItem('medora_psup_remember_id') || DEMO_ID;
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          ${brandHeaderHtml('Platform Support Panel', 'Privileged Technical Support Sign-In (Simulated Auth)')}

          <div class="auth-demo-box">
            <div class="semibold" style="margin-bottom:4px;">Demonstration Credentials (Simulated)</div>
            <div class="text-mono" style="font-size:11.5px; line-height:1.6;">
              Staff ID: <strong>${DEMO_ID}</strong> or <strong>${DEMO_EMAIL}</strong><br/>
              Password: <strong>${DEMO_PASS}</strong> · MFA Code: <strong>${DEMO_MFA}</strong>
            </div>
          </div>

          <form id="psup-login-form" novalidate>
            <div class="form-group" id="fg-staff">
              <label class="form-label">Staff ID or Registered Email <span class="required">*</span></label>
              <input type="text" class="form-control" id="login-staff-id" value="${remembered}" placeholder="e.g. MED-PSUP-001" required />
              <div class="form-error-msg">Enter a valid Platform Support Staff ID or email.</div>
            </div>

            <div class="form-group" id="fg-pass">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                <label class="form-label" style="margin:0;">Password <span class="required">*</span></label>
                <a href="javascript:void(0)" id="link-forgot-password" style="font-size:12px; font-weight:600; text-decoration:underline;">Forgot Password?</a>
              </div>
              <div style="position:relative;">
                <input type="password" class="form-control" id="login-password" value="${DEMO_PASS}" placeholder="Enter password" required style="padding-right:38px;" />
                <button type="button" id="toggle-pass-vis" style="position:absolute; right:10px; top:50%; transform:translateY(-50%); background:none; border:none; color:var(--text-secondary);" title="Show/Hide Password">
                  ${MedoraComponents.getIcon('eye')}
                </button>
              </div>
              <div class="form-error-msg">Invalid credentials. Use ${DEMO_ID} / ${DEMO_PASS}.</div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:18px;">
              <label style="display:flex; align-items:center; gap:7px; font-size:12.5px; cursor:pointer;">
                <input type="checkbox" id="login-remember" checked /> Remember Me
              </label>
              <span class="text-sub">MFA Required</span>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; height:40px;">Verify Credentials</button>
          </form>

          <div class="text-sub" style="margin-top:16px; text-align:center; border-top:1px solid var(--border-light); padding-top:12px;">
            Public sign-up is disabled. Platform Support accounts are provisioned by authorized administrators.
          </div>
        </div>
      </div>
    `;

    const passInput = root.querySelector('#login-password');
    const toggleBtn = root.querySelector('#toggle-pass-vis');
    let visible = false;
    toggleBtn.addEventListener('click', () => {
      visible = !visible;
      passInput.type = visible ? 'text' : 'password';
      toggleBtn.innerHTML = MedoraComponents.getIcon(visible ? 'eyeOff' : 'eye');
    });

    root.querySelector('#link-forgot-password').addEventListener('click', () => renderForgotStep1(root));

    root.querySelector('#psup-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const userVal = root.querySelector('#login-staff-id').value.trim();
      const passVal = passInput.value;
      const remember = root.querySelector('#login-remember').checked;

      const validUser = (userVal.toUpperCase() === DEMO_ID || userVal.toLowerCase() === DEMO_EMAIL);
      const validPass = (passVal === DEMO_PASS);

      root.querySelector('#fg-staff').classList.toggle('has-error', !validUser);
      root.querySelector('#fg-pass').classList.toggle('has-error', !validPass);

      if (validUser && validPass) {
        if (remember) {
          localStorage.setItem('medora_psup_remember_id', userVal);
        } else {
          localStorage.removeItem('medora_psup_remember_id');
        }
        renderMfaStep(root);
      }
    });
  }

  function renderMfaStep(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          ${brandHeaderHtml('Mandatory MFA Verification', 'Step 2 of 2 · Simulated Two-Factor Security Check')}

          <div class="security-notice">
            ${MedoraComponents.getIcon('shield')}
            <div>Credentials verified for <strong>Alex Morgan (${DEMO_ID})</strong>. Enter the 6-digit authenticator code (Demo: <strong class="text-mono">${DEMO_MFA}</strong>).</div>
          </div>

          <form id="psup-mfa-form" novalidate>
            <div class="form-group" id="fg-mfa">
              <label class="form-label">6-Digit MFA Verification Code <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="mfa-code" value="${DEMO_MFA}" maxlength="6" placeholder="6-digit code" required />
              <div class="form-error-msg">Enter the 6-digit MFA code (Demo: ${DEMO_MFA}).</div>
            </div>

            <div style="display:flex; gap:10px; margin-top:16px;">
              <button type="button" class="btn btn-secondary" id="mfa-back-btn" style="flex:1; height:40px;">Back</button>
              <button type="submit" class="btn btn-primary" style="flex:2; height:40px;">Complete Sign-In</button>
            </div>
          </form>
        </div>
      </div>
    `;

    root.querySelector('#mfa-back-btn').addEventListener('click', () => renderLoginStep(root));
    root.querySelector('#psup-mfa-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = root.querySelector('#mfa-code').value.trim();
      const valid = /^\d{6}$/.test(code);
      root.querySelector('#fg-mfa').classList.toggle('has-error', !valid);
      if (valid) {
        MedoraStore.setAuthenticated(true);
        MedoraApp.onAuthSuccess();
      }
    });
  }

  function renderForgotStep1(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          ${brandHeaderHtml('Password Recovery', 'Step 1 of 3 · Identity Verification (Simulated)')}

          <form id="forgot-step1-form" novalidate>
            <div class="form-group" id="fg-rec-id">
              <label class="form-label">Staff ID or Registered Email <span class="required">*</span></label>
              <input type="text" class="form-control" id="rec-staff-id" value="${DEMO_ID}" required />
              <div class="form-error-msg">Enter a valid Staff ID or registered email.</div>
            </div>
            <div class="form-group" id="fg-rec-dept">
              <label class="form-label">Department Verification <span class="required">*</span></label>
              <input type="text" class="form-control" id="rec-dept" value="Platform Support" required />
            </div>
            <div style="display:flex; gap:10px; margin-top:16px;">
              <button type="button" class="btn btn-secondary" id="rec-cancel-1" style="flex:1;">Back to Login</button>
              <button type="submit" class="btn btn-primary" style="flex:2;">Send Recovery OTP</button>
            </div>
          </form>
        </div>
      </div>
    `;
    root.querySelector('#rec-cancel-1').addEventListener('click', () => renderLoginStep(root));
    root.querySelector('#forgot-step1-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = root.querySelector('#rec-staff-id').value.trim();
      if (!val) {
        root.querySelector('#fg-rec-id').classList.add('has-error');
        return;
      }
      renderForgotStep2(root, val);
    });
  }

  function renderForgotStep2(root, staffVal) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          ${brandHeaderHtml('OTP Verification', `Step 2 of 3 · Simulated OTP sent for ${staffVal}`)}

          <div class="auth-demo-box">
            Simulated Recovery OTP: <strong class="text-mono">739204</strong>
          </div>

          <form id="forgot-step2-form" novalidate>
            <div class="form-group" id="fg-rec-otp">
              <label class="form-label">6-Digit Recovery OTP <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="rec-otp" value="739204" maxlength="6" required />
              <div class="form-error-msg">Enter a valid 6-digit OTP.</div>
            </div>
            <div style="display:flex; gap:10px; margin-top:16px;">
              <button type="button" class="btn btn-secondary" id="rec-back-2" style="flex:1;">Back</button>
              <button type="submit" class="btn btn-primary" style="flex:2;">Verify OTP</button>
            </div>
          </form>
        </div>
      </div>
    `;
    root.querySelector('#rec-back-2').addEventListener('click', () => renderForgotStep1(root));
    root.querySelector('#forgot-step2-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const otp = root.querySelector('#rec-otp').value.trim();
      if (!/^\d{6}$/.test(otp)) {
        root.querySelector('#fg-rec-otp').classList.add('has-error');
        return;
      }
      renderForgotStep3(root);
    });
  }

  function renderForgotStep3(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          ${brandHeaderHtml('Reset Password', 'Step 3 of 3 · Simulated Credential Reset')}

          <form id="forgot-step3-form" novalidate>
            <div class="form-group">
              <label class="form-label">New Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="rec-new-pass" value="Support2026!" required />
            </div>
            <div class="form-group" id="fg-rec-confirm">
              <label class="form-label">Confirm New Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="rec-confirm-pass" value="Support2026!" required />
              <div class="form-error-msg">Passwords must match and be at least 8 characters.</div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; height:40px;">Reset Password &amp; Return to Login</button>
          </form>
        </div>
      </div>
    `;
    root.querySelector('#forgot-step3-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const p1 = root.querySelector('#rec-new-pass').value;
      const p2 = root.querySelector('#rec-confirm-pass').value;
      if (p1.length < 8 || p1 !== p2) {
        root.querySelector('#fg-rec-confirm').classList.add('has-error');
        return;
      }
      MedoraComponents.showToast('Password reset completed (Simulated). Please sign in.');
      renderLoginStep(root);
    });
  }

  return { render };
})();
