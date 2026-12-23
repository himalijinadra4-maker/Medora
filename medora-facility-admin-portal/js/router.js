/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — HASH ROUTER & SHELL CONTROLLER
 * Ensures Login screen appears first before authentication, maps all 16 main
 * modules + sub-tabs/detail views, and preserves sidebar active highlighting.
 */

window.MedoraRouter = (function() {
  'use strict';

  const routes = {
    'dashboard': () => window.MedoraDashboardPage,
    'emergency': () => window.MedoraEmergencyPage,
    'hospital-management': () => window.MedoraHospitalManagementPage,
    'staff-management': () => window.MedoraStaffManagementPage,
    'roles-permissions': () => window.MedoraRolesPermissionsPage,
    'patient-management': () => window.MedoraPatientManagementPage,
    'appointments': () => window.MedoraAppointmentsPage,
    'opd-ipd-beds': () => window.MedoraOpdIpdBedsPage,
    'care-management': () => window.MedoraCareManagementPage,
    'task-management': () => window.MedoraTaskManagementPage,
    'department-ops': () => window.MedoraDepartmentOpsPage,
    'billing-payments': () => window.MedoraBillingPaymentsPage,
    'communication': () => window.MedoraCommunicationPage,
    'notifications': () => window.MedoraNotificationsPage,
    'reports': () => window.MedoraReportsPage,
    'privacy-compliance': () => window.MedoraPrivacyCompliancePage,
    'settings': () => window.MedoraSettingsPage,
    'help-support': () => window.MedoraHelpSupportPage || {
      render: (container) => {
        const icons = window.MedoraIcons;
        container.innerHTML = `
          <div class="page-header">
            <div class="page-title-group">
              <h1 class="page-title">Help & Support</h1>
              <p class="page-subtitle">MEDORA Facility Administrator documentation, governance guides, and technical support.</p>
            </div>
          </div>
          <div class="grid-2" style="gap:18px;">
            <div class="card" style="padding:18px;">
              <h3 style="font-size:15px; font-weight:600; margin-bottom:10px;">Administrator Quick Guides</h3>
              <ul style="font-size:13px; color:var(--text-secondary); padding-left:18px; line-height:1.8;">
                <li><strong>Staff & Leave Governance:</strong> Manage staff onboarding, role assignments, multi-day leave approvals, and shift schedules in Staff Management.</li>
                <li><strong>Patient & Identity Compliance:</strong> Register patients, resolve duplicate records, and track administrative document completeness without exposing clinical notes.</li>
                <li><strong>Privacy & Audit Trail:</strong> All administrative actions are logged immutably in Audit & Activity Trail.</li>
              </ul>
            </div>
            <div class="card" style="padding:18px;">
              <h3 style="font-size:15px; font-weight:600; margin-bottom:10px;">Support & Escalation Desk</h3>
              <p style="font-size:13px; color:var(--text-secondary); margin-bottom:12px;">For facility integration, role provisioning, or emergency workflow assistance, contact the MEDORA Operations Support Desk.</p>
              <div style="font-size:12.5px; color:var(--text-primary); line-height:1.7;">
                <div><strong>Email:</strong> support@medora-health.org</div>
                <div><strong>Operations Desk:</strong> +233 30 274 8800</div>
                <div><strong>Portal Version:</strong> MEDORA Facility Admin v1.0 (Local Demo)</div>
              </div>
            </div>
          </div>
        `;
      }
    }
  };

  let currentHash = '';

  function parseHash() {
    let raw = window.location.hash.replace(/^#\/?/, '').trim();
    if (!raw || raw === 'login') return { route: 'login', subTab: '', param: '' };
    const parts = raw.split('/');
    return {
      route: parts[0] || 'dashboard',
      subTab: parts[1] || '',
      param: parts[2] || ''
    };
  }

  function renderCurrentRoute() {
    const mainRoot = document.getElementById('main-root');
    if (!mainRoot) return;

    const store = window.MedoraStore;
    const state = store.getState();
    const { route, subTab, param } = parseHash();

    // Gate: Login screen MUST appear before Dashboard
    if (!state.auth.isAuthenticated) {
      if (window.location.hash !== '#/login' && window.location.hash !== '') {
        window.history.replaceState(null, '', '#/login');
      }
      window.MedoraAuthPage.render(mainRoot);
      return;
    }

    const activeRoute = routes[route] ? route : 'dashboard';
    const controller = routes[activeRoute]();
    const comp = window.MedoraComponents;

    mainRoot.innerHTML = `
      <div id="app-root">
        ${comp.renderSidebar(activeRoute)}
        <div class="app-main" style="flex:1; display:flex; flex-direction:column; min-width:0; height:100vh; overflow:hidden;">
          ${comp.renderTopbar(activeRoute)}
          ${comp.renderCriticalEmergencyBanner(activeRoute)}
          <main class="app-content" id="page-container" style="flex:1; overflow-y:auto; padding:22px 26px;">
            <div id="module-view"></div>
          </main>
        </div>
      </div>
    `;

    comp.bindShellEvents();

    const moduleView = document.getElementById('module-view');
    if (controller && typeof controller.render === 'function') {
      controller.render(moduleView, subTab, param);
    }
  }

  function navigate(path) {
    window.location.hash = `#/${path.replace(/^\/+/, '')}`;
  }

  function init() {
    window.addEventListener('hashchange', () => {
      currentHash = window.location.hash;
      renderCurrentRoute();
    });

    window.MedoraStore.subscribe(() => {
      // Avoid wiping open modals or active input focus if only background timer ticked without status change
      const modalOverlay = document.getElementById('app-modal-overlay');
      const isModalOpen = modalOverlay && modalOverlay.classList.contains('open');
      if (!isModalOpen) {
        renderCurrentRoute();
      }
    });

    renderCurrentRoute();
  }

  return {
    init,
    navigate,
    renderCurrentRoute,
    parseHash
  };
})();
