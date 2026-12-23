/**
 * AUTH.JS — CLIENT DEMO SESSION (LOGIN-FREE DEMO MODE)
 * Core Platform Engines — Matching Nurse Portal authentication flow
 */

const Auth = {
  SESSION_KEY: "medora_core_auth_session",
  LOCK_KEY: "medora_core_logged_out",

  init() {
    this.bindEvents();
    if (sessionStorage.getItem(this.LOCK_KEY) === "1") {
      this.showLockScreen();
      return;
    }
    sessionStorage.setItem(this.SESSION_KEY, "authenticated");
    if (window.Navigation) {
      Navigation.init();
    }
  },

  isLocked() {
    return sessionStorage.getItem(this.LOCK_KEY) === "1" || !sessionStorage.getItem(this.SESSION_KEY);
  },

  signInDemo() {
    sessionStorage.removeItem(this.LOCK_KEY);
    sessionStorage.setItem(this.SESSION_KEY, "authenticated");
    if (window.App) App.closeModal();
    if (window.DataStore) DataStore.logActivity("Session Signed In", "Demo session resumed for Core Platform Engines.", "auth");
    if (window.Navigation) Navigation.init();
  },

  showLockScreen() {
    const hosp = window.DataStore ? DataStore.getActiveHospital() : "Medora Hospital";
    const prof = window.DataStore ? DataStore.getProfile() : { name: "Ananya Deshmukh", roleLabel: "Platform Architect", id: "PLT-1001" };
    if (window.App && App.openModal) {
      App.openModal(
        "Session Signed Out / Locked",
        `<div style="font-size:13px; line-height:1.6;">
          <p style="margin-bottom:12px;">Your Core Platform Engines session at <strong>${hosp}</strong> has been signed out and cleared from <code>sessionStorage</code>.</p>
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px;">
            <strong>Quick Demo Sign-In:</strong><br>
            ${prof.name}, ${prof.roleLabel} (${prof.id})
          </div>
        </div>`,
        `<button type="button" class="btn btn-primary" onclick="Auth.signInDemo()">Sign In to Platform Workspace</button>`
      );
    }
  },

  signOutNow() {
    sessionStorage.removeItem(this.SESSION_KEY);
    sessionStorage.setItem(this.LOCK_KEY, "1");
    if (window.DataStore) DataStore.logActivity("Session Signed Out", "Core Platform Engines session cleared.", "auth");
    if (window.App) App.showToast("Signed Out", "Core Platform Engines session cleared.", "info");
    this.showLockScreen();
  },

  bindEvents() {
    const headerLogout = document.getElementById("headerLogoutBtn");
    if (headerLogout) {
      headerLogout.addEventListener("click", (e) => {
        e.preventDefault();
        this.logout();
      });
    }
  },

  logout() {
    const hosp = window.DataStore ? DataStore.getActiveHospital() : "Medora Hospital";
    const prof = window.DataStore ? DataStore.getProfile() : { name: "Ananya Deshmukh", roleLabel: "Platform Architect" };
    if (window.App) {
      App.openModal(
        "Sign Out of Platform Workspace",
        `
        <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px; color:var(--accent);">
            <i data-lucide="shield-check" style="width:22px; height:22px;"></i>
            <strong style="color:var(--text-primary); font-size:14px;">${prof.name} &mdash; ${hosp}</strong>
          </div>
          <p style="margin-bottom:0;">You can remain in the demo workspace or sign out and clear your current session.</p>
        </div>
        `,
        `
          <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Continue in Workspace</button>
          <button type="button" class="btn btn-danger" onclick="Auth.signOutNow()">Sign Out</button>
        `
      );
      if (window.lucide) lucide.createIcons();
    }
  }
};

window.Auth = Auth;
