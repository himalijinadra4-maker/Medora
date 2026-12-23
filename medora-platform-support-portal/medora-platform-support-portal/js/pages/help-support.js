/**
 * MEDORA PLATFORM SUPPORT PANEL — HELP & SUPPORT MODULE (PSUP-P1-011)
 * Matches Doctor Portal Help & Support layout in grayscale wireframe palette.
 */

window.HelpSupportPage = (function() {
  'use strict';

  let searchTerm = '';

  const DOC_CATEGORIES = [
    {
      id: 'doc-users',
      name: 'User Support',
      count: '4 guides',
      icon: 'users',
      summary: 'Mandatory identity verification, password reset links, unlocking locked accounts, and MFA re-enrollment.',
      steps: [
        'Open User Support and locate the staff account by Name, MEDORA ID, or Staff ID.',
        'Open User Account Details and select Reset Password, Unlock Account, or Reset MFA.',
        'Complete simulated identity verification before confirming the action.',
        'Verify the action is recorded in Previous Support Actions and Audit & Activity.'
      ]
    },
    {
      id: 'doc-tickets',
      name: 'Ticket Management',
      count: '5 guides',
      icon: 'tickets',
      summary: 'Ticket intake sources, team-filtered assignment, investigation notes, information requests, escalation, and closure.',
      steps: [
        'Assign New tickets to an authorized team and staff member.',
        'Start Investigation to move Assigned tickets to In Progress.',
        'Use Request Additional Information when waiting on a reporter.',
        'Record Resolution Summary and Corrective Action before closing.'
      ]
    },
    {
      id: 'doc-monitoring',
      name: 'System Monitoring',
      count: '3 guides',
      icon: 'monitoring',
      summary: 'Read-only monitoring of Application Services, APIs, Databases, Background Jobs, and Error Logs.',
      steps: [
        'Inspect service availability, response time, and error rate in View Details.',
        'For degraded or unavailable services without an active ticket, click Create Support Ticket.',
        'Use View Linked Ticket when an active incident ticket already exists.'
      ]
    },
    {
      id: 'doc-devices',
      name: 'Device Management',
      count: '4 guides',
      icon: 'devices',
      summary: 'Enrolling clinical tablets, mobile devices, and workstations; remote logout and authorized remote wipe.',
      steps: [
        'Register new endpoints using Enroll Device.',
        'Use Remote Logout to terminate active sessions on misplaced devices.',
        'Request Remote Wipe only with a linked security ticket and record authorization before simulated execution.'
      ]
    },
    {
      id: 'doc-integrations',
      name: 'Integration Monitoring',
      count: '4 guides',
      icon: 'integrations',
      summary: 'Monitoring HL7/FHIR queues, Payment, SMS, and Email gateways without exposing clinical payloads.',
      steps: [
        'Check API Status and HL7/FHIR Queue tabs for failed or queued messages.',
        'Create a linked support ticket for degraded external gateways when none exists.'
      ]
    },
    {
      id: 'doc-backups',
      name: 'Backup & Recovery',
      count: '3 guides',
      icon: 'backup',
      summary: 'Monitoring nightly backups, restore verification drills, and recovery alerts (read-only).',
      steps: [
        'Review Backup Status and Backup History for failed snapshot jobs.',
        'Acknowledge Recovery Alerts and track resolution via the linked Infrastructure Team ticket.'
      ]
    },
    {
      id: 'doc-security',
      name: 'Account & Security',
      count: '3 guides',
      icon: 'shield',
      summary: 'Mandatory MFA enforcement, password rotation, session controls, and role boundaries.',
      steps: [
        'Platform Support officers cannot disable mandatory MFA or view plaintext passwords.',
        'Clinical records, prescriptions, lab results, and billing invoices remain strictly inaccessible.'
      ]
    },
    {
      id: 'doc-reports',
      name: 'Reports & Audit Logs',
      count: '4 guides',
      icon: 'reports',
      summary: 'Generating Ticket, SLA, System Availability, and Technical Incident reports and reviewing immutable audit logs.',
      steps: [
        'Open Reports to generate CSV or Printable PDF operational summaries.',
        'Open Settings → Audit & Activity to review read-only support, login, and configuration history.'
      ]
    }
  ];

  const FAQS = [
    {
      q: 'How do I unlock a user account?',
      a: 'Go to User Support → Locked Accounts, open the user account details page, click Unlock Account, complete simulated identity verification, enter the verified unlock reason, and click Confirm Account Unlock. Unlocking does not reset the password or MFA.'
    },
    {
      q: "How do I reset a user's MFA?",
      a: 'Open the user account in User Support, select Reset MFA, complete identity verification, provide the MFA reset reason, and click Confirm MFA Reset. The account will be marked as requiring MFA re-enrollment without permanently disabling mandatory MFA.'
    },
    {
      q: 'How do I register a new device?',
      a: 'Navigate to Device Management and click Enroll Device. Enter the device name, type, identifier, operating system, facility, department, and enrollment reason, then submit to add it to Registered Devices.'
    },
    {
      q: 'How do I escalate a support ticket?',
      a: 'Open an In Progress ticket in Ticket Management, click More Actions → Escalate Ticket, enter the escalation reason, select the target team and filtered staff member, set priority, and submit.'
    },
    {
      q: 'How do I handle a failed backup?',
      a: 'Open Backup & Recovery → Recovery Alerts, review the failure details, acknowledge the alert, and open or create the linked Infrastructure Team ticket to track staging quota or storage resolution. Direct database recovery is restricted.'
    }
  ];

  const SAMPLE_INTERNAL_TICKETS = [
    {
      id: 'INT-901',
      title: 'Support console session timeout too short during bulk audit review',
      category: 'Other Technical Issue',
      priority: 'Low',
      date: '2026-12-16 02:15 PM',
      status: 'Resolved',
      linkedTicketId: ''
    },
    {
      id: 'INT-902',
      title: 'Request read-only telemetry latency graph for HL7 retry worker',
      category: 'Integration Failure',
      priority: 'Medium',
      date: '2026-12-17 11:05 AM',
      status: 'In Progress',
      linkedTicketId: ''
    },
    {
      id: 'INT-903',
      title: 'Exported SLA report CSV timezone label clarification',
      category: 'System Availability',
      priority: 'Low',
      date: '2026-12-18 09:10 AM',
      status: 'Assigned',
      linkedTicketId: ''
    }
  ];

  function getInternalTickets() {
    const profile = MedoraStore.getProfile();
    const userSubmitted = MedoraStore.getAllTickets()
      .filter(t => t.affectedPortal === 'Platform Support Panel' && (t.userId === profile.staffId || t.reportedBy === profile.name))
      .map(t => ({
        id: t.id,
        title: t.title,
        category: t.category,
        priority: t.priority,
        date: t.createdDate,
        status: t.status,
        linkedTicketId: t.id
      }));
    return [...userSubmitted, ...SAMPLE_INTERNAL_TICKETS];
  }

  function render(container) {
    const q = searchTerm.trim().toLowerCase();
    const filteredCats = q
      ? DOC_CATEGORIES.filter(c => c.name.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q))
      : DOC_CATEGORIES;
    const filteredFaqs = q
      ? FAQS.filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
      : FAQS;
    const internalTickets = getInternalTickets();

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:22px; gap:14px; flex-wrap:wrap;">
        <div>
          <h1>Help &amp; Support</h1>
          <div class="text-sub" style="margin-top:4px;">
            Platform support documentation, technical guidance and internal assistance.
          </div>
        </div>
        <button type="button" class="btn btn-primary" onclick="HelpSupportPage.openRaiseTicketModal()">
          ${MedoraComponents.getIcon('plus')} Raise Internal Ticket
        </button>
      </div>

      <!-- Dark Search Banner -->
      <div class="card" style="background:#222222; color:#FFFFFF; padding:28px; margin-bottom:24px; text-align:center; border-color:#222222;">
        <h2 style="color:#FFFFFF; font-size:20px; margin-bottom:6px;">How can we assist you today?</h2>
        <p style="font-size:13px; color:#BBBBBB; margin-bottom:18px;">Search technical documentation and troubleshooting guides.</p>
        <div style="max-width:540px; margin:0 auto; position:relative;">
          <input type="text" class="form-control" id="help-search-input" placeholder="Search documentation &amp; FAQs (e.g. unlock, MFA, backup, device)..." value="${searchTerm}" style="height:42px; padding-left:38px; border-radius:8px; border:none; background:#FFFFFF; color:#202020;" />
          <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#666666; display:flex; pointer-events:none;">
            ${MedoraComponents.getIcon('search')}
          </span>
        </div>
      </div>

      <!-- Browse Documentation Categories -->
      <h3 style="font-size:15px; font-weight:600; margin-bottom:12px;">Browse Documentation Categories</h3>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:26px;">
        ${filteredCats.length ? filteredCats.map(c => `
          <div class="card" style="padding:14px; cursor:pointer; transition:transform 0.15s ease;" onclick="HelpSupportPage.openDocModal('${c.id}')">
            <div style="display:flex; align-items:center; gap:12px;">
              <div style="width:36px; height:36px; border-radius:8px; background:#EBEBEB; border:1px solid #DDDDDD; color:#202020; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${MedoraComponents.getIcon(c.icon)}
              </div>
              <div>
                <div style="font-weight:600; font-size:13px;">${c.name}</div>
                <div class="text-sub">${c.count}</div>
              </div>
            </div>
          </div>
        `).join('') : `<div class="text-sub">No documentation categories match "${searchTerm}".</div>`}
      </div>

      <!-- Bottom Two-Column Layout: FAQs (Left) + My Internal Tickets (Right) -->
      <div style="display:grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap:20px; align-items:start;">
        <!-- Left: Frequently Asked Questions -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">Frequently Asked Questions</div>
          </div>
          <div style="padding: 6px 18px 14px 18px;">
            ${filteredFaqs.length ? filteredFaqs.map((f, idx) => `
              <div style="border-bottom:1px solid var(--border-light); padding:12px 0;">
                <div style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; font-weight:600; font-size:13px; gap:10px;" onclick="HelpSupportPage.toggleFaq(${idx})">
                  <span>${f.q}</span>
                  <span id="faq-icon-${idx}" style="color:var(--text-muted); transition:transform 0.2s ease; display:flex;">
                    ${MedoraComponents.getIcon('chevronDown')}
                  </span>
                </div>
                <div id="faq-answer-${idx}" style="display:none; font-size:12.5px; color:var(--text-secondary); line-height:1.6; margin-top:8px; padding-left:4px;">
                  ${f.a}
                </div>
              </div>
            `).join('') : `<div class="text-sub" style="padding:12px 0;">No FAQs match "${searchTerm}".</div>`}
          </div>
        </div>

        <!-- Right: My Internal Tickets -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">My Internal Tickets</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="HelpSupportPage.openRaiseTicketModal()">New Ticket</button>
          </div>
          <div style="padding: 6px 18px 14px 18px;">
            ${internalTickets.map(t => `
              <div style="padding:12px 0; border-bottom:1px solid var(--border-light);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <strong class="text-mono" style="font-size:12px;">${t.id}</strong>
                  ${MedoraComponents.renderBadge(t.status)}
                </div>
                <div style="font-weight:600; font-size:13px; margin:4px 0;">${t.title}</div>
                <div class="text-sub" style="margin-bottom:8px;">${t.category} · ${t.date}</div>
                <div>
                  ${t.linkedTicketId
                    ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${t.linkedTicketId}')">View Details</button>`
                    : `<button type="button" class="btn btn-secondary btn-sm" onclick="HelpSupportPage.viewSampleTicket('${t.id}')">View Details</button>`}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const searchInput = container.querySelector('#help-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value;
        const pos = e.target.selectionStart;
        render(container);
        const refreshed = container.querySelector('#help-search-input');
        if (refreshed) {
          refreshed.focus();
          refreshed.setSelectionRange(pos, pos);
        }
      });
    }
  }

  function toggleFaq(idx) {
    const ans = document.getElementById(`faq-answer-${idx}`);
    const icon = document.getElementById(`faq-icon-${idx}`);
    if (ans) {
      const open = ans.style.display === 'block';
      ans.style.display = open ? 'none' : 'block';
      if (icon) icon.style.transform = open ? 'rotate(0deg)' : 'rotate(180deg)';
    }
  }

  function openDocModal(docId) {
    const doc = DOC_CATEGORIES.find(c => c.id === docId);
    if (!doc) return;
    MedoraComponents.openModal({
      title: `Documentation — ${doc.name}`,
      bodyHtml: `
        <p style="margin-bottom:14px;">${doc.summary}</p>
        <div class="info-field-label" style="margin-bottom:6px;">Standard Operating Guidance</div>
        <ol style="padding-left:18px; line-height:1.7;">
          ${doc.steps.map(s => `<li style="margin-bottom:4px;">${s}</li>`).join('')}
        </ol>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function viewSampleTicket(id) {
    const t = SAMPLE_INTERNAL_TICKETS.find(x => x.id === id);
    if (!t) return;
    const profile = MedoraStore.getProfile();
    MedoraComponents.openModal({
      title: `Internal Ticket — ${t.id}`,
      bodyHtml: `
        <div class="detail-info-grid" style="margin-bottom:14px;">
          <div><div class="info-field-label">Status</div><div>${MedoraComponents.renderBadge(t.status)}</div></div>
          <div><div class="info-field-label">Priority</div><div>${MedoraComponents.renderBadge(t.priority)}</div></div>
          <div><div class="info-field-label">Category</div><div class="semibold">${t.category}</div></div>
        </div>
        <div class="info-field-label">Issue Title</div>
        <div class="semibold" style="margin:4px 0 12px 0;">${t.title}</div>
        <div class="info-field-label">Reported By</div>
        <div class="text-sub">${profile.name} (${profile.staffId}) · Platform Support Panel · ${t.date}</div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openRaiseTicketModal() {
    const profile = MedoraStore.getProfile();
    MedoraComponents.openModal({
      title: 'Raise Internal Ticket',
      bodyHtml: `
        <div class="security-notice">
          ${MedoraComponents.getIcon('user')}
          <div>Reporter automatically captured: <strong>${profile.name} (${profile.staffId})</strong> · Portal: <strong>Platform Support Panel</strong></div>
        </div>
        <div class="form-group" id="fg-int-title">
          <label class="form-label">Issue Title <span class="required">*</span></label>
          <input type="text" class="form-control" id="int-title" placeholder="Brief summary of internal technical issue" />
          <div class="form-error-msg">Issue title is required.</div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-control" id="int-cat">
              <option>System Availability</option>
              <option>Integration Failure</option>
              <option>Backup &amp; Recovery</option>
              <option>Security Issue</option>
              <option>Other Technical Issue</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Priority</label>
            <select class="form-control" id="int-prio">
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
              <option>Low</option>
            </select>
          </div>
        </div>
        <div class="form-group" id="fg-int-desc">
          <label class="form-label">Description <span class="required">*</span></label>
          <textarea class="form-control" id="int-desc" placeholder="Describe the technical issue and expected behavior..."></textarea>
          <div class="form-error-msg">Description is required.</div>
        </div>
        <div class="form-group">
          <label class="form-label">Optional Attachment</label>
          <input type="file" class="form-control" id="int-attach" style="padding:6px 10px; height:auto;" />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-int">Submit Internal Ticket</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-submit-int').addEventListener('click', () => {
          const title = overlay.querySelector('#int-title').value.trim();
          const desc = overlay.querySelector('#int-desc').value.trim();
          overlay.querySelector('#fg-int-title').classList.toggle('has-error', !title);
          overlay.querySelector('#fg-int-desc').classList.toggle('has-error', !desc);
          if (!title || !desc) return;

          const fileEl = overlay.querySelector('#int-attach');
          const fileName = fileEl && fileEl.files && fileEl.files[0] ? fileEl.files[0].name : '';

          const created = MedoraStore.createTicket({
            title,
            source: 'User Reported',
            reportedBy: profile.name,
            createdBy: `${profile.name} (${profile.staffId})`,
            userId: profile.staffId,
            userRole: profile.role,
            facilityId: 'all',
            affectedPortal: 'Platform Support Panel',
            category: overlay.querySelector('#int-cat').value,
            priority: overlay.querySelector('#int-prio').value,
            assignedTeam: '',
            assignedTo: 'Unassigned',
            description: desc,
            attachment: fileName
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Internal ticket ${created.id} submitted.`);
          render(document.getElementById('page-content'));
        });
      }
    });
  }

  return {
    render,
    toggleFaq,
    openDocModal,
    viewSampleTicket,
    openRaiseTicketModal
  };
})();
