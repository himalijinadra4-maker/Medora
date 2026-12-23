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
    calendar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>`,
    edit: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>`,
    xCircle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>`,
    activity: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    building: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>`,
    briefcase: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
    lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    key: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
    'billing-payments': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><line x1="6" x2="10" y1="15" y2="15"/></svg>`,
    'reports-analytics': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>`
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

    if (l.includes('active') || l.includes('checked-in') || l.includes('ready') || l.includes('completed') || l.includes('normal') || l.includes('accepted') || l.includes('approved') || l === 'admitted' || l.includes('under treatment') || l === 'paid') {
      cssClass = 'badge-mint';
    } else if (l.includes('in progress') || l.includes('waiting') || l.includes('warning') || l.includes('pending') || l.includes('high') || l.includes('transfer requested') || l.includes('discharge initiated') || l.includes('partially paid') || l.includes('partial access') || l.includes('administrative processing')) {
      cssClass = 'badge-warning';
    } else if (l.includes('critical') || l.includes('stat') || l.includes('urgent') || l.includes('abnormal') || l.includes('cancelled') || l.includes('rejected') || l.includes('declined') || l.includes('revoked') || l.includes('expired')) {
      cssClass = 'badge-critical';
    } else if (l.includes('scheduled') || l.includes('upcoming') || l.includes('draft') || l === 'discharged' || l === 'not initiated' || l === 'none' || l === 'not available' || l.includes('final bill') || l.includes('restricted')) {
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
  let activeEscListener = null;
  let previouslyFocusedElement = null;
  let savedBodyOverflow = '';

  function openModal(options) {
    closeModal();

    previouslyFocusedElement = document.activeElement;
    savedBodyOverflow = document.body.style.overflow || '';
    document.body.style.overflow = 'hidden';

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'active-app-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const boxSizeClass = options.size === 'lg' ? 'modal-lg' : (options.size === 'xl' ? 'modal-xl' : '');
    const customBoxClass = options.boxClass ? ` ${options.boxClass}` : '';

    overlay.innerHTML = `
      <div class="modal-box ${boxSizeClass}${customBoxClass}" tabindex="-1">
        <div class="modal-header">
          <div class="modal-title">${options.title || 'Medora Clinical Portal'}</div>
          <button type="button" class="modal-close-btn" id="modal-close-x" title="Close (Esc)" aria-label="Close modal">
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

    // Focus containment inside modal & Escape key
    activeEscListener = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      if (e.key === 'Tab' && activeModal) {
        const focusables = Array.from(activeModal.querySelectorAll('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(el => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', activeEscListener);

    if (typeof options.onRender === 'function') {
      options.onRender(overlay);
    }

    // Set initial keyboard focus inside dialog
    const firstInput = overlay.querySelector('select:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), button#modal-close-x');
    if (firstInput && typeof firstInput.focus === 'function') {
      setTimeout(() => { try { firstInput.focus(); } catch (err) {} }, 10);
    }
  }

  function closeModal() {
    const existing = document.getElementById('active-app-modal');
    if (existing) {
      existing.remove();
      activeModal = null;
    }
    if (activeEscListener) {
      window.removeEventListener('keydown', activeEscListener);
      activeEscListener = null;
    }
    document.body.style.overflow = savedBodyOverflow;
    if (previouslyFocusedElement && typeof previouslyFocusedElement.focus === 'function' && document.body.contains(previouslyFocusedElement)) {
      try { previouslyFocusedElement.focus(); } catch (err) {}
    }
    previouslyFocusedElement = null;
  }

  /**
   * Centralized Request Clinical Access (Restricted Data) Popup
   * Shared across Consent Management, Patients, and Appointments in both Hospital & Independent Practice modes.
   */
  function openRequestAccessModal(opts = {}) {
    const presetPatientId = typeof opts === 'string' ? opts : (opts.patientId || null);
    const linkedConsentId = typeof opts === 'object' ? (opts.linkedConsentId || null) : null;
    const onSubmitted = typeof opts === 'object' && typeof opts.onSubmitted === 'function' ? opts.onSubmitted : null;
    const patients = MedoraStore.getPatients ? MedoraStore.getPatients() : [];

    const dataCategories = [
      'Medications & Rx Orders',
      'Laboratory & Pathology',
      'Clinical Progress Notes',
      'Diagnoses & Problem List',
      'Treatment & Care Plans',
      'Demographics'
    ];

    openModal({
      title: `<span style="display:inline-flex; align-items:center; color:#30343B;">${getIcon('key')}</span><span>Request Clinical Access (Restricted Data)</span>`,
      boxClass: 'request-access-modal',
      bodyHtml: `
        <form id="central-request-access-form" onsubmit="return false;" novalidate>
          <div id="req-access-error" style="display:none; background:#F8F9FA; border:1px solid #DC2626; color:#991B1B; border-radius:8px; padding:10px 12px; margin-bottom:14px; font-size:12.5px; font-weight:500;"></div>

          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label" for="req-patient-select">Target Patient <span class="required">*</span></label>
            <select class="form-control" id="req-patient-select" required>
              <option value="">-- Select target patient --</option>
              ${patients.map(p => `
                <option value="${p.id}" ${presetPatientId === p.id ? 'selected' : ''}>
                  ${p.name} (${p.id} · ${p.mrn || ('MRN-' + p.id.replace('P-', ''))})
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label" for="req-access-scope">Access Scope &amp; Request Type <span class="required">*</span></label>
            <select class="form-control" id="req-access-scope" required>
              <option value="General Treatment & Consultation">General Treatment &amp; Consultation</option>
              <option value="Additional Restricted Data Access">Additional Restricted Data Access</option>
              <option value="Task-based Consent (Single Specific Procedure)">Task-based Consent (Single Specific Procedure)</option>
              <option value="Emergency / Acute Clinical Access">Emergency / Acute Clinical Access</option>
              <option value="Specialist Referral Evaluation">Specialist Referral Evaluation</option>
            </select>
          </div>

          <div class="form-group" id="req-specific-task-group" style="display:none; margin-bottom: 14px;">
            <label class="form-label" for="req-specific-task">Specific Task / Procedure Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="req-specific-task" placeholder="e.g., Pre-operative cardiovascular clearance or specific diagnostic review" />
          </div>

          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label">Requested Data Categories <span class="required">*</span></label>
            <div class="req-categories-grid">
              ${dataCategories.map((cat, idx) => `
                <label class="req-category-option" for="req-cat-${idx}">
                  <input type="checkbox" id="req-cat-${idx}" name="req-data-category" value="${cat}" />
                  <span>${cat}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-group" style="margin-bottom: 2px;">
            <label class="form-label" for="req-clinical-justification">Clinical Justification (Required for Review) <span class="required">*</span></label>
            <textarea class="form-control" id="req-clinical-justification" rows="4"
              placeholder="Describe the acute clinical need justifying access to restricted categories..." required></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="btn-cancel-access-request" style="background:#FFFFFF; border:1px solid #D1D5DB; color:#30343B;">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-access-request" style="background:#30343B; border-color:#30343B; color:#FFFFFF;">Submit Access Request</button>
      `,
      onRender: (modalEl) => {
        const scopeSelect = modalEl.querySelector('#req-access-scope');
        const taskGroup = modalEl.querySelector('#req-specific-task-group');
        const taskInput = modalEl.querySelector('#req-specific-task');
        const errorBox = modalEl.querySelector('#req-access-error');
        const cancelBtn = modalEl.querySelector('#btn-cancel-access-request');
        const submitBtn = modalEl.querySelector('#btn-submit-access-request');

        const toggleTaskField = () => {
          const isTaskBased = scopeSelect.value === 'Task-based Consent (Single Specific Procedure)';
          taskGroup.style.display = isTaskBased ? 'block' : 'none';
          taskInput.required = isTaskBased;
          if (!isTaskBased) taskInput.value = '';
        };

        scopeSelect.addEventListener('change', toggleTaskField);
        toggleTaskField();

        cancelBtn.onclick = closeModal;

        const showError = (msg, focusEl = null) => {
          errorBox.textContent = msg;
          errorBox.style.display = 'block';
          if (focusEl && typeof focusEl.focus === 'function') focusEl.focus();
        };

        submitBtn.onclick = () => {
          errorBox.style.display = 'none';
          const patientId = modalEl.querySelector('#req-patient-select').value;
          const accessScope = scopeSelect.value;
          const specificTaskName = taskInput.value.trim();
          const selectedCats = Array.from(modalEl.querySelectorAll('input[name="req-data-category"]:checked')).map(cb => cb.value);
          const justification = modalEl.querySelector('#req-clinical-justification').value.trim();

          if (!patientId) {
            showError('Please select a target patient.', modalEl.querySelector('#req-patient-select'));
            return;
          }
          if (accessScope === 'Task-based Consent (Single Specific Procedure)' && !specificTaskName) {
            showError('Please enter the Specific Task / Procedure Name for task-based consent.', taskInput);
            return;
          }
          if (selectedCats.length === 0) {
            showError('Please select at least one Requested Data Category.', modalEl.querySelector('input[name="req-data-category"]'));
            return;
          }
          if (!justification) {
            showError('Clinical Justification (Required for Review) is mandatory.', modalEl.querySelector('#req-clinical-justification'));
            return;
          }

          const selectedPatient = MedoraStore.getPatientById(patientId);
          const cfMeta = selectedPatient && selectedPatient.crossFacilityRegistration;
          const activeFac = MedoraStore.getActiveFacility ? MedoraStore.getActiveFacility() : { id: 'st-jude', name: 'St. Jude Medical Center' };

          const result = MedoraStore.requestAdditionalConsentAccess({
            patientId,
            accessScope,
            specificTaskName,
            categories: selectedCats,
            reason: justification,
            linkedConsentId,
            sourceFacilityId: (cfMeta && cfMeta.sourceFacilityId) || activeFac.id,
            sourceFacilityName: (cfMeta && cfMeta.sourceFacilityName) || activeFac.name,
            requestingFacilityId: activeFac.id,
            requestingFacilityName: activeFac.name
          });

          if (result && result.error) {
            showError(result.error);
            showToast(result.error, 'warning');
            return;
          }

          const patient = MedoraStore.getPatientById(patientId);
          closeModal();
          showToast(`Clinical access request submitted for ${patient ? patient.name : 'patient'} (Pending Review). Restricted records remain locked until patient authorization.`, 'success');

          if (onSubmitted) {
            onSubmitted(result);
          } else {
            MedoraRouter.handleRouteChange();
          }
        };
      }
    });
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
  // 8. TOP BAR & FACILITY THEME CONTROLLER
  // =========================================================================
  const APPLY_CUSTOM_FACILITY_PALETTE = true;
  const DEFAULT_PORTAL_THEME = {
    primary: '#1464C0',
    secondary: '#E8F1FB',
    accent: '#087F78',
    lightAccentBg: '#E6F4F3',
    sidebar: '#082B55',
    activeHighlight: '#0E8A98',
    hover: '#0F52A0',
    border: '#062244',
    focusRing: 'rgba(20, 100, 192, 0.22)'
  };

  function applyFacilityTheme(facility) {
    const fac = facility || MedoraStore.getActiveFacility();
    const configuredTheme = (fac && fac.theme) || (MedoraStore.getFacilityTheme ? MedoraStore.getFacilityTheme(fac && fac.id) : null);
    const theme = Object.assign({}, DEFAULT_PORTAL_THEME, (APPLY_CUSTOM_FACILITY_PALETTE && configuredTheme) ? configuredTheme : {});
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--facility-primary', theme.primary);
    rootStyle.setProperty('--facility-secondary', theme.secondary);
    rootStyle.setProperty('--facility-accent', theme.accent || '#009B91');
    rootStyle.setProperty('--facility-accent-bg', theme.lightAccentBg || '#E8F6F3');
    rootStyle.setProperty('--facility-sidebar', theme.sidebar);
    rootStyle.setProperty('--facility-active', theme.activeHighlight || theme.primary);
    rootStyle.setProperty('--facility-hover', theme.hover || theme.primary);
    rootStyle.setProperty('--facility-border', theme.border || '#062D4A');
    rootStyle.setProperty('--facility-focus-ring', theme.focusRing || 'rgba(0, 124, 195, 0.22)');
    rootStyle.setProperty('--primary-btn', theme.buttonColor || theme.primary);
    rootStyle.setProperty('--primary-btn-hover', theme.hover || theme.primary);
    document.body.setAttribute('data-active-facility', (fac && fac.id) || 'st-jude');
  }

  function playFacilitySwitchChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.09);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } catch (e) {
      // Audio playback skipped cleanly in restricted environments
    }
  }

  function renderTopBar(container) {
    if (!container) return;
    const currentFac = MedoraStore.getActiveFacility();
    const facilities = MedoraStore.getFacilities ? MedoraStore.getFacilities() : MedoraData.facilities;
    const associatedFacilities = facilities.filter(f => !f.isPrivatePractice);
    const privatePractices = facilities.filter(f => f.isPrivatePractice);
    const metrics = MedoraStore.getSummaryMetrics();
    const doctor = (MedoraStore.getDoctorProfile ? MedoraStore.getDoctorProfile() : null) || MedoraData.doctorProfile;
    const medoraId = doctor.medoraId || 'MED-DOC-001';

    const renderFacilityOption = (fac) => {
      const isSelected = fac.id === currentFac.id;
      const facIcon = fac.logoUrl
        ? `<img src="${fac.logoUrl}" alt="${fac.name}" style="width:18px; height:18px; border-radius:4px; object-fit:contain;" />`
        : getIcon(fac.isPrivatePractice ? 'briefcase' : 'building');
      return `
        <div class="facility-option ${isSelected ? 'selected' : ''}"
             data-facility-id="${fac.id}"
             style="padding: 10px 14px; cursor: pointer; border-bottom: 1px solid var(--border-light); display:flex; align-items:center; justify-content:space-between; gap:10px; background:${isSelected ? 'var(--facility-secondary)' : '#FFFFFF'}; transition: background 0.15s;"
             onclick="MedoraComponents.selectFacility('${fac.id}')">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <span style="width:28px; height:28px; border-radius:6px; background:var(--facility-secondary); color:var(--facility-primary); display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">
              ${facIcon}
            </span>
            <div style="min-width:0;">
              <div style="font-weight: 600; font-size: 13px; color: ${isSelected ? 'var(--facility-primary)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${fac.name}</div>
              <div style="font-size: 11px; color: var(--text-secondary);">${fac.type} · ${fac.rpmEnabled ? 'RPM Enabled' : 'Standard Care'}</div>
            </div>
          </div>
          ${isSelected ? `<span style="color:var(--facility-primary); display:flex; flex-shrink:0;" title="Active Facility">${getIcon('check')}</span>` : ''}
        </div>
      `;
    };

    const currentFacIcon = currentFac.logoUrl
      ? `<img src="${currentFac.logoUrl}" alt="${currentFac.name}" style="width:16px; height:16px; border-radius:3px; object-fit:contain;" />`
      : getIcon(currentFac.isPrivatePractice ? 'briefcase' : 'building');

    container.innerHTML = `
      <header class="app-topbar">
        <!-- Left: Sidebar Toggle & Prominent Active Facility Selector -->
        <div class="topbar-left">
          <button class="topbar-sidebar-toggle" id="btn-toggle-sidebar" title="Toggle Sidebar">
            ${getIcon('menu')}
          </button>

          <div style="position: relative;">
            <div class="facility-dropdown-trigger" id="facility-trigger" title="Active Workspace: ${currentFac.name} (Click to switch)">
              <span class="facility-icon-pill">${currentFacIcon}</span>
              <span class="pulse-indicator" title="Active Workspace"></span>
              <span class="facility-name" id="active-facility-name">${currentFac.name}</span>
              <span class="facility-badge">${currentFac.isPrivatePractice ? 'Private Practice' : (currentFac.shortLabel || currentFac.type.split(' ')[0])}</span>
              <span style="color:var(--text-muted); display:flex;">${getIcon('chevronDown')}</span>
            </div>

            <!-- Facility Dropdown -->
            <div class="dropdown-menu-popover" id="facility-popover" style="left:0; right:auto; width:330px; overflow:hidden;">
              <div style="padding: 9px 14px; border-bottom: 1px solid var(--border-light); font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); background:#FAFBFB;">
                Associated Facilities
              </div>
              ${associatedFacilities.map(renderFacilityOption).join('')}
              <div style="padding: 9px 14px; border-bottom: 1px solid var(--border-light); font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); background:#FAFBFB;">
                Private Practice
              </div>
              ${privatePractices.map(renderFacilityOption).join('')}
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
                <span class="doctor-license" id="topbar-doctor-medora-id">${medoraId} · ${doctor.license}</span>
              </div>
              <span style="color:var(--text-muted); display:flex; margin-left:2px;">${getIcon('chevronDown')}</span>
            </div>

            <!-- Profile Dropdown Menu -->
            <div class="dropdown-menu-popover" id="profile-popover" style="width: 245px;">
              <div style="padding: 12px 14px; border-bottom: 1px solid var(--border-light);">
                <div style="font-weight: 600; font-size: 13px;">${doctor.name}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${doctor.title} (${doctor.role || 'Doctor'})</div>
                <div style="font-size: 10.5px; color: var(--facility-primary); font-family:monospace; font-weight:600; margin-top:3px;">Medora ID: ${medoraId}</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family:monospace; margin-top:1px;">License: ${doctor.license}</div>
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

  function performFacilitySwitch(facilityId) {
    MedoraStore.setFacility(facilityId);
    const activeFac = MedoraStore.getActiveFacility();
    applyFacilityTheme(activeFac);
    playFacilitySwitchChime();
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    showToast(`Workspace switched to ${activeFac.name}.`, 'info');

    if (window.PatientsPage && typeof window.PatientsPage.resetFacilityFilters === 'function') {
      window.PatientsPage.resetFacilityFilters();
    }

    const sidebarContainer = document.getElementById('app-sidebar');
    if (sidebarContainer) renderSidebar(sidebarContainer);

    const topbarContainer = document.getElementById('topbar-container');
    if (topbarContainer) renderTopBar(topbarContainer);
    renderCriticalAlertBanner();

    // Prevent stale patient/record IDs from remaining on screen across facilities
    const rawHash = window.location.hash.slice(1) || 'dashboard';
    const [routePath, queryPart] = rawHash.split('?');
    const base = routePath.split('/')[0];
    if (!MedoraStore.isPrivatePractice() && ['billing-payments', 'reports-analytics'].includes(base)) {
      MedoraRouter.navigate('dashboard');
      return;
    }
    if (base === 'remote-patient-monitoring' && MedoraStore.isRpmEnabled && !MedoraStore.isRpmEnabled()) {
      MedoraRouter.navigate('dashboard');
      return;
    }
    if (queryPart || routePath.includes('/')) {
      if (['patients', 'consultations', 'care-management', 'remote-patient-monitoring', 'consent-management', 'appointments', 'telemedicine'].includes(base)) {
        MedoraRouter.navigate(base);
        return;
      }
    }

    MedoraRouter.handleRouteChange();
  }

  function selectFacility(facilityId) {
    document.querySelectorAll('.dropdown-menu-popover').forEach(p => p.classList.remove('active'));
    if (facilityId === MedoraStore.getActiveFacilityId()) return;

    const targetFac = (MedoraStore.getFacilities ? MedoraStore.getFacilities() : MedoraData.facilities).find(f => f.id === facilityId);
    const targetName = targetFac ? targetFac.name : 'selected facility';

    const inTeleCall = window.TelemedicinePage && typeof TelemedicinePage.isCallActive === 'function' && TelemedicinePage.isCallActive();
    const hasUnsavedTele = window.TelemedicinePage && typeof TelemedicinePage.hasUnsavedChanges === 'function' && TelemedicinePage.hasUnsavedChanges();
    const hasUnsavedCns = window.ConsultationsPage && typeof ConsultationsPage.hasUnsavedChanges === 'function' && ConsultationsPage.hasUnsavedChanges();

    if (inTeleCall || hasUnsavedTele || hasUnsavedCns) {
      confirmDialog(
        'Confirm Facility Workspace Switch',
        `You currently have ${inTeleCall ? 'an active teleconsultation session' : 'unsaved clinical consultation notes'}. Switching to <strong>${targetName}</strong> will exit the current clinical editor. Continue?`,
        'Switch Facility',
        () => {
          if (window.TelemedicinePage && typeof TelemedicinePage.clearActiveSession === 'function') {
            TelemedicinePage.clearActiveSession();
          }
          if (window.ConsultationsPage && typeof ConsultationsPage.clearDirtyState === 'function') {
            ConsultationsPage.clearDirtyState();
          }
          performFacilitySwitch(facilityId);
        }
      );
      return;
    }

    performFacilitySwitch(facilityId);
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
    if (!container) return;
    const isCollapsed = MedoraStore.isSidebarCollapsed();
    const metrics = MedoraStore.getSummaryMetrics();
    const rpmEnabled = MedoraStore.isRpmEnabled ? MedoraStore.isRpmEnabled() : true;
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;

    const renderNavLink = (item) => `
      <a class="nav-link" data-route="${item.id}" onclick="MedoraRouter.navigate('${item.id}')" title="${item.label}">
        <span class="nav-icon">${getIcon(item.icon)}</span>
        <span class="nav-label">${item.label}</span>
        ${item.badge ? `<span class="nav-badge ${item.isAlert ? 'critical' : ''}">${item.badge}</span>` : ''}
        <span class="sidebar-tooltip">${item.label}</span>
      </a>
    `;

    let navSectionsHtml = '';
    if (isPrivate) {
      const workspaceRoutes = [
        { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
        { id: 'appointments', label: 'Appointments', icon: 'appointments', badge: metrics.todayAppointments },
        { id: 'patients', label: 'Patients', icon: 'patients' }
      ];
      const clinicalManagementRoutes = [
        { id: 'prescriptions', label: 'Prescriptions', icon: 'prescriptions' },
        { id: 'diagnostic-orders', label: 'Diagnostic Orders', icon: 'diagnostic-orders' },
        { id: 'care-management', label: 'Care Management', icon: 'care-management' },
        { id: 'tasks-referrals', label: 'Tasks & Referrals', icon: 'tasks-referrals', badge: metrics.pendingTasks },
        ...(rpmEnabled ? [{ id: 'remote-patient-monitoring', label: 'Remote Patient Monitoring', icon: 'remote-patient-monitoring' }] : [])
      ];
      const practiceManagementRoutes = [
        { id: 'billing-payments', label: 'Billing & Payments', icon: 'billing-payments', badge: metrics.pendingInvoicesCount > 0 ? metrics.pendingInvoicesCount : null },
        { id: 'reports-analytics', label: 'Reports & Analytics', icon: 'reports-analytics' }
      ];
      const safetyRoutes = [
        { id: 'messages', label: 'Messages & Alerts', icon: 'messages', badge: metrics.unreadMessages > 0 ? metrics.unreadMessages : null },
        { id: 'clinical-alerts', label: 'Clinical Alerts', icon: 'clinical-alerts', badge: metrics.criticalAlerts > 0 ? metrics.criticalAlerts : null, isAlert: true },
        { id: 'consent-management', label: 'Consent Management', icon: 'consent-management' }
      ];
      const accountRoutes = [
        { id: 'settings', label: 'Settings', icon: 'settings' },
        { id: 'help-support', label: 'Help & Support', icon: 'help-support' }
      ];

      navSectionsHtml = `
        <div class="nav-section-title">Workspace</div>
        ${workspaceRoutes.map(renderNavLink).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">Clinical Management</div>
        ${clinicalManagementRoutes.map(renderNavLink).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">Practice Management</div>
        ${practiceManagementRoutes.map(renderNavLink).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">Communication &amp; Safety</div>
        ${safetyRoutes.map(renderNavLink).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">Account &amp; Governance</div>
        ${accountRoutes.map(renderNavLink).join('')}
      `;
    } else {
      // Associated Hospital Sidebar (Preserved Exact Layout)
      const clinicalRoutes = [
        { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
        { id: 'appointments', label: 'Appointments', icon: 'appointments', badge: metrics.todayAppointments },
        { id: 'patients', label: 'Patients', icon: 'patients' },
        { id: 'prescriptions', label: 'Prescriptions', icon: 'prescriptions' },
        { id: 'diagnostic-orders', label: 'Diagnostic Orders', icon: 'diagnostic-orders' },
        { id: 'care-management', label: 'Care Management', icon: 'care-management' },
        { id: 'tasks-referrals', label: 'Tasks & Referrals', icon: 'tasks-referrals', badge: metrics.pendingTasks },
        ...(rpmEnabled ? [{ id: 'remote-patient-monitoring', label: 'Remote Patient Monitoring', icon: 'remote-patient-monitoring' }] : []),
        { id: 'messages', label: 'Messages & Alerts', icon: 'messages', badge: metrics.unreadMessages > 0 ? metrics.unreadMessages : null },
        { id: 'clinical-alerts', label: 'Clinical Alerts', icon: 'clinical-alerts', badge: metrics.criticalAlerts > 0 ? metrics.criticalAlerts : null, isAlert: true },
        { id: 'consent-management', label: 'Consent Management', icon: 'consent-management' }
      ];

      const accountRoutes = [
        { id: 'settings', label: 'Settings', icon: 'settings' },
        { id: 'help-support', label: 'Help & Support', icon: 'help-support' }
      ];

      navSectionsHtml = `
        <div class="nav-section-title">Clinical Workspace</div>
        ${clinicalRoutes.map(renderNavLink).join('')}

        <div class="nav-section-title" style="margin-top: 14px;">Account &amp; Governance</div>
        ${accountRoutes.map(renderNavLink).join('')}
      `;
    }

    container.className = `app-sidebar ${isCollapsed ? 'collapsed' : ''}`;
    container.innerHTML = `
      <!-- Official MEDOREA Logo Header -->
      <div class="sidebar-header" onclick="MedoraRouter.navigate('dashboard')" style="cursor: pointer;" title="MEDOREA Doctor Portal">
        <img src="assets/images/medorea-logo-full.jpg" alt="MEDOREA" class="sidebar-logo-full" />
        <img src="assets/images/medorea-logo-icon.jpg" alt="MEDOREA" class="sidebar-logo-icon" />
      </div>

      <!-- Navigation Links -->
      <div class="sidebar-scroll">
        ${navSectionsHtml}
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
    openRequestAccessModal,
    confirmDialog,
    showToast,
    renderCriticalAlertBanner,
    acknowledgeBannerAlert,
    applyFacilityTheme,
    playFacilitySwitchChime,
    renderTopBar,
    updateDoctorOnlineStatus,
    selectFacility,
    selectSearchResult,
    markAllNotificationsRead,
    renderSidebar
  };
})();
