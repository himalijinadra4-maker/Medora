/**
 * MEDORA RECEPTION PORTAL — NOTIFICATIONS & PRIORITY ALERTS (REC-P1-019)
 * Central feed of time-relevant alerts for front-desk operations, routed by priority/urgency.
 * Capabilities:
 * - Alert Categories:
 *   1. New Appointment
 *   2. Appointment Cancellation
 *   3. Walk-in Registration
 *   4. Admission Request
 *   5. Payment Pending
 *   6. Doctor Schedule Changes
 *   7. Duplicate Patient Alert
 *   8. Identity Verification Alert
 *   9. Consent Pending Alert
 *   10. Referral Alert
 * - Priority / Urgency Routing: Critical / High / Routine
 * - Safety & Compliance: Must respect active patient consent restrictions — hide/mask restricted categories rather than erroring.
 */

window.MedoraNotificationsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const notifications = (store && store.getFacilityNotifications) ? store.getFacilityNotifications() : [];
    const patients = (store && store.getState && store.getState().patients) ? store.getState().patients : [];
    const consentRecords = (store && store.getFacilityConsentRecords) ? store.getFacilityConsentRecords() : [];

    // Helper: Active Patient Consent Restriction Masking (Safety Requirement)
    function checkConsentRestriction(notif) {
      const patient = patients.find(p => p.id === notif.patientId || p.mrn === notif.mrn);
      const consent = consentRecords.find(c => c.patientId === notif.patientId || c.mrn === notif.mrn);
      return (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
             (consent && (consent.status === 'Restricted' || consent.privacyRestricted)) ||
             notif.privacyRestricted;
    }

    const totalCount = notifications.length;
    const unreadCount = notifications.filter(n => !n.read).length;
    const priorityCount = notifications.filter(n => (n.priority === 'Critical' || (n.type && n.type.toLowerCase().includes('priority'))) && !n.acknowledged).length;
    const restrictedCount = notifications.filter(n => checkConsentRestriction(n)).length;

    let activeTab = 'all'; // 'all' | 'unread' | 'priority' | 'acknowledged'
    let selectedPriority = 'All'; // 'All' | 'Critical' | 'High' | 'Routine'
    let selectedCategory = 'All';
    let searchQuery = '';

    function getFilteredNotifications() {
      return notifications.filter(n => {
        // Tab filter
        if (activeTab === 'unread' && n.read) return false;
        if (activeTab === 'priority' && !(n.priority === 'Critical' || (n.type && n.type.toLowerCase().includes('priority')))) return false;
        if (activeTab === 'acknowledged' && !n.acknowledged) return false;

        // Priority / Urgency routing filter
        const pLevel = n.priority || (n.type === 'Priority Alert' ? 'Critical' : 'Routine');
        if (selectedPriority !== 'All') {
          if (selectedPriority === 'Critical' && pLevel !== 'Critical') return false;
          if (selectedPriority === 'High' && pLevel !== 'High') return false;
          if (selectedPriority === 'Routine' && pLevel !== 'Routine' && pLevel !== 'Normal') return false;
        }

        // Category filter (10 specific categories)
        const cat = n.category || n.type || '';
        if (selectedCategory !== 'All') {
          if (!cat.toLowerCase().includes(selectedCategory.toLowerCase())) return false;
        }

        // Search query
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const title = (n.title || '').toLowerCase();
          const desc = (n.desc || '').toLowerCase();
          const pName = (n.patientName || '').toLowerCase();
          const mrn = (n.mrn || '').toLowerCase();
          if (!title.includes(q) && !desc.includes(q) && !pName.includes(q) && !mrn.includes(q)) {
            return false;
          }
        }

        return true;
      });
    }

    function updateView() {
      const filtered = getFilteredNotifications();

      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Notifications</h1>
            <p class="page-subtitle">Central feed of time-relevant operational alerts and clinical messages for front-desk reception, routed by priority/urgency.</p>
          </div>
          <div class="page-header-actions" style="display:flex; gap:8px;">
            <button class="btn btn-secondary" id="btn-mark-all-read">
              ${icons.get('check')} Mark All as Read
            </button>
            <button class="btn btn-secondary" id="btn-notif-preferences" onclick="location.hash='#settings-hub?section=notifications'" title="Configure Notification Rules">
              ${icons.get('settings')} Alert Rules
            </button>
          </div>
        </div>

        <!-- Privacy & Consent Restriction Notice (Safety Requirement) -->
        <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:18px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
          ${icons.get('shieldCheck')}
          <span><strong>PATIENT PRIVACY & CONSENT PROTECTION:</strong> Front-desk notification feed respects active patient consent restrictions. Clinical records or intake notifications with active privacy restrictions are masked rather than raising errors.</span>
        </div>

        <!-- Filter & Routing Bar Card -->
        <div class="card" style="margin-bottom:18px;">
          <!-- Status Tabs -->
          <div class="tabs-header" style="margin-bottom:16px;">
            <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all">
              All Notifications <span class="tab-count">${totalCount}</span>
            </button>
            <button class="tab-btn ${activeTab === 'unread' ? 'active' : ''}" data-tab="unread">
              Unread <span class="tab-count">${unreadCount}</span>
            </button>
            <button class="tab-btn ${activeTab === 'priority' ? 'active' : ''}" data-tab="priority">
              Priority Alerts <span class="tab-count">${priorityCount}</span>
            </button>
            <button class="tab-btn ${activeTab === 'acknowledged' ? 'active' : ''}" data-tab="acknowledged">
              Acknowledged
            </button>
          </div>

          <!-- Interactive Filters -->
          <div class="filter-bar">
            <div class="filter-left" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
              <div class="search-box">
                ${icons.get('search')}
                <input type="text" class="form-control" id="notif-search-input" value="${searchQuery}" placeholder="Search alerts by title, patient, or MRN..." />
              </div>

              <!-- Priority / Urgency Routing Dropdown -->
              <select class="select-filter" id="notif-priority-filter">
                <option value="All" ${selectedPriority === 'All' ? 'selected' : ''}>All Urgencies & Priorities</option>
                <option value="Critical" ${selectedPriority === 'Critical' ? 'selected' : ''}>Critical / Emergency</option>
                <option value="High" ${selectedPriority === 'High' ? 'selected' : ''}>High / Urgent Priority</option>
                <option value="Routine" ${selectedPriority === 'Routine' ? 'selected' : ''}>Routine / Informational</option>
              </select>

              <!-- 10 Client Required Categories Dropdown -->
              <select class="select-filter" id="notif-category-filter">
                <option value="All" ${selectedCategory === 'All' ? 'selected' : ''}>All 10 Alert Categories</option>
                <option value="New Appointment" ${selectedCategory === 'New Appointment' ? 'selected' : ''}>New Appointment</option>
                <option value="Appointment Cancellation" ${selectedCategory === 'Appointment Cancellation' ? 'selected' : ''}>Appointment Cancellation</option>
                <option value="Walk-in Registration" ${selectedCategory === 'Walk-in Registration' ? 'selected' : ''}>Walk-in Registration</option>
                <option value="Admission Request" ${selectedCategory === 'Admission Request' ? 'selected' : ''}>Admission Request</option>
                <option value="Payment Pending" ${selectedCategory === 'Payment Pending' ? 'selected' : ''}>Payment Pending</option>
                <option value="Doctor Schedule Changes" ${selectedCategory === 'Doctor Schedule Changes' ? 'selected' : ''}>Doctor Schedule Changes</option>
                <option value="Duplicate Patient Alert" ${selectedCategory === 'Duplicate Patient Alert' ? 'selected' : ''}>Duplicate Patient Alert</option>
                <option value="Identity Verification Alert" ${selectedCategory === 'Identity Verification Alert' ? 'selected' : ''}>Identity Verification Alert</option>
                <option value="Consent Pending Alert" ${selectedCategory === 'Consent Pending Alert' ? 'selected' : ''}>Consent Pending Alert</option>
                <option value="Referral Alert" ${selectedCategory === 'Referral Alert' ? 'selected' : ''}>Referral Alert</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Notifications Feed List Card -->
        <div class="card">
          ${renderNotificationList(filtered)}
        </div>
      `;

      attachEvents();
    }

    function renderNotificationList(items) {
      if (!items || !items.length) {
        return `<div style="text-align:center; padding:36px; color:var(--text-secondary);">No notifications match the active filter criteria.</div>`;
      }

      return `
        <div style="display:flex; flex-direction:column; gap:12px;">
          ${items.map(n => {
            const isRestricted = checkConsentRestriction(n);
            const priority = n.priority || (n.type === 'Priority Alert' ? 'Critical' : 'Routine');
            const isCritical = priority === 'Critical' || (n.type && n.type.toLowerCase().includes('priority'));
            const isHigh = priority === 'High' || (n.type && n.type.toLowerCase().includes('urgent'));

            let borderColor = 'var(--text-primary)';
            let badgeClass = 'badge-neutral';
            if (isCritical) {
              borderColor = '#DC2626';
              badgeClass = 'badge-critical';
            } else if (isHigh) {
              borderColor = '#D97706';
              badgeClass = 'badge-warning';
            }

            // Category resolution
            const categoryName = n.category || n.type || 'General Alert';

            // Active Patient Consent Restriction Masking (Safety Requirement)
            const displayTitle = isRestricted ? '[Restricted Category — Active Consent Restriction]' : n.title;
            const displayDesc = isRestricted ? '[Restricted Category — Clinical details masked per active patient privacy preferences]' : n.desc;
            const displayPatient = isRestricted ? '[Restricted Patient — Consent Masked]' : (n.patientName ? `${n.patientName} (${n.mrn || 'MRN-ONFILE'})` : '');

            return `
              <div style="background:${n.read ? '#FFFFFF' : '#F9FAFB'}; border:1px solid ${isCritical ? '#FECACA' : '#E5E7EB'}; border-left:4px solid ${borderColor}; border-radius:var(--border-radius); padding:14px 18px; display:flex; justify-content:space-between; align-items:center; gap:16px;">
                <div style="display:flex; align-items:flex-start; gap:14px;">
                  <div style="margin-top:2px; color:${borderColor};">
                    ${icons.get(isCritical ? 'alertTriangle' : 'bell')}
                  </div>
                  <div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      <span style="font-weight:700; font-size:13.5px; color:${isCritical ? '#991B1B' : 'var(--text-primary)'};">
                        ${displayTitle}
                      </span>
                      ${!n.read ? `<span class="badge badge-critical" style="font-size:10px; padding:1px 5px;">NEW</span>` : ''}
                      <span class="badge ${badgeClass}" style="font-size:11px;">${priority}</span>
                      <span class="badge badge-neutral" style="font-size:11px;">${categoryName}</span>
                      ${isRestricted ? `
                        <span class="badge badge-warning" style="font-size:11px;" title="Active patient consent restriction enforced">
                          ${icons.get('shieldCheck')} Consent Protected
                        </span>
                      ` : ''}
                    </div>

                    <div style="font-size:12.5px; color:#4B5563; margin-top:4px; line-height:1.4;">
                      ${displayDesc}
                    </div>

                    <div style="font-size:11px; color:var(--text-secondary); margin-top:5px; display:flex; gap:12px; align-items:center;">
                      <span>${icons.get('clock')} ${n.time}</span>
                      ${displayPatient ? `<span>• Patient: <strong>${displayPatient}</strong></span>` : ''}
                      <span>• Facility: <strong>St. Jude Medical Center</strong></span>
                    </div>
                  </div>
                </div>

                <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                  ${!n.read ? `
                    <button class="btn btn-secondary btn-sm" onclick="MedoraActions.markNotificationReadAction('${n.id}')" title="Mark as Read">
                      ${icons.get('check')} Read
                    </button>
                  ` : ''}

                  ${isCritical && !n.acknowledged ? `
                    <button class="btn btn-danger btn-sm" onclick="MedoraActions.acknowledgeAlertAction('${n.id}')" title="Acknowledge Alert">
                      Acknowledge
                    </button>
                  ` : ''}

                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNotificationDetailsModal('${n.id}')" title="View Alert Details & Routing Rules">
                    Details
                  </button>

                  ${n.relatedRoute ? `
                    <a href="#${n.relatedRoute}" class="btn btn-primary btn-sm" title="Navigate to relevant module">
                      View ${icons.get('arrowRight')}
                    </a>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function attachEvents() {
      // Tab Switching
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      // Priority Filter
      const pFilter = document.getElementById('notif-priority-filter');
      if (pFilter) {
        pFilter.onchange = (e) => {
          selectedPriority = e.target.value;
          updateView();
        };
      }

      // Category Filter
      const cFilter = document.getElementById('notif-category-filter');
      if (cFilter) {
        cFilter.onchange = (e) => {
          selectedCategory = e.target.value;
          updateView();
        };
      }

      // Search Query
      const sInput = document.getElementById('notif-search-input');
      if (sInput) {
        sInput.oninput = (e) => {
          searchQuery = e.target.value;
          const filtered = getFilteredNotifications();
          const listContainer = document.querySelector('.card:last-child');
          if (listContainer) {
            listContainer.innerHTML = renderNotificationList(filtered);
          }
        };
      }

      // Mark All Read
      const markAllBtn = document.getElementById('btn-mark-all-read');
      if (markAllBtn) {
        markAllBtn.onclick = () => {
          store.markAllNotificationsRead();
          components.showToast('All notifications marked as read', 'success');
          updateView();
        };
      }
    }

    updateView();
  }

  return { render };
})();
