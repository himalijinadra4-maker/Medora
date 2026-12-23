/**
 * AUTH.JS — Medora Insurance Claims Portal Authentication Flow
 * Handles Login, OTP/MFA Verification, Forgot Password, and Help & Support.
 * Prototype simulation only — not production-grade security.
 */
const AuthController = {
  selectedAccountId: "INS-1001",
  view: "login", // login | otp | forgot-id | forgot-otp | forgot-reset
  pendingUser: null,
  activeOtp: "482910",
  otpExpiresAt: 0,
  resendSeconds: 0,
  _resendTimer: null,
  _expiryTimer: null,
  forgotMode: false,

  init() {
    if (SessionManager.getSession()) {
      window.location.replace("dashboard.html");
      return;
    }

    const expired = SessionManager.consumeExpiredFlag();
    this.renderDemoAccounts();
    this.renderCard(true);

    if (expired) {
      this.showInlineAlert("Your session expired due to inactivity. Please sign in again.", "error");
      Utils.showToast("Session expired due to inactivity.", "warning");
    }
  },

  findAccount(identifier) {
    const clean = String(identifier || "").trim().toLowerCase();
    if (!clean) return null;
    return InsuranceData.accounts.find(
      a => a.employeeId.toLowerCase() === clean || a.email.toLowerCase() === clean
    ) || null;
  },

  renderDemoAccounts() {
    const container = document.getElementById("demoRoleSelectorList");
    if (!container) return;
    container.innerHTML = InsuranceData.accounts.map(acc => {
      const active = acc.employeeId === this.selectedAccountId;
      const effectivePwd = SessionManager.getEffectivePassword(acc);
      return `
        <button type="button" class="ins-demo-role-btn ${active ? "active" : ""}" onclick="AuthController.selectDemoAccount('${acc.employeeId}')">
          <div class="ins-demo-role-left">
            <i data-lucide="shield-check"></i>
            <div style="min-width:0;">
              <div class="ins-demo-role-name">${Utils.escapeHtml(acc.name)} (${Utils.escapeHtml(acc.employeeId)}) — ${Utils.escapeHtml(acc.role)}</div>
              <div class="ins-demo-role-creds">${Utils.escapeHtml(acc.email)} / ${Utils.escapeHtml(effectivePwd)}</div>
            </div>
          </div>
          <span class="ins-demo-action-tag">${active ? "Auto-Filled" : "Auto-Fill"}</span>
        </button>
      `;
    }).join("");
    if (window.lucide) lucide.createIcons();
  },

  selectDemoAccount(employeeId) {
    this.selectedAccountId = employeeId;
    this.view = "login";
    this.forgotMode = false;
    this.clearTimers();
    this.renderDemoAccounts();
    this.renderCard(true);
  },

  clearTimers() {
    if (this._resendTimer) {
      clearInterval(this._resendTimer);
      this._resendTimer = null;
    }
    if (this._expiryTimer) {
      clearInterval(this._expiryTimer);
      this._expiryTimer = null;
    }
  },

  showInlineAlert(message, type = "error") {
    const slot = document.getElementById("authAlertSlot");
    if (!slot) return;
    const icon = type === "success" ? "check-circle-2" : (type === "info" ? "info" : "alert-circle");
    slot.innerHTML = `
      <div class="ins-alert ins-alert-${type}">
        <i data-lucide="${icon}"></i>
        <span>${Utils.escapeHtml(message)}</span>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  clearInlineAlert() {
    const slot = document.getElementById("authAlertSlot");
    if (slot) slot.innerHTML = "";
  },

  renderCard(autoFill = true) {
    const card = document.getElementById("authCardContainer");
    if (!card) return;

    if (this.view === "otp" || this.view === "forgot-otp") {
      this.renderOtpCard(card);
      return;
    }
    if (this.view === "forgot-id") {
      this.renderForgotIdCard(card);
      return;
    }
    if (this.view === "forgot-reset") {
      this.renderForgotResetCard(card);
      return;
    }

    const demoAcc = InsuranceData.accounts.find(a => a.employeeId === this.selectedAccountId) || InsuranceData.accounts[0];
    const rememberedId = localStorage.getItem(SessionManager.REMEMBER_KEY) || "";
    const idVal = autoFill ? demoAcc.employeeId : rememberedId;
    const passVal = autoFill ? SessionManager.getEffectivePassword(demoAcc) : "";
    const rememberChecked = Boolean(rememberedId) || autoFill;

    card.innerHTML = `
      <div class="ins-auth-card-eyebrow">Medora Hospital &bull; Insurance Claims Portal</div>
      <h2 class="ins-auth-card-title">Welcome Back</h2>
      <p class="ins-auth-card-sub">Sign in with your hospital employee credentials to access the Insurance Claims Portal.</p>

      <div id="authAlertSlot"></div>

      <form id="loginForm" novalidate>
        <div class="ins-form-group">
          <label class="ins-label" for="loginIdentifier">Employee ID or Email</label>
          <input type="text" id="loginIdentifier" class="ins-input" placeholder="e.g. INS-1001 or priya.nair@medora.org" value="${Utils.escapeHtml(idVal)}" autocomplete="username">
        </div>

        <div class="ins-form-group">
          <label class="ins-label" for="loginPassword">Password</label>
          <div class="ins-pwd-wrap">
            <input type="password" id="loginPassword" class="ins-input" placeholder="Enter your password" value="${Utils.escapeHtml(passVal)}" autocomplete="current-password">
            <button type="button" class="ins-pwd-toggle" onclick="AuthController.togglePassword('loginPassword', this)" title="Show/Hide Password">
              <i data-lucide="eye"></i>
            </button>
          </div>
        </div>

        <div class="ins-form-row-between">
          <label class="ins-checkbox-label">
            <input type="checkbox" id="rememberEmployeeId" ${rememberChecked ? "checked" : ""}>
            <span>Remember Employee ID</span>
          </label>
          <button type="button" class="ins-link-btn" onclick="AuthController.goToForgot()">Forgot Password?</button>
        </div>

        <button type="submit" id="signInBtn" class="ins-btn ins-btn-primary" style="width:100%;">
          <span>Sign In</span>
          <i data-lucide="arrow-right"></i>
        </button>
      </form>

      <div class="ins-auth-footer">
        <span>Managed by Medora Hospital IT</span>
        <button type="button" class="ins-link-btn" onclick="AuthController.openHelpModal()">Help &amp; Support</button>
      </div>
      <div class="ins-proto-note">Simulated frontend authentication for prototype demonstration only.</div>
    `;

    document.getElementById("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleLoginSubmit();
    });
    if (window.lucide) lucide.createIcons();
  },

  togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPwd = input.type === "password";
    input.type = isPwd ? "text" : "password";
    btn.innerHTML = `<i data-lucide="${isPwd ? "eye-off" : "eye"}"></i>`;
    if (window.lucide) lucide.createIcons();
  },

  handleLoginSubmit() {
    this.clearInlineAlert();
    const idInput = document.getElementById("loginIdentifier");
    const pwdInput = document.getElementById("loginPassword");
    const rememberBox = document.getElementById("rememberEmployeeId");
    const btn = document.getElementById("signInBtn");

    const identifier = idInput ? idInput.value.trim() : "";
    const password = pwdInput ? pwdInput.value : "";

    if (!identifier || !password) {
      this.showInlineAlert("Employee ID / Email and Password are required.", "error");
      return;
    }

    btn.disabled = true;
    btn.innerHTML = `<span>Verifying credentials...</span>`;

    setTimeout(() => {
      const account = this.findAccount(identifier);
      const validPwd = account && password === SessionManager.getEffectivePassword(account);

      if (!account || !validPwd) {
        btn.disabled = false;
        btn.innerHTML = `<span>Sign In</span><i data-lucide="arrow-right"></i>`;
        if (window.lucide) lucide.createIcons();
        if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ userId: identifier, employeeName: "Unknown", role: "Unauthenticated", module: "Authentication", category: "Authentication", action: "Login Failed", entityType: "Session", entityId: identifier, outcome: "Failed", remarks: "Invalid credentials." });
        this.showInlineAlert("Invalid Employee ID/Email or Password. Please try again.", "error");
        return;
      }

      if (rememberBox && rememberBox.checked) {
        localStorage.setItem(SessionManager.REMEMBER_KEY, account.employeeId);
      } else {
        localStorage.removeItem(SessionManager.REMEMBER_KEY);
      }

      this.pendingUser = account;
      this.forgotMode = false;
      this.issueNewOtp();
      Utils.showToast("Credentials verified. OTP sent for MFA verification.", "success");
      this.view = "otp";
      this.renderCard(false);
    }, 450);
  },

  issueNewOtp() {
    this.activeOtp = "482910";
    this.otpExpiresAt = Date.now() + 120 * 1000; // 2 minutes validity
    this.resendSeconds = 30;
    this.startOtpTimers();
  },

  startOtpTimers() {
    this.clearTimers();
    this._resendTimer = setInterval(() => {
      if (this.resendSeconds > 0) {
        this.resendSeconds--;
        const resendBtn = document.getElementById("resendOtpBtn");
        if (resendBtn) {
          if (this.resendSeconds > 0) {
            resendBtn.disabled = true;
            resendBtn.textContent = `Resend OTP (${this.resendSeconds}s)`;
          } else {
            resendBtn.disabled = false;
            resendBtn.textContent = "Resend OTP";
          }
        }
      }
    }, 1000);

    this._expiryTimer = setInterval(() => {
      const el = document.getElementById("otpExpiryLabel");
      if (!el) return;
      const remaining = Math.max(0, Math.ceil((this.otpExpiresAt - Date.now()) / 1000));
      if (remaining <= 0) {
        el.textContent = "OTP expired";
        el.style.color = "#DC2626";
      } else {
        const mins = Math.floor(remaining / 60);
        const secs = String(remaining % 60).padStart(2, "0");
        el.textContent = `Expires in ${mins}:${secs}`;
        el.style.color = "#6B7280";
      }
    }, 1000);
  },

  renderOtpCard(card) {
    const user = this.pendingUser || InsuranceData.accounts[0];
    const maskedEmail = Utils.maskEmail(user.email);
    const maskedMobile = Utils.maskMobile(user.mobile);
    const title = this.forgotMode ? "Verify Reset OTP" : "OTP / MFA Verification";

    card.innerHTML = `
      <div class="ins-auth-card-eyebrow">Two-Step Verification</div>
      <h2 class="ins-auth-card-title">${title}</h2>
      <p class="ins-auth-card-sub">
        Enter the 6-digit verification code sent to <strong>${Utils.escapeHtml(maskedEmail)}</strong> and <strong>${Utils.escapeHtml(maskedMobile)}</strong>.
      </p>

      <div id="authAlertSlot"></div>

      <div class="ins-alert ins-alert-info" style="margin-bottom:10px;">
        <i data-lucide="key-round"></i>
        <span>Prototype Demo OTP: <strong>${this.activeOtp}</strong></span>
      </div>

      <form id="otpForm" novalidate>
        <div class="ins-otp-grid" id="otpInputGrid">
          ${[0, 1, 2, 3, 4, 5].map(i => `<input type="text" inputmode="numeric" maxlength="1" class="ins-otp-box" data-idx="${i}" aria-label="OTP Digit ${i + 1}">`).join("")}
        </div>

        <div class="ins-form-row-between" style="margin-bottom:14px;">
          <span id="otpExpiryLabel" style="font-size:11.5px; color:#6B7280;">Expires in 2:00</span>
          <button type="button" id="resendOtpBtn" class="ins-link-btn" ${this.resendSeconds > 0 ? "disabled" : ""} onclick="AuthController.resendOtp()">
            ${this.resendSeconds > 0 ? `Resend OTP (${this.resendSeconds}s)` : "Resend OTP"}
          </button>
        </div>

        <button type="submit" id="verifyOtpBtn" class="ins-btn ins-btn-primary" style="width:100%;">
          <span>Verify OTP</span>
          <i data-lucide="check-circle"></i>
        </button>
      </form>

      <div class="ins-auth-footer">
        <button type="button" class="ins-link-btn" onclick="AuthController.backToLogin()">&larr; Back to Login</button>
        <button type="button" class="ins-link-btn" onclick="AuthController.openHelpModal()">Help &amp; Support</button>
      </div>
    `;

    this.bindOtpInputs();
    document.getElementById("otpForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleOtpSubmit();
    });
    if (window.lucide) lucide.createIcons();
  },

  bindOtpInputs() {
    const boxes = Array.from(document.querySelectorAll(".ins-otp-box"));
    if (!boxes.length) return;
    boxes[0].focus();

    boxes.forEach((box, idx) => {
      box.addEventListener("input", (e) => {
        const val = e.target.value.replace(/\D/g, "");
        e.target.value = val ? val[0] : "";
        if (val && idx < boxes.length - 1) {
          boxes[idx + 1].focus();
        }
      });

      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !e.target.value && idx > 0) {
          boxes[idx - 1].focus();
        }
      });

      box.addEventListener("paste", (e) => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 6);
        text.split("").forEach((ch, i) => {
          if (boxes[i]) boxes[i].value = ch;
        });
        const focusIdx = Math.min(text.length, boxes.length - 1);
        if (boxes[focusIdx]) boxes[focusIdx].focus();
      });
    });
  },

  resendOtp() {
    this.issueNewOtp();
    this.clearInlineAlert();
    Utils.showToast("A new 6-digit OTP has been sent.", "info");
    this.renderCard(false);
  },

  handleOtpSubmit() {
    this.clearInlineAlert();
    const boxes = Array.from(document.querySelectorAll(".ins-otp-box"));
    const entered = boxes.map(b => b.value.trim()).join("");

    if (entered.length < 6) {
      this.showInlineAlert("Please enter the complete 6-digit OTP.", "error");
      return;
    }

    if (Date.now() > this.otpExpiresAt) {
      this.showInlineAlert("This OTP has expired. Please click Resend OTP to get a new code.", "error");
      return;
    }

    if (entered !== this.activeOtp) {
      this.showInlineAlert("Invalid OTP code. Please check and try again.", "error");
      return;
    }

    this.clearTimers();
    if (this.forgotMode) {
      this.view = "forgot-reset";
      this.renderCard(false);
      return;
    }

    SessionManager.createSession(this.pendingUser);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ userId: this.pendingUser.employeeId, employeeName: this.pendingUser.name, role: this.pendingUser.role, module: "Authentication", category: "Authentication", action: "OTP Verification Successful", entityType: "Session", entityId: this.pendingUser.employeeId, outcome: "Success", remarks: "Signed in via MFA OTP." });
    Utils.showToast("OTP verified. Redirecting to Claims Dashboard...", "success");
    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 350);
  },

  goToForgot() {
    this.clearTimers();
    this.view = "forgot-id";
    this.forgotMode = true;
    this.renderCard(false);
  },

  backToLogin() {
    this.clearTimers();
    this.view = "login";
    this.forgotMode = false;
    this.renderCard(false);
  },

  renderForgotIdCard(card) {
    card.innerHTML = `
      <div class="ins-auth-card-eyebrow">Password Recovery</div>
      <h2 class="ins-auth-card-title">Forgot Password</h2>
      <p class="ins-auth-card-sub">Enter your Medora Employee ID or registered email address to receive a verification OTP.</p>

      <div id="authAlertSlot"></div>

      <form id="forgotIdForm" novalidate>
        <div class="ins-form-group">
          <label class="ins-label" for="forgotIdentifier">Employee ID or Email</label>
          <input type="text" id="forgotIdentifier" class="ins-input" placeholder="e.g. INS-1001 or priya.nair@medora.org">
        </div>

        <button type="submit" class="ins-btn ins-btn-primary" style="width:100%;">
          <span>Send Verification OTP</span>
          <i data-lucide="send"></i>
        </button>
      </form>

      <div class="ins-auth-footer">
        <button type="button" class="ins-link-btn" onclick="AuthController.backToLogin()">&larr; Back to Login</button>
        <button type="button" class="ins-link-btn" onclick="AuthController.openHelpModal()">Help &amp; Support</button>
      </div>
    `;

    document.getElementById("forgotIdForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("forgotIdentifier").value.trim();
      if (!val) {
        this.showInlineAlert("Please enter your Employee ID or Email.", "error");
        return;
      }
      const acc = this.findAccount(val);
      if (!acc) {
        this.showInlineAlert("No Insurance Portal employee account found for that ID or email.", "error");
        return;
      }
      this.pendingUser = acc;
      this.forgotMode = true;
      this.issueNewOtp();
      this.view = "forgot-otp";
      Utils.showToast("Recovery OTP sent to your registered contact.", "info");
      this.renderCard(false);
    });
    if (window.lucide) lucide.createIcons();
  },

  renderForgotResetCard(card) {
    card.innerHTML = `
      <div class="ins-auth-card-eyebrow">Password Recovery</div>
      <h2 class="ins-auth-card-title">Reset Password</h2>
      <p class="ins-auth-card-sub">Create a new password for <strong>${Utils.escapeHtml(this.pendingUser.name)}</strong> (${Utils.escapeHtml(this.pendingUser.employeeId)}).</p>

      <div id="authAlertSlot"></div>

      <form id="resetPwdForm" novalidate>
        <div class="ins-form-group">
          <label class="ins-label" for="newResetPassword">New Password</label>
          <div class="ins-pwd-wrap">
            <input type="password" id="newResetPassword" class="ins-input" placeholder="Minimum 8 characters">
            <button type="button" class="ins-pwd-toggle" onclick="AuthController.togglePassword('newResetPassword', this)" title="Show/Hide Password">
              <i data-lucide="eye"></i>
            </button>
          </div>
        </div>

        <div class="ins-form-group">
          <label class="ins-label" for="confirmResetPassword">Confirm Password</label>
          <div class="ins-pwd-wrap">
            <input type="password" id="confirmResetPassword" class="ins-input" placeholder="Re-enter new password">
            <button type="button" class="ins-pwd-toggle" onclick="AuthController.togglePassword('confirmResetPassword', this)" title="Show/Hide Password">
              <i data-lucide="eye"></i>
            </button>
          </div>
        </div>

        <button type="submit" class="ins-btn ins-btn-primary" style="width:100%;">
          <span>Reset Password</span>
          <i data-lucide="check"></i>
        </button>
      </form>

      <div class="ins-auth-footer">
        <button type="button" class="ins-link-btn" onclick="AuthController.backToLogin()">&larr; Back to Login</button>
      </div>
    `;

    document.getElementById("resetPwdForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const np = document.getElementById("newResetPassword").value;
      const cp = document.getElementById("confirmResetPassword").value;

      if (!np || np.length < 8) {
        this.showInlineAlert("New password must be at least 8 characters long.", "error");
        return;
      }
      if (np !== cp) {
        this.showInlineAlert("Passwords do not match.", "error");
        return;
      }

      SessionManager.setPasswordOverride(this.pendingUser.employeeId, np);
      this.renderDemoAccounts();
      Utils.showToast("Password reset successful. Please sign in with your new password.", "success");
      this.view = "login";
      this.forgotMode = false;
      this.renderCard(false);
      this.showInlineAlert("Password updated successfully. You may now sign in.", "success");
    });
    if (window.lucide) lucide.createIcons();
  },

  openHelpModal() {
    const overlay = document.getElementById("modalOverlay");
    const title = document.getElementById("modalTitle");
    const body = document.getElementById("modalBody");
    const footer = document.getElementById("modalFooter");
    if (!overlay) return;

    title.textContent = "Login Help & Support";
    body.innerHTML = `
      <p style="margin-bottom:10px;">Insurance Claims Portal accounts are provisioned exclusively by Medora Hospital IT &amp; HR.</p>
      <ul style="padding-left:18px; line-height:1.6; color:#374151;">
        <li>Use your assigned Employee ID (e.g., <strong>INS-1001</strong>) or Medora email.</li>
        <li>After entering credentials, complete the 6-digit OTP verification.</li>
        <li>For account lockouts, contact <strong>Hospital IT Helpdesk</strong> at Ext. <strong>4400</strong> or <strong>it-support@medora.org</strong>.</li>
      </ul>
    `;
    footer.innerHTML = `<button type="button" class="ins-btn ins-btn-primary" onclick="AuthController.closeModal()">Close</button>`;
    overlay.classList.remove("hidden");
  },

  closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
  }
};

document.addEventListener("DOMContentLoaded", () => AuthController.init());
