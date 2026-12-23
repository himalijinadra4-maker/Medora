/**
 * MEDORA PLATFORM SUPPORT PANEL — APPLICATION ENTRY POINT
 */

window.MedoraApp = (function() {
  'use strict';

  function registerRoutes() {
    MedoraRouter.register('dashboard', (c, p) => DashboardPage.render(c, p));
    MedoraRouter.register('user-support', (c, p) => UserSupportPage.render(c, p));
    MedoraRouter.register('tickets', (c, p) => TicketsPage.render(c, p));
    MedoraRouter.register('system-monitoring', (c, p) => SystemMonitoringPage.render(c, p));
    MedoraRouter.register('device-management', (c, p) => DeviceManagementPage.render(c, p));
    MedoraRouter.register('integration-monitoring', (c, p) => IntegrationMonitoringPage.render(c, p));
    MedoraRouter.register('backup-recovery', (c, p) => BackupRecoveryPage.render(c, p));
    MedoraRouter.register('notifications', (c, p) => NotificationsPage.render(c, p));
    MedoraRouter.register('reports', (c, p) => ReportsPage.render(c, p));
    MedoraRouter.register('settings', (c, p) => SettingsPage.render(c, p));
    MedoraRouter.register('profile', (c, p) => SettingsPage.render(c, Object.assign({}, p, { section: 'profile' })));
    MedoraRouter.register('help-support', (c, p) => HelpSupportPage.render(c, p));
  }

  function renderAppShell() {
    const root = document.getElementById('main-root');
    if (!root) return;

    root.innerHTML = `
      <div id="app-root">
        <aside id="app-sidebar" class="app-sidebar"></aside>
        <div class="app-main">
          <div id="topbar-container"></div>
          <main id="page-content" class="page-content"></main>
        </div>
      </div>
    `;

    MedoraComponents.renderSidebar(document.getElementById('app-sidebar'));
    MedoraComponents.renderTopBar(document.getElementById('topbar-container'));
    MedoraRouter.handleRouteChange();
  }

  function init() {
    registerRoutes();
    MedoraRouter.init();

    // Global click-outside handler for dropdowns & search results + Ctrl+K shortcut
    document.addEventListener('click', (e) => {
      const menu = document.getElementById('profile-dropdown-menu');
      if (menu && !e.target.closest('.profile-dropdown-wrap')) {
        menu.classList.remove('open');
      }
      const statusPopover = document.getElementById('online-status-popover');
      if (statusPopover && !e.target.closest('#online-status-trigger') && !e.target.closest('#online-status-popover')) {
        statusPopover.classList.remove('active');
      }
      const searchRes = document.getElementById('global-search-results');
      if (searchRes && !e.target.closest('.topbar-search-wrap')) {
        searchRes.classList.remove('open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const searchInput = document.getElementById('global-search-input');
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
        }
      }
    });

    MedoraStore.subscribe((event) => {
      if (!MedoraStore.isAuthenticated()) return;
      const sb = document.getElementById('app-sidebar');
      const tb = document.getElementById('topbar-container');
      if (sb) {
        MedoraComponents.renderSidebar(sb);
        MedoraRouter.updateActiveSidebar(MedoraRouter.getCurrentRoute());
      }
      if (tb && event !== 'sidebar-toggled') {
        MedoraComponents.renderTopBar(tb);
      }
      if (event === 'facility-change' || (event === 'profile-updated' && MedoraRouter.getCurrentRoute() === 'settings')) {
        MedoraRouter.handleRouteChange();
      }
    });

    if (MedoraStore.isAuthenticated()) {
      if (!window.location.hash || window.location.hash === '#auth') {
        window.location.hash = '#dashboard';
      }
      renderAppShell();
    } else {
      window.location.hash = '#auth';
      AuthPage.render(document.getElementById('main-root'), 'login');
    }
  }

  function onAuthSuccess() {
    window.location.hash = '#dashboard';
    renderAppShell();
  }

  function logout() {
    MedoraStore.setAuthenticated(false);
    window.location.hash = '#auth';
    AuthPage.render(document.getElementById('main-root'), 'login');
    MedoraComponents.showToast('Signed out of Platform Support Panel.');
  }

  document.addEventListener('DOMContentLoaded', init);

  return { onAuthSuccess, logout };
})();
