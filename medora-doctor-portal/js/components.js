/**
 * MEDORA DOCTOR PORTAL — REUSABLE UI COMPONENTS & SVG ICON SYSTEM
 * Provides outline icons, topbar, sidebar, modals, toasts, cards, and avatars.
 */

window.MedoraComponents = (function() {
  'use strict';

  // =========================================================================
  // 1. OUTLINE SVG ICONS SYSTEM (LUCIDE-STYLE, 100% RELIABLE)
  // =========================================================================
  const Icons = {
    // Brand Mark (Medora 'M')
    brand: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5l8 7 8-7v14"/></svg>`,

    // 15 Sidebar Modules
    dashboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    appointments: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>`,
    patients: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    consultations: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`,
    prescriptions: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>`,
    'diagnostic-orders': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>`,
    'care-management': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11v6"/><path d="M9 14h6"/></svg>`,
    'tasks-referrals': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/></svg>`,
    telemedicine: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>`,
    'remote-patient-monitoring': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    messages: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    'clinical-alerts': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/></svg>`,
    'consent-management': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    consent: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    star: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    starFilled: `<svg width="18" height="18" viewBox="0 0 24 24" fill="#EAB308" stroke="#EAB308" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    trash: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    download: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
    history: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
    settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`,
    'audit-activity': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    'help-support': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`,

    // Utility & Actions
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
    mic: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
    micOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
    videoOn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>`,
    videoOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="m22 8-6 4 6 4V8Z"/><path d="M10.66 6H14a2 2 0 0 1 2 2v2.34l1 1"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/></svg>`,
    phoneOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" x2="2" y1="2" y2="22"/></svg>`,
    maximize: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>`,
    filter: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    fileText: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>`,
    eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
    sparkles: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z"/></svg>`,
    clock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    activity: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`
  };

  function getIcon(name, customClass = '') {
    const raw = Icons[name] || Icons['fileText'];
    if (customClass) {
      return raw.replace('<svg', `<svg class="${customClass}"`);
    }
    return raw;
  }

  // =========================================================================
  // 2. AVATAR RENDERER (GRAYSCALE & FALLBACK INITIALS)
  // =========================================================================
  function renderAvatar(name, photoUrl, size = 36) {
    const initials = (name || 'Patient')
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    // Use reliable inline SVG grayscale portrait illustration or initials
    // This ensures crisp, 100% reliable rendering without broken external images
    const fallbackSvg = `
      <svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="40" height="40" rx="20" fill="#2D3230"/>
        <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="600" font-family="Inter, sans-serif">${initials}</text>
      </svg>
    `;

    return `
      <div class="avatar-circle" style="width:${size}px; height:${size}px; min-width:${size}px;">
        ${fallbackSvg}
      </div>
    `;
  }

  // =========================================================================
  // 3. STATUS BADGE COMPONENT
  // =========================================================================
  function renderBadge(label, type = 'neutral') {
    let cssClass = 'badge-neutral';
    const l = (label || '').toLowerCase();

    if (l.includes('active') || l.includes('checked-in') || l.includes('ready') || l.includes('completed') || l.includes('normal') || l.includes('accepted')) {
      cssClass = 'badge-mint';
    } else if (l.includes('in progress') || l.includes('waiting') || l.includes('warning') || l.includes('pending') || l.includes('high')) {
      cssClass = 'badge-warning';
    } else if (l.includes('critical') || l.includes('stat') || l.includes('urgent') || l.includes('abnormal') || l.includes('cancelled')) {
      cssClass = 'badge-critical';
    } else if (l.includes('scheduled') || l.includes('upcoming') || l.includes('draft')) {
      cssClass = 'badge-neutral';
    }

    return `<span class="badge ${cssClass}"><span class="badge-dot"></span>${label}</span>`;
  }

  // =========================================================================
  // 4. SUMMARY STAT CARD COMPONENT (105-120px)
  // =========================================================================
  function renderSummaryCard(iconName, label, value, subtext, variant = '', onClickRoute = '') {
    return `
      <div class="stat-card ${variant}" ${onClickRoute ? `onclick="MedoraRouter.navigate('${onClickRoute}')" style="cursor:pointer;" title="Navigate to ${label}"` : ''}>
        <div class="stat-top">
          <span class="stat-label">${label}</span>
          <div class="stat-icon-wrapper">
            ${getIcon(iconName)}
          </div>
        </div>
        <div class="stat-middle">
          <div class="stat-value">${value}</div>
        </div>
        <div class="stat-bottom">
          <div class="stat-meta">${subtext}</div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 5. MODAL SYSTEM
  // =========================================================================
  let activeModal = null;

  function openModal(options) {
    closeModal();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'active-app-modal';

    const boxSizeClass = options.size === 'lg' ? 'modal-lg' : (options.size === 'xl' ? 'modal-xl' : '');

    overlay.innerHTML = `
      <div class="modal-box ${boxSizeClass}">
        <div class="modal-header">
          <div class="modal-title">${options.title || 'Medora Clinical Portal'}</div>
          <button class="modal-close-btn" id="modal-close-x" title="Close (Esc)">
            ${getIcon('x')}
          </button>
        </div>
        <div class="modal-body" id="modal-body-content">
          ${options.bodyHtml || options.content || ''}
        </div>
        ${(options.footerHtml || options.footer) ? `<div class="modal-footer">${options.footerHtml || options.footer}</div>` : ''}
      </div>
    `;

    document.body.appendChild(overlay);
    activeModal = overlay;

    // Attach close triggers
    overlay.querySelector('#modal-close-x').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    // Escape key listener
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
    if (existing) {
      existing.remove();
      activeModal = null;
    }
  }

  function confirmDialog(title, message, confirmBtnText = 'Confirm', onConfirm) {
    openModal({
      title: title,
      bodyHtml: `<p style="font-size: 13.5px; line-height: 1.5; color: var(--text-primary);">${message}</p>`,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="modal-confirm-btn">${confirmBtnText}</button>
      `,
      onRender: (el) => {
        el.querySelector('#modal-confirm-btn').addEventListener('click', () => {
          closeModal();
          if (typeof onConfirm === 'function') onConfirm();
        });
      }
    });
  }

  // =========================================================================
  // 6. TOAST NOTIFICATIONS
  // =========================================================================
  function showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = getIcon('check');
    if (type === 'error') icon = getIcon('alertTriangle');
    if (type === 'warning') icon = getIcon('alertTriangle');

    toast.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="display:flex; width:16px; height:16px;">${icon}</span>
        <span>${message}</span>
      </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, duration);
  }

  // =========================================================================
  // 7. CRITICAL ALERT BANNER
  // =========================================================================
  function renderCriticalAlertBanner() {
    const bannerContainer = document.getElementById('critical-alert-banner-container');
    if (!bannerContainer) return;

    const critical = MedoraStore.getCriticalAlert();
    if (!critical) {
      bannerContainer.innerHTML = '';
      bannerContainer.classList.add('hidden');
      return;
    }

    bannerContainer.classList.remove('hidden');
    bannerContainer.innerHTML = `
      <div class="critical-alert-banner">
        <div class="critical-alert-content">
          <span style="color:var(--critical); display:flex; align-items:center;">
            ${getIcon('alertTriangle')}
          </span>
          <span>
            <strong>CRITICAL CLINICAL ALERT:</strong>
            ${critical.patientName} (${critical.patientId}) — ${critical.description}
          </span>
        </div>
        <div class="critical-alert-actions">
          <button type="button" class="btn-banner-ack" onclick="MedoraComponents.acknowledgeBannerAlert('${critical.id}')">
            Acknowledge Alert
          </button>
          <button type="button" class="btn-banner-desk" onclick="MedoraRouter.navigate('clinical-alerts')">
            Open Alerts Desk
          </button>
        </div>
      </div>
    `;
  }

  function acknowledgeBannerAlert(alertId) {
    MedoraStore.acknowledgeAlert(alertId);
    showToast('Critical alert acknowledged. Recorded in audit activity.', 'success');
    renderCriticalAlertBanner();
  }

  // =========================================================================
  // 8. TOP BAR COMPONENT
  // =========================================================================
  function renderTopBar(container) {
    const currentFac = MedoraStore.getActiveFacility();
    const facilities = MedoraData.facilities;
    const metrics = MedoraStore.getSummaryMetrics();
    const doctor = MedoraData.doctorProfile;

    container.innerHTML = `
      <header class="app-topbar">
        <!-- Left: Sidebar Toggle & Facility Selector -->
        <div class="topbar-left">
          <button class="topbar-sidebar-toggle" id="btn-toggle-sidebar" title="Toggle Sidebar">
            ${getIcon('menu')}
          </button>

          <div style="position: relative;">
            <div class="facility-dropdown-trigger" id="facility-trigger">
              <span class="pulse-indicator"></span>
              <span class="facility-name">${currentFac.name}</span>
              <span class="facility-badge">${currentFac.type.split(' ')[0]}</span>
              <span style="color:var(--text-muted); display:flex;">${getIcon('chevronDown')}</span>
            </div>

            <!-- Facility Dropdown -->
            <div class="dropdown-menu-popover" id="facility-popover" style="left:0; right:auto; width:300px;">
              <div style="padding: 10px 14px; border-bottom: 1px solid var(--border-light); font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--text-muted);">
                Switch Healthcare Facility
              </div>
              ${facilities.map(fac => `
                <div class="facility-option ${fac.id === currentFac.id ? 'selected' : ''}" 
                     style="padding: 10px 14px; cursor: pointer; border-bottom: 1px solid var(--border-light); display:flex; align-items:center; justify-content:space-between;"
                     onclick="MedoraComponents.selectFacility('${fac.id}')">
                  <div>
                    <div style="font-weight: 600; font-size: 13px; color: ${fac.id === currentFac.id ? 'var(--mint-text)' : 'var(--text-primary)'};">${fac.name}</div>
                    <div style="font-size: 11px; color: var(--text-secondary);">${fac.type}</div>
                  </div>
                  ${fac.id === currentFac.id ? `<span style="color:var(--success);">${getIcon('check')}</span>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Middle: Global Search -->
        <div class="topbar-center">
          <div class="global-search-wrapper">
            <span class="global-search-icon">${getIcon('search')}</span>
            <input type="text" class="global-search-input" id="global-search-input" 
                   placeholder="Search patients, appointments, prescriptions and reports..." autocomplete="off" />
            <span class="search-shortcut-badge">Ctrl K</span>

            <!-- Global Search Results Dropdown -->
            <div class="search-results-dropdown" id="global-search-results"></div>
          </div>
        </div>

        <!-- Right: Online Status, Notifications, Doctor Profile -->
        <div class="topbar-right">
          <!-- Doctor Online/Offline Availability Dropdown -->
          <div style="position: relative;">
            <div class="system-status-indicator" id="doctor-online-status-trigger" style="cursor: pointer; user-select: none; padding: 4px 8px; border-radius: 4px; transition: background 0.15s; display: flex; align-items: center; gap: 6px;" title="Click to toggle Online/Offline availability">
              <span id="status-indicator-dot" style="width:7px; height:7px; border-radius:50%; background:${(MedoraStore.getDoctorOnlineStatus ? MedoraStore.getDoctorOnlineStatus() : 'Online') === 'Offline' ? '#94A3B8' : 'var(--success)'}; flex-shrink:0;"></span>
              <span id="status-indicator-text" style="font-size:12px; color:var(--text-secondary); font-weight:500;">${MedoraStore.getDoctorOnlineStatus ? MedoraStore.getDoctorOnlineStatus() : 'Online'}</span>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${getIcon('chevronDown')}</span>
            </div>

            <!-- Online/Offline Dropdown Menu -->
            <div class="dropdown-menu-popover" id="online-status-popover" style="width: 140px; padding: 4px 0; z-index: 100;">
              <div class="online-status-option ${(MedoraStore.getDoctorOnlineStatus ? MedoraStore.getDoctorOnlineStatus() : 'Online') === 'Online' ? 'active-status' : ''}" style="padding: 8px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 12px; transition: background 0.15s; ${(MedoraStore.getDoctorOnlineStatus ? MedoraStore.getDoctorOnlineStatus() : 'Online') === 'Online' ? 'background: #F1F5F4; font-weight: 600;' : ''}" onclick="MedoraComponents.updateDoctorOnlineStatus('Online')">
                <span style="width:7px; height:7px; border-radius:50%; background:var(--success); flex-shrink:0;"></span>
                <span>Online</span>
              </div>
              <div class="online-status-option ${(MedoraStore.getDoctorOnlineStatus ? MedoraStore.getDoctorOnlineStatus() : 'Online') === 'Offline' ? 'active-status' : ''}" style="padding: 8px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 12px; transition: background 0.15s; ${(MedoraStore.getDoctorOnlineStatus ? MedoraStore.getDoctorOnlineStatus() : 'Online') === 'Offline' ? 'background: #F1F5F4; font-weight: 600;' : ''}" onclick="MedoraComponents.updateDoctorOnlineStatus('Offline')">
                <span style="width:7px; height:7px; border-radius:50%; background:#94A3B8; flex-shrink:0;"></span>
                <span>Offline</span>
              </div>
            </div>
          </div>

          <!-- Notification Bell -->
          <div style="position: relative;">
            <button class="icon-btn" id="notif-trigger" title="Notifications">
              ${getIcon('bell')}
              ${metrics.criticalAlerts > 0 ? `<span class="badge-counter">${metrics.criticalAlerts}</span>` : ''}
            </button>

            <!-- Notifications Dropdown -->
            <div class="dropdown-menu-popover" id="notif-popover" style="width: 340px;">
              <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                <span style="font-weight: 600; font-size: 13px;">Clinical Notifications</span>
                <span style="font-size: 11px; color: var(--mint-text); cursor:pointer; font-weight:500;" onclick="MedoraComponents.markAllNotificationsRead()">Mark all as read</span>
              </div>
              <div style="max-height: 280px; overflow-y: auto; padding: 6px 0;">
                ${MedoraStore.getAlerts().slice(0, 4).map(a => `
                  <div style="padding: 10px 16px; border-bottom: 1px solid var(--border-light); font-size: 12px; cursor:pointer;" onclick="MedoraRouter.navigate('clinical-alerts')">
                    <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                      <strong style="color:${a.severity === 'Critical' ? 'var(--critical)' : 'var(--warning-text)'};">${a.severity.toUpperCase()}: ${a.type}</strong>
                      <span style="color:var(--text-muted); font-size:10px;">${a.time}</span>
                    </div>
                    <div style="color:var(--text-primary); line-height:1.3;">${a.patientName} — ${a.description}</div>
                  </div>
                `).join('')}
              </div>
              <div style="padding: 8px 16px; border-top: 1px solid var(--border-color); text-align:center;">
                <a style="font-size: 12px; font-weight:600; color:var(--text-primary); cursor:pointer;" onclick="MedoraRouter.navigate('clinical-alerts')">View All Clinical Alerts &rarr;</a>
              </div>
            </div>
          </div>

          <!-- Doctor Profile Dropdown -->
          <div style="position: relative;">
            <div class="doctor-profile-trigger" id="doctor-profile-trigger">
              <div class="doctor-avatar-circle">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                  <rect width="34" height="34" rx="17" fill="#272A28"/>
                  <text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="600" font-family="Inter, sans-serif">SB</text>
                </svg>
              </div>
              <div class="doctor-meta">
                <span class="doctor-name">${doctor.name}</span>
                <span class="doctor-license">${doctor.license}</span>
              </div>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${getIcon('chevronDown')}</span>
            </div>

            <!-- Profile Dropdown Menu -->
            <div class="dropdown-menu-popover" id="profile-popover" style="width: 220px;">
              <div style="padding: 12px 14px; border-bottom: 1px solid var(--border-light);">
                <div style="font-weight: 600; font-size: 13px;">${doctor.name}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${doctor.title}</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family:monospace; margin-top:2px;">${doctor.license}</div>
              </div>
              <div style="padding: 6px 0;">
                <div style="padding: 8px 14px; cursor: pointer; display:flex; align-items:center; gap:8px; font-size:12.5px;" onclick="MedoraRouter.navigate('settings')">
                  ${getIcon('user')} <span>My Profile</span>
                </div>
                <div style="padding: 8px 14px; cursor: pointer; display:flex; align-items:center; gap:8px; font-size:12.5px;" onclick="MedoraRouter.navigate('settings')">
                  ${getIcon('settings')} <span>Settings & Preferences</span>
                </div>
                <div style="border-top: 1px solid var(--border-light); margin: 4px 0;"></div>
                <div style="padding: 8px 14px; cursor: pointer; display:flex; align-items:center; gap:8px; font-size:12.5px; color: var(--critical);" onclick="MedoraApp.logout()">
                  ${getIcon('logOut')} <span>Sign Out</span>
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
    // Sidebar toggle button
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

    // Dropdown toggles
    setupDropdown('facility-trigger', 'facility-popover');
    setupDropdown('doctor-online-status-trigger', 'online-status-popover');
    setupDropdown('notif-trigger', 'notif-popover');
    setupDropdown('doctor-profile-trigger', 'profile-popover');

    // Global Search Live Handler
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
          searchResults.innerHTML = `
            <div style="padding: 16px; text-align: center; color: var(--text-secondary); font-size: 12px;">
              No matching clinical records found in ${MedoraStore.getActiveFacility().name}.
            </div>
          `;
        } else {
          searchResults.innerHTML = hits.map(hit => `
            <div class="search-result-item" style="padding: 10px 14px; border-bottom: 1px solid var(--border-light); cursor: pointer;"
                 onclick="MedoraComponents.selectSearchResult('${hit.route}')">
              <div style="display:flex; align-items:center; justify-content:space-between;">
                <span style="font-weight: 600; font-size: 13px; color: var(--text-primary);">${hit.title}</span>
                <span class="tag-chip" style="font-size: 10px;">${hit.type}</span>
              </div>
              <div style="font-size: 11.5px; color: var(--text-secondary); margin-top: 2px;">${hit.subtitle}</div>
            </div>
          `).join('');
        }
        searchResults.classList.add('active');
      });

      // Close on outside click
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.global-search-wrapper')) {
          searchResults.classList.remove('active');
        }
      });

      // Shortcut Ctrl+K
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
      // Close other popovers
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

  function selectFacility(facilityId) {
    MedoraStore.setFacility(facilityId);
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    showToast(`Switched workspace to ${MedoraStore.getActiveFacility().name}`, 'info');
    // Re-render current page
    MedoraRouter.handleRouteChange();
    renderTopBar(document.getElementById('topbar-container'));
    renderCriticalAlertBanner();
  }

  function selectSearchResult(route) {
    const searchResults = document.getElementById('global-search-results');
    const searchInput = document.getElementById('global-search-input');
    if (searchResults) searchResults.classList.remove('active');
    if (searchInput) searchInput.value = '';
    MedoraRouter.navigate(route);
  }

  function markAllNotificationsRead() {
    const alerts = MedoraStore.getAlerts();
    alerts.forEach(a => { a.acknowledged = true; });
    showToast('All notifications marked as read.', 'success');
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    renderTopBar(document.getElementById('topbar-container'));
    renderCriticalAlertBanner();
  }

  function updateDoctorOnlineStatus(status) {
    const s = (status === 'Offline') ? 'Offline' : 'Online';
    if (window.MedoraStore && window.MedoraStore.setDoctorOnlineStatus) {
      MedoraStore.setDoctorOnlineStatus(s);
    }
    const dot = document.getElementById('status-indicator-dot');
    const text = document.getElementById('status-indicator-text');
    if (dot) dot.style.background = (s === 'Offline') ? '#94A3B8' : 'var(--success)';
    if (text) text.textContent = s;

    const popover = document.getElementById('online-status-popover');
    if (popover) {
      popover.classList.remove('active');
      const options = popover.querySelectorAll('.online-status-option');
      options.forEach(opt => {
        const isCurrent = opt.textContent.trim().includes(s);
        opt.style.background = isCurrent ? '#F1F5F4' : '';
        opt.style.fontWeight = isCurrent ? '600' : '400';
      });
    }
    showToast(`Doctor availability set to ${s}.`, 'info');
  }

  // =========================================================================
  // 9. SIDEBAR COMPONENT
  // =========================================================================
  function renderSidebar(container) {
    const isCollapsed = MedoraStore.isSidebarCollapsed();
    const metrics = MedoraStore.getSummaryMetrics();

    // Restructured Sidebar per Requirements
    const clinicalRoutes = [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'appointments', label: 'Appointments', icon: 'appointments', badge: metrics.todayAppointments },
      { id: 'patients', label: 'Patients', icon: 'patients' },
      { id: 'prescriptions', label: 'Prescriptions', icon: 'prescriptions' },
      { id: 'diagnostic-orders', label: 'Diagnostic Orders', icon: 'diagnostic-orders' },
      { id: 'care-management', label: 'Care Management', icon: 'care-management' },
      { id: 'tasks-referrals', label: 'Tasks & Referrals', icon: 'tasks-referrals', badge: metrics.pendingTasks },
      { id: 'remote-patient-monitoring', label: 'Remote Patient Monitoring', icon: 'remote-patient-monitoring' },
      { id: 'messages', label: 'Messages & Alerts', icon: 'messages', badge: metrics.unreadMessages > 0 ? metrics.unreadMessages : null },
      { id: 'clinical-alerts', label: 'Clinical Alerts', icon: 'clinical-alerts', badge: metrics.criticalAlerts > 0 ? metrics.criticalAlerts : null, isAlert: true },
      { id: 'consent-management', label: 'Consent Management', icon: 'consent-management' }
    ];

    const accountRoutes = [
      { id: 'settings', label: 'Settings', icon: 'settings' },
      { id: 'help-support', label: 'Help & Support', icon: 'help-support' }
    ];

    container.className = `app-sidebar ${isCollapsed ? 'collapsed' : ''}`;
    container.innerHTML = `
      <!-- Brand Logo Header -->
      <div class="sidebar-header" onclick="MedoraRouter.navigate('dashboard')" style="cursor: pointer;">
        <div class="brand-badge" title="Medora Health">
          ${getIcon('brand')}
        </div>
        <div class="brand-info">
          <span class="brand-name">MEDORA</span>
          <span class="brand-sub">Doctor Portal</span>
        </div>
      </div>

      <!-- Navigation Links -->
      <div class="sidebar-scroll">
        <div class="nav-section-title">Clinical Workspace</div>
        ${clinicalRoutes.map(item => `
          <a class="nav-link" data-route="${item.id}" onclick="MedoraRouter.navigate('${item.id}')" title="${item.label}">
            <span class="nav-icon">${getIcon(item.icon)}</span>
            <span class="nav-label">${item.label}</span>
            ${item.badge ? `<span class="nav-badge ${item.isAlert ? 'critical' : ''}">${item.badge}</span>` : ''}
            <span class="sidebar-tooltip">${item.label}</span>
          </a>
        `).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">Account & Governance</div>
        ${accountRoutes.map(item => `
          <a class="nav-link" data-route="${item.id}" onclick="MedoraRouter.navigate('${item.id}')" title="${item.label}">
            <span class="nav-icon">${getIcon(item.icon)}</span>
            <span class="nav-label">${item.label}</span>
            <span class="sidebar-tooltip">${item.label}</span>
          </a>
        `).join('')}
      </div>

      <!-- Footer Collapse Control -->
      <div class="sidebar-footer">
        <button class="sidebar-toggle-btn" id="btn-sidebar-collapse-bottom">
          <span class="nav-icon">${getIcon('chevronLeft')}</span>
          <span class="toggle-text" style="margin-left: 8px;">Collapse Sidebar</span>
        </button>
      </div>
    `;

    const collapseBottomBtn = container.querySelector('#btn-sidebar-collapse-bottom');
    if (collapseBottomBtn) {
      collapseBottomBtn.onclick = () => {
        const nextCollapsed = !container.classList.contains('collapsed');
        container.classList.toggle('collapsed', nextCollapsed);
        MedoraStore.setSidebarCollapsed(nextCollapsed);
      };
    }
  }

  return {
    Icons,
    getIcon,
    renderAvatar,
    renderBadge,
    renderSummaryCard,
    openModal,
    closeModal,
    confirmDialog,
    showToast,
    renderCriticalAlertBanner,
    acknowledgeBannerAlert,
    renderTopBar,
    updateDoctorOnlineStatus,
    selectFacility,
    selectSearchResult,
    markAllNotificationsRead,
    renderSidebar
  };
})();
