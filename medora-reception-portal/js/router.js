/**
 * MEDORA RECEPTION PORTAL — CENTRAL ROUTE REGISTRY & CLIENT ROUTER
 * Maps explicit hash route identifiers to dedicated page rendering controllers.
 * Preserves sidebar state, facility context, and browser back/forward history.
 */

window.MedoraRouter = (function() {
  'use strict';

  const routes = {
    // 11 PRIMARY SIDEBAR ROUTES
    dashboard: window.MedoraDashboardPage,
    patients: window.MedoraPatientsHubPage,
    appointments: window.MedoraAppointmentsHubPage,
    queue: window.MedoraQueueHubPage,
    admissions: window.MedoraAdmissionsPage,
    coordination: window.MedoraCoordinationHubPage,
    billing: { render: (c, t, p) => (window.MedoraBillingReportsHubPage || window.MedoraBillingHubPage).render(c, t || 'outpatient', p) },
    reports: window.MedoraReportsPage,
    'messages-alerts': window.MedoraMessagesAlertsHubPage,
    'clinical-alerts': { render: (c, t, p) => (window.MedoraClinicalAlertsPage ? window.MedoraClinicalAlertsPage.render(c, t, p) : null) },
    'consent-management': { render: (c, t, p) => (window.MedoraConsentManagementPage ? window.MedoraConsentManagementPage.render(c, t, p) : null) },
    'consent-coordination': { render: (c, t, p) => (window.MedoraConsentManagementPage ? window.MedoraConsentManagementPage.render(c, t, p) : null) },
    support: window.MedoraSupportPage,
    help: window.MedoraSupportPage,
    'help-support': window.MedoraSupportPage,
    settings: window.MedoraSettingsHubPage,

    // SUBMODULE & LEGACY ROUTE REDIRECTS (Preserves existing deep links and direct button navigations)
    'billing-reports': { render: (c, t, p) => (window.MedoraBillingReportsHubPage || window.MedoraBillingHubPage).render(c, t || 'outpatient', p) },
    registration: { render: (c) => window.MedoraPatientsHubPage.render(c, 'registration') },
    search: { render: (c) => window.MedoraPatientsHubPage.render(c, 'directory') },
    identity: window.MedoraIdentityPage,
    'patient-identity': window.MedoraIdentityPage,
    duplicates: { render: (c) => window.MedoraIdentityPage.render(c, 'duplicates') },
    consent: { render: (c) => window.MedoraPatientsHubPage.render(c, 'consent') },
    guardians: window.MedoraGuardiansPage,
    documents: { render: (c) => window.MedoraPatientsHubPage.render(c, 'documents') },
    scanning: { render: (c) => window.MedoraPatientsHubPage.render(c, 'scanning') },
    'patient-profile': { render: (c, params) => window.MedoraPatientsHubPage.render(c, 'patient-profile', params) },

    schedules: { render: (c) => window.MedoraAppointmentsHubPage.render(c, 'schedules') },
    'care-programs': { render: (c) => window.MedoraAppointmentsHubPage.render(c, 'care-programs') },

    walkins: { render: (c) => window.MedoraQueueHubPage.render(c, 'walkins') },
    checkin: { render: (c) => window.MedoraQueueHubPage.render(c, 'checkin') },

    departments: { render: (c) => window.MedoraCoordinationHubPage.render(c, 'departments') },
    referrals: { render: (c) => window.MedoraCoordinationHubPage.render(c, 'referrals') },
    laboratory: { render: (c) => window.MedoraCoordinationHubPage.render(c, 'laboratory') },
    pharmacy: { render: (c) => window.MedoraCoordinationHubPage.render(c, 'pharmacy') },

    messages: { render: (c) => window.MedoraMessagesAlertsHubPage.render(c, 'messages') },
    notifications: { render: (c) => window.MedoraMessagesAlertsHubPage.render(c, 'notifications') },

    profile: { render: (c) => window.MedoraSettingsHubPage.render(c, 'profile') },
    audit: { render: (c) => window.MedoraAuditPage.render(c) },
    login: window.MedoraAuthPage
  };

  let currentRoute = 'dashboard';
  let lastNonProfileHash = '#dashboard';

  function parseHash() {
    const raw = (window.location.hash || '#dashboard').replace(/^#/, '');
    const [path, queryString] = raw.split('?');
    const params = new URLSearchParams(queryString || '');
    return {
      route: path || 'dashboard',
      params
    };
  }

  function navigate() {
    const store = window.MedoraStore;
    const { route, params } = parseHash();

    // Check authentication
    if (!store.getState().authenticated && route !== 'login') {
      window.location.hash = '#login';
      return;
    }

    if (route === 'login') {
      renderAuthScreen();
      return;
    }

    if (route !== 'patient-profile') {
      lastNonProfileHash = window.location.hash || `#${route}`;
      window._medoraPatientReturnHash = lastNonProfileHash;
    } else if (!window._medoraPatientReturnHash || window._medoraPatientReturnHash.startsWith('#patient-profile')) {
      window._medoraPatientReturnHash = lastNonProfileHash;
    }

    currentRoute = route;
    renderAppShell(route, params);
  }

  function renderAuthScreen() {
    const root = document.getElementById('main-root');
    root.innerHTML = '';
    window.MedoraAuthPage.render(root);
  }

  function renderAppShell(route, params) {
    const components = window.MedoraComponents;
    const root = document.getElementById('main-root');

    // Build the shell if not already present
    let appRoot = document.getElementById('app-root');
    if (!appRoot) {
      root.innerHTML = `
        <div id="app-root">
          <div id="sidebar-container"></div>
          <main class="app-main">
            <div id="topbar-container"></div>
            <div id="alert-banner-container"></div>
            <div class="main-content-scroll" id="page-content-scroll"></div>
          </main>
        </div>
      `;
      appRoot = document.getElementById('app-root');
    }

    // Render Sidebar & Topbar & Banner
    document.getElementById('sidebar-container').innerHTML = components.renderSidebar(route);
    document.getElementById('topbar-container').innerHTML = components.renderTopbar();
    document.getElementById('alert-banner-container').innerHTML = components.renderAlertBanner();

    // Render the specific page into main content
    const contentContainer = document.getElementById('page-content-scroll');
    const pageHandler = routes[route] || routes['dashboard'];
    const tabParam = params ? params.get('tab') : null;

    if (route === 'patient-profile') {
      pageHandler.render(contentContainer, params);
    } else if (tabParam && pageHandler.render) {
      pageHandler.render(contentContainer, tabParam, params);
    } else {
      pageHandler.render(contentContainer);
    }

    // Attach Topbar & Global Events
    attachGlobalShellEvents();
  }

  function attachGlobalShellEvents() {
    const store = window.MedoraStore;

    // Sidebar collapse button
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        store.toggleSidebar();
      };
    }

    const topbarToggle = document.getElementById('topbar-sidebar-toggle');
    if (topbarToggle) {
      topbarToggle.onclick = () => {
        store.toggleSidebar();
      };
    }

    // Receptionist Online / Offline Dropdown matching Doctor Portal
    const statusTrigger = document.getElementById('receptionist-online-status-trigger');
    const statusPopover = document.getElementById('online-status-popover');
    if (statusTrigger && statusPopover) {
      statusTrigger.onclick = (e) => {
        e.stopPropagation();
        statusPopover.classList.toggle('active');
      };
    }

    // Profile dropdown trigger
    const profTrigger = document.getElementById('receptionist-profile-trigger');
    const profMenu = document.getElementById('profile-dropdown-menu');
    if (profTrigger && profMenu) {
      profTrigger.onclick = (e) => {
        e.stopPropagation();
        profMenu.classList.toggle('active');
      };
    }

    const logoutBtn = document.getElementById('menu-logout-btn');
    if (logoutBtn) {
      logoutBtn.onclick = () => {
        window.MedoraActions.logoutAction();
      };
    }

    // Close dropdowns on document click
    document.addEventListener('click', () => {
      const facMenu = document.getElementById('facility-dropdown-menu');
      if (facMenu) facMenu.classList.remove('active');
      if (profMenu) profMenu.classList.remove('active');
      if (statusPopover) statusPopover.classList.remove('active');
      const searchDrop = document.getElementById('search-results-dropdown');
      if (searchDrop) searchDrop.classList.remove('active');
    });

    // Banner buttons
    const ackBtn = document.getElementById('btn-banner-ack');
    if (ackBtn) {
      ackBtn.onclick = () => {
        const bannerElem = document.getElementById('reception-alert-banner');
        const alertId = bannerElem ? bannerElem.getAttribute('data-alert-id') : '';
        if (alertId && window.MedoraClinicalAlertsPage && window.MedoraClinicalAlertsPage.openAcknowledgeModal) {
          window.MedoraClinicalAlertsPage.openAcknowledgeModal(alertId);
        } else {
          store.acknowledgeAlertBanner();
          window.MedoraComponents.showToast('Priority alert acknowledged.', 'success');
        }
      };
    }

    const deskBtn = document.getElementById('btn-banner-desk');
    if (deskBtn) {
      deskBtn.onclick = () => {
        window.location.hash = '#clinical-alerts';
      };
    }

    // Global Search (Ctrl + K) & Typeahead
    setupGlobalSearch();
  }

  function setupGlobalSearch() {
    const searchInput = document.getElementById('global-search-input');
    const searchDrop = document.getElementById('search-results-dropdown');
    if (!searchInput || !searchDrop) return;

    searchInput.onclick = (e) => e.stopPropagation();

    searchInput.oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        searchDrop.classList.remove('active');
        return;
      }

      const store = window.MedoraStore;
      const patients = store.getFacilityPatients();
      const appts = store.getFacilityAppointments();
      const invs = store.getFacilityInvoices();

      const matchedPatients = patients.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.mrn.toLowerCase().includes(q) || 
        p.healthId.toLowerCase().includes(q)
      ).slice(0, 4);

      const matchedAppts = appts.filter(a => 
        a.id.toLowerCase().includes(q) || 
        a.patientName.toLowerCase().includes(q)
      ).slice(0, 3);

      const matchedInvs = invs.filter(i => 
        i.id.toLowerCase().includes(q) || 
        i.patientName.toLowerCase().includes(q)
      ).slice(0, 3);

      if (!matchedPatients.length && !matchedAppts.length && !matchedInvs.length) {
        searchDrop.innerHTML = `
          <div style="padding:14px; text-align:center; font-size:12px; color:var(--text-secondary);">
            No records found for "<strong>${q}</strong>".
          </div>
        `;
        searchDrop.classList.add('active');
        return;
      }

      let resHtml = '';
      if (matchedPatients.length) {
        resHtml += `<div class="search-result-group-title">Patients</div>`;
        matchedPatients.forEach(p => {
          resHtml += `
            <div class="search-result-item" onclick="location.hash='#patient-profile?id=${p.id}'">
              <div>
                <div class="search-result-title">${p.name}</div>
                <div class="search-result-sub">${p.mrn} • ${p.healthId} • ${p.phone}</div>
              </div>
              <span class="badge ${p.identityStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">${p.identityStatus}</span>
            </div>
          `;
        });
      }

      if (matchedAppts.length) {
        resHtml += `<div class="search-result-group-title">Appointments</div>`;
        matchedAppts.forEach(a => {
          resHtml += `
            <div class="search-result-item" onclick="location.hash='#appointments'">
              <div>
                <div class="search-result-title">${a.id} — ${a.patientName}</div>
                <div class="search-result-sub">${a.date} at ${a.time} • ${a.doctorName}</div>
              </div>
              <span class="badge badge-neutral">${a.status}</span>
            </div>
          `;
        });
      }

      if (matchedInvs.length) {
        resHtml += `<div class="search-result-group-title">Invoices</div>`;
        matchedInvs.forEach(i => {
          resHtml += `
            <div class="search-result-item" onclick="location.hash='#billing'">
              <div>
                <div class="search-result-title">${i.id} — ${i.patientName}</div>
                <div class="search-result-sub">${i.billingType} • GHS ${i.totalAmount.toFixed(2)}</div>
              </div>
              <span class="badge ${i.status === 'Paid' ? 'badge-success' : 'badge-warning'}">${i.status}</span>
            </div>
          `;
        });
      }

      searchDrop.innerHTML = resHtml;
      searchDrop.classList.add('active');
    };
  }

  function init() {
    window.addEventListener('hashchange', navigate);
    // Listen for store changes to re-render current route
    window.MedoraStore.subscribe(() => {
      navigate();
    });

    // Global Ctrl+K keyboard shortcut
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search-input');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    });

    // Initial navigation
    navigate();
  }

  return {
    init,
    navigate,
    refresh: navigate,
    getCurrentRoute: () => currentRoute
  };
})();
