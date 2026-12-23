/**
 * MEDORA IMAGING PORTAL — MAIN APPLICATION CONTROLLER
 * Initializes authentication gating, routing registry, global shell, and reactive store subscriptions.
 */

window.MedoraApp = (function() {
  'use strict';

  function init() {
    registerAllRoutes();
    MedoraRouter.init();

    if (MedoraStore.isAuthenticated() && window.location.hash !== '#auth') {
      if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#/') {
        window.location.hash = '#dashboard';
      }
      renderAuthenticatedApp();
    } else {
      window.location.hash = '#auth';
      renderAuth();
    }

    MedoraStore.subscribe((event) => {
      if (!MedoraStore.isAuthenticated()) return;
      if (['profile-updated', 'status-updated', 'alerts-updated', 'orders-updated', 'appointments-updated', 'messages-updated', 'notifications-updated', 'studies-updated', 'consent-updated'].includes(event)) {
        const topbarContainer = document.getElementById('topbar-container');
        const sidebarContainer = document.getElementById('app-sidebar');
        if (topbarContainer) MedoraComponents.renderTopBar(topbarContainer);
        if (sidebarContainer) {
          const active = sidebarContainer.querySelector('.nav-link.active')?.dataset.route;
          MedoraComponents.renderSidebar(sidebarContainer);
          if (active) MedoraRouter.updateSidebarHighlight(active);
        }
        MedoraComponents.renderCriticalAlertBanner();
      }
    });
  }

  function registerAllRoutes() {
    MedoraRouter.register('dashboard', (c, p) => DashboardPage.render(c, p));
    MedoraRouter.register('imaging-orders', (c, p) => ImagingOrdersPage.render(c, p));
    MedoraRouter.register('appointments', (c, p) => AppointmentsPage.render(c, { tab: 'today', ...p }));
    MedoraRouter.register('check-in-preparation', (c, p) => AppointmentsPage.render(c, { tab: 'today', ...p }));
    MedoraRouter.register('scan-management', (c, p) => ImagingReportsPage.render(c, { tab: 'awaiting', ...p }));
    MedoraRouter.register('technician-worklist', ImagingWorkflow.renderWorklist);
    MedoraRouter.register('equipment-management', ImagingWorkflow.renderEquipment);
    MedoraRouter.register('staff-management', ImagingWorkflow.renderStaff);
    MedoraRouter.register('radiologist-coordination', ImagingWorkflow.renderCoordination);
    MedoraRouter.register('billing-coordination', BillingStatusPage.render);
    MedoraRouter.register('patients', (c, p) => PatientsPage.render(c, p));
    MedoraRouter.register('imaging-reports', (c, p) => ImagingReportsPage.render(c, { ...p, coordination: p.mode === 'report' || ['pending-reports', 'awaiting-verification', 'verified'].includes(p.tab) }));
    MedoraRouter.register('billing-status', (c, p) => BillingStatusPage.render(c, p));
    MedoraRouter.register('reports', (c, p) => ReportsPage.render(c, p));
    MedoraRouter.register('messages-alerts', (c, p) => MessagesAlertsPage.render(c, p));
    MedoraRouter.register('critical-findings', (c, p) => CriticalFindingsPage.render(c, p));
    MedoraRouter.register('consent-management', (c, p) => ConsentManagementPage.render(c, p));
    MedoraRouter.register('profile', (c, p) => MedoraProfilePage.render(c, p));
    MedoraRouter.register('settings', (c, p) => SettingsPage.render(c, p));
    MedoraRouter.register('help-support', (c, p) => SupportPage.render(c, p));
  }

  function renderAuth() {
    const root = document.getElementById('main-root');
    if (!root) return;
    MedoraAuthPage.render(root);
  }

  function renderAuthenticatedApp() {
    const root = document.getElementById('main-root');
    if (!root) return;

    root.innerHTML = `
      <div id="app-root">
        <aside class="app-sidebar" id="app-sidebar"></aside>
        <div class="app-main">
          <div id="topbar-container"></div>
          <div id="critical-alert-banner-container"></div>
          <main class="page-container" id="page-content"></main>
        </div>
      </div>
    `;

    MedoraComponents.renderSidebar(document.getElementById('app-sidebar'));
    MedoraComponents.renderTopBar(document.getElementById('topbar-container'));
    MedoraComponents.renderCriticalAlertBanner();
    MedoraRouter.handleRouteChange();
  }

  function logout() {
    MedoraComponents.confirmDialog(
      'Sign Out of MEDORA Imaging Portal',
      'Are you sure you wish to end your imaging workstation session?',
      'Logout',
      () => {
        const staff = MedoraStore.getStaffProfile();
        MedoraStore.addAuditLog({
          category: 'Login History',
          activity: 'Imaging Staff Logout',
          recordId: staff.staffId,
          module: 'Authentication',
          details: `${staff.name} signed out of MEDORA Imaging Portal.`
        });
        MedoraStore.setAuthenticated(false);
        window.location.hash = '#auth';
        renderAuth();
        MedoraComponents.showToast('Signed out safely.', 'info');
      }
    );
  }

  return {
    init,
    renderAuth,
    renderAuthenticatedApp,
    logout
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  MedoraApp.init();
});
