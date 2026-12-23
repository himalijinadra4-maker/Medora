/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — HELP & SUPPORT
 * Redesigned to match MEDORA Reception Portal Help & Support:
 * Header + Report an Issue, Dark Search Banner, 14 Compact Documentation Category Cards,
 * 2-Column FAQ Accordion + My Technical Tickets, and Unified Support Ticket Modal.
 */

window.MedoraHelpSupportPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let searchQuery = '';
  let openFaqIdx = 0;

  const DOC_CATEGORIES = [
    { id: 'hosp', title: 'Hospital & Department Management', icon: 'hospital', guides: ['Configuring Hospital Profile & Licenses', 'Creating & Managing Departments', 'Branch Working Hours & Holidays'] },
    { id: 'staff', title: 'Staff Management & Scheduling', icon: 'staff', guides: ['Adding New Staff Members', 'Inviting Existing Medora Professionals', 'Assigning Shifts & Leave Conflicts'] },
    { id: 'roles', title: 'Roles & Permissions', icon: 'roles', guides: ['Role Templates & Protected Roles', 'Creating Custom Facility Roles', 'Clinical & Audit Permission Locks'] },
    { id: 'pat', title: 'Patient Registration & Identity', icon: 'patients', guides: ['Standard, No-Phone & Emergency Intake', 'Duplicate Detection & Side-by-Side Merge', 'Record Completeness & Missing Docs'] },
    { id: 'appt', title: 'Appointment & Queue Management', icon: 'appointments', guides: ['Booking Appointments & Leave Blocking', 'Walk-in Patient Registration', 'Live Outpatient Queue Tokens'] },
    { id: 'oib', title: 'OPD, IPD & Bed Management', icon: 'beds', guides: ['Admitting Patients (IPD)', 'Bed Reservations & Releases', 'Doctor vs Admin Ward Transfers'] },
    { id: 'emg', title: 'Emergency Workflow', icon: 'emergency', guides: ['Acknowledging Critical Alerts', 'Temporary Emergency Identities', 'Trauma & Escalation Coordination'] },
    { id: 'care', title: 'Care & Task Management', icon: 'care', guides: ['Care Plan Team Assignment', 'Care Program Enrollment Monitoring', 'Task Assignment, Reassignment & Escalation'] },
    { id: 'dept', title: 'Department Operations', icon: 'departments', guides: ['Laboratory Technician Assignment & TAT', 'Pharmacy & Prescription Read-Only Oversight', 'Internal & External Referral Coordination'] },
    { id: 'bill', title: 'Billing & Service Pricing', icon: 'billing', guides: ['Configuring Facility Service Charges', 'Invoice & Payment Status Separation', 'Discounts, Tax & Historical Invoice Locks'] },
    { id: 'rep', title: 'Reports & Regulatory Compliance', icon: 'reports', guides: ['Generating Operational & Financial Reports', 'Exporting CSV Summaries', 'Audit & Activity Trail Review'] },
    { id: 'msg', title: 'Messages & Alerts', icon: 'messages', guides: ['Secure Staff Messaging', 'Notifications & Priority Alerts', 'Department Announcements'] },
    { id: 'cns', title: 'Consent Management', icon: 'compliance', guides: ['Requesting Additional Digital Consent', 'Exceptional Clinical Access Expiry', 'Consent History & Audit'] },
    { id: 'set', title: 'Account, Security & Settings', icon: 'settings', guides: ['Administrator Profile & Availability', 'MFA & Active Sessions', 'Master Management & Institutional Docs'] }
  ];

  const FAQS = [
    { q: 'How do I add a new staff member?', a: 'Open Staff Management → All Staff and click + Add Staff. Select the staff category/role; clinical or administrative fields update automatically.' },
    { q: 'How do I invite an existing Medora professional?', a: 'Go to Staff Management → Affiliations and use Invite Existing Medora Professional with their Medora Pro ID instead of creating a duplicate account.' },
    { q: 'How do I assign staff shifts and manage leave?', a: 'Use Staff Scheduling → + Assign Shift (with leave & overlap validation), and Doctor Management → Manage Leave or Review Request.' },
    { q: 'How do I manage roles and permissions?', a: 'Open Roles & Permissions, select a staff role from the dropdown (Facility Administrator is protected/read-only), update allowed checkboxes, and click Save Matrix.' },
    { q: 'How do I configure a new facility service charge?', a: 'Go to Settings → Facility Service Pricing and click + Add Service Charge. Price updates apply from their effective date without altering finalized invoices.' },
    { q: 'How do I reserve or allocate a patient bed?', a: 'Open OPD, IPD & Beds → Bed Management and click Reserve Bed on any Available bed, or use Admit Patient on the IPD / Admissions tab.' },
    { q: 'How do I process a doctor-requested ward transfer?', a: 'In OPD, IPD & Beds → IPD / Admissions, locate rows with Transfer Requested status and click Allocate Bed to reserve the destination bed and coordinate handover.' },
    { q: 'How do I assign and escalate operational tasks?', a: 'Open Task Management, click Assign Task for operational duties, or use Reassign / Escalate on active rows to notify supervisors.' },
    { q: 'How do I request additional patient consent?', a: 'Open Consent Management and click Request Additional Access to send a simulated patient-driven digital consent link via SMS or Email.' },
    { q: 'How do I coordinate an emergency response?', a: 'Click Open Alerts Desk in the top critical banner or open Emergency Workflow to acknowledge alerts and coordinate trauma/bed readiness.' },
    { q: 'How do I generate facility reports?', a: 'Open Reports, choose the operational or financial report category, apply date/branch filters, and generate or export the summary.' },
    { q: 'How do I report a technical issue?', a: 'Click + Report an Issue at the top right (or New Ticket under My Technical Tickets) and submit the issue details.' }
  ];

  const DEFAULT_TICKETS = [
    { id: 'TKT-4012', title: 'Staff scheduling conflict not updating', module: 'Staff Management', category: 'Workflow Issue', date: '2026-12-05', priority: 'High', status: 'In Progress', description: 'Overlapping shift validation check on weekend rotation.' },
    { id: 'TKT-4009', title: 'Facility service pricing synchronization issue', module: 'Settings & Preferences', category: 'Data Synchronization Issue', date: '2026-12-03', priority: 'Normal', status: 'Open', description: 'Verify effective date propagation for updated ICU daily bed rate.' },
    { id: 'TKT-4004', title: 'Bed availability status mismatch', module: 'OPD, IPD & Beds', category: 'Technical Issue', date: '2026-11-29', priority: 'High', status: 'Resolved', description: 'Resolved duplicate active bed state on Private Wing.' },
    { id: 'TKT-3998', title: 'Financial report export issue', module: 'Reports', category: 'Report & Export Issue', date: '2026-11-24', priority: 'Normal', status: 'Closed', description: 'CSV export column headers aligned with Billing Overview.' }
  ];

  function render(container) {
    const store = window.MedoraStore;
    const state = store.getState();
    if (!Array.isArray(state.supportTickets) || !state.supportTickets.length) {
      state.supportTickets = DEFAULT_TICKETS.map(t => ({ ...t }));
    }
    const tickets = state.supportTickets;
    const q = searchQuery.toLowerCase();
    const filteredCats = DOC_CATEGORIES.filter(c =>
      !q || c.title.toLowerCase().includes(q) || c.guides.some(g => g.toLowerCase().includes(q))
    );

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Help & Support</h1>
          <p class="page-subtitle">Facility administration workflow guidance, operational documentation and technical support.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" id="btn-report-issue">${icons.get('plus')} Report an Issue</button>
        </div>
      </div>

      <!-- Dark Search Banner (Reception Portal Reference) -->
      <div style="background:#262626; color:#FFFFFF; border-radius:10px; padding:26px 24px; text-align:center; margin-bottom:20px;">
        <h2 style="color:#FFFFFF; font-size:19px; font-weight:600; margin:0 0 6px;">How can we assist your facility administration today?</h2>
        <p style="color:#CCCCCC; font-size:12.5px; margin:0 0 14px;">Search facility administration documentation, operational guides and troubleshooting resources.</p>
        <div style="max-width:540px; margin:0 auto; position:relative;">
          <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#888888; display:flex;">${icons.get('search')}</span>
          <input type="text" class="form-control" id="help-search-input" value="${searchQuery}"
                 placeholder="Search guides (e.g. staff management, service pricing, bed allocation, consent)..."
                 style="padding-left:36px; height:38px; background:#FFFFFF; color:#111111; border:none; border-radius:6px;" />
        </div>
      </div>

      <!-- Compact Documentation Categories -->
      <div style="margin-bottom:20px;">
        <div style="font-size:13.5px; font-weight:600; margin-bottom:10px;">Browse Documentation Categories (${filteredCats.length})</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:10px;">
          ${filteredCats.map(cat => `
            <div class="card doc-cat-card" data-cat="${cat.id}" style="padding:12px 14px; cursor:pointer; display:flex; align-items:center; gap:12px; transition:background 0.15s;">
              <div style="width:34px; height:34px; border-radius:6px; background:var(--secondary-bg); color:var(--text-primary); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${icons.get(cat.icon)}
              </div>
              <div style="min-width:0;">
                <div style="font-size:12.5px; font-weight:600; color:var(--text-primary); line-height:1.3;">${cat.title}</div>
                <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">${cat.guides.length} guides</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Two-Column FAQ Accordion + My Technical Tickets -->
      <div class="split-grid-2" style="align-items:start; gap:20px;">
        <div class="card">
          <div class="card-header"><div class="card-title">${icons.get('helpCircle')}<span>Frequently Asked Questions</span></div></div>
          <div>
            ${FAQS.map((f, idx) => {
              const isOpen = openFaqIdx === idx;
              return `
                <div style="border-bottom:1px solid var(--border-light);">
                  <button type="button" class="faq-acc-btn" data-idx="${idx}" style="width:100%; text-align:left; padding:12px 16px; background:${isOpen ? '#FAFAFA' : '#FFFFFF'}; border:none; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:12.5px; font-weight:600; color:var(--text-primary);">
                    <span>${f.q}</span>
                    <span style="color:var(--text-muted);">${isOpen ? icons.get('chevronDown') : icons.get('chevronRight')}</span>
                  </button>
                  ${isOpen ? `<div style="padding:0 16px 12px; font-size:12px; color:var(--text-secondary); line-height:1.5; background:#FAFAFA;">${f.a}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${icons.get('fileText')}<span>My Technical Tickets (${tickets.length})</span></div>
            <button type="button" class="btn btn-secondary btn-xs" id="btn-new-ticket">${icons.get('plus')} New Ticket</button>
          </div>
          <div style="padding:12px 16px; display:flex; flex-direction:column; gap:10px;">
            ${tickets.map(t => `
              <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
                <div style="min-width:0;">
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span class="text-mono" style="font-size:11px; color:var(--text-muted);">${t.id}</span>
                    <span class="badge ${t.status === 'Resolved' || t.status === 'Closed' ? 'badge-success' : (t.status === 'In Progress' ? 'badge-warning' : 'badge-neutral')}">${t.status}</span>
                    <span class="badge badge-neutral">${t.priority}</span>
                  </div>
                  <div style="font-size:12.5px; font-weight:600; margin-top:3px;">${t.title}</div>
                  <div style="font-size:11px; color:var(--text-secondary);">${t.module} · ${t.date}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-xs btn-view-tkt" data-id="${t.id}">View Details</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('help-search-input')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render(container);
      const s = document.getElementById('help-search-input');
      if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });

    container.querySelectorAll('.doc-cat-card').forEach(card => {
      card.addEventListener('click', () => {
        const cat = DOC_CATEGORIES.find(c => c.id === card.getAttribute('data-cat'));
        if (!cat) return;
        comp.openModal({
          title: cat.title,
          width: '540px',
          bodyHtml: `
            <div style="display:grid; gap:10px;">
              ${cat.guides.map((g, i) => `
                <div style="padding:10px 12px; border:1px solid var(--border-light); border-radius:6px; background:#FAFAFA;">
                  <div style="font-size:13px; font-weight:600;">${i + 1}. ${g}</div>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">Operational documentation for Facility Administrators. All actions adhere to configured role permissions and audit logging.</div>
                </div>
              `).join('')}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    container.querySelectorAll('.faq-acc-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        openFaqIdx = openFaqIdx === idx ? -1 : idx;
        render(container);
      });
    });

    document.getElementById('btn-report-issue')?.addEventListener('click', () => openTicketModal(store, state));
    document.getElementById('btn-new-ticket')?.addEventListener('click', () => openTicketModal(store, state));

    container.querySelectorAll('.btn-view-tkt').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = tickets.find(x => x.id === btn.getAttribute('data-id'));
        if (!t) return;
        comp.openModal({
          title: `${t.id} — ${t.title}`,
          width: '540px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12.5px; margin-bottom:14px;">
              <div><strong>Related Module:</strong> ${t.module}</div>
              <div><strong>Category:</strong> ${t.category || 'Technical Issue'}</div>
              <div><strong>Priority:</strong> ${t.priority}</div>
              <div><strong>Status:</strong> <span class="badge badge-neutral">${t.status}</span></div>
              <div><strong>Submitted:</strong> ${t.date}</div>
              <div><strong>Reported By:</strong> ${state.adminProfile.name}</div>
            </div>
            <div style="padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px; margin-bottom:12px;">
              <strong>Description:</strong> ${t.description}
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">
              <strong>Simulated Support Response:</strong> Ticket logged in local demonstration queue. Live helpdesk integration requires backend ticketing API.
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function openTicketModal(store, state) {
    const admin = state.adminProfile;
    const modules = DOC_CATEGORIES.map(c => c.title);
    comp.openModal({
      title: 'Report an Issue / New Support Ticket',
      width: '580px',
      bodyHtml: `
        <form id="form-support-ticket">
          <div class="form-group">
            <label class="form-label">Issue Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="st-title" placeholder="Brief summary of the issue..." required />
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Related Module <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'st-mod',
                value: modules[0],
                placeholder: 'Select module...',
                searchPlaceholder: 'Search module...',
                options: modules.map(m => ({ value: m, label: m, searchText: m }))
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Issue Category <span class="required">*</span></label>
              <select class="form-control" id="st-cat">
                <option value="Technical Issue">Technical Issue</option>
                <option value="Data Synchronization Issue">Data Synchronization Issue</option>
                <option value="Login & Access Issue">Login & Access Issue</option>
                <option value="Permission Issue">Permission Issue</option>
                <option value="Workflow Issue">Workflow Issue</option>
                <option value="Report & Export Issue">Report & Export Issue</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Priority <span class="required">*</span></label>
              <select class="form-control" id="st-prio">
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Attachment (Optional)</label>
              <input type="file" class="form-control" id="st-file" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Issue Description (Do not include restricted clinical data) <span class="required">*</span></label>
            <textarea class="form-control" id="st-desc" rows="3" required></textarea>
          </div>
          <div class="split-grid-3" style="padding:8px 10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:11.5px; margin-bottom:10px;">
            <div><strong>Reported By:</strong> ${admin.name}</div>
            <div><strong>Facility:</strong> ${store.getActiveBranchName()}</div>
            <div><strong>Email:</strong> ${admin.email}</div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Submit Ticket</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        document.getElementById('form-support-ticket').addEventListener('submit', (e) => {
          e.preventDefault();
          const tktId = 'TKT-' + Math.floor(4100 + Math.random() * 899);
          const title = document.getElementById('st-title').value.trim();
          comp.closeModal();
          store.update(s => {
            if (!Array.isArray(s.supportTickets)) s.supportTickets = [];
            s.supportTickets.unshift({
              id: tktId,
              title,
              module: document.getElementById('st-mod').value,
              category: document.getElementById('st-cat').value,
              priority: document.getElementById('st-prio').value,
              description: document.getElementById('st-desc').value.trim(),
              date: window.MedoraData.dates.today,
              status: 'Open'
            });
            store.addAuditLog('Support Ticket', 'Help & Support', 'Created', `Submitted support ticket ${tktId}: ${title}.`);
          });
          comp.showToast(`Support ticket ${tktId} submitted.`);
        });
      }
    });
  }

  return { render };
})();
