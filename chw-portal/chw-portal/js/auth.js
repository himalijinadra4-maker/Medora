/**
 * AUTH.JS — CHW-P1-001 AUTHENTICATION & PASSWORD RECOVERY
 * Medora Community Health Worker (CHW) Portal
 *
 * Features:
 * - Login via registered mobile number or email
 * - Role restriction (CHW only)
 * - Remember Me (localStorage vs sessionStorage)
 * - Session expiry & inactivity timeout
 * - Unauthorized direct URL protection
 * - Forgot Password flow: Identifier -> OTP -> New Password -> Confirm -> Success -> Login
 * - Isolated demo credentials kept separate from production AuthAdapter
 */

const Auth = {
  SESSION_KEY: "medora_chw_auth_session_v1",
  INACTIVITY_MS: 30 * 60 * 1000,      // 30 min idle timeout (standard session)
  REMEMBER_MAX_MS: 8 * 60 * 60 * 1000,  // 8 hr max session (Remember Me)
  OTP_EXPIRY_MS: 5 * 60 * 1000,         // 5 min OTP validity
  OTP_RESEND_SEC: 60,                   // 60 sec resend cooldown

  _view: "login", // login | forgot-id | forgot-otp | forgot-reset | forgot-success
  _notice: null,  // { type, text }
  _expiryTimer: null,
  _otpTimer: null,
  _recovery: {
    identifier: "",
    channel: "",
    otpCode: "",
    otpExpiresAt: 0,
    resendAvailableAt: 0
  },

  init() {
    this._bindGlobalEvents();
    this._startExpiryMonitor();
    if (!this.isAuthenticated()) {
      this.showLoginView();
      return false;
    }
    this.touchSession();
    this.showAppShell();
    return true;
  },

  // --------------------------------------------------------------------------
  // SESSION MANAGEMENT
  // --------------------------------------------------------------------------
  getSession() {
    const read = (storage) => {
      try {
        const raw = storage.getItem(this.SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    };
    return read(sessionStorage) || read(localStorage);
  },

  isAuthenticated() {
    const session = this.getSession();
    if (!session || session.role !== "CHW" || !session.userId) return false;
    const now = Date.now();
    if (session.expiresAt && now > session.expiresAt) {
      this.clearSession();
      this._notice = {
        type: "warning",
        text: "Your session has expired. Please sign in again to continue."
      };
      return false;
    }
    return true;
  },

  createSession(account, rememberMe) {
    this.clearSession();
    const now = Date.now();
    const ttl = rememberMe ? this.REMEMBER_MAX_MS : this.INACTIVITY_MS;
    const payload = {
      userId: account.id,
      name: account.name,
      role: account.role,
      email: account.email,
      mobile: account.mobile,
      rememberMe: !!rememberMe,
      issuedAt: now,
      lastActivityAt: now,
      expiresAt: now + ttl
    };
    const store = rememberMe ? localStorage : sessionStorage;
    store.setItem(this.SESSION_KEY, JSON.stringify(payload));
  },

  touchSession() {
    const inSession = sessionStorage.getItem(this.SESSION_KEY);
    const inLocal = localStorage.getItem(this.SESSION_KEY);
    const store = inSession ? sessionStorage : (inLocal ? localStorage : null);
    if (!store) return;
    try {
      const session = JSON.parse(store.getItem(this.SESSION_KEY));
      if (!session) return;
      const now = Date.now();
      session.lastActivityAt = now;
      if (!session.rememberMe) {
        session.expiresAt = now + this.INACTIVITY_MS;
      }
      store.setItem(this.SESSION_KEY, JSON.stringify(session));
    } catch (e) {
      // ignore
    }
  },

  clearSession() {
    try {
      sessionStorage.removeItem(this.SESSION_KEY);
      localStorage.removeItem(this.SESSION_KEY);
    } catch (e) {
      // ignore
    }
  },

  _startExpiryMonitor() {
    if (this._expiryTimer) clearInterval(this._expiryTimer);
    this._expiryTimer = setInterval(() => {
      const appShell = document.getElementById("appShell");
      if (!appShell || appShell.classList.contains("hidden")) return;
      if (!this.isAuthenticated()) {
        this.showLoginView();
        if (window.App) {
          App.showToast("Session Expired", "Please sign in again to continue.", "warning");
        }
      }
    }, 30000);
  },

  _bindGlobalEvents() {
    const activityEvents = ["click", "keydown", "touchstart"];
    let lastTouch = 0;
    activityEvents.forEach(evt => {
      document.addEventListener(evt, () => {
        const now = Date.now();
        if (now - lastTouch > 15000 && this.getSession()) {
          lastTouch = now;
          this.touchSession();
        }
      }, { passive: true });
    });

    const sidebarLogout = document.getElementById("sidebarLogoutBtn");
    const headerLogout = document.getElementById("headerLogoutBtn");
    if (sidebarLogout) sidebarLogout.addEventListener("click", () => this.confirmLogout());
    if (headerLogout) headerLogout.addEventListener("click", () => this.confirmLogout());
  },

  // --------------------------------------------------------------------------
  // VIEW SWITCHING
  // --------------------------------------------------------------------------
  showLoginView(viewName = "login") {
    this._view = viewName;
    const loginView = document.getElementById("loginView");
    const appShell = document.getElementById("appShell");
    if (loginView) loginView.classList.remove("hidden");
    if (appShell) appShell.classList.add("hidden");
    if (window.location.hash !== "#login") {
      history.replaceState(null, "", "#login");
    }
    this.render();
  },

  showAppShell() {
    this._stopOtpTimer();
    const loginView = document.getElementById("loginView");
    const appShell = document.getElementById("appShell");
    if (loginView) loginView.classList.add("hidden");
    if (appShell) appShell.classList.remove("hidden");
    if (window.App) {
      App.syncProfileUI();
      App.renderNotifications();
    }
    if (window.Navigation) {
      const target = (!window.location.hash || window.location.hash === "#login") ? "#dashboard" : window.location.hash;
      if (window.location.hash !== target) {
        window.location.hash = target;
      } else {
        Navigation.handleRoute();
      }
    }
    if (window.lucide) lucide.createIcons();
  },

  // --------------------------------------------------------------------------
  // VALIDATION HELPERS
  // --------------------------------------------------------------------------
  isValidEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
  },

  isValidMobile(val) {
    const digits = val.replace(/[\s\-()]/g, "").replace(/^\+91/, "");
    return /^[6-9]\d{9}$/.test(digits);
  },

  normalizeIdentifier(raw) {
    const trimmed = String(raw || "").trim();
    if (trimmed.includes("@")) {
      return { type: "email", value: trimmed.toLowerCase() };
    }
    const digits = trimmed.replace(/[\s\-()]/g, "").replace(/^\+91/, "");
    return { type: "mobile", value: digits };
  },

  validateIdentifier(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) {
      return { ok: false, message: "Please enter your mobile number or email address." };
    }
    if (trimmed.includes("@")) {
      if (!this.isValidEmail(trimmed)) {
        return { ok: false, message: "Please enter a valid email address." };
      }
      return { ok: true, type: "email", value: trimmed.toLowerCase() };
    }
    if (!this.isValidMobile(trimmed)) {
      return { ok: false, message: "Please enter a valid 10-digit mobile number or email address." };
    }
    const digits = trimmed.replace(/[\s\-()]/g, "").replace(/^\+91/, "");
    return { ok: true, type: "mobile", value: digits };
  },

  checkPasswordRules(pw) {
    return {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      number: /\d/.test(pw),
      special: /[^A-Za-z0-9]/.test(pw)
    };
  },

  maskIdentifier(type, value) {
    if (type === "email") {
      const [local, domain] = value.split("@");
      const visible = local.slice(0, Math.min(2, local.length));
      return `${visible}***@${domain}`;
    }
    return `******${value.slice(-4)}`;
  },

  // --------------------------------------------------------------------------
  // ISOLATED DEMO AUTH ADAPTER (Replace with API call in production)
  // --------------------------------------------------------------------------
  _authenticateDemo(identifierObj, password) {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (!window.DEMO_ENVIRONMENT || !DEMO_ENVIRONMENT.enabled) {
          resolve({ ok: false, code: "DEMO_DISABLED", message: "Demo login is disabled in this environment." });
          return;
        }
        const profile = DataStore.getProfile();
        const account = DEMO_ENVIRONMENT.accounts[0];
        const expectedEmail = (profile.email || account.email).toLowerCase();
        const expectedMobile = (profile.mobile || account.mobile).replace(/\D/g, "");
        const expectedPassword = DataStore.getDemoPassword();

        const matchesEmail = identifierObj.type === "email" && identifierObj.value === expectedEmail;
        const matchesMobile = identifierObj.type === "mobile" && identifierObj.value === expectedMobile;

        // Clear, role-restricted error for unauthorized Medora role demo accounts
        if (identifierObj.type === "email" && identifierObj.value.endsWith("@medora.demo") && !matchesEmail) {
          resolve({
            ok: false,
            code: "UNAUTHORIZED_ROLE",
            message: "Access denied. This portal is only for authorized Community Health Workers."
          });
          return;
        }

        if (!matchesEmail && !matchesMobile) {
          resolve({
            ok: false,
            code: "INVALID_CREDENTIALS",
            message: "We could not find an account with those details. Please check and try again."
          });
          return;
        }

        if (password !== expectedPassword) {
          resolve({
            ok: false,
            code: "INVALID_PASSWORD",
            message: "Incorrect password. Please try again or use Forgot Password."
          });
          return;
        }

        if (account.role !== "CHW") {
          resolve({
            ok: false,
            code: "UNAUTHORIZED_ROLE",
            message: "Access denied. This portal is only for authorized Community Health Workers."
          });
          return;
        }

        resolve({
          ok: true,
          account: Object.assign({}, account, {
            name: profile.name,
            email: expectedEmail,
            mobile: expectedMobile
          })
        });
      }, 650);
    });
  },

  _findAccountForRecovery(identifierObj) {
    if (!window.DEMO_ENVIRONMENT || !DEMO_ENVIRONMENT.enabled) return null;
    const profile = DataStore.getProfile();
    const account = DEMO_ENVIRONMENT.accounts[0];
    const expectedEmail = (profile.email || account.email).toLowerCase();
    const expectedMobile = (profile.mobile || account.mobile).replace(/\D/g, "");
    if (
      (identifierObj.type === "email" && identifierObj.value === expectedEmail) ||
      (identifierObj.type === "mobile" && identifierObj.value === expectedMobile)
    ) {
      return Object.assign({}, account, { email: expectedEmail, mobile: expectedMobile });
    }
    return null;
  },

  // --------------------------------------------------------------------------
  // RENDER CONTROLLER
  // --------------------------------------------------------------------------
  render() {
    const container = document.getElementById("authContainer");
    if (!container) return;

    const mobileBrand = `
      <div class="chw-auth-mobile-brand">
        <div class="medora-logo-mark lg">m</div>
        <div>
          <div class="brand-title">MEDORA</div>
          <div class="brand-subtitle">Community Health Worker</div>
        </div>
      </div>
    `;

    const noticeHtml = this._notice ? `
      <div class="alert-box ${this._notice.type}">
        <i data-lucide="${this._notice.type === 'success' ? 'check-circle' : this._notice.type === 'warning' ? 'alert-triangle' : 'alert-circle'}"></i>
        <span>${DataStore.escapeHtml(this._notice.text)}</span>
      </div>
    ` : "";

    if (this._view === "login") {
      container.innerHTML = mobileBrand + this._renderLoginForm(noticeHtml);
      this._bindLoginForm();
    } else if (this._view === "forgot-id") {
      container.innerHTML = mobileBrand + this._renderForgotIdentifier(noticeHtml);
      this._bindForgotIdentifier();
    } else if (this._view === "forgot-otp") {
      container.innerHTML = mobileBrand + this._renderForgotOtp(noticeHtml);
      this._bindForgotOtp();
    } else if (this._view === "forgot-reset") {
      container.innerHTML = mobileBrand + this._renderForgotReset(noticeHtml);
      this._bindForgotReset();
    } else if (this._view === "forgot-success") {
      container.innerHTML = mobileBrand + this._renderForgotSuccess();
      this._bindForgotSuccess();
    }

    this._notice = null;
    if (window.lucide) lucide.createIcons();
  },

  _renderLoginForm(noticeHtml) {
    const demoBox = DEMO_ENVIRONMENT.enabled ? `
      <div class="demo-credential-banner chw-demo-box">
        <div class="chw-demo-row">
          <span style="display:inline-flex; align-items:center; gap:6px; font-weight:600;">
            <i data-lucide="info" style="width:14px; height:14px; color:var(--text-secondary);"></i>
            Demo Environment Only
          </span>
          <button type="button" class="chw-demo-fill-btn" id="demoFillBtn">Fill Demo Login</button>
        </div>
        <div style="font-size:11.5px; color:var(--text-secondary); line-height:1.5;">
          Email: <code>chw@medora.demo</code> &bull; Mobile: <code>9876543210</code> &bull; Password: <code>Medora@123</code>
        </div>
      </div>
    ` : "";

    return `
      <div class="login-card-header">
        <div class="nurse-portal-logo">
          <i data-lucide="heart-handshake"></i>
          <span>Community Health Worker</span>
        </div>
        <h3>Sign in to Medora</h3>
        <p>Enter your registered mobile number or email to continue.</p>
      </div>

      ${noticeHtml}
      <div id="loginErrorBox" class="alert-box error hidden" role="alert">
        <i data-lucide="alert-circle"></i>
        <span id="loginErrorText"></span>
      </div>

      ${demoBox}

      <form id="chwLoginForm" class="login-form" novalidate>
        <div class="form-group">
          <label for="loginIdentifier">Mobile Number or Email Address</label>
          <div class="chw-auth-input-wrap">
            <i data-lucide="user" class="chw-input-icon"></i>
            <input
              type="text"
              id="loginIdentifier"
              class="chw-input"
              placeholder="e.g. 9876543210 or chw@medora.demo"
              autocomplete="username"
              inputmode="email"
              required
            >
          </div>
          <span class="field-error hidden" id="loginIdentifierError"></span>
        </div>

        <div class="form-group">
          <div class="label-row">
            <label for="loginPassword" style="margin-bottom:0;">Password</label>
            <a href="#forgot-password" class="text-link" id="forgotPasswordLink">Forgot Password?</a>
          </div>
          <div class="chw-auth-input-wrap" style="margin-top:6px;">
            <i data-lucide="lock" class="chw-input-icon"></i>
            <input
              type="password"
              id="loginPassword"
              class="chw-input has-toggle"
              placeholder="Enter your password"
              autocomplete="current-password"
              required
            >
            <button type="button" class="chw-pw-toggle" id="toggleLoginPw" aria-label="Show password" title="Show password">
              <i data-lucide="eye"></i>
            </button>
          </div>
          <span class="field-error hidden" id="loginPasswordError"></span>
        </div>

        <div class="form-options">
          <label class="checkbox-label">
            <input type="checkbox" id="rememberMeCheck">
            <span>Remember me on this device</span>
          </label>
        </div>

        <button type="submit" class="chw-auth-submit" id="loginSubmitBtn">
          <span>Sign In</span>
          <i data-lucide="arrow-right" style="width:16px; height:16px;"></i>
        </button>
      </form>

      <div class="login-disclaimer">
        Authorized Community Health Workers only. Need help? Contact your Medora supervisor.<br>
        <button type="button" id="loginReportLostBtn" class="text-link" style="border:none; background:none; cursor:pointer; font-weight:600; margin-top:8px;">
          Report Lost or Stolen Device
        </button>
      </div>
    `;
  },

  _renderForgotIdentifier(noticeHtml) {
    return `
      <button type="button" class="chw-back-link" id="backToLoginFromId">
        <i data-lucide="arrow-left"></i>
        <span>Back to Sign In</span>
      </button>

      <div class="chw-stepper" aria-label="Step 1 of 4">
        <span class="chw-step-dot active"></span>
        <span class="chw-step-dot"></span>
        <span class="chw-step-dot"></span>
        <span class="chw-step-dot"></span>
      </div>

      <div class="login-card-header">
        <h3>Reset Your Password</h3>
        <p>Enter your registered mobile number or email address. We will send a 6-digit verification code.</p>
      </div>

      ${noticeHtml}
      <div id="forgotIdErrorBox" class="alert-box error hidden" role="alert">
        <i data-lucide="alert-circle"></i>
        <span id="forgotIdErrorText"></span>
      </div>

      <form id="forgotIdForm" class="login-form" novalidate>
        <div class="form-group">
          <label for="forgotIdentifier">Registered Mobile Number or Email</label>
          <div class="chw-auth-input-wrap">
            <i data-lucide="mail" class="chw-input-icon"></i>
            <input
              type="text"
              id="forgotIdentifier"
              class="chw-input"
              placeholder="e.g. 9876543210 or chw@medora.demo"
              value="${DataStore.escapeHtml(this._recovery.identifier)}"
              required
            >
          </div>
          <span class="field-error hidden" id="forgotIdFieldError"></span>
        </div>

        <button type="submit" class="chw-auth-submit" id="sendOtpBtn">
          <span>Send Verification Code</span>
          <i data-lucide="send" style="width:15px; height:15px;"></i>
        </button>
      </form>
    `;
  },

  _renderForgotOtp(noticeHtml) {
    const masked = this.maskIdentifier(this._recovery.channel, this._recovery.identifier);
    const demoHint = DEMO_ENVIRONMENT.enabled ? `
      <div class="alert-box info">
        <i data-lucide="key-round"></i>
        <span>Demo Verification Code: <strong style="font-family:'JetBrains Mono',monospace;">${this._recovery.otpCode}</strong> (expires in 5 minutes)</span>
      </div>
    ` : "";

    return `
      <button type="button" class="chw-back-link" id="backToForgotId">
        <i data-lucide="arrow-left"></i>
        <span>Change Email / Mobile</span>
      </button>

      <div class="chw-stepper" aria-label="Step 2 of 4">
        <span class="chw-step-dot done"></span>
        <span class="chw-step-dot active"></span>
        <span class="chw-step-dot"></span>
        <span class="chw-step-dot"></span>
      </div>

      <div class="login-card-header">
        <h3>Enter Verification Code</h3>
        <p>We sent a 6-digit code to <strong>${DataStore.escapeHtml(masked)}</strong>.</p>
      </div>

      ${noticeHtml}
      ${demoHint}
      <div id="otpErrorBox" class="alert-box error hidden" role="alert">
        <i data-lucide="alert-circle"></i>
        <span id="otpErrorText"></span>
      </div>

      <form id="forgotOtpForm" class="login-form" novalidate>
        <div class="form-group">
          <label for="otpInput">6-Digit OTP Code</label>
          <input
            type="text"
            id="otpInput"
            class="chw-otp-input"
            maxlength="6"
            inputmode="numeric"
            autocomplete="one-time-code"
            placeholder="000000"
            required
          >
        </div>

        <button type="submit" class="chw-auth-submit" id="verifyOtpBtn">
          <span>Verify Code</span>
          <i data-lucide="check" style="width:16px; height:16px;"></i>
        </button>
      </form>

      <div style="text-align:center; margin-top:16px; font-size:12.5px; color:var(--text-secondary);">
        Didn't receive the code?
        <button type="button" id="resendOtpBtn" class="text-link" style="border:none; background:none; cursor:pointer; font-weight:600;" disabled>
          Resend in <span id="resendCountdown">${this.OTP_RESEND_SEC}</span>s
        </button>
      </div>
    `;
  },

  _renderForgotReset(noticeHtml) {
    return `
      <button type="button" class="chw-back-link" id="backToLoginFromReset">
        <i data-lucide="arrow-left"></i>
        <span>Cancel &amp; Back to Sign In</span>
      </button>

      <div class="chw-stepper" aria-label="Step 3 of 4">
        <span class="chw-step-dot done"></span>
        <span class="chw-step-dot done"></span>
        <span class="chw-step-dot active"></span>
        <span class="chw-step-dot"></span>
      </div>

      <div class="login-card-header">
        <h3>Create New Password</h3>
        <p>Choose a strong password that you have not used before.</p>
      </div>

      ${noticeHtml}
      <div id="resetErrorBox" class="alert-box error hidden" role="alert">
        <i data-lucide="alert-circle"></i>
        <span id="resetErrorText"></span>
      </div>

      <form id="forgotResetForm" class="login-form" novalidate>
        <div class="form-group">
          <label for="newPasswordInput">New Password</label>
          <div class="chw-auth-input-wrap">
            <i data-lucide="lock" class="chw-input-icon"></i>
            <input
              type="password"
              id="newPasswordInput"
              class="chw-input has-toggle"
              placeholder="Enter new password"
              autocomplete="new-password"
              required
            >
            <button type="button" class="chw-pw-toggle" id="toggleNewPw" aria-label="Show password">
              <i data-lucide="eye"></i>
            </button>
          </div>
        </div>

        <div class="chw-pw-rules" id="pwRulesList">
          <div class="chw-pw-rule" data-rule="length"><i data-lucide="circle"></i><span>At least 8 characters</span></div>
          <div class="chw-pw-rule" data-rule="upper"><i data-lucide="circle"></i><span>One uppercase letter</span></div>
          <div class="chw-pw-rule" data-rule="number"><i data-lucide="circle"></i><span>One number</span></div>
          <div class="chw-pw-rule" data-rule="special"><i data-lucide="circle"></i><span>One special symbol</span></div>
        </div>

        <div class="form-group">
          <label for="confirmPasswordInput">Confirm New Password</label>
          <div class="chw-auth-input-wrap">
            <i data-lucide="lock" class="chw-input-icon"></i>
            <input
              type="password"
              id="confirmPasswordInput"
              class="chw-input has-toggle"
              placeholder="Re-enter new password"
              autocomplete="new-password"
              required
            >
            <button type="button" class="chw-pw-toggle" id="toggleConfirmPw" aria-label="Show password">
              <i data-lucide="eye"></i>
            </button>
          </div>
          <span class="field-error hidden" id="confirmPwError"></span>
        </div>

        <button type="submit" class="chw-auth-submit" id="saveNewPwBtn">
          <span>Update Password</span>
          <i data-lucide="shield-check" style="width:16px; height:16px;"></i>
        </button>
      </form>
    `;
  },

  _renderForgotSuccess() {
    return `
      <div class="chw-stepper" aria-label="Step 4 of 4">
        <span class="chw-step-dot done"></span>
        <span class="chw-step-dot done"></span>
        <span class="chw-step-dot done"></span>
        <span class="chw-step-dot done"></span>
      </div>

      <div style="text-align:center; padding: 12px 0;">
        <div class="chw-success-circle">
          <i data-lucide="check-circle-2"></i>
        </div>
        <h3 style="font-size:20px; font-weight:700; margin-bottom:8px; color:var(--text-primary);">Password Reset Successful</h3>
        <p style="font-size:13px; color:var(--text-secondary); line-height:1.55; margin-bottom:22px;">
          Your password has been updated. You can now sign in using your new password.
        </p>
        <button type="button" class="chw-auth-submit" id="goToLoginAfterReset">
          <span>Continue to Sign In</span>
          <i data-lucide="arrow-right" style="width:16px; height:16px;"></i>
        </button>
      </div>
    `;
  },

  // --------------------------------------------------------------------------
  // EVENT BINDINGS
  // --------------------------------------------------------------------------
  _bindPwToggle(btnId, inputId) {
    const btn = document.getElementById(btnId);
    const inp = document.getElementById(inputId);
    if (!btn || !inp) return;
    btn.addEventListener("click", () => {
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      btn.innerHTML = `<i data-lucide="${show ? 'eye-off' : 'eye'}"></i>`;
      if (window.lucide) lucide.createIcons();
    });
  },

  _bindLoginForm() {
    this._bindPwToggle("toggleLoginPw", "loginPassword");

    const demoFillBtn = document.getElementById("demoFillBtn");
    if (demoFillBtn) {
      demoFillBtn.addEventListener("click", () => {
        const idInp = document.getElementById("loginIdentifier");
        const pwInp = document.getElementById("loginPassword");
        if (idInp) idInp.value = DataStore.getProfile().email || DEMO_ENVIRONMENT.accounts[0].email;
        if (pwInp) pwInp.value = DataStore.getDemoPassword() || "";
        this._setInlineError("loginIdentifier", "loginIdentifierError", "");
        this._setInlineError("loginPassword", "loginPasswordError", "");
        this._setBoxError("loginErrorBox", "loginErrorText", "");
      });
    }

    const forgotLink = document.getElementById("forgotPasswordLink");
    if (forgotLink) {
      forgotLink.addEventListener("click", (e) => {
        e.preventDefault();
        const curVal = (document.getElementById("loginIdentifier") || {}).value || "";
        this._recovery.identifier = curVal.trim();
        this._view = "forgot-id";
        this.render();
      });
    }

    document.getElementById("loginReportLostBtn")?.addEventListener("click", () => {
      this.openUnauthLostDeviceModal();
    });

    const form = document.getElementById("chwLoginForm");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const idInp = document.getElementById("loginIdentifier");
      const pwInp = document.getElementById("loginPassword");
      const remember = !!(document.getElementById("rememberMeCheck") || {}).checked;
      const submitBtn = document.getElementById("loginSubmitBtn");

      this._setBoxError("loginErrorBox", "loginErrorText", "");
      this._setInlineError("loginIdentifier", "loginIdentifierError", "");
      this._setInlineError("loginPassword", "loginPasswordError", "");

      const idCheck = this.validateIdentifier(idInp ? idInp.value : "");
      const pwVal = pwInp ? pwInp.value : "";

      let hasErr = false;
      if (!idCheck.ok) {
        this._setInlineError("loginIdentifier", "loginIdentifierError", idCheck.message);
        hasErr = true;
      }
      if (!pwVal) {
        this._setInlineError("loginPassword", "loginPasswordError", "Please enter your password.");
        hasErr = true;
      }
      if (hasErr) return;

      // Loading state
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i data-lucide="loader-2" class="spin" style="width:16px; height:16px;"></i><span>Signing in...</span>`;
      if (window.lucide) lucide.createIcons();

      const res = await this._authenticateDemo(idCheck, pwVal);
      if (!res.ok) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Sign In</span><i data-lucide="arrow-right" style="width:16px; height:16px;"></i>`;
        this._setBoxError("loginErrorBox", "loginErrorText", res.message);
        if (window.lucide) lucide.createIcons();
        return;
      }

      this.createSession(res.account, remember);
      DataStore.logActivity("Sign In", `Signed in via ${idCheck.type}${remember ? " (Remember Me)" : ""}`);
      if (window.App) {
        App.showToast("Welcome Back", `Signed in as ${res.account.name}.`, "success");
      }
      this.showAppShell();
    });
  },

  _bindForgotIdentifier() {
    document.getElementById("backToLoginFromId")?.addEventListener("click", () => {
      this._view = "login";
      this.render();
    });

    document.getElementById("forgotIdForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("forgotIdentifier");
      const btn = document.getElementById("sendOtpBtn");
      this._setBoxError("forgotIdErrorBox", "forgotIdErrorText", "");
      this._setInlineError("forgotIdentifier", "forgotIdFieldError", "");

      const idCheck = this.validateIdentifier(inp ? inp.value : "");
      if (!idCheck.ok) {
        this._setInlineError("forgotIdentifier", "forgotIdFieldError", idCheck.message);
        return;
      }

      const found = this._findAccountForRecovery(idCheck);
      if (!found) {
        this._setBoxError("forgotIdErrorBox", "forgotIdErrorText", "No registered Community Health Worker account was found with those details.");
        return;
      }

      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader-2" class="spin" style="width:15px; height:15px;"></i><span>Sending code...</span>`;
      if (window.lucide) lucide.createIcons();

      setTimeout(() => {
        this._issueOtp(idCheck.type, idCheck.value);
        this._view = "forgot-otp";
        this.render();
        this._startOtpTimer();
      }, 500);
    });
  },

  _issueOtp(channel, identifier) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    this._recovery = {
      identifier,
      channel,
      otpCode: code,
      otpExpiresAt: Date.now() + this.OTP_EXPIRY_MS,
      resendAvailableAt: Date.now() + this.OTP_RESEND_SEC * 1000
    };
  },

  _stopOtpTimer() {
    if (this._otpTimer) {
      clearInterval(this._otpTimer);
      this._otpTimer = null;
    }
  },

  _startOtpTimer() {
    this._stopOtpTimer();
    const update = () => {
      const btn = document.getElementById("resendOtpBtn");
      if (!btn) {
        this._stopOtpTimer();
        return;
      }
      const left = Math.max(0, Math.ceil((this._recovery.resendAvailableAt - Date.now()) / 1000));
      if (left > 0) {
        btn.disabled = true;
        btn.innerHTML = `Resend in <span id="resendCountdown">${left}</span>s`;
      } else {
        btn.disabled = false;
        btn.textContent = "Resend Code";
        this._stopOtpTimer();
      }
    };
    update();
    this._otpTimer = setInterval(update, 1000);
  },

  _bindForgotOtp() {
    document.getElementById("backToForgotId")?.addEventListener("click", () => {
      this._stopOtpTimer();
      this._view = "forgot-id";
      this.render();
    });

    const otpInp = document.getElementById("otpInput");
    if (otpInp) {
      otpInp.addEventListener("input", () => {
        otpInp.value = otpInp.value.replace(/\D/g, "").slice(0, 6);
      });
    }

    document.getElementById("resendOtpBtn")?.addEventListener("click", () => {
      this._issueOtp(this._recovery.channel, this._recovery.identifier);
      this._notice = { type: "success", text: "A new verification code has been sent." };
      this.render();
      this._startOtpTimer();
    });

    document.getElementById("forgotOtpForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = (otpInp ? otpInp.value : "").trim();
      this._setBoxError("otpErrorBox", "otpErrorText", "");

      if (!/^\d{6}$/.test(val)) {
        this._setBoxError("otpErrorBox", "otpErrorText", "Please enter the 6-digit verification code.");
        return;
      }
      if (Date.now() > this._recovery.otpExpiresAt) {
        this._setBoxError("otpErrorBox", "otpErrorText", "This code has expired. Please request a new verification code.");
        return;
      }
      if (val !== this._recovery.otpCode) {
        this._setBoxError("otpErrorBox", "otpErrorText", "Invalid verification code. Please check and try again.");
        return;
      }

      this._stopOtpTimer();
      this._view = "forgot-reset";
      this.render();
    });
  },

  _bindForgotReset() {
    this._bindPwToggle("toggleNewPw", "newPasswordInput");
    this._bindPwToggle("toggleConfirmPw", "confirmPasswordInput");

    document.getElementById("backToLoginFromReset")?.addEventListener("click", () => {
      this._view = "login";
      this.render();
    });

    const newPwInp = document.getElementById("newPasswordInput");
    const confirmPwInp = document.getElementById("confirmPasswordInput");

    const updateRulesUI = () => {
      const rules = this.checkPasswordRules(newPwInp ? newPwInp.value : "");
      Object.keys(rules).forEach(key => {
        const el = document.querySelector(`.chw-pw-rule[data-rule="${key}"]`);
        if (!el) return;
        el.classList.toggle("valid", rules[key]);
        const icon = el.querySelector("i, svg");
        if (icon) {
          icon.outerHTML = `<i data-lucide="${rules[key] ? 'check-circle-2' : 'circle'}"></i>`;
        }
      });
      if (window.lucide) lucide.createIcons();
    };

    if (newPwInp) newPwInp.addEventListener("input", updateRulesUI);

    document.getElementById("forgotResetForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const pw = newPwInp ? newPwInp.value : "";
      const confirm = confirmPwInp ? confirmPwInp.value : "";
      this._setBoxError("resetErrorBox", "resetErrorText", "");
      this._setInlineError("confirmPasswordInput", "confirmPwError", "");

      const rules = this.checkPasswordRules(pw);
      if (!rules.length || !rules.upper || !rules.number || !rules.special) {
        this._setBoxError("resetErrorBox", "resetErrorText", "Please meet all password requirements above.");
        return;
      }
      if (pw !== confirm) {
        this._setInlineError("confirmPasswordInput", "confirmPwError", "Passwords do not match.");
        return;
      }

      DataStore.setDemoPassword(pw);
      DataStore.logActivity("Password Reset", "Password reset completed via OTP verification");
      this._view = "forgot-success";
      this.render();
    });
  },

  _bindForgotSuccess() {
    document.getElementById("goToLoginAfterReset")?.addEventListener("click", () => {
      this._notice = { type: "success", text: "Password updated. Sign in with your new password." };
      this._view = "login";
      this.render();
    });
  },

  _setBoxError(boxId, textId, msg) {
    const box = document.getElementById(boxId);
    const txt = document.getElementById(textId);
    if (!box || !txt) return;
    if (!msg) {
      box.classList.add("hidden");
      txt.textContent = "";
    } else {
      txt.textContent = msg;
      box.classList.remove("hidden");
    }
  },

  _setInlineError(inputId, errId, msg) {
    const inp = document.getElementById(inputId);
    const err = document.getElementById(errId);
    if (inp) inp.classList.toggle("is-invalid", !!msg);
    if (err) {
      err.textContent = msg || "";
      err.classList.toggle("hidden", !msg);
    }
  },

  // --------------------------------------------------------------------------
  // LOGOUT
  // --------------------------------------------------------------------------
  confirmLogout() {
    const prof = DataStore.getProfile();
    if (window.App && App.openModal) {
      App.openModal(
        "Log Out",
        `<div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
          <p style="margin-bottom:10px;">Are you sure you want to log out of your <strong>Community Health Worker</strong> account?</p>
          <div style="background:var(--bg-surface-secondary); border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; font-size:12.5px; color:var(--text-primary);">
            <strong>${DataStore.escapeHtml(prof.name)}</strong> &bull; ${DataStore.escapeHtml(prof.id)}
          </div>
        </div>`,
        `
          <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
          <button type="button" class="btn btn-danger" onclick="Auth.logoutNow()">Log Out</button>
        `
      );
    } else {
      this.logoutNow();
    }
  },

  logoutNow() {
    DataStore.logActivity("Log Out", "User logged out of CHW Portal");
    this.clearSession();
    if (window.App) {
      App.closeModal();
      App.showToast("Logged Out", "You have been safely signed out.", "info");
    }
    this._notice = { type: "success", text: "You have been logged out safely." };
    this.showLoginView("login");
  },

  openUnauthLostDeviceModal() {
    const devices = DataStore.getDevices();
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Report Lost or Stolen Device",
      `
      <div class="alert-box danger" style="margin-bottom:12px;">
        <i data-lucide="alert-triangle"></i>
        <span><strong>Warning:</strong> Reporting a device will immediately revoke access and invalidate remembered sessions (simulated).</span>
      </div>
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="uldId">Registered Email or Mobile (Identity Verification) *</label>
          <input type="text" id="uldId" placeholder="e.g. chw@medora.demo or 9876543210">
        </div>
        <div class="chw-form-field">
          <label for="uldDevice">Select Device *</label>
          <select id="uldDevice">${devices.map(d => `<option value="${esc(d.id)}">${esc(d.name)} (${esc(d.status)})</option>`).join("")}</select>
        </div>
        <div class="chw-form-field">
          <label for="uldType">Incident Type *</label>
          <select id="uldType"><option>Lost</option><option>Stolen</option></select>
        </div>
        <div class="chw-form-field">
          <label for="uldTime">Last Known Date &amp; Time</label>
          <input type="datetime-local" id="uldTime">
        </div>
        <div class="chw-form-field">
          <label for="uldLoc">Last Known Location (optional)</label>
          <input type="text" id="uldLoc" placeholder="Area or landmark">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="uldRemarks">Additional Remarks</label>
          <input type="text" id="uldRemarks" placeholder="Optional details">
        </div>
      </div>
      <div class="secondary-info" style="margin-top:8px;">Phone unavailable? Contact IT Security Helpdesk (Ext: 1001) for administrator-assisted recovery.</div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="Auth.submitUnauthLostDevice()">Report &amp; Revoke Access</button>
      `
    );
  },

  submitUnauthLostDevice() {
    const raw = (document.getElementById("uldId")?.value || "").trim();
    const check = this.validateIdentifier(raw);
    if (!check.ok || !this._findAccountForRecovery(check)) {
      App.showToast("Verification Failed", "Enter your registered CHW email or mobile number.", "warning");
      return;
    }
    const inc = DataStore.reportLostDevice({
      deviceId: document.getElementById("uldDevice")?.value,
      incidentType: document.getElementById("uldType")?.value || "Lost",
      lastSeenAt: document.getElementById("uldTime")?.value || "",
      location: (document.getElementById("uldLoc")?.value || "").trim(),
      remarks: (document.getElementById("uldRemarks")?.value || "").trim(),
      reportedFromUnauth: true
    });
    this.clearSession();
    if (!inc) return;
    App.openModal(
      "Security Incident Confirmed",
      `
      <div style="font-size:13px; line-height:1.6;">
        <div class="alert-box success" style="margin-bottom:10px;"><i data-lucide="shield-check"></i><span>Access revoked for <strong>${DataStore.escapeHtml(inc.deviceName)}</strong>.</span></div>
        <div><strong>Incident Reference:</strong> <span class="font-mono">${DataStore.escapeHtml(inc.refNo)}</span></div>
        <div><strong>Incident Type:</strong> ${DataStore.escapeHtml(inc.incidentType)}</div>
        <div><strong>Server Revocation:</strong> ${DataStore.escapeHtml(inc.revocationStatus)}</div>
        <div><strong>Remote Device Protection:</strong> ${DataStore.escapeHtml(inc.remoteWipeStatus)}</div>
        <div class="secondary-info" style="margin-top:8px;">Offline data cannot be wiped until the device reconnects. Approved identity recovery is required before restoring access.</div>
      </div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Done</button>`
    );
  }
};

window.Auth = Auth;
