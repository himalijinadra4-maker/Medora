/**
 * MEDORA DOCTOR PORTAL — HELP & CLINICAL SUPPORT
 */

window.SupportPage = (function() {
  'use strict';

  let searchTerm = '';

  function render(container) {
    const supportData = MedoraData.supportData;
    const tickets = MedoraStore.getSupportTickets();

    let faqs = supportData.faqs;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      faqs = faqs.filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Help & Support</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Physician operational guidance, clinical knowledge base and technical support desk.
          </div>
        </div>
        <button class="btn btn-primary" onclick="SupportPage.openReportIssueModal()">
          ${MedoraComponents.getIcon('plus')} Report an Issue
        </button>
      </div>

      <!-- Search Banner -->
      <div class="card" style="background:#272A28; color:#FFFFFF; padding:28px; margin-bottom:24px; text-align:center;">
        <h2 style="color:#FFFFFF; font-size:20px; margin-bottom:6px;">How can we assist your clinical practice today?</h2>
        <p style="font-size:13px; color:#A7B2AD; margin-bottom:18px;">Search clinical workflow documentation, EHR tutorials and troubleshooting guides.</p>
        <div style="max-width:540px; margin:0 auto; position:relative;">
          <input type="text" class="form-control" id="help-search-input" placeholder="Search guides (e.g. telemedicine, e-prescriptions, alerts)..." value="${searchTerm}" style="height:42px; padding-left:36px; border-radius:8px; border:none;" />
          <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#777; display:flex;">
            ${MedoraComponents.getIcon('search')}
          </span>
        </div>
      </div>

      <!-- Categories Grid -->
      <h3 style="font-size:15px; font-weight:600; margin-bottom:12px;">Browse Documentation Categories</h3>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:28px;">
        ${supportData.categories.map(c => `
          <div class="card" style="padding:14px; cursor:pointer; transition:transform 0.15s ease;" onclick="MedoraComponents.showToast('Opened guide collection: ${c.name}', 'info')">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="stat-icon-wrapper" style="background:var(--mint-bg); color:var(--mint-text);">
                ${MedoraComponents.getIcon(c.icon || 'fileText')}
              </div>
              <div>
                <div style="font-weight:600; font-size:13px;">${c.name}</div>
                <div class="text-sub">${c.count}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Two-Column FAQs & Tickets Section -->
      <div style="display:grid; grid-template-columns: 1.5fr 1fr; gap:20px;">
        <!-- Left: Accordion FAQs -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">Frequently Asked Questions</div>
          </div>
          <div>
            ${faqs.map((f, idx) => `
              <div class="faq-item" style="border-bottom: 1px solid var(--border-light); padding: 12px 0;">
                <div class="faq-question" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; font-weight:600; font-size:13px;" onclick="SupportPage.toggleFaq(${idx})">
                  <span>${f.q}</span>
                  <span id="faq-icon-${idx}" style="color:var(--text-muted); transition:transform 0.2s ease;">
                    ${MedoraComponents.getIcon('chevronDown')}
                  </span>
                </div>
                <div id="faq-answer-${idx}" style="display:none; font-size:12.5px; color:var(--text-secondary); line-height:1.6; margin-top:8px; padding-left:4px;">
                  ${f.a}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Right: My Support Requests -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">My Technical Tickets</div>
            <button class="btn btn-secondary btn-sm" onclick="SupportPage.openReportIssueModal()">New Ticket</button>
          </div>
          <div>
            ${tickets.length === 0 ? `
              <div style="text-align:center; padding:20px; color:var(--text-secondary); font-size:12px;">
                No support tickets filed.
              </div>
            ` : tickets.map(t => `
              <div style="padding: 10px 0; border-bottom:1px solid var(--border-light);">
                <div style="display:flex; justify-content:space-between; align-items:baseline;">
                  <strong class="text-mono" style="font-size:12px;">${t.id}</strong>
                  ${MedoraComponents.renderBadge(t.status)}
                </div>
                <div style="font-weight:600; font-size:13px; margin:2px 0;">${t.subject}</div>
                <div class="text-sub">Category: ${t.category} · Priority: ${t.priority} · Date: ${t.date}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    attachListeners(container);
  }

  function attachListeners(container) {
    const searchInput = container.querySelector('#help-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        render(container);
      };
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

  function openReportIssueModal() {
    const bodyHtml = `
      <form id="ticket-form">
        <div class="form-group">
          <label class="form-label">Subject / Issue Summary <span class="required">*</span></label>
          <input type="text" class="form-control" id="ticket-subject" placeholder="e.g. Telehealth microphone feedback issue" required />
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Module Category <span class="required">*</span></label>
            <select class="form-control" id="ticket-cat" required>
              <option value="Consultations & SOAP">Consultations & SOAP</option>
              <option value="e-Prescriptions">e-Prescriptions</option>
              <option value="Diagnostic Orders">Diagnostic Orders</option>
              <option value="Telemedicine">Telemedicine</option>
              <option value="Remote Patient Monitoring">Remote Patient Monitoring</option>
              <option value="Account & Governance">Account & Governance</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Priority <span class="required">*</span></label>
            <select class="form-control" id="ticket-priority" required>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Critical">Critical (Affects patient encounter)</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Description of Issue <span class="required">*</span></label>
          <textarea class="form-control" id="ticket-desc" rows="3" placeholder="Describe error or inquiry in detail..." required></textarea>
        </div>

        <div style="background:#FAFBFB; border:1px solid #DFE4E1; border-radius:6px; padding:10px; font-size:11.5px; color:var(--text-secondary);">
          <strong>Demonstration Ticket Logging:</strong> Submissions are logged locally into your simulated ticket history.
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Submit Clinical Support Ticket',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-ticket">Submit Ticket</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#ticket-form');
        overlay.querySelector('#btn-submit-ticket').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const ticket = MedoraStore.submitSupportTicket({
            subject: overlay.querySelector('#ticket-subject').value,
            category: overlay.querySelector('#ticket-cat').value,
            priority: overlay.querySelector('#ticket-priority').value,
            description: overlay.querySelector('#ticket-desc').value
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Support ticket ${ticket.id} filed successfully.`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  return {
    render,
    toggleFaq,
    openReportIssueModal
  };
})();
