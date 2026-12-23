/**
 * AUTH.JS — EXECU-P1-001: Login, Logout, Forgot Password, OTP/MFA, Session Expiry & Change Password
 * Prototype client-side authentication using SessionStorage.
 * Clearly identified as simulated identity provider when no backend IdP is connected.
 */

const Auth = {
  SESSION_KEY: "medora_executive_auth_session",
  REMEMBER_KEY: "medora_exec_remember_identifier",
  SESSION_TTL_MS: 30 * 60 * 1000, // 30 minutes
  OTP_TTL_MS: 120 * 1000, // 2 minutes
  selectedRoleId: "EXEC-001",
  currentView: "login", // login | mfa | forgot
  pendingMfaUser: null,
  otpExpiresAt: 0,
  _otpTimer: null,
  authBanner: null, // { type: "error"|"warning"|"info"|"success", text: "..." }

  init() {
    this.renderDemoRoles();
    const session = this.getSession();
    if (session && session.mfaVerified === true) {
      if (session.expiresAt && Date.now() > session.expiresAt) {
        sessionStorage.removeItem(this.SESSION_KEY);
        this.authBanner = { type: "warning", text: "Your executive session expired due to inactivity. Please sign in again." };
        this.showAuthGate("login");
        return;
      }
      const user = this.findAccountById(session.id);
      if (user) {
        this.enterWorkspace(user, false);
        return;
      }
    }
    sessionStorage.removeItem(this.SESSION_KEY);
    // Check if user attempted direct URL access without session
    const rawHash = (window.location.hash || "").replace(/^#/, "").trim();
    if (rawHash && rawHash !== "login") {
      this.authBanner = {
        type: "error",
        text: `Access Denied: A valid authenticated executive session is required to access "#${rawHash}".`
      };
    }
    this.showAuthGate("login");
  },

  getSession() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  isAuthenticated() {
    const s = this.getSession();
    if (!s || !s.id || s.mfaVerified !== true) return false;
    if (s.expiresAt && Date.now() > s.expiresAt) {
      this.expireSession("Your executive session has expired. Please authenticate again.");
      return false;
    }
    return Boolean(this.findAccountById(s.id));
  },

  findAccountById(id) {
    const list = (DataStore.get().accounts || []);
    return list.find(a => a.id === id) || null;
  },

  getCurrentUser() {
    const s = this.getSession();
    if (s && s.mfaVerified === true && (!s.expiresAt || Date.now() <= s.expiresAt)) {
      return this.findAccountById(s.id) || null;
    }
    return null;
  },

  verifyCredentials(identifier, password) {
    const idInput = String(identifier || "").trim().toLowerCase();
    const passInput = String(password || "");
    const accounts = DataStore.get().accounts || [];
    const user = accounts.find(a =>
      a.id.toLowerCase() === idInput ||
      a.email.toLowerCase() === idInput ||
      a.username.toLowerCase() === idInput
    );
    if (!user || user.demoPass !== passInput) {
      return { ok: false, error: "Invalid account ID, email, or password." };
    }
    this.pendingMfaUser = user;
    this.otpExpiresAt = Date.now() + this.OTP_TTL_MS;
    return { ok: true, mfaRequired: true, user };
  },

  verifyMfaOtp(otpCode) {
    const otp = String(otpCode || "").trim();
    const user = this.pendingMfaUser;
    if (!user) {
      return { ok: false, error: "No active MFA challenge. Please sign in again." };
    }
    if (this.otpExpiresAt && Date.now() > this.otpExpiresAt) {
      return { ok: false, expired: true, error: "OTP verification code has expired. Click 'Resend OTP' to issue a new code." };
    }
    if (otp !== user.demoOtp) {
      return { ok: false, error: "Incorrect 6-digit OTP verification code." };
    }
    this.pendingMfaUser = null;
    this.stopOtpTimer();
    const now = Date.now();
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({
      id: user.id,
      role: user.role,
      mfaVerified: true,
      signedInAt: new Date(now).toISOString(),
      expiresAt: now + this.SESSION_TTL_MS
    }));
    return { ok: true, user };
  },

  resendOtp() {
    if (!this.pendingMfaUser) return;
    this.otpExpiresAt = Date.now() + this.OTP_TTL_MS;
    this.renderAuthCard();
    const fb = document.getElementById("mfaFeedbackBox");
    if (fb) {
      fb.textContent = `New demo OTP issued (${this.pendingMfaUser.demoOtp}). Valid for 120 seconds.`;
      fb.classList.remove("hidden");
    }
  },

  simulateExpiredOtp() {
    if (!this.pendingMfaUser) return;
    this.otpExpiresAt = Date.now() - 1000;
    this.updateOtpCountdownText();
    const errBox = document.getElementById("mfaErrorBox");
    if (errBox) {
      errBox.textContent = "Simulated OTP expiry triggered. Submitting now will be rejected until you Resend OTP.";
      errBox.classList.remove("hidden");
    }
  },

  expireSession(reason = "Your session has expired. Please sign in again.") {
    const user = this.getCurrentUser();
    if (user) {
      DataStore.logAudit("Authentication", "Session Expired", reason, user.name);
    }
    sessionStorage.removeItem(this.SESSION_KEY);
    this.pendingMfaUser = null;
    this.stopOtpTimer();
    this.authBanner = { type: "warning", text: reason };
    if (window.Navigation && Navigation.resetHistory) Navigation.resetHistory();
    try { window.history.replaceState(null, "", "#login"); } catch (_) {}
    this.showAuthGate("login");
  },

  showAuthGate(view = "login") {
    this.currentView = view;
    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.remove("hidden");
    if (shell) shell.classList.add("hidden");
    this.renderDemoRoles();
    this.renderAuthCard();
    if (window.lucide) lucide.createIcons();
  },

  renderDemoRoles() {
    const container = document.getElementById("demoRoleSelectorList");
    if (!container) return;
    const accounts = DataStore.get().accounts || [];
    container.innerHTML = accounts.map(acc => {
      const active = acc.id === this.selectedRoleId;
      return `
        <button type="button" class="hr-demo-role-btn ${active ? 'active' : ''}" onclick="Auth.selectDemoRole('${acc.id}')">
          <div class="hr-demo-role-left">
            <i data-lucide="shield"></i>
            <div style="min-width:0;">
              <div class="hr-demo-role-name">${DataStore.escapeHtml(acc.role)} &mdash; ${DataStore.escapeHtml(acc.name)}</div>
              <div class="hr-demo-role-creds">${DataStore.escapeHtml(acc.email)} | Pass: ${DataStore.escapeHtml(acc.demoPass)} | OTP: ${DataStore.escapeHtml(acc.demoOtp)}</div>
            </div>
          </div>
          <span class="hr-demo-action-tag">${active ? 'Selected' : 'Select'}</span>
        </button>
      `;
    }).join("");
    if (window.lucide) lucide.createIcons();
  },

  selectDemoRole(id) {
    this.selectedRoleId = id;
    this.currentView = "login";
    this.authBanner = null;
    this.renderDemoRoles();
    this.renderAuthCard();
    if (window.lucide) lucide.createIcons();
  },

  renderAuthBannerHtml() {
    if (!this.authBanner) return "";
    const cls = this.authBanner.type === "error" ? "red" : (this.authBanner.type === "warning" ? "amber" : "info");
    return `<div class="exec-callout ${cls}" id="authStatusBanner" role="alert"><i data-lucide="alert-circle"></i><span>${DataStore.escapeHtml(this.authBanner.text)}</span></div>`;
  },

  renderAuthCard() {
    const card = document.getElementById("authCardContainer");
    if (!card) return;
    this.stopOtpTimer();

    if (this.currentView === "mfa" && this.pendingMfaUser) {
      const u = this.pendingMfaUser;
      card.innerHTML = `
        <h2 class="hr-auth-card-title">MFA &amp; OTP Verification</h2>
        <p class="hr-auth-card-sub">
          Mandatory 2-step verification for <strong>${DataStore.escapeHtml(u.name)}</strong> (${DataStore.escapeHtml(u.role)}).
        </p>
        <div class="exec-callout info" style="margin-bottom:14px;">
          <i data-lucide="info"></i>
          <div>
            <strong>Simulated Identity Flow:</strong> Demo OTP is <code style="font-weight:700;">${DataStore.escapeHtml(u.demoOtp)}</code>.
            <div id="otpCountdownText" style="margin-top:4px; font-weight:600;"></div>
          </div>
        </div>
        <form id="mfaForm" onsubmit="Auth.handleMfaSubmit(event)">
          <div class="hr-auth-field">
            <label for="mfaOtpInput">6-Digit Verification Code (OTP)</label>
            <input type="text" id="mfaOtpInput" class="form-control" maxlength="6" placeholder="Enter 6-digit OTP" autocomplete="one-time-code" required>
          </div>
          <div id="mfaErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
          <div id="mfaFeedbackBox" class="hidden" style="background:#F0FDF4; border:1px solid #BBF7D0; color:#166534; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
          <button type="submit" id="mfaSubmitBtn" class="hr-auth-submit">Verify OTP &amp; Enter Portal</button>
          <div class="hr-auth-row" style="margin-top:12px; margin-bottom:0;">
            <button type="button" id="mfaResendBtn" class="hr-auth-link" onclick="Auth.resendOtp()">Resend OTP</button>
            <button type="button" id="mfaSimExpBtn" class="hr-auth-link" onclick="Auth.simulateExpiredOtp()">Simulate Expired OTP</button>
            <button type="button" class="hr-auth-link" onclick="Auth.showAuthGate('login')">Cancel</button>
          </div>
        </form>
      `;
      this.startOtpTimer();
      if (window.lucide) lucide.createIcons();
      return;
    }

    if (this.currentView === "forgot") {
      const sel = this.findAccountById(this.selectedRoleId) || (DataStore.get().accounts || [])[0];
      card.innerHTML = `
        <h2 class="hr-auth-card-title">Reset Password (Simulated)</h2>
        <p class="hr-auth-card-sub">
          Updates the local prototype password for your account. MFA/OTP remains mandatory on sign-in.
        </p>
        <form id="forgotForm" onsubmit="Auth.handleForgotSubmit(event)">
          <div class="hr-auth-field">
            <label for="forgotIdentifier">Account ID, Username, or Email</label>
            <input type="text" id="forgotIdentifier" class="form-control" value="${DataStore.escapeHtml(sel ? sel.email : '')}" required>
          </div>
          <div class="hr-auth-field">
            <label for="forgotNewPass">New Password (min 8 chars)</label>
            <input type="password" id="forgotNewPass" class="form-control" minlength="8" placeholder="Enter new password" required>
          </div>
          <div id="forgotError" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
          <div id="forgotFeedback" class="hidden" style="background:#F0FDF4; border:1px solid #BBF7D0; color:#166534; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
          <button type="submit" class="hr-auth-submit">Reset Demo Password</button>
          <button type="button" class="btn btn-secondary btn-block" style="margin-top:8px;" onclick="Auth.showAuthGate('login')">Back to Sign In</button>
        </form>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const sel = this.findAccountById(this.selectedRoleId) || (DataStore.get().accounts || [])[0];
    const remembered = localStorage.getItem(this.REMEMBER_KEY) || (sel ? sel.email : "");
    card.innerHTML = `
      <h2 class="hr-auth-card-title">Executive Portal Sign In</h2>
      <p class="hr-auth-card-sub">
        Authenticate to access the Medora BI Command Centre, Operational Alerts, Employer Health, or Group Financials.
      </p>
      ${this.renderAuthBannerHtml()}
      <form id="loginForm" onsubmit="Auth.handleLoginSubmit(event)">
        <div class="hr-auth-field">
          <label for="loginIdentifier">Account ID, Username, or Email</label>
          <input type="text" id="loginIdentifier" class="form-control" value="${DataStore.escapeHtml(sel ? sel.email : remembered)}" required>
        </div>
        <div class="hr-auth-field">
          <label for="loginPassword">Password</label>
          <div class="hr-auth-input-wrap">
            <input type="password" id="loginPassword" class="form-control" value="${DataStore.escapeHtml(sel ? sel.demoPass : '')}" required>
            <button type="button" class="hr-auth-eye-btn" onclick="Auth.togglePasswordVisibility('loginPassword')" title="Show/Hide Password">
              <i data-lucide="eye"></i>
            </button>
          </div>
        </div>
        <div class="hr-auth-row">
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer; color:#4B5563;">
            <input type="checkbox" id="loginRememberMe" checked>
            <span>Remember identifier</span>
          </label>
          <button type="button" class="hr-auth-link" onclick="Auth.showAuthGate('forgot')">Forgot Password?</button>
        </div>
        <div id="loginErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
        <button type="submit" id="loginSubmitBtn" class="hr-auth-submit">Continue to MFA Verification</button>
      </form>
    `;
    if (window.lucide) lucide.createIcons();
  },

  startOtpTimer() {
    this.updateOtpCountdownText();
    this._otpTimer = setInterval(() => this.updateOtpCountdownText(), 1000);
  },

  stopOtpTimer() {
    if (this._otpTimer) {
      clearInterval(this._otpTimer);
      this._otpTimer = null;
    }
  },

  updateOtpCountdownText() {
    const el = document.getElementById("otpCountdownText");
    if (!el) return;
    const secs = Math.max(0, Math.ceil((this.otpExpiresAt - Date.now()) / 1000));
    if (secs <= 0) {
      el.innerHTML = `<span style="color:#DC2626;">OTP Expired — Please click Resend OTP.</span>`;
      this.stopOtpTimer();
    } else {
      el.textContent = `Expires in ${secs}s`;
    }
  },

  togglePasswordVisibility(inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.type = inp.type === "password" ? "text" : "password";
  },

  handleLoginSubmit(e) {
    e.preventDefault();
    const idInput = (document.getElementById("loginIdentifier").value || "").trim();
    const passInput = document.getElementById("loginPassword").value || "";
    const remember = document.getElementById("loginRememberMe").checked;
    const errBox = document.getElementById("loginErrorBox");
    const btn = document.getElementById("loginSubmitBtn");

    if (btn) {
      btn.disabled = true;
      btn.textContent = "Verifying credentials...";
    }

    const complete = () => {
      const res = this.verifyCredentials(idInput, passInput);
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Continue to MFA Verification";
      }
      if (!res.ok) {
        if (errBox) {
          errBox.textContent = res.error;
          errBox.classList.remove("hidden");
        }
        return;
      }
      if (remember) localStorage.setItem(this.REMEMBER_KEY, idInput);
      else localStorage.removeItem(this.REMEMBER_KEY);
      this.authBanner = null;
      this.showAuthGate("mfa");
    };

    // Brief non-blocking loading state
    setTimeout(complete, 120);
  },

  handleMfaSubmit(e) {
    e.preventDefault();
    const otp = (document.getElementById("mfaOtpInput").value || "").trim();
    const errBox = document.getElementById("mfaErrorBox");
    const fbBox = document.getElementById("mfaFeedbackBox");

    const res = this.verifyMfaOtp(otp);
    if (!res.ok) {
      if (fbBox) fbBox.classList.add("hidden");
      if (errBox) {
        errBox.textContent = res.error;
        errBox.classList.remove("hidden");
      }
      return;
    }
    if (errBox) errBox.classList.add("hidden");
    if (fbBox) {
      fbBox.textContent = "Verification successful. Loading authorized workspace...";
      fbBox.classList.remove("hidden");
    }
    this.enterWorkspace(res.user, true);
  },

  handleForgotSubmit(e) {
    e.preventDefault();
    const idVal = (document.getElementById("forgotIdentifier").value || "").trim().toLowerCase();
    const newPass = document.getElementById("forgotNewPass").value || "";
    const err = document.getElementById("forgotError");
    const fb = document.getElementById("forgotFeedback");

    const acc = (DataStore.get().accounts || []).find(a =>
      a.id.toLowerCase() === idVal || a.email.toLowerCase() === idVal || a.username.toLowerCase() === idVal
    );
    if (!acc) {
      if (err) { err.textContent = "Account not found in prototype directory."; err.classList.remove("hidden"); }
      if (fb) fb.classList.add("hidden");
      return;
    }
    acc.demoPass = newPass;
    DataStore.save();
    DataStore.logAudit("Authentication", "Demo Password Reset", `Password reset simulated for ${acc.id}`, acc.name);
    if (err) err.classList.add("hidden");
    if (fb) {
      fb.textContent = `Demo password updated for ${acc.name} (${acc.id}). Return to Sign In to authenticate with MFA.`;
      fb.classList.remove("hidden");
    }
    this.renderDemoRoles();
  },

  enterWorkspace(user, logEvent = true) {
    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.add("hidden");
    if (shell) shell.classList.remove("hidden");

    // Ensure active scope belongs to user
    DataStore.getActiveScope(user);

    if (window.App) {
      App.syncRoleAndScopeUI(user);
      App.renderUrgentBanner();
    }
    if (logEvent) {
      DataStore.logAudit("Authentication", "Sign In (MFA Verified)", `${user.name} (${user.role}) signed in.`, user.name);
    }
    if (window.Navigation) {
      Navigation.applyRoleSidebar(user);
      const currentHash = (window.location.hash || "").replace(/^#/, "").trim();
      if (logEvent || !currentHash || currentHash === "login") {
        window.location.hash = "#" + (user.defaultRoute || "command-centre");
      }
      Navigation.init();
    }
    if (window.lucide) lucide.createIcons();
  },

  logout() {
    const user = this.getCurrentUser();
    if (user) {
      DataStore.logAudit("Authentication", "Logout", `${user.name} (${user.id}) signed out.`, user.name);
    }
    sessionStorage.removeItem(this.SESSION_KEY);
    this.pendingMfaUser = null;
    this.stopOtpTimer();
    this.authBanner = { type: "info", text: "You have been signed out. Executive session cleared." };
    if (window.Navigation && Navigation.resetHistory) Navigation.resetHistory();
    try { window.history.replaceState(null, "", "#login"); } catch (_) {}
    this.showAuthGate("login");
  },

  openChangePasswordModal() {
    if (!this.isAuthenticated()) return;
    App.openModal("Change Password (Simulated Identity)", `
      <form id="changePwdForm" onsubmit="Auth.handleChangePassword(event)">
        <div class="hr-auth-field">
          <label>Current Password</label>
          <input type="password" id="cpCurrent" class="form-control" required>
        </div>
        <div class="hr-auth-field">
          <label>New Password (min 8 chars)</label>
          <input type="password" id="cpNew" class="form-control" minlength="8" required>
        </div>
        <div class="hr-auth-field">
          <label>Confirm New Password</label>
          <input type="password" id="cpConfirm" class="form-control" minlength="8" required>
        </div>
        <div id="cpError" class="hidden" style="color:#DC2626; font-size:12px; margin-top:6px;"></div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="changePwdForm" class="btn btn-primary">Update Password</button>
    `);
  },

  handleChangePassword(e) {
    e.preventDefault();
    const cur = document.getElementById("cpCurrent").value;
    const nw = document.getElementById("cpNew").value;
    const cf = document.getElementById("cpConfirm").value;
    const err = document.getElementById("cpError");
    const user = this.getCurrentUser();
    if (!user) return;

    if (cur !== user.demoPass) {
      err.textContent = "Current password does not match.";
      err.classList.remove("hidden");
      return;
    }
    if (nw !== cf) {
      err.textContent = "New passwords do not match.";
      err.classList.remove("hidden");
      return;
    }
    user.demoPass = nw;
    DataStore.save();
    DataStore.logAudit("Authentication", "Password Changed", `Demo password updated for ${user.id}`, user.name);
    App.closeModal();
    App.showToast("Password Updated", "Demo password updated for your session account.", "success");
  }
};

window.Auth = Auth;
