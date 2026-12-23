/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — AUTHENTICATION (CQO-P1-001)
 * Privileged compliance role: no unrestricted public registration.
 * Supports Sign In, Show/Hide Password, Remember Me, Forgot Password, and simulated OTP/MFA Verification.
 */
window.MedoraAuthPage = (function() {
  'use strict';

  function render(container, onAuthenticated) {
    const I = window.MedoraIcons;
    const S = window.MedoraStore;
    let step = 'login'; // 'login' | 'mfa' | 'forgot' | 'forgot_otp' | 'forgot_reset'
    let errorMsg = '';
    let infoMsg = '';
    let resetTarget = 'grace.owusu@stjude-health.org';

    function draw() {
      container.innerHTML = `
        <div id="auth-root">
          <div class="auth-wrapper">
            <div class="auth-header">
              <div class="auth-logo-badge">${I.get('brand')}</div>
              <div class="auth-title">MEDORA</div>
              <div class="auth-subtitle">Compliance &amp; Quality Officer Portal</div>
            </div>

            ${errorMsg ? `<div style="background:var(--critical-bg); color:var(--critical-text); padding:9px 12px; border-radius:6px; font-size:12px; margin-bottom:14px;">${window.MedoraComponents.esc(errorMsg)}</div>` : ''}
            ${infoMsg ? `<div style="background:var(--mint-bg); color:var(--mint-text); padding:9px 12px; border-radius:6px; font-size:12px; margin-bottom:14px;">${window.MedoraComponents.esc(infoMsg)}</div>` : ''}

            ${renderStep()}

            <div class="auth-security-note">
              Privileged Compliance Governance Access · Simulated Frontend Authentication<br />
              Public registration is disabled for Compliance &amp; Quality Officer accounts.
            </div>
          </div>
        </div>
      `;
      bindEvents();
    }

    function renderStep() {
      if (step === 'login') {
        return `
          <div class="auth-demo-banner">
            <strong>Authorized Demonstration Account</strong>
            <span>Officer: <strong>Grace Owusu</strong> (<span class="text-mono">MED-CQO-001</span>)<br/>Email: <span class="text-mono">grace.owusu@stjude-health.org</span> · Password: <span class="text-mono">MedoraCQO#2026</span></span>
          </div>
          <form id="cqo-login-form">
            <div class="form-group">
              <label class="form-label">Email or MEDORA Officer ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="login-user" value="grace.owusu@stjude-health.org" placeholder="MED-CQO-001 or institutional email" required />
            </div>
            <div class="form-group">
              <label class="form-label">Password <span class="required">*</span></label>
              <div style="position:relative;">
                <input type="password" class="form-control" id="login-pwd" value="MedoraCQO#2026" style="padding-right:38px;" required />
                <button type="button" id="toggle-pwd-btn" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); color:var(--text-secondary); display:flex;" title="Show/Hide Password">
                  ${I.get('eye')}
                </button>
              </div>
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="login-remember" checked />
                <span>Remember Me</span>
              </label>
              <a href="javascript:void(0)" id="link-forgot-pwd" style="color:var(--text-primary); font-weight:500; text-decoration:underline;">Forgot Password?</a>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; height:38px;">
              ${I.get('lock')} Sign In
            </button>
          </form>
        `;
      }

      if (step === 'mfa') {
        return `
          <form id="cqo-mfa-form">
            <h2 style="margin-bottom:6px; text-align:center;">MFA / OTP Verification</h2>
            <p class="text-sub" style="text-align:center; margin-bottom:16px;">
              Enter the 6-digit simulated verification code sent to your MEDORA authenticator (Demo code: <strong>482910</strong>).
            </p>
            <div class="form-group">
              <label class="form-label">6-Digit OTP Code <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="mfa-code" value="482910" maxlength="6" placeholder="Enter 6-digit OTP" required style="text-align:center; font-size:16px; letter-spacing:4px;" />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; height:38px; margin-bottom:8px;">
              ${I.get('check')} Verify &amp; Enter Dashboard
            </button>
            <button type="button" class="btn btn-secondary" id="btn-back-login" style="width:100%;">
              Back to Sign In
            </button>
          </form>
        `;
      }

      if (step === 'forgot') {
        return `
          <form id="cqo-forgot-form">
            <h2 style="margin-bottom:6px;">Reset Password</h2>
            <p class="text-sub" style="margin-bottom:14px;">Enter your institutional email or MEDORA Officer ID to receive a simulated OTP.</p>
            <div class="form-group">
              <label class="form-label">Institutional Email or Officer ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="forgot-email" value="${window.MedoraComponents.esc(resetTarget)}" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-bottom:8px;">Send Simulated OTP</button>
            <button type="button" class="btn btn-secondary" id="btn-back-login" style="width:100%;">Cancel</button>
          </form>
        `;
      }

      if (step === 'forgot_otp') {
        return `
          <form id="cqo-forgot-otp-form">
            <h2 style="margin-bottom:6px;">Verify Reset OTP</h2>
            <p class="text-sub" style="margin-bottom:14px;">Enter the simulated OTP sent to ${window.MedoraComponents.esc(resetTarget)} (Demo code: <strong>482910</strong>).</p>
            <div class="form-group">
              <label class="form-label">OTP Code <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="forgot-otp-val" value="482910" maxlength="6" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-bottom:8px;">Verify OTP</button>
            <button type="button" class="btn btn-secondary" id="btn-back-login" style="width:100%;">Cancel</button>
          </form>
        `;
      }

      return `
        <form id="cqo-forgot-reset-form">
          <h2 style="margin-bottom:6px;">Set New Password</h2>
          <p class="text-sub" style="margin-bottom:14px;">Create a new password (minimum 8 characters).</p>
          <div class="form-group">
            <label class="form-label">New Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="reset-new-pwd" required />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="reset-confirm-pwd" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%; margin-bottom:8px;">Update Password</button>
          <button type="button" class="btn btn-secondary" id="btn-back-login" style="width:100%;">Cancel</button>
        </form>
      `;
    }

    function bindEvents() {
      const loginForm = container.querySelector('#cqo-login-form');
      if (loginForm) {
        const pwdInput = container.querySelector('#login-pwd');
        const toggleBtn = container.querySelector('#toggle-pwd-btn');
        toggleBtn.onclick = () => {
          const isPwd = pwdInput.type === 'password';
          pwdInput.type = isPwd ? 'text' : 'password';
          toggleBtn.innerHTML = I.get(isPwd ? 'eyeOff' : 'eye');
        };
        container.querySelector('#link-forgot-pwd').onclick = () => {
          errorMsg = ''; infoMsg = ''; step = 'forgot'; draw();
        };
        loginForm.onsubmit = (e) => {
          e.preventDefault();
          errorMsg = ''; infoMsg = '';
          const u = container.querySelector('#login-user').value;
          const p = pwdInput.value;
          const rem = container.querySelector('#login-remember').checked;
          const res = S.login(u, p, rem);
          if (!res.ok) {
            errorMsg = res.error;
            draw();
            return;
          }
          step = 'mfa';
          draw();
        };
      }

      const mfaForm = container.querySelector('#cqo-mfa-form');
      if (mfaForm) {
        mfaForm.onsubmit = (e) => {
          e.preventDefault();
          const code = container.querySelector('#mfa-code').value.trim();
          if (!/^\d{6}$/.test(code)) {
            errorMsg = 'Please enter a valid 6-digit OTP code.';
            draw();
            return;
          }
          S.completeMfaLogin();
          if (typeof onAuthenticated === 'function') onAuthenticated();
        };
      }

      const forgotForm = container.querySelector('#cqo-forgot-form');
      if (forgotForm) {
        forgotForm.onsubmit = (e) => {
          e.preventDefault();
          resetTarget = container.querySelector('#forgot-email').value.trim();
          if (!resetTarget) { errorMsg = 'Email or Officer ID is required.'; draw(); return; }
          errorMsg = ''; infoMsg = 'Simulated OTP dispatched.'; step = 'forgot_otp'; draw();
        };
      }

      const forgotOtpForm = container.querySelector('#cqo-forgot-otp-form');
      if (forgotOtpForm) {
        forgotOtpForm.onsubmit = (e) => {
          e.preventDefault();
          const code = container.querySelector('#forgot-otp-val').value.trim();
          if (!/^\d{6}$/.test(code)) { errorMsg = 'Enter a 6-digit OTP code.'; draw(); return; }
          errorMsg = ''; infoMsg = ''; step = 'forgot_reset'; draw();
        };
      }

      const forgotResetForm = container.querySelector('#cqo-forgot-reset-form');
      if (forgotResetForm) {
        forgotResetForm.onsubmit = (e) => {
          e.preventDefault();
          const p1 = container.querySelector('#reset-new-pwd').value;
          const p2 = container.querySelector('#reset-confirm-pwd').value;
          if (p1.length < 8) { errorMsg = 'Password must be at least 8 characters.'; draw(); return; }
          if (p1 !== p2) { errorMsg = 'Passwords do not match.'; draw(); return; }
          const st = S.getState();
          st.auth.passwordHash = p1;
          S.save();
          errorMsg = ''; infoMsg = 'Password updated. Please sign in with your new password.'; step = 'login'; draw();
        };
      }

      const backBtn = container.querySelector('#btn-back-login');
      if (backBtn) {
        backBtn.onclick = () => { errorMsg = ''; infoMsg = ''; step = 'login'; draw(); };
      }
    }

    draw();
  }

  function openChangePasswordModal() {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    C.showModal({
      title: 'Change Password',
      size: 'sm',
      bodyHtml: `
        <form id="modal-change-pwd-form">
          <div class="form-group">
            <label class="form-label">Current Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="cp-current" required />
          </div>
          <div class="form-group">
            <label class="form-label">New Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="cp-new" required />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm New Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="cp-confirm" required />
          </div>
          <div id="cp-error" style="color:var(--critical); font-size:12px;"></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="cp-submit">Update Password</button>
      `,
      onOpen: (modal) => {
        modal.querySelector('#cp-submit').onclick = () => {
          const cur = modal.querySelector('#cp-current').value;
          const nw = modal.querySelector('#cp-new').value;
          const cf = modal.querySelector('#cp-confirm').value;
          const errEl = modal.querySelector('#cp-error');
          if (nw !== cf) { errEl.textContent = 'New passwords do not match.'; return; }
          const res = S.changePassword(cur, nw);
          if (!res.ok) { errEl.textContent = res.error; return; }
          C.closeModal();
          C.showToast('Password updated successfully.', 'success');
        };
      }
    });
  }

  return { render, openChangePasswordModal };
})();
