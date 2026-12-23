/**
 * CONSENT-MANAGEMENT.JS — Consent Management & Clinical Governance Oversight
 * Medora Medical Director Portal
 *
 * Coordinates patient consent verification, missing-consent escalation, revocation,
 * and consent audit history without conflating Exceptional Break-Glass Access with
 * patient consent modification.
 */

const ConsentManagementModule = {
  filters: {
    search: "",
    consentType: "All",
    department: "All"
  },

  renderConsentPage(container, params = {}) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const allRecords = (db.consentRecords || []).filter(r => !r.facility || r.facility === facility);
    const history = db.consentAuditHistory || [];

    const activeTab = params.tab || "all";
    const pendingCount = allRecords.filter(r => r.consentStatus === "Pending Signature").length;
    const verifiedCount = allRecords.filter(r => r.consentStatus === "Verified Valid").length;
    const missingCount = allRecords.filter(r => r.consentStatus === "Missing Consent").length;
    const closedCount = allRecords.filter(r => r.consentStatus === "Expired" || r.consentStatus === "Revoked").length;

    const tabs = [
      { id: "all", label: "All Authorizations", icon: "file-check", badge: allRecords.length },
      { id: "pending", label: "Pending Review", icon: "clock", badge: pendingCount || "", badgeTone: "hr-badge-amber" },
      { id: "verified", label: "Verified Valid", icon: "badge-check", badge: verifiedCount || "", badgeTone: "hr-badge-green" },
      { id: "missing", label: "Missing / Escalated", icon: "alert-triangle", badge: missingCount || "", badgeTone: "hr-badge-red" },
      { id: "closed", label: "Expired / Revoked", icon: "archive", badge: closedCount || "" },
      { id: "history", label: "Consent Audit Trail", icon: "history" }
    ];

    const f = this.filters;
    const consentTypes = ["All", ...new Set(allRecords.map(r => r.consentType))];
    const departments = ["All", ...db.departments.map(d => d.name)];

    const filtered = allRecords.filter(r => {
      if (activeTab === "pending" && r.consentStatus !== "Pending Signature") return false;
      if (activeTab === "verified" && r.consentStatus !== "Verified Valid") return false;
      if (activeTab === "missing" && r.consentStatus !== "Missing Consent") return false;
      if (activeTab === "closed" && r.consentStatus !== "Expired" && r.consentStatus !== "Revoked") return false;
      if (f.consentType !== "All" && r.consentType !== f.consentType) return false;
      if (f.department !== "All" && r.department !== f.department) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!`${r.id} ${r.patientName} ${r.patientId} ${r.consentType} ${r.relatedService} ${r.department}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Consent Management</h1>
          <p class="hr-page-subtitle">Clinical governance verification of patient consent authorizations, missing consent escalations, and care program enrollment consents</p>
        </div>
        <div class="hr-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('access')">
            <i data-lucide="key-round"></i> Exceptional Access
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementModule.openCreateConsentModal()">
            <i data-lucide="plus"></i> Log Consent Authorization
          </button>
        </div>
      </div>

      <div class="mdir-readonly-banner">
        <i data-lucide="shield-check" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Consent Governance Rule: Signed consent documentation is required before verifying a record valid. Approving an Exceptional Access request never alters a patient's consent record.</span>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "consent")}

      ${activeTab === "history" ? this.renderHistoryCard(history) : `
        <div class="hr-card">
          <div class="hr-card-header" style="flex-wrap:wrap; gap:10px;">
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <input type="text" class="form-control" style="width:240px;" placeholder="Search consent ID, patient, service..." value="${DataStore.escapeHtml(f.search)}" oninput="ConsentManagementModule.filters.search=this.value; Navigation.refresh();">
              <select class="form-control" style="width:210px;" onchange="ConsentManagementModule.filters.consentType=this.value; Navigation.refresh();">
                ${consentTypes.map(t => `<option value="${DataStore.escapeHtml(t)}" ${f.consentType === t ? "selected" : ""}>Type: ${DataStore.escapeHtml(t)}</option>`).join("")}
              </select>
              <select class="form-control" style="width:165px;" onchange="ConsentManagementModule.filters.department=this.value; Navigation.refresh();">
                ${departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${f.department === d ? "selected" : ""}>Dept: ${DataStore.escapeHtml(d)}</option>`).join("")}
              </select>
            </div>
            <span class="hr-badge hr-badge-neutral">${filtered.length} authorizations</span>
          </div>

          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead>
                <tr>
                  <th>Consent ID</th>
                  <th>Patient Reference</th>
                  <th>Consent Type</th>
                  <th>Department &amp; Service</th>
                  <th>Date / Expiry</th>
                  <th>Consent Status</th>
                  <th>Document Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="8" style="text-align:center; padding:24px; color:#6B7280;">No consent authorizations match the selected filters.</td></tr>
                ` : filtered.map(r => `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(r.id)}</td>
                    <td>
                      <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(r.patientName)}</div>
                      <div class="font-mono" style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(r.patientId)}</div>
                    </td>
                    <td style="font-weight:500;">${DataStore.escapeHtml(r.consentType)}</td>
                    <td>
                      <div style="font-weight:500;">${DataStore.escapeHtml(r.department)}</div>
                      <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(r.relatedService)}</div>
                    </td>
                    <td class="font-mono" style="font-size:11.5px;">
                      <div>${DataStore.escapeHtml(r.requestedDate)}</div>
                      <div style="color:#6B7280;">Exp: ${DataStore.escapeHtml(r.expiryDate || "—")}</div>
                    </td>
                    <td><span class="hr-badge ${this.consentBadgeClass(r.consentStatus)}">${DataStore.escapeHtml(r.consentStatus)}</span></td>
                    <td><span class="hr-badge ${r.documentStatus === 'Uploaded & Signed' ? 'hr-badge-green' : 'hr-badge-red'}">${DataStore.escapeHtml(r.documentStatus)}</span></td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementModule.openConsentDrawer('${r.id}')">Review</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    if (params.consentId) {
      setTimeout(() => this.openConsentDrawer(params.consentId), 30);
    }
  },

  renderHistoryCard(history) {
    return `
      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Consent Governance Audit Trail (${history.length})</h3>
            <p class="hr-card-subtitle">Chronological record of consent verification, escalations, and revocations</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Event</th>
                <th>Consent / Patient</th>
                <th>Actor</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${history.length === 0 ? `
                <tr><td colspan="5" style="text-align:center; padding:24px; color:#6B7280;">No consent audit events recorded.</td></tr>
              ` : history.map(h => `
                <tr>
                  <td class="font-mono" style="font-size:11.5px;">${DataStore.escapeHtml(DataStore.formatDateTime(h.timestamp))}</td>
                  <td><span class="hr-badge ${h.eventType.includes('Verified') ? 'hr-badge-green' : (h.eventType.includes('Revoked') || h.eventType.includes('Missing') ? 'hr-badge-red' : 'hr-badge-amber')}">${DataStore.escapeHtml(h.eventType)}</span></td>
                  <td>
                    <div class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(h.consentId)}</div>
                    <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(h.patientName)}</div>
                  </td>
                  <td>${DataStore.escapeHtml(h.actor)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(h.details)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openConsentDrawer(consentId) {
    const rec = (DataStore.get().consentRecords || []).find(r => r.id === consentId);
    if (!rec) return;

    const canVerify = rec.consentStatus !== "Verified Valid" && rec.consentStatus !== "Revoked" && rec.consentStatus !== "Expired";
    const canRevoke = rec.consentStatus !== "Revoked";

    App.openDrawer(
      `${rec.id} — Consent Review`,
      `
        <div class="mdir-kv-grid" style="margin-bottom:14px;">
          <div class="mdir-kv-item"><div class="mdir-kv-label">Patient Reference</div><div class="mdir-kv-value">${DataStore.escapeHtml(rec.patientName)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Consent Status</div><div class="mdir-kv-value"><span class="hr-badge ${this.consentBadgeClass(rec.consentStatus)}">${DataStore.escapeHtml(rec.consentStatus)}</span></div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Consent Type</div><div class="mdir-kv-value">${DataStore.escapeHtml(rec.consentType)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Department</div><div class="mdir-kv-value">${DataStore.escapeHtml(rec.department)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Related Service / Program</div><div class="mdir-kv-value">${DataStore.escapeHtml(rec.relatedService)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Expiry Date</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(rec.expiryDate || "—")}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Signed Document</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(rec.fileName || "No signed document uploaded")}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Witness / Verifier</div><div class="mdir-kv-value">${DataStore.escapeHtml(rec.verifiedBy || rec.witnessedBy || "Pending")}</div></div>
        </div>

        <div class="mdir-kv-item" style="margin-bottom:14px;">
          <div class="mdir-kv-label">Governance Notes</div>
          <div class="mdir-kv-value" style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:10px; font-size:12.5px;">${DataStore.escapeHtml(rec.governanceNotes || "None")}</div>
        </div>

        <div class="hr-auth-field">
          <label for="consentActionNote">Governance Review / Escalation / Revocation Reason</label>
          <textarea id="consentActionNote" class="form-control" rows="3" placeholder="Required for Escalation or Revocation (min 8 chars); optional verification note..."></textarea>
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          ${canVerify ? `
            <button type="button" class="btn btn-primary" onclick="ConsentManagementModule.handleVerify('${rec.id}')">
              <i data-lucide="badge-check"></i> Verify Consent Valid
            </button>
          ` : ""}
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button type="button" class="btn btn-secondary" onclick="ConsentManagementModule.handleEscalate('${rec.id}')">
              Escalate to Dept Head
            </button>
            ${canRevoke ? `
              <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="ConsentManagementModule.handleRevoke('${rec.id}')">
                Revoke Consent
              </button>
            ` : `<span></span>`}
          </div>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeDrawer(); Navigation.navigateTo('access')">Exceptional Access</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeDrawer()">Close</button>
      `,
      "Consent Governance"
    );
  },

  handleVerify(consentId) {
    const note = (document.getElementById("consentActionNote") || {}).value || "";
    const res = DataStore.verifyConsentRecord(consentId, note);
    if (!res.ok) {
      App.showToast("Verification Blocked", res.error, "error");
      return;
    }
    App.closeDrawer();
    App.showToast("Consent Verified", `${consentId} verified valid.`, "success");
    Navigation.refresh();
  },

  handleEscalate(consentId) {
    const note = (document.getElementById("consentActionNote") || {}).value || "";
    const res = DataStore.escalateConsentRecord(consentId, note);
    if (!res.ok) {
      App.showToast("Escalation Blocked", res.error, "error");
      return;
    }
    App.closeDrawer();
    App.showToast("Consent Escalated", `${consentId} escalated to ${res.record.department}.`, "warning");
    Navigation.refresh();
  },

  handleRevoke(consentId) {
    const note = (document.getElementById("consentActionNote") || {}).value || "";
    const res = DataStore.revokeConsentRecord(consentId, note);
    if (!res.ok) {
      App.showToast("Revocation Blocked", res.error, "error");
      return;
    }
    App.closeDrawer();
    App.showToast("Consent Revoked", `${consentId} marked as Revoked.`, "warning");
    Navigation.refresh();
  },

  openCreateConsentModal() {
    const db = DataStore.get();
    App.openModal("Log Consent Governance Authorization", `
      <form id="createConsentForm" onsubmit="ConsentManagementModule.handleCreateConsent(event)">
        <div class="mdir-kv-grid">
          <div class="hr-auth-field">
            <label>Fictional Patient Reference</label>
            <select id="newCnsPatient" class="form-control" required>
              ${db.patients.map(p => `<option value="${DataStore.escapeHtml(p.id)}">${DataStore.escapeHtml(p.refName)}</option>`).join("")}
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Department</label>
            <select id="newCnsDept" class="form-control" required>
              ${db.departments.map(d => `<option value="${DataStore.escapeHtml(d.name)}">${DataStore.escapeHtml(d.name)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="hr-auth-field">
          <label>Consent Type</label>
          <select id="newCnsType" class="form-control" required>
            <option value="Longitudinal Care Program Enrollment Consent">Longitudinal Care Program Enrollment Consent</option>
            <option value="High-Risk Antimicrobial & Care Program Consent">High-Risk Antimicrobial &amp; Care Program Consent</option>
            <option value="Surgical & Perioperative Bridging Consent">Surgical &amp; Perioperative Bridging Consent</option>
            <option value="Critical Care & Invasive Intervention Consent">Critical Care &amp; Invasive Intervention Consent</option>
            <option value="Restricted Privacy & Clinical Disclosure Consent">Restricted Privacy &amp; Clinical Disclosure Consent</option>
          </select>
        </div>
        <div class="hr-auth-field">
          <label>Related Clinical Service or Care Program</label>
          <input type="text" id="newCnsService" class="form-control" placeholder="e.g., Cardiometabolic Comprehensive Care Program (16 Weeks)" required>
        </div>
        <div class="mdir-kv-grid">
          <div class="hr-auth-field">
            <label>Signed Document Reference (leave blank if Missing)</label>
            <input type="text" id="newCnsFile" class="form-control font-mono" placeholder="e.g., CNS-PAT9045-Signed.pdf">
          </div>
          <div class="hr-auth-field">
            <label>Expiry Date</label>
            <input type="date" id="newCnsExpiry" class="form-control" value="2027-03-31" required>
          </div>
        </div>
        <div class="hr-auth-field">
          <label>Governance Notes</label>
          <input type="text" id="newCnsNotes" class="form-control" placeholder="Witness/clinician notes or pending follow-up details">
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:#374151; cursor:pointer;">
          <input type="checkbox" id="newCnsVerifyNow">
          <span>Verify Valid immediately (only succeeds if signed document reference is provided)</span>
        </label>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="createConsentForm" class="btn btn-primary">Log Consent Record</button>
    `);
  },

  handleCreateConsent(e) {
    e.preventDefault();
    const res = DataStore.createConsentRecord({
      patientId: document.getElementById("newCnsPatient").value,
      department: document.getElementById("newCnsDept").value,
      consentType: document.getElementById("newCnsType").value,
      relatedService: document.getElementById("newCnsService").value,
      fileName: document.getElementById("newCnsFile").value,
      expiryDate: document.getElementById("newCnsExpiry").value,
      governanceNotes: document.getElementById("newCnsNotes").value,
      verifyNow: document.getElementById("newCnsVerifyNow").checked
    });
    if (!res.ok) {
      App.showToast("Cannot Log Consent", res.error, "error");
      return;
    }
    App.closeModal();
    App.showToast("Consent Record Logged", `${res.record.id} created as ${res.record.consentStatus}.`, "success");
    Navigation.refresh();
  },

  consentBadgeClass(status) {
    if (status === "Verified Valid") return "hr-badge-green";
    if (status === "Pending Signature") return "hr-badge-amber";
    if (status === "Missing Consent" || status === "Revoked" || status === "Expired") return "hr-badge-red";
    return "hr-badge-neutral";
  }
};

window.ConsentManagementModule = ConsentManagementModule;
