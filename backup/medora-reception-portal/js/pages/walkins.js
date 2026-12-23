/**
 * MEDORA RECEPTION PORTAL — WALK-IN MANAGEMENT (WRAPPER)
 * Delegates rendering directly to the unified MedoraQueueHubPage under the 'walkins' tab.
 */

window.MedoraWalkinsPage = (function() {
  'use strict';

  return {
    render: function(container) {
      if (window.MedoraQueueHubPage && window.MedoraQueueHubPage.render) {
        window.MedoraQueueHubPage.render(container, 'walkins');
      }
    }
  };
})();
