/**
 * AUTH.JS — MDIR-P1-001: Login, Logout, Mandatory MFA, OTP & Password Reset
 * Prototype client-side authentication using SessionStorage.
 * Namespace: medora_medical_director_auth_session
 * NOTE: Prototype mechanism only — do not claim production security.
 */

const Auth = {
  SESSION_KEY: "medora_medical_director_auth_session",
  REMEMBER_KEY: "medora_mdir_remember_identifier",
  selectedRoleId: "MDIR-001",
  currentView: "login", // login | mfa | forgot
  pendingMfaUser: null,

  init() {
    this.renderDemoRoles();
    const session = this.getSession();
    if (session && session.mfaVerified === true) {
      const user = this.findDirectorById(session.id);
      if (user) {
        this.enterWorkspace(user, false);
        return;
      }
    }
    sessionStorage.removeItem(this.SESSION_KEY);
    this.showAuthGate("login");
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

  isAuthenticated() {
    const s = this.getSession();
    return !!(s && s.id && s.mfaVerified === true);
  },

  findDirectorById(id) {
    const list = (DataStore.get().directorAccounts || []);
    return list.find(a => a.id === id) || null;
  },

  getCurrentUser() {
    const s = this.getSession();
    if (s && s.mfaVerified === true) {
      return this.findDirectorById(s.id) || null;
    }
    return null;
  },

  // Programmatic API for both UI and automated verification
  verifyCredentials(identifier, password) {
    const idInput = String(identifier || "").trim().toLowerCase();
    const passInput = String(password || "");
    const accounts = DataStore.get().directorAccounts || [];
    const user = accounts.find(a =>
      a.id.toLowerCase() === idInput ||
      a.email.toLowerCase() === idInput ||
      a.username.toLowerCase() === idInput
    );
    if (!user || user.demoPass !== passInput) {
      return { ok: false, error: "Invalid Employee ID/email or password." };
    }
    // MFA is ALWAYS mandatory for Medical Director role
    this.pendingMfaUser = user;
    return { ok: true, mfaRequired: true, user };
  },

  verifyMfaOtp(otpCode) {
    const otp = String(otpCode || "").trim();
    const user = this.pendingMfaUser;
    if (!user) {
      return { ok: false, error: "No active login challenge. Please sign in again." };
    }
    if (otp !== user.demoOtp) {
      return { ok: false, error: "Invalid 6-digit OTP verification code." };
    }
    this.pendingMfaUser = null;
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({
      id: user.id,
      mfaVerified: true,
      signedInAt: new Date().toISOString()
    }));
    return { ok: true, user };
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
    const accounts = DataStore.get().directorAccounts || [];
    container.innerHTML = accounts.map(acc => {
      const active = acc.id === this.selectedRoleId;
      return `
        <button type="button" class="hr-demo-role-btn ${active ? 'active' : ''}" onclick="Auth.selectDemoRole('${acc.id}')">
          <div class="hr-demo-role-left">
            <i data-lucide="shield-check"></i>
            <div style="min-width:0;">
              <div class="hr-demo-role-name">${DataStore.escapeHtml(acc.roleShort)} — ${DataStore.escapeHtml(acc.name)} (${DataStore.escapeHtml(acc.id)})</div>
              <div class="hr-demo-role-creds">${DataStore.escapeHtml(acc.email)} / ${DataStore.escapeHtml(acc.demoPass)} · Mandatory OTP: ${DataStore.escapeHtml(acc.demoOtp)}</div>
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

    const demoUser = this.findDirectorById(this.selectedRoleId) || DataStore.get().directorAccounts[0];
    const remembered = localStorage.getItem(this.REMEMBER_KEY) || "";
    const idVal = autoFill ? demoUser.email : remembered;
    const passVal = autoFill ? demoUser.demoPass : "";

    card.innerHTML = `
      <div class="hr-auth-card-title">Medical Director Sign In</div>
      <div class="hr-auth-card-sub">Medora Healthcare Ecosystem &bull; Clinical Governance Prototype</div>

      <div class="hr-autofill-strip">
        <span style="display:flex; align-items:center; gap:6px;">
          <i data-lucide="sparkles" style="width:14px; height:14px;"></i>
          <span>${autoFill ? 'Prototype demo credentials auto-filled' : 'Enter Employee ID or registered email'}</span>
        </span>
        <button type="button" class="btn-link" style="font-size:11.5px;" onclick="Auth.renderAuthCard(false)">Clear</button>
      </div>

      <form id="mdirLoginForm" onsubmit="Auth.handleLoginSubmit(event)">
        <div class="hr-auth-field">
          <label for="loginIdentifier">Employee ID or Registered Email</label>
          <input type="text" id="loginIdentifier" class="form-control" value="${DataStore.escapeHtml(idVal)}" placeholder="MDIR-001 or k.osei-mensah@medora-mdir.demo" required>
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
            <span>Remember identifier</span>
          </label>
          <button type="button" class="btn-link" style="font-size:12px; font-weight:600;" onclick="Auth.showAuthGate('forgot')">Forgot password?</button>
        </div>

        <div id="loginErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>

        <button type="submit" class="hr-auth-submit">
          <i data-lucide="lock" style="width:15px; height:15px;"></i>
          <span>Continue to Mandatory MFA</span>
        </button>
      </form>

      <div class="hr-auth-security-note">
        <i data-lucide="info"></i>
        <span>Prototype Authentication Notice: Client-side simulation only (not production security). Mandatory MFA/OTP step is required before privileged governance access.</span>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderMfaView(card) {
    const user = this.pendingMfaUser || DataStore.get().directorAccounts[0];
    card.innerHTML = `
      <div class="hr-auth-card-title">Mandatory MFA / OTP Verification</div>
      <div class="hr-auth-card-sub">Step 2 of 2 for <strong>${DataStore.escapeHtml(user.name)}</strong> (${DataStore.escapeHtml(user.id)})</div>

      <div class="hr-autofill-strip">
        <span>Prototype Demo OTP: <strong class="font-mono">${DataStore.escapeHtml(user.demoOtp)}</strong></span>
        <button type="button" class="btn-link" style="font-size:11.5px;" onclick="document.getElementById('mfaOtpInput').value='${DataStore.escapeHtml(user.demoOtp)}'">Fill OTP</button>
      </div>

      <form onsubmit="Auth.handleMfaSubmit(event)">
        <div class="hr-auth-field">
          <label for="mfaOtpInput">6-Digit One-Time Verification Code</label>
          <input type="text" id="mfaOtpInput" class="form-control font-mono" maxlength="6" value="" placeholder="Enter 6-digit OTP" required>
        </div>

        <div id="mfaErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>

        <button type="submit" class="hr-auth-submit">
          <i data-lucide="shield-check" style="width:15px; height:15px;"></i>
          <span>Verify OTP &amp; Enter Governance Portal</span>
        </button>

        <button type="button" class="btn btn-secondary btn-block" style="margin-top:8px;" onclick="Auth.pendingMfaUser=null; Auth.showAuthGate('login')">
          Cancel &amp; Return to Sign In
        </button>
      </form>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderForgotView(card) {
    card.innerHTML = `
      <div class="hr-auth-card-title">Password Reset (Prototype)</div>
      <div class="hr-auth-card-sub">Simulated password recovery for Medical Director accounts</div>

      <form onsubmit="Auth.handleForgotSubmit(event)">
        <div class="hr-auth-field">
          <label for="forgotIdentifier">Employee ID or Registered Email</label>
          <input type="text" id="forgotIdentifier" class="form-control" placeholder="MDIR-001 or k.osei-mensah@medora-mdir.demo" required>
        </div>
        <div class="hr-auth-field">
          <label for="forgotNewPass">New Prototype Password (min 8 chars)</label>
          <input type="password" id="forgotNewPass" class="form-control" minlength="8" placeholder="Enter new prototype password" required>
        </div>
        <div id="forgotError" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
        <div id="forgotFeedback" class="hidden" style="background:#F0FDF4; border:1px solid #BBF7D0; color:#166534; padding:10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>
        <button type="submit" class="hr-auth-submit">Reset Prototype Password</button>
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
    const idInput = (document.getElementById("loginIdentifier").value || "").trim();
    const passInput = document.getElementById("loginPassword").value || "";
    const remember = document.getElementById("loginRememberMe").checked;
    const errBox = document.getElementById("loginErrorBox");

    const res = this.verifyCredentials(idInput, passInput);
    if (!res.ok) {
      if (errBox) {
        errBox.textContent = res.error + " Use the prototype demo credentials on the left.";
        errBox.classList.remove("hidden");
      }
      return;
    }

    if (remember) localStorage.setItem(this.REMEMBER_KEY, idInput);
    else localStorage.removeItem(this.REMEMBER_KEY);

    this.showAuthGate("mfa");
  },

  handleMfaSubmit(e) {
    e.preventDefault();
    const otp = (document.getElementById("mfaOtpInput").value || "").trim();
    const errBox = document.getElementById("mfaErrorBox");

    const res = this.verifyMfaOtp(otp);
    if (!res.ok) {
      if (errBox) {
        errBox.textContent = res.error;
        errBox.classList.remove("hidden");
      }
      return;
    }
    this.enterWorkspace(res.user, true);
  },

  handleForgotSubmit(e) {
    e.preventDefault();
    const idVal = (document.getElementById("forgotIdentifier").value || "").trim().toLowerCase();
    const newPass = document.getElementById("forgotNewPass").value || "";
    const err = document.getElementById("forgotError");
    const fb = document.getElementById("forgotFeedback");

    const acc = (DataStore.get().directorAccounts || []).find(a =>
      a.id.toLowerCase() === idVal || a.email.toLowerCase() === idVal || a.username.toLowerCase() === idVal
    );
    if (!acc) {
      if (err) { err.textContent = "Account not found in prototype directory."; err.classList.remove("hidden"); }
      if (fb) fb.classList.add("hidden");
      return;
    }
    acc.demoPass = newPass;
    DataStore.save();
    DataStore.logAudit("Authentication", "Prototype Password Reset", `Password reset simulated for ${acc.id}`, acc.name);
    if (err) err.classList.add("hidden");
    if (fb) {
      fb.textContent = `Prototype password updated for ${acc.name} (${acc.id}). Return to Sign In to authenticate with mandatory MFA.`;
      fb.classList.remove("hidden");
    }
    this.renderDemoRoles();
  },

  enterWorkspace(user, logEvent = true) {
    if (user.facility) DataStore.setActiveFacility(user.facility);
    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.add("hidden");
    if (shell) shell.classList.remove("hidden");

    if (window.App) {
      App.syncFacilitySelector();
      App.updateHeaderProfile();
    }
    if (logEvent) {
      DataStore.logAudit("Authentication", "Medical Director Sign In (MFA Verified)", `${user.name} (${user.id}) completed prototype login + MFA/OTP.`, `${user.name} (${user.id})`);
    }
    if (window.Navigation) {
      Navigation.init();
    }
    if (window.lucide) lucide.createIcons();
  },

  logout() {
    const user = this.getCurrentUser();
    if (user) {
      DataStore.logAudit("Authentication", "Sign Out", `${user.name} (${user.id}) signed out.`, `${user.name} (${user.id})`);
    }
    sessionStorage.removeItem(this.SESSION_KEY);
    this.pendingMfaUser = null;
    if (window.Navigation && Navigation.resetHistory) Navigation.resetHistory();
    try { window.history.replaceState(null, "", "#login"); } catch (_) {}
    this.showAuthGate("login");
  },

  openChangePasswordModal() {
    if (!this.isAuthenticated()) return;
    App.openModal("Change Prototype Password", `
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
    DataStore.logAudit("Authentication", "Password Changed", `Prototype password updated for ${user.id}`, `${user.name} (${user.id})`);
    App.closeModal();
    App.showToast("Password Updated", "Prototype password updated for your account.", "success");
  }
};

window.Auth = Auth;
