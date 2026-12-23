/**
 * MEDORA AHP PORTAL — HASH ROUTER WITH AUTH GUARD
 */

window.MedoraRouter = (function() {
  'use strict';

  const routes = {};
  let currentRoute = '';
  let currentParams = {};

  function register(path, handler) {
    routes[path] = handler;
  }

  function parseHash() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const params = {};
    if (query) {
      new URLSearchParams(query).forEach((v, k) => { params[k] = v; });
    }
    return { path: path || 'dashboard', params };
  }

  function navigate(target) {
    const clean = target.replace(/^#\/?/, '');
    if (window.location.hash === '#' + clean) {
      resolve();
    } else {
      window.location.hash = '#' + clean;
    }
  }

  function resolve() {
    const { path, params } = parseHash();
    const isAuth = MedoraStore.isAuthenticated();

    if (!isAuth) {
      if (path !== 'auth') {
        window.location.hash = '#auth';
      }
      if (window.MedoraApp && MedoraApp.renderAuthScreen) {
        MedoraApp.renderAuthScreen();
      }
      return;
    }

    if (path === 'auth' || path === '') {
      window.location.hash = '#dashboard';
      return;
    }

    const container = document.getElementById('page-container');
    if (!container) return;

    currentRoute = path;
    currentParams = params;

    // Clear previous page scroll
    container.scrollTop = 0;

    // Update topbar title & active sidebar item
    updateActiveSidebar(path);
    if (window.MedoraComponents && MedoraComponents.updateTopbarTitle) {
      MedoraComponents.updateTopbarTitle(path);
    }

    const handler = routes[path] || routes['dashboard'];
    if (handler) {
      handler(container, params);
    }
  }

  function updateActiveSidebar(path) {
    const navKey = path.split('/')[0];
    document.querySelectorAll('.app-sidebar .nav-link').forEach(el => {
      const r = el.getAttribute('data-route');
      el.classList.toggle('active', r === navKey);
    });
  }

  function init() {
    window.addEventListener('hashchange', resolve);
  }

  function getCurrentRoute() {
    return currentRoute;
  }

  return { register, navigate, resolve, init, updateActiveSidebar, getCurrentRoute };
})();
