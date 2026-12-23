/**
 * MEDORA RECEPTION PORTAL — REUSABLE UI COMPONENTS & SHELL BUILDERS
 * Provides Sidebar, Topbar, Priority Alert Banner, Modals, Toasts, and Slips.
 */

window.MedoraComponents = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  // Sidebar Menu Schema: 11 Workspace Items + 2 Governance Items
  const sidebarSections = [
    {
      title: 'RECEPTION WORKSPACE',
      items: [
        { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
        { route: 'patients', label: 'Patients & Registration', icon: 'registration', badgeKey: 'patients' },
        { route: 'appointments', label: 'Appointments', icon: 'appointments', badgeKey: 'appointments' },
        { route: 'queue', label: 'Queue & Check-in', icon: 'queue', badgeKey: 'queue' },
        { route: 'admissions', label: 'Admissions', icon: 'admissions', badgeKey: 'admissions' },
        { route: 'coordination', label: 'Coordination', icon: 'departments' },
        { route: 'billing', label: 'Billing', icon: 'billing', badgeKey: 'billing' },
        { route: 'reports', label: 'Reports', icon: 'reports' },
        { route: 'messages-alerts', label: 'Messages & Alerts', icon: 'messages', badgeKey: 'messages' },
        { route: 'clinical-alerts', label: 'Clinical Alerts', icon: 'clinical-alerts', badgeKey: 'clinical-alerts' },
        { route: 'consent-management', label: 'Consent Management', icon: 'consent-management', badgeKey: 'consent' }
      ]
    },
    {
      title: 'ACCOUNT & GOVERNANCE',
      items: [
        { route: 'settings', label: 'Settings', icon: 'settings' },
        { route: 'support', label: 'Help & Support', icon: 'helpCircle' }
      ]
    }
  ];

  // Route hierarchy mapping: maps any route or submodule to its active parent sidebar item
  const routeToParentMap = {
    // 1. Dashboard
    'dashboard': 'dashboard',

    // 2. Patients & Registration
    'patients': 'patients',
    'registration': 'patients',
    'search': 'patients',
    'patient-profile': 'patients',
    'identity': 'patients',
    'consent': 'consent-management',
    'guardians': 'patients',
    'documents': 'patients',
    'scanning': 'patients',

    // 3. Appointments
    'appointments': 'appointments',
    'schedules': 'appointments',
    'care-programs': 'appointments',

    // 4. Queue & Check-in
    'queue': 'queue',
    'walkins': 'queue',
    'checkin': 'queue',

    // 5. Admissions
    'admissions': 'admissions',

    // 6. Coordination
    'coordination': 'coordination',
    'departments': 'coordination',
    'referrals': 'coordination',
    'laboratory': 'coordination',
    'pharmacy': 'coordination',

    // 7. Billing
    'billing': 'billing',
    'billing-reports': 'billing',

    // 8. Reports
    'reports': 'reports',

    // 9. Messages & Alerts
    'messages-alerts': 'messages-alerts',
    'messages': 'messages-alerts',
    'notifications': 'messages-alerts',

    // 10. Clinical Alerts
    'clinical-alerts': 'clinical-alerts',

    // 11. Consent Management
    'consent-management': 'consent-management',
    'consent-management/permissions': 'consent-management',

    // 12. Settings
    'settings': 'settings',
    'profile': 'settings',
    'audit': 'settings',
    'auth': 'settings',

    // 13. Help & Support
    'support': 'support',
    'help': 'support',
    'help-support': 'support'
  };

  function getParentRoute(route) {
    if (!route) return 'dashboard';
    const cleanRoute = route.split('?')[0];
    return routeToParentMap[cleanRoute] || 'dashboard';
  }

  function getBadgeValue(key, state) {
    if (!state) return null;
    if (key === 'messages' || key === 'notifications') {
      const count = state.notifications ? state.notifications.filter(n => !n.read).length : 0;
      return count > 0 ? { text: count, urgent: true } : null;
    }
    if (key === 'queue') {
      const waiting = state.queue ? state.queue.filter(q => q.status === 'Waiting').length : 0;
      return waiting > 0 ? { text: waiting, urgent: false } : null;
    }
    if (key === 'patients') {
      const dupCount = (state.duplicateRecords ? state.duplicateRecords.filter(d => !d.facilityId || d.facilityId === state.activeFacilityId).length : 0);
      return dupCount > 0 ? { text: dupCount, urgent: true } : null;
    }
    if (key === 'billing') {
      const pending = state.invoices ? state.invoices.filter(i => i.status === 'Pending').length : 0;
      return pending > 0 ? { text: pending, urgent: false } : null;
    }
    if (key === 'admissions') {
      const reqCount = state.admissions ? state.admissions.filter(a => a.status === 'Pending Bed Assignment' || a.status === 'Admission Requested').length : 0;
      return reqCount > 0 ? { text: reqCount, urgent: false } : null;
    }
    if (key === 'appointments') {
      const todayDate = new Date().toISOString().split('T')[0];
      const todayCount = state.appointments ? state.appointments.filter(a => a.date === todayDate && a.status !== 'Completed' && a.status !== 'Cancelled').length : 0;
      return todayCount > 0 ? { text: todayCount, urgent: false } : null;
    }
    if (key === 'clinical-alerts') {
      const store = window.MedoraStore;
      const activeAlerts = (store && store.getPendingClinicalAlertsCount)
        ? store.getPendingClinicalAlertsCount()
        : (state.clinicalAlerts || []).filter(a => !a.acknowledged && !a.resolved && a.status !== 'Resolved').length;
      return activeAlerts > 0 ? { text: activeAlerts, urgent: true } : null;
    }
    if (key === 'consent') {
      const pendingMissing = (state.consentRecords || []).filter(c => c.status === 'Missing' || c.consentStatus === 'Missing' || c.status === 'Pending Signature' || c.consentStatus === 'Pending').length;
      return pendingMissing > 0 ? { text: pendingMissing, urgent: true } : null;
    }
    return null;
  }

  function renderSidebar(activeRoute) {
    const store = window.MedoraStore;
    const state = store.getState();
    const isCollapsed = state.sidebarCollapsed;
    const activeParent = getParentRoute(activeRoute);

    let sectionsHtml = '';
    sidebarSections.forEach(sec => {
      let itemsHtml = '';
      sec.items.forEach(item => {
        const isActive = activeParent === item.route;
        const badge = item.badgeKey ? getBadgeValue(item.badgeKey, state) : null;
        const badgeHtml = badge 
          ? `<span class="nav-badge ${badge.urgent ? 'badge-urgent' : ''}">${badge.text}</span>` 
          : '';

        itemsHtml += `
          <a class="nav-link ${isActive ? 'active' : ''}" 
             href="#${item.route}" 
             data-route="${item.route}"
             title="${item.label}">
            <div class="nav-icon">
              ${icons.get(item.icon)}
            </div>
            <span class="nav-label">${item.label}</span>
            ${badgeHtml}
            <div class="sidebar-tooltip">${item.label}</div>
          </a>
        `;
      });

      sectionsHtml += `
        <div class="nav-section-title">${sec.title}</div>
        ${itemsHtml}
      `;
    });

    return `
      <aside class="app-sidebar ${isCollapsed ? 'collapsed' : ''}" id="app-sidebar">
        <div class="sidebar-header">
          <div class="brand-badge">
            ${icons.get('brand')}
          </div>
          <div class="brand-info">
            <span class="brand-name">MEDORA</span>
            <span class="brand-sub">RECEPTION PORTAL</span>
          </div>
        </div>

        <div class="sidebar-scroll">
          ${sectionsHtml}
        </div>

        <div class="sidebar-footer">
          <button class="sidebar-toggle-btn" id="sidebar-toggle-btn" title="Toggle Sidebar">
            ${isCollapsed ? icons.get('chevronRight') : icons.get('chevronLeft')}
            <span class="toggle-text">${isCollapsed ? 'Expand' : 'Collapse Sidebar'}</span>
          </button>
        </div>
      </aside>
    `;
  }

  function renderTopbar() {
    const store = window.MedoraStore;
    const state = store.getState();
    const fac = store.getActiveFacility();
    const receptionist = state.receptionist;
    const unreadCount = store.getUnreadNotificationsCount();
    const isOnline = (store.getOnlineStatus ? store.getOnlineStatus() : state.onlineStatus) !== 'Offline';

    return `
      <header class="app-topbar">
        <div class="topbar-left">
          <button class="topbar-sidebar-toggle" id="topbar-sidebar-toggle" title="Toggle Menu">
            ${icons.get('menu')}
          </button>

          <div class="facility-display-wrapper" title="Assigned Facility: St. Jude Medical Center (General Hospital)">
            <span class="facility-static-badge" style="display:inline-flex; align-items:center; gap:8px; padding: 4px 12px; background: #F5F5F5; border: 1px solid #DDDDDD; border-radius: 4px; font-size: 13px; font-weight: 600; color: #111111;">
              <span class="pulse-indicator"></span>
              <span class="facility-name">St. Jude Medical Center</span>
              <span class="facility-badge" style="font-size: 10px; text-transform: uppercase; padding: 2px 6px; background: #262626; color: #FFFFFF; border-radius: 3px; font-weight: 500;">General Hospital</span>
            </span>
          </div>
        </div>

        <div class="topbar-center">
          <div class="global-search-wrapper">
            <div class="global-search-icon">
              ${icons.get('search')}
            </div>
            <input type="text" 
                   class="global-search-input" 
                   id="global-search-input" 
                   placeholder="Search patients, appointments, MRN, invoices..." 
                   autocomplete="off" />
            <span class="search-shortcut-badge">Ctrl + K</span>
            
            <div class="search-results-dropdown" id="search-results-dropdown"></div>
          </div>
        </div>

        <div class="topbar-right">
          <!-- Receptionist Online/Offline Availability Dropdown matching Doctor Portal -->
          <div style="position: relative;">
            <div class="system-status-indicator" id="receptionist-online-status-trigger" style="cursor: pointer; user-select: none; padding: 4px 8px; border-radius: 4px; transition: background 0.15s; display: flex; align-items: center; gap: 6px;" title="Click to toggle Online/Offline availability">
              <span id="status-indicator-dot" style="width:7px; height:7px; border-radius:50%; background:${isOnline ? 'var(--success)' : '#94A3B8'}; flex-shrink:0;"></span>
              <span id="status-indicator-text" style="font-size:12px; color:var(--text-secondary); font-weight:500;">${isOnline ? 'Online' : 'Offline'}</span>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${icons.get('chevronDown')}</span>
            </div>

            <!-- Online/Offline Dropdown Menu -->
            <div class="dropdown-menu-popover" id="online-status-popover" style="width: 140px; padding: 4px 0; z-index: 1000;">
              <div class="online-status-option ${isOnline ? 'active-status' : ''}" style="padding: 8px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 12px; transition: background 0.15s; ${isOnline ? 'background: #F1F5F4; font-weight: 600;' : ''}" onclick="window.MedoraComponents.updateOnlineStatus('Online')">
                <span style="width:7px; height:7px; border-radius:50%; background:var(--success); flex-shrink:0;"></span>
                <span>Online</span>
              </div>
              <div class="online-status-option ${!isOnline ? 'active-status' : ''}" style="padding: 8px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 12px; transition: background 0.15s; ${!isOnline ? 'background: #F1F5F4; font-weight: 600;' : ''}" onclick="window.MedoraComponents.updateOnlineStatus('Offline')">
                <span style="width:7px; height:7px; border-radius:50%; background:#94A3B8; flex-shrink:0;"></span>
                <span>Offline</span>
              </div>
            </div>
          </div>

          <a href="#clinical-alerts" class="icon-btn" title="Clinical Alerts & Reception Notifications" id="notif-btn">
            ${icons.get('bell')}
            ${unreadCount > 0 ? `<span class="badge-counter">${unreadCount}</span>` : ''}
          </a>

          <div class="profile-menu-wrapper">
            <div class="receptionist-profile-trigger" id="receptionist-profile-trigger">
              <div class="receptionist-avatar-circle">
                ${receptionist.avatar ? `<img src="${receptionist.avatar}" class="grayscale-photo" alt="${receptionist.name}" />` : 'OC'}
              </div>
              <div class="receptionist-meta">
                <span class="receptionist-name">${receptionist.name}</span>
                <span class="receptionist-id">${receptionist.staffId}</span>
              </div>
              ${icons.get('chevronDown')}
            </div>

            <div class="profile-dropdown-menu" id="profile-dropdown-menu">
              <div style="padding: 8px 12px; border-bottom: 1px solid var(--border-light);">
                <div style="font-weight: 600; font-size: 13px;">${receptionist.name}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${receptionist.role}</div>
              </div>
              <a class="profile-menu-item" href="#profile">
                ${icons.get('user')}
                <span>My Profile</span>
              </a>
              <a class="profile-menu-item" href="#settings">
                ${icons.get('settings')}
                <span>Account Settings</span>
              </a>
              <a class="profile-menu-item" href="#settings?tab=security">
                ${icons.get('lock')}
                <span>Change Password</span>
              </a>
              <div class="profile-menu-divider"></div>
              <div class="profile-menu-item" id="menu-logout-btn" style="color: var(--critical-text);">
                ${icons.get('logOut')}
                <span>Logout</span>
              </div>
            </div>
          </div>
        </div>
      </header>
    `;
  }

  function renderAlertBanner() {
    const store = window.MedoraStore;
    const banner = (store && store.getActivePriorityBannerAlert)
      ? store.getActivePriorityBannerAlert()
      : (store.getState().activeAlertBanner);

    if (!banner || !banner.visible) {
      return '';
    }

    return `
      <div class="reception-alert-banner" id="reception-alert-banner" data-alert-id="${banner.alertId || ''}">
        <div class="reception-alert-content">
          ${icons.get('alertTriangle')}
          <span><strong>RECEPTION PRIORITY:</strong> ${banner.title} — ${banner.detail}</span>
        </div>
        <div class="reception-alert-actions">
          <button class="btn-alert-ack" id="btn-banner-ack">
            Acknowledge Alert
          </button>
          <button class="btn-alert-desk" id="btn-banner-desk">
            Open Alerts Desk
          </button>
        </div>
      </div>
    `;
  }

  function renderAvatar(name, size = 34) {
    const initials = (name || 'Patient')
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return `
      <div class="avatar-photo" style="width:${size}px; height:${size}px; min-width:${size}px; border-radius:50%; background:#262626; color:#FFFFFF; display:inline-flex; align-items:center; justify-content:center; font-weight:600; font-size:${Math.round(size * 0.38)}px; border:1px solid #DDDDDD;">
        ${initials}
      </div>
    `;
  }

  // --- Modal Helpers ---
  function showModal({ title, bodyHtml, footerHtml, sizeClass = '' }) {
    let overlay = document.getElementById('app-modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'app-modal-overlay';
      overlay.className = 'modal-overlay';
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      <div class="modal-box ${sizeClass}">
        <div class="modal-header">
          <div class="modal-title">${title}</div>
          <button class="modal-close-btn" id="modal-close-trigger" title="Close">
            ${icons.get('x')}
          </button>
        </div>
        <div class="modal-body">
          ${bodyHtml}
        </div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;

    overlay.classList.add('active');

    // Close on X or overlay click
    document.getElementById('modal-close-trigger').onclick = closeModal;
    overlay.onclick = (e) => {
      if (e.target === overlay) closeModal();
    };
  }

  function closeModal() {
    const overlay = document.getElementById('app-modal-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
  }

  // --- Toast Helper ---
  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const iconName = type === 'success' ? 'check' : (type === 'error' ? 'alertTriangle' : 'bell');
    toast.innerHTML = `
      <div style="flex-shrink:0;">${icons.get(iconName)}</div>
      <div style="flex:1;">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // --- Print Slip Trigger ---
  function printSlip(slipHtml) {
    const printWindow = window.open('', '_blank', 'width=650,height=800');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>MEDORA — Official Receipt & Slip</title>
          <link rel="stylesheet" href="css/styles.css" />
          <link rel="stylesheet" href="css/components.css" />
          <style>
            body { background: #FFFFFF; padding: 24px; font-family: 'Inter', sans-serif; }
          </style>
        </head>
        <body>
          ${slipHtml}
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      showToast('Pop-up was blocked. Showing slip in preview dialog instead.', 'warning');
      showModal({
        title: 'Official Slip / Receipt Preview',
        bodyHtml: slipHtml,
        footerHtml: `
          <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
          <button class="btn btn-primary" onclick="window.print()">Print Document</button>
        `,
        sizeClass: 'modal-lg'
      });
    }
  }

  // --- Native CSV Export Helper ---
  function exportCSV(filename, rows) {
    if (!rows || !rows.length) {
      showToast('No records available to export', 'warning');
      return;
    }
    const separator = ',';
    const keys = Object.keys(rows[0]);
    const csvContent =
      keys.join(separator) +
      '\n' +
      rows.map(row => {
        return keys.map(k => {
          let cell = row[k] === null || row[k] === undefined ? '' : row[k];
          cell = cell instanceof Date
            ? cell.toLocaleString()
            : cell.toString().replace(/"/g, '""');
          if (cell.search(/("|,|\n)/g) >= 0) {
            cell = `"${cell}"`;
          }
          return cell;
        }).join(separator);
      }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${rows.length} records to ${filename}`);
  }

  function updateOnlineStatus(s) {
    const store = window.MedoraStore;
    store.setOnlineStatus(s);
    const dot = document.getElementById('status-indicator-dot');
    const text = document.getElementById('status-indicator-text');
    if (dot) dot.style.background = s === 'Offline' ? '#94A3B8' : 'var(--success)';
    if (text) text.textContent = s;
    const popover = document.getElementById('online-status-popover');
    if (popover) popover.classList.remove('active');
    document.querySelectorAll('.online-status-option').forEach(opt => {
      const isThis = opt.textContent.trim().toLowerCase().includes(s.toLowerCase());
      opt.style.background = isThis ? '#F1F5F4' : 'transparent';
      opt.style.fontWeight = isThis ? '600' : 'normal';
    });
    showToast(`Receptionist availability set to ${s}.`, 'info');
  }

  function renderPatientNameLink(name, patientId = '', mrn = '', className = '') {
    const safeName = String(name || 'Patient')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    const lookupKey = String(patientId || mrn || name || '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;');
    const fallbackName = String(name || '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;');
    return `<span class="patient-name-link ${className}" role="button" tabindex="0" onclick="event.stopPropagation(); MedoraActions.openPatientProfile('${lookupKey}', '${fallbackName}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); event.stopPropagation(); MedoraActions.openPatientProfile('${lookupKey}', '${fallbackName}');}" title="Open Patient Details — ${safeName}">${safeName}</span>`;
  }

  return {
    sidebarSections,
    getParentRoute,
    renderSidebar,
    renderTopbar,
    renderAlertBanner,
    renderAvatar,
    renderPatientNameLink,
    updateOnlineStatus,
    showModal,
    closeModal,
    showToast,
    printSlip,
    exportCSV
  };
})();
