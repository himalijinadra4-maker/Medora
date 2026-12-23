/**
 * MEDORA RECEPTION PORTAL — PATIENTS & REGISTRATION HUB
 * Simplified Reception Workflow:
 * 1. Patients (Default Main List & Directory Search)
 * 2. Consent Management
 * 3. Guardians
 * 4. Documents (Consolidates Documents & Legacy Scans)
 * 5. Duplicate Records (Duplicate patient review & merge management)
 */

window.MedoraPatientsHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  function render(container, activeTab = 'patients', params = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients ? store.getFacilityPatients() : [];
    const consentRecords = store.getFacilityConsentRecords ? store.getFacilityConsentRecords() : [];
    const guardians = store.getFacilityGuardians ? store.getFacilityGuardians() : [];
    const docs = store.getFacilityDocuments ? store.getFacilityDocuments() : [];
    const scans = store.getFacilityLegacyScans ? store.getFacilityLegacyScans() : [];
    const duplicateRecords = store.getFacilityDuplicateRecords ? store.getFacilityDuplicateRecords() : [];
    const tempPatientsCount = patients.filter(p => p.isTemporary).length;

    // Map sub-route names to primary internal tabs
    const tabMapping = {
      'patients': 'patients',
      'directory': 'patients',
      'search': 'patients',
      'profile': 'patients',
      'patient-profile': 'patient-profile',
      'registration': 'patients',
      'consent': 'consent',
      'consent-management': 'consent',
      'guardians': 'guardians',
      'documents': 'documents',
      'scanning': 'scanning',
      'legacy': 'scanning',
      'legacy-records': 'scanning',
      'paper-scanning': 'scanning',
      'identity': 'identity',
      'duplicates': 'identity',
      'duplicate-records': 'identity'
    };

    let currentTab = tabMapping[activeTab] || 'patients';

    // If deep-linked directly to a patient profile
    if (activeTab === 'patient-profile' || currentTab === 'patient-profile') {
      const patientId = params ? params.get('id') : null;
      window.MedoraPatientProfilePage.render(container, patientId);
      return;
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Patients & Registration</h1>
          <p class="page-subtitle">Central patient index, demographic records, identity verification, consent forms and administrative documentation.</p>
        </div>
        <div class="page-header-actions" style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-secondary" id="hub-btn-emergency-registration" title="Rapid Emergency Intake with Auto-Generated Temporary ID">
            ${icons.get('alertTriangle')} Emergency Registration
          </button>
          <button class="btn btn-secondary" id="hub-btn-existing-medora" title="Register an existing Medora patient at St. Jude Medical Center">
            ${icons.get('identity')} Register Existing Medora Patient
          </button>
          <button class="btn btn-primary" id="hub-btn-new-registration">
            ${icons.get('plus')} New Patient Registration
          </button>
        </div>
      </div>

      <!-- Simplified Primary Internal Tabs -->
      <div class="tabs-header" id="patients-hub-tabs">
        <button class="tab-btn ${currentTab === 'patients' ? 'active' : ''}" data-tab="patients">
          Patient List <span class="tab-count">${patients.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'consent' ? 'active' : ''}" data-tab="consent">
          Consent Management <span class="tab-count">${consentRecords.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'guardians' ? 'active' : ''}" data-tab="guardians">
          Guardians <span class="tab-count">${guardians.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'documents' ? 'active' : ''}" data-tab="documents">
          Documents <span class="tab-count">${docs.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'scanning' ? 'active' : ''}" data-tab="scanning">
          Legacy Record Scanning <span class="tab-count">${scans.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'identity' ? 'active' : ''}" data-tab="identity">
          Patient Identity & Duplicates <span class="tab-count">${duplicateRecords.length + tempPatientsCount}</span>
        </button>
      </div>

      <!-- Hub Content Area -->
      <div class="hub-content" id="patients-tab-content"></div>
    `;

    // Attach Top Actions (3 Clear Registration Workflows)
    const newRegBtn = document.getElementById('hub-btn-new-registration');
    if (newRegBtn) {
      newRegBtn.onclick = () => window.MedoraActions.openRegisterPatientModal();
    }
    const existingMedoraBtn = document.getElementById('hub-btn-existing-medora');
    if (existingMedoraBtn) {
      existingMedoraBtn.onclick = () => window.MedoraActions.openRegisterExistingMedoraModal();
    }
    const emergencyRegBtn = document.getElementById('hub-btn-emergency-registration');
    if (emergencyRegBtn) {
      emergencyRegBtn.onclick = () => window.MedoraActions.openEmergencyRegistrationModal();
    }

    // Attach Tab Navigation
    document.querySelectorAll('#patients-hub-tabs .tab-btn').forEach(btn => {
      btn.onclick = (e) => {
        const targetTab = e.currentTarget.getAttribute('data-tab');
        switchTab(targetTab);
      };
    });

    function switchTab(tabKey) {
      currentTab = tabKey;
      document.querySelectorAll('#patients-hub-tabs .tab-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === tabKey);
      });
      renderTab();
    }

    function renderTab() {
      const tabContent = document.getElementById('patients-tab-content');
      if (!tabContent) return;

      if (currentTab === 'patients') {
        const initialFilter = params ? params.get('filter') : null;
        window.MedoraSearchPage.render(tabContent, initialFilter);
      } else if (currentTab === 'consent') {
        window.MedoraConsentPage.render(tabContent);
      } else if (currentTab === 'guardians') {
        window.MedoraGuardiansPage.render(tabContent);
      } else if (currentTab === 'documents') {
        window.MedoraDocumentsPage.render(tabContent);
      } else if (currentTab === 'scanning') {
        window.MedoraScanningPage.render(tabContent);
      } else if (currentTab === 'identity' || currentTab === 'duplicates') {
        window.MedoraIdentityPage.render(tabContent, activeTab === 'duplicates' ? 'duplicates' : null);
      }
    }

    function renderDuplicateRecordsView(contentEl) {
      const dupes = store.getFacilityDuplicateRecords ? store.getFacilityDuplicateRecords() : [];

      let rowsHtml = '';
      if (!dupes.length) {
        rowsHtml = `<tr><td colspan="6" style="text-align:center; padding:32px; color:#666666;">No unmerged duplicate patient records detected.</td></tr>`;
      } else {
        rowsHtml = dupes.map(d => {
          return `
            <tr>
              <td class="text-mono" style="font-weight:600;">${d.id}</td>
              <td>
                <div style="font-weight:600;">${d.patientA ? d.patientA.name : (d.patientName || 'Patient A')}</div>
                <div class="text-mono" style="font-size:11px; color:#666666;">${d.patientA ? d.patientA.mrn : ''}</div>
              </td>
              <td>
                <div style="font-weight:600;">${d.patientB ? d.patientB.name : 'Matched Record'}</div>
                <div class="text-mono" style="font-size:11px; color:#666666;">${d.patientB ? d.patientB.mrn : ''}</div>
              </td>
              <td>
                <span class="badge badge-warning" style="font-weight:600;">${d.matchMetric || '98% Match'}</span>
                <div style="font-size:11px; color:#666666; margin-top:2px;">${d.conflictingParameters || d.notes || 'Identical Phone & Name'}</div>
              </td>
              <td><span class="badge badge-neutral">${d.status || 'Flagged for Review'}</span></td>
              <td style="text-align:right;">
                <div class="table-actions" style="justify-content:flex-end;">
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openDuplicateComparisonModal('${d.id}')">
                    Review & Compare
                  </button>
                  <button class="btn btn-primary btn-sm" onclick="MedoraActions.openSubmitMergeModal('${d.id}')">
                    Merge Record
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }

      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${icons.get('alertTriangle')}
              <span>Duplicate Patient Record Management</span>
            </div>
            <span style="font-size:12px; color:#666666;">${dupes.length} pending candidate pairs</span>
          </div>
          <div style="padding:12px 16px; background:#F5F5F5; border-bottom:1px solid #DDDDDD; font-size:12px; color:#444444;">
            Review suspected duplicate patient files. Receptionists can compare demographic records side-by-side and submit supervisor-authorized master merges.
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Audit ID</th>
                  <th>Primary Patient</th>
                  <th>Suspected Duplicate</th>
                  <th>Match Confidence & Criteria</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // Initial render
    renderTab();
  }

  return { render };
})();
