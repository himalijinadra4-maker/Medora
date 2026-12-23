/**
 * AUTH.JS — CLIENT DEMO SESSION (LOGIN-FREE DEMO MODE)
 * Nurse Portal — Hospital Management System
 */

const Auth = {
  SESSION_KEY: "medora_nurse_auth_session",
  LOCK_KEY: "medora_nurse_logged_out",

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
    if (window.Navigation) Navigation.init();
  },

  showLockScreen() {
    const hosp = window.DataStore ? DataStore.getActiveHospital() : "Medora Hospital";
    if (window.App && App.openModal) {
      App.openModal(
        "Session Signed Out / Locked",
        `<div style="font-size:13px; line-height:1.6;">
          <p style="margin-bottom:12px;">Your nursing workstation session at <strong>${hosp}</strong> has been signed out and cleared from <code>sessionStorage</code>.</p>
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px;">
            <strong>Quick Demo Sign-In:</strong><br>
            Sarah Johnson, Registered Nurse (NUR-1024)
          </div>
        </div>`,
        `<button type="button" class="btn btn-primary" onclick="Auth.signInDemo()">Sign In to Nurse Workspace</button>`
      );
    }
  },

  signOutNow() {
    sessionStorage.removeItem(this.SESSION_KEY);
    sessionStorage.setItem(this.LOCK_KEY, "1");
    if (window.App) App.showToast("Signed Out", "Nurse Portal session cleared.", "info");
    this.showLockScreen();
  },

  checkSession() {
    if (this.isLocked()) {
      this.showLockScreen();
      return;
    }
    if (window.Navigation) {
      Navigation.init();
    }
  },

  bindEvents() {
    const sidebarLogout = document.getElementById("sidebarLogoutBtn");
    const headerLogout = document.getElementById("headerLogoutBtn");

    if (sidebarLogout) {
      sidebarLogout.addEventListener("click", (e) => {
        e.preventDefault();
        this.logout();
      });
    }

    if (headerLogout) {
      headerLogout.addEventListener("click", (e) => {
        e.preventDefault();
        this.logout();
      });
    }
  },

  logout() {
    const currentHosp = window.DataStore ? DataStore.getActiveHospital() : "Medora Hospital";
    const pendingTasks = (window.DataStore && DataStore.getFilteredTasks) ? DataStore.getFilteredTasks().filter(t => t.status !== "Completed").length : 0;
    const pendingMeds = (window.DataStore && DataStore.getFilteredMedications) ? DataStore.getFilteredMedications().filter(m => m.status === "Scheduled").length : 0;
    if (window.App) {
      App.openModal(
        "End Shift / Workstation Session",
        `
        <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px; color:var(--accent);">
            <i data-lucide="shield-check" style="width:22px; height:22px;"></i>
            <strong style="color:var(--text-primary); font-size:14px;">Sarah Johnson, RN &mdash; ${currentHosp}</strong>
          </div>
          ${(pendingTasks > 0 || pendingMeds > 0) ? `
            <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:10px 12px; margin-bottom:12px; color:#92400E;">
              <strong>End-of-Shift Notice (Non-Blocking):</strong> You have <strong>${pendingTasks} pending tasks</strong> and <strong>${pendingMeds} due medications</strong>. Consider submitting Shift Handover before signing out.
            </div>
          ` : ""}
          <p style="margin-bottom:0;">You can submit a Shift Handover, stay in the demo workspace, or sign out and clear your workstation session.</p>
        </div>
        `,
        `
          <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Continue in Workspace</button>
          <button type="button" class="btn btn-secondary" onclick="App.closeModal(); Navigation.navigateTo('shift-handover', { tab: 'outgoing' })">Shift Handover</button>
          <button type="button" class="btn btn-danger" onclick="Auth.signOutNow()">Sign Out</button>
        `
      );
      if (window.lucide) lucide.createIcons();
    }
  }
};

window.Auth = Auth;
