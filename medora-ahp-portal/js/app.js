/**
 * MEDORA AHP PORTAL — MAIN APP ENTRYPOINT
 */

window.MedoraApp = (function() {
  'use strict';

  function registerRoutes() {
    MedoraRouter.register('dashboard', (c, p) => DashboardPage.render(c, p));
    MedoraRouter.register('patients', (c, p) => PatientsPage.render(c, p));
    MedoraRouter.register('assessments', (c, p) => AssessmentsPage.render(c, p));
    MedoraRouter.register('therapy-plans', (c, p) => TherapyPlansPage.render(c, p));
    MedoraRouter.register('scheduling', (c, p) => SchedulingPage.render(c, p));
    MedoraRouter.register('tasks', (c, p) => TasksPage.render(c, p));
    MedoraRouter.register('referrals', (c, p) => ReferralsPage.render(c, p));
    MedoraRouter.register('messages', (c, p) => MessagesPage.render(c, p));
    MedoraRouter.register('telemedicine', (c, p) => TelemedicinePage.render(c, p));
    MedoraRouter.register('consent', (c, p) => ConsentPage.render(c, p));
    MedoraRouter.register('reports', (c, p) => ReportsPage.render(c, p));
    MedoraRouter.register('profile', (c, p) => SettingsPage.render(c, Object.assign({}, p, { section: 'view-profile' })));
    MedoraRouter.register('settings', (c, p) => SettingsPage.render(c, p));
  }

  function renderAuthScreen() {
    const root = document.getElementById('main-root');
    if (root) MedoraAuthPage.render(root);
  }

  function renderShell() {
    const root = document.getElementById('main-root');
    if (!root) return;
    if (!MedoraStore.isAuthenticated()) {
      renderAuthScreen();
      return;
    }

    MedoraComponents.applyFacilityTheme(MedoraStore.getActiveFacility());

    root.innerHTML = `
      <div id="app-root">
        <aside id="app-sidebar" class="app-sidebar"></aside>
        <div class="app-main">
          <div id="topbar-container"></div>
          <div id="context-banner-container"></div>
          <main id="page-container" class="page-container"></main>
        </div>
      </div>
    `;

    MedoraComponents.renderSidebar(document.getElementById('app-sidebar'));
    MedoraComponents.renderTopBar(document.getElementById('topbar-container'));
    MedoraComponents.renderContextBanner(document.getElementById('context-banner-container'));
    MedoraRouter.resolve();
  }

  function requestContextSwitch(targetFacilityId) {
    MedoraComponents.closeAllPopovers();
    const cur = MedoraStore.getActiveFacility();
    if (cur.id === targetFacilityId) return;

    const doSwitch = () => {
      const ok = MedoraStore.switchFacility(targetFacilityId);
      if (ok) {
        const next = MedoraStore.getActiveFacility();
        MedoraComponents.applyFacilityTheme(next);
        MedoraComponents.playContextSwitchSound();
        MedoraComponents.showToast(`Switched clinical context to ${next.name}. Previous patient selection cleared.`, 'success');
        const sb = document.getElementById('app-sidebar');
        const tb = document.getElementById('topbar-container');
        const cb = document.getElementById('context-banner-container');
        if (sb) MedoraComponents.renderSidebar(sb);
        if (tb) MedoraComponents.renderTopBar(tb);
        if (cb) MedoraComponents.renderContextBanner(cb);
        MedoraRouter.navigate('dashboard');
      }
    };

    if (MedoraStore.isDirty()) {
      MedoraComponents.showConfirm(
        'Unsaved Documentation Warning',
        'You have unsaved clinical documentation in the current facility context. Switching facilities will clear your current patient context and discard unsaved changes. Continue?',
        doSwitch,
        'Discard & Switch'
      );
    } else {
      doSwitch();
    }
  }

  function handleLogout() {
    MedoraComponents.closeAllPopovers();
    const doOut = () => {
      MedoraStore.logout();
      window.location.hash = '#auth';
      renderAuthScreen();
      MedoraComponents.showToast('Signed out of MEDORA AHP Portal.', 'info');
    };
    if (MedoraStore.isDirty()) {
      MedoraComponents.showConfirm('Unsaved Changes', 'You have unsaved documentation. Logout anyway?', doOut, 'Logout');
    } else {
      doOut();
    }
  }

  function init() {
    registerRoutes();
    MedoraRouter.init();

    MedoraStore.subscribe((event) => {
      if (!MedoraStore.isAuthenticated()) return;
      if (event === 'data-updated' || event === 'profile-updated') {
        const sb = document.getElementById('app-sidebar');
        const tb = document.getElementById('topbar-container');
        if (sb) MedoraComponents.renderSidebar(sb);
        if (tb) MedoraComponents.renderTopBar(tb);
        MedoraRouter.updateActiveSidebar(MedoraRouter.getCurrentRoute() || 'dashboard');
      }
    });

    if (MedoraStore.isAuthenticated()) {
      if (!window.location.hash || window.location.hash === '#auth') {
        window.location.hash = '#dashboard';
      }
      renderShell();
    } else {
      window.location.hash = '#auth';
      renderAuthScreen();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { renderAuthScreen, renderShell, requestContextSwitch, handleLogout };
})();
