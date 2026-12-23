/**
 * HELP.JS — HELP & SUPPORT CENTER
 * Reuses the exact Nurse Portal Help & Support layout.
 */

const HelpModule = {
  render(container) {
    if (!container) return;
    const hosp = DataStore.getActiveHospital();

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 18px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Help &amp; Support Center</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Platform architecture reference, FHIR R4 data model guide, FAQs, and team contacts.</p>
        </div>
      </div>

      <div class="core-help-grid">
        <div>
          <!-- QUICK GUIDES -->
          <div class="portal-card" style="margin-bottom: 20px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="book-open"></i> Platform Quick Reference Guides</div>
            </div>
            <div class="portal-card-body">
              <div style="display: flex; flex-direction: column; gap: 14px;">
                <div style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">1. CORE-P1-001: FHIR-Compatible Internal Data Model</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Internal background engine mapping Patient, Appointments, Lab Orders, Lab Results, Medications, and Vital Signs to FHIR R4 resources (<code>Patient</code>, <code>Appointment</code>, <code>ServiceRequest</code>, <code>Observation</code>, <code>DiagnosticReport</code>, <code>Medication</code>, <code>MedicationRequest</code>).</p>
                </div>
                <div style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">2. Read-Only Offline Behaviour</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Use the Online/Offline toggle in the top header to switch modes. When offline, cached reads remain available while writes are blocked until connectivity returns.</p>
                </div>
                <div style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">3. Background Sync &amp; Conflict Policy</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Background synchronization runs automatically while online. During version conflicts, server data always takes priority.</p>
                </div>
                <div>
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">4. Mock Data vs. Production Integration</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Demo data is isolated inside <code>js/engine/mock-data-provider.js</code>. Future insurance, external lab, and hospital integrations plug into <code>CoreFhirSchema.IntegrationBoundaries</code> and <code>CoreSyncEngine.setProductionAdapter()</code>.</p>
                </div>
              </div>
            </div>
          </div>

          <!-- FAQS -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="help-circle"></i> Frequently Asked Questions</div>
            </div>
            <div class="portal-card-body">
              <div style="display: flex; flex-direction: column; gap: 14px; font-size: 13px;">
                <div>
                  <div style="font-weight: 600; color: var(--text-primary);">Q: Are public FHIR endpoints exposed?</div>
                  <p style="color: var(--text-secondary); margin: 4px 0 0; line-height: 1.5;">No. CORE-P1-001 is strictly an internal data model and service layer for Medora applications.</p>
                </div>
                <div>
                  <div style="font-weight: 600; color: var(--text-primary);">Q: Where is the CORE-5 dependency handled?</div>
                  <p style="color: var(--text-secondary); margin: 4px 0 0; line-height: 1.5;">A reserved boundary exists at <code>CoreFhirSchema.Core5DependencyBoundary</code>. No scope is invented until CORE-5 is specified.</p>
                </div>
                <div>
                  <div style="font-weight: 600; color: var(--text-primary);">Q: Can I search internal FHIR resources quickly?</div>
                  <p style="color: var(--text-secondary); margin: 4px 0 0; line-height: 1.5;">Press <kbd style="background:#eeeeee; padding:2px 6px; border-radius:3px; border:1px solid #ccc; font-size:11px;">Ctrl + K</kbd> or <kbd style="background:#eeeeee; padding:2px 6px; border-radius:3px; border:1px solid #ccc; font-size:11px;">Cmd + K</kbd> to search across internal resource IDs and names for ${DataStore.escapeHtml(hosp)}.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT SIDE: CONTACTS & FEEDBACK -->
        <div>
          <div class="portal-card" style="margin-bottom: 20px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="phone"></i> Platform Support Directory</div>
            </div>
            <div class="portal-card-body p-0">
              <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Platform Architecture Team</div>
                <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">CORE-P1-001 Owner &bull; Internal Desk</div>
              </div>
              <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Integration Engineering</div>
                <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">Ext: 5120 &bull; LIS &amp; Insurance Adapters</div>
              </div>
              <div style="padding: 12px 16px;">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">IT Operations Helpdesk</div>
                <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">Ext: 5500 &bull; 24/7 Support</div>
              </div>
            </div>
          </div>

          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="life-buoy"></i> Support Tickets</div>
            </div>
            <div class="portal-card-body">
              <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; line-height: 1.5;">Raise a shared support ticket or review your existing ticket status and conversation history.</p>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" style="flex:1;" onclick="HelpModule.openNewTicketModal()">
                  <i data-lucide="plus"></i> Raise Ticket
                </button>
                <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="HelpModule.openMyTicketsModal()">
                  My Tickets (${window.CoreSharedServices ? CoreSharedServices.getTickets().length : 0})
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  openNewTicketModal() {
    App.openModal(
      "Raise Support Ticket",
      `
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Subject *</label>
          <input type="text" id="supSubject" class="form-control" style="width:100%; height:34px;" placeholder="Brief summary of the issue">
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Category</label>
            <select id="supCat" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
              <option value="General">General</option>
              <option value="Integration">Integration</option>
              <option value="Access & Permissions">Access &amp; Permissions</option>
              <option value="Data Quality">Data Quality</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Priority</label>
            <select id="supPriority" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
              <option value="Normal">Normal</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Message *</label>
          <textarea id="supMsg" rows="3" style="width:100%; border:1px solid #D1D5DB; border-radius:6px; padding:8px; font-family:inherit;" placeholder="Describe the issue..."></textarea>
        </div>
      `,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button class="btn btn-primary" onclick="HelpModule.submitTicket()">Submit Ticket</button>`
    );
  },

  submitTicket() {
    if (!window.CoreSharedServices) return;
    const res = CoreSharedServices.createTicket({
      subject: document.getElementById("supSubject")?.value,
      category: document.getElementById("supCat")?.value,
      priority: document.getElementById("supPriority")?.value,
      message: document.getElementById("supMsg")?.value
    });
    if (!res.ok) return App.showToast("Validation", res.message, "warning");
    App.closeModal();
    App.showToast("Ticket Created", `${res.ticket.id} submitted to Platform Support.`, "success");
    this.render(document.getElementById("mainContent"));
  },

  openMyTicketsModal() {
    const tickets = window.CoreSharedServices ? CoreSharedServices.getTickets() : [];
    App.openModal(
      "My Support Tickets",
      `
        <div style="display:flex; flex-direction:column; gap:10px; max-height:360px; overflow:auto;">
          ${tickets.length === 0 ? `<div style="padding:20px; text-align:center; color:#6B7280; font-size:12px;">No support tickets yet.</div>` : tickets.map(t => `
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:10px 12px; font-size:12px;">
              <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                <strong>${DataStore.escapeHtml(t.id)} &mdash; ${DataStore.escapeHtml(t.subject)}</strong>
                <span class="dash-v2-status-pill pending"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(t.status)}</span>
              </div>
              <div style="font-size:11px; color:#6B7280; margin-bottom:6px;">${DataStore.escapeHtml(t.category)} &middot; ${DataStore.escapeHtml(t.createdAt)}</div>
              <div style="background:#F9FAFB; border-radius:6px; padding:8px; font-size:11.5px; color:#374151;">
                ${(t.messages || []).map(m => `<div style="margin-bottom:4px;"><strong>${DataStore.escapeHtml(m.from)}:</strong> ${DataStore.escapeHtml(m.text)}</div>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  }
};

window.HelpModule = HelpModule;
