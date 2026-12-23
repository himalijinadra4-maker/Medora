/**
 * SESSION.JS — Simulated Prototype Session & Preferences Management
 * Uses SessionStorage & LocalStorage (not production-grade security).
 */
const SessionManager = {
  SESSION_KEY: "medora_ins_session",
  REMEMBER_KEY: "medora_ins_remember_id",
  PASSWORD_OVERRIDES_KEY: "medora_ins_pwd_overrides",
  PREFS_KEY: "medora_ins_preferences",
  EXPIRED_FLAG_KEY: "medora_ins_session_expired",
  TIMEOUT_MS: 15 * 60 * 1000, // 15 minutes inactivity timeout
  _idleTimer: null,

  getSession() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.employeeId) return null;
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        this.expireSession();
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  },

  createSession(user) {
    const now = Date.now();
    const session = {
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      department: user.department,
      avatarInitials: user.avatarInitials,
      loginAt: now,
      expiresAt: now + this.TIMEOUT_MS
    };
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    sessionStorage.removeItem(this.EXPIRED_FLAG_KEY);
    return session;
  },

  refreshActivity() {
    const session = this.getSession();
    if (!session) return;
    session.expiresAt = Date.now() + this.TIMEOUT_MS;
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  },

  clearSession() {
    sessionStorage.removeItem(this.SESSION_KEY);
    if (this._idleTimer) {
      clearInterval(this._idleTimer);
      this._idleTimer = null;
    }
  },

  expireSession() {
    this.clearSession();
    sessionStorage.setItem(this.EXPIRED_FLAG_KEY, "1");
    window.location.href = "index.html";
  },

  consumeExpiredFlag() {
    const flag = sessionStorage.getItem(this.EXPIRED_FLAG_KEY);
    if (flag === "1") {
      sessionStorage.removeItem(this.EXPIRED_FLAG_KEY);
      return true;
    }
    return false;
  },

  requireAuth() {
    const session = this.getSession();
    if (!session) {
      window.location.replace("index.html");
      return null;
    }
    return session;
  },

  initIdleMonitor() {
    const reset = () => this.refreshActivity();
    ["click", "keydown", "mousemove", "scroll"].forEach(evt => {
      document.addEventListener(evt, reset, { passive: true });
    });

    if (this._idleTimer) clearInterval(this._idleTimer);
    this._idleTimer = setInterval(() => {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
          this.expireSession();
        }
      } catch (e) {
        this.expireSession();
      }
    }, 15000);
  },

  getEffectivePassword(account) {
    try {
      const overrides = JSON.parse(localStorage.getItem(this.PASSWORD_OVERRIDES_KEY) || "{}");
      return overrides[account.employeeId] || account.demoPassword;
    } catch (e) {
      return account.demoPassword;
    }
  },

  setPasswordOverride(employeeId, newPassword) {
    let overrides = {};
    try {
      overrides = JSON.parse(localStorage.getItem(this.PASSWORD_OVERRIDES_KEY) || "{}");
    } catch (e) {
      overrides = {};
    }
    overrides[employeeId] = newPassword;
    localStorage.setItem(this.PASSWORD_OVERRIDES_KEY, JSON.stringify(overrides));
  },

  getPreferences() {
    const defaults = {
      emailAlerts: true,
      claimStatusAlerts: true,
      sessionExpiryWarning: true,
      density: "comfortable",
      sidebarCollapsed: false,
      language: "en-IN"
    };
    try {
      const saved = JSON.parse(localStorage.getItem(this.PREFS_KEY) || "{}");
      return { ...defaults, ...saved };
    } catch (e) {
      return defaults;
    }
  },

  savePreferences(partial) {
    const current = this.getPreferences();
    const updated = { ...current, ...partial };
    localStorage.setItem(this.PREFS_KEY, JSON.stringify(updated));
    return updated;
  }
};
