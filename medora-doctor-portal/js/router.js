/**
 * MEDORA DOCTOR PORTAL — CENTRALIZED CLIENT-SIDE ROUTER
 * Handles hash-based routing, route parameters, sidebar highlights, and scroll reset.
 */

window.MedoraRouter = (function() {
  'use strict';

  // Registry of route handlers
  const routeRegistry = {};
  let currentRoute = null;
  let currentParams = {};

  // Register a route
  function register(routeName, renderFn) {
    routeRegistry[routeName] = renderFn;
  }

  // Parse hash URL into route name and query parameters
  function parseHash() {
    let hash = window.location.hash.slice(1);
    while (hash.startsWith('/')) {
      hash = hash.slice(1);
    }
    if (!hash) {
      hash = 'dashboard';
    }

    // Split route path and query string
    const [pathPart, queryPart] = hash.split('?');
    const params = {};

    if (queryPart) {
      if (typeof URLSearchParams !== 'undefined') {
        const searchParams = new URLSearchParams(queryPart);
        for (const [key, val] of searchParams.entries()) {
          params[key] = val;
        }
      } else {
        queryPart.split('&').forEach(part => {
          const [k, v] = part.split('=');
          if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
        });
      }
    }

    return {
      path: pathPart,
      params: params
    };
  }

  // Navigate to route
  function navigate(routeWithParams) {
    if (routeWithParams === 'auth') {
      window.location.hash = '#auth';
      MedoraApp.renderAuth();
      return;
    }
    if (!MedoraStore.isAuthenticated()) {
      MedoraApp.renderAuth();
      return;
    }

    window.location.hash = routeWithParams.startsWith('#') ? routeWithParams : `#${routeWithParams}`;
  }

  // Execute routing based on current hash
  function handleRouteChange() {
    const { path, params } = parseHash();
    if (path === 'auth') {
      MedoraApp.renderAuth();
      return;
    }
    if (!MedoraStore.isAuthenticated()) {
      MedoraApp.renderAuth();
      return;
    }

    currentRoute = path;
    currentParams = params;

    const mainContainer = document.getElementById('page-content');
    if (!mainContainer) return;

    // Check if route exists in registry
    let renderFn = routeRegistry[path];

    // If exact subroute not found, try base route
    if (!renderFn && path.includes('/')) {
      const basePath = path.split('/')[0];
      renderFn = routeRegistry[basePath];
    }

    if (typeof renderFn === 'function') {
      // Update active sidebar item immediately
      updateActiveSidebar(path);

      try {
        // Render page
        renderFn(mainContainer, params);

        // Reset scroll position
        mainContainer.scrollTop = 0;

        // Dispatch page changed event
        if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent('medora:route-changed', {
            detail: { route: path, params: params }
          }));
        }
      } catch (err) {
        console.error('Error rendering route:', path, err);
        renderErrorPage(mainContainer, path, err);
      }
    } else {
      console.warn(`Route not found in registry: "${path}", redirecting to dashboard.`);
      navigate('dashboard');
    }
  }

  function updateActiveSidebar(path) {
    let cleanPath = path || '';
    while (cleanPath.startsWith('/')) {
      cleanPath = cleanPath.slice(1);
    }
    let rootModule = cleanPath.split('/')[0];
    if (rootModule === 'consultations' || rootModule === 'telemedicine' || rootModule.startsWith('patient')) {
      rootModule = 'patients';
    }
    if (rootModule === 'audit-activity' || rootModule.startsWith('setting')) {
      rootModule = 'settings';
    }
    if (rootModule === 'messages-alerts') {
      rootModule = 'messages';
    }
    const navItems = document.querySelectorAll('.app-sidebar .nav-link');
    navItems.forEach(el => {
      const targetRoute = el.getAttribute('data-route');
      if (targetRoute === rootModule || (targetRoute === 'messages' && (rootModule === 'messages' || rootModule === 'messages-alerts'))) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });
  }

  function renderErrorPage(container, route, err) {
    container.innerHTML = `
      <div class="card" style="margin: 40px auto; max-width: 600px; text-align: center; padding: 32px;">
        <div style="font-size: 32px; color: var(--critical); margin-bottom: 12px;">⚠️</div>
        <h2 style="font-size: 18px; margin-bottom: 8px;">Failed to Load Module</h2>
        <p style="color: var(--text-secondary); margin-bottom: 20px;">An error occurred while loading the route <strong>"${route}"</strong>.</p>
        <p style="font-family: monospace; font-size: 11px; background: #FEF2F2; color: #991B1B; padding: 10px; border-radius: 6px; margin-bottom: 20px; text-align: left;">${err.message}</p>
        <button class="btn btn-primary" onclick="MedoraRouter.navigate('dashboard')">Return to Dashboard</button>
      </div>
    `;
  }

  function getCurrentRoute() {
    return currentRoute;
  }

  function getCurrentParams() {
    return currentParams;
  }

  // Initialize event listeners
  function init() {
    window.addEventListener('hashchange', handleRouteChange);
  }

  return {
    register,
    navigate,
    init,
    handleRouteChange,
    updateActiveSidebar,
    getCurrentRoute,
    getCurrentParams
  };
})();
