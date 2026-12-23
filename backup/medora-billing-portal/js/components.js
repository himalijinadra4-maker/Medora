/**
 * MEDORA BILLING PORTAL — SHARED UI COMPONENTS & SVG ICON SYSTEM
 * Matches MEDORA Doctor, Reception & Imaging Portals: sidebar, topbar, modals, toasts, badges, avatars.
 */

window.MedoraComponents = (function() {
  'use strict';

  const Icons = {
    brand: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5l8 7 8-7v14"/></svg>`,
    dashboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    patients: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    invoices: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>`,
    payments: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
    refunds: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
    insurance: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    accounts: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
    cash: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`,
    revenue: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    approvals: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    reports: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
    settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`,
    'help-support': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`,

    // Utility Icons
    search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
    chevronDown: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    chevronLeft: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    chevronRight: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    x: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    check: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    alertTriangle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
    printer: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    logOut: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
    fileText: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>`,
    eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
    download: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    clock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    sparkles: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z"/></svg>`,
    mail: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`
  };

  function getIcon(name, customClass = '') {
    const raw = Icons[name] || Icons.fileText;
    return customClass ? raw.replace('<svg', `<svg class="${customClass}"`) : raw;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderAvatar(name, photoUrl, size = 36) {
    if (photoUrl) {
      return `<div class="avatar-circle" style="width:${size}px; height:${size}px; min-width:${size}px;"><img src="${photoUrl}" alt="${escapeHtml(name)}" class="avatar-photo" /></div>`;
    }
    const initials = (name || 'JM').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase();
    return `
      <div class="avatar-circle" style="width:${size}px; height:${size}px; min-width:${size}px;">
        <svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="20" fill="#2D3230"/>
          <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="600" font-family="Inter, sans-serif">${initials}</text>
        </svg>
      </div>
    `;
  }

  function renderPatientNameLink(name, patientId) {
    return `<a href="#patient-detail?patientId=${encodeURIComponent(patientId)}" class="semibold hover-link" title="Open Patient Financial Details">${escapeHtml(name)}</a>`;
  }

  function renderBadge(label) {
    const l = (label || '').toLowerCase();
    let cssClass = 'badge-neutral';
    if (l.includes('verified') || l.includes('completed') || (l.includes('paid') && !l.includes('unpaid') && !l.includes('partially')) || l.includes('approved') || l.includes('processed') || l.includes('reconciled') || l.includes('active') || l.includes('online') || l.includes('attributed') || l.includes('applied') || l.includes('settled')) {
      cssClass = 'badge-mint';
    } else if (l.includes('failed') || l.includes('rejected') || l.includes('cancelled') || l.includes('exception') || l.includes('overdue') || l.includes('unpaid')) {
      cssClass = 'badge-critical';
    } else if (l.includes('pending') || l.includes('partially') || l.includes('due') || l.includes('requested') || l.includes('approval') || l.includes('discharge approved') || l.includes('ready for billing') || l.includes('captured')) {
      cssClass = 'badge-warning';
    }
    return `<span class="badge ${cssClass}"><span class="badge-dot"></span>${escapeHtml(label)}</span>`;
  }

  function renderSummaryCard(iconName, label, value, subtext, variant = '', onClickRoute = '') {
    const clickableAttrs = onClickRoute
      ? `role="button" tabindex="0" onclick="MedoraRouter.navigate('${onClickRoute}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();MedoraRouter.navigate('${onClickRoute}');}" style="cursor:pointer;"`
      : '';
    return `
      <div class="stat-card ${onClickRoute ? 'stat-card-clickable ' : ''}${variant}" ${clickableAttrs}>
        <div class="stat-top">
          <span class="stat-label">${escapeHtml(label)}</span>
          <div class="stat-icon-wrapper">${getIcon(iconName)}</div>
        </div>
        <div class="stat-middle">
          <div class="stat-value">${escapeHtml(value)}</div>
        </div>
        <div class="stat-meta">${escapeHtml(subtext)}</div>
      </div>
    `;
  }

  function openModal(options) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'active-app-modal';
    const boxSizeClass = options.size === 'lg' ? 'modal-lg' : (options.size === 'xl' ? 'modal-xl' : '');

    overlay.innerHTML = `
      <div class="modal-box ${boxSizeClass}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title">${options.title || 'MEDORA Billing Portal'}</div>
          <button type="button" class="modal-close-btn" id="modal-close-x" title="Close (Esc)">${getIcon('x')}</button>
        </div>
        <div class="modal-body" id="modal-body-content">${options.bodyHtml || ''}</div>
        ${options.footerHtml ? `<div class="modal-footer">${options.footerHtml}</div>` : ''}
      </div>
    `;

    document.body.appendChild(overlay);
    overlay.querySelector('#modal-close-x').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    const escListener = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        window.removeEventListener('keydown', escListener);
      }
    };
    window.addEventListener('keydown', escListener);

    if (typeof options.onRender === 'function') {
      options.onRender(overlay);
    }
  }

  function closeModal() {
    const existing = document.getElementById('active-app-modal');
    if (existing) existing.remove();
  }

  function preserveSearchFocus(event, render) {
    const { id, selectionStart, selectionEnd, selectionDirection } = event.target;
    render();
    const replacement = document.getElementById(id);
    replacement?.focus({ preventScroll: true });
    if (replacement && selectionStart !== null) replacement.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  }

  function confirmDialog(title, message, confirmBtnText = 'Confirm', onConfirm) {
    openModal({
      title,
      bodyHtml: `<p style="font-size:13.5px; line-height:1.5; color:var(--text-primary);">${message}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="modal-confirm-btn">${escapeHtml(confirmBtnText)}</button>
      `,
      onRender: (el) => {
        el.querySelector('#modal-confirm-btn').addEventListener('click', () => {
          closeModal();
          if (typeof onConfirm === 'function') onConfirm();
        });
      }
    });
  }

  function showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = (type === 'error' || type === 'warning') ? getIcon('alertTriangle') : getIcon('check');
    toast.innerHTML = `<span style="display:flex;">${icon}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, duration);
  }

  function renderFinancialAlertBanner() {
    const bannerContainer = document.getElementById('critical-alert-banner-container');
    if (!bannerContainer) return;
    const metrics = MedoraStore.getSummaryMetrics();
    if (metrics.failedPaymentsCount === 0) {
      bannerContainer.innerHTML = '';
      bannerContainer.classList.add('hidden');
      return;
    }
    const failed = MedoraStore.getFacilityRecords(MedoraStore.getState().payments).find(p => p.status === 'Failed');
    bannerContainer.classList.remove('hidden');
    bannerContainer.innerHTML = `
      <div class="critical-alert-banner">
        <div class="critical-alert-content">
          <span style="color:var(--critical); display:flex; align-items:center;">${getIcon('alertTriangle')}</span>
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            <strong>FINANCIAL ALERT:</strong> ${metrics.failedPaymentsCount} failed payment transaction(s) requiring follow-up —
            ${failed ? `${escapeHtml(failed.id)} (${escapeHtml(failed.patientName)}, ${MedoraStore.formatMoney(failed.amount)})` : ''}
          </span>
        </div>
        <div class="critical-alert-actions">
          <button type="button" class="btn-banner-desk" onclick="MedoraRouter.navigate('payments-receipts?tab=failed')">
            Review Failed Payments
          </button>
        </div>
      </div>
    `;
  }

  function renderTopBar(container) {
    if (!container) return;
    const staff = MedoraStore.getStaffProfile();
    const onlineStatus = MedoraStore.getOnlineStatus();
    const metrics = MedoraStore.getSummaryMetrics();
    const notifications = MedoraStore.getNotifications();
    const activeFacility = MedoraStore.getActiveFacility();

    container.innerHTML = `
      <header class="app-topbar">
        <div class="topbar-left">
          <button type="button" class="topbar-sidebar-toggle" id="btn-toggle-sidebar" title="Toggle Sidebar">
            ${getIcon('menu')}
          </button>

          <div class="facility-dropdown-trigger" title="Assigned Facility & Department">
            <span class="pulse-indicator"></span>
            <span class="facility-name">${escapeHtml(activeFacility.name || staff.assignedCenter)}</span>
            <span class="facility-badge">BILLING & FINANCE</span>
          </div>
        </div>

        <div class="topbar-center">
          <div class="global-search-wrapper">
            <span class="global-search-icon">${getIcon('search')}</span>
            <input type="text" class="global-search-input" id="global-search-input"
                   placeholder="Search patient, MRN, invoice, receipt, claim..." autocomplete="off" style="padding-right:68px;" />
            <span class="search-shortcut-badge">Ctrl + K</span>
            <div class="search-results-dropdown" id="global-search-results"></div>
          </div>
        </div>

        <div class="topbar-right">
          <div style="position: relative;">
            <div class="system-status-indicator" id="staff-online-status-trigger" style="cursor:pointer; user-select:none; padding:5px 8px; border-radius:6px; border:1px solid var(--border-color); background:#FFFFFF;" title="Availability Status">
              <span style="width:7px; height:7px; border-radius:50%; background:${onlineStatus === 'Offline' ? '#94A3B8' : 'var(--success)'}; flex-shrink:0;"></span>
              <span style="font-size:12px; color:var(--text-primary); font-weight:500;">${onlineStatus}</span>
              <span style="color:var(--text-muted); display:flex;">${getIcon('chevronDown')}</span>
            </div>

            <div class="dropdown-menu-popover" id="online-status-popover" style="width:140px; padding:4px 0;">
              <div style="padding:8px 12px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12px; ${onlineStatus === 'Online' ? 'background:#F1F5F4; font-weight:600;' : ''}" onclick="MedoraComponents.updateOnlineStatus('Online')">
                <span style="width:7px; height:7px; border-radius:50%; background:var(--success);"></span><span>Online</span>
              </div>
              <div style="padding:8px 12px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12px; ${onlineStatus === 'Offline' ? 'background:#F1F5F4; font-weight:600;' : ''}" onclick="MedoraComponents.updateOnlineStatus('Offline')">
                <span style="width:7px; height:7px; border-radius:50%; background:#94A3B8;"></span><span>Offline</span>
              </div>
            </div>
          </div>

          <div style="position: relative;">
            <button type="button" class="icon-btn" id="notif-trigger" title="Notifications">
              ${getIcon('bell')}
              ${metrics.unreadNotifications > 0 ? `<span class="badge-counter">${metrics.unreadNotifications}</span>` : ''}
            </button>

            <div class="dropdown-menu-popover" id="notif-popover" style="width: 340px;">
              <div style="padding:12px 16px; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                <span style="font-weight:600; font-size:13px;">Billing Notifications</span>
                <span style="font-size:11px; color:var(--mint-text); cursor:pointer; font-weight:600;" onclick="MedoraComponents.markAllNotificationsRead()">Mark all as read</span>
              </div>
              <div style="max-height:300px; overflow-y:auto;">
                ${notifications.slice(0, 8).map(n => `
                  <div style="padding:10px 16px; border-bottom:1px solid var(--border-light); font-size:12px; cursor:pointer; background:${n.read ? '#FFFFFF' : '#FAFDFB'};" onclick="MedoraComponents.openNotificationRoute('${n.id}', '${n.route}')">
                    <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                      <strong style="color:${n.type.includes('Failed') ? 'var(--critical)' : 'var(--text-primary)'};">${escapeHtml(n.title || n.type)}</strong>
                      <span style="color:var(--text-muted); font-size:10px;">${escapeHtml(n.time)}</span>
                    </div>
                    <div style="color:var(--text-secondary); line-height:1.3;">${escapeHtml(n.message)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div style="position: relative;">
            <div class="doctor-profile-trigger" id="staff-profile-trigger">
              <div class="doctor-avatar-circle">
                ${staff.avatar ? `<img src="${staff.avatar}" alt="${escapeHtml(staff.name)}" />` : renderAvatar(staff.name, null, 34).replace('<div class="avatar-circle" style="width:34px; height:34px; min-width:34px;">', '').replace(/<\/div>\s*$/, '')}
              </div>
              <div class="doctor-meta">
                <span class="doctor-name">${escapeHtml(staff.name)}</span>
                <span class="doctor-license">${escapeHtml(staff.staffId)}</span>
              </div>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${getIcon('chevronDown')}</span>
            </div>

            <div class="dropdown-menu-popover" id="profile-popover" style="width: 225px;">
              <div style="padding:12px 14px; border-bottom:1px solid var(--border-light);">
                <div style="font-weight:600; font-size:13px;">${escapeHtml(staff.name)}</div>
                <div style="font-size:11px; color:var(--text-secondary);">${escapeHtml(staff.designation)}</div>
                <div style="font-size:10.5px; color:var(--text-muted); font-family:monospace; margin-top:2px;">${escapeHtml(staff.staffId)} · ${escapeHtml(staff.department)}</div>
              </div>
              <div style="padding:6px 0;">
                <div style="padding:8px 14px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12.5px;" onclick="document.getElementById('profile-popover').classList.remove('active'); MedoraRouter.navigate('settings?section=profile')">
                  ${getIcon('user')} <span>View Profile</span>
                </div>
                <div style="padding:8px 14px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12.5px;" onclick="document.getElementById('profile-popover').classList.remove('active'); MedoraRouter.navigate('settings')">
                  ${getIcon('settings')} <span>Settings</span>
                </div>
                <div style="padding:8px 14px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12.5px;" onclick="document.getElementById('profile-popover').classList.remove('active'); MedoraRouter.navigate('settings?section=security')">
                  ${getIcon('lock')} <span>Change Password</span>
                </div>
                <div style="border-top:1px solid var(--border-light); margin:4px 0;"></div>
                <div style="padding:8px 14px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--critical);" onclick="document.getElementById('profile-popover').classList.remove('active'); MedoraApp.logout()">
                  ${getIcon('logOut')} <span>Logout</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
    `;

    attachTopBarListeners();
  }

  function attachTopBarListeners() {
    const btnToggle = document.getElementById('btn-toggle-sidebar');
    if (btnToggle) {
      btnToggle.onclick = () => {
        const sidebar = document.getElementById('app-sidebar');
        if (sidebar) {
          const isCollapsed = sidebar.classList.toggle('collapsed');
          MedoraStore.setSidebarCollapsed(isCollapsed);
        }
      };
    }

    setupDropdown('staff-online-status-trigger', 'online-status-popover');
    setupDropdown('notif-trigger', 'notif-popover');
    setupDropdown('staff-profile-trigger', 'profile-popover');

    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    if (searchInput && searchResults) {
      searchInput.addEventListener('input', (e) => {
        const q = e.target.value.trim();
        if (q.length < 2) {
          searchResults.classList.remove('active');
          searchResults.innerHTML = '';
          return;
        }
        const hits = MedoraStore.searchGlobal(q);
        if (hits.length === 0) {
          searchResults.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-secondary); font-size:12px;">No matching billing records found.</div>`;
        } else {
          searchResults.innerHTML = hits.map(hit => `
            <div style="padding:10px 14px; border-bottom:1px solid var(--border-light); cursor:pointer;" onclick="MedoraComponents.selectSearchResult('${hit.route}')">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <span style="font-weight:600; font-size:13px; color:var(--text-primary);">${escapeHtml(hit.title)}</span>
                <span class="tag-chip" style="font-size:10px;">${escapeHtml(hit.type)}</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(hit.subtitle)}</div>
            </div>
          `).join('');
        }
        searchResults.classList.add('active');
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.global-search-wrapper')) searchResults.classList.remove('active');
      });

      document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          searchInput.focus();
        }
      });
    }
  }

  function setupDropdown(triggerId, popoverId) {
    const trigger = document.getElementById(triggerId);
    const popover = document.getElementById(popoverId);
    if (!trigger || !popover) return;
    trigger.onclick = (e) => {
      e.stopPropagation();
      document.querySelectorAll('.dropdown-menu-popover').forEach(p => {
        if (p !== popover) p.classList.remove('active');
      });
      popover.classList.toggle('active');
    };
    document.addEventListener('click', (e) => {
      if (!trigger.contains(e.target) && !popover.contains(e.target)) {
        popover.classList.remove('active');
      }
    });
  }

  function selectSearchResult(route) {
    const searchResults = document.getElementById('global-search-results');
    const searchInput = document.getElementById('global-search-input');
    if (searchResults) searchResults.classList.remove('active');
    if (searchInput) searchInput.value = '';
    MedoraRouter.navigate(route);
  }

  function openNotificationRoute(notifId, route) {
    const notifs = MedoraStore.getNotifications();
    const n = notifs.find(item => item.id === notifId);
    if (n) {
      n.read = true;
      MedoraStore.saveState();
    }
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
    MedoraRouter.navigate(route || 'dashboard');
  }

  function markAllNotificationsRead() {
    const notifs = MedoraStore.getNotifications();
    notifs.forEach(n => { n.read = true; });
    MedoraStore.saveState();
    showToast('All billing notifications marked as read.', 'success');
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
  }

  function updateOnlineStatus(status) {
    MedoraStore.setOnlineStatus(status);
    if (document.getElementById('staff-activity')) StaffSettings.renderActivity(document.getElementById('staff-activity'));
    const leaveAvailability = document.getElementById('staff-leave-availability');
    if (leaveAvailability) leaveAvailability.innerHTML = renderBadge(MedoraStore.getOnlineStatus());
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
    showToast(`Billing workstation availability set to ${status}.`, 'info');
  }

  function renderSidebar(container) {
    if (!container) return;
    const isCollapsed = MedoraStore.isSidebarCollapsed();
    const metrics = MedoraStore.getSummaryMetrics();

    const billingRoutes = [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'patient-billing', label: 'Patient Billing', icon: 'patients' },
      { id: 'patient-ledger', label: 'Patient Ledger', icon: 'reports' },
      { id: 'invoices', label: 'Invoices', icon: 'invoices', badge: metrics.pendingPaymentsCount > 0 ? metrics.pendingPaymentsCount : null },
      { id: 'payments-receipts', label: 'Payments & Receipts', icon: 'payments', badge: metrics.failedPaymentsCount > 0 ? metrics.failedPaymentsCount : null, isAlert: metrics.failedPaymentsCount > 0 },
      { id: 'ipd-discharge', label: 'IPD & Discharge', icon: 'patients' },
      { id: 'insurance-claims', label: 'Insurance / TPA', icon: 'insurance', badge: metrics.pendingClaimsCount > 0 ? metrics.pendingClaimsCount : null },
      { id: 'refunds-discounts', label: 'Refunds & Discounts', icon: 'refunds', badge: metrics.pendingRefundsCount > 0 ? metrics.pendingRefundsCount : null },
      { id: 'accounts', label: 'Accounts', icon: 'accounts' },
      { id: 'cash-management', label: 'Cash Management', icon: 'cash' },
      { id: 'revenue-management', label: 'Revenue Management', icon: 'revenue' },
      { id: 'financial-approvals', label: 'Financial Approvals', icon: 'approvals', badge: metrics.pendingApprovalsCount > 0 ? metrics.pendingApprovalsCount : null },
      { id: 'reports', label: 'Reports', icon: 'reports' }
    ];

    const accountRoutes = [
      { id: 'settings', label: 'Settings', icon: 'settings' },
      { id: 'help-support', label: 'Help & Support', icon: 'help-support' }
    ];

    container.className = `app-sidebar ${isCollapsed ? 'collapsed' : ''}`;
    container.innerHTML = `
      <div class="sidebar-header" onclick="MedoraRouter.navigate('dashboard')" style="cursor:pointer;">
        <div class="brand-badge" title="MEDORA Billing Portal">${getIcon('brand')}</div>
        <div class="brand-info">
          <span class="brand-name">MEDORA</span>
          <span class="brand-sub">BILLING PORTAL</span>
        </div>
      </div>

      <div class="sidebar-scroll">
        <div class="nav-section-title">BILLING WORKSPACE</div>
        ${billingRoutes.map(item => `
          <a class="nav-link" data-route="${item.id}" onclick="MedoraRouter.navigate('${item.id}')" title="${item.label}">
            <span class="nav-icon">${getIcon(item.icon)}</span>
            <span class="nav-label">${item.label}</span>
            ${item.badge ? `<span class="nav-badge ${item.isAlert ? 'critical' : ''}">${item.badge}</span>` : ''}
            <span class="sidebar-tooltip">${item.label}</span>
          </a>
        `).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">ACCOUNT & GOVERNANCE</div>
        ${accountRoutes.map(item => `
          <a class="nav-link" data-route="${item.id}" onclick="MedoraRouter.navigate('${item.id}')" title="${item.label}">
            <span class="nav-icon">${getIcon(item.icon)}</span>
            <span class="nav-label">${item.label}</span>
            <span class="sidebar-tooltip">${item.label}</span>
          </a>
        `).join('')}
      </div>

      <div class="sidebar-footer">
        <button type="button" class="sidebar-toggle-btn" id="btn-sidebar-collapse-bottom">
          <span class="nav-icon">${getIcon('chevronLeft')}</span>
          <span class="toggle-text" style="margin-left:8px;">Collapse Sidebar</span>
        </button>
      </div>
    `;

    const collapseBtn = container.querySelector('#btn-sidebar-collapse-bottom');
    if (collapseBtn) {
      collapseBtn.onclick = () => {
        const nextCollapsed = !container.classList.contains('collapsed');
        container.classList.toggle('collapsed', nextCollapsed);
        MedoraStore.setSidebarCollapsed(nextCollapsed);
      };
    }

    const activeRoute = MedoraRouter.getCurrentRoute ? MedoraRouter.getCurrentRoute() : 'dashboard';
    container.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('data-route') === activeRoute);
    });
  }

  return {
    Icons,
    getIcon,
    escapeHtml,
    renderAvatar,
    renderPatientNameLink,
    renderBadge,
    renderSummaryCard,
    openModal,
    closeModal,
    preserveSearchFocus,
    confirmDialog,
    showToast,
    renderFinancialAlertBanner,
    renderTopBar,
    updateOnlineStatus,
    selectSearchResult,
    openNotificationRoute,
    markAllNotificationsRead,
    renderSidebar
  };
})();
