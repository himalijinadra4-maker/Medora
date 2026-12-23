/**
 * MEDORA RECEPTION PORTAL — CHECK-IN / CHECK-OUT WORKSPACE (WRAPPER)
 * Delegates rendering directly to the unified MedoraQueueHubPage under the appropriate tab.
 */

window.MedoraCheckinPage = (function() {
  'use strict';

  return {
    render: function(container, tab = 'checkin') {
      if (window.MedoraQueueHubPage && window.MedoraQueueHubPage.render) {
        window.MedoraQueueHubPage.render(container, tab);
      }
    }
  };
})();
