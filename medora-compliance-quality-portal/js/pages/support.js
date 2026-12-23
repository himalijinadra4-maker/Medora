/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — HELP & SUPPORT
 * Matches the MEDORA Reception Portal Help & Support visual design.
 */
window.SupportPage = (function() {
  'use strict';

  let searchTerm = '';

  const CATEGORIES = [
    { id: 'cat-fraud', name: 'Billing Fraud Investigation', icon: 'fraud', count: '6 Guides', guide: 'Investigating duplicate billing, upcoding flags, provider statistical outliers, and routing corrective actions to Billing & Finance.' },
    { id: 'cat-capa', name: 'Incident Reporting & CAPA', icon: 'incidents', count: '8 Guides', guide: 'Classifying incidents vs. near-misses, creating linked CAPAs, assigning department leads, and verifying completion evidence.' },
    { id: 'cat-sop', name: 'SOP Management', icon: 'sops', count: '5 Guides', guide: 'Drafting, publishing, and versioning hospital SOPs and tracking staff read-acknowledgments.' },
    { id: 'cat-acc', name: 'Accreditation Management', icon: 'accreditation', count: '5 Guides', guide: 'Managing GHS facility and ISO 15189 laboratory dossiers, requesting missing evidence, and tracking renewals.' },
    { id: 'cat-access', name: 'Patient Data Access Review', icon: 'access', count: '4 Guides', guide: 'Auditing access metadata, investigating patient-reported suspicious access, and enforcing privacy boundaries.' },
    { id: 'cat-reg', name: 'Regulatory Reporting', icon: 'regulatory', count: '6 Guides', guide: 'Generating GHS, FDA Ghana, NHIA, and Data Protection Commission compliance returns.' },
    { id: 'cat-audit', name: 'Platform Audit Logs', icon: 'shield', count: '4 Guides', guide: 'Inspecting the immutable audit ledger, running SHA-256 hash-chain checks, and tracking Data Subject Requests.' },
    { id: 'cat-sec', name: 'Account & Security', icon: 'settings', count: '4 Guides', guide: 'Managing MFA, password updates, personal availability, and session security.' }
  ];

  const FAQS = [
    { q: 'How do I investigate a fraud flag?', a: 'Open Billing Fraud & Abuse, click View Details on a flag, review the billing and detection evidence, start the investigation, and route any required invoice correction to the Billing Officer or Finance Manager. Finalized invoices cannot be edited directly here.' },
    { q: 'How do I create and assign a CAPA?', a: 'Navigate to Incident Reporting & CAPA, click Create CAPA (or Create Linked CAPA from an incident), select the responsible department and active staff member, and submit.' },
    { q: 'What is a near-miss report?', a: 'A near-miss is a safety event caught before reaching or harming a patient (e.g., an incorrect medication dose intercepted prior to dispensing). It is tracked separately to support preventive action without falsely recording patient harm.' },
    { q: 'How do I publish a revised SOP?', a: 'Open SOP Management, click Create / Publish SOP, enter the new version number and revision summary, and confirm publication. New versions automatically generate fresh staff acknowledgment requirements.' },
    { q: 'How do I track staff acknowledgment?', a: 'Select the Staff Acknowledgments tab under SOP Management to view pending vs. acknowledged staff and send reminders.' },
    { q: 'How do I review suspicious patient access?', a: 'Open Patient Data Access Review, switch to Suspicious Access Reports, and click Investigate to review metadata, create a linked CAPA, or record the investigation outcome.' },
    { q: 'How do I generate a regulatory report?', a: 'Open Regulatory Reporting, click Generate Regulatory Report, choose the authority and period, and the portal compiles current facility compliance metrics automatically.' },
    { q: 'Can audit records be edited or deleted?', a: 'No. Both the Restricted Fraud Audit Trail and Platform Audit Ledger are strictly read-only and append-only; no edit or delete controls are permitted.' }
  ];

  function render(container) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const tickets = S.getState().supportTickets;

    const q = searchTerm.toLowerCase();
    const displayFaqs = q ? FAQS.filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)) : FAQS;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Help &amp; Support</h1>
          <div class="text-sub" style="margin-top:4px;">Compliance workflow guidance, quality management documentation and technical support.</div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-report-issue">${I.get('plus')} Report an Issue</button>
      </div>

      <!-- Dark Charcoal Search Banner (Reception Portal Reference) -->
      <div class="card" style="background:#262626; color:#FFFFFF; padding:28px; margin-bottom:24px; text-align:center; border:none; border-radius:10px;">
        <h2 style="color:#FFFFFF; font-size:20px; font-weight:600; margin-bottom:6px;">How can we assist your compliance operations today?</h2>
        <p style="font-size:13px; color:#A7B2AD; margin-bottom:18px;">Search compliance documentation, quality governance guides and troubleshooting resources.</p>
        <div style="max-width:540px; margin:0 auto; position:relative;">
          <input type="text" class="form-control" id="help-search-input" placeholder="Search guides (e.g. fraud flag, CAPA, SOP, audit logs)..." value="${C.esc(searchTerm)}" style="height:42px; padding-left:36px; border-radius:8px; border:none; background:#FFFFFF; color:#111111;" />
          <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#777; display:flex;">${I.get('search')}</span>
        </div>
      </div>

      <h3 style="font-size:15px; font-weight:600; margin-bottom:12px;">Browse Documentation Categories</h3>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:14px; margin-bottom:26px;">
        ${CATEGORIES.map(c => `
          <div class="card doc-cat-card" data-id="${c.id}" style="padding:14px; cursor:pointer;">
            <div style="display:flex; align-items:center; gap:12px;">
              <div style="width:38px; height:38px; border-radius:8px; background:var(--mint-bg); color:var(--mint-text); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${I.get(c.icon)}
              </div>
              <div style="min-width:0; flex:1;">
                <div class="semibold" style="font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${C.esc(c.name)}</div>
                <div class="text-sub" style="font-size:11.5px;">${C.esc(c.count)}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Two-Column FAQs & My Technical Tickets -->
      <div style="display:grid; grid-template-columns: 1.5fr 1fr; gap:20px;">
        <div class="card" style="padding:20px;">
          <div style="font-size:15px; font-weight:600; padding-bottom:10px; border-bottom:1px solid var(--border-light); margin-bottom:8px;">Frequently Asked Questions</div>
          ${displayFaqs.length ? displayFaqs.map((f, idx) => `
            <div style="border-bottom:1px solid var(--border-light); padding:11px 0;">
              <div class="faq-q" data-idx="${idx}" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; font-weight:600; font-size:13px;">
                <span>${C.esc(f.q)}</span>
                <span style="color:var(--text-muted);">${I.get('chevronDown')}</span>
              </div>
              <div id="faq-ans-${idx}" style="display:none; font-size:12.5px; color:var(--text-secondary); margin-top:8px; line-height:1.55;">
                ${C.esc(f.a)}
              </div>
            </div>
          `).join('') : C.renderEmptyState(`No FAQs matched "${searchTerm}"`)}
        </div>

        <div class="card" style="padding:20px;">
          <div style="font-size:15px; font-weight:600; padding-bottom:10px; border-bottom:1px solid var(--border-light); margin-bottom:10px;">My Technical Tickets (${tickets.length})</div>
          ${tickets.map(t => `
            <div style="padding:10px 0; border-bottom:1px solid var(--border-light);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="text-mono semibold" style="font-size:12px;">${C.esc(t.id)}</span>
                ${C.renderBadge(t.status)}
              </div>
              <div class="semibold" style="margin-top:3px;">${C.esc(t.subject)}</div>
              <div class="text-sub" style="margin-top:2px;">${C.esc(t.category)} · ${C.esc(t.priority)} · ${C.esc(t.createdDate)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    container.querySelector('#help-search-input').oninput = e => { searchTerm = e.target.value; render(container); };
    container.querySelectorAll('.faq-q').forEach(el => {
      el.onclick = () => {
        const ans = container.querySelector(`#faq-ans-${el.dataset.idx}`);
        ans.style.display = ans.style.display === 'none' ? 'block' : 'none';
      };
    });
    container.querySelectorAll('.doc-cat-card').forEach(el => {
      el.onclick = () => {
        const cat = CATEGORIES.find(c => c.id === el.dataset.id);
        if (!cat) return;
        C.showModal({
          title: cat.name,
          size: 'sm',
          bodyHtml: `<p>${C.esc(cat.guide)}</p>`,
          footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
        });
      };
    });
    container.querySelector('#btn-report-issue').onclick = () => openTicketModal(container);
  }

  function openTicketModal(container) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const officer = S.getState().officer;
    C.showModal({
      title: 'Report an Issue',
      bodyHtml: `
        <div class="form-group"><label class="form-label">Issue Subject <span class="required">*</span></label><input type="text" class="form-control" id="tkt-subj" required /></div>
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Category</label><select class="form-control" id="tkt-cat"><option>Billing Fraud</option><option>Incident & CAPA</option><option>SOP Management</option><option>Regulatory Reporting</option><option>Audit Logs</option></select></div>
          <div class="form-group"><label class="form-label">Priority</label><select class="form-control" id="tkt-prio"><option>Low</option><option selected>Medium</option><option>High</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Description <span class="required">*</span></label><textarea class="form-control" id="tkt-desc" required></textarea></div>
        <div class="form-group"><label class="form-label">Contact Email</label><input type="email" class="form-control" id="tkt-email" value="${C.esc(officer.email)}" /></div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="tkt-submit">Submit Ticket</button>
      `,
      onOpen: m => {
        m.querySelector('#tkt-submit').onclick = () => {
          const subj = m.querySelector('#tkt-subj').value.trim();
          const desc = m.querySelector('#tkt-desc').value.trim();
          if (!subj || !desc) { C.showToast('Subject and description are required.', 'error'); return; }
          const s = S.getState();
          const id = `TKT-2026-${String(s.supportTickets.length + 1).padStart(3, '0')}`;
          s.supportTickets.unshift({
            id,
            subject: subj,
            category: m.querySelector('#tkt-cat').value,
            module: m.querySelector('#tkt-cat').value,
            createdDate: S.todayStr(),
            priority: m.querySelector('#tkt-prio').value,
            status: 'Open',
            description: desc,
            email: m.querySelector('#tkt-email').value.trim()
          });
          S.save();
          C.closeModal();
          C.showToast(`${id} submitted.`, 'success');
          render(container);
        };
      }
    });
  }

  return { render };
})();
