/**
 * CONSENT.JS — CORE-P1-003 CONSENT & PRIVACY MODULE
 * Tabs: Patient Consent | Access Requests | Emergency Access | Consent History
 * No KPI cards outside the Dashboard. Reuses Nurse Portal components & CSS.
 */

const ConsentModule = {
  currentTab: "patient-consent",
  patientViewMode: "list", // list | detail
  searchQuery: "",
  selectedPatientId: "",

  switchTab(tab) {
    this.currentTab = tab;
    this.patientViewMode = "list";
    if (window.Navigation) {
      Navigation.navigateTo("consent", { tab });
    }
  },

  setSearch(val) {
    this.searchQuery = val || "";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: this.currentTab });
  },

  selectPatient(id) {
    this.selectedPatientId = id;
    this.patientViewMode = "detail";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "patient-consent" });
  },

  backToPatientList() {
    this.patientViewMode = "list";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "patient-consent" });
  },

  _pillClass(state) {
    const s = String(state || "").toLowerCase();
    if (s.includes("allow") || s.includes("approved") || s.includes("reviewed") || s.includes("completed")) return "ready";
    if (s.includes("restrict") || s.includes("reject") || s.includes("expired") || s.includes("active")) return "critical";
    return "pending";
  },

  _isOffline() {
    return Boolean(window.CoreSyncEngine && CoreSyncEngine.isOffline());
  },

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["patient-consent", "access-requests", "emergency-access", "history"].includes(params.tab)) {
      this.currentTab = params.tab;
    }

    const offline = this._isOffline();
    const activeCtx = window.CoreContextEngine ? CoreContextEngine.getActiveContext() : { name: "Medora Hospital", type: "Hospital" };

    const tabs = [
      { id: "patient-consent", label: "Patient Consent", icon: "shield-check" },
      { id: "access-requests", label: "Access Requests", icon: "file-key-2" },
      { id: "emergency-access", label: "Emergency Access", icon: "alert-triangle" },
      { id: "history", label: "Consent History", icon: "history" }
    ];

    let bodyHtml = "";
    if (this.currentTab === "patient-consent") {
      bodyHtml = this._renderPatientConsentTab(offline);
    } else if (this.currentTab === "access-requests") {
      bodyHtml = this._renderAccessRequestsTab(offline);
    } else if (this.currentTab === "emergency-access") {
      bodyHtml = this._renderEmergencyAccessTab(offline);
    } else {
      bodyHtml = this._renderHistoryTab();
    }

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: #171717; margin: 0 0 4px 0;">Consent &amp; Privacy</h1>
          <p style="font-size: 13px; color: #6B7280; margin: 0;">Active Context: <strong>${DataStore.escapeHtml(activeCtx.name)}</strong> (${DataStore.escapeHtml(activeCtx.type)}) &middot; Online verification is mandatory before displaying protected data.</p>
        </div>
        ${offline ? `
          <span class="dash-v2-status-pill critical">
            <span class="dash-v2-status-dot"></span> Offline — Verification Blocked
          </span>
        ` : `
          <span class="dash-v2-status-pill ready">
            <span class="dash-v2-status-dot"></span> Online Verification Active
          </span>
        `}
      </div>

      ${offline ? `
        <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; color:#92400E;">
          <strong>Offline Restriction:</strong> Patient consent cannot be verified while offline. Protected data and permission changes are blocked until connectivity is restored.
        </div>
      ` : ""}

      <div class="portal-tabs" style="margin-bottom:16px;">
        ${tabs.map(t => `
          <button type="button" class="portal-tab ${this.currentTab === t.id ? 'active' : ''}" onclick="ConsentModule.switchTab('${t.id}')">
            <i data-lucide="${t.icon}"></i>
            <span>${t.label}</span>
          </button>
        `).join("")}
      </div>

      ${bodyHtml}
    `;

    if (window.lucide) lucide.createIcons();
  },

  _renderPatientConsentTab(offline) {
    const patients = CoreConsentEngine.getPatients(true);
    const q = this.searchQuery.trim().toLowerCase();
    const filtered = patients.filter(p => !q || `${p.name} ${p.id} ${p.mrn}`.toLowerCase().includes(q));

    if (this.patientViewMode === "detail" && this.selectedPatientId) {
      const selected = patients.find(p => p.id === this.selectedPatientId);
      if (selected) {
        return `
          <div class="medora-back-bar" style="margin-bottom:14px;">
            <button type="button" class="medora-back-btn" onclick="ConsentModule.backToPatientList()">
              <i data-lucide="arrow-left"></i>
              <span>Back to Patients</span>
            </button>
          </div>

          <div class="dash-v2-card">
            <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
              <div>
                <div class="dash-v2-card-title"><i data-lucide="shield-check"></i><span>${DataStore.escapeHtml(selected.name)} (${DataStore.escapeHtml(selected.id)})</span></div>
                <div style="font-size:11.5px; color:#6B7280; margin-top:3px;">
                  MRN: <strong>${DataStore.escapeHtml(selected.mrn)}</strong> &middot; Valid: <strong>${selected.validFrom}</strong> to <strong>${selected.validUntil}</strong> &middot; Custodian: ${DataStore.escapeHtml(selected.custodian)}
                </div>
              </div>
              <button type="button" class="btn btn-sm btn-secondary" ${offline ? 'disabled' : ''} onclick="ConsentModule.openRequestModal('${selected.id}')">
                <i data-lucide="plus"></i> Request Access
              </button>
            </div>

            ${offline ? `
              <div style="padding:28px; text-align:center; color:#6B7280; font-size:12.5px;">
                Consent permissions are hidden while offline because online verification is mandatory.
              </div>
            ` : `
              <div class="table-responsive">
                <table class="dash-v2-table">
                  <thead>
                    <tr>
                      <th>Data Category (8-Category Matrix)</th>
                      <th>Read Permission</th>
                      <th>Write Permission</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${CoreConsentEngine.CATEGORIES.map(cat => {
                      const cell = (selected.matrix && selected.matrix[cat.key]) || { read: "Restricted", write: "Restricted" };
                      return `
                        <tr>
                          <td style="font-weight:600; color:#111827;">
                            ${DataStore.escapeHtml(cat.label)}
                            ${cat.provisional ? `<span class="dash-v2-type-pill" style="margin-left:6px; font-size:10px;">Provisional</span>` : ""}
                          </td>
                          <td><span class="dash-v2-status-pill ${this._pillClass(cell.read)}"><span class="dash-v2-status-dot"></span> ${cell.read}</span></td>
                          <td><span class="dash-v2-status-pill ${this._pillClass(cell.write)}"><span class="dash-v2-status-dot"></span> ${cell.write}</span></td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
              <div style="padding:10px 16px; border-top:1px solid #E5E7EB; font-size:11.5px; color:#6B7280; background:#FAFAFA;">
                <strong>Retention Policy Note:</strong> ${DataStore.escapeHtml(selected.retentionNote)}
              </div>
            `}
          </div>
        `;
      }
    }

    // List-first view
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div class="dash-v2-card-title"><i data-lucide="users"></i><span>Authorized Patients (${filtered.length})</span></div>
          <input type="text" class="form-control" style="height:32px; width:240px; font-size:12px;" placeholder="Search patient name, ID, MRN..." value="${DataStore.escapeHtml(this.searchQuery)}" oninput="ConsentModule.setSearch(this.value)">
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Patient ID</th>
                <th>MRN</th>
                <th>Consent Validity</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="6" style="text-align:center; padding:26px; color:#6B7280;">No patients found in this active context.</td></tr>
              ` : filtered.map(p => `
                <tr style="cursor:pointer;" onclick="ConsentModule.selectPatient('${p.id}')">
                  <td style="font-weight:600; color:#111827;">${DataStore.escapeHtml(p.name)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(p.id)}</td>
                  <td style="font-size:12px; color:#4B5563;">${DataStore.escapeHtml(p.mrn)}</td>
                  <td style="font-size:11.5px; white-space:nowrap;">${p.validFrom} – ${p.validUntil}</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(p.status)}"><span class="dash-v2-status-dot"></span> ${p.status}</span></td>
                  <td style="text-align:right;" onclick="event.stopPropagation();">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="ConsentModule.selectPatient('${p.id}')">View Consent</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _renderAccessRequestsTab(offline) {
    const reqs = CoreConsentEngine.getAccessRequests(true);
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="file-key-2"></i><span>Access Requests (${reqs.length})</span></div>
          <button type="button" class="btn btn-sm btn-primary" ${offline ? 'disabled' : ''} onclick="ConsentModule.openRequestModal()">
            <i data-lucide="plus"></i> New Access Request
          </button>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient</th>
                <th>Categories</th>
                <th>Access</th>
                <th>Duration</th>
                <th>Reason</th>
                <th>Status</th>
                <th style="text-align:right;">Decision</th>
              </tr>
            </thead>
            <tbody>
              ${reqs.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:26px; color:#6B7280;">No access requests in the active context.</td></tr>
              ` : reqs.map(r => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(r.id)}</td>
                  <td>
                    <div style="font-weight:600;">${DataStore.escapeHtml(r.patientName)}</div>
                    <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(r.requestedBy)}</div>
                  </td>
                  <td style="font-size:11.5px;">${DataStore.escapeHtml((r.categories || []).join(", "))}</td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(r.accessType)}</span></td>
                  <td style="white-space:nowrap; font-size:12px;">${DataStore.escapeHtml(r.duration)}</td>
                  <td style="font-size:11.5px; color:#4B5563; max-width:220px;">${DataStore.escapeHtml(r.reason)}</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(r.status)}"><span class="dash-v2-status-dot"></span> ${r.status}</span></td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${r.status === "Pending" && !offline ? `
                      <button type="button" class="btn btn-sm btn-secondary" onclick="ConsentModule.decideRequest('${r.id}', 'Approved')">Approve</button>
                      <button type="button" class="btn btn-sm btn-secondary" style="color:#DC2626;" onclick="ConsentModule.decideRequest('${r.id}', 'Rejected')">Reject</button>
                    ` : `<span style="font-size:11px; color:#6B7280;">${r.decidedBy || "—"}</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _renderEmergencyAccessTab(offline) {
    const events = CoreConsentEngine.getEmergencyEvents(true);
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="alert-triangle"></i><span>Emergency Access Events (${events.length})</span></div>
          <button type="button" class="btn btn-sm btn-danger" ${offline ? 'disabled' : ''} onclick="ConsentModule.openEmergencyModal()">
            <i data-lucide="shield-alert"></i> Request Emergency Access
          </button>
        </div>
        <div style="padding:10px 16px; background:#FAFAFA; border-bottom:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          Policy duration: <strong>${CoreConsentEngine.EMERGENCY_POLICY_DURATION_MINUTES} minutes</strong>. Every event is audited, flagged for human review, and automatically revoked when expired.
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Patient</th>
                <th>Professional</th>
                <th>Justification</th>
                <th>Status</th>
                <th>Review Status</th>
                <th style="text-align:right;">Review</th>
              </tr>
            </thead>
            <tbody>
              ${events.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:26px; color:#6B7280;">No emergency access events recorded in this context.</td></tr>
              ` : events.map(e => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(e.id)}</td>
                  <td>${DataStore.escapeHtml(e.patientName)} <span style="font-size:11px; color:#6B7280;">(${e.patientId})</span></td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(e.professional)}</td>
                  <td style="font-size:11.5px; color:#4B5563; max-width:240px;">${DataStore.escapeHtml(e.justification)}</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(e.status)}"><span class="dash-v2-status-dot"></span> ${e.status}</span></td>
                  <td style="font-size:11.5px;">${DataStore.escapeHtml(e.reviewStatus)}</td>
                  <td style="text-align:right;">
                    ${e.reviewStatus === "Pending Human Review" && !offline ? `
                      <button type="button" class="btn btn-sm btn-secondary" onclick="ConsentModule.reviewEmergency('${e.id}')">Mark Reviewed</button>
                    ` : `<span style="font-size:11px; color:#6B7280;">${e.reviewedBy || "—"}</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _renderHistoryTab() {
    const logs = CoreConsentEngine.getHistory(true);
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="history"></i><span>Immutable Consent History (${logs.length})</span></div>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Patient</th>
                <th>Professional</th>
                <th>Hospital / Context</th>
                <th>Action</th>
                <th>Permission Changes</th>
                <th>Reason</th>
                <th>Review Status</th>
              </tr>
            </thead>
            <tbody>
              ${logs.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:26px; color:#6B7280;">No consent history entries for this context.</td></tr>
              ` : logs.map(h => `
                <tr>
                  <td style="white-space:nowrap; font-size:11.5px; color:#4B5563;">${DataStore.escapeHtml(h.timestamp)}</td>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(h.patientName || h.patientId)}</td>
                  <td style="white-space:nowrap; font-size:12px;">${DataStore.escapeHtml(h.professional)}</td>
                  <td style="white-space:nowrap; font-size:11.5px;">${DataStore.escapeHtml(h.hospital)}</td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(h.action)}</span></td>
                  <td style="font-size:11.5px; color:#4B5563;">${DataStore.escapeHtml(h.permissionChanges)}</td>
                  <td style="font-size:11.5px; color:#4B5563;">${DataStore.escapeHtml(h.reason)}</td>
                  <td style="font-size:11.5px;">${DataStore.escapeHtml(h.reviewStatus)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openRequestModal(presetPatientId = "") {
    const patients = CoreConsentEngine.getPatients(true);
    const cats = CoreConsentEngine.CATEGORIES;
    App.openModal(
      "Submit Consent Access Request",
      `
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Patient *</label>
          <select id="crPatientId" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
            ${patients.map(p => `<option value="${p.id}" ${p.id === presetPatientId ? "selected" : ""}>${DataStore.escapeHtml(p.name)} (${p.id})</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Data Categories *</label>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; border:1px solid #E5E7EB; border-radius:6px; padding:8px;">
            ${cats.map(c => `
              <label style="font-size:12px; display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" class="crCatChk" value="${c.key}"> ${DataStore.escapeHtml(c.label)}
              </label>
            `).join("")}
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Access Type *</label>
            <select id="crAccessType" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
              <option value="Read">Read</option>
              <option value="Write">Write</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Duration *</label>
            <select id="crDuration" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
              <option value="24 hours">24 hours</option>
              <option value="7 days">7 days</option>
              <option value="30 days">30 days</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Reason *</label>
          <textarea id="crReason" rows="3" style="width:100%; border:1px solid #D1D5DB; border-radius:6px; padding:8px; font-family:inherit;" placeholder="Explain why access is needed..."></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ConsentModule.submitRequestForm()">Submit Request</button>
      `
    );
  },

  submitRequestForm() {
    const patientId = document.getElementById("crPatientId")?.value;
    const categories = Array.from(document.querySelectorAll(".crCatChk:checked")).map(el => el.value);
    const accessType = document.getElementById("crAccessType")?.value || "Read";
    const duration = document.getElementById("crDuration")?.value || "24 hours";
    const reason = document.getElementById("crReason")?.value || "";

    const res = CoreConsentEngine.submitAccessRequest({ patientId, categories, accessType, duration, reason });
    if (!res.ok) {
      App.showToast("Request Error", res.message, "warning");
      return;
    }
    App.closeModal();
    App.showToast("Request Submitted", `${res.request.id} submitted for authorized review.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "access-requests" });
  },

  decideRequest(id, decision) {
    const res = CoreConsentEngine.decideAccessRequest(id, decision);
    if (!res.ok) {
      App.showToast("Action Blocked", res.message, "warning");
      return;
    }
    App.showToast(`Request ${decision}`, `${id} marked as ${decision}.`, decision === "Approved" ? "success" : "info");
    this.render(document.getElementById("mainContent"), { tab: "access-requests" });
  },

  openEmergencyModal() {
    const patients = CoreConsentEngine.getPatients(true);
    App.openModal(
      "Request Emergency Access",
      `
        <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#991B1B;">
          Emergency access is temporary (${CoreConsentEngine.EMERGENCY_POLICY_DURATION_MINUTES} minutes), fully audited, flagged for human review, and auto-revoked when expired.
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Patient *</label>
          <select id="emgPatientId" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
            ${patients.map(p => `<option value="${p.id}">${DataStore.escapeHtml(p.name)} (${p.id})</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Clinical Justification *</label>
          <textarea id="emgJustification" rows="3" style="width:100%; border:1px solid #D1D5DB; border-radius:6px; padding:8px; font-family:inherit;" placeholder="Document the urgent need for access..."></textarea>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:12px; cursor:pointer;">
          <input type="checkbox" id="emgConfirmChk"> I confirm this emergency access is necessary and subject to human review.
        </label>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="ConsentModule.submitEmergencyForm()">Confirm Emergency Access</button>
      `
    );
  },

  submitEmergencyForm() {
    const confirmed = Boolean(document.getElementById("emgConfirmChk")?.checked);
    if (!confirmed) {
      App.showToast("Confirmation Required", "Please check the confirmation box first.", "warning");
      return;
    }
    const patientId = document.getElementById("emgPatientId")?.value;
    const justification = document.getElementById("emgJustification")?.value || "";
    const res = CoreConsentEngine.requestEmergencyAccess({ patientId, justification });
    if (!res.ok) {
      App.showToast("Access Blocked", res.message, "warning");
      return;
    }
    App.closeModal();
    App.showToast("Emergency Access Logged", `${res.event.id} granted temporarily and flagged for review.`, "warning");
    this.render(document.getElementById("mainContent"), { tab: "emergency-access" });
  },

  reviewEmergency(eventId) {
    const res = CoreConsentEngine.reviewEmergencyEvent(eventId, "Reviewed — Justified");
    if (!res.ok) {
      App.showToast("Action Blocked", res.message, "warning");
      return;
    }
    App.showToast("Review Recorded", `${eventId} marked as reviewed.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "emergency-access" });
  }
};

window.ConsentModule = ConsentModule;
