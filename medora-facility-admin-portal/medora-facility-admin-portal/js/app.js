/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — APPLICATION ENTRY POINT
 */

(function() {
  'use strict';

  document.addEventListener('DOMContentLoaded', function() {
    try {
      window.MedoraRouter.init();
      console.log('[MEDORA] Facility Administrator Portal initialized.');
    } catch (err) {
      console.error('[MEDORA Boot Error]', err);
    }
  });
})();
