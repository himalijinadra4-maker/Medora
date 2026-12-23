/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — CLIENT ROUTER
 * Exactly 11 sidebar routes under COMPLIANCE WORKSPACE (9) and ACCOUNT & GOVERNANCE (2).
 */
window.MedoraRouter = (function() {
  'use strict';

  const ROUTES = {
    'dashboard': () => window.DashboardPage,
    'fraud': () => window.FraudPage,
    'incidents-capa': () => window.IncidentsCapaPage,
    'sops': () => window.SopsPage,
    'accreditation': () => window.AccreditationPage,
    'patient-access': () => window.PatientAccessPage,
    'regulatory': () => window.RegulatoryPage,
    'reports': () => window.ReportsPage,
    'messages': () => window.MessagesPage,
    'settings': () => window.SettingsPage,
    'support': () => window.SupportPage
  };

  let currentRoute = 'dashboard';
  let currentParams = {};

  function navigate(route, params = {}) {
    if (!ROUTES[route]) route = 'dashboard';
    currentRoute = route;
    currentParams = params || {};
    window.location.hash = `#${route}`;
    if (window.MedoraApp && window.MedoraApp.renderShell) {
      window.MedoraApp.renderShell();
    }
  }

  function getCurrentRoute() {
    return currentRoute;
  }

  function getCurrentParams() {
    return currentParams;
  }

  function renderCurrentPage(container) {
    const mod = ROUTES[currentRoute] ? ROUTES[currentRoute]() : null;
    if (mod && typeof mod.render === 'function') {
      mod.render(container, currentParams);
    } else {
      container.innerHTML = '<div class="card card-body">Module unavailable.</div>';
    }
  }

  function initFromHash() {
    const h = (window.location.hash || '').replace(/^#/, '');
    if (h && ROUTES[h]) currentRoute = h;
  }

  return {
    ROUTES,
    navigate,
    getCurrentRoute,
    getCurrentParams,
    renderCurrentPage,
    initFromHash
  };
})();
