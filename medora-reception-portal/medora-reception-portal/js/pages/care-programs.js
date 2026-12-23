/**
 * MEDORA RECEPTION PORTAL — CARE PROGRAMS DELEGATE
 * Seamlessly delegates to MedoraAppointmentsHubPage to ensure a single, consistent primary navigation.
 */

window.MedoraCareProgramsPage = (function() {
  'use strict';

  function render(container) {
    if (window.MedoraAppointmentsHubPage && window.MedoraAppointmentsHubPage.render) {
      window.MedoraAppointmentsHubPage.render(container, 'care-programs');
    }
  }

  return { render };
})();
