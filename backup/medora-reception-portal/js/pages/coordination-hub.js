/**
 * MEDORA RECEPTION PORTAL — COORDINATION HUB
 * Combines 4 modules into 4 internal tabs:
 * - REC-P1-011 Department Management (Departments)
 * - REC-P1-016 Referral Coordination (Referrals)
 * - REC-P1-017 Laboratory Coordination (Laboratory)
 * - REC-P1-018 Pharmacy Coordination (Pharmacy)
 */

window.MedoraCoordinationHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  function render(container, activeTab = 'departments') {
    const store = window.MedoraStore;
    const depts = store.getFacilityDepartments ? store.getFacilityDepartments() : [];
    const referrals = store.getFacilityReferrals ? store.getFacilityReferrals() : [];
    const labAppts = store.getFacilityLabAppointments ? store.getFacilityLabAppointments() : [];
    const pharmacyOrders = store.getFacilityPharmacyOrders ? store.getFacilityPharmacyOrders() : [];

    const tabMapping = {
      'departments': 'departments',
      'dept': 'departments',
      'referrals': 'referrals',
      'referral': 'referrals',
      'laboratory': 'laboratory',
      'lab': 'laboratory',
      'pharmacy': 'pharmacy',
      'rx': 'pharmacy'
    };

    let currentTab = tabMapping[activeTab] || 'departments';

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Coordination</h1>
          <p class="page-subtitle">Inter-departmental services, inbound/outbound referrals, laboratory scheduling and pharmacy coordination.</p>
        </div>
        <div class="page-header-actions" id="coordination-header-actions">
          ${getHeaderAction(currentTab)}
        </div>
      </div>

      <!-- 4 Primary Internal Tabs -->
      <div class="tabs-header" id="coordination-hub-tabs">
        <button class="tab-btn ${currentTab === 'departments' ? 'active' : ''}" data-tab="departments">
          Departments <span class="tab-count">${depts.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'referrals' ? 'active' : ''}" data-tab="referrals">
          Referrals <span class="tab-count">${referrals.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'laboratory' ? 'active' : ''}" data-tab="laboratory">
          Laboratory <span class="tab-count">${labAppts.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pharmacy' ? 'active' : ''}" data-tab="pharmacy">
          Pharmacy <span class="tab-count">${pharmacyOrders.length}</span>
        </button>
      </div>

      <!-- Hub Content Area -->
      <div class="hub-content" id="coordination-tab-content"></div>
    `;

    // Attach Tab Navigation
    document.querySelectorAll('#coordination-hub-tabs .tab-btn').forEach(btn => {
      btn.onclick = (e) => {
        const targetTab = e.currentTarget.getAttribute('data-tab');
        switchTab(targetTab);
      };
    });

    function getHeaderAction(tab) {
      if (tab === 'referrals') {
        return `<button class="btn btn-primary" onclick="window.MedoraActions.openReceiveReferralModal()">${icons.get('plus')} Receive Referral</button>`;
      }
      if (tab === 'laboratory') {
        return `<button class="btn btn-primary" onclick="window.MedoraActions.openBookLabModal()">${icons.get('plus')} Book Laboratory Appointment</button>`;
      }
      return '';
    }

    function switchTab(tabKey) {
      currentTab = tabKey;
      document.querySelectorAll('#coordination-hub-tabs .tab-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === tabKey);
      });
      const actContainer = document.getElementById('coordination-header-actions');
      if (actContainer) actContainer.innerHTML = getHeaderAction(tabKey);
      renderTab();
    }

    function renderTab() {
      const tabContent = document.getElementById('coordination-tab-content');
      if (!tabContent) return;

      if (currentTab === 'departments') {
        window.MedoraDepartmentsPage.render(tabContent);
      } else if (currentTab === 'referrals') {
        window.MedoraReferralsPage.render(tabContent);
      } else if (currentTab === 'laboratory') {
        window.MedoraLaboratoryPage.render(tabContent);
      } else if (currentTab === 'pharmacy') {
        window.MedoraPharmacyPage.render(tabContent);
      }
    }

    // Initial render
    renderTab();
  }

  return { render };
})();
