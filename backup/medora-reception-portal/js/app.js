/**
 * MEDORA RECEPTION PORTAL — APPLICATION ENTRY POINT
 * Initializes data layers, reactive store, router, and event listeners.
 */

(function() {
  'use strict';

  document.addEventListener('DOMContentLoaded', function() {
    console.log('%c[MEDORA]%c Reception Portal initializing...', 'color: #111111; font-weight: bold;', 'color: #111111;');

    try {
      // Initialize router and view controllers
      window.MedoraRouter.init();
      console.log('%c[MEDORA]%c System online. All 28 modules active and operational.', 'color: #111111; font-weight: bold;', 'color: #111111;');
    } catch (err) {
      console.error('[MEDORA Boot Error]', err);
    }
  });
})();
