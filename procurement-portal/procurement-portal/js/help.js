/**
 * HELP.JS — HELP & SUPPORT MODULE
 * Reuses Nurse Portal monochrome layout and shared platform support tickets key.
 */

const HelpModule = {
  _tab: "guide",

  switchTab(tab) {
    this._tab = tab;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab });
  },

  render(container, params = {}) {
    if (!container) return;
    const tab = params.tab || this._tab || "guide";
    this._tab = tab;
    const esc = DataStore.escapeHtml;
    const tickets = DataStore.getSupportTickets();

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Dashboard")}

      <div class="page-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        <div>
          <h1 style="font-size:20px; font-weight:700; color:#111827;">Help &amp; Support</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Quick guidance, common questions, and support requests for Medora Hospital staff.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="HelpModule.openNewTicketModal()">
          <i data-lucide="plus" style="width:14px; height:14px;"></i> New Support Request
        </button>
      </div>

      <div class="portal-tabs" style="margin-bottom:16px;">
        <button type="button" class="portal-tab ${tab === "guide" ? "active" : ""}" onclick="HelpModule.switchTab('guide')">
          <i data-lucide="book-open"></i><span>Quick Guide &amp; FAQs</span>
        </button>
        <button type="button" class="portal-tab ${tab === "tickets" ? "active" : ""}" onclick="HelpModule.switchTab('tickets')">
          <i data-lucide="life-buoy"></i><span>My Support Requests</span>
          <span class="portal-tab-badge">${tickets.length}</span>
        </button>
      </div>

      ${tab === "tickets" ? this.renderTickets(tickets) : this.renderGuide()}
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderGuide() {
    return `
      <div class="proc-info-grid" style="margin-top:0;">
        <div class="proc-detail-card">
          <h3><i data-lucide="shield-check" style="width:16px; height:16px;"></i> Signing In &amp; Security</h3>
          <div style="font-size:12.5px; color:#4B5563; line-height:1.65;">
            <p style="margin-bottom:8px;"><strong>Two-Step Verification:</strong> Enter the 6-digit code shown or sent to your registered contact before the timer expires.</p>
            <p style="margin-bottom:8px;"><strong>Forgot Password:</strong> Use the Forgot Password link on the login page to verify your identity with a one-time code and set a new password.</p>
            <p style="margin:0;"><strong>Change Password:</strong> Open Settings &rarr; Change Password to update your password while signed in.</p>
          </div>
        </div>

        <div class="proc-detail-card">
          <h3><i data-lucide="compass" style="width:16px; height:16px;"></i> Navigating Your Workspace</h3>
          <div style="font-size:12.5px; color:#4B5563; line-height:1.65;">
            <p style="margin-bottom:8px;"><strong>Quick Search:</strong> Press <kbd style="padding:1px 5px; border:1px solid #D1D5DB; border-radius:4px; font-size:11px;">Ctrl K</kbd> anywhere to jump straight to pages or settings.</p>
            <p style="margin-bottom:8px;"><strong>Sidebar Collapse:</strong> Use the sidebar toggle icon to switch between full labels and compact icons.</p>
            <p style="margin:0;"><strong>Support Desk:</strong> Call Extension <strong>4400</strong> or submit a support request under the My Support Requests tab.</p>
          </div>
        </div>
      </div>

      <div class="proc-detail-card" style="margin-top:16px;">
        <h3><i data-lucide="help-circle" style="width:16px; height:16px;"></i> Frequently Asked Questions</h3>
        <div class="proc-detail-row" style="flex-direction:column; gap:4px;">
          <strong style="color:#111827;">Why didn't my account open the Procurement Portal?</strong>
          <span style="color:#6B7280; text-align:left; font-weight:400;">Only staff accounts assigned the Procurement &amp; Supply Chain Officer role can access this portal.</span>
        </div>
        <div class="proc-detail-row" style="flex-direction:column; gap:4px;">
          <strong style="color:#111827;">What should I do if my verification code expires?</strong>
          <span style="color:#6B7280; text-align:left; font-weight:400;">Click Resend OTP on the verification screen to receive a fresh 6-digit code and restart the timer.</span>
        </div>
        <div class="proc-detail-row" style="flex-direction:column; gap:4px;">
          <strong style="color:#111827;">Where can I apply for leave or view hospital holidays?</strong>
          <span style="color:#6B7280; text-align:left; font-weight:400;">Open your profile menu or go to Settings &rarr; Leave Management.</span>
        </div>
      </div>
    `;
  },

  renderTickets(tickets) {
    const esc = DataStore.escapeHtml;
    return `
      <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
        <table class="data-table" style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#F9FAFB; text-align:left;">
              <th style="padding:10px 14px;">Ticket ID</th>
              <th style="padding:10px 14px;">Subject</th>
              <th style="padding:10px 14px;">Category</th>
              <th style="padding:10px 14px;">Priority</th>
              <th style="padding:10px 14px;">Status</th>
              <th style="padding:10px 14px;">Created</th>
            </tr>
          </thead>
          <tbody>
            ${tickets.length === 0 ? `<tr><td colspan="6" style="padding:28px; text-align:center; color:#6B7280;">No support requests submitted yet.</td></tr>` : tickets.map(t => `
              <tr style="border-top:1px solid #F3F4F6;">
                <td style="padding:10px 14px; font-weight:600;">${esc(t.id)}</td>
                <td style="padding:10px 14px;">${esc(t.subject)}</td>
                <td style="padding:10px 14px;">${esc(t.category)}</td>
                <td style="padding:10px 14px;">${esc(t.priority)}</td>
                <td style="padding:10px 14px;"><span class="proc-badge ${t.status === "Open" ? "proc-badge-amber" : "proc-badge-green"}">${esc(t.status)}</span></td>
                <td style="padding:10px 14px; color:#6B7280; font-size:12px;">${esc(t.createdAt)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  openNewTicketModal() {
    App.openModal(
      "New Support Request",
      `
        <div class="form-group" style="margin-bottom:12px;">
          <label for="supSubject" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">Subject</label>
          <input type="text" id="supSubject" class="form-control" placeholder="Short summary of your request">
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
          <div>
            <label for="supCat" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">Category</label>
            <select id="supCat" class="form-control" data-no-search="true">
              <option value="Account & Login">Account &amp; Login</option>
              <option value="General Support">General Support</option>
              <option value="Access & Role">Access &amp; Role</option>
            </select>
          </div>
          <div>
            <label for="supPrio" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">Priority</label>
            <select id="supPrio" class="form-control" data-no-search="true">
              <option value="Normal">Normal</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label for="supDesc" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">Details</label>
          <textarea id="supDesc" class="form-control" rows="3" placeholder="Describe how we can help"></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="HelpModule.submitTicket()">Submit Request</button>
      `
    );
  },

  submitTicket() {
    const subject = (document.getElementById("supSubject")?.value || "").trim();
    const category = document.getElementById("supCat")?.value || "General Support";
    const priority = document.getElementById("supPrio")?.value || "Normal";
    const desc = (document.getElementById("supDesc")?.value || "").trim();
    if (!subject) {
      App.showToast("Subject Required", "Please enter a short subject for your request.", "warning");
      return;
    }
    const user = Auth.getCurrentUser();
    const tickets = DataStore.getSupportTickets();
    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    const id = "SUP-" + Math.floor(500 + Math.random() * 400);
    tickets.unshift({
      id,
      subject,
      category,
      priority,
      status: "Open",
      createdAt: now,
      messages: [{ from: user ? user.name : "Procurement Officer", at: now, text: desc || subject }]
    });
    DataStore.saveSupportTickets(tickets);
    DataStore.logActivity("Support Request Created", `Submitted support request ${id}: ${subject}.`);
    App.closeModal();
    App.showToast("Request Submitted", `Support ticket ${id} has been logged.`, "success");
    this.switchTab("tickets");
  }
};

window.HelpModule = HelpModule;
