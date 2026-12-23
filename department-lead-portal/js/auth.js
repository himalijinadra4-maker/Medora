/**
 * AUTH.JS — AUTHENTICATION UI CONTROLLER, MANDATORY MFA & ROUTE GUARD
 * Department Lead Portal — Medora Hospital Management System
 */

const Auth = {
  _step: "login", // login | mfa_otp | forgot_identifier | forgot_otp | forgot_new_password | forgot_success
  _otpTimerId: null,
  _sessionCheckTimerId: null,
  _lastTouchAt: 0,
  _alert: null, // { type: 'error'|'success'|'info'|'warning', message: string }

  init() {
    this.bindGlobalEvents();
    this.startSessionMonitor();

    if (AuthService.isSessionValid()) {
      this.enterAuthenticatedShell();
    } else {
      const wasExpired = AuthService.isSessionExpired();
      if (wasExpired) {
        AuthService.clearSession("SESSION_EXPIRED");
        this._alert = {
          type: "warning",
          message: "Your session expired due to inactivity. Please sign in again."
        };
      }
      this.showLoginView("login");
    }
  },

  bindGlobalEvents() {
    const headerLogout = document.getElementById("headerLogoutBtn");
    if (headerLogout) {
      headerLogout.addEventListener("click", (e) => {
        e.preventDefault();
        this.logout();
      });
    }

    // Prevent access via browser back/forward navigation or bfcache restore
    window.addEventListener("popstate", () => this.enforceRouteGuard());
    window.addEventListener("hashchange", () => this.enforceRouteGuard());
    window.addEventListener("pageshow", (e) => {
      if (e.persisted || !AuthService.isSessionValid()) {
        this.enforceRouteGuard();
      }
    });

    // Activity tracking for session timeout
    const touchHandler = () => {
      if (!AuthService.isSessionValid()) return;
      const now = Date.now();
      if (now - this._lastTouchAt > 10000) {
        this._lastTouchAt = now;
        AuthService.touchSession();
      }
    };
    document.addEventListener("click", touchHandler, { passive: true });
    document.addEventListener("keydown", touchHandler, { passive: true });
  },

  startSessionMonitor() {
    if (this._sessionCheckTimerId) clearInterval(this._sessionCheckTimerId);
    this._sessionCheckTimerId = setInterval(() => {
      const appShell = document.getElementById("appShell");
      if (!appShell || appShell.classList.contains("hidden")) return;

      if (!AuthService.isSessionValid()) {
        const expired = AuthService.isSessionExpired();
        AuthService.clearSession(expired ? "SESSION_EXPIRED" : "LOGOUT");
        this._alert = {
          type: "warning",
          message: expired
            ? "Your session expired due to inactivity. Please sign in again."
            : "Your session is no longer active. Please sign in."
        };
        this.showLoginView("login");
      }
    }, 15000);
  },

  isAuthenticated() {
    return AuthService.isSessionValid();
  },

  enforceRouteGuard() {
    if (AuthService.isSessionValid()) {
      return true;
    }

    const hash = String(window.location.hash || "").replace(/^#/, "").trim();
    if (hash && hash !== "login") {
      DataStore.recordAuthEvent(
        "UNAUTHORIZED_ROUTE_BLOCKED",
        `Blocked unauthenticated access attempt to #${hash}`,
        "Blocked"
      );
      if (!this._alert) {
        this._alert = {
          type: "error",
          message: "Authentication and MFA verification are required before accessing portal pages."
        };
      }
    }

    this.showLoginView(this._step === "login" || !this._step ? "login" : this._step);
    return false;
  },

  enterAuthenticatedShell() {
    this._stopOtpTimer();
    this._alert = null;

    const loginView = document.getElementById("loginView");
    const appShell = document.getElementById("appShell");
    if (loginView) loginView.classList.add("hidden");
    if (appShell) appShell.classList.remove("hidden");

    if (window.App) {
      App.updateHeaderProfile();
      App.renderHeaderNotifList();
    }

    if (window.Navigation) {
      Navigation.init();
    }
  },

  showLoginView(step = "login") {
    this._step = step;
    this._stopOtpTimer();

    const appShell = document.getElementById("appShell");
    const loginView = document.getElementById("loginView");
    const mainContent = document.getElementById("mainContent");

    if (appShell) appShell.classList.add("hidden");
    if (mainContent) mainContent.innerHTML = "";
    if (loginView) loginView.classList.remove("hidden");

    if (window.location.hash !== "#login") {
      try {
        history.replaceState({ page: "login" }, "", "#login");
      } catch (e) {
        window.location.hash = "login";
      }
    }

    this.renderStep();
  },

  renderStep() {
    const container = document.getElementById("authContainer");
    if (!container) return;

    const alertHtml = this._renderAlertHtml();

    if (this._step === "login") {
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="shield-check"></i>
            <span>Medora &bull; Department Lead Portal</span>
          </div>
          <h3>Sign in to your workspace</h3>
          <p>Enter your Medora Employee ID or institutional email to continue.</p>
        </div>

        <div class="demo-credential-banner">
          <i data-lucide="info"></i>
          <div>
            <strong>Demo Credentials (Department Lead):</strong><br>
            ID / Email: <code>DLEAD-2041</code> or <code>d.patel@medora.health</code><br>
            Password: <code>MedoraLead@2026</code> &bull; Mandatory 6-digit OTP follows login.
          </div>
        </div>

        ${alertHtml}

        <form id="loginForm" class="login-form" novalidate>
          <div class="form-group">
            <label for="loginIdentifier">Employee ID or Email</label>
            <div class="input-icon-wrapper">
              <i data-lucide="user"></i>
              <input type="text" id="loginIdentifier" class="form-control" placeholder="e.g. DLEAD-2041 or d.patel@medora.health" autocomplete="username" required>
            </div>
          </div>

          <div class="form-group">
            <div class="label-row">
              <label for="loginPassword">Password</label>
              <a href="#forgot-password" id="forgotPasswordLink" class="text-link">Forgot Password?</a>
            </div>
            <div class="input-icon-wrapper password-input-wrap">
              <i data-lucide="lock"></i>
              <input type="password" id="loginPassword" class="form-control" placeholder="Enter your password" autocomplete="current-password" required>
              <button type="button" id="toggleLoginPassBtn" class="password-toggle-btn" title="Show or hide password" aria-label="Show or hide password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <button type="submit" id="loginSubmitBtn" class="btn btn-primary btn-block" style="height:40px; font-weight:600; margin-top:6px;">
            Continue to Verification
          </button>
        </form>

        <div class="login-disclaimer">
          Authorized Medora Hospital Department Leads only. All sign-in events are audited.
        </div>
      `;

      this._bindLoginEvents();
    } else if (this._step === "mfa_otp" || this._step === "forgot_otp") {
      const meta = AuthService.getActiveChallengeMeta();
      if (!meta) {
        this._alert = { type: "error", message: "Verification session expired. Please start again." };
        this.showLoginView(this._step === "forgot_otp" ? "forgot_identifier" : "login");
        return;
      }

      const isMfa = this._step === "mfa_otp";
      container.innerHTML = `
        <button type="button" id="otpBackToLoginBtn" class="auth-back-btn">
          <i data-lucide="arrow-left"></i>
          <span>Back to Login</span>
        </button>

        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="smartphone"></i>
            <span>${isMfa ? "Mandatory MFA Verification" : "Password Reset Verification"}</span>
          </div>
          <h3>Enter 6-Digit Verification Code</h3>
          <p>
            A one-time verification code has been sent to your registered contact:
            <strong>${meta.maskedEmail}</strong> and <strong>${meta.maskedPhone}</strong>.
          </p>
        </div>

        <div class="demo-credential-banner">
          <i data-lucide="key-round"></i>
          <div>
            <strong>Demo OTP Simulation:</strong><br>
            Your temporary 6-digit verification code is <code id="demoOtpDisplay">${meta.demoOtp}</code>
          </div>
        </div>

        ${alertHtml}

        <form id="otpForm" class="login-form" novalidate>
          <label>6-Digit Verification Code</label>
          <div class="otp-input-group" id="otpInputGroup">
            <input type="text" inputmode="numeric" maxlength="1" class="otp-digit" aria-label="OTP digit 1" autocomplete="one-time-code">
            <input type="text" inputmode="numeric" maxlength="1" class="otp-digit" aria-label="OTP digit 2">
            <input type="text" inputmode="numeric" maxlength="1" class="otp-digit" aria-label="OTP digit 3">
            <input type="text" inputmode="numeric" maxlength="1" class="otp-digit" aria-label="OTP digit 4">
            <input type="text" inputmode="numeric" maxlength="1" class="otp-digit" aria-label="OTP digit 5">
            <input type="text" inputmode="numeric" maxlength="1" class="otp-digit" aria-label="OTP digit 6">
          </div>

          <div class="otp-meta-row">
            <span class="otp-timer-badge ${meta.isExpired ? "is-expired" : ""}" id="otpTimerBadge">
              <i data-lucide="clock" style="width:12px; height:12px;"></i>
              <span id="otpCountdownText">${this._formatSeconds(meta.remainingSeconds)}</span>
            </span>
            <span id="otpAttemptsText" style="font-size:11.5px; color:var(--text-secondary);">
              ${meta.attemptsRemaining} of ${meta.maxAttempts} attempts remaining
            </span>
          </div>

          <button type="submit" id="otpSubmitBtn" class="btn btn-primary btn-block" style="height:40px; font-weight:600;" ${meta.isLocked ? "disabled" : ""}>
            ${isMfa ? "Verify &amp; Open Dashboard" : "Verify OTP"}
          </button>

          <div style="display:flex; justify-content:center; margin-top:14px;">
            <button type="button" id="resendOtpBtn" class="btn-text-sm" style="font-size:12.5px; font-weight:600; color:var(--accent); background:none; border:none; cursor:pointer;">
              Didn't receive the code? Resend OTP
            </button>
          </div>
        </form>
      `;

      this._bindOtpEvents(isMfa);
      this._startOtpCountdown();
    } else if (this._step === "forgot_identifier") {
      container.innerHTML = `
        <button type="button" id="forgotBackToLoginBtn" class="auth-back-btn">
          <i data-lucide="arrow-left"></i>
          <span>Back to Login</span>
        </button>

        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="key-round"></i>
            <span>Account Recovery</span>
          </div>
          <h3>Reset your password</h3>
          <p>Enter your registered Employee ID or institutional email to receive a 6-digit verification code.</p>
        </div>

        ${alertHtml}

        <form id="forgotIdForm" class="login-form" novalidate>
          <div class="form-group">
            <label for="forgotIdentifier">Registered Employee ID or Email</label>
            <div class="input-icon-wrapper">
              <i data-lucide="mail"></i>
              <input type="text" id="forgotIdentifier" class="form-control" placeholder="e.g. DLEAD-2041 or d.patel@medora.health" required>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block" style="height:40px; font-weight:600;">
            Send Verification OTP
          </button>
        </form>
      `;

      this._bindForgotIdentifierEvents();
    } else if (this._step === "forgot_new_password") {
      container.innerHTML = `
        <button type="button" id="resetBackToLoginBtn" class="auth-back-btn">
          <i data-lucide="arrow-left"></i>
          <span>Back to Login</span>
        </button>

        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="lock"></i>
            <span>Create New Password</span>
          </div>
          <h3>Set a new password</h3>
          <p>Choose a strong password (minimum 8 characters with uppercase, lowercase, number, and symbol).</p>
        </div>

        ${alertHtml}

        <form id="forgotResetForm" class="login-form" novalidate>
          <div class="form-group">
            <label for="resetNewPassword">New Password</label>
            <div class="input-icon-wrapper password-input-wrap">
              <i data-lucide="lock"></i>
              <input type="password" id="resetNewPassword" class="form-control" placeholder="Enter new password" required>
              <button type="button" class="password-toggle-btn" data-toggle-target="resetNewPassword" aria-label="Show or hide password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <div class="form-group">
            <label for="resetConfirmPassword">Confirm New Password</label>
            <div class="input-icon-wrapper password-input-wrap">
              <i data-lucide="lock"></i>
              <input type="password" id="resetConfirmPassword" class="form-control" placeholder="Re-enter new password" required>
              <button type="button" class="password-toggle-btn" data-toggle-target="resetConfirmPassword" aria-label="Show or hide password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block" style="height:40px; font-weight:600;">
            Update Password
          </button>
        </form>
      `;

      this._bindForgotNewPasswordEvents();
    } else if (this._step === "forgot_success") {
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="check-circle-2"></i>
            <span>Password Updated</span>
          </div>
          <h3>Password Reset Complete</h3>
          <p>Your Department Lead Portal password has been updated securely.</p>
        </div>

        <div class="alert-box success">
          <i data-lucide="check-circle-2"></i>
          <span>You can now sign in with your new password and complete MFA verification.</span>
        </div>

        <button type="button" id="returnToLoginSuccessBtn" class="btn btn-primary btn-block" style="height:40px; font-weight:600;">
          Return to Login
        </button>
      `;

      const retBtn = document.getElementById("returnToLoginSuccessBtn");
      if (retBtn) {
        retBtn.addEventListener("click", () => {
          this._alert = null;
          this.showLoginView("login");
        });
      }
    }

    if (window.lucide) lucide.createIcons();
  },

  _renderAlertHtml() {
    if (!this._alert || !this._alert.message) return "";
    const iconMap = {
      error: "alert-circle",
      warning: "alert-triangle",
      success: "check-circle-2",
      info: "info"
    };
    const icon = iconMap[this._alert.type] || "info";
    return `
      <div class="alert-box ${this._alert.type}" role="alert">
        <i data-lucide="${icon}"></i>
        <span>${this._alert.message}</span>
      </div>
    `;
  },

  _bindLoginEvents() {
    const form = document.getElementById("loginForm");
    const toggleBtn = document.getElementById("toggleLoginPassBtn");
    const passInput = document.getElementById("loginPassword");
    const forgotLink = document.getElementById("forgotPasswordLink");

    if (toggleBtn && passInput) {
      toggleBtn.addEventListener("click", () => {
        const isPass = passInput.type === "password";
        passInput.type = isPass ? "text" : "password";
        toggleBtn.innerHTML = `<i data-lucide="${isPass ? "eye-off" : "eye"}"></i>`;
        if (window.lucide) lucide.createIcons();
      });
    }

    if (forgotLink) {
      forgotLink.addEventListener("click", (e) => {
        e.preventDefault();
        this._alert = null;
        this._step = "forgot_identifier";
        this.renderStep();
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const identifier = document.getElementById("loginIdentifier").value;
        const password = document.getElementById("loginPassword").value;
        const res = AuthService.verifyCredentials(identifier, password);

        if (!res.ok) {
          this._alert = { type: "error", message: res.message };
          this.renderStep();
          const idEl = document.getElementById("loginIdentifier");
          if (idEl) idEl.value = identifier;
          return;
        }

        this._alert = null;
        this._step = "mfa_otp";
        this.renderStep();
      });
    }
  },

  _bindOtpEvents(isMfa) {
    const digits = Array.from(document.querySelectorAll("#otpInputGroup .otp-digit"));
    const form = document.getElementById("otpForm");
    const backBtn = document.getElementById("otpBackToLoginBtn");
    const resendBtn = document.getElementById("resendOtpBtn");

    if (digits.length > 0) {
      digits[0].focus();
      digits.forEach((input, idx) => {
        input.addEventListener("input", (e) => {
          const val = e.target.value.replace(/\D/g, "");
          e.target.value = val.slice(0, 1);
          input.classList.remove("is-error");
          if (val && idx < digits.length - 1) {
            digits[idx + 1].focus();
          }
        });

        input.addEventListener("keydown", (e) => {
          if (e.key === "Backspace" && !input.value && idx > 0) {
            digits[idx - 1].focus();
          }
        });

        input.addEventListener("paste", (e) => {
          const pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 6);
          if (pasted.length > 0) {
            e.preventDefault();
            pasted.split("").forEach((ch, i) => {
              if (digits[i]) digits[i].value = ch;
            });
            const nextIdx = Math.min(pasted.length, digits.length - 1);
            digits[nextIdx].focus();
          }
        });
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        AuthService._activeChallenge = null;
        this._alert = null;
        this.showLoginView("login");
      });
    }

    if (resendBtn) {
      resendBtn.addEventListener("click", () => {
        const res = AuthService.resendOtp();
        if (!res.ok) {
          this._alert = { type: "error", message: res.message };
          this.renderStep();
          return;
        }
        this._alert = { type: "info", message: "A new 6-digit verification code has been sent." };
        this.renderStep();
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = digits.map(d => d.value).join("");
        const res = AuthService.verifyOtp(code);

        if (!res.ok) {
          this._alert = { type: "error", message: res.message };
          this.renderStep();
          document.querySelectorAll("#otpInputGroup .otp-digit").forEach(d => d.classList.add("is-error"));
          return;
        }

        if (isMfa) {
          this.enterAuthenticatedShell();
          try {
            history.replaceState({ page: "dashboard" }, "", "#dashboard");
          } catch (err) {
            window.location.hash = "dashboard";
          }
          if (window.Navigation) Navigation.navigateTo("dashboard");
          if (window.App) {
            App.showToast("Signed In", "MFA verification complete. Welcome to the Department Lead Portal.", "success");
          }
        } else {
          this._stopOtpTimer();
          this._alert = null;
          this._step = "forgot_new_password";
          this.renderStep();
        }
      });
    }
  },

  _bindForgotIdentifierEvents() {
    const backBtn = document.getElementById("forgotBackToLoginBtn");
    const form = document.getElementById("forgotIdForm");

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        this._alert = null;
        this.showLoginView("login");
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const identifier = document.getElementById("forgotIdentifier").value;
        const res = AuthService.initiatePasswordReset(identifier);
        if (!res.ok) {
          this._alert = { type: "error", message: res.message };
          this.renderStep();
          return;
        }
        this._alert = null;
        this._step = "forgot_otp";
        this.renderStep();
      });
    }
  },

  _bindForgotNewPasswordEvents() {
    const backBtn = document.getElementById("resetBackToLoginBtn");
    const form = document.getElementById("forgotResetForm");

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        AuthService._activeChallenge = null;
        this._alert = null;
        this.showLoginView("login");
      });
    }

    document.querySelectorAll(".password-toggle-btn[data-toggle-target]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.getAttribute("data-toggle-target"));
        if (!target) return;
        const isPass = target.type === "password";
        target.type = isPass ? "text" : "password";
        btn.innerHTML = `<i data-lucide="${isPass ? "eye-off" : "eye"}"></i>`;
        if (window.lucide) lucide.createIcons();
      });
    });

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const newPass = document.getElementById("resetNewPassword").value;
        const confirmPass = document.getElementById("resetConfirmPassword").value;
        const res = AuthService.completePasswordReset(newPass, confirmPass);
        if (!res.ok) {
          this._alert = { type: "error", message: res.message };
          this.renderStep();
          return;
        }
        this._alert = null;
        this._step = "forgot_success";
        this.renderStep();
      });
    }
  },

  _startOtpCountdown() {
    this._stopOtpTimer();
    this._otpTimerId = setInterval(() => {
      const meta = AuthService.getActiveChallengeMeta();
      const badge = document.getElementById("otpTimerBadge");
      const textEl = document.getElementById("otpCountdownText");
      if (!meta || !textEl) {
        this._stopOtpTimer();
        return;
      }

      textEl.textContent = meta.isExpired ? "Expired" : this._formatSeconds(meta.remainingSeconds);
      if (meta.isExpired && badge) {
        badge.classList.add("is-expired");
        this._stopOtpTimer();
      }
    }, 1000);
  },

  _stopOtpTimer() {
    if (this._otpTimerId) {
      clearInterval(this._otpTimerId);
      this._otpTimerId = null;
    }
  },

  _formatSeconds(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  },

  logout() {
    const prof = DataStore.getProfile();
    const hosp = DataStore.getActiveHospital();
    if (window.App && App.openModal) {
      App.openModal(
        "Confirm Sign Out",
        `
        <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
            <i data-lucide="shield-check" style="width:20px; height:20px; color:var(--accent);"></i>
            <strong style="color:var(--text-primary); font-size:14px;">${prof.name} &mdash; ${prof.department}</strong>
          </div>
          <p style="margin:0;">
            Are you sure you want to sign out of <strong>${hosp}</strong>? Your authenticated session will be cleared and MFA verification will be required on your next sign-in.
          </p>
        </div>
        `,
        `
          <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
          <button type="button" class="btn btn-danger" onclick="Auth.confirmLogout()">Sign Out</button>
        `
      );
      if (window.lucide) lucide.createIcons();
    } else {
      this.confirmLogout();
    }
  },

  confirmLogout() {
    if (window.App) App.closeModal();
    AuthService.clearSession("LOGOUT");
    this._alert = {
      type: "info",
      message: "You have been signed out securely. Please sign in to continue."
    };
    this.showLoginView("login");
  }
};

window.Auth = Auth;
