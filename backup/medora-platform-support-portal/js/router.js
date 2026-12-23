/**
 * MEDORA PLATFORM SUPPORT PANEL — HASH SPA ROUTER
 */

window.MedoraRouter = (function() {
  'use strict';

  const routes = {};
  let currentRoute = 'dashboard';
  let currentParams = {};

  function register(path, handler) {
    routes[path] = handler;
  }

  function parseHash() {
    const raw = (window.location.hash || '#dashboard').replace(/^#\/?/, '');
    const [pathPart, queryPart] = raw.split('?');
    const path = pathPart || 'dashboard';
    const params = {};
    if (queryPart) {
      const sp = new URLSearchParams(queryPart);
      for (const [k, v] of sp.entries()) {
        params[k] = v;
      }
    }
    return { path, params };
  }

  function navigate(target) {
    const clean = target.startsWith('#') ? target : '#' + target;
    if (window.location.hash === clean) {
      handleRouteChange();
    } else {
      window.location.hash = clean;
    }
  }

  function updateActiveSidebar(route) {
    const base = route.split('/')[0];
    document.querySelectorAll('.nav-link[data-route]').forEach(el => {
      const r = el.getAttribute('data-route');
      el.classList.toggle('active', r === base);
    });
  }

  function handleRouteChange() {
    if (!MedoraStore.isAuthenticated()) {
      return;
    }
    const { path, params } = parseHash();
    if (path === 'auth') return;

    currentRoute = path;
    currentParams = params;

    const container = document.getElementById('page-content');
    if (!container) return;

    const handler = routes[path] || routes[path.split('/')[0]] || routes['dashboard'];
    if (handler) {
      handler(container, params);
      updateActiveSidebar(path);
      container.scrollTop = 0;
    }
  }

  function init() {
    window.addEventListener('hashchange', handleRouteChange);
  }

  return {
    register,
    navigate,
    handleRouteChange,
    updateActiveSidebar,
    init,
    getCurrentRoute: () => currentRoute,
    getCurrentParams: () => currentParams
  };
})();
