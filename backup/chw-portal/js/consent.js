/**
 * CONSENT.JS — MODULES 25 (GPS LOCATION CONSENT) & 26 (PHOTO CONSENT)
 * Task IDs: CHW-P1-025 & CHW-P1-026
 *
 * Reusable consent modals & history renderer shared across Households, Patients,
 * Home Visits, Health Checks, Care Programs, Referrals, and Tasks.
 * GPS consent and Photo consent are validated separately (never assumed).
 */

const Consent = {
  POLICY_VERSION: "v1.0-demo",

  // --------------------------------------------------------------------------
  // 1. GPS LOCATION CONSENT (CHW-P1-025)
  // --------------------------------------------------------------------------
  requestGpsConsent({ householdId = "", headName = "", onGiven, onDeclined }) {
    const esc = DataStore.escapeHtml;
    App.openModal(
      "GPS Location Consent",
      `
      <div style="font-size:13px; line-height:1.55; margin-bottom:12px;">
        <p style="margin-bottom:8px;">Before capturing this home's location, please explain the following to the family head or authorized representative:</p>
        <ul style="padding-left:18px; color:var(--text-secondary);">
          <li><strong>Why needed:</strong> To help assigned healthcare workers find this home for visits.</li>
          <li><strong>How used:</strong> Saved only with this household record inside Medora.</li>
          <li><strong>Who can access:</strong> Authorized Medora Community Health Workers and supervisors.</li>
          <li><strong>Your choice:</strong> You may decline. We can enter the address manually instead.</li>
        </ul>
      </div>
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="cgName">Patient / Representative Name *</label>
          <input type="text" id="cgName" value="${esc(headName)}" placeholder="Full name">
        </div>
        <div class="chw-form-field">
          <label for="cgRel">Relationship</label>
          <input type="text" id="cgRel" value="Family Head" placeholder="e.g. Family Head / Spouse">
        </div>
        <div class="chw-form-field">
          <label for="cgMethod">Consent Method</label>
          <select id="cgMethod"><option>Verbal Confirmed</option><option>Signed Form</option><option>Digital Confirmation</option></select>
        </div>
        <div class="chw-form-field">
          <label>Policy Version</label>
          <input type="text" value="${this.POLICY_VERSION}" readonly>
        </div>
      </div>
      <div class="secondary-info" style="margin-top:8px;">Do not preselect consent. Ask first before clicking Consent Given.</div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-secondary" id="cgDeclineBtn">Consent Declined</button>
        <button type="button" class="btn btn-primary" id="cgGiveBtn">Consent Given</button>
      `
    );

    const record = (decision) => {
      const name = (document.getElementById("cgName")?.value || "").trim() || headName || "Representative";
      const rel = (document.getElementById("cgRel")?.value || "").trim();
      const method = document.getElementById("cgMethod")?.value || "Verbal Confirmed";
      const entry = DataStore.recordConsent({
        type: "GPS Location Consent",
        purpose: "Household location capture for home visits",
        householdId,
        patientId: "",
        personName: name,
        relationship: rel,
        method,
        decision,
        policyVersion: this.POLICY_VERSION
      });
      App.closeModal();
      return entry;
    };

    document.getElementById("cgGiveBtn")?.addEventListener("click", () => {
      const entry = record("Given");
      if (typeof onGiven === "function") onGiven(entry);
    });
    document.getElementById("cgDeclineBtn")?.addEventListener("click", () => {
      const entry = record("Declined");
      App.showToast("GPS Consent Declined", "GPS will not be accessed. You can enter the address manually.", "info");
      if (typeof onDeclined === "function") onDeclined(entry);
    });
  },

  // --------------------------------------------------------------------------
  // 2. PHOTO CONSENT (CHW-P1-026)
  // --------------------------------------------------------------------------
  requestPhotoConsent({ patientId = "", patientName = "", householdId = "", purpose = "Follow-up evidence", onGiven, onDeclined }) {
    const esc = DataStore.escapeHtml;
    const purposes = [
      "Clinical observation",
      "Household documentation",
      "Vaccination documentation",
      "Follow-up evidence",
      "Other approved purpose"
    ];
    App.openModal(
      "Photograph Consent",
      `
      <div style="font-size:13px; line-height:1.55; margin-bottom:12px;">
        <p style="margin-bottom:6px;">GPS consent does <strong>not</strong> include photo consent. Obtain separate permission before opening the camera or uploading files.</p>
        <div class="secondary-info">Authorized viewers: Assigned CHW &amp; care team &bull; Retention: Per Medora policy &bull; Location metadata stripped where supported.</div>
      </div>
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="cpName">Patient / Guardian Name *</label>
          <input type="text" id="cpName" value="${esc(patientName)}" placeholder="Name of person giving consent">
        </div>
        <div class="chw-form-field">
          <label for="cpPurpose">Photograph Purpose *</label>
          <select id="cpPurpose">${purposes.map(p => `<option value="${p}" ${p === purpose ? "selected" : ""}>${p}</option>`).join("")}</select>
        </div>
        <div class="chw-form-field">
          <label for="cpMethod">Consent Method</label>
          <select id="cpMethod"><option>Verbal Confirmed</option><option>Signed Form</option><option>Guardian Confirmed</option></select>
        </div>
        <div class="chw-form-field">
          <label>Policy Version</label>
          <input type="text" value="${this.POLICY_VERSION}" readonly>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-secondary" id="cpDeclineBtn">Consent Declined</button>
        <button type="button" class="btn btn-primary" id="cpGiveBtn">Consent Given</button>
      `
    );

    const record = (decision) => {
      const entry = DataStore.recordConsent({
        type: "Photo Consent",
        purpose: document.getElementById("cpPurpose")?.value || purpose,
        householdId,
        patientId,
        personName: (document.getElementById("cpName")?.value || "").trim() || patientName || "Patient",
        relationship: "Self / Guardian",
        method: document.getElementById("cpMethod")?.value || "Verbal Confirmed",
        decision,
        policyVersion: this.POLICY_VERSION
      });
      App.closeModal();
      return entry;
    };

    document.getElementById("cpGiveBtn")?.addEventListener("click", () => {
      const entry = record("Given");
      if (typeof onGiven === "function") onGiven(entry);
    });
    document.getElementById("cpDeclineBtn")?.addEventListener("click", () => {
      const entry = record("Declined");
      App.showToast("Photo Consent Declined", "Camera and upload blocked. Use written observations instead.", "info");
      if (typeof onDeclined === "function") onDeclined(entry);
    });
  },

  // --------------------------------------------------------------------------
  // 3. SHARED CONSENT HISTORY RENDERER
  // --------------------------------------------------------------------------
  renderHistoryList(records, onWithdrawCallbackExpr = "") {
    const esc = DataStore.escapeHtml;
    if (!records || !records.length) {
      return `<div class="secondary-info">No consent records captured yet.</div>`;
    }
    return records.map(c => `
      <div class="chw-list-item" style="padding-left:0; padding-right:0;">
        <div class="chw-list-main">
          <div class="chw-list-title">${esc(c.type)} &bull; <span class="chw-pill ${c.withdrawn ? 'danger' : (c.decision === 'Given' ? 'success' : 'warning')}">${c.withdrawn ? "Withdrawn" : esc(c.decision)}</span></div>
          <div class="chw-list-meta">${esc(c.purpose)} &bull; By: ${esc(c.personName)} (${esc(c.method)}) &bull; Policy ${esc(c.policyVersion)}</div>
          <div class="secondary-info">${esc(c.recordedAt)} &bull; Recorded by: ${esc(c.recordedBy)}${c.withdrawn ? ` &bull; Withdrawn: ${esc(c.withdrawnAt)}` : ""}</div>
        </div>
        ${!c.withdrawn && c.decision === "Given" ? `
          <button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="DataStore.withdrawConsent('${esc(c.id)}'); App.showToast('Withdrawn','Consent withdrawal logged.','info'); ${onWithdrawCallbackExpr}">
            Withdraw
          </button>
        ` : ""}
      </div>
    `).join("");
  },

  // --------------------------------------------------------------------------
  // 4. CONSENT MANAGEMENT PAGE (#consent — Matches Nurse Portal Layout)
  // --------------------------------------------------------------------------
  _mgmtTab: "all", // all | gps | photo | sharing | withdrawn
  _mgmtSearch: "",
  _mgmtStatus: "",

  renderManagementPage(container, tab = "") {
    if (!container) return;
    if (["all", "gps", "photo", "sharing", "withdrawn"].includes(tab)) {
      this._mgmtTab = tab;
    }

    const all = DataStore.getAllConsents();
    const esc = DataStore.escapeHtml;
    const statusLabel = (c) => c.withdrawn ? "Withdrawn" : c.decision;
    const pillClass = (c) => c.withdrawn ? "critical" : (c.decision === "Given" ? "ready" : "pending");

    const list = all.filter(c => {
      if (this._mgmtTab === "gps" && c.type !== "GPS Location Consent") return false;
      if (this._mgmtTab === "photo" && c.type !== "Photo Consent") return false;
      if (this._mgmtTab === "sharing" && (c.type === "GPS Location Consent" || c.type === "Photo Consent")) return false;
      if (this._mgmtTab === "withdrawn" && !c.withdrawn) return false;
      if (this._mgmtStatus && statusLabel(c) !== this._mgmtStatus) return false;
      if (this._mgmtSearch) {
        const q = this._mgmtSearch.toLowerCase();
        const hay = `${c.id} ${c.type} ${c.personName} ${c.patientId || ""} ${c.householdId || ""} ${c.purpose}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rows = list.length
      ? list.map(c => `
          <tr>
            <td><strong class="font-mono" style="font-size:12px;">${esc(c.id)}</strong></td>
            <td><strong>${esc(c.type)}</strong><br><span class="secondary-info">${esc(c.policyVersion)}</span></td>
            <td>
              <strong>${esc(c.personName)}</strong><br>
              <span class="secondary-info">${esc(c.relationship || "—")}${c.patientId ? ` &middot; ${esc(c.patientId)}` : ""}${c.householdId ? ` &middot; ${esc(c.householdId)}` : ""}</span>
            </td>
            <td style="max-width:220px;">${esc(c.purpose)}</td>
            <td>${esc(c.method)}</td>
            <td><span class="dash-v2-status-pill ${pillClass(c)}"><span class="dash-v2-status-dot"></span> ${esc(statusLabel(c))}</span></td>
            <td>${esc(c.recordedAt)}<br><span class="secondary-info">${esc(c.recordedBy)}</span></td>
            <td>
              <div class="chw-visit-actions">
                <button type="button" class="dash-v2-btn-white" onclick="Consent.viewConsentDetails('${esc(c.id)}')">View</button>
                ${!c.withdrawn && c.decision === "Given" ? `
                  <button type="button" class="btn btn-secondary" style="padding:4px 9px; height:28px; font-size:11.5px;" onclick="DataStore.withdrawConsent('${esc(c.id)}'); App.showToast('Withdrawn','Consent withdrawal logged.','info'); Consent.renderManagementPage(document.getElementById('mainContent'));">Withdraw</button>
                ` : ""}
              </div>
            </td>
          </tr>
        `).join("")
      : `<tr><td colspan="8"><div class="chw-empty-state"><i data-lucide="shield-check"></i><strong>No consent records found</strong><span>Try changing filters or record a new consent.</span></div></td></tr>`;

    const mobileCards = list.length
      ? list.map(c => `
          <div class="chw-hh-card">
            <div class="chw-hh-card-head">
              <div><strong>${esc(c.type)}</strong><div class="secondary-info font-mono">${esc(c.id)} &middot; ${esc(c.personName)}</div></div>
              <span class="dash-v2-status-pill ${pillClass(c)}"><span class="dash-v2-status-dot"></span> ${esc(statusLabel(c))}</span>
            </div>
            <div class="chw-hh-card-meta">
              <div style="grid-column:1 / -1;"><strong>Purpose:</strong> ${esc(c.purpose)}</div>
              <div><strong>Method:</strong> ${esc(c.method)}</div>
              <div><strong>Date:</strong> ${esc(c.recordedAt)}</div>
            </div>
            <div class="chw-visit-actions">
              <button type="button" class="dash-v2-btn-white" onclick="Consent.viewConsentDetails('${esc(c.id)}')">View Details</button>
              ${!c.withdrawn && c.decision === "Given" ? `
                <button type="button" class="btn btn-secondary" style="padding:4px 10px; height:28px; font-size:11.5px;" onclick="DataStore.withdrawConsent('${esc(c.id)}'); App.showToast('Withdrawn','Consent withdrawal logged.','info'); Consent.renderManagementPage(document.getElementById('mainContent'));">Withdraw</button>
              ` : ""}
            </div>
          </div>
        `).join("")
      : `<div class="chw-hh-card chw-empty-state"><strong>No consent records found</strong></div>`;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <h1 class="page-heading">Consent Management</h1>
            <p class="body-text">Manage patient &amp; household permissions for GPS location, photographs, and data sharing.</p>
          </div>
          <button type="button" class="btn btn-primary" onclick="Consent.openRecordConsentModal()" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="plus" style="width:14px; height:14px;"></i>
            <span>Record Consent</span>
          </button>
        </div>

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._mgmtTab === 'all' ? 'active' : ''}" onclick="window.location.hash='#consent/all'">All Consents (${all.length})</button>
          <button type="button" class="chw-tab-btn ${this._mgmtTab === 'gps' ? 'active' : ''}" onclick="window.location.hash='#consent/gps'">GPS Location</button>
          <button type="button" class="chw-tab-btn ${this._mgmtTab === 'photo' ? 'active' : ''}" onclick="window.location.hash='#consent/photo'">Photographs</button>
          <button type="button" class="chw-tab-btn ${this._mgmtTab === 'sharing' ? 'active' : ''}" onclick="window.location.hash='#consent/sharing'">Data Sharing &amp; Care</button>
          <button type="button" class="chw-tab-btn ${this._mgmtTab === 'withdrawn' ? 'active' : ''}" onclick="window.location.hash='#consent/withdrawn'">Withdrawn</button>
        </div>

        <div class="chw-filter-bar" style="grid-template-columns: 1.6fr 1fr;">
          <input type="text" id="cmSearchInput" placeholder="Search by ID, patient, household, person or purpose..." value="${esc(this._mgmtSearch)}">
          <select id="cmStatusFilter">
            <option value="">All Statuses</option>
            <option value="Given" ${this._mgmtStatus === "Given" ? "selected" : ""}>Given</option>
            <option value="Declined" ${this._mgmtStatus === "Declined" ? "selected" : ""}>Declined</option>
            <option value="Withdrawn" ${this._mgmtStatus === "Withdrawn" ? "selected" : ""}>Withdrawn</option>
          </select>
        </div>

        <div class="chw-table-wrap">
          <table class="chw-table">
            <thead>
              <tr>
                <th>Consent ID</th>
                <th>Type</th>
                <th>Person / Linked Record</th>
                <th>Purpose</th>
                <th>Method</th>
                <th>Status</th>
                <th>Recorded</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>

        <div class="chw-mobile-cards">${mobileCards}</div>
      </div>
    `;

    document.getElementById("cmSearchInput")?.addEventListener("input", (e) => {
      this._mgmtSearch = e.target.value;
      this.renderManagementPage(container, this._mgmtTab);
    });
    document.getElementById("cmStatusFilter")?.addEventListener("change", (e) => {
      this._mgmtStatus = e.target.value;
      this.renderManagementPage(container, this._mgmtTab);
    });
    if (window.lucide) lucide.createIcons();
  },

  openRecordConsentModal() {
    const patients = DataStore.getAssignedPatients();
    const households = DataStore.getHouseholds();
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Record Consent",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="rcType">Consent Type *</label>
          <select id="rcType">
            <option>GPS Location Consent</option>
            <option>Photo Consent</option>
            <option>Referral Data Sharing</option>
            <option>Care Program Participation</option>
          </select>
        </div>
        <div class="chw-form-field">
          <label for="rcDecision">Decision *</label>
          <select id="rcDecision">
            <option value="">Select decision...</option>
            <option value="Given">Given</option>
            <option value="Declined">Declined</option>
          </select>
        </div>
        <div class="chw-form-field">
          <label for="rcPatient">Patient (optional)</label>
          <select id="rcPatient">
            <option value="">None / Household only</option>
            ${patients.map(p => `<option value="${esc(p.id)}">${esc(p.fullName)} (${esc(p.id)})</option>`).join("")}
          </select>
        </div>
        <div class="chw-form-field">
          <label for="rcHousehold">Household (optional)</label>
          <select id="rcHousehold">
            <option value="">None</option>
            ${households.map(h => `<option value="${esc(h.id)}">${esc(h.headName)} Family (${esc(h.id)})</option>`).join("")}
          </select>
        </div>
        <div class="chw-form-field">
          <label for="rcPerson">Person Giving Consent *</label>
          <input type="text" id="rcPerson" placeholder="Full name">
        </div>
        <div class="chw-form-field">
          <label for="rcMethod">Consent Method</label>
          <select id="rcMethod"><option>Verbal Confirmed</option><option>Signed Form</option><option>Digital Confirmation</option><option>Guardian Confirmed</option></select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="rcPurpose">Purpose *</label>
          <input type="text" id="rcPurpose" placeholder="Why is this consent requested?">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Consent.submitNewConsent()">Save Consent</button>
      `
    );
  },

  submitNewConsent() {
    const decision = document.getElementById("rcDecision")?.value || "";
    const personName = (document.getElementById("rcPerson")?.value || "").trim();
    const purpose = (document.getElementById("rcPurpose")?.value || "").trim();
    if (!decision || !personName || !purpose) {
      App.showToast("Missing Fields", "Decision, person name, and purpose are required.", "warning");
      return;
    }
    const patientId = document.getElementById("rcPatient")?.value || "";
    const householdId = document.getElementById("rcHousehold")?.value || "";
    DataStore.recordConsent({
      type: document.getElementById("rcType")?.value || "GPS Location Consent",
      purpose,
      patientId,
      householdId,
      personName,
      relationship: "Self / Representative",
      method: document.getElementById("rcMethod")?.value || "Verbal Confirmed",
      decision,
      policyVersion: this.POLICY_VERSION
    });
    App.closeModal();
    App.showToast("Consent Saved", `Recorded as ${decision}.`, "success");
    this.renderManagementPage(document.getElementById("mainContent"), this._mgmtTab);
  },

  viewConsentDetails(id) {
    const c = DataStore.getAllConsents().find(x => x.id === id);
    if (!c) return;
    const esc = DataStore.escapeHtml;
    const st = c.withdrawn ? "Withdrawn" : c.decision;
    App.openModal(
      `Consent Record — ${c.id}`,
      `
      <div class="chw-form-grid" style="font-size:12.5px;">
        <div><div class="secondary-info">Consent Type</div><strong>${esc(c.type)}</strong></div>
        <div><div class="secondary-info">Status</div><strong>${esc(st)}</strong></div>
        <div><div class="secondary-info">Person</div><strong>${esc(c.personName)} (${esc(c.relationship || "—")})</strong></div>
        <div><div class="secondary-info">Method &amp; Policy</div><strong>${esc(c.method)} &middot; ${esc(c.policyVersion)}</strong></div>
        <div style="grid-column:1 / -1;"><div class="secondary-info">Purpose</div><div>${esc(c.purpose)}</div></div>
        <div><div class="secondary-info">Linked Patient</div><strong class="font-mono">${esc(c.patientId || "—")}</strong></div>
        <div><div class="secondary-info">Linked Household</div><strong class="font-mono">${esc(c.householdId || "—")}</strong></div>
        <div><div class="secondary-info">Recorded By</div><div>${esc(c.recordedBy)}</div></div>
        <div><div class="secondary-info">Recorded At</div><div>${esc(c.recordedAt)}</div></div>
        ${c.withdrawn ? `<div style="grid-column:1 / -1;"><div class="secondary-info">Withdrawn At</div><strong>${esc(c.withdrawnAt)}</strong></div>` : ""}
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        ${!c.withdrawn && c.decision === "Given" ? `<button type="button" class="btn btn-danger" onclick="DataStore.withdrawConsent('${esc(c.id)}'); App.closeModal(); App.showToast('Withdrawn','Consent withdrawal logged.','info'); Consent.renderManagementPage(document.getElementById('mainContent'));">Withdraw Consent</button>` : ""}
      `
    );
  }
};

window.Consent = Consent;
