/**
 * MEDORA BILLING PORTAL — MAIN APPLICATION CONTROLLER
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
      const topbarContainer = document.getElementById('topbar-container');
      const sidebarContainer = document.getElementById('app-sidebar');
      if (topbarContainer) MedoraComponents.renderTopBar(topbarContainer);
      if (sidebarContainer) MedoraComponents.renderSidebar(sidebarContainer);
      MedoraComponents.renderFinancialAlertBanner();
    });
  }

  function registerAllRoutes() {
    MedoraRouter.register('dashboard', (c, p) => DashboardPage.render(c, p));
    MedoraRouter.register('patient-billing', (c, p) => PatientBillingPage.render(c, p));
    MedoraRouter.register('patient-detail', (c, p) => PatientDetailPage.render(c, p));
    MedoraRouter.register('patient-ledger-detail', (c, p) => PatientDetailPage.render(c, p, true));
    MedoraRouter.register('patient-ledger', (c, p) => BillingWorkspace.renderLedger(c, p));
    MedoraRouter.register('ipd-discharge', (c, p) => BillingWorkspace.renderIpd(c, p));
    MedoraRouter.register('invoices', (c, p) => InvoicesPage.render(c, p));
    MedoraRouter.register('payments-receipts', (c, p) => PaymentsReceiptsPage.render(c, p));
    MedoraRouter.register('refunds-discounts', (c, p) => RefundsDiscountsPage.render(c, p));
    MedoraRouter.register('insurance-claims', (c, p) => InsuranceClaimsPage.render(c, p));
    MedoraRouter.register('accounts', (c, p) => AccountsPage.render(c, p));
    MedoraRouter.register('cash-management', (c, p) => CashManagementPage.render(c, p));
    MedoraRouter.register('revenue-management', (c, p) => RevenueManagementPage.render(c, p));
    MedoraRouter.register('financial-approvals', (c, p) => FinancialApprovalsPage.render(c, p));
    MedoraRouter.register('reports', (c, p) => ReportsPage.render(c, p));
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
    MedoraComponents.renderFinancialAlertBanner();
    MedoraRouter.handleRouteChange();
  }

  function logout() {
    MedoraComponents.confirmDialog(
      'Sign Out of MEDORA Billing Portal',
      'Are you sure you wish to end your billing workstation session?',
      'Logout',
      () => {
        const staff = MedoraStore.getStaffProfile();
        MedoraStore.addAuditLog({
          category: 'User Login',
          action: 'Billing Staff Logout',
          relatedRecord: staff.staffId,
          description: `${staff.name} signed out of MEDORA Billing Portal.`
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
