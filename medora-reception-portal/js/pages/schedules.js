/**
 * MEDORA RECEPTION PORTAL — DOCTOR SCHEDULES DELEGATE
 * Seamlessly delegates to MedoraAppointmentsHubPage to ensure a single, consistent primary navigation.
 */

window.MedoraSchedulesPage = (function() {
  'use strict';

  function render(container) {
    if (window.MedoraAppointmentsHubPage && window.MedoraAppointmentsHubPage.render) {
      window.MedoraAppointmentsHubPage.render(container, 'schedules');
    }
  }

  return { render };
})();
