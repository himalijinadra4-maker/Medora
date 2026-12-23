/**
 * MEDORA PLATFORM SUPPORT PANEL — REUSABLE UI COMPONENTS & SHELL
 * Renders sidebar, topbar, icons, badges, KPI cards, modals, and toasts.
 */

window.MedoraComponents = (function() {
  'use strict';

  const Icons = {
    brand: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5l8 7 8-7v14"/></svg>`,
    dashboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    tickets: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`,
    monitoring: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    devices: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`,
    integrations: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    backup: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>`,
    bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
    reports: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>`,
    settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`,
    help: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`,
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    chevronLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    chevronRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
    chevronDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    x: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    alertTriangle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
    shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    key: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    logOut: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
    eye: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
    printer: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
    download: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    clock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    building: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/></svg>`,
    calendar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>`,
    fileText: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><polyline points="14 2 14 8 20 8"/></svg>`
  };

  function getIcon(name) {
    return Icons[name] || Icons.fileText;
  }

  function renderAvatar(name, size = 34) {
    const initials = (name || 'AM').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
    return `
      <div class="avatar-circle" style="width:${size}px; height:${size}px; min-width:${size}px;">
        <svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="20" fill="#303030"/>
          <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="600" font-family="Inter, sans-serif">${initials}</text>
        </svg>
      </div>
    `;
  }

  function renderBadge(label) {
    const l = (label || '').toLowerCase();
    let cls = 'badge-neutral';
    if (l.includes('critical') || l.includes('breached') || l.includes('unavailable') || l.includes('failed') || l.includes('locked') || l.includes('missing') || l.includes('terminated') || l.includes('wiped')) {
      cls = 'badge-crit';
    } else if (l.includes('degraded') || l.includes('high') || l.includes('at risk') || l.includes('escalated') || l.includes('pending') || l.includes('re-enrollment') || l.includes('warning') || l.includes('waiting')) {
      cls = 'badge-warn';
    } else if (l.includes('operational') || l.includes('active') || l.includes('resolved') || l.includes('closed') || l.includes('completed') || l.includes('passed') || l.includes('met') || l.includes('on track') || l.includes('enabled') || l.includes('approved') || l.includes('success') || l.includes('processed')) {
      cls = 'badge-ok';
    }
    return `<span class="badge ${cls}"><span class="badge-dot"></span>${label}</span>`;
  }

  function renderSummaryCard(iconName, label, value, subtext, variant = '', route = '') {
    const cls = variant ? ` ${variant}` : '';
    return `
      <div class="stat-card${cls} ${route ? 'clickable' : ''}" ${route ? `onclick="MedoraRouter.navigate('${route}')"` : ''}>
        <div class="stat-top">
          <span class="stat-label">${label}</span>
          <div class="stat-icon-wrapper">${getIcon(iconName)}</div>
        </div>
        <div class="stat-value">${value}</div>
        <div class="stat-meta">${subtext}</div>
      </div>
    `;
  }

  function renderSidebar(container) {
    if (!container) return;
    const metrics = MedoraStore.getSummaryMetrics();
    const collapsed = MedoraStore.isSidebarCollapsed();
    container.className = `app-sidebar ${collapsed ? 'collapsed' : ''}`;

    const navWorkspace = [
      { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { route: 'user-support', label: 'User Support', icon: 'users', badge: metrics.pendingAccountIssues || '', urgent: metrics.pendingAccountIssues > 0 },
      { route: 'tickets', label: 'Ticket Management', icon: 'tickets', badge: metrics.openTickets || '' },
      { route: 'system-monitoring', label: 'System Monitoring', icon: 'monitoring' },
      { route: 'device-management', label: 'Device Management', icon: 'devices' },
      { route: 'integration-monitoring', label: 'Integration Monitoring', icon: 'integrations', badge: metrics.integrationFailures || '', urgent: metrics.integrationFailures > 0 },
      { route: 'backup-recovery', label: 'Backup & Recovery', icon: 'backup', badge: metrics.backupFailures || '', urgent: metrics.backupFailures > 0 },
      { route: 'reports', label: 'Reports', icon: 'reports' }
    ];

    const navGovernance = [
      { route: 'settings', label: 'Settings', icon: 'settings' },
      { route: 'help-support', label: 'Help & Support', icon: 'help' }
    ];

    const renderItems = items => items.map(it => `
      <div class="nav-link" data-route="${it.route}" onclick="MedoraRouter.navigate('${it.route}')" title="${it.label}">
        <span class="nav-icon">${getIcon(it.icon)}</span>
        <span class="nav-text">${it.label}</span>
        ${it.badge ? `<span class="nav-badge ${it.urgent ? 'badge-urgent' : ''}">${it.badge}</span>` : ''}
      </div>
    `).join('');

    container.innerHTML = `
      <div class="sidebar-header">
        <div class="brand-badge">
          ${getIcon('brand')}
        </div>
        <div class="brand-info">
          <span class="brand-name">MEDORA</span>
          <span class="brand-sub">PLATFORM SUPPORT</span>
        </div>
      </div>
      <div class="sidebar-scroll">
        <div class="nav-section-title">SUPPORT WORKSPACE</div>
        ${renderItems(navWorkspace)}
        <div class="nav-section-title">ACCOUNT &amp; GOVERNANCE</div>
        ${renderItems(navGovernance)}
      </div>
      <div class="sidebar-footer">
        <button type="button" class="sidebar-collapse-btn" onclick="MedoraStore.toggleSidebar()" title="Collapse Sidebar">
          ${collapsed ? getIcon('chevronRight') : getIcon('chevronLeft')}
          <span class="sidebar-collapse-label">Collapse Sidebar</span>
        </button>
      </div>
    `;
  }

  function renderTopBar(container) {
    if (!container) return;
    const profile = MedoraStore.getProfile();
    const activeFacId = MedoraStore.getActiveFacilityId();
    const metrics = MedoraStore.getSummaryMetrics();
    const isOnline = profile.onlineStatus !== 'Offline';

    container.innerHTML = `
      <header class="app-topbar">
        <div class="topbar-left">
          <button type="button" class="topbar-toggle-btn" onclick="MedoraStore.toggleSidebar()" title="Toggle Menu">
            ${getIcon('menu')}
          </button>
          <div class="facility-select-wrap" title="Authorized Facility Scope">
            ${getIcon('building')}
            <select class="facility-select" id="topbar-facility-select" onchange="MedoraStore.setActiveFacilityId(this.value)">
              ${MedoraData.FACILITIES.map(f => `<option value="${f.id}" ${f.id === activeFacId ? 'selected' : ''}>${f.name}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="topbar-center">
          <div class="topbar-search-wrap">
            <span class="topbar-search-icon">${getIcon('search')}</span>
            <input type="text" class="topbar-search-input" id="global-search-input" placeholder="Search tickets, users, devices, alerts..." autocomplete="off" />
            <span class="search-shortcut-badge">Ctrl + K</span>
            <div class="global-search-results" id="global-search-results"></div>
          </div>
        </div>

        <div class="topbar-right">
          <!-- Custom Online/Offline Availability Dropdown (Matches Reception Portal) -->
          <div style="position: relative;">
            <div class="system-status-indicator" id="online-status-trigger" title="Click to toggle Online/Offline availability">
              <span style="width:7px; height:7px; border-radius:50%; background:${isOnline ? '#202020' : '#999999'}; flex-shrink:0;"></span>
              <span style="font-size:12px; color:var(--text-secondary); font-weight:500;">${isOnline ? 'Online' : 'Offline'}</span>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${getIcon('chevronDown')}</span>
            </div>
            <div class="dropdown-menu-popover" id="online-status-popover">
              <div class="online-status-option ${isOnline ? 'active-status' : ''}" onclick="MedoraComponents.updateOnlineStatus('Online')">
                <span style="width:7px; height:7px; border-radius:50%; background:#202020; flex-shrink:0;"></span>
                <span>Online</span>
              </div>
              <div class="online-status-option ${!isOnline ? 'active-status' : ''}" onclick="MedoraComponents.updateOnlineStatus('Offline')">
                <span style="width:7px; height:7px; border-radius:50%; background:#999999; flex-shrink:0;"></span>
                <span>Offline</span>
              </div>
            </div>
          </div>

          <button type="button" class="topbar-icon-btn" onclick="MedoraRouter.navigate('notifications')" title="Technical Alerts &amp; Notifications">
            ${getIcon('bell')}
            ${metrics.unreadAlerts > 0 ? `<span class="notif-count-badge">${metrics.unreadAlerts}</span>` : ''}
          </button>

          <div class="profile-dropdown-wrap">
            <button type="button" class="profile-trigger" id="profile-dropdown-trigger">
              ${renderAvatar(profile.name, 34)}
              <div class="profile-meta">
                <span class="profile-name">${profile.name}</span>
                <span class="profile-id">${profile.staffId}</span>
              </div>
              ${getIcon('chevronDown')}
            </button>
            <div class="dropdown-menu" id="profile-dropdown-menu">
              <button type="button" class="dropdown-item" onclick="MedoraRouter.navigate('profile')">${getIcon('user')} My Profile</button>
              <button type="button" class="dropdown-item" onclick="MedoraRouter.navigate('settings')">${getIcon('settings')} Settings</button>
              <button type="button" class="dropdown-item" onclick="MedoraRouter.navigate('settings?section=leave')">${getIcon('calendar')} Leave &amp; Availability</button>
              <button type="button" class="dropdown-item" onclick="MedoraRouter.navigate('settings?section=security')">${getIcon('key')} Change Password</button>
              <div class="dropdown-divider"></div>
              <button type="button" class="dropdown-item" onclick="MedoraApp.logout()">${getIcon('logOut')} Sign Out</button>
            </div>
          </div>
        </div>
      </header>
    `;

    // Bind online/offline popover
    const statusTrigger = container.querySelector('#online-status-trigger');
    const statusPopover = container.querySelector('#online-status-popover');
    if (statusTrigger && statusPopover) {
      statusTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        statusPopover.classList.toggle('active');
      });
    }

    // Bind dropdown & global search
    const trigger = container.querySelector('#profile-dropdown-trigger');
    const menu = container.querySelector('#profile-dropdown-menu');
    if (trigger && menu) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.toggle('open');
      });
    }

    const searchInput = container.querySelector('#global-search-input');
    const resultsBox = container.querySelector('#global-search-results');
    if (searchInput && resultsBox) {
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
          resultsBox.classList.remove('open');
          resultsBox.innerHTML = '';
          return;
        }
        const hits = [];
        MedoraStore.getTickets().forEach(t => {
          if (t.id.toLowerCase().includes(q) || t.title.toLowerCase().includes(q) || t.reportedBy.toLowerCase().includes(q)) {
            hits.push({ type: 'Ticket', label: `${t.id} — ${t.title}`, sub: t.status, route: `tickets?id=${t.id}` });
          }
        });
        MedoraStore.getUsers().forEach(u => {
          if (u.name.toLowerCase().includes(q) || u.medoraId.toLowerCase().includes(q) || u.staffId.toLowerCase().includes(q)) {
            hits.push({ type: 'User', label: `${u.name} (${u.medoraId})`, sub: `${u.role} · ${u.accountStatus}`, route: `user-support?id=${u.id}` });
          }
        });
        MedoraStore.getDevices().forEach(d => {
          if (d.id.toLowerCase().includes(q) || d.name.toLowerCase().includes(q) || d.assignedUser.toLowerCase().includes(q)) {
            hits.push({ type: 'Device', label: `${d.id} — ${d.name}`, sub: d.assignedUser, route: `device-management?id=${d.id}` });
          }
        });
        MedoraStore.getAlerts().forEach(a => {
          if (a.id.toLowerCase().includes(q) || a.title.toLowerCase().includes(q)) {
            hits.push({ type: 'Alert', label: `${a.id} — ${a.title}`, sub: a.severity, route: `notifications?id=${a.id}` });
          }
        });

        resultsBox.innerHTML = hits.length ? hits.slice(0, 8).map(h => `
          <div class="search-result-item" data-route="${h.route}">
            <div style="min-width:0;">
              <div class="semibold truncate">${h.label}</div>
              <div class="text-sub">${h.sub}</div>
            </div>
            <span class="tag-chip">${h.type}</span>
          </div>
        `).join('') : `<div class="search-result-item"><span class="text-sub">No matching records found.</span></div>`;

        resultsBox.querySelectorAll('.search-result-item[data-route]').forEach(el => {
          el.addEventListener('click', () => {
            resultsBox.classList.remove('open');
            searchInput.value = '';
            MedoraRouter.navigate(el.getAttribute('data-route'));
          });
        });
        resultsBox.classList.add('open');
      });
    }
  }

  function openModal({ title, bodyHtml, footerHtml, size = '', onRender }) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'active-app-modal';
    const sizeCls = size === 'lg' ? 'modal-lg' : (size === 'xl' ? 'modal-xl' : '');
    overlay.innerHTML = `
      <div class="modal-box ${sizeCls}">
        <div class="modal-header">
          <div class="modal-title">${title || 'Platform Support'}</div>
          <button type="button" class="modal-close-btn" id="modal-close-x">${getIcon('x')}</button>
        </div>
        <div class="modal-body">${bodyHtml || ''}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#modal-close-x').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
    if (typeof onRender === 'function') onRender(overlay);
  }

  function closeModal() {
    const m = document.getElementById('active-app-modal');
    if (m) m.remove();
  }

  function showToast(message) {
    let tc = document.getElementById('toast-container');
    if (!tc) {
      tc = document.createElement('div');
      tc.id = 'toast-container';
      tc.className = 'toast-container';
      document.body.appendChild(tc);
    }
    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.innerHTML = `${getIcon('check')} <span>${message}</span>`;
    tc.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3400);
  }

  function updateOnlineStatus(status) {
    MedoraStore.setOnlineStatus(status);
    const popover = document.getElementById('online-status-popover');
    if (popover) popover.classList.remove('active');
    showToast(`Status set to ${status}`);
  }

  return {
    getIcon,
    renderAvatar,
    renderBadge,
    renderSummaryCard,
    renderSidebar,
    renderTopBar,
    updateOnlineStatus,
    openModal,
    closeModal,
    showToast
  };
})();
