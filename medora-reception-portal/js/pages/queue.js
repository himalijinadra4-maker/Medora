/**
 * MEDORA RECEPTION PORTAL — QUEUE DELEGATE
 * Seamlessly delegates to MedoraQueueHubPage to ensure a single, consistent primary navigation.
 */

window.MedoraQueuePage = (function() {
  'use strict';

  function render(container) {
    if (window.MedoraQueueHubPage && window.MedoraQueueHubPage.render) {
      window.MedoraQueueHubPage.render(container, 'queue');
    }
  }

  return { render };
})();
