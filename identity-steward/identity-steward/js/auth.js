/**
 * AUTH.JS — Identity Steward Portal Authentication Module (IDS-P1-001)
 * Simulated frontend authentication structured for future backend integration.
 */

window.Auth = (() => {
  const STORAGE_KEYS = {
    SESSION: "medora_ids_session",
    LOGGED_OUT: "medora_ids_logged_out",
    PASSWORD: "medora_ids_demo_password"
  };

  // Demo account (can be replaced by backend API responses)
  const DEMO_USER = {
    employeeId: "IDS-2048",
    email: "steward@medora.org",
    name: "Alex Morgan",
    initials: "AM",
    role: "Identity Steward",
    department: "Identity & Access Governance",
    maskedEmail: "s***d@medora.org",
    maskedPhone: "+1 (***) ***-4821",
    defaultPassword: "Medora@2026"
  };

  const DEMO_OTP = "482910";
  const OTP_TTL_SECONDS = 60;

  // Ephemeral state for multi-step auth flows (never persisted as authenticated)
  const flowState = {
    view: "login", // login | mfa | forgot | otp | reset
    pendingLoginUser: null,
    pendingForgotIdentity: null,
    pendingNewPassword: null,
    mfaContext: "login", // login | change-password
    otpCode: DEMO_OTP,
    otpExpiresAt: 0,
    timerId: null,
    bannerMessage: null // { type: 'success'|'error', text: string }
  };

  function getStoredPassword() {
    return localStorage.getItem(STORAGE_KEYS.PASSWORD) || DEMO_USER.defaultPassword;
  }

  function setStoredPassword(newPassword) {
    localStorage.setItem(STORAGE_KEYS.PASSWORD, newPassword);
  }

  function isAuthenticated() {
    if (sessionStorage.getItem(STORAGE_KEYS.LOGGED_OUT) === "1") return false;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.SESSION);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.authenticated && parsed.mfaVerified);
    } catch {
      return false;
    }
  }

  function getSessionUser() {
    if (!isAuthenticated()) return null;
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SESSION)).user;
    } catch {
      return null;
    }
  }

  function createSession() {
    sessionStorage.removeItem(STORAGE_KEYS.LOGGED_OUT);
    sessionStorage.setItem(
      STORAGE_KEYS.SESSION,
      JSON.stringify({
        authenticated: true,
        mfaVerified: true,
        loginAt: new Date().toISOString(),
        user: {
          employeeId: DEMO_USER.employeeId,
          email: DEMO_USER.email,
          name: DEMO_USER.name,
          initials: DEMO_USER.initials,
          role: DEMO_USER.role,
          department: DEMO_USER.department
        }
      })
    );
  }

  function clearSession() {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    sessionStorage.setItem(STORAGE_KEYS.LOGGED_OUT, "1");
    flowState.pendingLoginUser = null;
    flowState.pendingForgotIdentity = null;
    flowState.pendingNewPassword = null;
    stopOtpTimer();
  }

  function matchesIdentity(input) {
    const val = (input || "").trim().toLowerCase();
    return (
      val === DEMO_USER.employeeId.toLowerCase() ||
      val === DEMO_USER.email.toLowerCase()
    );
  }

  function validatePasswordStrength(pw) {
    const rules = {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      lower: /[a-z]/.test(pw),
      numberOrSpecial: /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(pw)
    };
    const valid = rules.length && rules.upper && rules.lower && rules.numberOrSpecial;
    return { valid, rules };
  }

  function stopOtpTimer() {
    if (flowState.timerId) {
      clearInterval(flowState.timerId);
      flowState.timerId = null;
    }
  }

  function issueOtp() {
    flowState.otpCode = DEMO_OTP;
    flowState.otpExpiresAt = Date.now() + OTP_TTL_SECONDS * 1000;
  }

  function startOtpTimer(timerElId, resendBtnId) {
    stopOtpTimer();
    const update = () => {
      const timerEl = document.getElementById(timerElId);
      const resendBtn = document.getElementById(resendBtnId);
      if (!timerEl) {
        stopOtpTimer();
        return;
      }
      const remaining = Math.max(0, Math.ceil((flowState.otpExpiresAt - Date.now()) / 1000));
      if (remaining > 0) {
        const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
        const secs = String(remaining % 60).padStart(2, "0");
        timerEl.textContent = `Expires in ${mins}:${secs}`;
        timerEl.classList.remove("expired");
        if (resendBtn) {
          resendBtn.disabled = true;
          resendBtn.textContent = `Resend Code (${remaining}s)`;
        }
      } else {
        timerEl.textContent = "Code expired";
        timerEl.classList.add("expired");
        if (resendBtn) {
          resendBtn.disabled = false;
          resendBtn.textContent = "Resend Code";
        }
        stopOtpTimer();
      }
    };
    update();
    flowState.timerId = setInterval(update, 1000);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderBanner() {
    if (!flowState.bannerMessage) return "";
    const { type, text } = flowState.bannerMessage;
    const icon = type === "success" ? "check-circle-2" : "alert-circle";
    return `
      <div class="alert-box ${type}">
        <i data-lucide="${icon}"></i>
        <span>${escapeHtml(text)}</span>
      </div>
    `;
  }

  function renderOtpInputs(prefix) {
    let html = `<div class="otp-input-group" data-otp-group="${prefix}">`;
    for (let i = 0; i < 6; i++) {
      html += `<input type="text" inputmode="numeric" maxlength="1" class="otp-digit" id="${prefix}Otp${i}" aria-label="Digit ${i + 1}" autocomplete="one-time-code">`;
    }
    html += `</div>`;
    return html;
  }

  function bindOtpInputs(prefix) {
    const inputs = Array.from({ length: 6 }, (_, i) => document.getElementById(`${prefix}Otp${i}`)).filter(Boolean);
    if (!inputs.length) return;

    inputs.forEach((input, idx) => {
      input.addEventListener("input", (e) => {
        const cleaned = e.target.value.replace(/\D/g, "");
        e.target.value = cleaned.slice(-1);
        if (e.target.value && idx < inputs.length - 1) {
          inputs[idx + 1].focus();
        }
      });

      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !e.target.value && idx > 0) {
          inputs[idx - 1].focus();
        }
      });

      input.addEventListener("paste", (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 6);
        if (!pasted) return;
        pasted.split("").forEach((ch, i) => {
          if (inputs[i]) inputs[i].value = ch;
        });
        const focusIdx = Math.min(pasted.length, inputs.length - 1);
        inputs[focusIdx].focus();
      });
    });

    inputs[0].focus();
  }

  function getOtpValue(prefix) {
    return Array.from({ length: 6 }, (_, i) => {
      const el = document.getElementById(`${prefix}Otp${i}`);
      return el ? el.value.trim() : "";
    }).join("");
  }

  function bindPasswordToggles(root = document) {
    root.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-toggle-password");
        const input = document.getElementById(targetId);
        if (!input) return;
        const isPassword = input.type === "password";
        input.type = isPassword ? "text" : "password";
        btn.innerHTML = `<i data-lucide="${isPassword ? "eye-off" : "eye"}"></i>`;
        btn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
        if (window.lucide) lucide.createIcons();
      });
    });
  }

  // =========================================================================
  // AUTH VIEW RENDERERS
  // =========================================================================
  function showAuthView(viewName, bannerMessage = null) {
    flowState.view = viewName;
    flowState.bannerMessage = bannerMessage;

    const authView = document.getElementById("authView");
    const appShell = document.getElementById("appShell");
    if (appShell) appShell.classList.add("hidden");
    if (authView) authView.classList.remove("hidden");

    renderAuthForm();
  }

  function renderAuthForm() {
    const container = document.getElementById("authFormContainer");
    if (!container) return;

    if (flowState.view === "login") {
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="shield"></i>
            <span>Identity Steward Portal</span>
          </div>
          <h3>Sign In</h3>
          <p>Enter your Employee ID or Email and password to continue.</p>
        </div>

        <div class="demo-credential-banner">
          <i data-lucide="info"></i>
          <div>
            <strong>Demo Credentials:</strong> <code>${DEMO_USER.employeeId}</code> or <code>${DEMO_USER.email}</code> &bull; Password: <code>${escapeHtml(getStoredPassword())}</code> &bull; OTP: <code>${DEMO_OTP}</code>
          </div>
        </div>

        ${renderBanner()}
        <div id="loginErrorBox" class="alert-box error hidden">
          <i data-lucide="alert-circle"></i>
          <span id="loginErrorText"></span>
        </div>

        <form id="loginForm" class="login-form" novalidate>
          <div class="form-group">
            <label for="loginIdentity">Employee ID or Email</label>
            <input type="text" id="loginIdentity" class="form-control" placeholder="e.g. IDS-2048 or steward@medora.org" value="${DEMO_USER.employeeId}" autocomplete="username">
            <span id="loginIdentityError" class="field-error hidden"></span>
          </div>

          <div class="form-group">
            <div class="label-row">
              <label for="loginPassword">Password</label>
              <a href="#forgot-password" id="goToForgotLink" class="text-link">Forgot Password?</a>
            </div>
            <div class="input-password-wrap">
              <input type="password" id="loginPassword" class="form-control" placeholder="Enter your password" value="${escapeHtml(getStoredPassword())}" autocomplete="current-password">
              <button type="button" class="password-toggle-btn" data-toggle-password="loginPassword" aria-label="Show password">
                <i data-lucide="eye"></i>
              </button>
            </div>
            <span id="loginPasswordError" class="field-error hidden"></span>
          </div>

          <button type="submit" class="btn btn-primary btn-block">Sign In</button>
        </form>

        <div class="login-disclaimer">
          Two-step verification (MFA) is required after sign-in and cannot be skipped.
        </div>
      `;

      bindPasswordToggles(container);
      document.getElementById("goToForgotLink").addEventListener("click", (e) => {
        e.preventDefault();
        showAuthView("forgot");
      });
      document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
    } else if (flowState.view === "mfa") {
      const isChangePw = flowState.mfaContext === "change-password";
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="shield-check"></i>
            <span>Two-Step Verification</span>
          </div>
          <h3>Verify Your Identity</h3>
          <p>${isChangePw ? "Enter the 6-digit code to confirm your password change." : "Enter the 6-digit verification code sent to your registered contact."}</p>
        </div>

        <div class="masked-target-box">
          <i data-lucide="mail"></i>
          <div>
            Sent to <strong>${DEMO_USER.maskedEmail}</strong> and <strong>${DEMO_USER.maskedPhone}</strong><br>
            <span>Demo verification code: <code>${DEMO_OTP}</code></span>
          </div>
        </div>

        ${renderBanner()}
        <div id="mfaErrorBox" class="alert-box error hidden">
          <i data-lucide="alert-circle"></i>
          <span id="mfaErrorText"></span>
        </div>

        <form id="mfaForm" class="login-form" novalidate>
          <div class="form-group">
            <label>6-Digit Verification Code</label>
            ${renderOtpInputs("mfa")}
            <span id="mfaCodeError" class="field-error hidden"></span>
          </div>

          <div class="otp-meta-row">
            <span id="mfaTimer" class="otp-timer"></span>
            <button type="button" id="mfaResendBtn" class="btn btn-secondary btn-sm">Resend Code</button>
          </div>

          <div class="auth-actions-stack">
            <button type="submit" class="btn btn-primary btn-block">Verify &amp; Continue</button>
            <button type="button" id="mfaBackBtn" class="btn btn-secondary btn-block">Back to Login</button>
          </div>
        </form>
      `;

      bindOtpInputs("mfa");
      startOtpTimer("mfaTimer", "mfaResendBtn");

      document.getElementById("mfaResendBtn").addEventListener("click", () => {
        issueOtp();
        flowState.bannerMessage = { type: "success", text: "A new 6-digit verification code has been sent." };
        renderAuthForm();
      });

      document.getElementById("mfaBackBtn").addEventListener("click", () => {
        stopOtpTimer();
        flowState.pendingLoginUser = null;
        flowState.pendingNewPassword = null;
        flowState.mfaContext = "login";
        showAuthView("login");
      });

      document.getElementById("mfaForm").addEventListener("submit", handleMfaSubmit);
    } else if (flowState.view === "forgot") {
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="key-round"></i>
            <span>Account Recovery</span>
          </div>
          <h3>Forgot Password</h3>
          <p>Enter your registered Email or Employee ID to receive a verification code.</p>
        </div>

        ${renderBanner()}
        <div id="forgotErrorBox" class="alert-box error hidden">
          <i data-lucide="alert-circle"></i>
          <span id="forgotErrorText"></span>
        </div>

        <form id="forgotForm" class="login-form" novalidate>
          <div class="form-group">
            <label for="forgotIdentity">Registered Email or Employee ID</label>
            <input type="text" id="forgotIdentity" class="form-control" placeholder="e.g. steward@medora.org or IDS-2048" value="${DEMO_USER.email}">
            <span id="forgotIdentityError" class="field-error hidden"></span>
          </div>

          <div class="auth-actions-stack">
            <button type="submit" class="btn btn-primary btn-block">Send Verification Code</button>
            <button type="button" id="forgotBackBtn" class="btn btn-secondary btn-block">Back to Login</button>
          </div>
        </form>
      `;

      document.getElementById("forgotBackBtn").addEventListener("click", () => showAuthView("login"));
      document.getElementById("forgotForm").addEventListener("submit", handleForgotSubmit);
    } else if (flowState.view === "otp") {
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="mail-check"></i>
            <span>OTP Verification</span>
          </div>
          <h3>Enter Verification Code</h3>
          <p>We sent a 6-digit code to verify your password reset request.</p>
        </div>

        <div class="masked-target-box">
          <i data-lucide="smartphone"></i>
          <div>
            Sent to <strong>${DEMO_USER.maskedEmail}</strong> and <strong>${DEMO_USER.maskedPhone}</strong><br>
            <span>Demo OTP: <code>${DEMO_OTP}</code></span>
          </div>
        </div>

        ${renderBanner()}
        <div id="otpErrorBox" class="alert-box error hidden">
          <i data-lucide="alert-circle"></i>
          <span id="otpErrorText"></span>
        </div>

        <form id="otpForm" class="login-form" novalidate>
          <div class="form-group">
            <label>6-Digit OTP</label>
            ${renderOtpInputs("reset")}
            <span id="otpCodeError" class="field-error hidden"></span>
          </div>

          <div class="otp-meta-row">
            <span id="otpTimer" class="otp-timer"></span>
            <button type="button" id="otpResendBtn" class="btn btn-secondary btn-sm">Resend Code</button>
          </div>

          <div class="auth-actions-stack">
            <button type="submit" class="btn btn-primary btn-block">Verify Code</button>
            <button type="button" id="otpBackBtn" class="btn btn-secondary btn-block">Back</button>
          </div>
        </form>
      `;

      bindOtpInputs("reset");
      startOtpTimer("otpTimer", "otpResendBtn");

      document.getElementById("otpResendBtn").addEventListener("click", () => {
        issueOtp();
        flowState.bannerMessage = { type: "success", text: "A new 6-digit OTP has been sent." };
        renderAuthForm();
      });

      document.getElementById("otpBackBtn").addEventListener("click", () => {
        stopOtpTimer();
        showAuthView("forgot");
      });

      document.getElementById("otpForm").addEventListener("submit", handleOtpSubmit);
    } else if (flowState.view === "reset") {
      container.innerHTML = `
        <div class="login-card-header">
          <div class="nurse-portal-logo">
            <i data-lucide="lock-reset"></i>
            <span>Reset Password</span>
          </div>
          <h3>Create New Password</h3>
          <p>Choose a strong password for your Identity Steward account.</p>
        </div>

        ${renderBanner()}
        <div id="resetErrorBox" class="alert-box error hidden">
          <i data-lucide="alert-circle"></i>
          <span id="resetErrorText"></span>
        </div>

        <form id="resetForm" class="login-form" novalidate>
          <div class="form-group">
            <label for="resetNewPassword">New Password</label>
            <div class="input-password-wrap">
              <input type="password" id="resetNewPassword" class="form-control" placeholder="Enter new password" autocomplete="new-password">
              <button type="button" class="password-toggle-btn" data-toggle-password="resetNewPassword" aria-label="Show password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <div class="form-group">
            <label for="resetConfirmPassword">Confirm Password</label>
            <div class="input-password-wrap">
              <input type="password" id="resetConfirmPassword" class="form-control" placeholder="Confirm new password" autocomplete="new-password">
              <button type="button" class="password-toggle-btn" data-toggle-password="resetConfirmPassword" aria-label="Show password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <ul class="password-rules" id="resetPasswordRules">
            <li data-rule="length">At least 8 characters</li>
            <li data-rule="upper">At least one uppercase letter</li>
            <li data-rule="lower">At least one lowercase letter</li>
            <li data-rule="numberOrSpecial">At least one number or symbol</li>
          </ul>

          <div class="auth-actions-stack">
            <button type="submit" class="btn btn-primary btn-block">Reset Password</button>
            <button type="button" id="resetBackBtn" class="btn btn-secondary btn-block">Back to Login</button>
          </div>
        </form>
      `;

      bindPasswordToggles(container);
      const pwInput = document.getElementById("resetNewPassword");
      pwInput.addEventListener("input", () => updatePasswordRuleList("resetPasswordRules", pwInput.value));

      document.getElementById("resetBackBtn").addEventListener("click", () => showAuthView("login"));
      document.getElementById("resetForm").addEventListener("submit", handleResetSubmit);
    }

    if (window.lucide) lucide.createIcons();
  }

  function updatePasswordRuleList(listId, value) {
    const list = document.getElementById(listId);
    if (!list) return;
    const { rules } = validatePasswordStrength(value);
    Object.entries(rules).forEach(([key, passed]) => {
      const li = list.querySelector(`[data-rule="${key}"]`);
      if (li) li.classList.toggle("valid", passed);
    });
  }

  function showBoxError(boxId, textId, message) {
    const box = document.getElementById(boxId);
    const text = document.getElementById(textId);
    if (box && text) {
      text.textContent = message;
      box.classList.remove("hidden");
    }
  }

  // =========================================================================
  // FORM HANDLERS
  // =========================================================================
  function handleLoginSubmit(e) {
    e.preventDefault();
    const identityEl = document.getElementById("loginIdentity");
    const passwordEl = document.getElementById("loginPassword");
    const idErr = document.getElementById("loginIdentityError");
    const pwErr = document.getElementById("loginPasswordError");
    const box = document.getElementById("loginErrorBox");

    idErr.classList.add("hidden");
    pwErr.classList.add("hidden");
    box.classList.add("hidden");

    const identity = identityEl.value.trim();
    const password = passwordEl.value;
    let hasError = false;

    if (!identity) {
      idErr.textContent = "Please enter your Employee ID or Email.";
      idErr.classList.remove("hidden");
      hasError = true;
    }
    if (!password) {
      pwErr.textContent = "Please enter your password.";
      pwErr.classList.remove("hidden");
      hasError = true;
    }
    if (hasError) return;

    if (!matchesIdentity(identity) || password !== getStoredPassword()) {
      showBoxError("loginErrorBox", "loginErrorText", "Invalid Employee ID/Email or password. Please try again.");
      return;
    }

    // Mandatory MFA after successful login
    flowState.pendingLoginUser = DEMO_USER;
    flowState.mfaContext = "login";
    issueOtp();
    showAuthView("mfa");
  }

  function handleMfaSubmit(e) {
    e.preventDefault();
    const code = getOtpValue("mfa");
    if (Date.now() > flowState.otpExpiresAt) {
      showBoxError("mfaErrorBox", "mfaErrorText", "This verification code has expired. Click Resend Code to get a new one.");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      showBoxError("mfaErrorBox", "mfaErrorText", "Please enter all 6 digits of your verification code.");
      return;
    }
    if (code !== flowState.otpCode) {
      showBoxError("mfaErrorBox", "mfaErrorText", "Invalid verification code. Please check and try again.");
      return;
    }

    stopOtpTimer();

    if (flowState.mfaContext === "change-password") {
      if (flowState.pendingNewPassword) {
        setStoredPassword(flowState.pendingNewPassword);
      }
      clearSession();
      flowState.mfaContext = "login";
      if (window.location.hash !== "#login") {
        window.location.hash = "#login";
      }
      showAuthView("login", {
        type: "success",
        text: "Your password has been updated. Please sign in with your new password."
      });
      return;
    }

    // Complete login after mandatory MFA
    createSession();
    flowState.pendingLoginUser = null;
    enterApp();
  }

  function handleForgotSubmit(e) {
    e.preventDefault();
    const identity = document.getElementById("forgotIdentity").value.trim();
    const err = document.getElementById("forgotIdentityError");
    err.classList.add("hidden");
    document.getElementById("forgotErrorBox").classList.add("hidden");

    if (!identity) {
      err.textContent = "Please enter your registered Email or Employee ID.";
      err.classList.remove("hidden");
      return;
    }
    if (!matchesIdentity(identity)) {
      showBoxError("forgotErrorBox", "forgotErrorText", "No Identity Steward account matched that Email or Employee ID.");
      return;
    }

    flowState.pendingForgotIdentity = identity;
    issueOtp();
    showAuthView("otp");
  }

  function handleOtpSubmit(e) {
    e.preventDefault();
    const code = getOtpValue("reset");
    if (Date.now() > flowState.otpExpiresAt) {
      showBoxError("otpErrorBox", "otpErrorText", "This OTP has expired. Click Resend Code to receive a new one.");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      showBoxError("otpErrorBox", "otpErrorText", "Please enter all 6 digits of the OTP.");
      return;
    }
    if (code !== flowState.otpCode) {
      showBoxError("otpErrorBox", "otpErrorText", "Invalid OTP code. Please check and try again.");
      return;
    }

    stopOtpTimer();
    showAuthView("reset");
  }

  function handleResetSubmit(e) {
    e.preventDefault();
    const newPw = document.getElementById("resetNewPassword").value;
    const confirmPw = document.getElementById("resetConfirmPassword").value;
    const check = validatePasswordStrength(newPw);

    if (!check.valid) {
      showBoxError("resetErrorBox", "resetErrorText", "Password must be at least 8 characters and include uppercase, lowercase, and a number or symbol.");
      return;
    }
    if (newPw !== confirmPw) {
      showBoxError("resetErrorBox", "resetErrorText", "New Password and Confirm Password do not match.");
      return;
    }

    setStoredPassword(newPw);
    flowState.pendingForgotIdentity = null;
    showAuthView("login", {
      type: "success",
      text: "Password reset successful. Sign in with your new password."
    });
  }

  // =========================================================================
  // PROTECTED CHANGE PASSWORD & LOGOUT
  // =========================================================================
  function renderChangePasswordPage(hostEl = null) {
    if (!isAuthenticated()) {
      showAuthView("login");
      return;
    }

    const main = hostEl || document.getElementById("mainContent");
    if (!main) return;

    const headerHtml = hostEl
      ? ""
      : `
      <div class="page-header-bar">
        <div>
          <h1>Change Password</h1>
          <p>Update your password. Two-step verification is required to save changes.</p>
        </div>
      </div>`;

    main.innerHTML = `
      ${headerHtml}

      <div class="${hostEl ? "" : "portal-card placeholder-panel"}" style="max-width: 520px;">
        ${
          hostEl
            ? ""
            : `<div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="key-round"></i>
            <span>Update Account Password</span>
          </div>
        </div>`
        }
        <div class="${hostEl ? "" : "portal-card-body"}">
          <div id="changePwErrorBox" class="alert-box error hidden">
            <i data-lucide="alert-circle"></i>
            <span id="changePwErrorText"></span>
          </div>

          <form id="changePasswordForm" class="login-form" novalidate>
            <div class="form-group">
              <label for="currentPassword">Current Password</label>
              <div class="input-password-wrap">
                <input type="password" id="currentPassword" class="form-control" placeholder="Enter current password" autocomplete="current-password">
                <button type="button" class="password-toggle-btn" data-toggle-password="currentPassword" aria-label="Show password">
                  <i data-lucide="eye"></i>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label for="newChangePassword">New Password</label>
              <div class="input-password-wrap">
                <input type="password" id="newChangePassword" class="form-control" placeholder="Enter new password" autocomplete="new-password">
                <button type="button" class="password-toggle-btn" data-toggle-password="newChangePassword" aria-label="Show password">
                  <i data-lucide="eye"></i>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label for="confirmChangePassword">Confirm Password</label>
              <div class="input-password-wrap">
                <input type="password" id="confirmChangePassword" class="form-control" placeholder="Confirm new password" autocomplete="new-password">
                <button type="button" class="password-toggle-btn" data-toggle-password="confirmChangePassword" aria-label="Show password">
                  <i data-lucide="eye"></i>
                </button>
              </div>
            </div>

            <ul class="password-rules" id="changePasswordRules">
              <li data-rule="length">At least 8 characters</li>
              <li data-rule="upper">At least one uppercase letter</li>
              <li data-rule="lower">At least one lowercase letter</li>
              <li data-rule="numberOrSpecial">At least one number or symbol</li>
            </ul>

            <div class="auth-actions-row">
              <button type="submit" class="btn btn-primary">Save Changes</button>
              <button type="button" id="cancelChangePwBtn" class="btn btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      </div>
    `;

    bindPasswordToggles(main);
    const pwInput = document.getElementById("newChangePassword");
    pwInput.addEventListener("input", () => updatePasswordRuleList("changePasswordRules", pwInput.value));

    document.getElementById("cancelChangePwBtn").addEventListener("click", () => {
      window.location.hash = "#dashboard";
    });

    document.getElementById("changePasswordForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const currentPw = document.getElementById("currentPassword").value;
      const newPw = document.getElementById("newChangePassword").value;
      const confirmPw = document.getElementById("confirmChangePassword").value;

      if (!currentPw || !newPw || !confirmPw) {
        showBoxError("changePwErrorBox", "changePwErrorText", "Please fill in all password fields.");
        return;
      }
      if (currentPw !== getStoredPassword()) {
        showBoxError("changePwErrorBox", "changePwErrorText", "Current password is incorrect.");
        return;
      }
      if (!validatePasswordStrength(newPw).valid) {
        showBoxError("changePwErrorBox", "changePwErrorText", "New password must be at least 8 characters and include uppercase, lowercase, and a number or symbol.");
        return;
      }
      if (newPw !== confirmPw) {
        showBoxError("changePwErrorBox", "changePwErrorText", "New Password and Confirm Password do not match.");
        return;
      }
      if (newPw === currentPw) {
        showBoxError("changePwErrorBox", "changePwErrorText", "New password must be different from your current password.");
        return;
      }

      // Require MFA verification to complete password change
      flowState.pendingNewPassword = newPw;
      flowState.mfaContext = "change-password";
      issueOtp();
      showAuthView("mfa");
    });

    if (window.lucide) lucide.createIcons();
  }

  function requestLogout() {
    if (!window.App) return;
    App.openModal(
      "Confirm Logout",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <p>Are you sure you want to log out of the <strong>Identity Steward Portal</strong>?</p>
        <p style="margin-top:8px;">Your current session will be cleared and you will need to sign in again with two-step verification.</p>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Auth.confirmLogout()">Logout</button>
      `
    );
  }

  function confirmLogout() {
    if (window.App) App.closeModal();
    clearSession();
    window.location.hash = "#login";
    showAuthView("login", {
      type: "success",
      text: "You have been logged out safely."
    });
  }

  function enterApp() {
    const authView = document.getElementById("authView");
    const appShell = document.getElementById("appShell");
    if (authView) authView.classList.add("hidden");
    if (appShell) appShell.classList.remove("hidden");

    if (window.App) {
      App.syncUserHeader(getSessionUser());
      const targetHash = window.location.hash;
      if (!targetHash || targetHash === "#login" || targetHash === "#forgot-password") {
        window.location.hash = "#dashboard";
      } else {
        App.navigate(targetHash.replace(/^#/, ""));
      }
    }
  }

  function init() {
    // Auto-login for testing unless the user explicitly logged out
    if (!isAuthenticated() && sessionStorage.getItem(STORAGE_KEYS.LOGGED_OUT) !== "1") {
      createSession();
    }

    if (isAuthenticated()) {
      enterApp();
    } else {
      window.location.hash = "#login";
      showAuthView("login");
    }
  }

  return {
    init,
    isAuthenticated,
    getSessionUser,
    showAuthView,
    renderChangePasswordPage,
    requestLogout,
    confirmLogout,
    enterApp
  };
})();
