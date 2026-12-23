/**
 * MEDORA AHP PORTAL — SHARED UI COMPONENTS & SHELL
 * Reuses exact MEDORA Doctor Portal sidebar, topbar, icons, badges, modals & theme vars.
 */

window.MedoraComponents = (function() {
  'use strict';

  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    patients: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    assessments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>',
    therapy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    scheduling: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    referrals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    telemedicine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    consent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>',
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    paperclip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>'
  };

  // Exact 11 AHP Sidebar Modules (No Profile/Settings/Auth/Context Switch modules)
  const NAV_ITEMS = [
    { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { route: 'patients', label: 'Patients', icon: 'patients' },
    { route: 'assessments', label: 'Assessment & Docs', icon: 'assessments' },
    { route: 'therapy-plans', label: 'Therapy Plans', icon: 'therapy' },
    { route: 'scheduling', label: 'Session Scheduling', icon: 'scheduling' },
    { route: 'tasks', label: 'Task Management', icon: 'tasks' },
    { route: 'referrals', label: 'Referral Management', icon: 'referrals' },
    { route: 'messages', label: 'Messages & Alerts', icon: 'messages' },
    { route: 'telemedicine', label: 'Telemedicine', icon: 'telemedicine' },
    { route: 'consent', label: 'Consent Management', icon: 'consent' },
    { route: 'reports', label: 'Reports', icon: 'reports' }
  ];

  const ROUTE_TITLES = {
    'dashboard': 'Dashboard',
    'patients': 'Patients',
    'assessments': 'Assessment & Documentation',
    'therapy-plans': 'Therapy Plans',
    'scheduling': 'Session Scheduling',
    'tasks': 'Task Management',
    'referrals': 'Referral Management',
    'messages': 'Messages & Alerts',
    'telemedicine': 'Telemedicine',
    'consent': 'Consent Management',
    'reports': 'Reports',
    'profile': 'My Profile',
    'settings': 'Settings'
  };

  function getIcon(name) {
    return ICONS[name] || ICONS.assessments;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function applyFacilityTheme(fac) {
    if (!fac || !fac.theme) return;
    const r = document.documentElement.style;
    r.setProperty('--facility-primary', fac.theme.primary);
    r.setProperty('--facility-secondary', fac.theme.secondary);
    r.setProperty('--facility-accent', fac.theme.accent);
    r.setProperty('--facility-sidebar', fac.theme.sidebar);
    r.setProperty('--facility-active', fac.theme.primary);
    r.setProperty('--facility-hover', fac.theme.hover);
    r.setProperty('--facility-border', fac.theme.border);
    r.setProperty('--facility-kpi-bg', fac.theme.kpiBg);
    r.setProperty('--facility-kpi-border', fac.theme.kpiBorder);
  }

  function renderSidebar(el) {
    const pendingRefs = MedoraStore.getReferrals().filter(r => r.direction === 'Incoming' && r.status === 'Pending').length;
    const unreadMsgs = MedoraStore.getMessages().reduce((s, m) => s + (m.unread || 0), 0);
    const overdueTasks = MedoraStore.getTasks().filter(t => t.isOverdue).length;

    el.innerHTML = `
      <div class="sidebar-header-wire">
        <div class="sidebar-m-mark">M</div>
        <div class="sidebar-brand-text">
          <span class="sidebar-brand-title">MEDORA</span>
          <span class="sidebar-brand-sub">ALLIED HEALTH PORTAL</span>
        </div>
      </div>
      <div class="sidebar-scroll">
        <div class="nav-section-title">Allied Health Workspace</div>
        ${NAV_ITEMS.map(item => {
          let badge = 0;
          if (item.route === 'referrals') badge = pendingRefs;
          if (item.route === 'messages') badge = unreadMsgs;
          if (item.route === 'tasks') badge = overdueTasks;
          return `
            <a class="nav-link" data-route="${item.route}" onclick="MedoraRouter.navigate('${item.route}')">
              <span class="nav-icon">${getIcon(item.icon)}</span>
              <span class="nav-label">${item.label}</span>
              ${badge > 0 ? `<span class="nav-badge">${badge}</span>` : ''}
              <span class="sidebar-tooltip">${item.label}</span>
            </a>
          `;
        }).join('')}
        <div class="nav-section-title" style="margin-top:12px;">Account &amp; Governance</div>
        <a class="nav-link" data-route="settings" onclick="MedoraRouter.navigate('settings')">
          <span class="nav-icon">${getIcon('settings')}</span>
          <span class="nav-label">Settings</span>
          <span class="sidebar-tooltip">Settings</span>
        </a>
      </div>
      <div class="sidebar-footer">
        <button class="sidebar-toggle-btn" id="btn-sidebar-collapse" type="button" onclick="MedoraComponents.toggleSidebar()">
          <span class="nav-icon">${getIcon('chevronLeft')}</span>
          <span class="toggle-text">Collapse Sidebar</span>
        </button>
      </div>
    `;
  }

  function toggleSidebar() {
    const sb = document.getElementById('app-sidebar');
    if (sb) sb.classList.toggle('collapsed');
  }

  function renderTopBar(el) {
    const user = MedoraStore.getCurrentUser();
    const fac = MedoraStore.getActiveFacility();
    const authFacs = MedoraStore.getAuthorizedFacilities();
    const notifs = MedoraStore.getNotifications();
    const unread = notifs.filter(n => !n.read).length;
    const initials = user ? user.fullName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase() : 'EV';

    el.innerHTML = `
      <div class="app-topbar">
        <div class="topbar-left" style="gap:12px;">
          <button class="topbar-sidebar-toggle" type="button" onclick="MedoraComponents.toggleSidebar()" title="Toggle sidebar">
            ${getIcon('menu')}
          </button>
          <div style="position:relative;">
            <button type="button" class="facility-dropdown-trigger" id="btn-facility-menu">
              <span class="facility-icon-pill">${getIcon('building')}</span>
              <span class="pulse-indicator"></span>
              <span class="facility-name">${esc(fac.name)}</span>
              ${fac.isPrivatePractice ? '<span class="facility-badge">Private</span>' : ''}
              ${getIcon('chevronDown')}
            </button>
            <div class="dropdown-menu-popover" id="facility-popover" style="left:0; right:auto; min-width:270px; padding:6px;">
              <div style="padding:6px 10px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Switch Active Context</div>
              ${authFacs.map(f => `
                <button type="button" class="dropdown-item" style="width:100%; text-align:left; padding:8px 10px; border-radius:6px; display:flex; align-items:center; justify-content:space-between; background:${f.id === fac.id ? 'var(--facility-secondary)' : 'transparent'};" onclick="MedoraApp.requestContextSwitch('${f.id}')">
                  <div>
                    <div style="font-size:12.5px; font-weight:600; color:var(--text-primary);">${esc(f.name)}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${esc(f.type)}</div>
                  </div>
                  ${f.id === fac.id ? `<span style="color:var(--facility-primary);">${getIcon('check')}</span>` : ''}
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="topbar-center">
          <div class="global-search-wrapper">
            <span class="global-search-icon">${getIcon('search')}</span>
            <input type="text" class="global-search-input" id="ahp-global-search" placeholder="Search patients, sessions, MRN, referrals..." autocomplete="off" />
            <span class="search-shortcut-badge">Ctrl + K</span>
            <div class="search-results-dropdown" id="ahp-search-results"></div>
          </div>
        </div>

        <div class="topbar-right" style="gap:12px;">
          <div style="position:relative;">
            <button type="button" class="icon-btn" id="btn-notif-menu" title="Notifications">
              ${getIcon('bell')}
              ${unread > 0 ? `<span class="badge-counter">${unread}</span>` : ''}
            </button>
            <div class="dropdown-menu-popover" id="notif-popover" style="min-width:320px; padding:6px;">
              <div style="padding:8px 10px; border-bottom:1px solid var(--border-light); font-weight:600; font-size:12.5px;">Notifications (${unread} unread)</div>
              <div style="max-height:280px; overflow-y:auto;">
                ${notifs.length === 0 ? '<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications for this context.</div>' :
                  notifs.map(n => `
                    <button type="button" style="width:100%; text-align:left; padding:9px 10px; border-bottom:1px solid var(--border-light); background:${n.read ? '#fff' : '#F5F5F5'};" onclick="MedoraStore.markNotificationRead('${n.id}'); MedoraRouter.navigate('${n.route || 'dashboard'}');">
                      <div style="font-size:12px; font-weight:${n.read ? '500' : '600'}; color:var(--text-primary);">${esc(n.title)}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">${esc(n.detail)}</div>
                      <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${esc(n.time)}</div>
                    </button>
                  `).join('')}
              </div>
            </div>
          </div>

          <div style="position:relative;">
            <button type="button" class="doctor-profile-trigger" id="btn-profile-menu">
              <div class="doctor-avatar-circle">
                ${user && user.photoDataUrl ? `<img src="${user.photoDataUrl}" class="avatar-photo" alt="${esc(initials)}" />` : esc(initials)}
              </div>
              <div class="doctor-meta">
                <span class="doctor-name">${user ? esc(user.fullName) : 'Elena Vance'}</span>
                <span class="doctor-license">${user ? esc(user.id) : 'AHP-PT-1042'}</span>
              </div>
              ${getIcon('chevronDown')}
            </button>
            <div class="dropdown-menu-popover" id="profile-popover">
              <div class="profile-pop-header">
                <div class="profile-pop-name">${user ? esc(user.fullName) : 'Elena Vance'}</div>
                <div class="profile-pop-id">${user ? esc(user.id) : 'AHP-PT-1042'}</div>
              </div>
              <button type="button" class="profile-pop-item" onclick="MedoraRouter.navigate('profile'); MedoraComponents.closeAllPopovers();">${getIcon('user')}<span>My Profile</span></button>
              <button type="button" class="profile-pop-item" onclick="MedoraRouter.navigate('settings'); MedoraComponents.closeAllPopovers();">${getIcon('settings')}<span>Settings</span></button>
              <button type="button" class="profile-pop-item" onclick="MedoraAuthPage.openChangePasswordModal(); MedoraComponents.closeAllPopovers();">${getIcon('lock')}<span>Change Password</span></button>
              <div class="profile-pop-divider"></div>
              <button type="button" class="profile-pop-item" onclick="MedoraApp.handleLogout();">${getIcon('logout')}<span>Logout</span></button>
            </div>
          </div>
        </div>
      </div>
    `;

    bindPopover('btn-facility-menu', 'facility-popover');
    bindPopover('btn-notif-menu', 'notif-popover');
    bindPopover('btn-profile-menu', 'profile-popover');
    bindGlobalSearch();
  }

  function bindGlobalSearch() {
    const input = document.getElementById('ahp-global-search');
    const results = document.getElementById('ahp-search-results');
    if (!input || !results) return;

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { results.classList.remove('active'); results.innerHTML = ''; return; }
      const hits = [];
      MedoraStore.getPatients().forEach(p => {
        if (p.name.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q)) {
          hits.push({ label: p.name, meta: p.mrn + ' · Patient', route: 'patients?patientId=' + p.id });
        }
      });
      MedoraStore.getSessions().forEach(s => {
        if (s.patientName.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.type.toLowerCase().includes(q)) {
          hits.push({ label: s.patientName + ' — ' + s.type, meta: s.date + ' ' + s.startTime, route: 'scheduling?id=' + s.id });
        }
      });
      MedoraStore.getReferrals().forEach(r => {
        if (r.patientName.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || r.mrn.toLowerCase().includes(q)) {
          hits.push({ label: r.id + ' — ' + r.patientName, meta: 'Referral · ' + r.status, route: 'referrals?id=' + r.id });
        }
      });
      results.innerHTML = hits.length
        ? hits.slice(0, 8).map(h => `<button type="button" class="search-result-item" onclick="MedoraRouter.navigate('${h.route}'); document.getElementById('ahp-search-results').classList.remove('active');"><span class="semibold">${esc(h.label)}</span><span class="text-sub">${esc(h.meta)}</span></button>`).join('')
        : '<div style="padding:12px;text-align:center;color:#737373;font-size:12px;">No matching records in active context.</div>';
      results.classList.add('active');
    });

    input.addEventListener('click', (e) => e.stopPropagation());
    results.addEventListener('click', (e) => e.stopPropagation());
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      const input = document.getElementById('ahp-global-search');
      if (input) { e.preventDefault(); input.focus(); input.select(); }
    }
  });

  function renderContextBanner(el) {
    const fac = MedoraStore.getActiveFacility();
    const user = MedoraStore.getCurrentUser();
    if (!el || !fac) return;
    el.innerHTML = `
      <div class="ahp-context-banner ${fac.isPrivatePractice ? 'private-mode' : ''}">
        <div class="ahp-context-banner-left">
          <span class="ahp-context-dot"></span>
          <strong>Active Clinical Context:</strong> ${esc(fac.name)} (${esc(fac.type)})
          <span style="color:var(--text-muted);">|</span>
          <span>Discipline: <strong>${user ? esc(user.discipline) : ''}</strong></span>
        </div>
        <div style="font-size:11px; color:var(--text-secondary);">Facility-scoped records &amp; consent enforced</div>
      </div>
    `;
  }

  function updateTopbarTitle(path) {
    const el = document.getElementById('topbar-page-title');
    if (el) el.textContent = ROUTE_TITLES[path.split('/')[0]] || 'Dashboard';
  }

  function bindPopover(btnId, popId) {
    const btn = document.getElementById(btnId);
    const pop = document.getElementById(popId);
    if (!btn || !pop) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasActive = pop.classList.contains('active');
      closeAllPopovers();
      if (!wasActive) pop.classList.add('active');
    });
  }

  function closeAllPopovers() {
    document.querySelectorAll('.dropdown-menu-popover.active').forEach(p => p.classList.remove('active'));
  }

  document.addEventListener('click', closeAllPopovers);

  function renderBadge(status) {
    const s = String(status || 'Unknown');
    const low = s.toLowerCase();
    // Reception Portal wireframe selective semantic colors
    let cls = 'background:#F5F5F5;color:#262626;border:1px solid #D4D4D4;';
    if (['active', 'completed', 'accepted', 'granted', 'verified', 'achieved', 'approved', 'authorized'].includes(low)) {
      cls = 'background:#DCFCE7;color:#15803D;border:1px solid #BBF7D0;';
    } else if (['pending', 'draft', 'restricted', 'high', 'no-show', 'on hold', 'awaiting verification', 'warning'].includes(low)) {
      cls = 'background:#FEF3C7;color:#B45309;border:1px solid #FDE68A;';
    } else if (['urgent', 'overdue', 'declined', 'cancelled', 'expired', 'closed', 'rejected', 'rejected / restricted', 'critical'].includes(low)) {
      cls = 'background:#FEE2E2;color:#B91C1C;border:1px solid #FECACA;';
    } else if (['scheduled', 'in progress', 'submitted', 'routine', 'in-person', 'virtual'].includes(low)) {
      cls = 'background:#EFEFEF;color:#262626;border:1px solid #D4D4D4;';
    }
    return `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600;white-space:nowrap;${cls}">${esc(s)}</span>`;
  }

  function renderAvatar(name, size) {
    const sz = size || 30;
    const init = String(name || 'P').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
    return `<span style="width:${sz}px;height:${sz}px;border-radius:50%;background:#E2E8F0;color:#1E293B;font-size:${Math.round(sz*0.38)}px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:1px solid var(--border-color);">${esc(init)}</span>`;
  }

  function renderSummaryCard(icon, label, value, sub, route) {
    return `
      <div class="stat-card ahp-kpi-card" onclick="MedoraRouter.navigate('${route}')">
        <div class="stat-top">
          <span class="stat-label">${esc(label)}</span>
          <span class="stat-icon-wrapper" style="display:inline-flex;align-items:center;justify-content:center;background:#fff;border:1px solid var(--border-color);border-radius:8px;color:var(--facility-primary);">${getIcon(icon)}</span>
        </div>
        <div style="font-size:26px; font-weight:700; color:var(--text-primary); line-height:1.1;">${esc(value)}</div>
        <div class="text-sub" style="margin-top:4px;">${esc(sub)}</div>
      </div>
    `;
  }

  function showToast(message, type) {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast-item ' + (type || 'info');
    el.innerHTML = `<span>${esc(message)}</span><button type="button" style="color:var(--text-muted);font-weight:700;" onclick="this.parentElement.remove()">×</button>`;
    host.appendChild(el);
    setTimeout(() => { if (el.parentElement) el.remove(); }, 4200);
  }

  function showModal(opts) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const sizeCls = opts.size === 'lg' ? 'modal-lg' : opts.size === 'sm' ? 'modal-sm' : '';
    root.innerHTML = `
      <div class="modal-backdrop" id="active-modal-backdrop">
        <div class="modal-dialog ${sizeCls}">
          <div class="modal-header">
            <h3 style="margin:0;">${esc(opts.title)}</h3>
            <button type="button" class="icon-btn" style="width:30px;height:30px;" onclick="MedoraComponents.closeModal()">${getIcon('x')}</button>
          </div>
          <div class="modal-body">${opts.body}</div>
          ${opts.footer ? `<div class="modal-footer">${opts.footer}</div>` : ''}
        </div>
      </div>
    `;
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function showConfirm(title, message, onConfirm, confirmLabel) {
    showModal({
      title,
      size: 'sm',
      body: `<p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">${esc(message)}</p>`,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-ok">${esc(confirmLabel || 'Confirm')}</button>
      `
    });
    const ok = document.getElementById('btn-confirm-ok');
    if (ok) ok.onclick = () => { closeModal(); if (onConfirm) onConfirm(); };
  }

  // Audible alert chime on every successful context switch (AHP-P1-004)
  function playContextSwitchSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch (e) {}
  }

  return {
    getIcon, esc, applyFacilityTheme,
    renderSidebar, toggleSidebar, renderTopBar, renderContextBanner, updateTopbarTitle, closeAllPopovers,
    renderBadge, renderAvatar, renderSummaryCard,
    showToast, showModal, closeModal, showConfirm, playContextSwitchSound
  };
})();
