/**
 * AUTH.JS — HR-P1-001: Authentication, OTP/MFA, Forgot Password, Change Password & Logout
 * Prototype authentication using SessionStorage (never claim production security).
 */

const Auth = {
  SESSION_KEY: "medora_hr_auth_session",
  REMEMBER_KEY: "medora_hr_remember_identifier",
  selectedRoleId: "HR-1001",
  currentView: "login", // login | mfa | forgot
  pendingMfaUser: null,

  init() {
    this.renderDemoRoles();
    const raw = sessionStorage.getItem(this.SESSION_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const user = this.findAdminById(parsed.id);
        if (user) {
          this.enterWorkspace(user, false);
          return;
        }
      } catch (e) {
        sessionStorage.removeItem(this.SESSION_KEY);
      }
    }
    this.showAuthGate("login");
  },

  findAdminById(id) {
    const list = (DataStore.get().adminAccounts || []);
    return list.find(a => a.id === id) || null;
  },

  getCurrentUser() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return this.findAdminById(parsed.id) || DataStore.get().adminAccounts[0];
      }
    } catch (e) { /* fallback */ }
    return DataStore.get().adminAccounts[0];
  },

  isAuthenticated() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.id && this.findAdminById(parsed.id));
    } catch (e) {
      return false;
    }
  },

  showAuthGate(view = "login") {
    this.currentView = view;
    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.remove("hidden");
    if (shell) shell.classList.add("hidden");
    this.renderDemoRoles();
    this.renderAuthCard(true);
    if (window.lucide) lucide.createIcons();
  },

  renderDemoRoles() {
    const container = document.getElementById("demoRoleSelectorList");
    if (!container) return;
    const accounts = DataStore.get().adminAccounts || [];
    container.style.maxHeight = "250px";
    container.style.overflowY = "auto";
    container.innerHTML = accounts.map(acc => {
      const active = acc.id === this.selectedRoleId;
      return `
        <button type="button" class="hr-demo-role-btn ${active ? 'active' : ''}" onclick="Auth.selectDemoRole('${acc.id}')">
          <div class="hr-demo-role-left">
            <i data-lucide="user-check"></i>
            <div style="min-width:0;">
              <div class="hr-demo-role-name">${DataStore.escapeHtml(acc.roleShort)} — ${DataStore.escapeHtml(acc.name)} (${DataStore.escapeHtml(acc.id)})</div>
              <div class="hr-demo-role-creds">${DataStore.escapeHtml(acc.email)} / ${DataStore.escapeHtml(acc.demoPass)}${acc.mfaRequired ? ' · MFA OTP' : ''}</div>
            </div>
          </div>
          <span class="hr-demo-action-tag">${active ? 'Selected' : 'Auto-Fill'}</span>
        </button>
      `;
    }).join("");
    if (window.lucide) lucide.createIcons();
  },

  selectDemoRole(id) {
    this.selectedRoleId = id;
    this.currentView = "login";
    this.renderDemoRoles();
    this.renderAuthCard(true);
    if (window.lucide) lucide.createIcons();
  },

  renderAuthCard(autoFill = true) {
    const card = document.getElementById("authCardContainer");
    if (!card) return;

    if (this.currentView === "mfa") {
      this.renderMfaView(card);
      return;
    }
    if (this.currentView === "forgot") {
      this.renderForgotView(card);
      return;
    }

    const demoUser = this.findAdminById(this.selectedRoleId) || DataStore.get().adminAccounts[0];
    const remembered = localStorage.getItem(this.REMEMBER_KEY) || "";
    const idVal = autoFill ? demoUser.email : remembered;
    const passVal = autoFill ? demoUser.demoPass : "";

    card.innerHTML = `
      <div class="hr-auth-card-title">HR &amp; Payroll Sign In</div>
      <div class="hr-auth-card-sub">Medora Healthcare Ecosystem &bull; Prototype Admin Portal</div>

      <div class="hr-autofill-strip">
        <span style="display:flex; align-items:center; gap:6px;">
          <i data-lucide="sparkles" style="width:14px; height:14px;"></i>
          <span>${autoFill ? 'Prototype demo credentials filled' : 'Enter Employee ID or registered email'}</span>
        </span>
        <button type="button" class="btn-link" style="font-size:11.5px;" onclick="Auth.renderAuthCard(false)">Clear</button>
      </div>

      <form id="hrLoginForm" onsubmit="Auth.handleLoginSubmit(event)">
        <div class="hr-auth-field">
          <label for="loginIdentifier">Employee ID or Registered Email</label>
          <input type="text" id="loginIdentifier" class="form-control" value="${DataStore.escapeHtml(idVal)}" placeholder="HR-1001 or name@medora-hr.demo" required>
        </div>

        <div class="hr-auth-field">
          <label for="loginPassword">Password</label>
          <div class="hr-password-wrap">
            <input type="password" id="loginPassword" class="form-control" value="${DataStore.escapeHtml(passVal)}" placeholder="Enter password" required>
            <button type="button" class="hr-password-toggle" onclick="Auth.togglePasswordVisibility('loginPassword')" title="Show/Hide Password">
              <i data-lucide="eye" style="width:16px; height:16px;"></i>
            </button>
          </div>
        </div>

        <div class="hr-auth-row">
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer; color:#374151;">
            <input type="checkbox" id="loginRememberMe" ${remembered ? 'checked' : ''}>
            <span>Remember me</span>
          </label>
          <button type="button" class="btn-link" style="font-size:12px; font-weight:600;" onclick="Auth.showAuthGate('forgot')">Forgot password?</button>
        </div>

        <div id="loginErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>

        <button type="submit" class="hr-auth-submit">
          <i data-lucide="lock" style="width:15px; height:15px;"></i>
          <span>Secure Sign In</span>
        </button>
      </form>

      <div class="hr-auth-security-note">
        <i data-lucide="info"></i>
        <span>Prototype Demo Login: Simulated client-side authentication only. Remember Me stores only your identifier; passwords are never stored in plaintext.</span>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderMfaView(card) {
    const user = this.pendingMfaUser || DataStore.get().adminAccounts[0];
    card.innerHTML = `
      <div class="hr-auth-card-title">OTP / MFA Verification</div>
      <div class="hr-auth-card-sub">Two-step verification for <strong>${DataStore.escapeHtml(user.name)}</strong> (${DataStore.escapeHtml(user.id)})</div>

      <div class="hr-autofill-strip">
        <span>Prototype Demo OTP: <strong class="font-mono">${DataStore.escapeHtml(user.demoOtp)}</strong></span>
        <button type="button" class="btn-link" style="font-size:11.5px;" onclick="document.getElementById('mfaOtpInput').value='${DataStore.escapeHtml(user.demoOtp)}'">Fill OTP</button>
      </div>

      <form onsubmit="Auth.handleMfaSubmit(event)">
        <div class="hr-auth-field">
          <label for="mfaOtpInput">6-Digit Verification Code</label>
          <input type="text" id="mfaOtpInput" class="form-control font-mono" maxlength="6" value="${DataStore.escapeHtml(user.demoOtp)}" placeholder="Enter 6-digit OTP" required>
        </div>

        <div id="mfaErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>

        <button type="submit" class="hr-auth-submit">
          <i data-lucide="shield-check" style="width:15px; height:15px;"></i>
          <span>Verify &amp; Enter HR Portal</span>
        </button>

        <button type="button" class="btn btn-secondary btn-block" style="margin-top:8px;" onclick="Auth.showAuthGate('login')">
          Back to Sign In
        </button>
      </form>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderForgotView(card) {
    card.innerHTML = `
      <div class="hr-auth-card-title">Reset Prototype Password</div>
      <div class="hr-auth-card-sub">Simulated password recovery for HR administrators</div>

      <form onsubmit="Auth.handleForgotSubmit(event)">
        <div class="hr-auth-field">
          <label for="forgotEmail">Registered Email or Employee ID</label>
          <input type="text" id="forgotEmail" class="form-control" placeholder="abena.mensah@medora-hr.demo" required>
        </div>
        <div id="forgotFeedback" class="hidden" style="background:#F0FDF4; border:1px solid #BBF7D0; color:#166534; padding:10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
        <button type="submit" class="hr-auth-submit">Send Prototype Reset Link</button>
        <button type="button" class="btn btn-secondary btn-block" style="margin-top:8px;" onclick="Auth.showAuthGate('login')">Back to Sign In</button>
      </form>
    `;
    if (window.lucide) lucide.createIcons();
  },

  togglePasswordVisibility(inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.type = inp.type === "password" ? "text" : "password";
  },

  handleLoginSubmit(e) {
    e.preventDefault();
    const idInput = (document.getElementById("loginIdentifier").value || "").trim().toLowerCase();
    const passInput = document.getElementById("loginPassword").value || "";
    const remember = document.getElementById("loginRememberMe").checked;
    const errBox = document.getElementById("loginErrorBox");

    const accounts = DataStore.get().adminAccounts || [];
    const user = accounts.find(a =>
      a.id.toLowerCase() === idInput ||
      a.email.toLowerCase() === idInput ||
      a.username.toLowerCase() === idInput
    );

    if (!user || user.demoPass !== passInput) {
      if (errBox) {
        errBox.textContent = "Invalid Employee ID/email or password. Use the prototype demo credentials on the left.";
        errBox.classList.remove("hidden");
      }
      return;
    }

    if (remember) {
      localStorage.setItem(this.REMEMBER_KEY, idInput);
    } else {
      localStorage.removeItem(this.REMEMBER_KEY);
    }

    if (user.mfaRequired) {
      this.pendingMfaUser = user;
      this.showAuthGate("mfa");
    } else {
      this.enterWorkspace(user, true);
    }
  },

  handleMfaSubmit(e) {
    e.preventDefault();
    const otp = (document.getElementById("mfaOtpInput").value || "").trim();
    const user = this.pendingMfaUser;
    const errBox = document.getElementById("mfaErrorBox");

    if (!user || otp !== user.demoOtp) {
      if (errBox) {
        errBox.textContent = "Invalid OTP code. Enter the 6-digit prototype code shown above.";
        errBox.classList.remove("hidden");
      }
      return;
    }
    this.pendingMfaUser = null;
    this.enterWorkspace(user, true);
  },

  handleForgotSubmit(e) {
    e.preventDefault();
    const fb = document.getElementById("forgotFeedback");
    if (fb) {
      fb.textContent = "Prototype reset simulated: use the demo credentials panel to sign in, or change password once signed in.";
      fb.classList.remove("hidden");
    }
  },

  enterWorkspace(user, logEvent = true) {
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({ id: user.id, signedInAt: new Date().toISOString() }));
    if (user.facility) {
      DataStore.setActiveFacility(user.facility);
    }
    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.add("hidden");
    if (shell) shell.classList.remove("hidden");

    if (window.App) {
      App.syncFacilitySelector();
      App.updateHeaderProfile();
    }
    if (logEvent) {
      DataStore.logAudit("Authentication", "HR Admin Sign In", `${user.name} (${user.id}) signed in via prototype auth`, user.name);
    }
    if (window.Navigation) {
      if (user.canAccessESSOnly) window.location.hash = "ess";
      Navigation.init();
    }
    if (window.lucide) lucide.createIcons();
  },

  logout() {
    const user = this.getCurrentUser();
    DataStore.logAudit("Authentication", "Sign Out", `${user.name} signed out`, user.name);
    sessionStorage.removeItem(this.SESSION_KEY);
    this.pendingMfaUser = null;
    if (window.Navigation && Navigation.resetHistory) Navigation.resetHistory();
    try { window.history.replaceState(null, "", "#login"); } catch (_) {}
    this.showAuthGate("login");
  },

  openChangePasswordModal() {
    const user = this.getCurrentUser();
    App.openModal("Change Prototype Password", `
      <form id="changePwdForm" onsubmit="Auth.handleChangePassword(event)">
        <div class="hr-auth-field">
          <label>Current Password</label>
          <input type="password" id="cpCurrent" class="form-control" required>
        </div>
        <div class="hr-auth-field">
          <label>New Password</label>
          <input type="password" id="cpNew" class="form-control" minlength="6" required>
        </div>
        <div class="hr-auth-field">
          <label>Confirm New Password</label>
          <input type="password" id="cpConfirm" class="form-control" minlength="6" required>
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
    DataStore.logAudit("Authentication", "Password Changed", `Prototype password updated for ${user.id}`);
    App.closeModal();
    App.showToast("Password Updated", "Prototype password updated for this browser.", "success");
  }
};

window.Auth = Auth;
