/**
 * AUTH.JS — PROCU-P1-001: AUTHENTICATION, ROLE CHECK, OTP/MFA, FORGOT PASSWORD & LOGOUT
 * Procurement & Supply Chain Officer Portal — Medora Hospital
 * Simulated client-side authentication (mock auth) for standalone prototype.
 */

const Auth = {
  SESSION_KEY: "medora_procurement_auth_session",
  REMEMBER_KEY: "medora_procurement_remember_id",
  ALLOWED_ROLE_CODE: "PROCUREMENT_OFFICER",
  OTP_DURATION_SECONDS: 120,

  selectedDemoId: "PRC-2041",
  currentView: "login", // login | mfa | forgot-request | forgot-otp | forgot-reset | forgot-success
  pendingUser: null,
  activeOtp: null,
  otpExpiresAt: 0,
  otpTimerHandle: null,
  lastAlert: null, // { type: 'error'|'success'|'warning'|'info', text: '' }
  forgotContact: "",
  forgotAccountId: null,
  showPassword: false,

  init() {
    this.renderDemoAccounts();
    const session = this.getSession();
    if (session && session.id) {
      const user = DataStore.findAccountById(session.id);
      if (user && user.roleCode === this.ALLOWED_ROLE_CODE) {
        this.enterWorkspace(user, false);
        return;
      }
      this.clearSession();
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

  setSession(user) {
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      roleCode: user.roleCode,
      loggedInAt: new Date().toISOString()
    }));
  },

  clearSession() {
    sessionStorage.removeItem(this.SESSION_KEY);
  },

  isAuthenticated() {
    const session = this.getSession();
    if (!session || !session.id) return false;
    const user = DataStore.findAccountById(session.id);
    return Boolean(user && user.roleCode === this.ALLOWED_ROLE_CODE);
  },

  getCurrentUser() {
    const session = this.getSession();
    if (session && session.id) {
      const user = DataStore.findAccountById(session.id);
      if (user) return user;
    }
    return DataStore.getAccounts().find(a => a.roleCode === this.ALLOWED_ROLE_CODE) || null;
  },

  stopOtpTimer() {
    if (this.otpTimerHandle) {
      clearInterval(this.otpTimerHandle);
      this.otpTimerHandle = null;
    }
  },

  generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  },

  issueOtp() {
    this.activeOtp = this.generateOtp();
    this.otpExpiresAt = Date.now() + this.OTP_DURATION_SECONDS * 1000;
    this.startOtpTimer();
  },

  getRemainingSeconds() {
    return Math.max(0, Math.ceil((this.otpExpiresAt - Date.now()) / 1000));
  },

  formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  },

  startOtpTimer() {
    this.stopOtpTimer();
    this.otpTimerHandle = setInterval(() => {
      const remaining = this.getRemainingSeconds();
      const timerEl = document.getElementById("otpCountdownTimer");
      const resendBtn = document.getElementById("otpResendBtn");
      if (timerEl) {
        timerEl.textContent = remaining > 0 ? this.formatTimer(remaining) : "Expired";
        timerEl.classList.toggle("expired", remaining <= 0);
      }
      if (resendBtn) {
        resendBtn.disabled = remaining > 90; // Allow resend after 30s or when expired
      }
      if (remaining <= 0) {
        this.stopOtpTimer();
      }
    }, 1000);
  },

  showAuthGate(view = "login", alert = null) {
    this.stopOtpTimer();
    this.currentView = view;
    this.lastAlert = alert;

    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.remove("hidden");
    if (shell) shell.classList.add("hidden");

    this.renderDemoAccounts();
    this.renderAuthCard(true);
    if (window.lucide) lucide.createIcons();
  },

  renderDemoAccounts() {
    const container = document.getElementById("demoAccountList");
    if (!container || !window.DataStore) return;
    const accounts = DataStore.getAccounts();
    container.innerHTML = accounts.map(acc => {
      const active = acc.id === this.selectedDemoId;
      const isProc = acc.roleCode === this.ALLOWED_ROLE_CODE;
      return `
        <button type="button" class="proc-demo-role-btn ${active ? "active" : ""}" onclick="Auth.selectDemoAccount('${acc.id}')">
          <div class="proc-demo-role-left">
            <i data-lucide="${isProc ? "user-check" : "shield-alert"}"></i>
            <div style="min-width:0;">
              <div class="proc-demo-role-name">${DataStore.escapeHtml(acc.name)} (${DataStore.escapeHtml(acc.id)})</div>
              <div class="proc-demo-role-creds">${DataStore.escapeHtml(acc.email)} &middot; ${isProc ? (acc.mfaRequired ? "MFA OTP" : "Direct Sign-In") : "Wrong Role Test"}</div>
            </div>
          </div>
          <span class="proc-demo-action-tag">${active ? "Selected" : "Fill"}</span>
        </button>
      `;
    }).join("");
    if (window.lucide) lucide.createIcons();
  },

  selectDemoAccount(id) {
    this.selectedDemoId = id;
    this.lastAlert = null;
    this.currentView = "login";
    this.renderDemoAccounts();
    this.renderAuthCard(true);
    if (window.lucide) lucide.createIcons();
  },

  renderAlertHtml() {
    if (!this.lastAlert || !this.lastAlert.text) return "";
    const iconMap = {
      error: "alert-circle",
      success: "check-circle",
      warning: "alert-triangle",
      info: "info"
    };
    return `
      <div class="proc-auth-alert ${this.lastAlert.type}" role="alert">
        <i data-lucide="${iconMap[this.lastAlert.type] || "info"}"></i>
        <span>${DataStore.escapeHtml(this.lastAlert.text)}</span>
      </div>
    `;
  },

  renderCardLogo() {
    return `
      <div class="proc-auth-card-logo">
        <div class="mark">m</div>
        <div>
          <div style="font-size:13px; font-weight:800; letter-spacing:0.06em; color:#111827;">MEDORA</div>
          <div style="font-size:10.5px; font-weight:600; color:#6B7280; letter-spacing:0.04em;">PROCUREMENT &amp; SUPPLY CHAIN OFFICER</div>
        </div>
      </div>
    `;
  },

  renderAuthCard(autoFillDemo = false) {
    const card = document.getElementById("authCardContainer");
    if (!card) return;

    if (this.currentView === "mfa") {
      this.renderMfaView(card);
    } else if (this.currentView === "forgot-request") {
      this.renderForgotRequestView(card);
    } else if (this.currentView === "forgot-otp") {
      this.renderForgotOtpView(card);
    } else if (this.currentView === "forgot-reset") {
      this.renderForgotResetView(card);
    } else if (this.currentView === "forgot-success") {
      this.renderForgotSuccessView(card);
    } else {
      this.renderLoginView(card, autoFillDemo);
    }

    if (window.lucide) lucide.createIcons();
  },

  renderLoginView(card, autoFillDemo = false) {
    const remembered = localStorage.getItem(this.REMEMBER_KEY) || "";
    const demoAcc = DataStore.findAccountById(this.selectedDemoId);
    const emailVal = autoFillDemo && demoAcc ? demoAcc.email : (remembered || "");
    const passVal = autoFillDemo && demoAcc ? demoAcc.password : "";

    card.innerHTML = `
      ${this.renderCardLogo()}
      <div class="proc-auth-card-title">Sign In to Your Portal</div>
      <div class="proc-auth-card-sub">Enter your registered email or employee ID and password to continue.</div>
      ${demoAcc ? `
        <div class="proc-demo-otp-hint" style="margin-bottom:14px;">
          <span>Demo: <strong>${DataStore.escapeHtml(demoAcc.name)}</strong> (${DataStore.escapeHtml(demoAcc.id)})</span>
          <button type="button" class="proc-link-btn" onclick="Auth.selectDemoAccount('${DataStore.escapeHtml(demoAcc.id)}')">Auto-Fill</button>
        </div>
      ` : ""}
      ${this.renderAlertHtml()}
      <form id="loginForm" onsubmit="Auth.handleLoginSubmit(event)">
        <div class="proc-auth-field">
          <label for="loginIdentifier">Email or Employee ID</label>
          <div class="proc-input-wrap">
            <i data-lucide="user" class="proc-field-icon"></i>
            <input type="text" id="loginIdentifier" class="proc-auth-input" value="${DataStore.escapeHtml(emailVal)}" placeholder="e.g. arjun.mehta@medora.health or PRC-2041" autocomplete="username" required>
          </div>
        </div>

        <div class="proc-auth-field">
          <label for="loginPassword">Password</label>
          <div class="proc-input-wrap">
            <i data-lucide="lock" class="proc-field-icon"></i>
            <input type="${this.showPassword ? "text" : "password"}" id="loginPassword" class="proc-auth-input has-toggle" value="${DataStore.escapeHtml(passVal)}" placeholder="Enter your password" autocomplete="current-password" required>
            <button type="button" class="proc-pw-toggle" onclick="Auth.togglePasswordVisibility('loginPassword', this)" title="Show or hide password">
              <i data-lucide="${this.showPassword ? "eye-off" : "eye"}"></i>
            </button>
          </div>
        </div>

        <div class="proc-auth-row">
          <label class="proc-checkbox-label">
            <input type="checkbox" id="loginRememberMe" ${remembered ? "checked" : ""}>
            <span>Remember Me</span>
          </label>
          <button type="button" class="proc-link-btn" onclick="Auth.openForgotPassword()">Forgot Password?</button>
        </div>

        <button type="submit" class="proc-auth-submit">
          <span>Sign In</span>
          <i data-lucide="arrow-right" style="width:15px; height:15px;"></i>
        </button>
      </form>
      <div style="margin-top:16px; font-size:11.5px; color:#6B7280; text-align:center;">
        Medora Hospital &bull; Single-hospital secured access
      </div>
    `;
  },

  togglePasswordVisibility(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const isHidden = inp.type === "password";
    inp.type = isHidden ? "text" : "password";
    if (btn) {
      btn.innerHTML = `<i data-lucide="${isHidden ? "eye-off" : "eye"}"></i>`;
      if (window.lucide) lucide.createIcons();
    }
  },

  handleLoginSubmit(e) {
    e.preventDefault();
    const idEl = document.getElementById("loginIdentifier");
    const pwEl = document.getElementById("loginPassword");
    const remEl = document.getElementById("loginRememberMe");

    const identifier = idEl ? idEl.value.trim() : "";
    const password = pwEl ? pwEl.value : "";

    if (!identifier || !password) {
      this.lastAlert = { type: "error", text: "Please enter both your email or employee ID and password." };
      this.renderAuthCard(false);
      return;
    }

    // Step 1: Validate Credentials
    const account = DataStore.findAccountByIdentifier(identifier);
    if (!account || account.password !== password) {
      this.lastAlert = { type: "error", text: "Invalid email, employee ID, or password. Please try again." };
      this.renderAuthCard(false);
      const retryId = document.getElementById("loginIdentifier");
      if (retryId) retryId.value = identifier;
      return;
    }

    // Step 2: Verify Procurement Role
    if (account.roleCode !== this.ALLOWED_ROLE_CODE) {
      this.lastAlert = {
        type: "error",
        text: `Access denied. Your account (${account.role}) does not have access to the Procurement & Supply Chain Officer portal.`
      };
      this.renderAuthCard(false);
      const retryId = document.getElementById("loginIdentifier");
      if (retryId) retryId.value = identifier;
      return;
    }

    if (remEl && remEl.checked) {
      localStorage.setItem(this.REMEMBER_KEY, identifier);
    } else {
      localStorage.removeItem(this.REMEMBER_KEY);
    }

    // Step 3: OTP / MFA Verification when required
    if (account.mfaRequired) {
      this.pendingUser = account;
      this.issueOtp();
      this.lastAlert = {
        type: "info",
        text: `Two-step verification code sent to ${this.maskContact(account.email, account.phone)}.`
      };
      this.currentView = "mfa";
      this.renderAuthCard();
      this.focusFirstOtp();
      return;
    }

    // Step 4: Enter Dashboard
    this.enterWorkspace(account, true);
  },

  maskContact(email, phone) {
    const eParts = String(email || "").split("@");
    const maskedEmail = eParts.length === 2
      ? `${eParts[0].slice(0, 2)}***@${eParts[1]}`
      : email;
    const pDigits = String(phone || "").replace(/\s+/g, "");
    const maskedPhone = pDigits.length >= 4 ? `•••• ${pDigits.slice(-4)}` : "";
    return maskedPhone ? `${maskedEmail} / ${maskedPhone}` : maskedEmail;
  },

  renderOtpInputsHtml() {
    return `
      <div class="proc-otp-grid" id="otpInputGrid">
        ${[0, 1, 2, 3, 4, 5].map(i => `
          <input type="text" inputmode="numeric" maxlength="1" class="proc-otp-digit" data-otp-idx="${i}"
            oninput="Auth.handleOtpInput(event, ${i})"
            onkeydown="Auth.handleOtpKeydown(event, ${i})"
            onpaste="Auth.handleOtpPaste(event)"
            aria-label="OTP digit ${i + 1}">
        `).join("")}
      </div>
    `;
  },

  renderMfaView(card) {
    const remaining = this.getRemainingSeconds();
    card.innerHTML = `
      ${this.renderCardLogo()}
      <div class="proc-auth-card-title">Two-Step Verification</div>
      <div class="proc-auth-card-sub">
        Enter the 6-digit verification code to complete sign-in for <strong>${DataStore.escapeHtml(this.pendingUser ? this.pendingUser.name : "")}</strong>.
      </div>
      ${this.renderAlertHtml()}
      <div class="proc-demo-otp-hint">
        <span>Demo Verification Code: <strong style="font-family:'JetBrains Mono',monospace; color:#111827; letter-spacing:0.12em;">${DataStore.escapeHtml(this.activeOtp || "")}</strong></span>
        <button type="button" class="proc-link-btn" onclick="Auth.fillDemoOtp()">Auto-Fill</button>
      </div>
      <form onsubmit="Auth.handleMfaVerify(event)">
        <label style="display:block; font-size:12px; font-weight:600; color:#374151;">Verification Code (OTP)</label>
        ${this.renderOtpInputsHtml()}
        <div class="proc-otp-meta">
          <span>Code expires in <span id="otpCountdownTimer" class="proc-otp-timer ${remaining <= 0 ? "expired" : ""}">${remaining > 0 ? this.formatTimer(remaining) : "Expired"}</span></span>
          <button type="button" id="otpResendBtn" class="proc-link-btn" ${remaining > 90 ? "disabled" : ""} onclick="Auth.resendOtp('mfa')">Resend OTP</button>
        </div>
        <button type="submit" class="proc-auth-submit">
          <span>Verify &amp; Continue</span>
          <i data-lucide="shield-check" style="width:15px; height:15px;"></i>
        </button>
      </form>
      <div class="proc-auth-footer-back">
        <button type="button" class="proc-link-btn" onclick="Auth.backToLogin()">&larr; Back to Sign In</button>
      </div>
    `;
  },

  handleOtpInput(e, idx) {
    const val = e.target.value.replace(/\D/g, "");
    e.target.value = val ? val[0] : "";
    if (val && idx < 5) {
      const next = document.querySelector(`.proc-otp-digit[data-otp-idx="${idx + 1}"]`);
      if (next) next.focus();
    }
  },

  handleOtpKeydown(e, idx) {
    if (e.key === "Backspace" && !e.target.value && idx > 0) {
      const prev = document.querySelector(`.proc-otp-digit[data-otp-idx="${idx - 1}"]`);
      if (prev) prev.focus();
    }
  },

  handleOtpPaste(e) {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 6);
    text.split("").forEach((ch, i) => {
      const box = document.querySelector(`.proc-otp-digit[data-otp-idx="${i}"]`);
      if (box) box.value = ch;
    });
    const last = document.querySelector(`.proc-otp-digit[data-otp-idx="${Math.min(text.length, 5)}"]`);
    if (last) last.focus();
  },

  getEnteredOtp() {
    let code = "";
    for (let i = 0; i < 6; i++) {
      const box = document.querySelector(`.proc-otp-digit[data-otp-idx="${i}"]`);
      code += box ? box.value.trim() : "";
    }
    return code;
  },

  fillDemoOtp() {
    if (!this.activeOtp) return;
    this.activeOtp.split("").forEach((ch, i) => {
      const box = document.querySelector(`.proc-otp-digit[data-otp-idx="${i}"]`);
      if (box) box.value = ch;
    });
  },

  focusFirstOtp() {
    setTimeout(() => {
      const first = document.querySelector('.proc-otp-digit[data-otp-idx="0"]');
      if (first) first.focus();
    }, 40);
  },

  resendOtp(mode) {
    this.issueOtp();
    this.lastAlert = { type: "success", text: "A new 6-digit verification code has been sent." };
    this.currentView = mode === "forgot" ? "forgot-otp" : "mfa";
    this.renderAuthCard();
    this.focusFirstOtp();
  },

  handleMfaVerify(e) {
    e.preventDefault();
    const entered = this.getEnteredOtp();
    if (this.getRemainingSeconds() <= 0) {
      this.lastAlert = { type: "warning", text: "This OTP has expired. Please click Resend OTP to get a new code." };
      this.renderAuthCard();
      return;
    }
    if (entered.length !== 6) {
      this.lastAlert = { type: "error", text: "Please enter all 6 digits of the verification code." };
      this.renderAuthCard();
      return;
    }
    if (entered !== this.activeOtp) {
      this.lastAlert = { type: "error", text: "Invalid OTP. Please check the code and try again." };
      this.renderAuthCard();
      this.focusFirstOtp();
      return;
    }

    this.stopOtpTimer();
    const user = this.pendingUser;
    this.pendingUser = null;
    this.activeOtp = null;
    this.enterWorkspace(user, true);
  },

  // --- FORGOT PASSWORD FLOW ---
  openForgotPassword() {
    this.stopOtpTimer();
    this.lastAlert = null;
    this.forgotContact = "";
    this.forgotAccountId = null;
    this.currentView = "forgot-request";
    this.renderAuthCard();
  },

  renderForgotRequestView(card) {
    card.innerHTML = `
      ${this.renderCardLogo()}
      <div class="proc-auth-card-title">Reset Password</div>
      <div class="proc-auth-card-sub">Enter your registered email address or mobile number to receive a one-time verification code.</div>
      ${this.renderAlertHtml()}
      <form onsubmit="Auth.handleForgotRequest(event)">
        <div class="proc-auth-field">
          <label for="forgotContactInput">Registered Email or Mobile Number</label>
          <div class="proc-input-wrap">
            <i data-lucide="mail" class="proc-field-icon"></i>
            <input type="text" id="forgotContactInput" class="proc-auth-input" value="${DataStore.escapeHtml(this.forgotContact)}" placeholder="e.g. arjun.mehta@medora.health" required>
          </div>
        </div>
        <button type="submit" class="proc-auth-submit">
          <span>Request OTP</span>
          <i data-lucide="send" style="width:15px; height:15px;"></i>
        </button>
      </form>
      <div class="proc-auth-footer-back">
        <button type="button" class="proc-link-btn" onclick="Auth.backToLogin()">&larr; Back to Sign In</button>
      </div>
    `;
  },

  handleForgotRequest(e) {
    e.preventDefault();
    const val = (document.getElementById("forgotContactInput")?.value || "").trim();
    this.forgotContact = val;
    const acc = DataStore.findAccountByIdentifier(val);
    if (!acc || acc.roleCode !== this.ALLOWED_ROLE_CODE) {
      this.lastAlert = { type: "error", text: "We could not find a Procurement & Supply Chain Officer account matching that email or mobile number." };
      this.renderAuthCard();
      return;
    }
    this.forgotAccountId = acc.id;
    this.issueOtp();
    this.lastAlert = { type: "info", text: `Verification code sent to ${this.maskContact(acc.email, acc.phone)}.` };
    this.currentView = "forgot-otp";
    this.renderAuthCard();
    this.focusFirstOtp();
  },

  renderForgotOtpView(card) {
    const remaining = this.getRemainingSeconds();
    card.innerHTML = `
      ${this.renderCardLogo()}
      <div class="proc-auth-card-title">Verify OTP</div>
      <div class="proc-auth-card-sub">Enter the 6-digit code sent to <strong>${DataStore.escapeHtml(this.forgotContact)}</strong>.</div>
      ${this.renderAlertHtml()}
      <div class="proc-demo-otp-hint">
        <span>Demo Reset Code: <strong style="font-family:'JetBrains Mono',monospace; color:#111827; letter-spacing:0.12em;">${DataStore.escapeHtml(this.activeOtp || "")}</strong></span>
        <button type="button" class="proc-link-btn" onclick="Auth.fillDemoOtp()">Auto-Fill</button>
      </div>
      <form onsubmit="Auth.handleForgotOtpVerify(event)">
        <label style="display:block; font-size:12px; font-weight:600; color:#374151;">Verification Code (OTP)</label>
        ${this.renderOtpInputsHtml()}
        <div class="proc-otp-meta">
          <span>Code expires in <span id="otpCountdownTimer" class="proc-otp-timer ${remaining <= 0 ? "expired" : ""}">${remaining > 0 ? this.formatTimer(remaining) : "Expired"}</span></span>
          <button type="button" id="otpResendBtn" class="proc-link-btn" ${remaining > 90 ? "disabled" : ""} onclick="Auth.resendOtp('forgot')">Resend OTP</button>
        </div>
        <button type="submit" class="proc-auth-submit">
          <span>Verify OTP</span>
          <i data-lucide="check-circle" style="width:15px; height:15px;"></i>
        </button>
      </form>
      <div class="proc-auth-footer-back">
        <button type="button" class="proc-link-btn" onclick="Auth.openForgotPassword()">&larr; Change Email / Mobile</button>
      </div>
    `;
  },

  handleForgotOtpVerify(e) {
    e.preventDefault();
    const entered = this.getEnteredOtp();
    if (this.getRemainingSeconds() <= 0) {
      this.lastAlert = { type: "warning", text: "This OTP has expired. Please click Resend OTP to receive a new code." };
      this.renderAuthCard();
      return;
    }
    if (entered.length !== 6) {
      this.lastAlert = { type: "error", text: "Please enter all 6 digits of the verification code." };
      this.renderAuthCard();
      return;
    }
    if (entered !== this.activeOtp) {
      this.lastAlert = { type: "error", text: "Invalid OTP. Please check the code and try again." };
      this.renderAuthCard();
      this.focusFirstOtp();
      return;
    }
    this.stopOtpTimer();
    this.activeOtp = null;
    this.lastAlert = { type: "success", text: "Verification successful. You can now create a new password." };
    this.currentView = "forgot-reset";
    this.renderAuthCard();
  },

  validatePassword(pw) {
    return {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      lower: /[a-z]/.test(pw),
      number: /\d/.test(pw),
      special: /[^A-Za-z0-9]/.test(pw)
    };
  },

  isPasswordStrong(pw) {
    const r = this.validatePassword(pw);
    return r.length && r.upper && r.lower && r.number && r.special;
  },

  renderForgotResetView(card) {
    card.innerHTML = `
      ${this.renderCardLogo()}
      <div class="proc-auth-card-title">Create New Password</div>
      <div class="proc-auth-card-sub">Choose a strong password that you have not used before.</div>
      ${this.renderAlertHtml()}
      <form onsubmit="Auth.handleForgotResetSubmit(event)">
        <div class="proc-auth-field">
          <label for="resetNewPw">New Password</label>
          <div class="proc-input-wrap">
            <i data-lucide="lock" class="proc-field-icon"></i>
            <input type="password" id="resetNewPw" class="proc-auth-input has-toggle" oninput="Auth.updateResetRuleHints()" placeholder="Enter new password" required>
            <button type="button" class="proc-pw-toggle" onclick="Auth.togglePasswordVisibility('resetNewPw', this)"><i data-lucide="eye"></i></button>
          </div>
        </div>
        <div class="proc-auth-field">
          <label for="resetConfirmPw">Confirm New Password</label>
          <div class="proc-input-wrap">
            <i data-lucide="lock" class="proc-field-icon"></i>
            <input type="password" id="resetConfirmPw" class="proc-auth-input has-toggle" placeholder="Re-enter new password" required>
            <button type="button" class="proc-pw-toggle" onclick="Auth.togglePasswordVisibility('resetConfirmPw', this)"><i data-lucide="eye"></i></button>
          </div>
        </div>
        <ul class="proc-pw-rules" id="resetPwRules">
          <li data-rule="length">At least 8 characters</li>
          <li data-rule="upper">One uppercase letter (A–Z)</li>
          <li data-rule="lower">One lowercase letter (a–z)</li>
          <li data-rule="number">One number (0–9)</li>
          <li data-rule="special">One special character (!@#$...)</li>
        </ul>
        <button type="submit" class="proc-auth-submit">Save New Password</button>
      </form>
      <div class="proc-auth-footer-back">
        <button type="button" class="proc-link-btn" onclick="Auth.backToLogin()">&larr; Back to Sign In</button>
      </div>
    `;
  },

  updateResetRuleHints() {
    const pw = document.getElementById("resetNewPw")?.value || "";
    const checks = this.validatePassword(pw);
    Object.keys(checks).forEach(k => {
      const li = document.querySelector(`#resetPwRules li[data-rule="${k}"]`);
      if (li) li.classList.toggle("ok", checks[k]);
    });
  },

  handleForgotResetSubmit(e) {
    e.preventDefault();
    const np = document.getElementById("resetNewPw")?.value || "";
    const cp = document.getElementById("resetConfirmPw")?.value || "";
    if (!this.isPasswordStrong(np)) {
      this.lastAlert = { type: "error", text: "Please make sure your new password meets all listed requirements." };
      this.renderAuthCard();
      return;
    }
    if (np !== cp) {
      this.lastAlert = { type: "error", text: "New password and confirmation do not match." };
      this.renderAuthCard();
      return;
    }
    const acc = DataStore.findAccountById(this.forgotAccountId);
    if (acc) {
      acc.password = np;
      DataStore.save();
      DataStore.logActivity("Password Reset", `Password reset completed via OTP for ${acc.id}.`);
    }
    this.currentView = "forgot-success";
    this.lastAlert = null;
    this.renderAuthCard();
  },

  renderForgotSuccessView(card) {
    card.innerHTML = `
      ${this.renderCardLogo()}
      <div style="text-align:center; padding:8px 0 6px;">
        <div style="width:48px; height:48px; border-radius:9999px; background:#F0FDF4; color:#166534; display:inline-flex; align-items:center; justify-content:center; margin-bottom:14px;">
          <i data-lucide="check-circle" style="width:24px; height:24px;"></i>
        </div>
        <div class="proc-auth-card-title">Password Updated</div>
        <div class="proc-auth-card-sub" style="margin-bottom:20px;">
          Your password has been changed successfully. You can now sign in with your new password.
        </div>
        <button type="button" class="proc-auth-submit" onclick="Auth.backToLogin()">Return to Login</button>
      </div>
    `;
  },

  backToLogin() {
    this.stopOtpTimer();
    this.pendingUser = null;
    this.activeOtp = null;
    this.currentView = "login";
    this.lastAlert = null;
    this.renderAuthCard(false);
  },

  // --- WORKSPACE ENTRY & LOGOUT ---
  enterWorkspace(user, isNewLogin = false) {
    this.stopOtpTimer();
    this.setSession(user);
    if (isNewLogin) {
      DataStore.logActivity("Signed In", `${user.name} (${user.id}) signed in to Procurement & Supply Chain Officer portal.`);
    }

    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.add("hidden");
    if (shell) shell.classList.remove("hidden");

    if (window.App) {
      App.updateHeaderProfile();
      App.updateNotifBadge();
    }
    if (window.Navigation) {
      Navigation.init();
      if (isNewLogin) {
        Navigation.navigateTo("dashboard");
      }
    }
    if (isNewLogin && window.App) {
      App.showToast("Welcome Back", `Signed in as ${user.name}.`, "success");
    }
  },

  confirmLogout() {
    const user = this.getCurrentUser();
    if (!window.App || !App.openModal) {
      this.performLogout();
      return;
    }
    App.openModal(
      "Confirm Sign Out",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
          <i data-lucide="log-out" style="width:18px; height:18px; color:#111827;"></i>
          <strong style="color:#111827;">${DataStore.escapeHtml(user ? user.name : "Procurement Officer")}</strong>
        </div>
        <p style="margin:0;">Are you sure you want to sign out of your Procurement &amp; Supply Chain Officer session at <strong>Medora Hospital</strong>?</p>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="Auth.performLogout()">Sign Out</button>
      `
    );
  },

  performLogout() {
    const user = this.getCurrentUser();
    if (user) {
      DataStore.logActivity("Signed Out", `${user.name} (${user.id}) signed out.`);
    }
    this.clearSession();
    if (window.App) App.closeModal();
    window.location.hash = "";
    this.showAuthGate("login", { type: "info", text: "You have been signed out safely." });
  }
};

window.Auth = Auth;
