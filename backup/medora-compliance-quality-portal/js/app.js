/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — APPLICATION SHELL
 * Exact 11-item sidebar, Global Top Bar, Facility Context Switcher, Global Search,
 * Officer Profile Dropdown, and Persistent Critical Compliance Alert Banner.
 */
window.MedoraApp = (function() {
  'use strict';

  const SIDEBAR_SECTIONS = [
    {
      title: 'COMPLIANCE WORKSPACE',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
        { id: 'fraud', label: 'Billing Fraud & Abuse', icon: 'fraud', badgeKey: 'fraud' },
        { id: 'incidents-capa', label: 'Incident Reporting & CAPA', icon: 'incidents', badgeKey: 'incidents' },
        { id: 'sops', label: 'SOP Management', icon: 'sops' },
        { id: 'accreditation', label: 'Accreditation Management', icon: 'accreditation' },
        { id: 'patient-access', label: 'Patient Data Access Review', icon: 'access' },
        { id: 'regulatory', label: 'Regulatory Reporting', icon: 'regulatory' },
        { id: 'reports', label: 'Reports', icon: 'reports' },
        { id: 'messages', label: 'Messages & Alerts', icon: 'messages', badgeKey: 'messages' }
      ]
    },
    {
      title: 'ACCOUNT & GOVERNANCE',
      items: [
        { id: 'settings', label: 'Settings', icon: 'settings' },
        { id: 'support', label: 'Help & Support', icon: 'support' }
      ]
    }
  ];

  function getBadgeCount(key) {
    const s = window.MedoraStore.getState();
    const fid = s.ui.activeFacilityId;
    if (key === 'fraud') {
      return s.fraudFlags.filter(f => f.facilityId === fid && !['Resolved', 'Dismissed — No Violation Found'].includes(f.status)).length;
    }
    if (key === 'incidents') {
      return s.incidents.filter(i => i.facilityId === fid && i.status !== 'Closed').length;
    }
    if (key === 'messages') {
      const unreadMsgs = s.messages.filter(m => m.facilityId === fid && m.unread).length;
      const unreadNotifs = s.notifications.filter(n => n.facilityId === fid && !n.read).length;
      return unreadMsgs + unreadNotifs;
    }
    return 0;
  }

  function performGlobalSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    const s = window.MedoraStore.getState();
    const results = [];

    s.fraudFlags.forEach(f => {
      if (f.id.toLowerCase().includes(query) || f.invoiceRef.toLowerCase().includes(query) || f.summary.toLowerCase().includes(query)) {
        results.push({ type: 'Fraud Flag', id: f.id, title: f.summary, route: 'fraud', param: { highlightId: f.id } });
      }
    });
    s.incidents.forEach(i => {
      if (i.id.toLowerCase().includes(query) || i.title.toLowerCase().includes(query)) {
        results.push({ type: 'Incident', id: i.id, title: i.title, route: 'incidents-capa', param: { tab: 'incidents', highlightId: i.id } });
      }
    });
    s.capas.forEach(c => {
      if (c.id.toLowerCase().includes(query) || c.title.toLowerCase().includes(query)) {
        results.push({ type: 'CAPA', id: c.id, title: c.title, route: 'incidents-capa', param: { tab: 'capa', highlightId: c.id } });
      }
    });
    s.sops.forEach(p => {
      if (p.id.toLowerCase().includes(query) || p.title.toLowerCase().includes(query)) {
        results.push({ type: 'SOP', id: p.id, title: p.title, route: 'sops', param: { highlightId: p.id } });
      }
    });
    s.accreditations.forEach(a => {
      if (a.id.toLowerCase().includes(query) || a.targetName.toLowerCase().includes(query) || a.standard.toLowerCase().includes(query)) {
        results.push({ type: 'Accreditation', id: a.id, title: a.targetName, route: 'accreditation', param: { highlightId: a.id } });
      }
    });
    s.regulatoryReports.forEach(r => {
      if (r.id.toLowerCase().includes(query) || r.name.toLowerCase().includes(query)) {
        results.push({ type: 'Regulatory Report', id: r.id, title: r.name, route: 'regulatory', param: { highlightId: r.id } });
      }
    });
    s.suspiciousAccessReports.forEach(sar => {
      if (sar.id.toLowerCase().includes(query) || sar.accessEventId.toLowerCase().includes(query)) {
        results.push({ type: 'Access Review', id: sar.id, title: sar.reportedReason, route: 'patient-access', param: { tab: 'suspicious', highlightId: sar.id } });
      }
    });

    return results.slice(0, 10);
  }

  function renderShell() {
    const root = document.getElementById('main-root');
    const S = window.MedoraStore;
    const I = window.MedoraIcons;
    const C = window.MedoraComponents;
    const state = S.getState();

    if (!state.auth.authenticated) {
      window.MedoraAuthPage.render(root, () => {
        window.MedoraRouter.navigate('dashboard');
      });
      return;
    }

    const activeRoute = window.MedoraRouter.getCurrentRoute();
    const facility = S.getActiveFacility();
    const officer = state.officer;
    const unreadNotifs = state.notifications.filter(n => n.facilityId === facility.id && !n.read).length;
    const activeCritAlerts = S.getActiveCriticalAlerts();
    const topAlert = activeCritAlerts[0] || null;

    root.innerHTML = `
      <div id="app-root">
        <aside class="app-sidebar ${state.ui.sidebarCollapsed ? 'collapsed' : ''}" id="app-sidebar">
          <div class="sidebar-header">
            <div class="brand-badge">${I.get('brand')}</div>
            <div class="brand-info">
              <div class="brand-name">MEDORA</div>
              <div class="brand-sub">Compliance &amp; Quality</div>
            </div>
          </div>

          <div class="sidebar-scroll">
            ${SIDEBAR_SECTIONS.map(sec => `
              <div class="nav-section-title">${sec.title}</div>
              ${sec.items.map(item => {
                const count = item.badgeKey ? getBadgeCount(item.badgeKey) : 0;
                const isActive = activeRoute === item.id;
                return `
                  <a href="#${item.id}" class="nav-link ${isActive ? 'active' : ''}" data-route="${item.id}" title="${C.esc(item.label)}">
                    <span class="nav-icon">${I.get(item.icon)}</span>
                    <span class="nav-label">${C.esc(item.label)}</span>
                    ${count > 0 ? `<span class="nav-badge ${item.id === 'fraud' ? 'critical' : ''}">${count}</span>` : ''}
                  </a>
                `;
              }).join('')}
            `).join('')}
          </div>

          <div class="sidebar-footer">
            <span>CQO Workspace v1.0</span>
            <span class="text-mono">${C.esc(officer.medoraId)}</span>
          </div>
        </aside>

        <div class="app-main">
          <header class="app-topbar">
            <div class="topbar-left">
              <button type="button" class="sidebar-toggle-btn" id="btn-toggle-sidebar" title="Toggle Sidebar">
                ${I.get('menu')}
              </button>
              <div class="facility-selector-wrap">
                <span class="pulse-indicator" title="Facility Active"></span>
                ${I.get('building')}
                <select class="facility-select" id="topbar-facility-select" aria-label="Authorized Facility">
                  ${window.MedoraData.authorizedFacilities.map(f => `
                    <option value="${f.id}" ${f.id === facility.id ? 'selected' : ''}>${C.esc(f.name)}</option>
                  `).join('')}
                </select>
                <span class="facility-branch-pill">${C.esc(facility.branch)}</span>
              </div>
            </div>

            <div class="topbar-search">
              <span class="topbar-search-icon">${I.get('search')}</span>
              <input type="text" class="topbar-search-input" id="global-search-input" placeholder="Search Incident, CAPA, Fraud ID, SOP, Report..." autocomplete="off" />
              <span class="search-shortcut-badge">/</span>
              <div class="global-search-results" id="global-search-results" style="display:none;"></div>
            </div>

            <div class="topbar-right">
              <div class="availability-wrap">
                <button type="button" class="availability-pill" id="btn-availability-dropdown" title="Availability Status">
                  <span class="status-dot ${officer.availability === 'Online' ? '' : 'offline'}"></span>
                  <span>${C.esc(officer.availability)}</span>
                  ${I.get('chevronDown')}
                </button>
                <div class="dropdown-menu" id="availability-dropdown-menu" style="display:none; width:180px;">
                  <button type="button" class="dropdown-item" data-avail="Online">
                    <span class="status-dot"></span> Online (Available)
                  </button>
                  <button type="button" class="dropdown-item" data-avail="Offline">
                    <span class="status-dot offline"></span> Offline (Away)
                  </button>
                </div>
              </div>

              <button type="button" class="notif-bell-btn" id="btn-topbar-notif" title="Notifications">
                ${I.get('bell')}
                ${unreadNotifs > 0 ? `<span class="notif-count-badge">${unreadNotifs}</span>` : ''}
              </button>

              <div class="profile-trigger" id="btn-profile-dropdown">
                <div class="officer-avatar">${C.esc(officer.initials)}</div>
                <div class="profile-meta">
                  <span class="profile-name">${C.esc(officer.name)}</span>
                  <span class="profile-id">${C.esc(officer.medoraId)}</span>
                </div>
                ${I.get('chevronDown')}

                <div class="dropdown-menu" id="profile-dropdown-menu" style="display:none;">
                  <div style="padding:8px 10px;">
                    <div class="semibold">${C.esc(officer.name)}</div>
                    <div class="text-sub">${C.esc(officer.role)} · ${C.esc(officer.medoraId)}</div>
                  </div>
                  <div class="dropdown-divider"></div>
                  <button type="button" class="dropdown-item" data-profile-action="profile">${I.get('user')} My Profile</button>
                  <button type="button" class="dropdown-item" data-profile-action="settings">${I.get('settings')} Settings &amp; Preferences</button>
                  <button type="button" class="dropdown-item" data-profile-action="password">${I.get('lock')} Change Password</button>
                  <div class="dropdown-divider"></div>
                  <button type="button" class="dropdown-item danger" data-profile-action="logout">${I.get('logOut')} Sign Out</button>
                </div>
              </div>
            </div>
          </header>

          ${topAlert ? `
            <div class="critical-compliance-banner" id="critical-compliance-banner">
              <div class="critical-banner-left">
                <span style="display:flex; flex-shrink:0;">${I.get('fraud')}</span>
                <div>
                  <strong>CRITICAL COMPLIANCE ALERT:</strong> ${C.esc(topAlert.description)}
                  ${topAlert.acknowledged ? `<span class="badge badge-warning" style="margin-left:8px;">Acknowledged (${C.esc(topAlert.acknowledgedAt)}) — Unresolved</span>` : ''}
                </div>
              </div>
              <div class="critical-banner-actions">
                ${!topAlert.acknowledged ? `<button type="button" class="btn btn-sm btn-outline-danger" id="btn-ack-top-alert">Acknowledge Alert</button>` : ''}
                <button type="button" class="btn btn-sm btn-danger" id="btn-open-alerts-desk">Open Alerts Desk</button>
              </div>
            </div>
          ` : ''}

          <main class="app-content" id="page-content"></main>
        </div>
      </div>
    `;

    bindShellEvents(root, topAlert);
    const pageContainer = document.getElementById('page-content');
    window.MedoraRouter.renderCurrentPage(pageContainer);
  }

  function bindShellEvents(root, topAlert) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;

    root.querySelectorAll('.nav-link').forEach(link => {
      link.onclick = (e) => {
        e.preventDefault();
        window.MedoraRouter.navigate(link.dataset.route);
      };
    });

    root.querySelector('#btn-toggle-sidebar').onclick = () => {
      S.toggleSidebar();
      renderShell();
    };

    root.querySelector('#topbar-facility-select').onchange = (e) => {
      S.setActiveFacility(e.target.value);
      C.showToast(`Switched facility context to ${S.getActiveFacility().name}`, 'info');
      renderShell();
    };

    const availTrigger = root.querySelector('#btn-availability-dropdown');
    const availMenu = root.querySelector('#availability-dropdown-menu');
    availTrigger.onclick = (e) => {
      e.stopPropagation();
      availMenu.style.display = availMenu.style.display === 'none' ? 'block' : 'none';
      if (profileMenu) profileMenu.style.display = 'none';
    };
    availMenu.querySelectorAll('[data-avail]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const st = S.getState();
        st.officer.availability = btn.dataset.avail;
        S.save();
        availMenu.style.display = 'none';
        renderShell();
      };
    });

    root.querySelector('#btn-topbar-notif').onclick = () => {
      window.MedoraRouter.navigate('messages', { tab: 'notifications' });
    };

    const profileTrigger = root.querySelector('#btn-profile-dropdown');
    const profileMenu = root.querySelector('#profile-dropdown-menu');
    profileTrigger.onclick = (e) => {
      e.stopPropagation();
      profileMenu.style.display = profileMenu.style.display === 'none' ? 'block' : 'none';
      if (availMenu) availMenu.style.display = 'none';
    };
    document.addEventListener('click', () => {
      if (profileMenu) profileMenu.style.display = 'none';
      if (availMenu) availMenu.style.display = 'none';
    });

    profileMenu.querySelectorAll('[data-profile-action]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const act = btn.dataset.profileAction;
        profileMenu.style.display = 'none';
        if (act === 'profile' || act === 'settings') {
          window.MedoraRouter.navigate('settings', { section: act === 'profile' ? 'profile' : 'preferences' });
        } else if (act === 'password') {
          window.MedoraAuthPage.openChangePasswordModal();
        } else if (act === 'logout') {
          S.logout();
          renderShell();
        }
      };
    });

    const searchInput = root.querySelector('#global-search-input');
    const searchResults = root.querySelector('#global-search-results');
    searchInput.oninput = () => {
      const hits = performGlobalSearch(searchInput.value);
      if (!searchInput.value.trim()) {
        searchResults.style.display = 'none';
        return;
      }
      searchResults.style.display = 'block';
      searchResults.innerHTML = hits.length ? hits.map(h => `
        <div class="global-search-item" data-route="${h.route}" data-param='${JSON.stringify(h.param)}'>
          <div>
            <div class="semibold" style="font-size:12.5px;">${C.esc(h.id)} — ${C.esc(h.title)}</div>
            <div class="text-sub">${C.esc(h.type)}</div>
          </div>
          <span class="badge badge-neutral">Open</span>
        </div>
      `).join('') : '<div style="padding:12px; font-size:12px; color:var(--text-muted);">No authorized compliance records matched.</div>';

      searchResults.querySelectorAll('.global-search-item').forEach(item => {
        item.onclick = () => {
          searchResults.style.display = 'none';
          searchInput.value = '';
          window.MedoraRouter.navigate(item.dataset.route, JSON.parse(item.dataset.param));
        };
      });
    };

    if (topAlert) {
      const ackBtn = root.querySelector('#btn-ack-top-alert');
      if (ackBtn) {
        ackBtn.onclick = () => {
          S.acknowledgeAlert(topAlert.id);
          C.showToast('Alert acknowledged. Underlying investigation remains open until resolved.', 'warning');
          renderShell();
        };
      }
      const deskBtn = root.querySelector('#btn-open-alerts-desk');
      if (deskBtn) {
        deskBtn.onclick = () => {
          window.MedoraRouter.navigate('messages', { tab: 'priority-alerts' });
        };
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.MedoraStore.load();
    window.MedoraRouter.initFromHash();
    renderShell();
  });

  return { renderShell };
})();
