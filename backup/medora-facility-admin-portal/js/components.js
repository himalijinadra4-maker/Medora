/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — REUSABLE UI COMPONENTS & SHELL
 * Renders Sidebar (16 items in 5 groups), Topbar, Profile Dropdown,
 * Persistent Critical Emergency Banner, Modals, Confirmation Dialogs, and Toasts.
 */

window.MedoraComponents = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  const sidebarSections = [
    {
      title: 'OVERVIEW',
      items: [
        { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
        { route: 'emergency', label: 'Emergency Workflow', icon: 'emergency', badgeKey: 'emergency' }
      ]
    },
    {
      title: 'HOSPITAL ADMINISTRATION',
      items: [
        { route: 'hospital-management', label: 'Hospital Management', icon: 'hospital' },
        { route: 'staff-management', label: 'Staff Management', icon: 'staff' },
        { route: 'roles-permissions', label: 'Roles & Permissions', icon: 'roles' }
      ]
    },
    {
      title: 'HOSPITAL OPERATIONS',
      items: [
        { route: 'patient-management', label: 'Patient Management', icon: 'patients' },
        { route: 'appointments', label: 'Appointments', icon: 'appointments' },
        { route: 'opd-ipd-beds', label: 'OPD, IPD & Beds', icon: 'beds' },
        { route: 'care-management', label: 'Care Management', icon: 'care' },
        { route: 'task-management', label: 'Task Management', icon: 'tasks', badgeKey: 'tasks' },
        { route: 'department-ops', label: 'Department Operations', icon: 'departments' }
      ]
    },
    {
      title: 'FINANCE & COMMUNICATION',
      items: [
        { route: 'billing-payments', label: 'Billing & Payments', icon: 'billing' },
        { route: 'communication', label: 'Messages & Alerts', icon: 'messages', badgeKey: 'messages' },
        { route: 'reports', label: 'Reports', icon: 'reports' }
      ]
    },
    {
      title: 'GOVERNANCE',
      items: [
        { route: 'privacy-compliance', label: 'Consent Management', icon: 'compliance', badgeKey: 'compliance' },
        { route: 'settings', label: 'Settings', icon: 'settings' },
        { route: 'help-support', label: 'Help & Support', icon: 'helpCircle' }
      ]
    }
  ];

  const routeTitles = {
    'dashboard': 'Hospital Administration Dashboard',
    'emergency': 'Emergency Workflow',
    'hospital-management': 'Hospital Management',
    'staff-management': 'Staff Management',
    'roles-permissions': 'Roles & Permissions',
    'patient-management': 'Patient Management',
    'appointments': 'Appointments',
    'opd-ipd-beds': 'OPD, IPD & Beds',
    'care-management': 'Care Management',
    'task-management': 'Task Management',
    'department-ops': 'Department Operations',
    'billing-payments': 'Billing & Payments',
    'communication': 'Messages & Alerts',
    'reports': 'Reports',
    'privacy-compliance': 'Consent Management',
    'settings': 'Settings & Preferences',
    'help-support': 'Help & Support',
    'notifications': 'Notifications'
  };

  function getBadgeCount(key, state) {
    if (key === 'emergency') {
      return state.emergencyQueue.filter(e => e.isCritical && e.responseStatus !== 'Resolved').length;
    }
    if (key === 'tasks') {
      return state.tasks.filter(t => t.status === 'Escalated' || t.status === 'Pending').length;
    }
    if (key === 'messages') {
      return state.conversations.reduce((sum, c) => sum + (c.unread || 0), 0);
    }
    if (key === 'compliance') {
      return state.consentRequests.filter(r => r.status === 'Pending').length +
             state.exceptionalAccessRequests.filter(r => r.accessStatus === 'Pending Approval').length;
    }
    return 0;
  }

  function renderSidebar(activeParentRoute) {
    const state = window.MedoraStore.getState();
    const collapsed = state.ui.sidebarCollapsed;

    return `
      <aside class="app-sidebar ${collapsed ? 'collapsed' : ''}" id="app-sidebar">
        <div class="sidebar-header">
          <div class="brand-badge">${icons.get('brand')}</div>
          <div class="brand-info">
            <span class="brand-name">MEDORA</span>
            <span class="brand-sub">Facility Admin Portal</span>
          </div>
        </div>
        <nav class="sidebar-scroll" aria-label="Primary Navigation">
          ${sidebarSections.map(sec => `
            <div class="nav-section">
              ${!collapsed ? `<div class="nav-section-title">${sec.title}</div>` : ''}
              ${sec.items.map(item => {
                const isActive = activeParentRoute === item.route;
                const badgeCount = item.badgeKey ? getBadgeCount(item.badgeKey, state) : 0;
                const isEmergency = item.route === 'emergency' && badgeCount > 0;
                return `
                  <a href="#/${item.route}"
                     class="nav-link ${isActive ? 'active' : ''}"
                     title="${item.label}"
                     data-route="${item.route}">
                    <span class="nav-icon">${icons.get(item.icon)}</span>
                    <span class="nav-label">${item.label}</span>
                    ${badgeCount > 0 ? `<span class="nav-badge ${isEmergency ? 'badge-critical' : ''}" style="${isEmergency ? 'background:#DC2626;color:#fff;' : ''}">${badgeCount}</span>` : ''}
                  </a>
                `;
              }).join('')}
            </div>
          `).join('')}
        </nav>
        <div class="sidebar-footer">
          <button type="button" class="sidebar-toggle-btn" id="btn-sidebar-footer-toggle" title="Collapse / Expand Sidebar" style="background:transparent; border:none; color:#999999; cursor:pointer; padding:6px 8px; gap:8px; font-size:12px;">
            ${icons.get('chevronLeft')}
            <span class="nav-label">${collapsed ? 'Expand' : 'Collapse Sidebar'}</span>
          </button>
        </div>
      </aside>
    `;
  }

  function renderTopbar(activeParentRoute) {
    const store = window.MedoraStore;
    const state = store.getState();
    const admin = state.adminProfile;
    const unreadCount = store.getUnreadNotificationCount();
    const authorizedBranches = state.branches.filter(b => admin.authorizedBranches.includes(b.id));
    const activeBranch = authorizedBranches.find(b => b.id === state.ui.activeBranchId) || authorizedBranches[0];
    const initials = admin.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const onlineStatus = state.ui.onlineStatus || 'Online';

    return `
      <header class="app-topbar">
        <div class="topbar-left">
          <button class="topbar-sidebar-toggle" id="btn-sidebar-toggle" title="Toggle Sidebar" aria-label="Toggle Sidebar">
            ${icons.get('menu')}
          </button>

          <div class="facility-selector-wrapper" style="position:relative;">
            <div class="facility-dropdown-trigger" id="facility-trigger" title="Active Workspace: ${state.hospitalProfile.name} (Click to switch branch)">
              <span class="facility-icon-pill">${icons.get('building')}</span>
              <span class="pulse-indicator" title="Active Workspace"></span>
              <span class="facility-name">${state.hospitalProfile.name}</span>
              <span class="facility-badge">${activeBranch ? activeBranch.shortName : 'FACILITY ADMIN'}</span>
              ${authorizedBranches.length > 1 ? `<span style="color:var(--text-muted); display:flex;">${icons.get('chevronDown')}</span>` : ''}
            </div>

            ${authorizedBranches.length > 1 ? `
              <div class="dropdown-menu-popover" id="facility-popover" style="left:0; right:auto; width:310px; overflow:hidden;">
                <div style="padding:9px 14px; border-bottom:1px solid var(--border-light); font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); background:#FAFBFB;">
                  Authorized Facility Branches
                </div>
                ${authorizedBranches.map(b => {
                  const isSel = state.ui.activeBranchId === b.id;
                  return `
                    <div class="facility-option ${isSel ? 'active' : ''}" data-branch-id="${b.id}"
                         style="padding:10px 14px; cursor:pointer; border-bottom:1px solid var(--border-light); display:flex; flex-direction:row; align-items:center; justify-content:space-between; gap:10px; background:${isSel ? '#F1F3F5' : '#FFFFFF'};">
                      <div style="min-width:0;">
                        <div style="font-weight:600; font-size:13px; color:var(--text-primary);">${b.name}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${b.shortName} · ${state.hospitalProfile.name}</div>
                      </div>
                      ${isSel ? `<span style="color:var(--text-primary); display:flex;">${icons.get('check')}</span>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            ` : ''}
          </div>
        </div>

        <div class="topbar-center">
          <div class="global-search-wrapper">
            <span class="global-search-icon">${icons.get('search')}</span>
            <input type="text" class="global-search-input" id="global-search-input"
                   placeholder="Search patients, staff, departments and appointments..." autocomplete="off" />
            <span class="search-shortcut-badge">Ctrl K</span>
            <div class="search-results-dropdown" id="global-search-results"></div>
          </div>
        </div>

        <div class="topbar-right">
          <div style="position:relative;">
            <div class="system-status-indicator" id="admin-online-status-trigger" style="cursor:pointer; user-select:none; padding:4px 8px; border-radius:4px; display:flex; align-items:center; gap:6px;" title="Click to toggle Online/Offline availability">
              <span style="width:7px; height:7px; border-radius:50%; background:${onlineStatus === 'Offline' ? '#94A3B8' : 'var(--success)'}; flex-shrink:0;"></span>
              <span style="font-size:12px; color:var(--text-secondary); font-weight:500;">${onlineStatus}</span>
              <span style="color:var(--text-muted); display:flex;">${icons.get('chevronDown')}</span>
            </div>
            <div class="dropdown-menu-popover" id="online-status-popover" style="width:140px; padding:4px 0;">
              ${['Online', 'Offline'].map(st => `
                <div class="online-status-option" data-online-status="${st}" style="padding:8px 12px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12px; ${onlineStatus === st ? 'background:#F1F5F4; font-weight:600;' : ''}">
                  <span style="width:7px; height:7px; border-radius:50%; background:${st === 'Online' ? 'var(--success)' : '#94A3B8'};"></span>
                  <span>${st}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <button class="icon-btn topbar-notif-btn" id="btn-topbar-notifications" title="Notifications">
            ${icons.get('bell')}
            ${unreadCount > 0 ? `<span class="badge-counter">${unreadCount}</span>` : ''}
          </button>

          <div class="profile-menu-wrapper" style="position:relative;">
            <div class="doctor-profile-trigger" id="btn-profile-dropdown" role="button" tabindex="0">
              <div class="doctor-avatar-circle" style="background:#272A28; color:#FFFFFF; font-size:12px;">
                ${admin.avatar ? `<img src="${admin.avatar}" alt="${admin.name}" />` : initials}
              </div>
              <div class="doctor-meta">
                <span class="doctor-name">${admin.name}</span>
                <span class="doctor-license">${admin.adminId} · ${admin.designation}</span>
              </div>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${icons.get('chevronDown')}</span>
            </div>

            <div class="dropdown-menu-popover" id="profile-dropdown-menu" style="width:245px; padding:0;">
              <div style="padding:12px 14px; border-bottom:1px solid var(--border-light);">
                <div style="font-weight:600; font-size:13px;">${admin.name}</div>
                <div style="font-size:11px; color:var(--text-secondary);">${admin.designation} (${admin.assignedRole})</div>
                <div style="font-size:10.5px; color:var(--text-primary); font-family:monospace; font-weight:600; margin-top:3px;">Admin ID: ${admin.adminId}</div>
              </div>
              <div style="padding:6px 0;">
                <a href="#/settings/profile" class="profile-menu-item" style="display:flex; align-items:center; gap:8px;">
                  ${icons.get('user')} <span>My Profile</span>
                </a>
                <a href="#/settings/facility" class="profile-menu-item" style="display:flex; align-items:center; gap:8px;">
                  ${icons.get('settings')} <span>Settings & Preferences</span>
                </a>
                <a href="#/settings/security" class="profile-menu-item" style="display:flex; align-items:center; gap:8px;">
                  ${icons.get('lock')} <span>Security</span>
                </a>
                <div class="profile-menu-divider"></div>
                <button type="button" class="profile-menu-item" id="btn-dropdown-signout" style="width:100%; border:none; background:transparent; color:var(--critical); text-align:left; display:flex; align-items:center; gap:8px;">
                  ${icons.get('logOut')} <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
    `;
  }

  function renderCriticalEmergencyBanner(activeParentRoute) {
    const state = window.MedoraStore.getState();
    const activeCritical = state.emergencyQueue.filter(e => e.isCritical && e.responseStatus !== 'Resolved');
    if (!activeCritical.length || activeParentRoute === 'emergency') return '';

    const first = activeCritical[0];
    const pat = window.MedoraStore.getPatient(first.patientId);
    return `
      <div class="reception-alert-banner" role="alert">
        <div class="reception-alert-content">
          <span>${icons.get('alertTriangle')}</span>
          <span>
            <strong>CRITICAL EMERGENCY ALERT:</strong>
            Ref ${first.id} — ${pat ? pat.name : first.patientId} (${first.priority}) • ${first.escalationStatus} • ${first.acknowledged ? 'Acknowledged' : 'Unacknowledged'}
          </span>
        </div>
        <div class="reception-alert-actions">
          ${!first.acknowledged ? `<button type="button" class="btn-alert-ack" id="btn-banner-ack-emergency" data-emg-id="${first.id}">Acknowledge Alert</button>` : ''}
          <a href="#/emergency" class="btn-alert-desk" style="display:inline-flex; align-items:center;">Open Alerts Desk</a>
        </div>
      </div>
    `;
  }

  function bindShellEvents() {
    const store = window.MedoraStore;
    const toggleBtn = document.getElementById('btn-sidebar-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        store.update(s => { s.ui.sidebarCollapsed = !s.ui.sidebarCollapsed; });
      });
    }
    const footerToggleBtn = document.getElementById('btn-sidebar-footer-toggle');
    if (footerToggleBtn) {
      footerToggleBtn.addEventListener('click', () => {
        store.update(s => { s.ui.sidebarCollapsed = !s.ui.sidebarCollapsed; });
      });
    }

    const facTrigger = document.getElementById('facility-trigger');
    const facPopover = document.getElementById('facility-popover');
    if (facTrigger && facPopover) {
      facTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        facPopover.classList.toggle('active');
      });
      facPopover.querySelectorAll('[data-branch-id]').forEach(opt => {
        opt.addEventListener('click', () => {
          const branchId = opt.getAttribute('data-branch-id');
          store.update(s => {
            s.ui.activeBranchId = branchId;
            store.addAuditLog('Branch Switch', 'Administration', 'Success', `Switched authorized branch context to ${branchId}.`);
          });
          showToast(`Switched branch context to ${store.getActiveBranchName()}`, 'info');
        });
      });
    }

    const statusTrigger = document.getElementById('admin-online-status-trigger');
    const statusPopover = document.getElementById('online-status-popover');
    if (statusTrigger && statusPopover) {
      statusTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        statusPopover.classList.toggle('active');
      });
      statusPopover.querySelectorAll('[data-online-status]').forEach(opt => {
        opt.addEventListener('click', () => {
          const val = opt.getAttribute('data-online-status');
          store.update(s => { s.ui.onlineStatus = val; });
          showToast(`Administrator status updated to ${val}`, 'info');
        });
      });
    }

    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    if (searchInput && searchResults) {
      const runGlobalSearch = (q) => {
        const term = (q || '').trim().toLowerCase();
        if (!term) { searchResults.classList.remove('active'); searchResults.innerHTML = ''; return; }
        const st = store.getState();
        const pats = st.patients.filter(p => p.name.toLowerCase().includes(term) || p.id.toLowerCase().includes(term) || (p.mrn || '').toLowerCase().includes(term)).slice(0, 4);
        const staffs = st.staff.filter(s => s.name.toLowerCase().includes(term) || s.id.toLowerCase().includes(term) || s.role.toLowerCase().includes(term)).slice(0, 4);
        const depts = st.departments.filter(d => d.name.toLowerCase().includes(term)).slice(0, 3);
        let html = '';
        if (pats.length) {
          html += `<div class="search-result-group-title">Patients</div>` + pats.map(p => `<div class="search-result-item" data-nav="patient-management"><span><strong>${p.name}</strong> <span style="color:var(--text-muted);font-size:11px;">${p.id}</span></span><span class="badge badge-neutral">Patient</span></div>`).join('');
        }
        if (staffs.length) {
          html += `<div class="search-result-group-title">Staff</div>` + staffs.map(s => `<div class="search-result-item" data-nav="staff-management"><span><strong>${s.name}</strong> <span style="color:var(--text-muted);font-size:11px;">${s.role}</span></span><span class="badge badge-neutral">${s.id}</span></div>`).join('');
        }
        if (depts.length) {
          html += `<div class="search-result-group-title">Departments</div>` + depts.map(d => `<div class="search-result-item" data-nav="hospital-management"><span><strong>${d.name}</strong></span><span class="badge badge-neutral">Dept</span></div>`).join('');
        }
        if (!html) html = `<div style="padding:14px; font-size:12px; color:var(--text-muted); text-align:center;">No matching records found.</div>`;
        searchResults.innerHTML = html;
        searchResults.classList.add('active');
        searchResults.querySelectorAll('[data-nav]').forEach(item => {
          item.addEventListener('click', () => {
            searchResults.classList.remove('active');
            window.location.hash = `#/${item.getAttribute('data-nav')}`;
          });
        });
      };
      searchInput.addEventListener('input', (e) => runGlobalSearch(e.target.value));
      searchInput.addEventListener('click', (e) => e.stopPropagation());
      if (!window.__medoraCtrlKBound) {
        window.__medoraCtrlKBound = true;
        document.addEventListener('keydown', (e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            const inp = document.getElementById('global-search-input');
            if (inp) inp.focus();
          }
        });
      }
    }

    const ackBannerBtn = document.getElementById('btn-banner-ack-emergency');
    if (ackBannerBtn) {
      ackBannerBtn.addEventListener('click', () => {
        const emgId = ackBannerBtn.getAttribute('data-emg-id');
        store.update(s => {
          const item = s.emergencyQueue.find(e => e.id === emgId);
          if (item) {
            item.acknowledged = true;
            if (item.responseStatus === 'Pending') item.responseStatus = 'Active Response';
            store.addAuditLog('Emergency Acknowledged', 'Emergency', 'Success', `Acknowledged critical emergency ${emgId} from persistent top alert banner.`);
          }
        });
        showToast(`Critical emergency ${emgId} acknowledged.`, 'success');
      });
    }

    const notifBtn = document.getElementById('btn-topbar-notifications');
    if (notifBtn) {
      notifBtn.addEventListener('click', () => {
        window.location.hash = '#/notifications';
      });
    }

    const profileBtn = document.getElementById('btn-profile-dropdown');
    const profileMenu = document.getElementById('profile-dropdown-menu');
    if (profileBtn && profileMenu) {
      profileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profileMenu.classList.toggle('active');
      });
    }

    document.addEventListener('click', () => {
      if (facPopover) facPopover.classList.remove('active');
      if (statusPopover) statusPopover.classList.remove('active');
      if (profileMenu) profileMenu.classList.remove('active');
      if (searchResults) searchResults.classList.remove('active');
    });

    const signOutBtn = document.getElementById('btn-dropdown-signout');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', () => {
        signOut();
      });
    }
  }

  function signOut() {
    const store = window.MedoraStore;
    store.update(s => {
      store.addAuditLog('Login History', 'Authentication', 'Signed Out', 'Facility Administrator ended demonstration session.');
      s.auth.isAuthenticated = false;
      s.auth.mfaVerified = false;
    });
    window.location.hash = '#/login';
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = 'background:#1F2937;color:#fff;padding:10px 14px;border-radius:8px;font-size:12.5px;box-shadow:0 6px 18px rgba(0,0,0,0.16);display:flex;align-items:center;gap:8px;margin-top:8px;max-width:380px;';
    if (type === 'error') toast.style.background = '#B91C1C';
    if (type === 'warning') toast.style.background = '#B45309';
    if (type === 'success') toast.style.background = '#15803D';
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3400);
  }

  function openModal({ title, bodyHtml, footerHtml = '', width = '560px', onMount = null }) {
    const overlay = document.getElementById('app-modal-overlay');
    if (!overlay) return;
    overlay.innerHTML = `
      <div class="modal-dialog" style="max-width:${width}; width:94%; background:#fff; border-radius:10px; border:1px solid var(--border-color); box-shadow:var(--shadow-modal); overflow:hidden;">
        <div class="modal-header" style="display:flex; align-items:center; justify-content:space-between; padding:14px 18px; border-bottom:1px solid var(--border-light);">
          <h3 style="margin:0; font-size:15px; font-weight:600;">${title}</h3>
          <button type="button" class="btn-icon-only" id="btn-close-modal" aria-label="Close Modal">${icons.get('x')}</button>
        </div>
        <div class="modal-body" style="padding:18px; max-height:72vh; overflow-y:auto;">
          ${bodyHtml}
        </div>
        ${footerHtml ? `<div class="modal-footer" style="padding:12px 18px; border-top:1px solid var(--border-light); display:flex; justify-content:flex-end; gap:8px; background:#FAFAFA;">${footerHtml}</div>` : ''}
      </div>
    `;
    overlay.classList.add('open', 'active');
    overlay.style.display = 'flex';
    const closeBtn = document.getElementById('btn-close-modal');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    overlay.onclick = (e) => { if (e.target === overlay) closeModal(); };
    if (typeof onMount === 'function') onMount(overlay);
  }

  function closeModal() {
    const overlay = document.getElementById('app-modal-overlay');
    if (!overlay) return;
    overlay.classList.remove('open', 'active');
    overlay.style.display = 'none';
    overlay.innerHTML = '';
  }

  function confirmAction({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
    openModal({
      title,
      width: '440px',
      bodyHtml: `<p style="font-size:13px; color:var(--text-primary); line-height:1.5;">${message}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" id="btn-confirm-cancel">Cancel</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" id="btn-confirm-ok">${confirmLabel}</button>
      `,
      onMount: () => {
        document.getElementById('btn-confirm-cancel').onclick = closeModal;
        document.getElementById('btn-confirm-ok').onclick = () => {
          closeModal();
          if (onConfirm) onConfirm();
        };
      }
    });
  }

  function renderRestrictedNotice(title, detail) {
    return `
      <div class="card" style="padding:16px; border-left:4px solid var(--warning); background:#FFFBEB;">
        <div style="display:flex; align-items:center; gap:8px; font-weight:600; color:#92400E; margin-bottom:4px;">
          ${icons.get('lock')} ${title}
        </div>
        <div style="font-size:12.5px; color:#78350F;">${detail}</div>
      </div>
    `;
  }

  function formatCurrency(amount) {
    const curr = window.MedoraStore.getState().hospitalProfile.billingRules.currency || 'GHS';
    return `${curr} ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function renderSearchableSelect({ id, options = [], value = '', placeholder = 'Select...', searchPlaceholder = 'Search...', onChangeAttr = '' }) {
    const selected = options.find(o => String(o.value) === String(value));
    const displayLabel = selected ? selected.label : placeholder;
    return `
      <div class="searchable-select-wrap" data-ss-id="${id}">
        <input type="hidden" id="${id}" value="${value || ''}" ${onChangeAttr} />
        <button type="button" class="searchable-select-trigger" id="${id}-trigger">
          <span class="ss-label" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:${selected ? 'var(--text-primary)' : 'var(--text-muted)'};">${displayLabel}</span>
          <span style="color:var(--text-muted); display:flex; flex-shrink:0;">${icons.get('chevronDown')}</span>
        </button>
        <div class="searchable-select-dropdown" id="${id}-dropdown">
          <div class="searchable-select-search">
            <input type="text" placeholder="${searchPlaceholder}" class="ss-search-input" autocomplete="off" />
          </div>
          <div class="searchable-select-list">
            ${options.map(o => `
              <div class="searchable-select-option ${String(o.value) === String(value) ? 'selected' : ''}" data-val="${o.value}" data-search="${(o.searchText || o.label).toLowerCase()}">
                <span>${o.label}</span>
                ${o.meta ? `<span style="font-size:11px; color:var(--text-muted);">${o.meta}</span>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function bindSearchableSelects(root = document, onSelectCb = null) {
    root.querySelectorAll('.searchable-select-wrap').forEach(wrap => {
      const id = wrap.getAttribute('data-ss-id');
      const hidden = wrap.querySelector(`#${id}`);
      const trigger = wrap.querySelector('.searchable-select-trigger');
      const dropdown = wrap.querySelector('.searchable-select-dropdown');
      const searchIn = wrap.querySelector('.ss-search-input');
      const labelSpan = wrap.querySelector('.ss-label');
      if (!hidden || !trigger || !dropdown) return;

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.searchable-select-dropdown.open').forEach(d => {
          if (d !== dropdown) d.classList.remove('open');
        });
        dropdown.classList.toggle('open');
        if (dropdown.classList.contains('open') && searchIn) {
          searchIn.value = '';
          wrap.querySelectorAll('.searchable-select-option').forEach(o => { o.style.display = 'flex'; });
          setTimeout(() => searchIn.focus(), 20);
        }
      });

      if (searchIn) {
        searchIn.addEventListener('click', (e) => e.stopPropagation());
        searchIn.addEventListener('input', () => {
          const q = searchIn.value.trim().toLowerCase();
          wrap.querySelectorAll('.searchable-select-option').forEach(o => {
            const txt = o.getAttribute('data-search') || '';
            o.style.display = (!q || txt.includes(q)) ? 'flex' : 'none';
          });
        });
      }

      wrap.querySelectorAll('.searchable-select-option').forEach(opt => {
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          const val = opt.getAttribute('data-val');
          const lbl = opt.querySelector('span')?.textContent || val;
          hidden.value = val;
          if (labelSpan) {
            labelSpan.textContent = lbl;
            labelSpan.style.color = 'var(--text-primary)';
          }
          wrap.querySelectorAll('.searchable-select-option').forEach(o => o.classList.remove('selected'));
          opt.classList.add('selected');
          dropdown.classList.remove('open');
          hidden.dispatchEvent(new Event('change', { bubbles: true }));
          if (typeof onSelectCb === 'function') onSelectCb(id, val, lbl);
        });
      });
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.searchable-select-dropdown.open').forEach(d => d.classList.remove('open'));
    });
  }

  return {
    sidebarSections,
    renderSidebar,
    renderTopbar,
    renderCriticalEmergencyBanner,
    bindShellEvents,
    signOut,
    showToast,
    openModal,
    closeModal,
    confirmAction,
    renderRestrictedNotice,
    formatCurrency,
    renderSearchableSelect,
    bindSearchableSelects
  };
})();
