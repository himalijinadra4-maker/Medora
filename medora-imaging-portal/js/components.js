/**
 * MEDORA IMAGING PORTAL — SHARED UI COMPONENTS & SVG ICON SYSTEM
 * Matches MEDORA Doctor & Reception Portals: sidebar, topbar, critical banner, modals, toasts, badges, avatars.
 */

window.MedoraComponents = (function() {
  'use strict';

  const Icons = {
    brand: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5l8 7 8-7v14"/></svg>`,

    // Sidebar Modules
    dashboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    'imaging-orders': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect width="6" height="4" x="9" y="3" rx="1"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>`,
    appointments: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/></svg>`,
    patients: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    'imaging-reports': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`,
    'billing-status': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
    reports: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
    'messages-alerts': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    'critical-findings': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
    'consent-management': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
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
    qrCode: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    logOut: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
    send: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
    paperclip: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    fileText: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>`,
    eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
    upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
    download: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    clock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    volume: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
    zoomIn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/></svg>`,
    zoomOut: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="8" x2="14" y1="11" y2="11"/></svg>`,
    sparkles: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z"/></svg>`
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
      return `
        <div class="avatar-circle" style="width:${size}px; height:${size}px; min-width:${size}px;">
          <img src="${photoUrl}" alt="${escapeHtml(name)}" class="avatar-photo" />
        </div>
      `;
    }
    const initials = (name || 'User')
      .split(' ')
      .filter(Boolean)
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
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
    const target = `patients?patientId=${encodeURIComponent(patientId)}`;
    return `<a href="#${target}" class="semibold hover-link" title="Open Patient Details">${escapeHtml(name)}</a>`;
  }

  function calculateAgeFromDob(dob) {
    if (!dob) return null;
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
    return age >= 0 ? age : null;
  }

  function formatPatientAgeDob(patient) {
    if (!patient) return 'Age / DOB: Not Available';
    if (patient.dob) {
      const calc = calculateAgeFromDob(patient.dob);
      const ageVal = calc !== null ? calc : patient.age;
      return `DOB: ${patient.dob}${ageVal !== null && typeof ageVal !== 'undefined' ? ` · Age: ${ageVal}y` : ''}`;
    }
    if (patient.age !== null && typeof patient.age !== 'undefined' && patient.age !== '') {
      return `Age: ${patient.age}y${patient.isEstimatedAge ? ' (Estimated)' : ''} · DOB: Not Available`;
    }
    return 'Age / DOB: Unknown / Not Available';
  }

  function renderPatientIdsBadgeLine(patient) {
    if (!patient) return '';
    const bits = [];
    if (patient.universalMedoraId) {
      bits.push(`Universal Medora ID: <span class="text-mono semibold">${escapeHtml(patient.universalMedoraId)}</span>`);
    } else if (patient.isEmergencyTemp) {
      bits.push(`Universal Medora ID: <span class="text-sub">Pending Link</span>`);
    }
    if (patient.localPatientId) {
      bits.push(`Local Hospital ID: <span class="text-mono semibold">${escapeHtml(patient.localPatientId)}</span>`);
    }
    if (patient.temporaryPatientId) {
      bits.push(`<span class="badge badge-warning" style="font-size:10.5px;">Temporary ID: ${escapeHtml(patient.temporaryPatientId)}</span>`);
    } else if (Array.isArray(patient.historicalTempIds) && patient.historicalTempIds.length > 0) {
      bits.push(`<span class="tag-chip" style="font-size:10.5px;">Prior Temp ID: ${escapeHtml(patient.historicalTempIds.join(', '))}</span>`);
    }
    return bits.join(' · ');
  }

  function renderBadge(label) {
    const l = (label || '').toLowerCase();
    let cssClass = 'badge-neutral';
    if (l.includes('verified') || l.includes('authorized') || l.includes('accepted') || l.includes('completed') || l.includes('paid') || l.includes('acknowledged') || l.includes('active') || l.includes('checked-out') || l.includes('checked-in') || l.includes('online')) {
      cssClass = 'badge-mint';
    } else if (l.includes('critical') || l.includes('stat') || l.includes('urgent') || l.includes('restricted') || l.includes('expired') || l.includes('declined') || l.includes('revoked') || l.includes('cancelled') || l.includes('unacknowledged') || l.includes('clarification')) {
      cssClass = 'badge-critical';
    } else if (l.includes('pending') || l.includes('awaiting') || l.includes('not available') || l.includes('requires pricing') || l.includes('in progress') || l.includes('waiting') || l.includes('insurance') || l.includes('warning') || l.includes('in room') || l.includes('requested') || l.includes('temporary')) {
      cssClass = 'badge-warning';
    } else if (l.includes('scheduled') || l.includes('upcoming') || l.includes('routine') || l.includes('draft') || l.includes('not started') || l.includes('offline') || l === 'opd' || l === 'ipd' || l.includes('outpatient') || l.includes('inpatient')) {
      cssClass = 'badge-neutral';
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

  // Modal System
  function openModal(options) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'active-app-modal';
    const boxSizeClass = options.size === 'lg' ? 'modal-lg' : (options.size === 'xl' ? 'modal-xl' : '');

    overlay.innerHTML = `
      <div class="modal-box ${boxSizeClass}">
        <div class="modal-header">
          <div class="modal-title">${options.title || 'MEDORA Imaging Portal'}</div>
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

  // Global Critical Alert Banner
  function renderCriticalAlertBanner() {
    const bannerContainer = document.getElementById('critical-alert-banner-container');
    if (!bannerContainer) return;

    const critical = MedoraStore.getActiveBannerCriticalFinding();
    if (!critical) {
      bannerContainer.innerHTML = '';
      bannerContainer.classList.add('hidden');
      return;
    }

    const revealFinding = !MedoraStore.isTechnician() && MedoraStore.getPatientConsentState(critical.patientId).isAuthorized;
    bannerContainer.classList.remove('hidden');
    bannerContainer.innerHTML = `
      <div class="critical-alert-banner">
        <div class="critical-alert-content">
          <span style="color:var(--critical); display:flex; align-items:center;">${getIcon('alertTriangle')}</span>
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            <strong>CRITICAL IMAGING ALERT:</strong> Urgent imaging finding requires acknowledgement from the ordering physician (${escapeHtml(critical.orderingDoctor)}) —
            ${renderPatientNameLink(critical.patientName, critical.patientId)} (${escapeHtml(critical.mrn)}): ${escapeHtml(revealFinding ? critical.finding : 'Clinical detail restricted')}
          </span>
        </div>
        <div class="critical-alert-actions">
          <button type="button" class="btn-banner-ack" onclick="MedoraComponents.acknowledgeBannerAlert('${critical.id}')">
            Acknowledge Alert
          </button>
          <button type="button" class="btn-banner-desk" onclick="MedoraRouter.navigate('critical-findings')">
            Open Alerts Desk
          </button>
        </div>
      </div>
    `;
  }

  function triggerAudibleCriticalChime() {
    const played = MedoraStore.playCriticalAlertChime();
    showToast(played ? 'Audible critical alert tone played.' : 'Audible tone suppressed by audio preferences or browser.', played ? 'warning' : 'info');
  }

  function acknowledgeBannerAlert(findingId) {
    MedoraStore.acknowledgeBannerLocally(findingId);
    showToast('Banner acknowledged locally by imaging staff. Ordering physician acknowledgement remains pending in Critical Findings.', 'warning', 4500);
    renderCriticalAlertBanner();
  }

  // Top Bar Component
  function renderTopBar(container) {
    if (!container) return;
    const staff = MedoraStore.getStaffProfile();
    const onlineStatus = MedoraStore.getOnlineStatus();
    const metrics = MedoraStore.getSummaryMetrics();
    const notifications = MedoraStore.getState().notifications || [];

    container.innerHTML = `
      <header class="app-topbar">
        <div class="topbar-left">
          <button type="button" class="topbar-sidebar-toggle" id="btn-toggle-sidebar" title="Toggle Sidebar">
            ${getIcon('menu')}
          </button>

          <div class="facility-dropdown-trigger" title="Assigned Imaging Center & Department">
            <span class="pulse-indicator"></span>
            <span class="facility-name">${escapeHtml(staff.assignedCenter || 'St. Jude Medical Center')}</span>
            <span class="facility-badge">RADIOLOGY & IMAGING</span>
          </div>
        </div>

        <div class="topbar-center">
          <div class="global-search-wrapper">
            <span class="global-search-icon">${getIcon('search')}</span>
            <input type="text" class="global-search-input" id="global-search-input"
                   placeholder="Search patients, MRN, order ID, exam, doctor, appointment, report..." autocomplete="off" />
            <span class="search-shortcut-badge">Ctrl + K</span>
            <div class="search-results-dropdown" id="global-search-results"></div>
          </div>
        </div>

        <div class="topbar-right">
          <!-- Online / Offline Status Dropdown -->
          <div style="position: relative;">
            <div class="system-status-indicator" id="staff-online-status-trigger" style="cursor:pointer; user-select:none; padding:5px 8px; border-radius:6px; border:1px solid var(--border-color); background:#FFFFFF;" title="Availability Status">
              <span id="status-indicator-dot" style="width:7px; height:7px; border-radius:50%; background:${onlineStatus === 'Offline' ? '#94A3B8' : 'var(--success)'}; flex-shrink:0;"></span>
              <span id="status-indicator-text" style="font-size:12px; color:var(--text-primary); font-weight:500;">${onlineStatus}</span>
              <span style="color:var(--text-muted); display:flex;">${getIcon('chevronDown')}</span>
            </div>

            <div class="dropdown-menu-popover" id="online-status-popover" style="width:140px; padding:4px 0;">
              <div class="online-status-option" style="padding:8px 12px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12px; ${onlineStatus === 'Online' ? 'background:#F1F5F4; font-weight:600;' : ''}" onclick="MedoraComponents.updateOnlineStatus('Online')">
                <span style="width:7px; height:7px; border-radius:50%; background:var(--success);"></span>
                <span>Online</span>
              </div>
              <div class="online-status-option" style="padding:8px 12px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12px; ${onlineStatus === 'Offline' ? 'background:#F1F5F4; font-weight:600;' : ''}" onclick="MedoraComponents.updateOnlineStatus('Offline')">
                <span style="width:7px; height:7px; border-radius:50%; background:#94A3B8;"></span>
                <span>Offline</span>
              </div>
            </div>
          </div>

          <!-- Notification Bell -->
          <div style="position: relative;">
            <button type="button" class="icon-btn" id="notif-trigger" title="Notifications">
              ${getIcon('bell')}
              ${metrics.unreadNotifications > 0 ? `<span class="badge-counter">${metrics.unreadNotifications}</span>` : ''}
            </button>

            <div class="dropdown-menu-popover" id="notif-popover" style="width: 340px;">
              <div style="padding:12px 16px; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                <span style="font-weight:600; font-size:13px;">Imaging Notifications</span>
                <span style="font-size:11px; color:var(--mint-text); cursor:pointer; font-weight:600;" onclick="MedoraComponents.markAllNotificationsRead()">Mark all as read</span>
              </div>
              <div style="max-height:280px; overflow-y:auto;">
                ${notifications.slice(0, 5).map(n => `
                  <div style="padding:10px 16px; border-bottom:1px solid var(--border-light); font-size:12px; cursor:pointer; background:${n.read ? '#FFFFFF' : '#FAFDFB'};" onclick="MedoraComponents.openNotificationRoute('${n.id}', '${n.route}')">
                    <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                      <strong style="color:${n.type.includes('Urgent') ? 'var(--critical)' : 'var(--text-primary)'};">${escapeHtml(n.type)}</strong>
                      <span style="color:var(--text-muted); font-size:10px;">${escapeHtml(n.time)}</span>
                    </div>
                    <div style="color:var(--text-secondary); line-height:1.3;">${escapeHtml(n.message)}</div>
                  </div>
                `).join('')}
              </div>
              <div style="padding:8px 16px; border-top:1px solid var(--border-color); text-align:center;">
                <a style="font-size:12px; font-weight:600; color:var(--text-primary); cursor:pointer;" onclick="MedoraRouter.navigate('messages-alerts?tab=notifications')">View All Notifications &rarr;</a>
              </div>
            </div>
          </div>

          <!-- Staff Profile Dropdown -->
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
                <div style="padding:8px 14px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:12.5px;" onclick="document.getElementById('profile-popover').classList.remove('active'); MedoraRouter.navigate('profile')">
                  ${getIcon('user')} <span>My Profile</span>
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
          searchResults.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-secondary); font-size:12px;">No matching imaging records found.</div>`;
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
        if (!e.target.closest('.global-search-wrapper')) {
          searchResults.classList.remove('active');
        }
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
    const notifs = MedoraStore.getState().notifications || [];
    const n = notifs.find(item => item.id === notifId);
    if (n) {
      n.read = true;
      MedoraStore.saveState();
    }
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
    MedoraRouter.navigate(route || 'messages-alerts?tab=notifications');
  }

  function markAllNotificationsRead() {
    const notifs = MedoraStore.getState().notifications || [];
    notifs.forEach(n => { n.read = true; });
    MedoraStore.saveState();
    showToast('All imaging notifications marked as read.', 'success');
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
  }

  function updateOnlineStatus(status) {
    MedoraStore.setOnlineStatus(status);
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
    showToast(`Imaging workstation availability set to ${status}.`, 'info');
  }

  // Sidebar Component (Exact 10 + 2 items)
  function renderSidebar(container) {
    if (!container) return;
    const isCollapsed = MedoraStore.isSidebarCollapsed();
    const metrics = MedoraStore.getSummaryMetrics();
    const fullAccess = MedoraStore.hasFullAccess ? MedoraStore.hasFullAccess() : !MedoraStore.isTechnician();
    const modLabel = MedoraStore.getRoleModalityLabel ? MedoraStore.getRoleModalityLabel() : 'Imaging';

    const imagingRoutes = [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'imaging-orders', label: fullAccess ? 'Imaging Orders' : `${modLabel} Orders`, icon: 'imaging-orders', badge: metrics.pendingRequests > 0 ? metrics.pendingRequests : null },
      { id: 'check-in-preparation', label: 'Check-in & Preparation', icon: 'patients' },
      { id: 'technician-worklist', label: 'Technician Worklist', icon: 'appointments' },
      { id: 'scan-management', label: 'Scan Management', icon: 'imaging-reports' },
      { id: 'equipment-management', label: fullAccess ? 'Equipment Management' : `${modLabel} Equipment`, icon: 'settings' },
      { id: 'radiologist-coordination', label: 'Radiologist Coordination', icon: 'imaging-reports' },
      { id: 'messages-alerts', label: 'Messages & Alerts', icon: 'messages-alerts', badge: metrics.unreadMessages || null },
      ...(fullAccess ? [{ id: 'billing-coordination', label: 'Billing Coordination', icon: 'billing-status' }] : []),
      { id: 'reports', label: 'Reports', icon: 'reports' },
      ...(fullAccess ? [{ id: 'staff-management', label: 'Staff Management', icon: 'patients' }] : [])
    ];

    const accountRoutes = [
      ...(fullAccess ? [{ id: 'consent-management', label: 'Consent Management', icon: 'consent-management' }] : []),
      { id: 'settings', label: 'Settings', icon: 'settings' },
      { id: 'help-support', label: 'Help & Support', icon: 'help-support' }
    ];

    container.className = `app-sidebar ${isCollapsed ? 'collapsed' : ''}`;
    container.innerHTML = `
      <div class="sidebar-header" onclick="MedoraRouter.navigate('dashboard')" style="cursor:pointer;">
        <div class="brand-badge" title="MEDORA Imaging Portal">${getIcon('brand')}</div>
        <div class="brand-info">
          <span class="brand-name">MEDORA</span>
          <span class="brand-sub">IMAGING PORTAL</span>
        </div>
      </div>

      <div class="sidebar-scroll">
        <div class="nav-section-title">IMAGING WORKSPACE</div>
        ${imagingRoutes.map(item => `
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
    calculateAgeFromDob,
    formatPatientAgeDob,
    renderPatientIdsBadgeLine,
    renderBadge,
    renderSummaryCard,
    openModal,
    closeModal,
    confirmDialog,
    showToast,
    renderCriticalAlertBanner,
    triggerAudibleCriticalChime,
    acknowledgeBannerAlert,
    renderTopBar,
    updateOnlineStatus,
    selectSearchResult,
    openNotificationRoute,
    markAllNotificationsRead,
    renderSidebar
  };
})();
