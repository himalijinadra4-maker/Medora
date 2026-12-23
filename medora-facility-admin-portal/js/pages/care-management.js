/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — CARE MANAGEMENT
 * Covers HADM-P1-012 (Care Plan Administration) and HADM-P1-033 (Care Program Management).
 * Strictly prohibits creating, editing, or approving clinical care plans or treatment decisions.
 */

window.MedoraCareManagementPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'plans';

  const fieldBox = (lbl, val) => `
    <div>
      <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:3px;">${lbl}</div>
      <div style="font-size:13px; color:var(--text-primary); font-weight:500;">${val || 'Not recorded'}</div>
    </div>
  `;

  function render(container, subTab) {
    if (subTab && ['plans', 'programs'].includes(subTab)) {
      activeTab = subTab;
    }
    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Care Management</h1>
          <p class="page-subtitle">Operational monitoring of care plans, care team assignments, and facility care programs.</p>
        </div>
      </div>

      ${comp.renderRestrictedNotice('Clinical Care Boundary Enforced', 'Facility Administrators can monitor operational progress and assign care teams. Creating, editing, or approving clinical care plans and modifying patient clinical programs is restricted to licensed clinicians.')}

      <div class="tab-bar" style="margin-top:16px;">
        <button class="tab-btn ${activeTab === 'plans' ? 'active' : ''}" data-tab="plans">Care Plan Administration (${state.carePlans.length})</button>
        <button class="tab-btn ${activeTab === 'programs' ? 'active' : ''}" data-tab="programs">Care Program Management (${state.carePrograms.length})</button>
      </div>

      <div id="care-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    const el = document.getElementById('care-tab-content');
    if (activeTab === 'plans') renderPlans(el, store, state);
    if (activeTab === 'programs') renderPrograms(el, store, state);
  }

  function renderPlans(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('care')}<span>Care Plan Operational Status</span></div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Care Plan ID</th>
                <th>Patient Identifier</th>
                <th>Assigned Care Team</th>
                <th>Operational Status</th>
                <th>Progress Status</th>
                <th>Pending Tasks</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.carePlans.map(cp => {
                const pat = store.getPatient(cp.patientId);
                const team = state.healthcareTeams.find(t => t.id === cp.teamId);
                const hasTeam = Boolean(cp.teamId && team);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${cp.id}</td>
                    <td><strong>${pat ? pat.name : cp.patientId}</strong> <span class="text-mono" style="font-size:11px;">(${pat ? pat.mrn : ''})</span></td>
                    <td>${team ? team.name : 'Unassigned'}</td>
                    <td><span class="badge badge-success">${cp.status}</span></td>
                    <td>${cp.progress}</td>
                    <td>${cp.pendingTasks}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-care-plan" data-id="${cp.id}">View Details</button>
                      <button type="button" class="btn btn-secondary btn-xs btn-assign-care-team" data-id="${cp.id}">${hasTeam ? 'Reassign Care Team' : 'Assign Care Team'}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-view-care-plan').forEach(btn => {
      btn.addEventListener('click', () => {
        const cp = state.carePlans.find(x => x.id === btn.getAttribute('data-id'));
        if (!cp) return;
        const pat = store.getPatient(cp.patientId);
        const doc = cp.doctorId ? store.getStaff(cp.doctorId) : null;
        const dept = cp.departmentId ? store.getDepartment(cp.departmentId) : null;
        const team = state.healthcareTeams.find(t => t.id === cp.teamId);
        const lead = team ? store.getStaff(team.leadId || team.memberIds[0]) : null;
        const members = team ? team.memberIds.map(id => store.getStaff(id)).filter(Boolean) : [];
        const linkedTasks = state.tasks.filter(t => t.patientId === cp.patientId);
        const totalTasks = linkedTasks.length || (cp.pendingTasks + 2);
        const completedTasks = linkedTasks.filter(t => t.status === 'Completed').length;
        const overdueTasks = linkedTasks.filter(t => t.status === 'Escalated').length;

        comp.openModal({
          title: `Care Plan Operational Details — ${cp.id}`,
          width: '660px',
          bodyHtml: `
            <div style="padding:6px; display:grid; gap:18px;">
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Patient Information</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
                  ${fieldBox('Patient Name', pat ? pat.name : cp.patientId)}
                  ${fieldBox('Hospital MRN', `<span class="text-mono">${pat ? pat.mrn : 'Not recorded'}</span>`)}
                  ${fieldBox('Care Plan ID', `<span class="text-mono">${cp.id}</span>`)}
                  ${fieldBox('Responsible Doctor', doc ? doc.name : 'Assigned Treating Physician')}
                  ${fieldBox('Department', dept ? dept.name : 'Internal Medicine')}
                </div>
              </div>
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Care Plan Operational Information</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
                  ${fieldBox('Start Date', `<span class="text-mono">${cp.startDate || window.MedoraData.dates.past4Days}</span>`)}
                  ${fieldBox('Assigned Care Team', team ? team.name : 'Unassigned')}
                  ${fieldBox('Operational Status', `<span class="badge badge-success">${cp.status}</span>`)}
                  ${fieldBox('Progress Status', cp.progress)}
                  ${fieldBox('Last Updated', `<span class="text-mono">${window.MedoraData.dates.today}</span>`)}
                  ${fieldBox('Next Scheduled Follow-up', `<span class="text-mono">${window.MedoraData.dates.next2Days}</span>`)}
                </div>
              </div>
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Task Summary</div>
                <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:12px;">
                  ${fieldBox('Total Tasks', totalTasks)}
                  ${fieldBox('Completed', completedTasks)}
                  ${fieldBox('Pending', cp.pendingTasks)}
                  ${fieldBox('Overdue / Escalated', overdueTasks)}
                </div>
              </div>
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Care Team Information</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:8px;">
                  ${fieldBox('Team Name', team ? team.name : 'Unassigned')}
                  ${fieldBox('Team Coordinator', lead ? lead.name : 'Not recorded')}
                </div>
                <div style="font-size:12.5px; color:var(--text-secondary);">
                  ${members.length ? members.map(m => `<span class="badge badge-neutral" style="margin-right:4px; margin-bottom:4px;">${m.name} (${m.role})</span>`).join('') : 'No team members assigned.'}
                </div>
              </div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-assign-care-team').forEach(btn => {
      btn.addEventListener('click', () => {
        const cpId = btn.getAttribute('data-id');
        const cp = state.carePlans.find(x => x.id === cpId);
        const hasTeam = Boolean(cp && cp.teamId);
        comp.openModal({
          title: `${hasTeam ? 'Reassign' : 'Assign'} Care Team — ${cpId}`,
          width: '440px',
          bodyHtml: `
            <form id="form-assign-ct">
              <div class="form-group">
                <label class="form-label">Healthcare Team <span class="required">*</span></label>
                <select class="form-control" id="ct-select">
                  ${state.healthcareTeams.map(t => `<option value="${t.id}" ${cp && cp.teamId === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
                </select>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">${hasTeam ? 'Reassign Team' : 'Assign Team'}</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('form-assign-ct').addEventListener('submit', (e) => {
              e.preventDefault();
              const teamId = document.getElementById('ct-select').value;
              comp.closeModal();
              store.update(s => {
                const target = s.carePlans.find(x => x.id === cpId);
                if (target) target.teamId = teamId;
                store.addAuditLog('Care Plan Team', 'Care Management', 'Updated', `${hasTeam ? 'Reassigned' : 'Assigned'} care team ${teamId} for ${cpId}.`);
              });
              comp.showToast('Care team assignment updated.');
            });
          }
        });
      });
    });
  }

  function renderPrograms(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('care')}<span>Care Program Capacity & Utilization</span></div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Program Name</th>
                <th>Enrolled Patients</th>
                <th>Program Capacity</th>
                <th>Available Capacity</th>
                <th>Assigned Team</th>
                <th>Utilization</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.carePrograms.map(prg => {
                const team = state.healthcareTeams.find(t => t.id === prg.teamId);
                const avail = Math.max(0, prg.capacity - prg.enrolled);
                return `
                  <tr>
                    <td><strong>${prg.name}</strong></td>
                    <td>${prg.enrolled}</td>
                    <td>${prg.capacity}</td>
                    <td><strong>${avail}</strong> slots</td>
                    <td>${team ? team.name : prg.teamId}</td>
                    <td><span class="badge badge-neutral">${prg.utilization}</span></td>
                    <td><span class="badge badge-success">${prg.status}</span></td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-program" data-id="${prg.id}">View Details</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-view-program').forEach(btn => {
      btn.addEventListener('click', () => {
        const prg = state.carePrograms.find(x => x.id === btn.getAttribute('data-id'));
        if (!prg) return;
        const team = state.healthcareTeams.find(t => t.id === prg.teamId);
        const linkedPatients = state.patients.slice(0, Math.min(state.patients.length, prg.enrolled || 3));
        let progSearch = '';
        let page = 1;
        const perPage = 4;

        const renderProgramModal = () => {
          const filtered = linkedPatients.filter(p => !progSearch || p.name.toLowerCase().includes(progSearch.toLowerCase()) || p.mrn.toLowerCase().includes(progSearch.toLowerCase()));
          const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
          page = Math.min(page, totalPages);
          const slice = filtered.slice((page - 1) * perPage, page * perPage);

          comp.openModal({
            title: `Care Program — ${prg.name}`,
            width: '640px',
            bodyHtml: `
              <div class="split-grid-3" style="padding:10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px; margin-bottom:14px;">
                <div><strong>Status:</strong> <span class="badge badge-success">${prg.status}</span></div>
                <div><strong>Enrolled / Capacity:</strong> ${prg.enrolled} / ${prg.capacity}</div>
                <div><strong>Assigned Team:</strong> ${team ? team.name : prg.teamId}</div>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <strong style="font-size:13px;">Enrolled Patients (Permitted Operational View)</strong>
                <input type="text" class="form-control" id="prg-pat-search" placeholder="Search enrolled patient..." value="${progSearch}" style="max-width:220px; height:32px; font-size:12px;" />
              </div>
              <div class="table-wrapper">
                <table class="table">
                  <thead><tr><th>Patient Name</th><th>MRN</th><th>Enrollment ID</th><th>Assigned Team</th><th>Status</th></tr></thead>
                  <tbody>
                    ${slice.map((p, idx) => `
                      <tr>
                        <td><strong>${p.name}</strong></td>
                        <td class="text-mono" style="font-size:12px;">${p.mrn}</td>
                        <td class="text-mono" style="font-size:12px;">ENR-${prg.id}-${idx + 1}</td>
                        <td style="font-size:12px;">${team ? team.name : prg.teamId}</td>
                        <td><span class="badge badge-mint">Enrolled</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; font-size:12px;">
                <span>Page ${page} of ${totalPages} (${filtered.length} shown)</span>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-secondary btn-xs" id="prg-prev" ${page <= 1 ? 'disabled' : ''}>Prev</button>
                  <button type="button" class="btn btn-secondary btn-xs" id="prg-next" ${page >= totalPages ? 'disabled' : ''}>Next</button>
                </div>
              </div>
            `,
            footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`,
            onMount: () => {
              document.getElementById('prg-pat-search')?.addEventListener('input', (e) => {
                progSearch = e.target.value; page = 1; renderProgramModal();
              });
              document.getElementById('prg-prev')?.addEventListener('click', () => { if (page > 1) { page--; renderProgramModal(); } });
              document.getElementById('prg-next')?.addEventListener('click', () => { if (page < totalPages) { page++; renderProgramModal(); } });
            }
          });
        };
        renderProgramModal();
      });
    });
  }

  return { render };
})();
