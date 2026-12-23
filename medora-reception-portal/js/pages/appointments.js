/**
 * MEDORA RECEPTION PORTAL — APPOINTMENTS DELEGATE
 * Seamlessly delegates to MedoraAppointmentsHubPage to ensure a single, consistent primary navigation.
 */

window.MedoraAppointmentsPage = (function() {
  'use strict';

  function render(container, tab = 'today') {
    if (window.MedoraAppointmentsHubPage && window.MedoraAppointmentsHubPage.render) {
      window.MedoraAppointmentsHubPage.render(container, tab);
    }
  }

  return { render };
})();
