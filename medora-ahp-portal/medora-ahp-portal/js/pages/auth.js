/**
 * MEDORA AHP PORTAL — AUTHENTICATION (AHP-P1-001)
 * Simulated frontend auth with Login, Show/Hide Password, Remember Me,
 * Forgot Password, OTP Verification, Reset Password, and Change Password.
 * No public self-registration.
 */

window.MedoraAuthPage = (function() {
  'use strict';

  let resetTargetIdentifier = '';
  let generatedOtp = '';

  function render(root) {
    renderLogin(root);
  }

  function renderLogin(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          <div class="auth-header">
            <div class="auth-logo-wrap" style="gap:10px;"><div class="sidebar-m-mark" style="background:#171717;color:#FFFFFF;width:38px;height:38px;font-size:20px;">M</div><div style="text-align:left;line-height:1.1;"><div style="font-size:18px;font-weight:800;letter-spacing:0.08em;color:#171717;">MEDORA</div><div style="font-size:9.5px;font-weight:600;letter-spacing:0.08em;color:#525252;">ALLIED HEALTH PORTAL</div></div></div>
            <h1 class="auth-title">MEDORA AHP Portal</h1>
            <div class="auth-subtitle">Allied Health Professional Clinical Sign-In</div>
          </div>

          <div class="auth-demo-box">
            <div class="auth-demo-badge">Simulated Demo Credentials (All Disciplines)</div>
            <div style="font-size:11.5px; color:var(--text-primary); line-height:1.5;">
              Password: <strong>AhpPortal2026!</strong><br/>
              <span style="font-family:monospace;">AHP-PT-1042</span> (Physiotherapy) ·
              <span style="font-family:monospace;">AHP-PSY-2018</span> (Psychology)<br/>
              <span style="font-family:monospace;">AHP-SLP-3055</span> (Speech Therapy) ·
              <span style="font-family:monospace;">AHP-DT-4091</span> (Dietitian)<br/>
              <span style="font-family:monospace;">AHP-OT-5024</span> (Occupational Therapy)
            </div>
          </div>

          <form id="ahp-login-form" novalidate>
            <div class="form-group" id="grp-login-id">
              <label class="form-label">Registered Email or Professional ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="login-identifier" value="AHP-PT-1042" placeholder="e.g., AHP-PT-1042 or email@stjude-health.org" />
              <div class="form-error-msg">Enter a valid Professional ID or registered email.</div>
            </div>

            <div class="form-group" id="grp-login-pw">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                <label class="form-label" style="margin:0;">Password <span class="required">*</span></label>
                <a href="javascript:void(0)" id="link-forgot-pw" style="font-size:11.5px; color:var(--facility-primary); font-weight:500;">Forgot Password?</a>
              </div>
              <div style="position:relative;">
                <input type="password" class="form-control" id="login-password" value="AhpPortal2026!" placeholder="Enter password" style="padding-right:38px;" />
                <button type="button" id="btn-toggle-pw" title="Show/Hide Password" style="position:absolute; right:9px; top:50%; transform:translateY(-50%); color:var(--text-muted); width:22px; height:22px; display:flex; align-items:center; justify-content:center;">
                  ${MedoraComponents.getIcon('eye')}
                </button>
              </div>
              <div class="form-error-msg" id="login-pw-err">Invalid credentials.</div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="login-remember" checked />
                <span>Remember Me</span>
              </label>
              <span style="font-size:11px; color:var(--text-muted);">Authorized staff only</span>
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full">Sign In</button>
          </form>

          <div class="auth-security-note">
            Prototype simulation only: authentication, OTP, and session state use client-side storage until connected to the MEDORA backend.
          </div>
        </div>
      </div>
    `;

    const pwInput = document.getElementById('login-password');
    document.getElementById('btn-toggle-pw').onclick = () => {
      pwInput.type = pwInput.type === 'password' ? 'text' : 'password';
    };
    document.getElementById('link-forgot-pw').onclick = () => renderForgotPassword(root);

    document.getElementById('ahp-login-form').onsubmit = (e) => {
      e.preventDefault();
      const id = document.getElementById('login-identifier').value.trim();
      const pw = pwInput.value;
      const rem = document.getElementById('login-remember').checked;

      document.getElementById('grp-login-id').classList.remove('has-error');
      document.getElementById('grp-login-pw').classList.remove('has-error');

      if (!id) {
        document.getElementById('grp-login-id').classList.add('has-error');
        return;
      }
      const res = MedoraStore.login(id, pw, rem);
      if (!res.ok) {
        document.getElementById('login-pw-err').textContent = res.message;
        document.getElementById('grp-login-pw').classList.add('has-error');
        return;
      }
      MedoraComponents.showToast(`Signed in as ${res.user.fullName} (${res.user.discipline}).`, 'success');
      window.location.hash = '#dashboard';
      MedoraApp.renderShell();
    };
  }

  function renderForgotPassword(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          <div class="auth-header">
            <div class="auth-logo-wrap" style="gap:10px;"><div class="sidebar-m-mark" style="background:#171717;color:#FFFFFF;width:36px;height:36px;font-size:18px;">M</div><div style="text-align:left;line-height:1.1;"><div style="font-size:17px;font-weight:800;letter-spacing:0.08em;color:#171717;">MEDORA</div><div style="font-size:9px;font-weight:600;letter-spacing:0.08em;color:#525252;">ALLIED HEALTH PORTAL</div></div></div>
            <h1 class="auth-title">Forgot Password</h1>
            <div class="auth-subtitle">Enter your registered email or Professional ID to receive a simulated OTP.</div>
          </div>
          <form id="forgot-form">
            <div class="form-group">
              <label class="form-label">Registered Email or Professional ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="forgot-id" value="AHP-PT-1042" required />
            </div>
            <button type="submit" class="btn btn-primary btn-lg w-full" style="margin-bottom:10px;">Send Verification OTP</button>
            <button type="button" class="btn btn-secondary w-full" id="btn-back-login">Back to Login</button>
          </form>
        </div>
      </div>
    `;
    document.getElementById('btn-back-login').onclick = () => renderLogin(root);
    document.getElementById('forgot-form').onsubmit = (e) => {
      e.preventDefault();
      const id = document.getElementById('forgot-id').value.trim();
      const found = MedoraStore.findUserByIdentifier(id);
      if (!found) {
        MedoraComponents.showToast('No matching authorized account found.', 'error');
        return;
      }
      resetTargetIdentifier = id;
      generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
      MedoraComponents.showToast(`Simulated OTP sent: ${generatedOtp}`, 'info');
      renderOtp(root);
    };
  }

  function renderOtp(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          <div class="auth-header">
            <div class="auth-logo-wrap" style="gap:10px;"><div class="sidebar-m-mark" style="background:#171717;color:#FFFFFF;width:36px;height:36px;font-size:18px;">M</div><div style="text-align:left;line-height:1.1;"><div style="font-size:17px;font-weight:800;letter-spacing:0.08em;color:#171717;">MEDORA</div><div style="font-size:9px;font-weight:600;letter-spacing:0.08em;color:#525252;">ALLIED HEALTH PORTAL</div></div></div>
            <h1 class="auth-title">OTP Verification</h1>
            <div class="auth-subtitle">Enter the 6-digit verification code sent for ${MedoraComponents.esc(resetTargetIdentifier)}.</div>
          </div>
          <div class="auth-demo-box">
            <div class="auth-demo-badge">Simulated Prototype OTP: <strong>${generatedOtp}</strong></div>
          </div>
          <form id="otp-form">
            <div class="form-group">
              <label class="form-label">6-Digit OTP <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="otp-input" maxlength="6" placeholder="Enter 6-digit code" required />
            </div>
            <button type="submit" class="btn btn-primary btn-lg w-full" style="margin-bottom:10px;">Verify OTP</button>
            <button type="button" class="btn btn-secondary w-full" id="btn-back-forgot">Back</button>
          </form>
        </div>
      </div>
    `;
    document.getElementById('btn-back-forgot').onclick = () => renderForgotPassword(root);
    document.getElementById('otp-form').onsubmit = (e) => {
      e.preventDefault();
      if (document.getElementById('otp-input').value.trim() !== generatedOtp) {
        MedoraComponents.showToast('Incorrect OTP code. Please try again.', 'error');
        return;
      }
      renderResetPassword(root);
    };
  }

  function renderResetPassword(root) {
    root.innerHTML = `
      <div id="auth-root">
        <div class="auth-wrapper">
          <div class="auth-header">
            <div class="auth-logo-wrap" style="gap:10px;"><div class="sidebar-m-mark" style="background:#171717;color:#FFFFFF;width:36px;height:36px;font-size:18px;">M</div><div style="text-align:left;line-height:1.1;"><div style="font-size:17px;font-weight:800;letter-spacing:0.08em;color:#171717;">MEDORA</div><div style="font-size:9px;font-weight:600;letter-spacing:0.08em;color:#525252;">ALLIED HEALTH PORTAL</div></div></div>
            <h1 class="auth-title">Reset Password</h1>
            <div class="auth-subtitle">Create a new password for ${MedoraComponents.esc(resetTargetIdentifier)}.</div>
          </div>
          <form id="reset-pw-form">
            <div class="form-group">
              <label class="form-label">New Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="new-pw-1" placeholder="Minimum 8 characters" required />
            </div>
            <div class="form-group">
              <label class="form-label">Confirm New Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="new-pw-2" placeholder="Re-enter new password" required />
            </div>
            <button type="submit" class="btn btn-primary btn-lg w-full">Save New Password</button>
          </form>
        </div>
      </div>
    `;
    document.getElementById('reset-pw-form').onsubmit = (e) => {
      e.preventDefault();
      const p1 = document.getElementById('new-pw-1').value;
      const p2 = document.getElementById('new-pw-2').value;
      if (p1.length < 8) { MedoraComponents.showToast('Password must be at least 8 characters.', 'error'); return; }
      if (p1 !== p2) { MedoraComponents.showToast('Passwords do not match.', 'error'); return; }
      MedoraStore.resetPassword(resetTargetIdentifier, p1);
      MedoraComponents.showToast('Password reset successful. Please sign in.', 'success');
      renderLogin(root);
    };
  }

  function openChangePasswordModal() {
    MedoraComponents.showModal({
      title: 'Change Password',
      size: 'sm',
      body: `
        <form id="modal-chg-pw-form">
          <div class="form-group">
            <label class="form-label">Current Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="chg-cur" required />
          </div>
          <div class="form-group">
            <label class="form-label">New Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="chg-new" placeholder="Minimum 8 characters" required />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm New Password <span class="required">*</span></label>
            <input type="password" class="form-control" id="chg-cnf" required />
          </div>
        </form>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-chg-pw">Save Changes</button>
      `
    });
    document.getElementById('btn-save-chg-pw').onclick = () => {
      const cur = document.getElementById('chg-cur').value;
      const nw = document.getElementById('chg-new').value;
      const cn = document.getElementById('chg-cnf').value;
      if (nw !== cn) { MedoraComponents.showToast('New passwords do not match.', 'error'); return; }
      const res = MedoraStore.changePassword(cur, nw);
      if (!res.ok) { MedoraComponents.showToast(res.message, 'error'); return; }
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Password updated (simulated local storage).', 'success');
    };
  }

  return { render, openChangePasswordModal };
})();
