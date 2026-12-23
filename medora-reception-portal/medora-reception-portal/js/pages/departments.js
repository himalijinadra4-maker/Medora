/**
 * MEDORA RECEPTION PORTAL — DEPARTMENT MANAGEMENT (READ-ONLY DIRECTORY)
 * Comprehensive hospital department directory with location, hours, doctor count,
 * consultation services, and quick access to doctor rosters and appointment booking.
 * Note: Read-only access — reception staff cannot create, edit, or delete hospital departments.
 */

window.MedoraDepartmentsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const depts = store.getFacilityDepartments();

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Departments Directory</h1>
          <p class="page-subtitle">Hospital departmental wings, consulting hours, active physician counts and service capabilities.</p>
        </div>
        <div style="font-size:12px; color:var(--text-secondary); background:#FFFFFF; padding:6px 12px; border-radius:var(--border-radius); border:1px solid var(--border-color);">
          ${icons.get('lock')} Read-Only Administrative Directory
        </div>
      </div>

      <!-- Department Directory Grid -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:18px;">
        ${depts.map(d => `
          <div class="card" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; border-bottom:1px solid var(--border-light); padding-bottom:10px;">
                <div>
                  <div style="font-size:16px; font-weight:700; color:var(--text-primary);">${d.name}</div>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                    ${d.location}
                  </div>
                </div>
                <span class="badge badge-neutral" style="font-weight:600;">
                  ${d.doctorCount} Doctors
                </span>
              </div>

              <div style="font-size:12.5px; margin-bottom:12px;">
                <div style="color:var(--text-secondary); font-size:11.5px; margin-bottom:4px;"><strong>Consulting Hours:</strong> ${d.hours}</div>
                <div style="color:var(--text-secondary); font-size:11.5px; margin-bottom:8px;"><strong>Available Services:</strong></div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  ${d.services.map(s => `<span class="badge badge-neutral" style="font-size:11px;">${s}</span>`).join('')}
                </div>
              </div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:14px; padding-top:10px; border-top:1px solid var(--border-light);">
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openDepartmentDoctorsModal('${d.id}')">
                ${icons.get('user')} View Doctors
              </button>
              <button class="btn btn-primary btn-sm" onclick="MedoraActions.openBookForDepartment('${d.name}')">
                ${icons.get('plus')} Book Consultation
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    container.innerHTML = html;
  }

  return { render };
})();
