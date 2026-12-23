/**
 * AUTH.JS — LAB-P1-001 AUTHENTICATION, ROLE-BASED LOGIN, OTP/MFA, FORGOT PASSWORD,
 * REGISTER STAFF PROFILE, CHANGE PASSWORD & LOGOUT
 * Visually aligned with Medora Laboratory Portal Reference UI.
 */

const Auth = {
  SESSION_KEY: "medora_lab_auth_session",
  REMEMBER_KEY: "medora_lab_remember_identifier",
  pendingMfaUser: null,
  selectedRoleId: "LAB-2001",
  currentView: "login", // login | mfa | forgot | signup

  init() {
    this.renderDemoRoles();
    const sessionRaw = sessionStorage.getItem(this.SESSION_KEY);
    if (sessionRaw) {
      try {
        const parsed = JSON.parse(sessionRaw);
        const user = this.findStaffById(parsed.id);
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

  findStaffById(id) {
    const accounts = (DataStore.get().staffAccounts || []);
    return accounts.find(a => a.id === id) || null;
  },

  getCurrentUser() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return this.findStaffById(parsed.id) || DataStore.get().staffAccounts[0];
      }
    } catch (e) { /* fallback */ }
    return DataStore.get().staffAccounts[0];
  },

  isAuthenticated() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.id && this.findStaffById(parsed.id));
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
    this.renderAuthCard();
    if (window.lucide) lucide.createIcons();
  },

  renderDemoRoles() {
    const container = document.getElementById("demoRoleSelectorList");
    if (!container) return;
    const accounts = DataStore.get().staffAccounts || [];
    const iconMap = {
      "Pathologist": "microscope",
      "Medical Lab Scientist (MLS)": "flask-conical",
      "Phlebotomy & Accessioning Tech": "syringe"
    };
    container.innerHTML = accounts.slice(0, 3).map(acc => {
      const active = acc.id === this.selectedRoleId;
      return `
        <button type="button" class="lab-demo-role-btn ${active ? 'active' : ''}" onclick="Auth.selectDemoRole('${acc.id}')">
          <div class="lab-demo-role-left">
            <i data-lucide="${iconMap[acc.role] || 'user-check'}"></i>
            <div style="min-width:0;">
              <div class="lab-demo-role-name">Demo ${DataStore.escapeHtml(acc.roleShort)} — ${DataStore.escapeHtml(acc.name)}</div>
              <div class="lab-demo-role-creds">${DataStore.escapeHtml(acc.username)} / ${DataStore.escapeHtml(acc.demoPass)}${acc.mfaRequired ? ' · MFA' : ''}</div>
            </div>
          </div>
          <span class="lab-demo-action-tag">${active ? 'Filled' : 'Auto-Fill'}</span>
        </button>
      `;
    }).join("");
    if (window.lucide) lucide.createIcons();
  },

  selectDemoRole(staffId) {
    this.selectedRoleId = staffId;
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
    if (this.currentView === "signup") {
      this.renderSignupView(card);
      return;
    }

    const demoUser = this.findStaffById(this.selectedRoleId) || DataStore.get().staffAccounts[0];
    const remembered = localStorage.getItem(this.REMEMBER_KEY) || "";
    const emailVal = autoFill ? demoUser.email : remembered;
    const passVal = autoFill ? demoUser.demoPass : "";

    card.innerHTML = `
      <div class="lab-auth-card-title">Laboratory Staff Login</div>
      <div class="lab-auth-card-sub">City General Hospital Clinical Lab &bull; Phase 1 Portal</div>

      <div class="lab-autofill-strip">
        <span style="display:flex; align-items:center; gap:6px;">
          <i data-lucide="sparkles" style="width:13px; height:13px;"></i>
          <span>${autoFill ? 'Demo credentials auto-filled — click Login to verify' : 'Enter your Medora laboratory credentials'}</span>
        </span>
        <button type="button" class="btn-link" style="font-size:11.5px;" onclick="Auth.clearLoginForm()">
          <i data-lucide="rotate-ccw" style="width:12px; height:12px;"></i> Clear
        </button>
      </div>

      <form id="labLoginForm" onsubmit="Auth.handleLoginSubmit(event)">
        <div class="lab-auth-field">
          <label for="loginIdentifier">Email or Username</label>
          <input type="text" id="loginIdentifier" class="form-control" value="${DataStore.escapeHtml(emailVal)}" placeholder="name@medoralab.demo" required>
        </div>

        <div class="lab-auth-field">
          <label for="loginPassword">Password</label>
          <div class="lab-password-wrap">
            <input type="password" id="loginPassword" class="form-control" value="${DataStore.escapeHtml(passVal)}" placeholder="Enter password" required>
            <button type="button" class="lab-password-toggle" onclick="Auth.togglePasswordVisibility('loginPassword')" title="Toggle password visibility">
              <i data-lucide="eye" style="width:16px; height:16px;"></i>
            </button>
          </div>
        </div>

        <div class="lab-auth-row">
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer; color:#404040;">
            <input type="checkbox" id="loginRememberMe" ${remembered ? 'checked' : ''}>
            <span>Remember me</span>
          </label>
          <button type="button" class="btn-link" style="font-size:12px; font-weight:600;" onclick="Auth.showAuthGate('forgot')">Forgot password?</button>
        </div>

        <div id="loginErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>

        <button type="submit" class="lab-auth-submit" id="labLoginSubmitBtn">
          <span>Login</span>
        </button>
        <button type="button" class="btn btn-secondary btn-block" style="margin-top:8px; height:36px;" onclick="Auth.quickDemoLogin()">
          <i data-lucide="zap" style="width:14px; height:14px;"></i>
          <span>1-Click Demo Sign In (Skip MFA)</span>
        </button>
      </form>

      <div class="lab-auth-security-note">
        <i data-lucide="shield-check"></i>
        <span>Remember Me retains only your login identifier — passwords are never stored in plaintext.</span>
      </div>

      <div class="lab-auth-footer-link">
        New staff member? <button type="button" class="btn-link" style="font-weight:700; color:#171717;" onclick="Auth.showAuthGate('signup')">Register Staff Profile</button>
      </div>
    `;
  },

  clearLoginForm() {
    this.renderAuthCard(false);
    if (window.lucide) lucide.createIcons();
  },

  quickDemoLogin() {
    const demoUser = this.findStaffById(this.selectedRoleId) || (DataStore.get().staffAccounts || [])[0];
    if (!demoUser) return;
    this.enterWorkspace(demoUser, true, false);
  },

  togglePasswordVisibility(inputId) {
    const el = document.getElementById(inputId);
    if (!el) return;
    el.type = el.type === "password" ? "text" : "password";
  },

  handleLoginSubmit(e) {
    e.preventDefault();
    const identifier = (document.getElementById("loginIdentifier")?.value || "").trim().toLowerCase();
    const password = document.getElementById("loginPassword")?.value || "";
    const remember = document.getElementById("loginRememberMe")?.checked;
    const errBox = document.getElementById("loginErrorBox");

    const accounts = DataStore.get().staffAccounts || [];
    const matched = accounts.find(a =>
      (a.email.toLowerCase() === identifier || a.username.toLowerCase() === identifier) &&
      a.demoPass === password
    );

    if (!matched) {
      if (errBox) {
        errBox.textContent = "Invalid laboratory credentials. Select a demo role on the left or verify your username and password.";
        errBox.classList.remove("hidden");
      }
      DataStore.logAudit("Login History", "Failed Login Attempt", `Failed authentication for identifier "${identifier}"`);
      return;
    }

    // Never store password in localStorage; Remember Me stores identifier only
    if (remember) {
      localStorage.setItem(this.REMEMBER_KEY, matched.email);
    } else {
      localStorage.removeItem(this.REMEMBER_KEY);
    }

    if (matched.mfaRequired) {
      this.pendingMfaUser = matched;
      this.currentView = "mfa";
      this.renderAuthCard();
      if (window.lucide) lucide.createIcons();
      return;
    }

    this.enterWorkspace(matched, true);
  },

  renderMfaView(card) {
    const user = this.pendingMfaUser;
    if (!user) {
      this.showAuthGate("login");
      return;
    }
    const digits = (user.mfaDemoCode || "482910").split("");
    card.innerHTML = `
      <div class="lab-auth-card-title">Multi-Factor Verification (MFA)</div>
      <div class="lab-auth-card-sub">Required for <strong>${DataStore.escapeHtml(user.role)}</strong> clinical privileges</div>

      <div class="lab-autofill-strip">
        <span style="display:flex; align-items:center; gap:6px;">
          <i data-lucide="smartphone" style="width:14px; height:14px;"></i>
          <span>Demo Authenticator OTP: <strong class="mono-code">${DataStore.escapeHtml(user.mfaDemoCode)}</strong></span>
        </span>
      </div>

      <form id="labMfaForm" onsubmit="Auth.handleMfaVerify(event)">
        <label style="font-size:12px; font-weight:600; color:#262626;">Enter 6-Digit Verification Code</label>
        <div class="lab-otp-inputs">
          ${digits.map((d, idx) => `<input type="text" size="1" inputmode="numeric" maxlength="1" class="mfa-digit" id="mfaDigit${idx}" value="${d}" oninput="if(this.value && ${idx} < 5){ const nx=document.getElementById('mfaDigit${idx + 1}'); if(nx) nx.focus(); }" required>`).join("")}
        </div>

        <div id="mfaErrorBox" class="hidden" style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;"></div>

        <button type="submit" class="lab-auth-submit" id="labMfaVerifyBtn">
          <i data-lucide="shield-check" style="width:15px; height:15px;"></i>
          <span>Verify OTP &amp; Sign In</span>
        </button>
      </form>

      <div class="lab-auth-footer-link" style="display:flex; justify-content:space-between; align-items:center;">
        <button type="button" class="btn-link" onclick="Auth.showAuthGate('login')">&larr; Back to Login</button>
        <button type="button" class="btn-link" onclick="App.showToast('OTP Dispatched', 'Fresh 6-digit MFA code sent to registered authenticator.', 'info')">Resend OTP</button>
      </div>
    `;
  },

  handleMfaVerify(e) {
    e.preventDefault();
    const user = this.pendingMfaUser;
    if (!user) return;
    let entered = "";
    for (let i = 0; i < 6; i++) {
      entered += (document.getElementById(`mfaDigit${i}`)?.value || "").trim();
    }
    if (!entered || entered !== user.mfaDemoCode) {
      const box = document.getElementById("mfaErrorBox");
      if (box) {
        box.textContent = `Invalid OTP code. Use ${user.mfaDemoCode} for local evaluation.`;
        box.classList.remove("hidden");
      }
      return;
    }
    this.pendingMfaUser = null;
    this.enterWorkspace(user, true, true);
  },

  renderForgotView(card) {
    card.innerHTML = `
      <div class="lab-auth-card-title">Reset Laboratory Password</div>
      <div class="lab-auth-card-sub">Receive a one-time recovery code on your verified clinical email</div>

      <form onsubmit="Auth.handleForgotSubmit(event)">
        <div class="lab-auth-field">
          <label for="forgotEmail">Registered Laboratory Email</label>
          <input type="email" id="forgotEmail" class="form-control" placeholder="name@medoralab.demo" required>
        </div>
        <div id="forgotOtpStep" class="hidden">
          <div class="lab-auth-field">
            <label for="forgotOtpCode">Recovery OTP (Demo: 654321)</label>
            <input type="text" id="forgotOtpCode" class="form-control mono-code" value="654321">
          </div>
          <div class="lab-auth-field">
            <label for="forgotNewPass">New Password (min 8 chars)</label>
            <input type="password" id="forgotNewPass" class="form-control" placeholder="Enter new strong password">
          </div>
        </div>
        <button type="submit" class="lab-auth-submit" id="forgotSubmitBtn">Send Recovery OTP</button>
      </form>

      <div class="lab-auth-footer-link">
        <button type="button" class="btn-link" onclick="Auth.showAuthGate('login')">&larr; Back to Staff Login</button>
      </div>
    `;
  },

  handleForgotSubmit(e) {
    e.preventDefault();
    const step = document.getElementById("forgotOtpStep");
    const btn = document.getElementById("forgotSubmitBtn");
    const email = (document.getElementById("forgotEmail")?.value || "").trim().toLowerCase();
    if (step && step.classList.contains("hidden")) {
      step.classList.remove("hidden");
      if (btn) btn.textContent = "Verify OTP & Reset Password";
      if (window.App) App.showToast("Recovery OTP Sent", `Demo recovery OTP (654321) generated for ${email}.`, "info");
      return;
    }
    const newPass = document.getElementById("forgotNewPass")?.value || "";
    if (newPass.length < 8) {
      if (window.App) App.showToast("Password Policy", "Password must be at least 8 characters long.", "warning");
      return;
    }
    const data = DataStore.get();
    const acc = (data.staffAccounts || []).find(a => a.email.toLowerCase() === email);
    if (acc) {
      acc.demoPass = newPass;
      DataStore.save();
      DataStore.logAudit("Login History", "Password Reset Completed", `Password updated via OTP recovery for ${acc.email}`, acc);
    }
    if (window.App) App.showToast("Password Updated", "You may now sign in with your updated password.", "success");
    this.showAuthGate("login");
  },

  renderSignupView(card) {
    card.innerHTML = `
      <div class="lab-auth-card-title">Register Laboratory Staff</div>
      <div class="lab-auth-card-sub">Create a verified Phase 1 staff profile for local evaluation</div>

      <form onsubmit="Auth.handleSignupSubmit(event)">
        <div class="lab-auth-field">
          <label for="regName">Full Name</label>
          <input type="text" id="regName" class="form-control" placeholder="e.g., Dr. Kavita Rao" required>
        </div>
        <div class="lab-auth-field">
          <label for="regEmail">Clinical Email</label>
          <input type="email" id="regEmail" class="form-control" placeholder="k.rao@medoralab.demo" required>
        </div>
        <div class="lab-auth-field">
          <label for="regRole">Laboratory Role</label>
          <select id="regRole" class="form-control">
            <option value="Medical Lab Scientist (MLS)">Medical Lab Scientist (MLS)</option>
            <option value="Pathologist">Pathologist (Digital Sign-Off)</option>
            <option value="Phlebotomy & Accessioning Tech">Phlebotomy & Accessioning Tech</option>
          </select>
        </div>
        <div class="lab-auth-field">
          <label for="regLicense">Clinical License Number</label>
          <input type="text" id="regLicense" class="form-control mono-code" placeholder="MLS-88120-NY" required>
        </div>
        <div class="lab-auth-field">
          <label for="regPassword">Password (min 8 chars)</label>
          <input type="password" id="regPassword" class="form-control" minlength="8" required>
        </div>
        <button type="submit" class="lab-auth-submit">Create Laboratory Account</button>
      </form>

      <div class="lab-auth-footer-link">
        Already registered? <button type="button" class="btn-link" onclick="Auth.showAuthGate('login')">Sign In</button>
      </div>
    `;
  },

  handleSignupSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const role = document.getElementById("regRole").value;
    const license = document.getElementById("regLicense").value.trim();
    const password = document.getElementById("regPassword").value;

    const data = DataStore.get();
    const newId = `LAB-${2100 + data.staffAccounts.length}`;
    const isPath = role === "Pathologist";
    const newUser = {
      id: newId,
      username: email.split("@")[0],
      email,
      demoPass: password,
      name,
      credentials: isPath ? "MD" : "MLS",
      role,
      roleShort: isPath ? "Pathologist" : role.includes("MLS") ? "MLS Scientist" : "Phlebotomy Tech",
      roleBadge: isPath ? "PATHOLOGIST · SIGN-OFF ENABLED" : "LAB STAFF · ACTIVE",
      department: "Clinical Laboratory Operations",
      workingHours: "08:00 – 17:00",
      phone: "+1 (555) 210-4500",
      licenseNo: license,
      licenseStatus: "Pending Verification",
      medoraStatus: "Provisioned Staff",
      mfaRequired: false,
      mfaDemoCode: "123456",
      canVerifyResults: isPath,
      canCancelOrders: isPath,
      facility: DataStore.getActiveFacility(),
      photo: ""
    };
    data.staffAccounts.push(newUser);
    DataStore.save();
    DataStore.logAudit("Login History", "Staff Profile Registered", `New account ${newId} (${role}) registered`, newUser);
    this.enterWorkspace(newUser, true);
  },

  enterWorkspace(user, logSession = true, mfaUsed = false) {
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({ id: user.id, role: user.role, loginAt: DataStore.nowTimestamp() }));

    const gate = document.getElementById("authGate");
    const shell = document.getElementById("appShell");
    if (gate) gate.classList.add("hidden");
    if (shell) shell.classList.remove("hidden");

    if (logSession) {
      DataStore.logAudit(
        "Login History",
        mfaUsed ? "Authenticated Sign-In (MFA Verified)" : "Authenticated Sign-In",
        `Signed in as ${user.name} (${user.role}) at ${DataStore.getActiveFacility()}`,
        user
      );
    }

    if (window.App) {
      App.updateHeaderProfile();
      App.showToast("Session Authenticated", `Welcome, ${user.name} (${user.roleShort}).`, "success");
    }
    if (window.Navigation) {
      Navigation.init();
    }
  },

  openChangePasswordModal() {
    const user = this.getCurrentUser();
    App.openModal(
      "Change Account Password",
      `
        <form id="changePwdModalForm" onsubmit="Auth.submitChangePassword(event)">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Current Password</label>
            <input type="password" id="cpCurrent" class="form-control" value="${DataStore.escapeHtml(user.demoPass)}" required>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">New Password (minimum 8 characters)</label>
            <input type="password" id="cpNew" class="form-control" minlength="8" placeholder="Enter new strong password" required>
          </div>
          <div class="form-group">
            <label class="form-label">Confirm New Password</label>
            <input type="password" id="cpConfirm" class="form-control" minlength="8" placeholder="Re-enter new password" required>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('changePwdModalForm').requestSubmit()">Update Password</button>
      `
    );
  },

  submitChangePassword(e) {
    e.preventDefault();
    const user = this.getCurrentUser();
    const cur = document.getElementById("cpCurrent").value;
    const nw = document.getElementById("cpNew").value;
    const cf = document.getElementById("cpConfirm").value;
    if (cur !== user.demoPass) {
      App.showToast("Verification Failed", "Current password does not match.", "danger");
      return;
    }
    if (nw !== cf) {
      App.showToast("Mismatch", "New password and confirmation do not match.", "warning");
      return;
    }
    user.demoPass = nw;
    DataStore.save();
    DataStore.logAudit("Login History", "Password Changed", `User ${user.id} rotated account password`);
    App.closeModal();
    App.showToast("Password Updated", "Your laboratory portal password has been changed.", "success");
  },

  logout() {
    const user = this.getCurrentUser();
    DataStore.logAudit("Login History", "Signed Out", `Session terminated for ${user.name} (${user.id})`, user);
    sessionStorage.removeItem(this.SESSION_KEY);
    if (window.Navigation && Navigation.resetHistory) Navigation.resetHistory();
    try { window.history.replaceState(null, "", "#login"); } catch (_) {}
    this.showAuthGate("login");
  }
};

window.Auth = Auth;
