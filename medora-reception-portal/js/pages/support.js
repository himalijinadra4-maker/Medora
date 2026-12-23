/**
 * MEDORA RECEPTION PORTAL — HELP & SUPPORT MODULE
 * Modeled directly on the Doctor Portal Help & Support visual structure:
 * Dark search banner, Browse Documentation Categories with subtle mint icon backgrounds,
 * Two-column layout with FAQ accordions and My Technical Tickets, Report an Issue modal,
 * and compact operational support contacts below.
 */

window.MedoraSupportPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let searchTerm = '';

  const CATEGORIES = [
    {
      id: 'cat-reg',
      name: 'Patient Registration & Identity',
      icon: 'registration',
      count: '8 Guides',
      sop: 'Ghana Card biometric validation, temporary MRN provision, and rapid triage anonymous intake procedures.'
    },
    {
      id: 'cat-appts',
      name: 'Appointment Management',
      icon: 'appointments',
      count: '10 Guides',
      sop: 'Doctor availability lookup, dynamic consultation types (General, Care Program, Telehealth, Home Visit), and slot conflict prevention.'
    },
    {
      id: 'cat-queue',
      name: 'Queue & Check-in',
      icon: 'queue',
      count: '6 Guides',
      sop: 'Live waiting lounge tokens (Q-100+), inter-departmental transfer protocols, and departure checkout clearance.'
    },
    {
      id: 'cat-adm',
      name: 'Admissions & Emergency Intake',
      icon: 'admissions',
      count: '7 Guides',
      sop: 'Bed inventory allocation, ward occupancy tracking, and STAT emergency admission coordination.'
    },
    {
      id: 'cat-billing',
      name: 'Billing & Payments',
      icon: 'billing',
      count: '9 Guides',
      sop: 'Cashier invoicing, mobile money receipts, package installment billing, and insurance clearance slips.'
    },
    {
      id: 'cat-coord',
      name: 'Department Coordination',
      icon: 'departments',
      count: '6 Guides',
      sop: 'External referral booking, diagnostic lab order intake, and outpatient pharmacy pickup guidance.'
    },
    {
      id: 'cat-consent',
      name: 'Consent Management',
      icon: 'consent',
      count: '5 Guides',
      sop: 'Document verification, electronic missing consent requests, and patient privacy restrictions.'
    },
    {
      id: 'cat-alerts',
      name: 'Messages & Clinical Alerts',
      icon: 'clinical-alerts',
      count: '7 Guides',
      sop: 'Clinical alert acknowledgment, emergency care team escalation pathways, and inter-staff messaging.'
    },
    {
      id: 'cat-gov',
      name: 'Account, Security & Governance',
      icon: 'settings',
      count: '4 Guides',
      sop: 'Receptionist shift hours, 2FA station credentials, and immutable compliance audit logs.'
    }
  ];

  const FAQS = [
    {
      q: 'How do I register a new patient?',
      a: 'Navigate to Patients & Registration (#patients) and click "Register Patient". Complete the required demographic fields, Ghana Card national identity verification, and contact info. The system automatically provisions a unique MRN and MEDORA Health ID.'
    },
    {
      q: "How do I verify a patient's identity?",
      a: 'Enter the patient\'s Ghana National ID into the registration or search form and click "Verify Identity". The portal simulates real-time query against the National Identity Register (NIR) and returns biometric verification status.'
    },
    {
      q: 'How do I handle duplicate patient records?',
      a: 'When an alert or warning banner flags a duplicate patient record, navigate to the Duplicate Records tab under Patients & Registration. You can view the side-by-side comparison, link identical charts, or dispatch an administrative merge request.'
    },
    {
      q: 'How do I prioritize an emergency walk-in patient?',
      a: 'Open Queue & Check-in (#queue) and click "Register Walk-in". Mark the triage priority as "Emergency / STAT". The token (e.g. Q-101) is fast-tracked to the top of the waiting lounge queue and alerts attending clinical teams.'
    },
    {
      q: 'How do I reschedule an appointment?',
      a: 'From Appointments (#appointments), locate the patient in Today\'s or Upcoming Appointments, click "Reschedule", select the new date and time slot from available doctor consultation hours, and confirm the change.'
    },
    {
      q: 'How do I request missing patient consent?',
      a: 'Navigate to Consent Management (#consent-management), locate the patient flagged with Missing or Pending Consent, click "Request Consent", select communication channel (SMS / Email / WhatsApp / Patient Portal), and click Send Request.'
    },
    {
      q: 'How do I escalate an urgent alert?',
      a: 'From the Clinical Alerts page (#clinical-alerts), click the "Escalate" action on the relevant alert row. Select the clinical or administrative recipient (Assigned Doctor, Triage Nurse, Emergency Department, etc.), provide reason and priority, and confirm escalation.'
    },
    {
      q: 'How do I process patient check-out?',
      a: 'In Queue & Check-in (#queue), go to the "Check-out" tab. Verify that all consultation encounters, pharmacy dispensations, or cashier invoices are marked cleared, and click "Check-out" to archive the patient visit.'
    }
  ];

  function render(container) {
    const store = window.MedoraStore;
    const tickets = store.getSupportTickets ? store.getSupportTickets() : [];

    let displayFaqs = FAQS;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      displayFaqs = FAQS.filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1 style="font-size:22px; font-weight:600; color:var(--text-primary); margin:0;">Help & Support</h1>
          <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">
            Reception workflow guidance, operational documentation and technical support.
          </div>
        </div>
        <button class="btn btn-primary" id="btn-top-report-issue">
          ${icons.get('plus')} Report an Issue
        </button>
      </div>

      <!-- Dark Navy Search Banner (Matching Doctor Portal) -->
      <div class="card" style="background:var(--sidebar-bg); color:#FFFFFF; padding:28px; margin-bottom:24px; text-align:center; border:none; border-radius:10px;">
        <h2 style="color:#FFFFFF; font-size:20px; font-weight:600; margin-bottom:6px;">How can we assist your reception operations today?</h2>
        <p style="font-size:13px; color:#A7B2AD; margin-bottom:18px;">Search reception workflow documentation, operational guides and troubleshooting resources.</p>
        <div style="max-width:540px; margin:0 auto; position:relative;">
          <input type="text" class="form-control" id="help-search-input" 
                 placeholder="Search guides (e.g. patient registration, appointments, consent)..." 
                 value="${searchTerm}" 
                 style="height:42px; padding-left:36px; border-radius:8px; border:none; background:#FFFFFF; color:#111111; font-size:13px;" />
          <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#777; display:flex;">
            ${icons.get('search')}
          </span>
        </div>
      </div>

      <!-- Browse Documentation Categories (Matching Doctor Portal with subtle mint icon backgrounds) -->
      <h3 style="font-size:15px; font-weight:600; margin-bottom:12px; color:var(--text-primary);">Browse Documentation Categories</h3>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:14px; margin-bottom:28px;">
        ${CATEGORIES.map(c => `
          <div class="card doc-category-card" data-cat-id="${c.id}" style="padding:14px; cursor:pointer; transition:transform 0.15s ease, box-shadow 0.15s ease;">
            <div style="display:flex; align-items:center; gap:12px;">
              <div class="stat-icon-wrapper" style="width:38px; height:38px; border-radius:8px; background:var(--mint-bg); color:var(--mint-text); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${icons.get(c.icon || 'fileText')}
              </div>
              <div style="min-width:0; flex:1;">
                <div style="font-weight:600; font-size:13px; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.name}</div>
                <div style="font-size:11.5px; color:var(--text-secondary); margin-top:1px;">${c.count}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Two-Column FAQs & Tickets Section (Matching Doctor Portal) -->
      <div style="display:grid; grid-template-columns: 1.5fr 1fr; gap:20px; margin-bottom:28px;">
        <!-- Left Column: Frequently Asked Questions Accordion -->
        <div class="card" style="padding:20px;">
          <div class="card-header" style="margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid var(--border-light);">
            <div class="card-title" style="font-size:15px; font-weight:600;">Frequently Asked Questions</div>
          </div>
          <div>
            ${displayFaqs.length === 0 ? `
              <div style="text-align:center; padding:24px; color:var(--text-muted); font-size:12.5px;">
                No questions found matching "${searchTerm}".
              </div>
            ` : displayFaqs.map((f, idx) => `
              <div class="faq-item" style="border-bottom: 1px solid var(--border-light); padding: 12px 0;">
                <div class="faq-question" data-faq-index="${idx}" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; font-weight:600; font-size:13px; color:var(--text-primary); user-select:none;">
                  <span>${f.q}</span>
                  <span id="faq-icon-${idx}" style="color:var(--text-muted); transition:transform 0.2s ease; display:flex;">
                    ${icons.get('chevronDown')}
                  </span>
                </div>
                <div id="faq-answer-${idx}" style="display:none; font-size:12.5px; color:var(--text-secondary); line-height:1.6; margin-top:8px; padding-left:2px;">
                  ${f.a}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Right Column: My Technical Tickets -->
        <div class="card" style="padding:20px;">
          <div class="card-header" style="margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center;">
            <div class="card-title" style="font-size:15px; font-weight:600;">My Technical Tickets</div>
            <button class="btn btn-secondary btn-sm" id="btn-new-ticket">New Ticket</button>
          </div>
          <div>
            ${tickets.length === 0 ? `
              <div style="text-align:center; padding:24px; color:var(--text-secondary); font-size:12px;">
                No support tickets filed.
              </div>
            ` : tickets.map(t => {
              let statusBadge = `<span class="badge badge-neutral">${t.status}</span>`;
              if (t.status === 'Open') statusBadge = `<span class="badge badge-warning"><span class="badge-dot"></span>Open</span>`;
              else if (t.status === 'In Progress') statusBadge = `<span class="badge badge-blue"><span class="badge-dot"></span>In Progress</span>`;
              else if (t.status === 'Resolved') statusBadge = `<span class="badge badge-mint"><span class="badge-dot"></span>Resolved</span>`;

              return `
                <div style="padding: 12px 0; border-bottom:1px solid var(--border-light);">
                  <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:2px;">
                    <strong class="text-mono" style="font-size:12px; color:var(--text-primary);">${t.id}</strong>
                    ${statusBadge}
                  </div>
                  <div style="font-weight:600; font-size:13px; color:var(--text-primary); margin:2px 0;">${t.subject || t.title}</div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">
                    Category: <strong>${t.category}</strong> · Priority: <strong>${t.priority}</strong> · Date: <span>${t.date}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Compact Support Contacts Below Main Content -->
      <div class="card" style="padding: 16px 20px; background:#FAFBFB; border:1px solid var(--border-color);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:10px;">
            ${icons.get('phone')}
            <div>
              <div style="font-size:13px; font-weight:600; color:var(--text-primary);">Reception Operational Support Hotlines</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">Direct internal escalation lines for front-desk staff at St. Jude Medical Center</div>
            </div>
          </div>
          <div style="display:flex; gap:20px; flex-wrap:wrap;">
            <div style="font-size:12px;">
              <span style="color:var(--text-muted);">Reception Desk:</span> <strong style="color:var(--text-primary);">Ext. 101 / 102</strong>
            </div>
            <div style="font-size:12px;">
              <span style="color:var(--text-muted);">Triage & Emergency:</span> <strong style="color:var(--critical);">Ext. 999 (STAT)</strong>
            </div>
            <div style="font-size:12px;">
              <span style="color:var(--text-muted);">IT Systems Desk:</span> <strong style="color:var(--text-primary);">Ext. 404</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    attachListeners(container);
  }

  function attachListeners(container) {
    // Search input
    const searchInput = container.querySelector('#help-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        render(container);
      };
    }

    // Category cards click
    container.querySelectorAll('.doc-category-card').forEach(card => {
      card.onclick = (e) => {
        const catId = e.currentTarget.getAttribute('data-cat-id');
        const cat = CATEGORIES.find(c => c.id === catId);
        if (cat) {
          openCategoryGuideModal(cat);
        }
      };
    });

    // FAQ Accordion toggles
    container.querySelectorAll('.faq-question').forEach(q => {
      q.onclick = (e) => {
        const idx = e.currentTarget.getAttribute('data-faq-index');
        toggleFaq(idx);
      };
    });

    // Report an Issue buttons
    const topReportBtn = container.querySelector('#btn-top-report-issue');
    if (topReportBtn) {
      topReportBtn.onclick = () => openReportIssueModal(container);
    }

    const newTicketBtn = container.querySelector('#btn-new-ticket');
    if (newTicketBtn) {
      newTicketBtn.onclick = () => openReportIssueModal(container);
    }
  }

  function toggleFaq(index) {
    const ans = document.getElementById(`faq-answer-${index}`);
    const icon = document.getElementById(`faq-icon-${index}`);
    if (ans) {
      const isVisible = ans.style.display === 'block';
      ans.style.display = isVisible ? 'none' : 'block';
      if (icon) {
        icon.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
      }
    }
  }

  function openCategoryGuideModal(cat) {
    components.showModal({
      title: `${cat.name} — Operational Guide`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="display:flex; align-items:center; gap:12px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div style="width:40px; height:40px; border-radius:8px; background:var(--mint-bg); color:var(--mint-text); display:flex; align-items:center; justify-content:center;">
              ${icons.get(cat.icon || 'fileText')}
            </div>
            <div>
              <div style="font-size:16px; font-weight:700;">${cat.name}</div>
              <div style="font-size:12px; color:var(--text-secondary);">${cat.count} Available for Reception Staff</div>
            </div>
          </div>

          <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
            <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:4px;">Standard Operating Procedure (SOP)</div>
            <div style="font-size:13px; color:var(--text-primary); line-height:1.5;">${cat.sop}</div>
          </div>

          <div style="font-size:12.5px; color:var(--text-secondary); line-height:1.5;">
            This workflow guide is calibrated for front-desk administrative personnel operating at St. Jude Medical Center. Adhere strictly to the four-step protocol: Verify Patient Identity &rarr; Check Active Status &rarr; Process Encounter &rarr; Document Audit Event.
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraComponents.showToast('Downloaded official SOP: ${cat.name}.pdf', 'info');">Download SOP PDF</button>
      `
    });
  }

  function openReportIssueModal(container) {
    components.showModal({
      title: 'Report a Technical or Operational Issue',
      bodyHtml: `
        <form id="report-issue-form" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label class="form-label">Issue Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="tkt-title" required 
                   placeholder="e.g. Card scanner disconnect, NIR verification timeout..." />
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Issue Category <span class="required">*</span></label>
              <select class="form-control" id="tkt-category" required>
                <option value="Hardware & Peripherals">Hardware & Peripherals (Scanners / Printers)</option>
                <option value="Identity / NIR API">Identity / NIR API Connectivity</option>
                <option value="Queue & Displays">Queue & Waiting Lounge Displays</option>
                <option value="Appointments & Calendar">Appointments & Calendar Scheduling</option>
                <option value="Billing & Invoicing">Billing & Cashier Gateway</option>
                <option value="Station Network / Security">Station Network / 2FA Security</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Urgency Level <span class="required">*</span></label>
              <select class="form-control" id="tkt-urgency" required>
                <option value="Medium">Medium (Affects single terminal)</option>
                <option value="High">High (Impacting patient intake)</option>
                <option value="STAT / Urgent">STAT / Urgent (Lounge queue blocked)</option>
                <option value="Low">Low (General inquiry / Minor glitch)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Description of Problem <span class="required">*</span></label>
            <textarea class="form-control" id="tkt-desc" rows="3" required placeholder="Describe what occurred, any error codes shown on screen, and your terminal number..."></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">Optional Attachment (Screenshot or Error Slip)</label>
            <input type="file" class="form-control" id="tkt-file" />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-ticket">Submit Ticket &rarr;</button>
      `
    });

    const submitBtn = document.getElementById('btn-submit-ticket');
    if (submitBtn) {
      submitBtn.onclick = () => {
        const title = document.getElementById('tkt-title').value.trim();
        const category = document.getElementById('tkt-category').value;
        const urgency = document.getElementById('tkt-urgency').value;
        const desc = document.getElementById('tkt-desc').value.trim();

        if (!title || !desc) {
          components.showToast('Please provide an issue title and description.', 'warning');
          return;
        }

        const store = window.MedoraStore;
        store.addSupportTicket({
          title,
          category,
          priority: urgency,
          description: desc
        });

        components.closeModal();
        components.showToast(`Support ticket submitted successfully. Assigned to IT Help Desk.`, 'success');
        render(container);
      };
    }
  }

  return { render };
})();
