/**
 * MEDORA BILLING PORTAL — HELP & SUPPORT
 * Matches MEDORA Doctor, Reception & Imaging Portals:
 * Searchable knowledge base, billing documentation guides, FAQ accordions, Technical Tickets, and Report an Issue modal.
 */

window.SupportPage = (function() {
  'use strict';

  let searchTerm = '';

  function render(container) {
    const supportData = MedoraData.supportData;
    const tickets = MedoraStore.getState().supportTickets || [];
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    let cats = supportData.categories;
    let faqs = supportData.faqs;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      cats = cats.filter(c => c.name.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q));
      faqs = faqs.filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Help & Support</h1>
          <p class="page-subtitle">Billing workflow guidance, invoice and payment help, refund & approval rules, and technical support desk.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" onclick="SupportPage.openReportIssueModal()">
            ${ic('plus')} Report an Issue
          </button>
        </div>
      </div>

      <div class="card" style="background:#272A28; color:#FFFFFF; padding:28px; margin-bottom:24px; text-align:center;">
        <h2 style="color:#FFFFFF; font-size:20px; margin-bottom:6px;">MEDORA Billing Knowledge Base</h2>
        <p style="font-size:13px; color:#A7B2AD; margin-bottom:18px;">Search OPD & IPD billing guides, bed charge rules, discharge consolidation, receipts, and approval workflows.</p>
        <div style="max-width:540px; margin:0 auto; position:relative;">
          <input type="text" class="form-control" id="help-search-input" placeholder="Search guides (e.g. discharge, bed rates, receipt, refund)..." value="${esc(searchTerm)}" style="height:42px; padding-left:38px; border-radius:8px; border:none;" />
          <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#777; display:flex;">${ic('search')}</span>
        </div>
      </div>

      <h3 style="font-size:15px; font-weight:600; margin-bottom:12px;">Billing Workflow Documentation</h3>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap:14px; margin-bottom:28px;">
        ${cats.map(c => `
          <div class="card" style="padding:14px; cursor:pointer;" onclick="SupportPage.openGuideModal('${c.id}')">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="stat-icon-wrapper" style="background:var(--mint-bg); color:var(--mint-text);">${ic(c.icon)}</div>
              <div>
                <div style="font-weight:600; font-size:13px;">${esc(c.name)}</div>
                <div class="text-sub">${esc(c.count)}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:20px;">
        <div class="card">
          <div class="card-header"><div class="card-title">Frequently Asked Questions</div></div>
          <div>
            ${faqs.length === 0 ? `<div class="text-sub" style="padding:16px 0;">No FAQs match your search.</div>` : faqs.map((f, idx) => `
              <div style="border-bottom:1px solid var(--border-light); padding:12px 0;">
                <div style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; font-weight:600; font-size:13px;" onclick="SupportPage.toggleFaq(${idx})">
                  <span>${esc(f.q)}</span>
                  <span id="faq-icon-${idx}" style="color:var(--text-muted); transition:transform 0.2s ease;">${ic('chevronDown')}</span>
                </div>
                <div id="faq-answer-${idx}" style="display:none; font-size:12.5px; color:var(--text-secondary); line-height:1.6; margin-top:8px; padding-left:4px;">
                  ${esc(f.a)}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">My Technical Tickets</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="SupportPage.openReportIssueModal()">New Ticket</button>
          </div>
          <div>
            ${tickets.length === 0 ? `<div class="text-sub" style="padding:16px; text-align:center;">No support tickets filed.</div>` : tickets.map(t => `
              <div style="padding:10px 0; border-bottom:1px solid var(--border-light);">
                <div style="display:flex; justify-content:space-between; align-items:baseline;">
                  <button type="button" class="btn btn-secondary btn-sm text-mono" data-ticket-id="${esc(t.id)}">${esc(t.id)} · View Details</button>
                  ${MedoraComponents.renderBadge(t.status)}
                </div>
                <div style="font-weight:600; font-size:13px; margin:2px 0;">${esc(t.subject)}</div>
                <div class="text-sub">Category: ${esc(t.category)} · Priority: ${esc(t.priority)} · Date: ${esc(t.date)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const sInp = container.querySelector('#help-search-input');
    if (sInp) sInp.oninput = (e) => { searchTerm = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    container.querySelectorAll('[data-ticket-id]').forEach(button => { button.onclick = () => openTicket(button.dataset.ticketId); });
  }

  function openTicket(id) {
    const ticket = MedoraStore.getState().supportTickets.find(record => record.id === id);
    if (!ticket) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({ title: `Support Ticket · ${esc(ticket.id)}`, bodyHtml:
      '<dl class="form-grid ledger-detail-fields">' + Object.entries({ Subject: ticket.subject, Category: ticket.category,
        Priority: ticket.priority, Status: ticket.status, Date: ticket.date, Description: ticket.description || 'Unavailable on this historical ticket' })
        .map(([label, value]) => `<div><dt class="form-label">${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('') + '</dl>',
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>' });
  }

  function openGuideModal(catId) {
    const cat = MedoraData.supportData.categories.find(c => c.id === catId);
    if (!cat) return;
    MedoraComponents.openModal({
      title: `${cat.name} — Quick Guide`,
      bodyHtml: `<p style="font-size:13px; line-height:1.6;">${MedoraComponents.escapeHtml(cat.summary)}</p>`,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function toggleFaq(idx) {
    const ans = document.getElementById(`faq-answer-${idx}`);
    const icon = document.getElementById(`faq-icon-${idx}`);
    if (!ans) return;
    const shown = ans.style.display === 'block';
    ans.style.display = shown ? 'none' : 'block';
    if (icon) icon.style.transform = shown ? 'rotate(0deg)' : 'rotate(180deg)';
  }

  function openReportIssueModal() {
    MedoraComponents.openModal({
      title: 'Report an Issue — Technical Support Ticket',
      bodyHtml: `
        <form id="billing-ticket-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Issue Category <span class="required">*</span></label>
              <select class="form-control" id="tkt-cat" required>
                <option value="Invoice Management">Invoice Management</option>
                <option value="Payment Collection">Payment Collection</option>
                <option value="OPD / IPD Billing">OPD / IPD Billing</option>
                <option value="Refunds & Approvals">Refunds & Approvals</option>
                <option value="Reports & Export">Reports & Export</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Priority <span class="required">*</span></label>
              <select class="form-control" id="tkt-prio" required>
                <option value="Routine">Routine</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">Subject <span class="required">*</span></label><input type="text" class="form-control" id="tkt-subj" required /></div>
          <div class="form-group"><label class="form-label">Description <span class="required">*</span></label><textarea class="form-control" id="tkt-desc" rows="3" required></textarea></div>
        </form>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-submit-ticket">Submit Ticket</button>`,
      onRender: (overlay) => {
        overlay.querySelector('#btn-submit-ticket').onclick = () => {
          const cat = overlay.querySelector('#tkt-cat').value;
          const prio = overlay.querySelector('#tkt-prio').value;
          const subj = overlay.querySelector('#tkt-subj').value.trim();
          const desc = overlay.querySelector('#tkt-desc').value.trim();
          if (!subj || !desc) { MedoraComponents.showToast('Please enter Subject and Description.', 'warning'); return; }
          const tickets = MedoraStore.getState().supportTickets;
          const sequence = Math.max(0, ...tickets.map(ticket => Number(ticket.id.match(/\d+$/)?.[0]) || 0)) + 1;
          const id = 'TKT-BILL-' + sequence;
          MedoraStore.getState().supportTickets.unshift({ id, subject: subj, category: cat, priority: prio, description: desc, status: 'In Progress', date: MedoraData.today });
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Support Ticket Submitted', relatedRecord: id, description: `${subj} (${cat})` });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Support ticket ${id} submitted.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  return { render, openGuideModal, toggleFaq, openReportIssueModal };
})();
