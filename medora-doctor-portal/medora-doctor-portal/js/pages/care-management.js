/**
 * MEDORA DOCTOR PORTAL — CARE MANAGEMENT MODULE
 * Longitudinal Chronic Care Plans, Disease Management Programs & Milestone Tracking.
 */

window.CareManagementPage = (function() {
  'use strict';

  let currentTab = 'all'; // 'all' | 'active' | 'programs'
  let searchTerm = '';
  let statusFilter = 'all'; // 'all' | 'Active' | 'Under Review' | 'Completed' | 'Closed' | 'Draft'
  let currentViewingPlanId = null;
  let currentViewingProgramId = null;

  // Global click handler to close dropdown action menus when clicking outside
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.cp-dropdown-container')) {
      closeAllDropdowns();
    }
  });

  function closeAllDropdowns() {
    document.querySelectorAll('.cp-menu-dropdown').forEach(el => {
      el.style.display = 'none';
    });
  }

  function toggleDropdownMenu(id, event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('cp-menu-' + id);
    if (!menu) return;
    const isVisible = menu.style.display === 'block';
    closeAllDropdowns();
    if (!isVisible) {
      menu.style.display = 'block';
    }
  }

  function render(container, params) {
    if (params && params.id && !params.programId) {
      currentViewingPlanId = params.id;
      renderCarePlanDetails(container, params.id);
      return;
    }
    if (params && params.programId) {
      currentViewingProgramId = params.programId;
      renderCareProgramDetails(container, params.programId);
      return;
    }
    if (currentViewingPlanId) {
      renderCarePlanDetails(container, currentViewingPlanId);
      return;
    }
    if (currentViewingProgramId) {
      renderCareProgramDetails(container, currentViewingProgramId);
      return;
    }

    if (params && params.tab) {
      currentTab = params.tab;
    }

    renderCarePlansList(container);
  }

  function backToList() {
    currentViewingPlanId = null;
    currentViewingProgramId = null;
    const container = document.getElementById('page-content');
    if (container) renderCarePlansList(container);
  }

  function viewCarePlanDetails(planId) {
    currentViewingPlanId = planId;
    currentViewingProgramId = null;
    const container = document.getElementById('page-content');
    if (container) renderCarePlanDetails(container, planId);
  }

  function viewCareProgramDetails(programId) {
    currentViewingProgramId = programId;
    currentViewingPlanId = null;
    const container = document.getElementById('page-content');
    if (container) renderCareProgramDetails(container, programId);
  }

  function renderCarePlansList(container) {
    const facility = MedoraStore.getActiveFacility();
    const allCarePlans = MedoraStore.getCarePlans();
    const carePrograms = MedoraStore.getCarePrograms();

    const activeCount = allCarePlans.filter(c => c.status === 'Active').length;
    const totalCount = allCarePlans.length;
    const programsCount = carePrograms.length;

    // Filter Care Plans
    let filteredPlans = allCarePlans;
    if (currentTab === 'active') {
      filteredPlans = allCarePlans.filter(c => c.status === 'Active');
    } else if (currentTab === 'all') {
      if (statusFilter !== 'all') {
        filteredPlans = allCarePlans.filter(c => c.status === statusFilter);
      }
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filteredPlans = filteredPlans.filter(cp => 
        (cp.patientName || '').toLowerCase().includes(q) ||
        (cp.id || '').toLowerCase().includes(q) ||
        (cp.mrn || '').toLowerCase().includes(q) ||
        (cp.patientId || '').toLowerCase().includes(q) ||
        (cp.title || '').toLowerCase().includes(q) ||
        (cp.condition || '').toLowerCase().includes(q)
      );
    }

    // Filter Care Programs
    let filteredPrograms = carePrograms;
    if (currentTab === 'programs') {
      if (statusFilter !== 'all') {
        filteredPrograms = carePrograms.filter(p => (p.status || 'Active') === statusFilter);
      }
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        filteredPrograms = filteredPrograms.filter(p =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.id || '').toLowerCase().includes(q) ||
          (p.condition || '').toLowerCase().includes(q) ||
          (p.owner || '').toLowerCase().includes(q)
        );
      }
    }

    // 1. Dynamic Top-Right Button based on active tab
    const isProgramsTab = currentTab === 'programs';
    const createButtonHtml = isProgramsTab
      ? `<button class="btn btn-primary" id="btn-create-header-action" onclick="CareManagementPage.openCreateCareProgramModal()">
           ${MedoraComponents.getIcon('plus')} Create Care Program
         </button>`
      : `<button class="btn btn-primary" id="btn-create-header-action" onclick="CareManagementPage.openCreateCarePlanModal()">
           ${MedoraComponents.getIcon('plus')} Create Care Plan
         </button>`;

    container.innerHTML = `
      <!-- Header with Dynamic Top-Right Button -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 20px;">
        <div>
          <h1 style="margin:0 0 4px 0;">Care Management</h1>
          <div class="text-sub">
            Longitudinal Chronic Care Plans, Disease Management Programs & Milestone Tracking for <strong>${facility.name}</strong>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          ${createButtonHtml}
        </div>
      </div>

      <!-- Navigation Tabs (Only 3 tabs per requirements) -->
      <div class="tab-nav" style="margin-bottom: 18px;">
        <button class="tab-item ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
          All Care Plans <span class="tab-count">${totalCount}</span>
        </button>
        <button class="tab-item ${currentTab === 'active' ? 'active' : ''}" data-tab="active">
          Active Plans <span class="tab-count">${activeCount}</span>
        </button>
        <button class="tab-item ${currentTab === 'programs' ? 'active' : ''}" data-tab="programs">
          Care Programs <span class="tab-count">${programsCount}</span>
        </button>
      </div>

      <!-- Search & Status Filter Toolbar (Same Horizontal Row) -->
      <div class="card" style="margin-bottom: 18px; padding: 12px 16px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:300px; max-width:680px;">
            <!-- Search Input -->
            <div style="position:relative; flex:1;">
              <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
                ${MedoraComponents.getIcon('search')}
              </span>
              <input type="text" class="form-control" id="cp-search-input" 
                     placeholder="${isProgramsTab ? 'Search program name, ID, condition, owner...' : 'Search patient name, ID, MRN, condition, or plan title...'}" 
                     value="${searchTerm}" style="padding-left: 36px; height: 36px; font-size:13px;" />
            </div>

            <!-- Status Filter -->
            <div style="width: 175px;">
              ${currentTab === 'active' ? `
                <select class="form-control" id="cp-status-filter" disabled style="height: 36px; font-size:13px; background:#F8FAFB;">
                  <option selected>Status: Active</option>
                </select>
              ` : `
                <select class="form-control" id="cp-status-filter" style="height: 36px; font-size:13px;">
                  <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                  <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
                  <option value="Under Review" ${statusFilter === 'Under Review' ? 'selected' : ''}>Under Review</option>
                  <option value="Completed" ${statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
                  ${isProgramsTab ? `<option value="Draft" ${statusFilter === 'Draft' ? 'selected' : ''}>Draft</option>` : `<option value="Closed" ${statusFilter === 'Closed' ? 'selected' : ''}>Closed</option>`}
                </select>
              `}
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size: 12px; color: var(--text-secondary);">
              Showing <strong>${isProgramsTab ? filteredPrograms.length : filteredPlans.length}</strong> record${(isProgramsTab ? filteredPrograms.length : filteredPlans.length) === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      <!-- View Container -->
      ${isProgramsTab ? renderProgramsSection(filteredPrograms) : renderCarePlansTable(filteredPlans)}
    `;

    attachListeners(container);
  }

  function renderCarePlansTable(carePlans) {
    if (carePlans.length === 0) {
      return `
        <div class="card" style="padding: 44px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">📋</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Care Plans Found</div>
          <div style="font-size: 12.5px;">No clinical care plan records match your current filter or search criteria.</div>
          <button class="btn btn-secondary btn-sm" style="margin-top:14px;" onclick="CareManagementPage.resetFilters()">
            Clear Search & Filters
          </button>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table consultations-table" style="width:100%; table-layout:fixed;">
            <thead>
              <tr>
                <th style="width:10%; white-space:normal;">Care Plan ID</th>
                <th style="width:18%; white-space:normal;">Patient Details</th>
                <th style="width:14%; white-space:normal;">Medical Condition</th>
                <th style="width:16%; white-space:normal;">Care Plan Title</th>
                <th style="width:13%; white-space:normal;">Care Team</th>
                <th style="width:11%; white-space:normal;">Milestone Progress</th>
                <th style="width:9%; white-space:normal;">Next Review</th>
                <th style="width:8%; white-space:normal;">Status</th>
                <th style="width:15%; text-align:right; white-space:normal;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${carePlans.map(cp => {
                const mrn = cp.mrn || ('MRN-' + (cp.patientId ? cp.patientId.replace('P-', '') : '10294'));
                const isClosedOrCompleted = cp.status === 'Completed' || cp.status === 'Closed';
                const careTeamDisplay = typeof cp.careTeam === 'object' && cp.careTeam !== null 
                  ? (cp.careTeam.doctor ? `${cp.careTeam.doctor}${cp.careTeam.nurse ? ' & ' + cp.careTeam.nurse : ''}` : 'Dr. Sarah Bennett, MD')
                  : (cp.careTeam || 'Dr. Sarah Bennett, MD');

                return `
                  <tr>
                    <td><strong class="text-mono" style="font-size:12.5px;">${cp.id}</strong></td>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(cp.patientName, null, 28)}
                        <div style="overflow:hidden;">
                          <div class="semibold truncate">${cp.patientName}</div>
                          <div class="text-sub" style="font-size:11.5px;">${cp.patientId} · <span style="font-family:monospace;">${mrn}</span></div>
                        </div>
                      </div>
                    </td>
                    <td><span class="tag-chip" style="font-size:11.5px;">${cp.condition}</span></td>
                    <td>
                      <div class="semibold truncate" style="font-size:12.5px;" title="${cp.title}">${cp.title}</div>
                    </td>
                    <td>
                      <div class="text-sub truncate" style="font-size:12px;" title="${careTeamDisplay}">${careTeamDisplay}</div>
                    </td>
                    <td>
                      <div style="display:flex; align-items:center; gap:6px;">
                        <div class="progress-bar-container" style="flex:1;">
                          <div class="progress-bar-fill mint" style="width:${cp.progress || 0}%;"></div>
                        </div>
                        <span style="font-size:11px; font-weight:600; color:var(--mint-text); min-width:28px;">${cp.progress || 0}%</span>
                      </div>
                    </td>
                    <td style="font-size:12px;">${cp.nextFollowUp || 'None'}</td>
                    <td>${MedoraComponents.renderBadge(cp.status)}</td>
                    <td style="text-align:right;">
                      <div style="display:flex; justify-content:flex-end; align-items:center; gap:6px;">
                        <!-- Visible Action 1: View Details -->
                        <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.viewCarePlanDetails('${cp.id}')" title="View Care Plan Details" style="padding:4px 8px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                          ${MedoraComponents.getIcon('eye')} Details
                        </button>

                        <!-- Visible Action 2: Create (+ Plan) -->
                        <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openCreateCarePlanModal('${cp.patientId}')" title="Create Plan for ${cp.patientName}" style="padding:4px 8px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                          ${MedoraComponents.getIcon('plus')} Plan
                        </button>

                        <!-- Three-dot Action Menu -->
                        <div class="cp-dropdown-container" style="position:relative; display:inline-block;">
                          <button class="btn btn-secondary btn-sm btn-icon" onclick="CareManagementPage.toggleDropdownMenu('${cp.id}', event)" title="More Actions" style="width:28px; height:28px; padding:0; display:flex; align-items:center; justify-content:center; font-size:16px; font-weight:bold; cursor:pointer;">
                            ⋮
                          </button>
                          <div id="cp-menu-${cp.id}" class="cp-menu-dropdown" style="display:none; position:absolute; right:0; top:100%; margin-top:4px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; box-shadow:0 4px 14px rgba(0,0,0,0.12); z-index:100; min-width:180px; padding:4px 0;">
                            ${isClosedOrCompleted ? `
                              <div style="padding:6px 12px; font-size:11px; color:var(--text-muted); font-style:italic; border-bottom:1px solid var(--border-light);">
                                Plan is ${cp.status} (Archived)
                              </div>
                              <button class="dropdown-item" style="width:100%; text-align:left; padding:8px 12px; font-size:12px; background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:8px;" onclick="CareManagementPage.closeAllDropdowns(); CareManagementPage.viewCarePlanDetails('${cp.id}')">
                                ${MedoraComponents.getIcon('fileText')} Review History
                              </button>
                              <div style="padding:8px 12px; font-size:11.5px; color:#A0AEC0; cursor:not-allowed; display:flex; align-items:center; gap:8px;" title="Cannot edit closed or completed care plan">
                                ${MedoraComponents.getIcon('fileText')} Edit (Archived)
                              </div>
                              <div style="padding:8px 12px; font-size:11.5px; color:#A0AEC0; cursor:not-allowed; display:flex; align-items:center; gap:8px;" title="Plan is already closed">
                                ${MedoraComponents.getIcon('x')} Close (Concluded)
                              </div>
                            ` : `
                              <button class="dropdown-item" style="width:100%; text-align:left; padding:8px 12px; font-size:12px; background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:8px;" onclick="CareManagementPage.closeAllDropdowns(); CareManagementPage.openEditCarePlanModal('${cp.id}')">
                                ${MedoraComponents.getIcon('fileText')} Edit Care Plan
                              </button>
                              <button class="dropdown-item" style="width:100%; text-align:left; padding:8px 12px; font-size:12px; background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:8px;" onclick="CareManagementPage.closeAllDropdowns(); CareManagementPage.openReviewCarePlanModal('${cp.id}')">
                                ${MedoraComponents.getIcon('check')} Review Care Plan
                              </button>
                              <button class="dropdown-item" style="width:100%; text-align:left; padding:8px 12px; font-size:12px; background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:8px;" onclick="CareManagementPage.closeAllDropdowns(); CareManagementPage.openScheduleFollowUpModal('${cp.id}')">
                                ${MedoraComponents.getIcon('clock')} Schedule Follow-up
                              </button>
                              <button class="dropdown-item" style="width:100%; text-align:left; padding:8px 12px; font-size:12px; background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:8px; color:var(--critical);" onclick="CareManagementPage.closeAllDropdowns(); CareManagementPage.openClosePlanModal('${cp.id}')">
                                ${MedoraComponents.getIcon('x')} Close Care Plan
                              </button>
                            `}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderProgramsSection(programs) {
    if (programs.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">🏥</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Care Programs Found</div>
          <div style="font-size: 12.5px;">No institutional disease management programs match your search or filter criteria.</div>
          <button class="btn btn-secondary btn-sm" style="margin-top:14px;" onclick="CareManagementPage.resetFilters()">
            Clear Filters
          </button>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table consultations-table" style="width:100%; table-layout:fixed;">
            <thead>
              <tr>
                <th style="width:11%; white-space:normal;">Program ID</th>
                <th style="width:20%; white-space:normal;">Program Name</th>
                <th style="width:14%; white-space:normal;">Medical Condition</th>
                <th style="width:8%; white-space:normal;">Duration</th>
                <th style="width:8%; white-space:normal;">Enrolled</th>
                <th style="width:8%; white-space:normal;">On Track</th>
                <th style="width:9%; white-space:normal;">Needs Review</th>
                <th style="width:12%; white-space:normal;">Program Owner</th>
                <th style="width:8%; white-space:normal;">Status</th>
                <th style="width:14%; text-align:right; white-space:normal;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${programs.map(prog => {
                const enrolled = Array.isArray(prog.enrolledPatientsData) ? prog.enrolledPatientsData.length : (prog.enrolledCount || 0);
                const onTrack = Array.isArray(prog.enrolledPatientsData) 
                  ? prog.enrolledPatientsData.filter(p => p.status === 'On Track').length 
                  : (prog.onTrackCount || 0);
                const needsRev = Array.isArray(prog.enrolledPatientsData) 
                  ? prog.enrolledPatientsData.filter(p => p.status === 'Needs Review').length 
                  : (prog.needsReviewCount || 0);

                return `
                  <tr>
                    <td><strong class="text-mono" style="font-size:12.5px;">${prog.id}</strong></td>
                    <td>
                      <div class="semibold truncate" style="font-size:12.5px;" title="${prog.name}">${prog.name}</div>
                    </td>
                    <td><span class="tag-chip" style="font-size:11.5px;">${prog.condition || 'Chronic Disease'}</span></td>
                    <td style="font-size:12px;">${prog.duration || '12 Months'}</td>
                    <td>
                      <strong style="font-size:12.5px;">${enrolled}</strong>
                    </td>
                    <td>
                      <span class="badge badge-mint" style="font-size:11px;">${onTrack}</span>
                    </td>
                    <td>
                      <span class="badge badge-warning" style="font-size:11px;">${needsRev}</span>
                    </td>
                    <td>
                      <div class="text-sub truncate" style="font-size:12px;" title="${prog.owner || prog.clinicalLead || 'Dr. Sarah Bennett, MD'}">
                        ${prog.owner || prog.clinicalLead || 'Dr. Sarah Bennett, MD'}
                      </div>
                    </td>
                    <td>${MedoraComponents.renderBadge(prog.status || 'Active')}</td>
                    <td style="text-align:right;">
                      <div style="display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.viewCareProgramDetails('${prog.id}')" title="View Program Details" style="padding:4px 8px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                          ${MedoraComponents.getIcon('eye')} Details
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openReviewProgramModal('${prog.id}')" title="Review Program Outcomes" style="padding:4px 8px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                          ${MedoraComponents.getIcon('check')} Review
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderCarePlanDetails(container, planId) {
    const cp = MedoraStore.getCarePlanById(planId);
    if (!cp) {
      container.innerHTML = `
        <div class="card" style="padding:40px; text-align:center;">
          <p>Care Plan record not found.</p>
          <button class="btn btn-primary" onclick="CareManagementPage.backToList()">Return to Care Plans</button>
        </div>
      `;
      return;
    }

    const patient = MedoraStore.getPatientById(cp.patientId) || { name: cp.patientName, id: cp.patientId };
    const mrn = cp.mrn || patient.mrn || ('MRN-' + (cp.patientId ? cp.patientId.replace('P-', '') : '10294'));
    const isClosedOrCompleted = cp.status === 'Completed' || cp.status === 'Closed';

    // Care team details
    const doctorName = typeof cp.careTeam === 'object' && cp.careTeam.doctor ? cp.careTeam.doctor : 'Dr. Sarah Bennett, MD';
    const ownerName = typeof cp.careTeam === 'object' && cp.careTeam.owner ? cp.careTeam.owner : doctorName;
    const nurseName = typeof cp.careTeam === 'object' && cp.careTeam.nurse ? cp.careTeam.nurse : 'Brenda Moore, RN';
    const additionalMembers = typeof cp.careTeam === 'object' && cp.careTeam.members ? cp.careTeam.members : (typeof cp.careTeam === 'string' ? cp.careTeam : 'Brenda Moore, RN, Clinical Dietitian');
    const responsibilities = typeof cp.careTeam === 'object' && cp.careTeam.responsibilities 
      ? cp.careTeam.responsibilities 
      : 'Clinical oversight, pharmacotherapy titration, and bi-weekly remote biotelemetry reviews.';

    // Follow-up details
    const followUp = cp.followUpPlanning || {
      frequency: 'Monthly',
      nextDate: cp.nextFollowUp || '2026-12-05',
      type: 'In-Person Consultation',
      instructions: 'Review continuous glucose monitor downloads and home blood pressure log.'
    };

    container.innerHTML = `
      <!-- Top Action Bar -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 20px; flex-wrap:wrap; gap:12px;">
        <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.backToList()" style="display:inline-flex; align-items:center; gap:6px;">
          ${MedoraComponents.getIcon('chevronLeft')} Back to Care Management
        </button>

        <div style="display:flex; align-items:center; gap:8px;">
          ${isClosedOrCompleted ? `
            <span class="tag-chip" style="background:#EDF2F7; color:#4A5568;">Care Plan Archived</span>
          ` : `
            <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openEditCarePlanModal('${cp.id}')">
              ${MedoraComponents.getIcon('fileText')} Edit Care Plan
            </button>
            <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openReviewCarePlanModal('${cp.id}')">
              ${MedoraComponents.getIcon('check')} Review Care Plan
            </button>
            <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openScheduleFollowUpModal('${cp.id}')">
              ${MedoraComponents.getIcon('clock')} Schedule Follow-up
            </button>
            <button class="btn btn-secondary btn-sm" style="color:var(--critical); border-color:var(--critical);" onclick="CareManagementPage.openClosePlanModal('${cp.id}')">
              ${MedoraComponents.getIcon('x')} Close Care Plan
            </button>
          `}
          <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${cp.patientId}')">
            ${MedoraComponents.getIcon('eye')} Open Patient Chart
          </button>
        </div>
      </div>

      <!-- 1. Patient Demographics & Profile Summary -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:14px;">
            ${MedoraComponents.renderAvatar(cp.patientName, null, 46)}
            <div>
              <div style="display:flex; align-items:center; gap:10px;">
                <h2 style="font-size:18px; margin:0;">${cp.patientName}</h2>
                ${MedoraComponents.renderBadge(cp.status)}
              </div>
              <div class="text-sub" style="margin-top:4px; font-size:12.5px;">
                Patient ID: <strong>${cp.patientId}</strong> · MRN: <strong style="font-family:monospace;">${mrn}</strong> · Age: <strong>${cp.age || patient.age || 54}</strong> · Gender: <strong>${cp.gender || patient.gender || 'Male'}</strong> · Blood Group: <strong>${patient.bloodGroup || 'O+'}</strong>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">Active Facility</div>
            <div style="font-size:13px; font-weight:600; color:var(--text-primary);">${MedoraStore.getActiveFacility().name}</div>
          </div>
        </div>
      </div>

      <!-- 2. Care Plan Overview & Milestone Protocol Progress -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
          <div>
            <div style="font-size:11.5px; text-transform:uppercase; font-weight:700; color:var(--text-muted); letter-spacing:0.5px;">Longitudinal Care Plan Specification</div>
            <h3 style="font-size:16px; margin:4px 0 6px 0;">${cp.title}</h3>
            <p style="font-size:13px; color:var(--text-secondary); line-height:1.5; margin:0 0 10px 0; max-width:900px;">
              ${cp.description || 'Structured longitudinal multidisciplinary care plan establishing disease self-management targets, clinical surveillance protocols, and risk reduction milestones.'}
            </p>
          </div>
          <div style="text-align:right;">
            <span class="tag-chip" style="font-size:12px; font-weight:600;">${cp.condition}</span>
            <div class="text-sub" style="margin-top:4px;">Plan ID: <strong class="text-mono">${cp.id}</strong></div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:12px; background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 16px; margin-bottom:16px;">
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Start Date</div>
            <div style="font-size:13px; font-weight:600;">${cp.startDate || '2026-01-15'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Expected Completion</div>
            <div style="font-size:13px; font-weight:600;">${cp.expectedCompletionDate || '2027-01-15'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Next Formal Review</div>
            <div style="font-size:13px; font-weight:600; color:var(--text-primary);">${cp.nextFollowUp || 'None'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Current Status</div>
            <div>${MedoraComponents.renderBadge(cp.status)}</div>
          </div>
        </div>

        <!-- Milestone Progress -->
        <div style="border-top:1px solid var(--border-light); padding-top:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:12.5px; margin-bottom:6px;">
            <strong>Milestone Protocol Progression</strong>
            <span style="font-weight:700; color:var(--mint-text); font-size:13px;">${cp.progress || 0}% Completed</span>
          </div>
          <div class="progress-bar-container" style="height:8px;">
            <div class="progress-bar-fill mint" style="width:${cp.progress || 0}%;"></div>
          </div>

          ${Array.isArray(cp.milestones) && cp.milestones.length > 0 ? `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:14px;">
              ${cp.milestones.map(m => `
                <div style="display:flex; align-items:center; gap:8px; font-size:12px; background:#FFFFFF; border:1px solid var(--border-light); padding:8px 10px; border-radius:4px;">
                  <span style="color:${m.completed ? 'var(--mint-text)' : 'var(--text-muted)'}; font-size:14px;">
                    ${m.completed ? '☑' : '☐'}
                  </span>
                  <div>
                    <div style="font-weight:600; ${m.completed ? 'text-decoration:none;' : ''}">${m.title}</div>
                    <div style="font-size:10.5px; color:var(--text-muted);">Target: ${m.targetDate}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>

      <!-- 3. Defined Clinical Goals Table -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <h3 style="font-size:15px; margin:0;">🎯 Defined Clinical Goals & Target Milestones</h3>
          <span style="font-size:12px; color:var(--text-secondary);">Evaluated quarterly</span>
        </div>
        <div class="table-responsive">
          <table class="table" style="width:100%;">
            <thead>
              <tr>
                <th style="width:35%;">Clinical Goal</th>
                <th style="width:35%;">Target Outcome</th>
                <th style="width:15%;">Target Date</th>
                <th style="width:15%; text-align:right;">Goal Status</th>
              </tr>
            </thead>
            <tbody>
              ${Array.isArray(cp.goals) && cp.goals.length > 0 ? cp.goals.map(g => `
                <tr>
                  <td><strong>${g.goal}</strong></td>
                  <td style="color:var(--text-secondary);">${g.targetOutcome}</td>
                  <td>${g.targetDate}</td>
                  <td style="text-align:right;">${MedoraComponents.renderBadge(g.status || 'In Progress')}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="4" style="text-align:center; color:var(--text-muted); padding:16px;">
                    ${typeof cp.goals === 'string' ? cp.goals : 'No structured clinical goals defined.'}
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4. Treatment Plan & Monitoring Modalities -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">🩺 Multidisciplinary Treatment & Monitoring Plan</h3>
        <p style="font-size:13px; color:var(--text-secondary); margin:0 0 14px 0;">
          ${(cp.treatmentPlan && cp.treatmentPlan.description) || 'Standard disease management clinical pathway.'}
        </p>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:14px;">
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px;">
            <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Required Treatment Activities</div>
            <ul style="margin:0; padding-left:18px; font-size:12.5px; color:var(--text-primary); line-height:1.6;">
              ${cp.treatmentPlan && Array.isArray(cp.treatmentPlan.activities) ? cp.treatmentPlan.activities.map(a => `<li>${a}</li>`).join('') : '<li>Adhere to prescribed pharmacotherapy protocol</li><li>Attend scheduled multidisciplinary follow-ups</li>'}
            </ul>
          </div>

          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px;">
            <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Monitoring & Frequency</div>
            <div style="font-size:12.5px; line-height:1.6;">
              <div><strong>Modality:</strong> ${(cp.treatmentPlan && cp.treatmentPlan.monitoring) || 'Home Biotelemetry & Periodic Labs'}</div>
              <div><strong>Review Frequency:</strong> ${(cp.treatmentPlan && cp.treatmentPlan.frequency) || 'Monthly multidisciplinary review'}</div>
              <div style="margin-top:6px; font-size:12px; color:var(--text-secondary);">
                <strong>Clinical Threshold Instructions:</strong> ${(cp.treatmentPlan && cp.treatmentPlan.instructions) || 'Notify clinic immediately if severe or decompensated symptoms develop.'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. Medication Plan -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <h3 style="font-size:15px; margin:0;">💊 Medication Management Plan</h3>
          <span style="font-size:12px; color:var(--text-secondary);">Linked to formulary</span>
        </div>
        <div class="table-responsive">
          <table class="table" style="width:100%;">
            <thead>
              <tr>
                <th style="width:25%;">Medication Name</th>
                <th style="width:15%;">Dosage</th>
                <th style="width:20%;">Frequency</th>
                <th style="width:15%;">Duration</th>
                <th style="width:25%;">Instructions</th>
              </tr>
            </thead>
            <tbody>
              ${Array.isArray(cp.medicationPlan) && cp.medicationPlan.length > 0 ? cp.medicationPlan.map(m => `
                <tr>
                  <td><strong>${m.name}</strong></td>
                  <td>${m.dosage}</td>
                  <td>${m.frequency}</td>
                  <td>${m.duration}</td>
                  <td style="font-size:12px; color:var(--text-secondary);">${m.instructions || 'As directed'}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="5" style="text-align:center; color:var(--text-muted); padding:16px;">
                    No individual medications specified on this care plan. Refer to Prescriptions module.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 6. Diet & Exercise Recommendations (Two Column Grid) -->
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:18px; margin-bottom: 18px;">
        <!-- Diet -->
        <div class="card" style="padding: 16px 18px;">
          <h3 style="font-size:14.5px; margin:0 0 10px 0;">🥗 Diet & Nutritional Recommendations</h3>
          <div style="font-size:12.5px; line-height:1.6;">
            <div style="margin-bottom:6px;">
              <strong>Diet Pattern:</strong> ${(cp.dietRecommendations && cp.dietRecommendations.diet) || 'Mediterranean / Balanced Low-Glycemic Index'}
            </div>
            <div style="margin-bottom:6px;">
              <strong>Restrictions:</strong> <span style="color:#C53030;">${(cp.dietRecommendations && cp.dietRecommendations.restrictions) || 'Sodium < 2000 mg/day, limit refined carbohydrates'}</span>
            </div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:6px; background:#F8FAFB; padding:8px 10px; border-radius:4px; border:1px solid var(--border-light);">
              <strong>Dietary Guidance:</strong> ${(cp.dietRecommendations && cp.dietRecommendations.instructions) || 'Emphasize high soluble fiber, lean proteins, and portion-controlled meals.'}
            </div>
          </div>
        </div>

        <!-- Exercise -->
        <div class="card" style="padding: 16px 18px;">
          <h3 style="font-size:14.5px; margin:0 0 10px 0;">🏃 Exercise & Physical Activity</h3>
          <div style="font-size:12.5px; line-height:1.6;">
            <div style="margin-bottom:6px;">
              <strong>Recommended Activity:</strong> ${(cp.exerciseRecommendations && cp.exerciseRecommendations.activity) || 'Brisk Walking & Light Resistance Conditioning'}
            </div>
            <div style="margin-bottom:6px;">
              <strong>Cadence:</strong> ${(cp.exerciseRecommendations && cp.exerciseRecommendations.frequency) || '5 days per week'} · <strong>Duration:</strong> ${(cp.exerciseRecommendations && cp.exerciseRecommendations.duration) || '30–40 mins'}
            </div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:6px; background:#F8FAFB; padding:8px 10px; border-radius:4px; border:1px solid var(--border-light);">
              <strong>Clinical Precautions:</strong> ${(cp.exerciseRecommendations && cp.exerciseRecommendations.instructions) || 'Wear supportive shoes, maintain hydration, and stop if orthostatic symptoms appear.'}
            </div>
          </div>
        </div>
      </div>

      <!-- 7. Multidisciplinary Care Team & Responsibilities -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">👥 Multidisciplinary Care Team & Responsibilities</h3>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:12px;">
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Assigned Doctor (Lead)</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${doctorName}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Responsible Plan Owner</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${ownerName}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Assigned Clinical Nurse</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${nurseName}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Additional Care Team Members</div>
            <div style="font-size:12.5px; margin-top:2px; color:var(--text-secondary);">${additionalMembers}</div>
          </div>
        </div>
        <div style="font-size:12.5px; color:var(--text-secondary); background:#FFFFFF; border:1px solid var(--border-light); padding:10px 12px; border-radius:6px;">
          <strong>Documented Responsibilities:</strong> ${responsibilities}
        </div>
      </div>

      <!-- 8. Follow-up Planning -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">📅 Clinical Follow-up Schedule</h3>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:12px;">
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Follow-up Frequency</div>
            <div style="font-size:13px; font-weight:600;">${followUp.frequency || 'Monthly'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Next Scheduled Date</div>
            <div style="font-size:13px; font-weight:600;">${followUp.nextDate || cp.nextFollowUp || 'None'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Consultation Type</div>
            <div style="font-size:13px; font-weight:600;">${followUp.type || 'In-Person Consultation'}</div>
          </div>
        </div>
        <div style="margin-top:10px; font-size:12px; color:var(--text-secondary);">
          <strong>Encounter Instructions:</strong> ${followUp.instructions || 'Review biotelemetry readings and confirm medication compliance.'}
        </div>
      </div>

      <!-- 9. Previous Clinical Reviews -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3 style="font-size:15px; margin:0;">📝 Previous Clinical Reviews & Vitals History</h3>
          ${!isClosedOrCompleted ? `
            <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openReviewCarePlanModal('${cp.id}')">
              ${MedoraComponents.getIcon('plus')} Conduct Review
            </button>
          ` : ''}
        </div>
        ${Array.isArray(cp.reviews) && cp.reviews.length > 0 ? `
          <div style="display:flex; flex-direction:column; gap:12px;">
            ${cp.reviews.map(r => `
              <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <div>
                    <strong style="font-size:13px;">${r.date}</strong> · <span style="font-size:12px; color:var(--text-secondary);">Reviewer: ${r.reviewer}</span>
                  </div>
                  <div>
                    <span class="tag-chip" style="font-size:11px;">Adherence: ${r.adherence || 'High'}</span>
                    <span class="tag-chip" style="font-size:11px; margin-left:6px;">${r.protocolDecision || 'Continue Protocol'}</span>
                  </div>
                </div>
                ${r.vitals ? `
                  <div style="display:flex; gap:14px; font-size:11.5px; color:var(--text-secondary); margin-bottom:8px; font-family:monospace; background:#FFFFFF; padding:6px 10px; border-radius:4px; border:1px solid var(--border-light);">
                    ${r.vitals.bp ? `<span>BP: <strong>${r.vitals.bp}</strong></span>` : ''}
                    ${r.vitals.hr ? `<span>HR: <strong>${r.vitals.hr}</strong></span>` : ''}
                    ${r.vitals.weight ? `<span>Weight: <strong>${r.vitals.weight}</strong></span>` : ''}
                    ${r.vitals.bg ? `<span>BG: <strong>${r.vitals.bg}</strong></span>` : ''}
                    ${r.vitals.spo2 ? `<span>SpO2: <strong>${r.vitals.spo2}</strong></span>` : ''}
                  </div>
                ` : ''}
                <div style="font-size:12.5px; color:var(--text-primary); line-height:1.5;">
                  ${r.notes || r.patientProgress}
                </div>
                ${r.updatedGoals ? `
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
                    <em>Updated Targets: ${r.updatedGoals}</em>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : `
          <div style="text-align:center; padding:20px; color:var(--text-muted); font-size:12.5px;">
            No previous formal milestone reviews logged for this care plan.
          </div>
        `}
      </div>

      <!-- 10. Progress Notes & Audit History -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">📜 Progress Notes & Plan History</h3>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${Array.isArray(cp.progressNotes) && cp.progressNotes.length > 0 ? cp.progressNotes.map(n => `
            <div style="font-size:12.5px; border-left:3px solid var(--border-color); padding-left:12px;">
              <div style="font-size:11px; color:var(--text-muted);">${n.date} · <strong>${n.author}</strong></div>
              <div style="margin-top:2px; color:var(--text-primary);">${n.note}</div>
            </div>
          `).join('') : ''}
          ${Array.isArray(cp.history) ? cp.history.map(h => `
            <div style="font-size:12px; color:var(--text-muted); border-left:3px solid #CBD5E0; padding-left:12px;">
              ${h.date} — <strong>${h.event}</strong> (${h.author}): ${h.details}
            </div>
          `).join('') : ''}
        </div>
      </div>

      <!-- 11. Structured Plan Closure Audit (If Closed or Completed) -->
      ${cp.closureReason ? `
        <div class="card" style="padding: 16px 20px; background:#FFF5F5; border:1px solid #FEB2B2;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:13px; font-weight:700; color:#9B2C2C;">
                Care Plan Concluded & Archived on ${cp.closureDate || 'Today'}
              </div>
              <div style="font-size:12.5px; color:#742A2A; margin-top:4px;">
                <strong>Mandatory Closure Reason:</strong> ${cp.closureReason}
              </div>
              ${cp.closureNotes ? `
                <div style="font-size:12.5px; color:#742A2A; margin-top:4px;">
                  <strong>Final Clinical Discharge Summary:</strong> ${cp.closureNotes}
                </div>
              ` : ''}
              ${cp.goalAchievementSummary ? `
                <div style="font-size:12px; color:#742A2A; margin-top:4px;">
                  <strong>Goal Achievement Summary:</strong> ${cp.goalAchievementSummary}
                </div>
              ` : ''}
            </div>
            ${MedoraComponents.renderBadge(cp.status)}
          </div>
        </div>
      ` : ''}
    `;
  }

  // 4. CARE PROGRAM DETAILS SCREEN (COMPLETE OVERVIEW, GOALS, PATIENTS, TIMELINE, MILESTONES, REVIEWS, OUTCOMES)
  function renderCareProgramDetails(container, programId) {
    const prog = MedoraStore.getCareProgramById(programId);
    if (!prog) {
      container.innerHTML = `
        <div class="card" style="padding:40px; text-align:center;">
          <p>Care Program record not found.</p>
          <button class="btn btn-primary" onclick="CareManagementPage.backToList()">Return to Care Programs</button>
        </div>
      `;
      return;
    }

    const enrolled = Array.isArray(prog.enrolledPatientsData) ? prog.enrolledPatientsData.length : (prog.enrolledCount || 0);
    const onTrack = Array.isArray(prog.enrolledPatientsData) 
      ? prog.enrolledPatientsData.filter(p => p.status === 'On Track').length 
      : (prog.onTrackCount || 0);
    const needsRev = Array.isArray(prog.enrolledPatientsData) 
      ? prog.enrolledPatientsData.filter(p => p.status === 'Needs Review').length 
      : (prog.needsReviewCount || 0);

    const goalRate = enrolled > 0 ? Math.round((onTrack / enrolled) * 100) : 0;

    container.innerHTML = `
      <!-- Top Action Bar -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 20px; flex-wrap:wrap; gap:12px;">
        <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.backToList()" style="display:inline-flex; align-items:center; gap:6px;">
          ${MedoraComponents.getIcon('chevronLeft')} Back to Care Management
        </button>

        <div style="display:flex; align-items:center; gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openEditCareProgramModal('${prog.id}')">
            ${MedoraComponents.getIcon('fileText')} Edit Program
          </button>
          <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openEnrollPatientsModal('${prog.id}')">
            ${MedoraComponents.getIcon('plus')} Enroll Patients
          </button>
          <button class="btn btn-primary btn-sm" onclick="CareManagementPage.openReviewProgramModal('${prog.id}')">
            ${MedoraComponents.getIcon('check')} Review Program
          </button>
        </div>
      </div>

      <!-- Header Banner -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="font-size:11px; text-transform:uppercase; font-weight:700; color:var(--text-muted); letter-spacing:0.5px;">Institutional Disease Management Program</div>
            <h2 style="font-size:18px; margin:4px 0 6px 0;">${prog.name}</h2>
            <p style="font-size:13px; color:var(--text-secondary); margin:0; max-width:850px; line-height:1.5;">
              ${prog.description || 'Comprehensive clinical protocol establishing multidisciplinary treatment pathways, clinical surveillance milestones, and population outcomes.'}
            </p>
          </div>
          <div style="text-align:right;">
            ${MedoraComponents.renderBadge(prog.status || 'Active')}
            <div class="text-sub" style="margin-top:4px;">Program ID: <strong class="text-mono">${prog.id}</strong></div>
          </div>
        </div>
      </div>

      <!-- 1. Program Overview (Compact Inline Information) -->
      <div class="card" style="margin-bottom: 18px; padding: 16px 20px;">
        <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:10px;">Program Overview Specifications</div>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:14px; background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 16px;">
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Target Condition</div>
            <div style="font-size:13px; font-weight:600;">${prog.condition || 'Chronic Condition'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Program Duration</div>
            <div style="font-size:13px; font-weight:600;">${prog.duration || '12 Months'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Clinical Lead / Owner</div>
            <div style="font-size:13px; font-weight:600;">${prog.owner || prog.clinicalLead || 'Dr. Sarah Bennett, MD'}</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Total Enrolled Cohort</div>
            <div style="font-size:13px; font-weight:700; color:var(--text-primary);">${enrolled} Patients</div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Patients On Track</div>
            <div><span class="badge badge-mint">${onTrack} Patients</span></div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Patients Needing Review</div>
            <div><span class="badge badge-warning">${needsRev} Patients</span></div>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-muted);">Next Program Review</div>
            <div style="font-size:13px; font-weight:600;">${prog.nextReviewDate || '2026-12-15'}</div>
          </div>
        </div>
      </div>

      <!-- 2. Program Goals & Eligibility Criteria -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
          <div>
            <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:8px;">🎯 Clinical Goals & Expected Outcomes</div>
            <ul style="margin:0; padding-left:18px; font-size:12.5px; color:var(--text-secondary); line-height:1.6;">
              ${Array.isArray(prog.goals) && prog.goals.length > 0 ? prog.goals.map(g => `
                <li><strong>${g.goal}:</strong> ${g.targetOutcome}</li>
              `).join('') : `
                <li><strong>Glycemic & Biomarker Target:</strong> Achieve guideline HbA1c reduction across cohort.</li>
                <li><strong>Telemetry Adherence:</strong> Maintain > 80% patient biotelemetry transmission compliance.</li>
                <li><strong>Complication Avoidance:</strong> Zero avoidable 30-day inpatient readmissions.</li>
              `}
            </ul>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px;">
            <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:6px;">📋 Patient Eligibility Criteria</div>
            <div style="font-size:12.5px; color:var(--text-secondary); line-height:1.5;">
              ${prog.eligibility || 'Adult patients with documented primary diagnosis, ambulatory status, and capacity for remote device cellular telemetry participation.'}
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Enrolled Patients Table -->
      <div class="card" style="margin-bottom: 18px; padding: 0; overflow: hidden;">
        <div style="padding: 14px 18px; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center;">
          <h3 style="font-size:15px; margin:0;">👥 Enrolled Patient Cohort (${enrolled} Patients)</h3>
          <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openEnrollPatientsModal('${prog.id}')">
            ${MedoraComponents.getIcon('plus')} Enroll Additional Patients
          </button>
        </div>
        <div class="table-responsive">
          <table class="table" style="width:100%;">
            <thead>
              <tr>
                <th style="width:24%;">Patient Details</th>
                <th style="width:20%;">Associated Condition</th>
                <th style="width:18%;">Milestone Progress</th>
                <th style="width:12%;">Status</th>
                <th style="width:12%;">Next Review</th>
                <th style="width:14%; text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${Array.isArray(prog.enrolledPatientsData) && prog.enrolledPatientsData.length > 0 ? prog.enrolledPatientsData.map(p => `
                <tr>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(p.patientName, null, 28)}
                      <div>
                        <div class="semibold">${p.patientName}</div>
                        <div class="text-sub">${p.patientId} · <span style="font-family:monospace;">${p.mrn}</span></div>
                      </div>
                    </div>
                  </td>
                  <td><span class="tag-chip">${p.condition}</span></td>
                  <td>
                    <div style="display:flex; align-items:center; gap:6px;">
                      <div class="progress-bar-container" style="flex:1;">
                        <div class="progress-bar-fill mint" style="width:${p.progress || 0}%;"></div>
                      </div>
                      <span style="font-size:11px; font-weight:600; color:var(--mint-text);">${p.progress || 0}%</span>
                    </div>
                  </td>
                  <td>${MedoraComponents.renderBadge(p.status)}</td>
                  <td style="font-size:12px;">${p.nextReviewDate || 'Scheduled'}</td>
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${p.patientId}')" title="View Patient Profile">
                        Profile
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="CareManagementPage.openReviewPatientProgressModal('${prog.id}', '${p.patientId}')" title="Review Patient Progress">
                        Review
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">
                    No patients enrolled in this program cohort yet. Click <strong>Enroll Patients</strong> to enroll eligible candidates.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4. Assigned Multidisciplinary Care Team -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">👥 Assigned Care Team Leadership</h3>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Program Director / Owner</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${prog.owner || prog.clinicalLead || 'Dr. Sarah Bennett, MD'}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Assigned Physician(s)</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${prog.assignedDoctors || 'Dr. Sarah Bennett, MD'}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Assigned Clinical Nurse(s)</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${prog.assignedNurses || 'Brenda Moore, RN'}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Care Coordinator / Navigator</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${prog.careCoordinators || 'Angela Martin, MSW'}</div>
          </div>
        </div>
      </div>

      <!-- 5. Program Timeline & Milestone Phases -->
      <div class="card" style="margin-bottom: 18px; padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">⏱️ Program Chronological Timeline & Deliverables</h3>
        <div style="display:flex; flex-direction:column; gap:12px;">
          ${Array.isArray(prog.timeline) && prog.timeline.length > 0 ? prog.timeline.map((t, idx) => `
            <div style="display:flex; align-items:flex-start; gap:12px; font-size:12.5px;">
              <div style="width:24px; height:24px; border-radius:50%; background:${t.status === 'Completed' ? 'var(--mint-text)' : (t.status === 'In Progress' ? 'var(--primary-btn)' : '#CBD5E0')}; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:bold; flex-shrink:0;">
                ${idx + 1}
              </div>
              <div style="flex:1; background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 14px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <strong>${t.phase || t.name}</strong>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:11.5px; color:var(--text-muted);">${t.timeframe || t.targetDate || ''}</span>
                    ${MedoraComponents.renderBadge(t.status || 'Active')}
                  </div>
                </div>
                <div style="font-size:12px; color:var(--text-secondary); line-height:1.4;">
                  ${t.details || t.description || 'Clinical deliverable on track.'}
                </div>
              </div>
            </div>
          `).join('') : `
            <div style="color:var(--text-muted); font-size:12.5px;">Standard 4-quarter chronological timeline active.</div>
          `}
        </div>
      </div>

      <!-- 6. Program Outcomes & Cohort Metrics -->
      <div class="card" style="padding: 18px 20px;">
        <h3 style="font-size:15px; margin:0 0 12px 0;">📊 Program Outcomes & Cohort Metrics</h3>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:14px;">
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Total Enrolled Patients</div>
            <div style="font-size:15px; font-weight:700;">${enrolled}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Meeting Target Goals</div>
            <div style="font-size:15px; font-weight:700; color:var(--mint-text);">${onTrack}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Requiring Additional Review</div>
            <div style="font-size:15px; font-weight:700; color:#DD6B20;">${needsRev}</div>
          </div>
          <div style="background:#F8FAFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; color:var(--text-muted);">Goal Achievement Rate</div>
            <div style="font-size:15px; font-weight:700; color:var(--primary-btn);">${goalRate}%</div>
          </div>
        </div>
        <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; font-size:12.5px; color:var(--text-secondary); line-height:1.5;">
          <strong>Clinical Outcome Summary:</strong><br/>
          ${(prog.outcomes && prog.outcomes.clinicalNotes) || 'Active cohort surveillance continues with favorable biomarker response.'}
        </div>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        statusFilter = 'all';
        renderCarePlansList(container);
      };
    });

    const searchInput = container.querySelector('#cp-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) renderCarePlansList(currentContainer);
      };
    }

    const statusSelect = container.querySelector('#cp-status-filter');
    if (statusSelect && !statusSelect.disabled) {
      statusSelect.onchange = (e) => {
        statusFilter = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) renderCarePlansList(currentContainer);
      };
    }
  }

  function resetFilters() {
    searchTerm = '';
    statusFilter = 'all';
    const container = document.getElementById('page-content');
    if (container) renderCarePlansList(container);
  }

  // =========================================================================
  // 2. DEDICATED CREATE CARE PROGRAM FORM (SEPARATE FROM CARE PLAN FORM)
  // =========================================================================
  function openCreateCareProgramModal() {
    const allPrograms = MedoraStore.getCarePrograms();
    const nextNum = allPrograms.length + 1;
    const generatedId = 'CP-PROG-' + (nextNum < 10 ? '0' + nextNum : nextNum);
    const patients = MedoraStore.getPatients();
    const today = new Date().toISOString().split('T')[0];

    // Selected patient IDs set for enrollment
    let selectedPatientIds = new Set();

    const bodyHtml = `
      <form id="create-care-program-form" style="max-height: 74vh; overflow-y: auto; padding-right: 6px;">
        <!-- 1. Program Information -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            1. Program Information
          </div>
          <div style="display:grid; grid-template-columns: 140px 2fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Program ID</label>
              <input type="text" class="form-control" id="prog-form-id" value="${generatedId}" readonly style="background:#F1F4F3; font-family:monospace; font-weight:600;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Program Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="prog-form-name" placeholder="e.g. Stage 2 Hypertension Reduction & DASH Protocol" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Medical Condition <span class="required">*</span></label>
              <input type="text" class="form-control" id="prog-form-condition" placeholder="e.g. Essential Hypertension" required />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Program Description <span class="required">*</span></label>
            <textarea class="form-control" id="prog-form-desc" rows="2" placeholder="Clinical pathway scope, objectives, and institutional guidelines..." required>Institutional disease management pathway focusing on evidence-based pharmacotherapy titration, remote telemetry tracking, and lifestyle risk mitigation.</textarea>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Program Duration <span class="required">*</span></label>
              <select class="form-control" id="prog-form-duration" required>
                <option value="3 Months">3 Months</option>
                <option value="6 Months" selected>6 Months</option>
                <option value="12 Months">12 Months</option>
                <option value="18 Months">18 Months</option>
                <option value="24 Months">24 Months</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Start Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="prog-form-start-date" value="${today}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">End Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="prog-form-end-date" value="2027-05-28" required />
            </div>
          </div>
        </div>

        <!-- 2. Program Goals and Eligibility -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:700; color:var(--text-primary);">
              2. Program Goals and Eligibility
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-prog-goal" style="font-size:11.5px; padding:3px 8px;">
              ${MedoraComponents.getIcon('plus')} Add Clinical Goal
            </button>
          </div>

          <div id="prog-goals-container" style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;">
            <div class="prog-goal-row" style="display:grid; grid-template-columns: 1fr 1fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;">
              <input type="text" class="form-control prog-goal-name" placeholder="Clinical Goal Name" value="Cohort Mean Blood Pressure Reduction" required style="font-size:12px;" />
              <input type="text" class="form-control prog-goal-outcome" placeholder="Expected Outcome" value="Cohort average systolic BP < 130 mmHg" required style="font-size:12px;" />
              <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-prog-goal" style="color:var(--critical); width:28px; height:28px; padding:0;">✕</button>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Patient Eligibility Criteria <span class="required">*</span></label>
            <textarea class="form-control" id="prog-form-eligibility" rows="2" placeholder="Clinical enrollment inclusion & exclusion criteria..." required>Adult patients with verified stage 2 hypertension or diabetes, ambulatory status, and willingness to participate in cellular biotelemetry monitoring.</textarea>
          </div>
        </div>

        <!-- 3. Patient Enrollment (Multi-select, search, prevent duplicates) -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:700; color:var(--text-primary);">
              3. Patient Enrollment & Cohort Selection
            </div>
            <span style="font-size:12px; color:var(--text-secondary);" id="selected-patients-count-badge">
              0 Patients Selected
            </span>
          </div>

          <!-- Search Patients -->
          <div style="position:relative; margin-bottom:10px;">
            <span style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
              ${MedoraComponents.getIcon('search')}
            </span>
            <input type="text" class="form-control" id="prog-patient-search-input" 
                   placeholder="Search eligible patients by name, ID or MRN..." 
                   style="padding-left:32px; height:34px; font-size:12.5px;" />
          </div>

          <!-- Selected Patient Chips -->
          <div id="prog-selected-chips-container" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; min-height:28px;">
            <span style="font-size:11.5px; color:var(--text-muted); font-style:italic;">No patients selected yet. Check boxes below to enroll.</span>
          </div>

          <!-- Patient Checklist -->
          <div id="prog-patient-checklist" style="max-height:180px; overflow-y:auto; border:1px solid var(--border-light); border-radius:4px; background:#FFFFFF; padding:6px;">
            ${patients.map(p => {
              const mrn = p.mrn || ('MRN-' + p.id.replace('P-', ''));
              return `
                <label class="prog-patient-item" data-id="${p.id}" data-search="${p.name.toLowerCase()} ${p.id.toLowerCase()} ${mrn.toLowerCase()}" style="display:flex; align-items:center; justify-content:space-between; padding:6px 10px; border-bottom:1px solid var(--border-light); cursor:pointer; font-size:12.5px;">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" class="prog-patient-cb" value="${p.id}" style="width:16px; height:16px;" />
                    ${MedoraComponents.renderAvatar(p.name, null, 24)}
                    <div>
                      <strong>${p.name}</strong>
                      <span class="text-sub" style="font-size:11px; margin-left:4px;">${p.id} · ${mrn}</span>
                    </div>
                  </div>
                  <span class="tag-chip" style="font-size:11px;">${p.conditions ? p.conditions[0] : 'General'}</span>
                </label>
              `;
            }).join('')}
          </div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:6px;">
            💡 Additional patients can also be enrolled later from the Program Details page.
          </div>
        </div>

        <!-- 4. Care Team Assignment -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            4. Care Team Assignment
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Program Owner (Lead) <span class="required">*</span></label>
              <select class="form-control" id="prog-form-owner" required>
                <option value="Dr. Sarah Bennett, MD" selected>Dr. Sarah Bennett, MD (Internal Medicine Lead)</option>
                <option value="Dr. Gregory House, MD">Dr. Gregory House, MD (Cardiology Lead)</option>
                <option value="Dr. Katherine Lee, MD">Dr. Katherine Lee, MD (Nephrology Lead)</option>
                <option value="Dr. Eric Foreman, MD">Dr. Eric Foreman, MD (Neurology Lead)</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Assigned Doctor(s)</label>
              <input type="text" class="form-control" id="prog-form-docs" value="Dr. Sarah Bennett, MD, Dr. Gregory House, MD" placeholder="e.g. Dr. Sarah Bennett, MD" />
            </div>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Assigned Clinical Nurse(s) <span class="required">*</span></label>
              <select class="form-control" id="prog-form-nurses" required>
                <option value="Brenda Moore, RN" selected>Brenda Moore, RN (Head Clinical Nurse)</option>
                <option value="Michael Chang, BSN, RN">Michael Chang, BSN, RN (Floor Lead)</option>
                <option value="Sarah Jenkins, RN">Sarah Jenkins, RN (Cardiac Care Unit)</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Care Coordinator</label>
              <select class="form-control" id="prog-form-coordinator">
                <option value="Angela Martin, MSW" selected>Angela Martin, MSW (Complex Care Coordinator)</option>
                <option value="Robert Vance, LCSW">Robert Vance, LCSW (Post-Discharge Navigator)</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Additional Care Team Members</label>
            <input type="text" class="form-control" id="prog-form-team-members" value="Derek Thorne (RPM Specialist), Carla Gomez, MS, RD (Clinical Dietitian)" placeholder="e.g. Dietitian, Physical Therapist" />
          </div>
        </div>

        <!-- 5. Program Review Schedule -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            5. Program Review Schedule
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Review Frequency <span class="required">*</span></label>
              <select class="form-control" id="prog-form-rev-freq">
                <option value="Monthly" selected>Monthly</option>
                <option value="Every Two Months">Every Two Months</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Semi-Annually">Semi-Annually</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">First Review Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="prog-form-first-review" value="2026-12-15" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Next Formal Review <span class="required">*</span></label>
              <input type="date" class="form-control" id="prog-form-next-review" value="2026-12-15" required />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Monitoring Instructions</label>
            <textarea class="form-control" id="prog-form-monitoring-inst" rows="2" placeholder="Biotelemetry alert triage protocol, nurse call escalation thresholds...">Automated telemetry alerts generated for readings outside target parameters. Weekly nurse triage check-in.</textarea>
          </div>
        </div>

        <!-- 6. Program Milestones -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:700; color:var(--text-primary);">
              6. Program Milestones & Timeline Phases
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-prog-milestone" style="font-size:11.5px; padding:3px 8px;">
              ${MedoraComponents.getIcon('plus')} Add Milestone
            </button>
          </div>
          <div id="prog-milestones-container" style="display:flex; flex-direction:column; gap:8px;">
            <div class="prog-milestone-row" style="display:grid; grid-template-columns: 1.5fr 2fr 1fr 1.5fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;">
              <input type="text" class="form-control ms-name" placeholder="Phase / Milestone" value="Phase 1: Baseline Assessment" required style="font-size:12px;" />
              <input type="text" class="form-control ms-desc" placeholder="Deliverables" value="Diagnostic baseline & device deployment" required style="font-size:12px;" />
              <input type="date" class="form-control ms-date" value="2026-12-30" required style="font-size:11.5px;" />
              <input type="text" class="form-control ms-outcome" placeholder="Expected Outcome" value="100% telemetry activation" style="font-size:12px;" />
              <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-prog-ms" style="color:var(--critical); width:28px; height:28px; padding:0;">✕</button>
            </div>
            <div class="prog-milestone-row" style="display:grid; grid-template-columns: 1.5fr 2fr 1fr 1.5fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;">
              <input type="text" class="form-control ms-name" placeholder="Phase / Milestone" value="Phase 2: Protocol Optimization" required style="font-size:12px;" />
              <input type="text" class="form-control ms-desc" placeholder="Deliverables" value="Medication titration and nutrition consultation" required style="font-size:12px;" />
              <input type="date" class="form-control ms-date" value="2027-02-28" required style="font-size:11.5px;" />
              <input type="text" class="form-control ms-outcome" placeholder="Expected Outcome" value="Biomarker stabilization" style="font-size:12px;" />
              <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-prog-ms" style="color:var(--critical); width:28px; height:28px; padding:0;">✕</button>
            </div>
          </div>
        </div>

        <!-- 7. Program Status -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:0;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            7. Program Initial Status
          </div>
          <div style="display:flex; gap:20px;">
            <label style="display:flex; align-items:center; gap:6px; font-size:13px; cursor:pointer;">
              <input type="radio" name="prog-status-radio" value="Active" checked />
              <strong>Active</strong> (Deploy program immediately)
            </label>
            <label style="display:flex; align-items:center; gap:6px; font-size:13px; cursor:pointer;">
              <input type="radio" name="prog-status-radio" value="Draft" />
              <strong>Draft</strong> (Save protocol draft for institutional review)
            </label>
          </div>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Create Institutional Care Program',
      bodyHtml: bodyHtml,
      width: '850px',
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-create-prog">Create Care Program</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#create-care-program-form');
        const chipsContainer = overlay.querySelector('#prog-selected-chips-container');
        const countBadge = overlay.querySelector('#selected-patients-count-badge');
        const patientSearch = overlay.querySelector('#prog-patient-search-input');

        // Render selected patient chips
        function updateSelectedChips() {
          chipsContainer.innerHTML = '';
          if (selectedPatientIds.size === 0) {
            chipsContainer.innerHTML = '<span style="font-size:11.5px; color:var(--text-muted); font-style:italic;">No patients selected yet. Check boxes below to enroll.</span>';
            countBadge.textContent = '0 Patients Selected';
            return;
          }

          countBadge.textContent = `${selectedPatientIds.size} Patient${selectedPatientIds.size === 1 ? '' : 's'} Selected`;

          selectedPatientIds.forEach(pId => {
            const p = MedoraStore.getPatientById(pId);
            if (!p) return;
            const chip = document.createElement('span');
            chip.className = 'tag-chip';
            chip.style = 'display:inline-flex; align-items:center; gap:6px; padding:4px 8px; font-size:11.5px; background:#EDF2F7; border:1px solid #CBD5E0;';
            chip.innerHTML = `
              <strong>${p.name}</strong> (${p.id})
              <span class="remove-chip-btn" data-id="${p.id}" style="cursor:pointer; color:var(--critical); font-weight:bold; margin-left:2px;">✕</span>
            `;
            chipsContainer.appendChild(chip);

            chip.querySelector('.remove-chip-btn').onclick = (e) => {
              e.stopPropagation();
              selectedPatientIds.delete(p.id);
              const cb = overlay.querySelector(`.prog-patient-cb[value="${p.id}"]`);
              if (cb) cb.checked = false;
              updateSelectedChips();
            };
          });
        }

        // Checklist checkbox listener
        overlay.querySelectorAll('.prog-patient-cb').forEach(cb => {
          cb.onchange = () => {
            if (cb.checked) {
              selectedPatientIds.add(cb.value);
            } else {
              selectedPatientIds.delete(cb.value);
            }
            updateSelectedChips();
          };
        });

        // Search patients in checklist
        patientSearch.oninput = (e) => {
          const q = e.target.value.toLowerCase().trim();
          overlay.querySelectorAll('.prog-patient-item').forEach(item => {
            const searchData = item.getAttribute('data-search') || '';
            item.style.display = searchData.includes(q) ? 'flex' : 'none';
          });
        };

        // Add Goal Row
        overlay.querySelector('#btn-add-prog-goal').onclick = () => {
          const container = overlay.querySelector('#prog-goals-container');
          const row = document.createElement('div');
          row.className = 'prog-goal-row';
          row.style = 'display:grid; grid-template-columns: 1fr 1fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;';
          row.innerHTML = `
            <input type="text" class="form-control prog-goal-name" placeholder="Clinical Goal Name" required style="font-size:12px;" />
            <input type="text" class="form-control prog-goal-outcome" placeholder="Expected Outcome" required style="font-size:12px;" />
            <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-prog-goal" style="color:var(--critical); width:28px; height:28px; padding:0;">✕</button>
          `;
          container.appendChild(row);
          row.querySelector('.btn-remove-prog-goal').onclick = () => row.remove();
        };

        overlay.querySelectorAll('.btn-remove-prog-goal').forEach(btn => {
          btn.onclick = () => btn.closest('.prog-goal-row').remove();
        });

        // Add Milestone Row
        overlay.querySelector('#btn-add-prog-milestone').onclick = () => {
          const container = overlay.querySelector('#prog-milestones-container');
          const row = document.createElement('div');
          row.className = 'prog-milestone-row';
          row.style = 'display:grid; grid-template-columns: 1.5fr 2fr 1fr 1.5fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;';
          row.innerHTML = `
            <input type="text" class="form-control ms-name" placeholder="Phase / Milestone" required style="font-size:12px;" />
            <input type="text" class="form-control ms-desc" placeholder="Deliverables" required style="font-size:12px;" />
            <input type="date" class="form-control ms-date" value="2027-03-31" required style="font-size:11.5px;" />
            <input type="text" class="form-control ms-outcome" placeholder="Expected Outcome" style="font-size:12px;" />
            <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-prog-ms" style="color:var(--critical); width:28px; height:28px; padding:0;">✕</button>
          `;
          container.appendChild(row);
          row.querySelector('.btn-remove-prog-ms').onclick = () => row.remove();
        };

        overlay.querySelectorAll('.btn-remove-prog-ms').forEach(btn => {
          btn.onclick = () => btn.closest('.prog-milestone-row').remove();
        });

        // Submit form
        overlay.querySelector('#btn-submit-create-prog').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const progName = overlay.querySelector('#prog-form-name').value.trim();
          const condition = overlay.querySelector('#prog-form-condition').value.trim();
          const desc = overlay.querySelector('#prog-form-desc').value.trim();
          const duration = overlay.querySelector('#prog-form-duration').value;
          const startDate = overlay.querySelector('#prog-form-start-date').value;
          const endDate = overlay.querySelector('#prog-form-end-date').value;
          const eligibility = overlay.querySelector('#prog-form-eligibility').value.trim();

          const owner = overlay.querySelector('#prog-form-owner').value;
          const docs = overlay.querySelector('#prog-form-docs').value.trim();
          const nurses = overlay.querySelector('#prog-form-nurses').value;
          const coordinator = overlay.querySelector('#prog-form-coordinator').value;
          const teamMembers = overlay.querySelector('#prog-form-team-members').value.trim();

          const revFreq = overlay.querySelector('#prog-form-rev-freq').value;
          const firstReview = overlay.querySelector('#prog-form-first-review').value;
          const nextReview = overlay.querySelector('#prog-form-next-review').value;
          const monitoringInst = overlay.querySelector('#prog-form-monitoring-inst').value.trim();

          const statusRadio = overlay.querySelector('input[name="prog-status-radio"]:checked');
          const status = statusRadio ? statusRadio.value : 'Active';

          // Goals
          const goals = [];
          overlay.querySelectorAll('.prog-goal-row').forEach(row => {
            const gName = row.querySelector('.prog-goal-name').value.trim();
            const gOutcome = row.querySelector('.prog-goal-outcome').value.trim();
            if (gName) goals.push({ goal: gName, targetOutcome: gOutcome });
          });

          // Milestones & Timeline
          const timeline = [];
          overlay.querySelectorAll('.prog-milestone-row').forEach(row => {
            const name = row.querySelector('.ms-name').value.trim();
            const desc = row.querySelector('.ms-desc').value.trim();
            const date = row.querySelector('.ms-date').value;
            const outcome = row.querySelector('.ms-outcome').value.trim();
            if (name) {
              timeline.push({
                phase: name,
                timeframe: date,
                status: 'Upcoming',
                details: `${desc}. Target outcome: ${outcome}`
              });
            }
          });

          // Enrolled Patients Data constructed from actual selections
          const enrolledPatientsData = [];
          selectedPatientIds.forEach(pId => {
            const p = MedoraStore.getPatientById(pId);
            if (p) {
              enrolledPatientsData.push({
                patientId: p.id,
                patientName: p.name,
                mrn: p.mrn || ('MRN-' + p.id.replace('P-', '')),
                condition: p.conditions ? p.conditions[0] : condition,
                progress: 0,
                status: 'On Track',
                nextReviewDate: firstReview
              });
            }
          });

          const newProg = {
            id: generatedId,
            name: progName,
            condition: condition,
            duration: duration,
            startDate: startDate,
            endDate: endDate,
            description: desc,
            eligibility: eligibility,
            owner: owner,
            clinicalLead: owner,
            assignedDoctors: docs,
            assignedNurses: nurses,
            careCoordinators: coordinator,
            teamMembers: teamMembers,
            reviewFrequency: revFreq,
            firstReviewDate: firstReview,
            nextReviewDate: nextReview,
            monitoringInstructions: monitoringInst,
            status: status,
            goals: goals,
            timeline: timeline,
            enrolledPatientsData: enrolledPatientsData,
            enrolledCount: enrolledPatientsData.length,
            onTrackCount: enrolledPatientsData.length, // Initial status is On Track
            needsReviewCount: 0,
            outcomes: {
              totalEnrolled: enrolledPatientsData.length,
              meetingGoals: enrolledPatientsData.length,
              requiringReview: 0,
              goalAchievementRate: enrolledPatientsData.length > 0 ? 100 : 0,
              clinicalNotes: `Initial cohort of ${enrolledPatientsData.length} patient(s) enrolled into ${progName}. Protocol surveillance initiated.`
            }
          };

          MedoraStore.addCareProgram(newProg);
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Care Program ${newProg.id} successfully created with ${enrolledPatientsData.length} enrolled patient(s).`, 'success');

          // Switch to Care Programs tab and display
          currentTab = 'programs';
          const pageContent = document.getElementById('page-content');
          if (pageContent) renderCarePlansList(pageContent);
        };
      }
    });
  }

  // =========================================================================
  // ENROLL PATIENTS MODAL (FROM PROGRAM DETAILS)
  // =========================================================================
  function openEnrollPatientsModal(programId) {
    const prog = MedoraStore.getCareProgramById(programId);
    if (!prog) return;

    const allPatients = MedoraStore.getPatients();
    const existingIds = new Set((prog.enrolledPatientsData || []).map(p => p.patientId));

    // Filter available patients (prevent duplicates)
    const availablePatients = allPatients.filter(p => !existingIds.has(p.id));

    let selectedNewIds = new Set();

    const bodyHtml = `
      <form id="enroll-patients-form">
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; margin-bottom:12px;">
          <div style="font-size:13px; font-weight:700;">Enroll Patients into: ${prog.name} (${prog.id})</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Target Condition: <strong>${prog.condition}</strong> · Currently Enrolled: <strong>${existingIds.size}</strong> patients
          </div>
        </div>

        ${availablePatients.length === 0 ? `
          <div style="text-align:center; padding:30px; color:var(--text-muted); font-size:13px;">
            All facility patients are already enrolled in this care program.
          </div>
        ` : `
          <!-- Search -->
          <div style="position:relative; margin-bottom:10px;">
            <span style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
              ${MedoraComponents.getIcon('search')}
            </span>
            <input type="text" class="form-control" id="enroll-modal-search" 
                   placeholder="Search eligible candidates by name, ID, or condition..." 
                   style="padding-left:32px; height:34px; font-size:12.5px;" />
          </div>

          <div style="max-height:220px; overflow-y:auto; border:1px solid var(--border-light); border-radius:4px; background:#FFFFFF; padding:6px; margin-bottom:10px;">
            ${availablePatients.map(p => {
              const mrn = p.mrn || ('MRN-' + p.id.replace('P-', ''));
              return `
                <label class="enroll-candidate-item" data-search="${p.name.toLowerCase()} ${p.id.toLowerCase()} ${mrn.toLowerCase()}" style="display:flex; align-items:center; justify-content:space-between; padding:8px 10px; border-bottom:1px solid var(--border-light); cursor:pointer; font-size:12.5px;">
                  <div style="display:flex; align-items:center; gap:10px;">
                    <input type="checkbox" class="enroll-cb" value="${p.id}" style="width:16px; height:16px;" />
                    ${MedoraComponents.renderAvatar(p.name, null, 26)}
                    <div>
                      <strong>${p.name}</strong>
                      <div class="text-sub" style="font-size:11px;">${p.id} · ${mrn}</div>
                    </div>
                  </div>
                  <span class="tag-chip">${p.conditions ? p.conditions[0] : 'General'}</span>
                </label>
              `;
            }).join('')}
          </div>
          <div style="font-size:12px; color:var(--text-secondary);" id="enroll-modal-selected-count">
            0 patients selected for enrollment.
          </div>
        `}
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Enroll Patients into Care Program',
      bodyHtml: bodyHtml,
      width: '600px',
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-enroll" ${availablePatients.length === 0 ? 'disabled' : ''}>Enroll Selected Patients</button>
      `,
      onRender: (overlay) => {
        const searchInput = overlay.querySelector('#enroll-modal-search');
        const countDisplay = overlay.querySelector('#enroll-modal-selected-count');

        if (searchInput) {
          searchInput.oninput = (e) => {
            const q = e.target.value.toLowerCase().trim();
            overlay.querySelectorAll('.enroll-candidate-item').forEach(item => {
              const text = item.getAttribute('data-search') || '';
              item.style.display = text.includes(q) ? 'flex' : 'none';
            });
          };
        }

        overlay.querySelectorAll('.enroll-cb').forEach(cb => {
          cb.onchange = () => {
            if (cb.checked) {
              selectedNewIds.add(cb.value);
            } else {
              selectedNewIds.delete(cb.value);
            }
            if (countDisplay) {
              countDisplay.textContent = `${selectedNewIds.size} patient${selectedNewIds.size === 1 ? '' : 's'} selected for enrollment.`;
            }
          };
        });

        overlay.querySelector('#btn-confirm-enroll').onclick = () => {
          if (selectedNewIds.size === 0) {
            MedoraComponents.showToast('Please select at least one patient to enroll.', 'warning');
            return;
          }

          const newPatientsList = [];
          selectedNewIds.forEach(pId => {
            const p = MedoraStore.getPatientById(pId);
            if (p) {
              newPatientsList.push({
                patientId: p.id,
                patientName: p.name,
                mrn: p.mrn || ('MRN-' + p.id.replace('P-', '')),
                condition: p.conditions ? p.conditions[0] : prog.condition,
                progress: 0,
                status: 'On Track',
                nextReviewDate: prog.nextReviewDate || '2026-12-15'
              });
            }
          });

          const added = MedoraStore.enrollPatientsInProgram(prog.id, newPatientsList);
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Enrolled ${added} patient(s) into ${prog.name}.`, 'success');

          const pageContent = document.getElementById('page-content');
          if (pageContent) renderCareProgramDetails(pageContent, prog.id);
        };
      }
    });
  }

  // =========================================================================
  // EDIT CARE PROGRAM MODAL
  // =========================================================================
  function openEditCareProgramModal(programId) {
    const prog = MedoraStore.getCareProgramById(programId);
    if (!prog) return;

    const bodyHtml = `
      <form id="edit-program-form">
        <div class="form-group">
          <label class="form-label">Program Name <span class="required">*</span></label>
          <input type="text" class="form-control" id="edit-prog-name" value="${prog.name}" required />
        </div>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Target Medical Condition <span class="required">*</span></label>
            <input type="text" class="form-control" id="edit-prog-condition" value="${prog.condition}" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Duration</label>
            <input type="text" class="form-control" id="edit-prog-duration" value="${prog.duration || '12 Months'}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Program Description</label>
          <textarea class="form-control" id="edit-prog-desc" rows="2">${prog.description || ''}</textarea>
        </div>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Program Owner</label>
            <input type="text" class="form-control" id="edit-prog-owner" value="${prog.owner || prog.clinicalLead || 'Dr. Sarah Bennett, MD'}" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Status</label>
            <select class="form-control" id="edit-prog-status">
              <option value="Active" ${prog.status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Under Review" ${prog.status === 'Under Review' ? 'selected' : ''}>Under Review</option>
              <option value="Completed" ${prog.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Draft" ${prog.status === 'Draft' ? 'selected' : ''}>Draft</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Next Program Review Date</label>
          <input type="date" class="form-control" id="edit-prog-next-date" value="${prog.nextReviewDate || '2026-12-15'}" required />
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: `Edit Care Program — ${prog.id}`,
      bodyHtml: bodyHtml,
      width: '600px',
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-edit-prog">Save Changes</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#edit-program-form');
        overlay.querySelector('#btn-save-edit-prog').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const updates = {
            name: overlay.querySelector('#edit-prog-name').value.trim(),
            condition: overlay.querySelector('#edit-prog-condition').value.trim(),
            duration: overlay.querySelector('#edit-prog-duration').value.trim(),
            description: overlay.querySelector('#edit-prog-desc').value.trim(),
            owner: overlay.querySelector('#edit-prog-owner').value.trim(),
            clinicalLead: overlay.querySelector('#edit-prog-owner').value.trim(),
            status: overlay.querySelector('#edit-prog-status').value,
            nextReviewDate: overlay.querySelector('#edit-prog-next-date').value
          };

          MedoraStore.updateCareProgram(prog.id, updates);
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Care program ${prog.id} successfully updated.`, 'success');

          const pageContent = document.getElementById('page-content');
          if (pageContent) renderCareProgramDetails(pageContent, prog.id);
        };
      }
    });
  }

  // =========================================================================
  // REVIEW PATIENT PROGRESS IN PROGRAM MODAL
  // =========================================================================
  function openReviewPatientProgressModal(programId, patientId) {
    const prog = MedoraStore.getCareProgramById(programId);
    if (!prog) return;

    const patientRecord = (prog.enrolledPatientsData || []).find(p => p.patientId === patientId);
    if (!patientRecord) return;

    const bodyHtml = `
      <form id="review-patient-prog-form">
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; margin-bottom:12px;">
          <div style="font-size:13px; font-weight:700;">Reviewing Cohort Member: ${patientRecord.patientName} (${patientRecord.patientId})</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Program: <strong>${prog.name}</strong> · Condition: <strong>${patientRecord.condition}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Milestone Progress (%)</label>
            <input type="number" class="form-control" id="pt-prog-progress" min="0" max="100" value="${patientRecord.progress || 0}" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Cohort Status</label>
            <select class="form-control" id="pt-prog-status">
              <option value="On Track" ${patientRecord.status === 'On Track' ? 'selected' : ''}>On Track</option>
              <option value="Needs Review" ${patientRecord.status === 'Needs Review' ? 'selected' : ''}>Needs Review</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Next Scheduled Review Date</label>
          <input type="date" class="form-control" id="pt-prog-next-date" value="${patientRecord.nextReviewDate || '2026-12-15'}" required />
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Clinical Progress Notes</label>
          <textarea class="form-control" id="pt-prog-notes" rows="3" placeholder="Document patient progress, telemetry adherence, and medication response...">Patient continues adherence with scheduled protocol deliverables.</textarea>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: `Review Patient Progress — ${patientRecord.patientName}`,
      bodyHtml: bodyHtml,
      width: '560px',
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-pt-progress">Update Progress</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#review-patient-prog-form');
        overlay.querySelector('#btn-save-pt-progress').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          patientRecord.progress = Number(overlay.querySelector('#pt-prog-progress').value);
          patientRecord.status = overlay.querySelector('#pt-prog-status').value;
          patientRecord.nextReviewDate = overlay.querySelector('#pt-prog-next-date').value;

          // Recalculate program cohort counts
          prog.onTrackCount = prog.enrolledPatientsData.filter(p => p.status === 'On Track').length;
          prog.needsReviewCount = prog.enrolledPatientsData.filter(p => p.status === 'Needs Review').length;
          if (prog.outcomes) {
            prog.outcomes.meetingGoals = prog.onTrackCount;
            prog.outcomes.requiringReview = prog.needsReviewCount;
            prog.outcomes.goalAchievementRate = prog.enrolledPatientsData.length > 0 
              ? Math.round((prog.onTrackCount / prog.enrolledPatientsData.length) * 100) 
              : 0;
          }

          MedoraStore.updateCareProgram(prog.id, {
            enrolledPatientsData: prog.enrolledPatientsData,
            onTrackCount: prog.onTrackCount,
            needsReviewCount: prog.needsReviewCount,
            outcomes: prog.outcomes
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Progress updated for ${patientRecord.patientName}.`, 'success');

          const pageContent = document.getElementById('page-content');
          if (pageContent) renderCareProgramDetails(pageContent, prog.id);
        };
      }
    });
  }

  // =========================================================================
  // REVIEW CARE PROGRAM MODAL
  // =========================================================================
  function openReviewProgramModal(programId) {
    const prog = MedoraStore.getCareProgramById(programId);
    if (!prog) return;

    MedoraComponents.openModal({
      title: `Review Program Outcomes — ${prog.name}`,
      width: '600px',
      bodyHtml: `
        <form id="review-program-form">
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12.5px;">
            Program: <strong>${prog.name}</strong> (${prog.id}) · Duration: <strong>${prog.duration || '12 Months'}</strong>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Program Status</label>
              <select class="form-control" id="review-prog-status">
                <option value="Active" ${prog.status === 'Active' ? 'selected' : ''}>Active</option>
                <option value="Under Review" ${prog.status === 'Under Review' ? 'selected' : ''}>Under Review</option>
                <option value="Completed" ${prog.status === 'Completed' ? 'selected' : ''}>Completed</option>
                <option value="Draft" ${prog.status === 'Draft' ? 'selected' : ''}>Draft</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Next Program Review Date</label>
              <input type="date" class="form-control" id="review-prog-next-date" value="${prog.nextReviewDate || '2026-12-15'}" required />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Clinical Outcome Notes & Cohort Observations <span class="required">*</span></label>
            <textarea class="form-control" id="review-prog-notes" rows="4" placeholder="Detailed efficacy notes..." required>${prog.outcomes && prog.outcomes.clinicalNotes ? prog.outcomes.clinicalNotes : 'Cohort demonstrates favorable adherence with zero 30-day cardiovascular readmissions.'}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-prog-review">Save Program Review</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#review-program-form');
        overlay.querySelector('#btn-save-prog-review').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const status = overlay.querySelector('#review-prog-status').value;
          const nextDate = overlay.querySelector('#review-prog-next-date').value;
          const notes = overlay.querySelector('#review-prog-notes').value.trim();

          MedoraStore.reviewCareProgram(prog.id, {
            status: status,
            nextReviewDate: nextDate,
            notes: notes
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Program review logged for ${prog.name}.`, 'success');

          const pageContent = document.getElementById('page-content');
          if (pageContent) {
            if (currentViewingProgramId === prog.id) {
              renderCareProgramDetails(pageContent, prog.id);
            } else {
              renderCarePlansList(pageContent);
            }
          }
        };
      }
    });
  }

  // =========================================================================
  // COMPLETE CREATE & EDIT CARE PLAN MODAL (INDIVIDUAL PATIENT CARE PLANS)
  // =========================================================================
  function openCreateCarePlanModal(preselectedPatientId = null) {
    openCarePlanFormModal(null, preselectedPatientId);
  }

  function openEditCarePlanModal(planId) {
    const cp = MedoraStore.getCarePlanById(planId);
    if (!cp) {
      MedoraComponents.showToast('Care Plan not found.', 'error');
      return;
    }
    if (cp.status === 'Completed' || cp.status === 'Closed') {
      MedoraComponents.showToast('Cannot edit a closed or completed care plan.', 'error');
      return;
    }
    openCarePlanFormModal(cp, cp.patientId);
  }

  function openCarePlanFormModal(existingPlan = null, preselectedPatientId = null) {
    const isEdit = Boolean(existingPlan);
    const patients = MedoraStore.getPatients();
    let initialPatient = null;

    if (isEdit) {
      initialPatient = MedoraStore.getPatientById(existingPlan.patientId) || patients[0];
    } else if (preselectedPatientId) {
      initialPatient = MedoraStore.getPatientById(preselectedPatientId) || patients[0];
    } else {
      initialPatient = patients[0];
    }

    const initialGoals = isEdit && Array.isArray(existingPlan.goals) ? existingPlan.goals : [
      { id: 'G-1', goal: 'Glycemic Target HbA1c < 7.0%', targetOutcome: 'HbA1c ≤ 6.8%', targetDate: '2026-12-15', status: 'In Progress' },
      { id: 'G-2', goal: 'Blood Pressure Target < 130/80 mmHg', targetOutcome: 'Mean systolic BP < 128 mmHg', targetDate: '2026-12-01', status: 'In Progress' }
    ];

    const initialActivities = isEdit && existingPlan.treatmentPlan && Array.isArray(existingPlan.treatmentPlan.activities) 
      ? existingPlan.treatmentPlan.activities 
      : ['Self-monitoring blood glucose pre-breakfast and 2h post-dinner', 'Cellular blood pressure cuff transmission 3x/week'];

    const initialMeds = isEdit && Array.isArray(existingPlan.medicationPlan) ? existingPlan.medicationPlan : [
      { name: 'Metformin HCl', dosage: '1000 mg', frequency: 'Twice daily with meals', duration: 'Ongoing', instructions: 'Take with food' }
    ];

    const bodyHtml = `
      <form id="complete-care-plan-form" style="max-height: 72vh; overflow-y: auto; padding-right: 6px;">
        <!-- Section 1: Basic Information -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            1. Basic Information & Patient Selection
          </div>
          <div style="display:grid; grid-template-columns: 2fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Select Patient <span class="required">*</span></label>
              <select class="form-control" id="cp-form-patient-select" required ${isEdit ? 'disabled' : ''}>
                ${patients.map(p => `
                  <option value="${p.id}" ${p.id === initialPatient.id ? 'selected' : ''}>
                    ${p.name} (${p.id} · ${p.mrn || 'MRN-' + p.id.replace('P-','')})
                  </option>
                `).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient ID</label>
              <input type="text" class="form-control" id="cp-form-patient-id" value="${initialPatient.id}" readonly style="background:#F1F4F3; font-family:monospace;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">MRN</label>
              <input type="text" class="form-control" id="cp-form-mrn" value="${initialPatient.mrn || 'MRN-' + initialPatient.id.replace('P-','')}" readonly style="background:#F1F4F3; font-family:monospace;" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Associated Medical Condition <span class="required">*</span></label>
              <input type="text" class="form-control" id="cp-form-condition" 
                     value="${isEdit ? existingPlan.condition : (initialPatient.conditions ? initialPatient.conditions.join(', ') : 'Type 2 Diabetes & HTN')}" 
                     placeholder="e.g. Type 2 Diabetes & Hypertension" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Care Plan Title <span class="required">*</span></label>
              <input type="text" class="form-control" id="cp-form-title" 
                     value="${isEdit ? existingPlan.title : 'Comprehensive ' + (initialPatient.conditions ? initialPatient.conditions[0] : 'Chronic') + ' Management Plan'}" 
                     placeholder="e.g. Comprehensive Diabetes & Cardio-Renal Risk Reduction" required />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Care Plan Description <span class="required">*</span></label>
            <textarea class="form-control" id="cp-form-desc" rows="2" placeholder="Detailed clinical rationale and multidisciplinary scope..." required>${isEdit ? (existingPlan.description || '') : 'Longitudinal multidisciplinary chronic care plan focusing on clinical target stabilization, proactive biotelemetry surveillance, and complication prevention.'}</textarea>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Start Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="cp-form-start-date" value="${isEdit ? existingPlan.startDate : new Date().toISOString().split('T')[0]}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Expected Completion Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="cp-form-completion-date" value="${isEdit ? (existingPlan.expectedCompletionDate || '2027-01-15') : '2027-01-15'}" required />
            </div>
          </div>
        </div>

        <!-- Section 2: Define Goals -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:700; color:var(--text-primary);">
              2. Define Clinical Goals & Measurable Targets
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-goal-row" style="font-size:11.5px; padding:3px 8px;">
              ${MedoraComponents.getIcon('plus')} Add Goal
            </button>
          </div>
          <div id="cp-goals-container" style="display:flex; flex-direction:column; gap:8px;">
            ${initialGoals.map((g, idx) => `
              <div class="goal-item-row" style="display:grid; grid-template-columns: 2fr 2fr 1fr 1fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;">
                <input type="text" class="form-control goal-text" placeholder="Clinical Goal" value="${g.goal || ''}" required style="font-size:12px;" />
                <input type="text" class="form-control goal-target" placeholder="Target Outcome" value="${g.targetOutcome || ''}" required style="font-size:12px;" />
                <input type="date" class="form-control goal-date" value="${g.targetDate || '2026-12-15'}" required style="font-size:11.5px;" />
                <select class="form-control goal-status" style="font-size:11.5px;">
                  <option value="In Progress" ${g.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Achieved" ${g.status === 'Achieved' ? 'selected' : ''}>Achieved</option>
                  <option value="Pending Review" ${g.status === 'Pending Review' ? 'selected' : ''}>Pending Review</option>
                  <option value="Deferred" ${g.status === 'Deferred' ? 'selected' : ''}>Deferred</option>
                </select>
                <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-goal" title="Remove Goal" style="width:28px; height:28px; padding:0; color:var(--critical);">
                  ✕
                </button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Section 3: Treatment Plan -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            3. Treatment Plan & Monitoring Modalities
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Treatment Description <span class="required">*</span></label>
            <textarea class="form-control" id="cp-form-treat-desc" rows="2" placeholder="Clinical treatment protocol overview..." required>${isEdit && existingPlan.treatmentPlan ? existingPlan.treatmentPlan.description : 'Comprehensive medical therapy and cellular biotelemetry surveillance protocol.'}</textarea>
          </div>

          <div style="margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <label class="form-label" style="margin-bottom:0;">Required Treatment Activities</label>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-add-activity-row" style="font-size:11px; padding:2px 6px;">
                ${MedoraComponents.getIcon('plus')} Add Activity
              </button>
            </div>
            <div id="cp-activities-container" style="display:flex; flex-direction:column; gap:6px;">
              ${initialActivities.map(act => `
                <div class="activity-item-row" style="display:flex; gap:6px; align-items:center;">
                  <input type="text" class="form-control activity-text" value="${act}" placeholder="Activity requirement..." required style="font-size:12px;" />
                  <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-activity" style="color:var(--critical); width:28px; height:28px; flex-shrink:0;">✕</button>
                </div>
              `).join('')}
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Monitoring Activities</label>
              <input type="text" class="form-control" id="cp-form-monitoring" value="${isEdit && existingPlan.treatmentPlan ? (existingPlan.treatmentPlan.monitoring || '') : 'Continuous Glucose Monitor (CGM) & Cellular BP Cuff'}" placeholder="e.g. Dexcom G7 CGM & BP Cuff" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Treatment Frequency</label>
              <input type="text" class="form-control" id="cp-form-treat-freq" value="${isEdit && existingPlan.treatmentPlan ? (existingPlan.treatmentPlan.frequency || '') : 'Bi-weekly telemonitoring nurse triage'}" placeholder="e.g. Bi-weekly review" />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Additional Instructions & Warning Thresholds</label>
            <textarea class="form-control" id="cp-form-treat-instructions" rows="2" placeholder="Escalation instructions if vitals breach limits...">${isEdit && existingPlan.treatmentPlan ? (existingPlan.treatmentPlan.instructions || '') : 'Contact primary clinic if fasting capillary glucose > 250 mg/dL or home systolic BP > 160 mmHg.'}</textarea>
          </div>
        </div>

        <!-- Section 4: Medication Plan -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:700; color:var(--text-primary);">
              4. Medication Plan
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-import-patient-meds" style="font-size:11px; padding:3px 8px;">
                Import Patient Prescriptions
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-add-med-row" style="font-size:11px; padding:3px 8px;">
                ${MedoraComponents.getIcon('plus')} Add Medication
              </button>
            </div>
          </div>
          <div id="cp-meds-container" style="display:flex; flex-direction:column; gap:8px;">
            ${initialMeds.map(m => `
              <div class="med-item-row" style="display:grid; grid-template-columns: 2fr 1fr 1.5fr 1fr 2fr 28px; gap:6px; align-items:center; background:#FFFFFF; padding:6px; border:1px solid var(--border-light); border-radius:4px;">
                <input type="text" class="form-control med-name" placeholder="Medication" value="${m.name || ''}" required style="font-size:12px;" />
                <input type="text" class="form-control med-dosage" placeholder="Dosage" value="${m.dosage || ''}" required style="font-size:12px;" />
                <input type="text" class="form-control med-freq" placeholder="Frequency" value="${m.frequency || ''}" required style="font-size:12px;" />
                <input type="text" class="form-control med-dur" placeholder="Duration" value="${m.duration || ''}" required style="font-size:12px;" />
                <input type="text" class="form-control med-inst" placeholder="Instructions" value="${m.instructions || ''}" style="font-size:12px;" />
                <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-med" style="color:var(--critical); width:26px; height:26px; padding:0;">✕</button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Section 5: Diet Recommendations -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            5. Diet Recommendations
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recommended Diet</label>
              <select class="form-control" id="cp-form-diet-select">
                <option value="Mediterranean / Low-Glycemic Index Dietary Pattern" ${isEdit && existingPlan.dietRecommendations && existingPlan.dietRecommendations.diet.includes('Mediterranean') ? 'selected' : ''}>Mediterranean / Low-Glycemic Index</option>
                <option value="DASH Diet (Dietary Approaches to Stop Hypertension)" ${isEdit && existingPlan.dietRecommendations && existingPlan.dietRecommendations.diet.includes('DASH') ? 'selected' : ''}>DASH Diet (Hypertension)</option>
                <option value="Renal Protective Low-Protein / Low-Sodium Diet" ${isEdit && existingPlan.dietRecommendations && existingPlan.dietRecommendations.diet.includes('Renal') ? 'selected' : ''}>Renal Protective / Low Potassium</option>
                <option value="Low-Sodium Cardiac Diet (Fluid Restricted)" ${isEdit && existingPlan.dietRecommendations && existingPlan.dietRecommendations.diet.includes('Low-Sodium') ? 'selected' : ''}>Low Sodium Cardiac (< 2g/day)</option>
                <option value="Balanced Nutrient-Dense Maintenance Diet" ${isEdit && existingPlan.dietRecommendations && existingPlan.dietRecommendations.diet.includes('Balanced') ? 'selected' : ''}>Balanced Nutrient-Dense Maintenance</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Dietary Restrictions</label>
              <input type="text" class="form-control" id="cp-form-diet-restrictions" value="${isEdit && existingPlan.dietRecommendations ? (existingPlan.dietRecommendations.restrictions || '') : 'Sodium < 2000 mg/day, refined sugars < 25 g/day, limit saturated fat'}" placeholder="e.g. Sodium < 2000mg/day" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Additional Dietary Instructions</label>
            <textarea class="form-control" id="cp-form-diet-inst" rows="2" placeholder="Nutritional counseling specifics...">${isEdit && existingPlan.dietRecommendations ? (existingPlan.dietRecommendations.instructions || '') : 'Emphasize high soluble fiber, lean poultry, fresh vegetables, and portion-controlled complex carbohydrates.'}</textarea>
          </div>
        </div>

        <!-- Section 6: Exercise Recommendations -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            6. Exercise Recommendations
          </div>
          <div style="display:grid; grid-template-columns: 2fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recommended Physical Activity</label>
              <input type="text" class="form-control" id="cp-form-exercise-act" value="${isEdit && existingPlan.exerciseRecommendations ? (existingPlan.exerciseRecommendations.activity || '') : 'Brisk Walking & Light Resistance Conditioning'}" placeholder="e.g. Brisk Walking" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Frequency</label>
              <input type="text" class="form-control" id="cp-form-exercise-freq" value="${isEdit && existingPlan.exerciseRecommendations ? (existingPlan.exerciseRecommendations.frequency || '') : '5 sessions per week'}" placeholder="e.g. 5 days/week" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Duration</label>
              <input type="text" class="form-control" id="cp-form-exercise-dur" value="${isEdit && existingPlan.exerciseRecommendations ? (existingPlan.exerciseRecommendations.duration || '') : '30–40 minutes/session'}" placeholder="e.g. 30 mins" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Exercise Precautions & Instructions</label>
            <textarea class="form-control" id="cp-form-exercise-inst" rows="2" placeholder="Safety guidelines...">${isEdit && existingPlan.exerciseRecommendations ? (existingPlan.exerciseRecommendations.instructions || '') : 'Wear protective supportive diabetic footwear. Check feet pre- and post-exercise for abrasions.'}</textarea>
          </div>
        </div>

        <!-- Section 7: Follow-up Planning -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            7. Follow-up Planning
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Follow-up Frequency <span class="required">*</span></label>
              <select class="form-control" id="cp-form-followup-freq">
                <option value="Weekly" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.frequency === 'Weekly' ? 'selected' : ''}>Weekly</option>
                <option value="Every Two Weeks" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.frequency === 'Every Two Weeks' ? 'selected' : ''}>Every Two Weeks</option>
                <option value="Monthly" ${(!isEdit || (existingPlan.followUpPlanning && existingPlan.followUpPlanning.frequency === 'Monthly')) ? 'selected' : ''}>Monthly</option>
                <option value="Quarterly" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.frequency === 'Quarterly' ? 'selected' : ''}>Quarterly</option>
                <option value="Custom" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.frequency === 'Custom' ? 'selected' : ''}>Custom</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Next Follow-up Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="cp-form-next-followup-date" value="${isEdit ? (existingPlan.nextFollowUp || '2026-12-05') : '2026-12-05'}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Follow-up Type <span class="required">*</span></label>
              <select class="form-control" id="cp-form-followup-type">
                <option value="In-Person Consultation" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.type === 'In-Person Consultation' ? 'selected' : ''}>In-Person Consultation</option>
                <option value="Teleconsultation" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.type === 'Teleconsultation' ? 'selected' : ''}>Teleconsultation</option>
                <option value="Home Health Visit" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.type === 'Home Health Visit' ? 'selected' : ''}>Home Health Visit</option>
                <option value="Nurse Check-in" ${isEdit && existingPlan.followUpPlanning && existingPlan.followUpPlanning.type === 'Nurse Check-in' ? 'selected' : ''}>Nurse Check-in</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Follow-up Instructions</label>
            <textarea class="form-control" id="cp-form-followup-inst" rows="2" placeholder="Preparation instructions for next encounter...">${isEdit && existingPlan.followUpPlanning ? (existingPlan.followUpPlanning.instructions || '') : 'Bring glucometer download log and current home medication organizer.'}</textarea>
          </div>
        </div>

        <!-- Section 8: Assign Care Plan Owner & Care Team -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:14px; margin-bottom:0;">
          <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:10px;">
            8. Assign Care Plan Owner & Multidisciplinary Team
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Assigned Doctor (Lead) <span class="required">*</span></label>
              <select class="form-control" id="cp-form-doc-select">
                <option value="Dr. Sarah Bennett, MD" selected>Dr. Sarah Bennett, MD (Internal Medicine)</option>
                <option value="Dr. Gregory House, MD">Dr. Gregory House, MD (Cardiology)</option>
                <option value="Dr. Katherine Lee, MD">Dr. Katherine Lee, MD (Rheumatology/Nephrology)</option>
                <option value="Dr. Eric Foreman, MD">Dr. Eric Foreman, MD (Neurology)</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Responsible Plan Owner <span class="required">*</span></label>
              <select class="form-control" id="cp-form-owner-select">
                <option value="Dr. Sarah Bennett, MD" selected>Dr. Sarah Bennett, MD (Physician Lead)</option>
                <option value="Angela Martin, MSW">Angela Martin, MSW (Complex Care Coordinator)</option>
                <option value="Robert Vance, LCSW">Robert Vance, LCSW (Post-Discharge Navigator)</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Assigned Nurse <span class="required">*</span></label>
              <select class="form-control" id="cp-form-nurse-select">
                <option value="Brenda Moore, RN" selected>Brenda Moore, RN (Head Clinical Nurse)</option>
                <option value="Michael Chang, BSN, RN">Michael Chang, BSN, RN (Floor Lead)</option>
                <option value="Sarah Jenkins, RN">Sarah Jenkins, RN (Cardiac Care Unit)</option>
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Additional Care Team Members</label>
            <input type="text" class="form-control" id="cp-form-members" value="${isEdit && typeof existingPlan.careTeam === 'object' ? (existingPlan.careTeam.members || '') : 'Brenda Moore, RN (Care Manager), Carla Gomez, MS, RD (Clinical Dietitian), Derek Thorne (RPM Specialist)'}" placeholder="e.g. Dietitian, Physical Therapist, RPM Coordinator" />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Care Team Responsibilities <span class="required">*</span></label>
            <textarea class="form-control" id="cp-form-responsibilities" rows="2" placeholder="Role responsibilities..." required>${isEdit && typeof existingPlan.careTeam === 'object' ? (existingPlan.careTeam.responsibilities || '') : 'Dr. Bennett: Clinical oversight & pharmacotherapy titration; Brenda Moore, RN: Bi-weekly remote vitals triage; Carla Gomez: Nutritional counseling.'}</textarea>
          </div>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: isEdit ? `Edit Clinical Care Plan — ${existingPlan.id}` : 'Enroll Patient in Longitudinal Care Plan',
      bodyHtml: bodyHtml,
      width: '840px',
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-complete-cp">${isEdit ? 'Save Changes' : 'Create Care Plan'}</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#complete-care-plan-form');
        const patientSelect = overlay.querySelector('#cp-form-patient-select');

        // Dynamically update Patient ID and MRN when patient dropdown changes
        if (patientSelect && !isEdit) {
          patientSelect.onchange = () => {
            const selectedP = MedoraStore.getPatientById(patientSelect.value);
            if (selectedP) {
              overlay.querySelector('#cp-form-patient-id').value = selectedP.id;
              overlay.querySelector('#cp-form-mrn').value = selectedP.mrn || ('MRN-' + selectedP.id.replace('P-',''));
              if (selectedP.conditions && selectedP.conditions.length > 0) {
                overlay.querySelector('#cp-form-condition').value = selectedP.conditions.join(', ');
                overlay.querySelector('#cp-form-title').value = 'Comprehensive ' + selectedP.conditions[0] + ' Management Plan';
              }
            }
          };
        }

        // Add Goal row
        overlay.querySelector('#btn-add-goal-row').onclick = () => {
          const container = overlay.querySelector('#cp-goals-container');
          const row = document.createElement('div');
          row.className = 'goal-item-row';
          row.style = 'display:grid; grid-template-columns: 2fr 2fr 1fr 1fr 32px; gap:8px; align-items:center; background:#FFFFFF; padding:8px; border:1px solid var(--border-light); border-radius:4px;';
          row.innerHTML = `
            <input type="text" class="form-control goal-text" placeholder="Clinical Goal" required style="font-size:12px;" />
            <input type="text" class="form-control goal-target" placeholder="Target Outcome" required style="font-size:12px;" />
            <input type="date" class="form-control goal-date" value="2026-12-31" required style="font-size:11.5px;" />
            <select class="form-control goal-status" style="font-size:11.5px;">
              <option value="In Progress" selected>In Progress</option>
              <option value="Achieved">Achieved</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Deferred">Deferred</option>
            </select>
            <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-goal" title="Remove Goal" style="width:28px; height:28px; padding:0; color:var(--critical);">
              ✕
            </button>
          `;
          container.appendChild(row);
          row.querySelector('.btn-remove-goal').onclick = () => row.remove();
        };

        // Bind existing remove goal buttons
        overlay.querySelectorAll('.btn-remove-goal').forEach(btn => {
          btn.onclick = () => btn.closest('.goal-item-row').remove();
        });

        // Add Activity row
        overlay.querySelector('#btn-add-activity-row').onclick = () => {
          const container = overlay.querySelector('#cp-activities-container');
          const row = document.createElement('div');
          row.className = 'activity-item-row';
          row.style = 'display:flex; gap:6px; align-items:center;';
          row.innerHTML = `
            <input type="text" class="form-control activity-text" placeholder="Activity requirement..." required style="font-size:12px;" />
            <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-activity" style="color:var(--critical); width:28px; height:28px; flex-shrink:0;">✕</button>
          `;
          container.appendChild(row);
          row.querySelector('.btn-remove-activity').onclick = () => row.remove();
        };

        overlay.querySelectorAll('.btn-remove-activity').forEach(btn => {
          btn.onclick = () => btn.closest('.activity-item-row').remove();
        });

        // Add Medication row
        overlay.querySelector('#btn-add-med-row').onclick = () => {
          const container = overlay.querySelector('#cp-meds-container');
          const row = document.createElement('div');
          row.className = 'med-item-row';
          row.style = 'display:grid; grid-template-columns: 2fr 1fr 1.5fr 1fr 2fr 28px; gap:6px; align-items:center; background:#FFFFFF; padding:6px; border:1px solid var(--border-light); border-radius:4px;';
          row.innerHTML = `
            <input type="text" class="form-control med-name" placeholder="Medication" required style="font-size:12px;" />
            <input type="text" class="form-control med-dosage" placeholder="Dosage" required style="font-size:12px;" />
            <input type="text" class="form-control med-freq" placeholder="Frequency" required style="font-size:12px;" />
            <input type="text" class="form-control med-dur" placeholder="Duration" required style="font-size:12px;" />
            <input type="text" class="form-control med-inst" placeholder="Instructions" style="font-size:12px;" />
            <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-med" style="color:var(--critical); width:26px; height:26px; padding:0;">✕</button>
          `;
          container.appendChild(row);
          row.querySelector('.btn-remove-med').onclick = () => row.remove();
        };

        overlay.querySelectorAll('.btn-remove-med').forEach(btn => {
          btn.onclick = () => btn.closest('.med-item-row').remove();
        });

        // Import patient medications
        overlay.querySelector('#btn-import-patient-meds').onclick = () => {
          const patientId = overlay.querySelector('#cp-form-patient-id').value;
          const patient = MedoraStore.getPatientById(patientId);
          if (patient && Array.isArray(patient.medications) && patient.medications.length > 0) {
            const container = overlay.querySelector('#cp-meds-container');
            container.innerHTML = '';
            patient.medications.forEach(m => {
              const medName = typeof m === 'object' ? m.name : m;
              const dosage = typeof m === 'object' ? (m.dosage || 'Standard Dose') : 'Standard Dose';
              const freq = typeof m === 'object' ? (m.frequency || 'Daily') : 'Daily with meals';
              const row = document.createElement('div');
              row.className = 'med-item-row';
              row.style = 'display:grid; grid-template-columns: 2fr 1fr 1.5fr 1fr 2fr 28px; gap:6px; align-items:center; background:#FFFFFF; padding:6px; border:1px solid var(--border-light); border-radius:4px;';
              row.innerHTML = `
                <input type="text" class="form-control med-name" placeholder="Medication" value="${medName}" required style="font-size:12px;" />
                <input type="text" class="form-control med-dosage" placeholder="Dosage" value="${dosage}" required style="font-size:12px;" />
                <input type="text" class="form-control med-freq" placeholder="Frequency" value="${freq}" required style="font-size:12px;" />
                <input type="text" class="form-control med-dur" placeholder="Duration" value="Ongoing / 12 Months" required style="font-size:12px;" />
                <input type="text" class="form-control med-inst" placeholder="Instructions" value="Take with morning meal" style="font-size:12px;" />
                <button type="button" class="btn btn-secondary btn-sm btn-icon btn-remove-med" style="color:var(--critical); width:26px; height:26px; padding:0;">✕</button>
              `;
              container.appendChild(row);
              row.querySelector('.btn-remove-med').onclick = () => row.remove();
            });
            MedoraComponents.showToast(`Imported ${patient.medications.length} active prescriptions for ${patient.name}.`, 'success');
          } else {
            MedoraComponents.showToast('No active prescriptions found for this patient.', 'info');
          }
        };

        // Form Submission
        overlay.querySelector('#btn-submit-complete-cp').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#cp-form-patient-id').value;
          const patient = MedoraStore.getPatientById(patientId);
          const mrn = overlay.querySelector('#cp-form-mrn').value;

          // Collect goals
          const goals = [];
          overlay.querySelectorAll('.goal-item-row').forEach((row, idx) => {
            const goalText = row.querySelector('.goal-text').value.trim();
            const targetOutcome = row.querySelector('.goal-target').value.trim();
            const targetDate = row.querySelector('.goal-date').value;
            const status = row.querySelector('.goal-status').value;
            if (goalText) {
              goals.push({
                id: `G-${idx + 1}`,
                goal: goalText,
                targetOutcome: targetOutcome,
                targetDate: targetDate,
                status: status
              });
            }
          });

          // Collect treatment activities
          const activities = [];
          overlay.querySelectorAll('.activity-text').forEach(input => {
            const val = input.value.trim();
            if (val) activities.push(val);
          });

          // Collect medications
          const meds = [];
          overlay.querySelectorAll('.med-item-row').forEach(row => {
            const name = row.querySelector('.med-name').value.trim();
            const dosage = row.querySelector('.med-dosage').value.trim();
            const frequency = row.querySelector('.med-freq').value.trim();
            const duration = row.querySelector('.med-dur').value.trim();
            const instructions = row.querySelector('.med-inst').value.trim();
            if (name) {
              meds.push({ name, dosage, frequency, duration, instructions });
            }
          });

          const planData = {
            patientId: patientId,
            patientName: patient ? patient.name : 'Patient',
            mrn: mrn,
            condition: overlay.querySelector('#cp-form-condition').value.trim(),
            title: overlay.querySelector('#cp-form-title').value.trim(),
            description: overlay.querySelector('#cp-form-desc').value.trim(),
            startDate: overlay.querySelector('#cp-form-start-date').value,
            expectedCompletionDate: overlay.querySelector('#cp-form-completion-date').value,
            goals: goals,
            treatmentPlan: {
              description: overlay.querySelector('#cp-form-treat-desc').value.trim(),
              activities: activities,
              monitoring: overlay.querySelector('#cp-form-monitoring').value.trim(),
              frequency: overlay.querySelector('#cp-form-treat-freq').value.trim(),
              instructions: overlay.querySelector('#cp-form-treat-instructions').value.trim()
            },
            medicationPlan: meds,
            dietRecommendations: {
              diet: overlay.querySelector('#cp-form-diet-select').value,
              restrictions: overlay.querySelector('#cp-form-diet-restrictions').value.trim(),
              instructions: overlay.querySelector('#cp-form-diet-inst').value.trim()
            },
            exerciseRecommendations: {
              activity: overlay.querySelector('#cp-form-exercise-act').value.trim(),
              frequency: overlay.querySelector('#cp-form-exercise-freq').value.trim(),
              duration: overlay.querySelector('#cp-form-exercise-dur').value.trim(),
              instructions: overlay.querySelector('#cp-form-exercise-inst').value.trim()
            },
            followUpPlanning: {
              frequency: overlay.querySelector('#cp-form-followup-freq').value,
              nextDate: overlay.querySelector('#cp-form-next-followup-date').value,
              type: overlay.querySelector('#cp-form-followup-type').value,
              instructions: overlay.querySelector('#cp-form-followup-inst').value.trim()
            },
            nextFollowUp: overlay.querySelector('#cp-form-next-followup-date').value,
            careTeam: {
              doctor: overlay.querySelector('#cp-form-doc-select').value,
              owner: overlay.querySelector('#cp-form-owner-select').value,
              nurse: overlay.querySelector('#cp-form-nurse-select').value,
              members: overlay.querySelector('#cp-form-members').value.trim(),
              responsibilities: overlay.querySelector('#cp-form-responsibilities').value.trim()
            }
          };

          if (isEdit) {
            MedoraStore.updateCarePlan(existingPlan.id, planData);
            MedoraComponents.closeModal();
            MedoraComponents.showToast(`Care plan ${existingPlan.id} successfully updated.`, 'success');
          } else {
            const newCp = MedoraStore.addCarePlan(planData);
            MedoraComponents.closeModal();
            MedoraComponents.showToast(`Care plan ${newCp.id} formulated for ${newCp.patientName}.`, 'success');
          }

          const pageContent = document.getElementById('page-content');
          if (pageContent) {
            if (isEdit && currentViewingPlanId === existingPlan.id) {
              renderCarePlanDetails(pageContent, existingPlan.id);
            } else {
              renderCarePlansList(pageContent);
            }
          }
        };
      }
    });
  }

  // =========================================================================
  // REVIEW CARE PLAN FUNCTIONALITY
  // =========================================================================
  function openReviewCarePlanModal(planId) {
    const cp = MedoraStore.getCarePlanById(planId);
    if (!cp) {
      MedoraComponents.showToast('Care Plan not found.', 'error');
      return;
    }

    const patient = MedoraStore.getPatientById(cp.patientId) || {};
    const vitals = patient.vitals || {};
    const today = new Date().toISOString().split('T')[0];

    const bodyHtml = `
      <form id="review-care-plan-form" style="max-height: 72vh; overflow-y: auto; padding-right: 6px;">
        <!-- Patient Banner -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Encounter Review For</div>
            <div style="font-size:14px; font-weight:600;">${cp.patientName} (${cp.patientId} · ${cp.mrn || 'MRN-' + cp.patientId.replace('P-','')})</div>
            <div class="text-sub" style="font-size:12px; margin-top:2px;">${cp.title}</div>
          </div>
          <div>${MedoraComponents.renderBadge(cp.status)}</div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Review Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="review-cp-date" value="${today}" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Current Evaluated Progress (%) <span class="required">*</span></label>
            <input type="number" class="form-control" id="review-cp-progress" min="0" max="100" value="${cp.progress || 0}" required />
          </div>
        </div>

        <!-- Goal Achievement Status -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:700; color:var(--text-primary); margin-bottom:8px;">
            Goal Achievement Status (Updates milestone progress automatically)
          </div>
          <div id="review-goals-container" style="display:flex; flex-direction:column; gap:8px;">
            ${Array.isArray(cp.goals) && cp.goals.length > 0 ? cp.goals.map(g => `
              <div class="review-goal-item" data-goal-id="${g.id}" style="display:flex; justify-content:space-between; align-items:center; background:#FFFFFF; padding:8px 10px; border:1px solid var(--border-light); border-radius:4px;">
                <div style="font-size:12px; max-width:65%;">
                  <strong>${g.goal}</strong>
                  <div style="font-size:11px; color:var(--text-muted);\">Target: ${g.targetOutcome}</div>
                </div>
                <select class="form-control review-goal-status-select" style="width:140px; font-size:11.5px; height:32px;">
                  <option value="In Progress" ${g.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Achieved" ${g.status === 'Achieved' ? 'selected' : ''}>Achieved</option>
                  <option value="Pending Review" ${g.status === 'Pending Review' ? 'selected' : ''}>Pending Review</option>
                  <option value="Deferred" ${g.status === 'Deferred' ? 'selected' : ''}>Deferred</option>
                </select>
              </div>
            `).join('') : `
              <div style="font-size:12px; color:var(--text-muted);">No individual clinical goals listed.</div>
            `}
          </div>
        </div>

        <!-- Relevant Clinical Vitals -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:700; color:var(--text-primary); margin-bottom:8px;">
            Latest Relevant Clinical Vitals
          </div>
          <div style="display:grid; grid-template-columns: repeat(5, 1fr); gap:8px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11px;">Blood Pressure</label>
              <input type="text" class="form-control" id="review-vital-bp" value="${vitals.bp || '124/78 mmHg'}" style="font-size:11.5px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11px;">Heart Rate</label>
              <input type="text" class="form-control" id="review-vital-hr" value="${vitals.heartRate ? vitals.heartRate + ' bpm' : '72 bpm'}" style="font-size:11.5px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11px;">Body Weight</label>
              <input type="text" class="form-control" id="review-vital-weight" value="${vitals.weight || '84.0 kg'}" style="font-size:11.5px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11px;">Blood Glucose</label>
              <input type="text" class="form-control" id="review-vital-bg" value="${vitals.bloodGlucose || '114 mg/dL'}" style="font-size:11.5px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11px;">SpO2</label>
              <input type="text" class="form-control" id="review-vital-spo2" value="${vitals.spo2 || '98%'}" style="font-size:11.5px;" />
            </div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 2fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Current Patient Progress Description <span class="required">*</span></label>
            <input type="text" class="form-control" id="review-patient-progress" value="Patient demonstrates high adherence and positive therapeutic response." required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Medication Adherence <span class="required">*</span></label>
            <select class="form-control" id="review-adherence">
              <option value="High" selected>High Adherence (> 90%)</option>
              <option value="Moderate">Moderate Adherence (70–90%)</option>
              <option value="Low">Low Adherence (< 70%)</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Clinical Review Notes & Observations <span class="required">*</span></label>
          <textarea class="form-control" id="review-notes" rows="3" placeholder="Detailed physician review findings, medication tolerability, laboratory review..." required>Patient tolerated current regimen without adverse reactions. Glycemic and blood pressure parameters remain within targeted therapeutic window. Recommended continuation of maintenance cadence.</textarea>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Next Scheduled Review Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="review-next-date" value="2026-12-15" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Protocol Action & Decision <span class="required">*</span></label>
            <select class="form-control" id="review-protocol-decision">
              <option value="Continue Current Protocol" selected>Continue Current Protocol</option>
              <option value="Modify Goals & Treatment">Modify Goals & Treatment</option>
              <option value="Escalate to Specialty Care">Escalate to Specialty Care</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Updated Goals / Plan Adjustments</label>
          <input type="text" class="form-control" id="review-goal-adjustments" placeholder="e.g. Intensify aerobic walk frequency, recheck renal labs in 6 weeks" value="Continue current maintenance activities; recheck laboratory panel prior to next review." />
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: `Clinical Care Plan Milestone Review — ${cp.id}`,
      bodyHtml: bodyHtml,
      width: '740px',
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-care-plan-review">Save Clinical Review & Update Progress</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#review-care-plan-form');
        const progressInput = overlay.querySelector('#review-cp-progress');
        const goalSelects = overlay.querySelectorAll('.review-goal-status-select');

        function recalculateProgress() {
          if (goalSelects.length > 0) {
            let achieved = 0;
            goalSelects.forEach(s => {
              if (s.value === 'Achieved') achieved++;
            });
            const pct = Math.round((achieved / goalSelects.length) * 100);
            progressInput.value = pct;
          }
        }

        goalSelects.forEach(s => {
          s.onchange = recalculateProgress;
        });

        overlay.querySelector('#btn-save-care-plan-review').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const updatedGoals = [];
          overlay.querySelectorAll('.review-goal-item').forEach(el => {
            const goalId = el.getAttribute('data-goal-id');
            const status = el.querySelector('.review-goal-status-select').value;
            updatedGoals.push({ id: goalId, status });
          });

          const reviewData = {
            date: overlay.querySelector('#review-cp-date').value,
            progress: Number(progressInput.value),
            patientProgress: overlay.querySelector('#review-patient-progress').value.trim(),
            adherence: overlay.querySelector('#review-adherence').value,
            notes: overlay.querySelector('#review-notes').value.trim(),
            nextReviewDate: overlay.querySelector('#review-next-date').value,
            protocolDecision: overlay.querySelector('#review-protocol-decision').value,
            goalNotes: overlay.querySelector('#review-goal-adjustments').value.trim(),
            updatedGoals: updatedGoals,
            vitals: {
              bp: overlay.querySelector('#review-vital-bp').value.trim(),
              hr: overlay.querySelector('#review-vital-hr').value.trim(),
              weight: overlay.querySelector('#review-vital-weight').value.trim(),
              bg: overlay.querySelector('#review-vital-bg').value.trim(),
              spo2: overlay.querySelector('#review-vital-spo2').value.trim()
            }
          };

          MedoraStore.reviewCarePlan(cp.id, reviewData);
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Clinical milestone review logged for ${cp.title}. Progress updated to ${reviewData.progress}%.`, 'success');

          const pageContent = document.getElementById('page-content');
          if (pageContent) {
            if (currentViewingPlanId === cp.id) {
              renderCarePlanDetails(pageContent, cp.id);
            } else {
              renderCarePlansList(pageContent);
            }
          }
        };
      }
    });
  }

  // =========================================================================
  // CLOSE CARE PLAN FUNCTIONALITY
  // =========================================================================
  function openClosePlanModal(planId) {
    const cp = MedoraStore.getCarePlanById(planId);
    if (!cp) {
      MedoraComponents.showToast('Care Plan not found.', 'error');
      return;
    }
    if (cp.status === 'Completed' || cp.status === 'Closed') {
      MedoraComponents.showToast('Care plan is already concluded.', 'info');
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    MedoraComponents.openModal({
      title: 'Close Longitudinal Care Plan',
      width: '600px',
      bodyHtml: `
        <div style="background:#FFF5F5; border:1px solid #FEB2B2; border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="font-size:13px; font-weight:700; color:#9B2C2C;">
            Concluding Care Plan: ${cp.id} — ${cp.title}
          </div>
          <div style="font-size:12px; color:#742A2A; margin-top:2px;">
            Patient: <strong>${cp.patientName}</strong> (${cp.patientId} · ${cp.mrn || 'MRN-' + cp.patientId.replace('P-','')})
          </div>
        </div>

        <form id="close-care-plan-form">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Closure Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="close-cp-date" value="${today}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Mandatory Closure Reason <span class="required">*</span></label>
              <select class="form-control" id="close-cp-reason-select" required>
                <option value="Goals Achieved" selected>Goals Achieved (Plan Completed)</option>
                <option value="Treatment Completed">Treatment Completed</option>
                <option value="Plan Replaced">Plan Replaced by New Protocol</option>
                <option value="Patient Discontinued">Patient Discontinued / Transferred</option>
                <option value="Other">Other Clinical Justification</option>
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Goal Achievement Status <span class="required">*</span></label>
            <input type="text" class="form-control" id="close-cp-goal-status" 
                   value="All primary clinical goals and milestone targets successfully concluded." required />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Final Clinical Notes & Transition Summary <span class="required">*</span></label>
            <textarea class="form-control" id="close-cp-notes" rows="3" 
                      placeholder="Enter mandatory clinical discharge summary, target outcome verification, and ongoing primary care transition instructions..." required>Patient completed all structured clinical protocol milestones. Biomarker targets maintained within normal thresholds. Transitioning patient to ongoing self-management and routine annual primary care surveillance.</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-close-plan" style="background:var(--critical); border-color:var(--critical);">
          Confirm Plan Closure
        </button>
      `,
      onRender: (modalEl) => {
        const form = modalEl.querySelector('#close-care-plan-form');
        const reasonSelect = modalEl.querySelector('#close-cp-reason-select');
        const goalStatusInput = modalEl.querySelector('#close-cp-goal-status');

        reasonSelect.onchange = () => {
          if (reasonSelect.value === 'Goals Achieved') {
            goalStatusInput.value = 'All primary clinical goals and milestone targets successfully concluded.';
          } else if (reasonSelect.value === 'Treatment Completed') {
            goalStatusInput.value = 'Prescribed multi-week treatment protocol fully completed.';
          } else if (reasonSelect.value === 'Plan Replaced') {
            goalStatusInput.value = 'Protocol transitioned to comprehensive secondary prevention care plan.';
          } else if (reasonSelect.value === 'Patient Discontinued') {
            goalStatusInput.value = 'Care plan closed due to relocation or transition to outside provider.';
          }
        };

        modalEl.querySelector('#btn-confirm-close-plan').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const reason = reasonSelect.value;
          const notes = modalEl.querySelector('#close-cp-notes').value.trim();
          const date = modalEl.querySelector('#close-cp-date').value;
          const goalStatus = goalStatusInput.value.trim();
          const targetStatus = (reason === 'Goals Achieved' || reason === 'Treatment Completed') ? 'Completed' : 'Closed';

          MedoraStore.closeCarePlan(planId, {
            reason: reason,
            notes: notes,
            status: targetStatus,
            date: date,
            goalStatus: goalStatus
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Care plan ${cp.id} closed and marked as ${targetStatus}.`, 'info');

          const pageContent = document.getElementById('page-content');
          if (pageContent) {
            if (currentViewingPlanId === planId) {
              renderCarePlanDetails(pageContent, planId);
            } else {
              renderCarePlansList(pageContent);
            }
          }
        };
      }
    });
  }

  // =========================================================================
  // SCHEDULE FOLLOW-UP MODAL
  // =========================================================================
  function openScheduleFollowUpModal(planId) {
    const cp = MedoraStore.getCarePlanById(planId);
    if (!cp) return;

    MedoraComponents.openModal({
      title: `Schedule Follow-up for ${cp.patientName}`,
      width: '520px',
      bodyHtml: `
        <form id="care-plan-followup-form">
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12.5px;">
            Linked Care Plan: <strong>${cp.title}</strong> (${cp.id})
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Follow-up Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="flp-date" value="${cp.nextFollowUp || '2026-12-05'}" required />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Consultation Type <span class="required">*</span></label>
              <select class="form-control" id="flp-type" required>
                <option value="In-Person Consultation" selected>In-Person Consultation</option>
                <option value="Teleconsultation">Teleconsultation</option>
                <option value="Home Health Visit">Home Health Visit</option>
                <option value="Nurse Check-in">Nurse Check-in</option>
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Priority Level</label>
            <select class="form-control" id="flp-priority">
              <option value="Routine" selected>Routine Milestone Review</option>
              <option value="High">High Priority / Symptom Evaluation</option>
              <option value="Urgent">Urgent Protocol Titration</option>
            </select>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Clinical Reason & Instructions <span class="required">*</span></label>
            <textarea class="form-control" id="flp-reason" rows="3" placeholder="Detailed instructions for next follow-up..." required>Quarterly longitudinal care plan review and biomarker panel evaluation.</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-flp">Schedule Follow-up</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#care-plan-followup-form');
        overlay.querySelector('#btn-confirm-flp').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const date = overlay.querySelector('#flp-date').value;
          const type = overlay.querySelector('#flp-type').value;
          const priority = overlay.querySelector('#flp-priority').value;
          const reason = overlay.querySelector('#flp-reason').value.trim();

          MedoraStore.addFollowUp({
            patientId: cp.patientId,
            patientName: cp.patientName,
            date: date,
            type: type,
            priority: priority,
            reason: reason,
            carePlanId: cp.id
          });

          cp.nextFollowUp = date;
          if (cp.followUpPlanning) {
            cp.followUpPlanning.nextDate = date;
            cp.followUpPlanning.type = type;
            cp.followUpPlanning.instructions = reason;
          }

          cp.progressNotes = cp.progressNotes || [];
          cp.progressNotes.unshift({
            date: `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            author: MedoraStore.getDoctorProfile().name,
            note: `Follow-up encounter scheduled for ${date} (${type}). Reason: ${reason}`
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Follow-up scheduled for ${cp.patientName} on ${date}.`, 'success');

          const pageContent = document.getElementById('page-content');
          if (pageContent) {
            if (currentViewingPlanId === cp.id) {
              renderCarePlanDetails(pageContent, cp.id);
            } else {
              renderCarePlansList(pageContent);
            }
          }
        };
      }
    });
  }

  return {
    render,
    backToList,
    viewCarePlanDetails,
    viewCareProgramDetails,
    openCreateCarePlanModal,
    openEditCarePlanModal,
    openReviewCarePlanModal,
    openClosePlanModal,
    openScheduleFollowUpModal,
    openCreateCareProgramModal,
    openEditCareProgramModal,
    openEnrollPatientsModal,
    openReviewPatientProgressModal,
    openReviewProgramModal,
    toggleDropdownMenu,
    closeAllDropdowns,
    resetFilters
  };
})();
