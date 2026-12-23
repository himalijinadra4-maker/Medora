/**
 * AUTH-SERVICE.JS — SIMULATED AUTHENTICATION & MFA SERVICE LAYER
 * Separated from UI logic for straightforward future backend API integration.
 * Never logs passwords or OTP values in audit events.
 */

const AuthService = {
  SESSION_KEY: "medora_dl_session_v1",
  CRED_KEY: "medora_dl_demo_cred_v1",
  OTP_EXPIRY_SECONDS: 120,
  MAX_OTP_ATTEMPTS: 5,

  // In-memory active OTP challenge (never persisted to audit logs)
  _activeChallenge: null,

  // Simulated directory accounts (Department Lead + non-lead account to verify role enforcement)
  _accounts: [
    {
      employeeId: "DLEAD-2041",
      email: "d.patel@medora.health",
      phone: "+1 (555) 234-4812",
      name: "Dr. Dev Patel",
      role: "Department Lead",
      department: "Cardiology & Telemetry Unit",
      hospital: "Medora Hospital",
      defaultPass: "MedoraLead@2026"
    },
    {
      employeeId: "NUR-1024",
      email: "s.johnson@medora.health",
      phone: "+1 (555) 012-9844",
      name: "Sarah Johnson",
      role: "Registered Nurse",
      department: "General Medicine & Ward 2",
      hospital: "Medora Hospital",
      defaultPass: "MedoraNurse@2026"
    }
  ],

  _getStoredPassword(employeeId) {
    try {
      const raw = localStorage.getItem(this.CRED_KEY);
      if (raw) {
        const map = JSON.parse(raw);
        if (map && map[employeeId]) return map[employeeId];
      }
    } catch (e) {
      // ignore storage errors
    }
    const acct = this._accounts.find(a => a.employeeId === employeeId);
    return acct ? acct.defaultPass : null;
  },

  _setStoredPassword(employeeId, newPassword) {
    try {
      const raw = localStorage.getItem(this.CRED_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[employeeId] = newPassword;
      localStorage.setItem(this.CRED_KEY, JSON.stringify(map));
    } catch (e) {
      console.warn("Unable to persist demo password update:", e);
    }
  },

  _findAccount(identifier) {
    const q = String(identifier || "").trim().toLowerCase();
    if (!q) return null;
    return this._accounts.find(
      a => a.employeeId.toLowerCase() === q || a.email.toLowerCase() === q
    ) || null;
  },

  maskEmail(email) {
    const parts = String(email || "").split("@");
    if (parts.length !== 2) return "***@medora.health";
    const local = parts[0];
    const domain = parts[1];
    if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  },

  maskPhone(phone) {
    const str = String(phone || "");
    const digits = str.replace(/\D/g, "");
    const last4 = digits.slice(-4) || "0000";
    return `+1 (***) ***-${last4}`;
  },

  /**
   * Step 1: Verify Employee ID / Email and Password, enforce Department Lead role,
   * and issue a mandatory MFA OTP challenge.
   */
  verifyCredentials(identifier, password) {
    const cleanId = String(identifier || "").trim();
    const cleanPass = String(password || "");

    if (!cleanId || !cleanPass) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please enter both your Employee ID (or Email) and Password."
      };
    }

    const account = this._findAccount(cleanId);
    if (!account) {
      DataStore.recordAuthEvent("LOGIN_FAILED", `Unknown account identifier (${cleanId})`, "Denied");
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Invalid Employee ID/Email or password. Please check your credentials and try again."
      };
    }

    const expectedPass = this._getStoredPassword(account.employeeId);
    if (cleanPass !== expectedPass) {
      DataStore.recordAuthEvent("LOGIN_FAILED", `Invalid password for ${account.employeeId}`, "Denied");
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Invalid Employee ID/Email or password. Please check your credentials and try again."
      };
    }

    // Role-based access control: restrict strictly to Department Lead
    if (account.role !== "Department Lead") {
      DataStore.recordAuthEvent(
        "ROLE_DENIED",
        `Unauthorized role (${account.role}) attempted Department Lead Portal login (${account.employeeId})`,
        "Blocked"
      );
      return {
        ok: false,
        code: "ROLE_RESTRICTED",
        message: `Access denied. This portal is restricted to Department Lead accounts. Your role (${account.role}) is not authorized.`
      };
    }

    // Credentials & role verified -> issue mandatory MFA challenge
    const challenge = this._createOtpChallenge(account, "MFA_LOGIN");
    DataStore.recordAuthEvent(
      "MFA_CHALLENGE_SENT",
      `Mandatory MFA OTP issued for ${account.employeeId}`,
      "Pending"
    );

    return {
      ok: true,
      requiresMfa: true,
      challenge: {
        challengeId: challenge.challengeId,
        employeeId: account.employeeId,
        maskedEmail: this.maskEmail(account.email),
        maskedPhone: this.maskPhone(account.phone),
        expiresInSeconds: this.OTP_EXPIRY_SECONDS,
        maxAttempts: this.MAX_OTP_ATTEMPTS,
        demoOtp: challenge.code // Exposed only for frontend demo simulation banner
      }
    };
  },

  /**
   * Forgot Password Step 1: Verify account exists and is Department Lead, then issue OTP.
   */
  initiatePasswordReset(identifier) {
    const cleanId = String(identifier || "").trim();
    if (!cleanId) {
      return {
        ok: false,
        message: "Please enter your registered Employee ID or institutional email."
      };
    }

    const account = this._findAccount(cleanId);
    if (!account) {
      DataStore.recordAuthEvent("PASSWORD_RESET_FAILED", `Reset requested for unknown identifier (${cleanId})`, "Denied");
      return {
        ok: false,
        message: "No Department Lead account found matching that Employee ID or email."
      };
    }

    if (account.role !== "Department Lead") {
      DataStore.recordAuthEvent("ROLE_DENIED", `Password reset denied for non-lead role (${account.employeeId})`, "Blocked");
      return {
        ok: false,
        message: "Password reset in this portal is restricted to Department Lead accounts."
      };
    }

    const challenge = this._createOtpChallenge(account, "PASSWORD_RESET");
    DataStore.recordAuthEvent("PASSWORD_RESET_OTP_SENT", `Verification OTP sent for ${account.employeeId}`, "Pending");

    return {
      ok: true,
      challenge: {
        challengeId: challenge.challengeId,
        employeeId: account.employeeId,
        maskedEmail: this.maskEmail(account.email),
        maskedPhone: this.maskPhone(account.phone),
        expiresInSeconds: this.OTP_EXPIRY_SECONDS,
        maxAttempts: this.MAX_OTP_ATTEMPTS,
        demoOtp: challenge.code
      }
    };
  },

  _createOtpChallenge(account, purpose) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const now = Date.now();
    this._activeChallenge = {
      challengeId: "CHG-" + now.toString(36).toUpperCase(),
      employeeId: account.employeeId,
      account,
      purpose,
      code,
      createdAt: now,
      expiresAt: now + this.OTP_EXPIRY_SECONDS * 1000,
      attemptsUsed: 0,
      maxAttempts: this.MAX_OTP_ATTEMPTS,
      verified: false
    };
    return this._activeChallenge;
  },

  getActiveChallengeMeta() {
    if (!this._activeChallenge) return null;
    const ch = this._activeChallenge;
    const remainingSeconds = Math.max(0, Math.ceil((ch.expiresAt - Date.now()) / 1000));
    return {
      challengeId: ch.challengeId,
      employeeId: ch.employeeId,
      purpose: ch.purpose,
      maskedEmail: this.maskEmail(ch.account.email),
      maskedPhone: this.maskPhone(ch.account.phone),
      remainingSeconds,
      attemptsUsed: ch.attemptsUsed,
      maxAttempts: ch.maxAttempts,
      attemptsRemaining: Math.max(0, ch.maxAttempts - ch.attemptsUsed),
      isExpired: remainingSeconds <= 0,
      isLocked: ch.attemptsUsed >= ch.maxAttempts,
      verified: ch.verified,
      demoOtp: ch.code
    };
  },

  resendOtp() {
    if (!this._activeChallenge) {
      return { ok: false, message: "No active verification session. Please start again." };
    }
    const { account, purpose } = this._activeChallenge;
    const challenge = this._createOtpChallenge(account, purpose);
    DataStore.recordAuthEvent("MFA_OTP_RESENT", `New verification OTP issued for ${account.employeeId} (${purpose})`, "Pending");
    return {
      ok: true,
      challenge: this.getActiveChallengeMeta(),
      demoOtp: challenge.code
    };
  },

  /**
   * Verify 6-digit OTP for either MFA_LOGIN or PASSWORD_RESET.
   */
  verifyOtp(inputCode) {
    if (!this._activeChallenge) {
      return {
        ok: false,
        code: "NO_CHALLENGE",
        message: "Your verification session has ended. Please sign in again."
      };
    }

    const ch = this._activeChallenge;
    const cleanCode = String(inputCode || "").replace(/\D/g, "");

    if (ch.attemptsUsed >= ch.maxAttempts) {
      return {
        ok: false,
        code: "MAX_ATTEMPTS",
        message: "Maximum OTP verification attempts exceeded. Please request a new OTP or return to login."
      };
    }

    if (Date.now() > ch.expiresAt) {
      DataStore.recordAuthEvent("MFA_EXPIRED", `Expired OTP submitted for ${ch.employeeId}`, "Denied");
      return {
        ok: false,
        code: "EXPIRED",
        message: "This OTP has expired. Please click 'Resend OTP' to receive a new code."
      };
    }

    if (cleanCode.length !== 6) {
      return {
        ok: false,
        code: "INCOMPLETE",
        message: "Please enter all 6 digits of the verification code."
      };
    }

    if (cleanCode !== ch.code) {
      ch.attemptsUsed += 1;
      const remaining = Math.max(0, ch.maxAttempts - ch.attemptsUsed);
      DataStore.recordAuthEvent(
        "MFA_FAILED",
        `Invalid OTP attempt (${ch.attemptsUsed}/${ch.maxAttempts}) for ${ch.employeeId}`,
        "Denied"
      );

      if (remaining === 0) {
        return {
          ok: false,
          code: "MAX_ATTEMPTS",
          attemptsRemaining: 0,
          message: "Maximum attempts reached (5/5). Please return to login or request a new OTP."
        };
      }

      return {
        ok: false,
        code: "INVALID_OTP",
        attemptsRemaining: remaining,
        message: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
      };
    }

    // OTP matched
    ch.verified = true;

    if (ch.purpose === "MFA_LOGIN") {
      const session = this._establishSession(ch.account);
      DataStore.recordAuthEvent(
        "LOGIN_SUCCESS",
        `Authenticated with mandatory MFA for ${ch.account.employeeId} (${ch.account.department})`,
        "Success"
      );
      this._activeChallenge = null;
      return { ok: true, purpose: "MFA_LOGIN", session };
    }

    // PASSWORD_RESET verified
    DataStore.recordAuthEvent(
      "PASSWORD_RESET_OTP_VERIFIED",
      `Reset OTP verified for ${ch.account.employeeId}`,
      "Success"
    );
    return { ok: true, purpose: "PASSWORD_RESET" };
  },

  validatePasswordStrength(password) {
    const p = String(password || "");
    if (p.length < 8) {
      return { valid: false, message: "Password must be at least 8 characters long." };
    }
    if (!/[A-Z]/.test(p)) {
      return { valid: false, message: "Password must include at least one uppercase letter." };
    }
    if (!/[a-z]/.test(p)) {
      return { valid: false, message: "Password must include at least one lowercase letter." };
    }
    if (!/[0-9]/.test(p)) {
      return { valid: false, message: "Password must include at least one number." };
    }
    if (!/[^A-Za-z0-9]/.test(p)) {
      return { valid: false, message: "Password must include at least one special character." };
    }
    return { valid: true };
  },

  completePasswordReset(newPassword, confirmPassword) {
    if (!this._activeChallenge || this._activeChallenge.purpose !== "PASSWORD_RESET" || !this._activeChallenge.verified) {
      return {
        ok: false,
        message: "OTP verification is required before resetting your password."
      };
    }

    const strength = this.validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return { ok: false, message: strength.message };
    }

    if (newPassword !== confirmPassword) {
      return { ok: false, message: "New password and confirmation password do not match." };
    }

    const employeeId = this._activeChallenge.employeeId;
    this._setStoredPassword(employeeId, newPassword);
    DataStore.updateSettings({ passwordLastChanged: "Just now (Reset Verified)" });
    DataStore.recordAuthEvent("PASSWORD_RESET", `Password reset completed for ${employeeId}`, "Success");
    this._activeChallenge = null;

    return { ok: true, message: "Your password has been reset successfully. You may now sign in." };
  },

  changePassword(currentPassword, newPassword, confirmPassword) {
    const session = this.getSession();
    if (!session || !this.isSessionValid()) {
      return { ok: false, message: "Active authenticated session required." };
    }

    const expected = this._getStoredPassword(session.employeeId);
    if (String(currentPassword || "") !== expected) {
      DataStore.recordAuthEvent("PASSWORD_CHANGE_FAILED", `Incorrect current password for ${session.employeeId}`, "Denied");
      return { ok: false, message: "Current password is incorrect." };
    }

    if (newPassword === currentPassword) {
      return { ok: false, message: "New password must be different from your current password." };
    }

    const strength = this.validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return { ok: false, message: strength.message };
    }

    if (newPassword !== confirmPassword) {
      return { ok: false, message: "New password and confirmation password do not match." };
    }

    this._setStoredPassword(session.employeeId, newPassword);
    DataStore.updateSettings({ passwordLastChanged: "Just now (Verified Secure)" });
    DataStore.recordAuthEvent("PASSWORD_CHANGED", `Password updated by ${session.employeeId}`, "Success");

    return { ok: true, message: "Password updated successfully." };
  },

  _establishSession(account) {
    const now = Date.now();
    const timeoutMins = this._getTimeoutMinutes();
    const session = {
      sessionId: "SES-" + now.toString(36).toUpperCase(),
      employeeId: account.employeeId,
      name: account.name,
      role: account.role,
      department: account.department,
      hospital: account.hospital,
      authenticated: true,
      mfaVerified: true,
      loginAt: now,
      lastActivityAt: now,
      expiresAt: timeoutMins > 0 ? now + timeoutMins * 60 * 1000 : null
    };
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    return session;
  },

  _getTimeoutMinutes() {
    const settings = window.DataStore ? DataStore.getSettings() : { sessionTimeout: "30" };
    if (settings.sessionTimeout === "never") return 0;
    const parsed = parseInt(settings.sessionTimeout || "30", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
  },

  getSession() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  isSessionValid() {
    const session = this.getSession();
    if (!session) return false;
    if (session.authenticated !== true || session.mfaVerified !== true) return false;
    if (session.role !== "Department Lead") return false;
    if (session.expiresAt && Date.now() > session.expiresAt) {
      return false;
    }
    return true;
  },

  isSessionExpired() {
    const session = this.getSession();
    if (!session) return false;
    return Boolean(session.expiresAt && Date.now() > session.expiresAt);
  },

  touchSession() {
    const session = this.getSession();
    if (!session || session.authenticated !== true || session.mfaVerified !== true) return;
    const timeoutMins = this._getTimeoutMinutes();
    session.lastActivityAt = Date.now();
    session.expiresAt = timeoutMins > 0 ? Date.now() + timeoutMins * 60 * 1000 : null;
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  },

  clearSession(reason = "LOGOUT") {
    const session = this.getSession();
    if (session) {
      const detail = reason === "SESSION_EXPIRED"
        ? `Session expired due to inactivity for ${session.employeeId}`
        : `User signed out (${session.employeeId})`;
      DataStore.recordAuthEvent(reason, detail, "Success");
    }
    this._activeChallenge = null;
    sessionStorage.removeItem(this.SESSION_KEY);
  }
};

window.AuthService = AuthService;
