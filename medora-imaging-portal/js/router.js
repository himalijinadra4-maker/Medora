/**
 * MEDORA IMAGING PORTAL — HASH ROUTER
 * Manages navigation, query parameters, back-button history, and sidebar active state.
 */

window.MedoraRouter = (function() {
  'use strict';

  const routes = {};
  let currentRoute = 'dashboard';
  let previousHash = '#dashboard';

  function register(routeName, handler) {
    routes[routeName] = handler;
  }

  function parseHash() {
    const raw = window.location.hash.replace(/^#\/?/, '');
    if (!raw) return { path: 'dashboard', params: {} };

    const [pathPart, queryPart] = raw.split('?');
    const params = {};
    if (queryPart) {
      queryPart.split('&').forEach(pair => {
        const [k, v] = pair.split('=');
        if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    return { path: pathPart || 'dashboard', params };
  }

  function navigate(routeStr) {
    const targetHash = routeStr.startsWith('#') ? routeStr : '#' + routeStr;
    if (window.location.hash && window.location.hash !== targetHash && window.location.hash !== '#auth') {
      previousHash = window.location.hash;
    }
    if (window.location.hash === targetHash) {
      handleRouteChange();
    } else {
      window.location.hash = targetHash;
    }
  }

  function goBack(fallbackRoute = 'dashboard') {
    if (previousHash && previousHash !== window.location.hash && previousHash !== '#auth') {
      window.location.hash = previousHash;
    } else {
      navigate(fallbackRoute);
    }
  }

  function getPreviousRouteLabel(fallbackLabel = 'Back') {
    const clean = (previousHash || '#dashboard').replace(/^#/, '').split('?')[0];
    const labels = {
      'dashboard': 'Back to Dashboard',
      'imaging-orders': 'Back to Imaging Orders',
      'appointments': 'Back to Appointments',
      'patients': 'Back to Patients',
      'imaging-reports': 'Back to Imaging & Reports',
      'billing-status': 'Back to Billing Status',
      'reports': 'Back to Reports',
      'messages-alerts': 'Back to Messages & Alerts',
      'critical-findings': 'Back to Critical Findings',
      'consent-management': 'Back to Consent Management',
      'settings': 'Back to Settings',
      'help-support': 'Back to Help & Support',
      'profile': 'Back to My Profile'
    };
    return labels[clean] || fallbackLabel;
  }

  function handleRouteChange() {
    if (!MedoraStore.isAuthenticated()) {
      return;
    }

    const { path, params } = parseHash();
    const baseRoute = path.split('/')[0];
    currentRoute = baseRoute;

    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    const searchDropdown = document.getElementById('global-search-results');
    if (searchDropdown) searchDropdown.classList.remove('active');

    const restrictedTechRoutes = ['billing-coordination', 'billing-status', 'staff-management', 'consent-management'];
    const forbidden = MedoraStore.isTechnician() && restrictedTechRoutes.includes(baseRoute);
    const handler = forbidden
      ? c => { c.innerHTML = '<div class="card"><h1 class="page-title">Access Restricted</h1><p class="text-sub" style="margin-top:6px;">Your assigned imaging role does not have permission to access this module. Contact the Imaging Department Head.</p></div>'; }
      : routes[path] || routes[baseRoute] || routes['dashboard'];
    const contentContainer = document.getElementById('page-content');
    if (contentContainer && handler) {
      contentContainer.scrollTop = 0;
      handler(contentContainer, params);
    }

    const aliases = {
      'appointments': 'check-in-preparation',
      'patients': 'check-in-preparation',
      'imaging-reports': params.mode === 'report' || ['pending-reports', 'awaiting-verification', 'verified'].includes(params.tab)
        ? 'radiologist-coordination' : 'scan-management',
      'billing-status': 'billing-coordination',
      'critical-findings': 'messages-alerts'
    };
    updateSidebarHighlight(aliases[baseRoute] || baseRoute);
  }

  function updateSidebarHighlight(activeRoute) {
    const sidebar = document.getElementById('app-sidebar');
    if (!sidebar) return;

    sidebar.querySelectorAll('.nav-link').forEach(link => {
      const r = link.getAttribute('data-route');
      if (r === activeRoute) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  function init() {
    window.addEventListener('hashchange', (e) => {
      if (e && e.oldURL && e.oldURL.includes('#')) {
        const oldHash = '#' + e.oldURL.split('#')[1];
        if (oldHash && oldHash !== '#auth' && oldHash !== window.location.hash) {
          previousHash = oldHash;
        }
      }
      if (MedoraStore.isAuthenticated()) {
        handleRouteChange();
      }
    });
  }

  return {
    register,
    navigate,
    goBack,
    getPreviousRouteLabel,
    updateSidebarHighlight,
    handleRouteChange,
    init,
    getCurrentRoute: () => currentRoute
  };
})();
