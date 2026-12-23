/**
 * PATIENTS.JS — MODULE 04 (PATIENT REGISTRATION) & MODULE 05 (PATIENT SEARCH)
 * Task IDs: CHW-P1-004 & CHW-P1-005
 *
 * NOTE: Central registry lookup, ID generation, and Identity Steward escalation
 * are simulated client-side for Phase 1 demo mode.
 */

const Patients = {
  DRAFT_KEY: "medora_chw_patient_draft_v1",

  _filters: {
    search: "",
    household: "",
    area: "",
    sync: ""
  },
  _wizard: null,
  _searchLoading: false,
  _detailTab: "overview",

  _syncPillClass(status) {
    if (status === "Synced") return "success";
    if (status === "Pending Sync") return "warning";
    if (status === "Sync Failed" || status === "Conflict") return "danger";
    return "neutral";
  },

  _formatHouseholdAddress(hh) {
    if (!hh || !hh.address) return "";
    const a = hh.address;
    return [a.houseNo ? `House ${a.houseNo}` : "", a.street, a.village, a.district, a.state]
      .filter(Boolean).join(", ") + (a.pin ? ` - ${a.pin}` : "");
  },

  _isMinor(dobOrAge) {
    const s = String(dobOrAge || "").trim();
    if (!s) return false;
    const ageNum = parseInt(s, 10);
    if (/^\d{1,2}\s*(yr|yrs|year|years)?$/i.test(s) && !isNaN(ageNum)) {
      return ageNum < 18;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const dob = new Date(s);
      if (isNaN(dob.getTime())) return false;
      const age = (Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return age < 18;
    }
    return false;
  },

  // --------------------------------------------------------------------------
  // 1. PATIENT LIST + INTEGRATED PATIENT SEARCH (CHW-P1-005)
  // --------------------------------------------------------------------------
  renderList(container) {
    if (!container) return;
    const assigned = DataStore.getAssignedPatients();
    const households = DataStore.getHouseholds();
    const areas = DataStore.getUniqueAreas();
    const offline = DataStore.isEffectivelyOffline();
    const f = this._filters;
    const esc = DataStore.escapeHtml;

    const filtered = assigned.filter(p => {
      if (f.household && p.householdId !== f.household) return false;
      if (f.area && p.area !== f.area) return false;
      if (f.sync && p.syncStatus !== f.sync) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        const hay = `${p.id} ${p.tempRef || ""} ${p.fullName} ${p.mobile || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // If user typed a search query, also show unlinked central registry matches (online only)
    let registryMatches = [];
    if (f.search.trim().length >= 2 && !offline) {
      const assignedIds = new Set(assigned.map(p => p.id));
      registryMatches = DataStore.searchCentralRegistry(f.search)
        .filter(r => !assignedIds.has(r.patient.id));
    }

    const hhName = (id) => {
      const h = households.find(x => x.id === id);
      return h ? `${h.headName} (${h.id})` : (id || "—");
    };

    const rowsHtml = filtered.length
      ? filtered.map(p => `
          <tr>
            <td><strong class="font-mono" style="font-size:12px;">${esc(p.id)}</strong></td>
            <td><strong>${esc(p.fullName)}</strong></td>
            <td>${esc(p.dobOrAge)} / ${esc(p.gender)}</td>
            <td>${esc(p.mobile || "—")}</td>
            <td>${esc(hhName(p.householdId))}</td>
            <td>${esc(p.area || "—")}</td>
            <td><span class="chw-pill ${this._syncPillClass(p.syncStatus)}">${esc(p.syncStatus)}</span></td>
            <td>
              <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#patients/view/${esc(p.id)}'">
                View Details
              </button>
            </td>
          </tr>
        `).join("")
      : `
          <tr>
            <td colspan="8">
              <div class="chw-empty-state">
                <i data-lucide="users"></i>
                <strong>No patients found</strong>
                <span>${f.search ? "Try another Medora ID, mobile number, or name." : "Register a new patient to get started."}</span>
              </div>
            </td>
          </tr>
        `;

    const mobileCardsHtml = filtered.length
      ? filtered.map(p => `
          <div class="chw-hh-card">
            <div class="chw-hh-card-head">
              <div>
                <div style="font-size:14px; font-weight:700;">${esc(p.fullName)}</div>
                <div class="font-mono" style="font-size:11.5px; color:var(--text-secondary);">${esc(p.id)}</div>
              </div>
              <span class="chw-pill ${this._syncPillClass(p.syncStatus)}">${esc(p.syncStatus)}</span>
            </div>
            <div class="chw-hh-card-meta">
              <div><strong>Age/Gender:</strong> ${esc(p.dobOrAge)} / ${esc(p.gender)}</div>
              <div><strong>Mobile:</strong> ${esc(p.mobile || "—")}</div>
              <div><strong>Area:</strong> ${esc(p.area || "—")}</div>
              <div><strong>Household:</strong> ${esc(p.householdId || "—")}</div>
            </div>
            <button type="button" class="btn btn-secondary" style="width:100%; height:38px;" onclick="window.location.hash='#patients/view/${esc(p.id)}'">
              View Details
            </button>
          </div>
        `).join("")
      : `<div class="chw-hh-card chw-empty-state"><i data-lucide="users"></i><strong>No patients found</strong></div>`;

    const registryHtml = registryMatches.length ? `
      <div class="chw-section-card" style="margin-top:16px;">
        <div class="chw-section-head">
          <div class="chw-section-title">
            <i data-lucide="database"></i>
            <span>Central Registry Matches (${registryMatches.length})</span>
          </div>
          <span class="chw-demo-tag">Simulated Registry</span>
        </div>
        ${registryMatches.map(r => {
          const p = r.patient;
          return `
            <div class="chw-list-item">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(p.fullName)} &bull; <span class="font-mono" style="font-size:12px;">${esc(p.id)}</span></div>
                <div class="chw-list-meta">
                  ${esc(p.dobOrAge)} / ${esc(p.gender)} &bull; Mobile: ${esc(DataStore.maskMobile(p.mobile))} &bull; Area: ${esc(p.area || "—")}
                </div>
              </div>
              <div class="chw-list-side">
                ${r.canLink
                  ? `<button type="button" class="btn btn-primary" style="padding:5px 10px; font-size:11.5px;" onclick="Patients.openLinkToHouseholdModal('${esc(p.id)}')">Link to Household</button>`
                  : `<span class="chw-pill neutral">Restricted</span>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    ` : "";

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <h1 class="page-heading">Patients</h1>
            <p class="body-text">Search central registry or manage your assigned patients.</p>
          </div>
          <button type="button" class="btn btn-primary" onclick="Patients.startNewRegistration()" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="user-plus" style="width:15px; height:15px;"></i>
            <span>Register Patient</span>
          </button>
        </div>

        ${offline ? `
          <div class="alert-box warning" style="margin-bottom:12px;">
            <i data-lucide="wifi-off"></i>
            <span><strong>Offline Search:</strong> Results are limited to your saved assigned patients. Central registry search will resume when online.</span>
          </div>
        ` : ""}

        <div class="chw-filter-bar">
          <div class="chw-search-wrap">
            <input type="text" id="ptSearchInput" placeholder="Search by Medora ID, mobile or name..." value="${esc(f.search)}">
            ${f.search ? `<button type="button" class="chw-search-clear" id="ptClearSearchBtn" title="Clear search" aria-label="Clear search"><i data-lucide="x" style="width:14px; height:14px;"></i></button>` : ""}
          </div>
          <select id="ptHhFilter">
            <option value="">All Households</option>
            ${households.map(h => `<option value="${esc(h.id)}" ${f.household === h.id ? "selected" : ""}>${esc(h.headName)} (${esc(h.id)})</option>`).join("")}
          </select>
          <select id="ptAreaFilter">
            <option value="">All Areas</option>
            ${areas.map(a => `<option value="${esc(a)}" ${f.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}
          </select>
          <select id="ptSyncFilter">
            <option value="">All Sync Statuses</option>
            <option value="Synced" ${f.sync === "Synced" ? "selected" : ""}>Synced</option>
            <option value="Pending Sync" ${f.sync === "Pending Sync" ? "selected" : ""}>Pending Sync</option>
            <option value="Conflict" ${f.sync === "Conflict" ? "selected" : ""}>Conflict</option>
          </select>
        </div>

        ${f.search && filtered.length > 1 ? `
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:10px;">
            Showing <strong>${filtered.length}</strong> matching assigned patients.
          </div>
        ` : ""}

        <div class="chw-table-wrap">
          <table class="chw-table">
            <thead>
              <tr>
                <th>Medora ID</th>
                <th>Patient Name</th>
                <th>Age / Gender</th>
                <th>Mobile Number</th>
                <th>Household</th>
                <th>Area</th>
                <th>Sync Status</th>
                <th>View Details</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>

        <div class="chw-mobile-cards">${mobileCardsHtml}</div>
        ${registryHtml}
      </div>
    `;

    document.getElementById("ptSearchInput")?.addEventListener("input", (e) => {
      this._filters.search = e.target.value;
      this.renderList(container);
    });
    document.getElementById("ptClearSearchBtn")?.addEventListener("click", () => {
      this._filters.search = "";
      this.renderList(container);
    });
    document.getElementById("ptHhFilter")?.addEventListener("change", (e) => {
      this._filters.household = e.target.value;
      this.renderList(container);
    });
    document.getElementById("ptAreaFilter")?.addEventListener("change", (e) => {
      this._filters.area = e.target.value;
      this.renderList(container);
    });
    document.getElementById("ptSyncFilter")?.addEventListener("change", (e) => {
      this._filters.sync = e.target.value;
      this.renderList(container);
    });

    if (window.lucide) lucide.createIcons();
  },

  // --------------------------------------------------------------------------
  // 2. 4-STEP PATIENT REGISTRATION FLOW (CHW-P1-004)
  // --------------------------------------------------------------------------
  _saveDraft() {
    try {
      sessionStorage.setItem(this.DRAFT_KEY, JSON.stringify(this._wizard));
    } catch (e) {
      // ignore
    }
  },

  _loadDraft() {
    try {
      const raw = sessionStorage.getItem(this.DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  _clearDraft() {
    this._wizard = null;
    try { sessionStorage.removeItem(this.DRAFT_KEY); } catch (e) {}
  },

  startNewRegistration(prefill = null) {
    this.openNewRegistrationModal(prefill);
  },

  _dobMode: "dob",

  _calcAgeFromDob(dobStr) {
    if (!dobStr) return "";
    const d = new Date(dobStr);
    if (isNaN(d.getTime())) return "";
    const diff = Date.now() - d.getTime();
    const age = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
    return age >= 0 && age <= 130 ? `${age} yrs` : "";
  },

  openNewRegistrationModal(prefill = null) {
    document.getElementById("chwIntakeBackdrop")?.remove();
    const prof = DataStore.getProfile();
    const offline = DataStore.isEffectivelyOffline();
    const nextId = offline ? DataStore.generateTempPatientRef() : DataStore.generatePermanentPatientId();
    const healthId = "MID-" + nextId.replace(/^(MED-PT-|TMP-PT-)/, "");
    const households = DataStore.getHouseholds();
    const esc = DataStore.escapeHtml;

    const fullParts = String(prefill?.fullName || "").trim().split(/\s+/);
    const firstName = fullParts[0] || "";
    const lastName = fullParts.slice(1).join(" ") || "";
    const selHh = prefill?.householdId ? DataStore.getHouseholdById(prefill.householdId) : null;
    const defaultAddr = selHh ? this._formatHouseholdAddress(selHh) : "";

    this._dobMode = "dob";
    const overlay = document.createElement("div");
    overlay.id = "chwIntakeBackdrop";
    overlay.className = "chw-intake-backdrop";
    overlay.innerHTML = `
      <div class="chw-intake-modal" role="dialog" aria-modal="true" aria-labelledby="chwIntakeTitle">
        <div class="chw-intake-header">
          <h3 id="chwIntakeTitle">New Patient Intake &amp; Master Registration</h3>
          <button type="button" class="btn-icon" onclick="Patients.closeNewRegistrationModal()" aria-label="Close"><i data-lucide="x"></i></button>
        </div>

        <div class="chw-intake-body">
          <!-- Auto-allocated Identifiers Banner -->
          <div class="chw-intake-id-box">
            <div>
              <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#6B7280; margin-bottom:3px;">
                System Generated Identifiers (${esc(prof.facility)})
              </div>
              <div style="font-size:13px; color:#111827;">
                <strong>Medora ID:</strong> <span class="font-mono">${esc(nextId)}</span>
                &nbsp;|&nbsp;
                <strong>Health ID:</strong> <span class="font-mono">${esc(healthId)}</span>
              </div>
            </div>
            <span class="chw-soft-tag">${offline ? "Offline Temp Ref" : "Dual Identifiers Auto-Allocated"}</span>
          </div>

          <!-- Registration Category -->
          <div class="chw-intake-cat-box">
            <div style="font-size:12px; font-weight:700; color:#111827;">Registration Category</div>
            <div class="chw-intake-radios">
              <label><input type="radio" name="inCat" value="Standard Patient" checked> Standard Patient</label>
              <label><input type="radio" name="inCat" value="No Phone"> No Phone</label>
              <label><input type="radio" name="inCat" value="Emergency Rapid Triage"> Emergency Rapid Triage</label>
              <label><input type="radio" name="inCat" value="Care Program Intake"> Care Program Intake</label>
            </div>
          </div>

          <!-- 1. Personal & Contact Information -->
          <div class="chw-intake-section">
            <div class="chw-intake-section-title"><i data-lucide="user"></i><span>1. Personal &amp; Contact Information</span></div>
            <div class="chw-intake-grid-3" style="margin-bottom:12px;">
              <div class="chw-form-field">
                <label for="inFirst">First Name *</label>
                <input type="text" id="inFirst" value="${esc(firstName)}" placeholder="e.g. Ramesh">
              </div>
              <div class="chw-form-field">
                <label for="inLast">Last Name *</label>
                <input type="text" id="inLast" value="${esc(lastName)}" placeholder="e.g. Patel">
              </div>
              <div class="chw-form-field">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <label style="margin:0;">Age / Date of Birth *</label>
                  <div class="chw-dob-toggle">
                    <button type="button" id="inModeDob" class="active">Date of Birth</button>
                    <button type="button" id="inModeAge">Age</button>
                  </div>
                </div>
                <div style="display:flex; gap:8px; align-items:center;">
                  <input type="date" id="inDob" value="1988-06-15" style="flex:1; min-width:0;">
                  <input type="number" id="inAge" min="0" max="125" placeholder="Years" style="flex:1; min-width:0; display:none;">
                  <span class="chw-age-pill" id="inAgePill">Age: 38 yrs</span>
                </div>
              </div>
            </div>

            <div class="chw-intake-grid-3" style="margin-bottom:12px;">
              <div class="chw-form-field">
                <label for="inGender">Gender *</label>
                <select id="inGender">
                  ${["Male", "Female", "Other"].map(g => `<option value="${g}" ${(prefill?.gender || "Male") === g ? "selected" : ""}>${g}</option>`).join("")}
                </select>
              </div>
              <div class="chw-form-field">
                <label for="inMobile">Mobile Phone Number *</label>
                <input type="tel" id="inMobile" value="${esc(prefill?.mobile || "")}" placeholder="10-digit mobile number">
              </div>
              <div class="chw-form-field">
                <label for="inEmail">Email Address</label>
                <input type="email" id="inEmail" placeholder="patient@example.com">
              </div>
            </div>

            <div class="chw-intake-grid-2" style="margin-bottom:12px;">
              <div class="chw-form-field">
                <label for="inHousehold">Link to Registered Household *</label>
                <select id="inHousehold">
                  <option value="">Select household...</option>
                  ${households.map(h => `<option value="${esc(h.id)}" ${prefill?.householdId === h.id ? "selected" : ""}>${esc(h.headName)} Family (${esc(h.id)})</option>`).join("")}
                </select>
              </div>
              <div class="chw-form-field">
                <label for="inRel">Relationship with Family Head</label>
                <select id="inRel">
                  ${["Self (Family Head)", "Spouse", "Son", "Daughter", "Child", "Parent", "Sibling", "Other"].map(r => `<option value="${r}" ${(prefill?.relationship || "Other") === r ? "selected" : ""}>${r}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="chw-form-field">
              <label for="inAddr">Residential Address</label>
              <input type="text" id="inAddr" value="${esc(defaultAddr)}" placeholder="Residential house address / street name">
            </div>
          </div>

          <!-- 2. Identity Verification -->
          <div class="chw-intake-section">
            <div class="chw-intake-section-title"><i data-lucide="id-card"></i><span>2. Identity Verification &amp; National ID</span></div>
            <div class="chw-intake-grid-2" style="align-items:center; margin-bottom:12px;">
              <div class="chw-form-field">
                <label for="inNatId">National ID Number (Optional)</label>
                <input type="text" id="inNatId" placeholder="e.g. ID-719284019-2">
                <span class="secondary-info">National Identity Register checksum lookup protocol (simulated).</span>
              </div>
              <label class="checkbox-label" style="margin-top:8px;">
                <input type="checkbox" id="inSimVerify" checked>
                <span><strong>Simulate Live Identity Verification</strong><br><span class="secondary-info">Verifies ID checksum on registration.</span></span>
              </label>
            </div>
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#FAFAFA;">
              <div style="font-size:12.5px; font-weight:600; color:#111827; margin-bottom:2px;">Upload Identity Document</div>
              <div class="secondary-info" style="margin-bottom:10px;">JPG, JPEG, PNG, PDF &middot; max 5 MB. Uploading does not automatically verify identity.</div>
              <div class="chw-intake-grid-2">
                <div class="chw-upload-card">
                  <div class="chw-upload-card-head"><span>ID Document — Front Side</span><span class="chw-pill neutral" id="inFrontStatus">Not Uploaded</span></div>
                  <label class="btn btn-secondary" style="height:32px; font-size:11.5px;">
                    <i data-lucide="upload" style="width:13px; height:13px;"></i> Upload File
                    <input type="file" id="inFrontFile" accept="image/*,.pdf" style="display:none;">
                  </label>
                </div>
                <div class="chw-upload-card">
                  <div class="chw-upload-card-head"><span>ID Document — Back Side <span class="secondary-info">(Optional)</span></span><span class="chw-pill neutral" id="inBackStatus">Not Uploaded</span></div>
                  <label class="btn btn-secondary" style="height:32px; font-size:11.5px;">
                    <i data-lucide="upload" style="width:13px; height:13px;"></i> Upload File
                    <input type="file" id="inBackFile" accept="image/*,.pdf" style="display:none;">
                  </label>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. Emergency Contact Information -->
          <div class="chw-intake-section">
            <div class="chw-intake-section-title"><i data-lucide="phone"></i><span>3. Emergency Contact Information</span></div>
            <div class="chw-intake-grid-3">
              <div class="chw-form-field">
                <label for="inEcName">Emergency Contact Name *</label>
                <input type="text" id="inEcName" placeholder="Full name of emergency contact">
              </div>
              <div class="chw-form-field">
                <label for="inEcRel">Relationship *</label>
                <input type="text" id="inEcRel" placeholder="e.g. Spouse / Mother / Brother">
              </div>
              <div class="chw-form-field">
                <label for="inEcPhone">Emergency Contact Phone *</label>
                <input type="tel" id="inEcPhone" placeholder="Emergency contact phone number">
              </div>
            </div>
            <label class="chw-check-bar">
              <input type="checkbox" id="inMinorCheck">
              <span>Patient is a minor (&lt;18y) or requires a designated legal guardian</span>
            </label>
            <div id="inGuardianWrap" class="chw-form-field hidden" style="margin-top:10px;">
              <label for="inGuardian">Guardian Full Name, Relationship &amp; Phone *</label>
              <input type="text" id="inGuardian" placeholder="e.g. Sunita Rao (Mother) — 9812445566">
            </div>
          </div>

          <!-- 4. Consent Documentation -->
          <div class="chw-intake-section">
            <div class="chw-intake-section-title"><i data-lucide="check"></i><span>4. Registration Consent Documentation</span></div>
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:14px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
                <div>
                  <div style="font-size:13px; font-weight:700; color:#111827;">Patient Registration &amp; Data Sharing Consent</div>
                  <div class="secondary-info">Confirm verbal or signed consent before completing registration.</div>
                </div>
                <span class="chw-pending-tag" id="inConsentTag">Pending Consent</span>
              </div>
              <label class="checkbox-label" style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:6px; background:#F9FAFB;">
                <input type="checkbox" id="inConsentCheck">
                <span>Consent obtained according to Medora policy (verbal, digital, or signed form).</span>
              </label>
            </div>
          </div>
        </div>

        <div class="chw-intake-footer">
          <button type="button" class="btn btn-secondary" onclick="Patients.closeNewRegistrationModal()">Cancel</button>
          <button type="button" class="btn btn-primary" onclick="Patients.submitNewRegistrationModal('${esc(prefill?.memberId || "")}')">
            <i data-lucide="check" style="width:14px; height:14px;"></i> Verify &amp; Complete Registration
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) this.closeNewRegistrationModal(); });

    // Toggle Date of Birth vs Age
    const dobInp = document.getElementById("inDob");
    const ageInp = document.getElementById("inAge");
    const agePill = document.getElementById("inAgePill");
    const btnDob = document.getElementById("inModeDob");
    const btnAge = document.getElementById("inModeAge");

    const updateAgePill = () => {
      if (this._dobMode === "dob") {
        const a = this._calcAgeFromDob(dobInp.value);
        agePill.textContent = a ? `Age: ${a}` : "Age: —";
      } else {
        agePill.textContent = ageInp.value ? `Age: ${ageInp.value} yrs` : "Age: —";
      }
    };
    btnDob?.addEventListener("click", () => {
      this._dobMode = "dob";
      btnDob.classList.add("active"); btnAge.classList.remove("active");
      dobInp.style.display = "block"; ageInp.style.display = "none";
      updateAgePill();
    });
    btnAge?.addEventListener("click", () => {
      this._dobMode = "age";
      btnAge.classList.add("active"); btnDob.classList.remove("active");
      dobInp.style.display = "none"; ageInp.style.display = "block";
      updateAgePill();
    });
    dobInp?.addEventListener("change", updateAgePill);
    ageInp?.addEventListener("input", updateAgePill);
    updateAgePill();

    // Auto-fill address when household selected
    document.getElementById("inHousehold")?.addEventListener("change", (e) => {
      const h = DataStore.getHouseholdById(e.target.value);
      const addrEl = document.getElementById("inAddr");
      if (h && addrEl) addrEl.value = this._formatHouseholdAddress(h);
    });

    // Upload status badges
    document.getElementById("inFrontFile")?.addEventListener("change", (e) => {
      const s = document.getElementById("inFrontStatus");
      if (s && e.target.files?.[0]) { s.textContent = e.target.files[0].name; s.className = "chw-soft-tag"; }
    });
    document.getElementById("inBackFile")?.addEventListener("change", (e) => {
      const s = document.getElementById("inBackStatus");
      if (s && e.target.files?.[0]) { s.textContent = e.target.files[0].name; s.className = "chw-soft-tag"; }
    });

    // Minor checkbox toggle
    document.getElementById("inMinorCheck")?.addEventListener("change", (e) => {
      document.getElementById("inGuardianWrap")?.classList.toggle("hidden", !e.target.checked);
    });

    // Consent pill toggle
    document.getElementById("inConsentCheck")?.addEventListener("change", (e) => {
      const tag = document.getElementById("inConsentTag");
      if (!tag) return;
      tag.textContent = e.target.checked ? "Consent Recorded" : "Pending Consent";
      tag.className = e.target.checked ? "chw-soft-tag" : "chw-pending-tag";
    });

    if (window.lucide) lucide.createIcons();
  },

  closeNewRegistrationModal() {
    document.getElementById("chwIntakeBackdrop")?.remove();
  },

  submitNewRegistrationModal(prefillMemberId = "") {
    const val = (id) => (document.getElementById(id)?.value || "").trim();
    const first = val("inFirst");
    const last = val("inLast");
    const fullName = `${first} ${last}`.trim();
    const mobile = val("inMobile").replace(/[\s\-()]/g, "").replace(/^\+91/, "");
    const hhId = val("inHousehold");
    const ecName = val("inEcName");
    const ecPhone = val("inEcPhone");
    const ecRel = val("inEcRel");
    const isMinor = !!document.getElementById("inMinorCheck")?.checked;
    const guardian = val("inGuardian");
    const consent = !!document.getElementById("inConsentCheck")?.checked;

    const dobOrAge = this._dobMode === "dob"
      ? (this._calcAgeFromDob(val("inDob")) || val("inDob"))
      : (val("inAge") ? `${val("inAge")} yrs` : "");

    if (!first || !last) { App.showToast("Name Required", "Enter first and last name.", "warning"); return; }
    if (!dobOrAge) { App.showToast("Age / DOB Required", "Enter date of birth or age.", "warning"); return; }
    if (!Auth.isValidMobile(mobile)) { App.showToast("Invalid Mobile", "Enter a valid 10-digit mobile number.", "warning"); return; }
    if (!ecName || !ecPhone) { App.showToast("Emergency Contact Required", "Enter emergency contact name and phone.", "warning"); return; }
    if (isMinor && !guardian) { App.showToast("Guardian Required", "Enter guardian details for minor patient.", "warning"); return; }
    if (!consent) { App.showToast("Consent Required", "Confirm registration consent before saving.", "warning"); return; }

    const hh = hhId ? DataStore.getHouseholdById(hhId) : null;
    const saved = DataStore.savePatient({
      fullName,
      dobOrAge,
      gender: val("inGender") || "Male",
      mobile,
      altContact: "",
      nationalId: val("inNatId"),
      emergencyContact: `${ecName} (${ecRel ? ecRel + ", " : ""}${ecPhone})`,
      guardianDetails: isMinor ? guardian : "",
      householdId: hhId,
      memberId: prefillMemberId,
      relationship: val("inRel") || "Other",
      differentAddress: false,
      residentialAddress: val("inAddr") || (hh ? this._formatHouseholdAddress(hh) : ""),
      area: hh?.address?.village || "",
      consentCaptured: true
    }, false);

    this.closeNewRegistrationModal();
    if (window.App) App.updateSyncUI();
    if (saved) {
      App.showToast("Patient Registered", `${saved.fullName} (${saved.id}) saved successfully.`, "success");
      window.location.hash = `#patients/view/${saved.id}`;
    }
  },

  startFromHouseholdMember(householdId, memberId) {
    const hh = DataStore.getHouseholdById(householdId);
    const mem = hh?.members?.find(m => m.id === memberId);
    if (!hh || !mem) return;
    this.startNewRegistration({
      fullName: mem.fullName,
      dobOrAge: mem.dobOrAge || "",
      gender: mem.gender || "Female",
      mobile: mem.mobile || hh.mobile || "",
      householdId: hh.id,
      memberId: mem.id,
      relationship: mem.relationship || "Other",
      area: hh.address?.village || ""
    });
  },

  renderForm(container, editId = null) {
    if (!container) return;
    if (editId) {
      const existing = DataStore.getPatientById(editId);
      if (!existing) {
        container.innerHTML = `<div class="chw-empty-state"><strong>Patient not found</strong><button class="btn btn-secondary" onclick="window.location.hash='#patients'">Back to Patients</button></div>`;
        return;
      }
      if (!this._wizard || !this._wizard.isEdit || this._wizard.data.id !== existing.id) {
        this._wizard = {
          isEdit: true,
          step: 2,
          searchQuery: "",
          searchResults: [],
          searchDone: true,
          data: JSON.parse(JSON.stringify(existing))
        };
      }
    } else if (!this._wizard || this._wizard.isEdit) {
      const saved = this._loadDraft();
      if (saved && !saved.isEdit) {
        this._wizard = saved;
      } else {
        this.startNewRegistration();
        return;
      }
    }

    const w = this._wizard;
    const d = w.data;
    const esc = DataStore.escapeHtml;
    const offline = DataStore.isEffectivelyOffline();
    const households = DataStore.getHouseholds();
    const prof = DataStore.getProfile();

    let stepHtml = "";
    if (w.step === 1) {
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 1 — Find Existing Patient</h2>
        <p class="body-text" style="margin-bottom:14px;">Search the central registry first to prevent duplicate registrations.</p>
        ${offline ? `<div class="alert-box warning" style="margin-bottom:12px;"><i data-lucide="wifi-off"></i><span>Offline mode: searching cached assigned patients only. Full check will run during sync.</span></div>` : ""}

        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
          <input type="text" id="wizFindInput" class="chw-input no-icon" style="flex:1; min-width:220px;" placeholder="Enter Medora ID, mobile number or patient name" value="${esc(w.searchQuery)}">
          <button type="button" class="btn btn-primary" id="wizFindBtn">Search Registry</button>
        </div>

        <div id="wizFindResults">
          ${w.searchDone ? (
            w.searchResults.length ? `
              <div style="margin-bottom:10px; font-size:12.5px; color:var(--text-secondary);">
                Found <strong>${w.searchResults.length}</strong> potential match(es). Link if same person, or register new.
              </div>
              <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
                ${w.searchResults.map(r => {
                  const p = r.patient;
                  return `
                    <div class="chw-member-row">
                      <div>
                        <div style="font-weight:600; font-size:13.5px;">${esc(p.fullName)} &bull; <span class="font-mono" style="font-size:12px;">${esc(p.id)}</span></div>
                        <div class="chw-list-meta">
                          ${esc(p.dobOrAge)} / ${esc(p.gender)} &bull; Mobile: ${esc(r.isAuthorizedFull ? p.mobile : DataStore.maskMobile(p.mobile))} &bull; Area: ${esc(p.area || "—")}
                        </div>
                      </div>
                      <button type="button" class="btn btn-secondary" onclick="Patients.openLinkToHouseholdModal('${esc(p.id)}')">
                        Link Existing Patient
                      </button>
                    </div>
                  `;
                }).join("")}
              </div>
            ` : `
              <div class="alert-box success" style="margin-bottom:14px;">
                <i data-lucide="check-circle-2"></i>
                <span>No matching patient found. You can register a new patient.</span>
              </div>
            `
          ) : ""}
        </div>

        <button type="button" class="btn btn-primary" onclick="Patients.goToStep(2)">
          Register New Patient
        </button>
      `;
    } else if (w.step === 2) {
      const minor = this._isMinor(d.dobOrAge);
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 2 — Personal Information</h2>
        <p class="body-text" style="margin-bottom:14px;">Enter the patient's basic personal and emergency contact details.</p>
        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="ptFullName">Full Name *</label>
            <input type="text" id="ptFullName" value="${esc(d.fullName)}" placeholder="Full legal name" required>
          </div>
          <div class="chw-form-field">
            <label for="ptDobAge">Date of Birth or Estimated Age *</label>
            <input type="text" id="ptDobAge" value="${esc(d.dobOrAge)}" placeholder="e.g. 32 yrs or 1994-07-18" required>
          </div>
          <div class="chw-form-field">
            <label for="ptGender">Gender *</label>
            <select id="ptGender">
              ${["Female", "Male", "Other"].map(g => `<option value="${g}" ${d.gender === g ? "selected" : ""}>${g}</option>`).join("")}
            </select>
          </div>
          <div class="chw-form-field">
            <label for="ptMobile">Mobile Number *</label>
            <input type="tel" id="ptMobile" value="${esc(d.mobile)}" placeholder="10-digit mobile number" required>
          </div>
          <div class="chw-form-field">
            <label for="ptAltContact">Alternate Contact (Optional)</label>
            <input type="tel" id="ptAltContact" value="${esc(d.altContact || "")}" placeholder="Optional backup phone">
          </div>
          <div class="chw-form-field">
            <label for="ptNationalId">National ID (Optional, subject to policy)</label>
            <input type="text" id="ptNationalId" value="${esc(d.nationalId || "")}" placeholder="Optional ID number">
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="ptEmergency">Emergency Contact *</label>
            <input type="text" id="ptEmergency" value="${esc(d.emergencyContact || "")}" placeholder="Name and phone number" required>
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="ptGuardian">Guardian Details ${minor ? "(Required for Minor) *" : "(For minors where required)"}</label>
            <input type="text" id="ptGuardian" value="${esc(d.guardianDetails || "")}" placeholder="Guardian full name, relationship & phone">
          </div>
        </div>
      `;
    } else if (w.step === 3) {
      const selHh = households.find(h => h.id === d.householdId) || null;
      const members = selHh ? selHh.members : [];
      const autoAddr = selHh ? this._formatHouseholdAddress(selHh) : "";
      stepHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:2px;">Step 3 — Household &amp; Address</h2>
            <p class="body-text">Link this patient to a registered household or add a new household first.</p>
          </div>
          <button type="button" class="btn btn-secondary" onclick="Patients.jumpToRegisterHousehold()">
            + Register Household
          </button>
        </div>

        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="ptHousehold">Registered Household *</label>
            <select id="ptHousehold">
              <option value="">Select household...</option>
              ${households.map(h => `<option value="${esc(h.id)}" ${d.householdId === h.id ? "selected" : ""}>${esc(h.headName)} Family (${esc(h.id)})</option>`).join("")}
            </select>
          </div>
          <div class="chw-form-field">
            <label for="ptMemberSelect">Family Member</label>
            <select id="ptMemberSelect">
              <option value="">+ Add as New Member</option>
              ${members.map(m => `<option value="${esc(m.id)}" ${d.memberId === m.id ? "selected" : ""}>${esc(m.fullName)} (${esc(m.relationship)})${m.patientId ? " — Linked" : ""}</option>`).join("")}
            </select>
          </div>
          <div class="chw-form-field">
            <label for="ptRelationship">Relationship with Family Head *</label>
            <select id="ptRelationship">
              ${["Self (Family Head)", "Spouse", "Son", "Daughter", "Child", "Parent", "Sibling", "Other"].map(r =>
                `<option value="${r}" ${d.relationship === r ? "selected" : ""}>${r}</option>`
              ).join("")}
            </select>
          </div>
          <div class="chw-form-field">
            <label for="ptAssignedChw">Assigned CHW (Auto-filled)</label>
            <input type="text" id="ptAssignedChw" value="${esc(prof.name)} (${esc(prof.id)})" readonly>
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label class="checkbox-label">
              <input type="checkbox" id="ptDiffAddrCheck" ${d.differentAddress ? "checked" : ""}>
              <span>Patient lives at a different address than the household</span>
            </label>
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="ptAddress">Residential Address *</label>
            <input type="text" id="ptAddress" value="${esc(d.differentAddress ? d.residentialAddress : (autoAddr || d.residentialAddress))}" ${d.differentAddress ? "" : "readonly"} placeholder="Auto-filled from selected household">
          </div>
        </div>
      `;
    } else {
      const duplicates = DataStore.findPotentialPatientDuplicates(d, w.isEdit ? d.id : null);
      const selHh = households.find(h => h.id === d.householdId);
      const addrText = d.differentAddress ? d.residentialAddress : (selHh ? this._formatHouseholdAddress(selHh) : d.residentialAddress);
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 4 — Review &amp; Register</h2>
        <p class="body-text" style="margin-bottom:14px;">Review details, check duplicates, and capture consent before saving.</p>

        ${duplicates.length ? `
          <div class="alert-box warning" style="margin-bottom:12px;">
            <i data-lucide="alert-triangle"></i>
            <span>
              <strong>Potential duplicate(s) detected.</strong> A shared family mobile number does <strong>not</strong> mean patients are the same person.
              CHWs cannot merge or split records.
            </span>
          </div>
          <div style="margin-bottom:14px;">
            ${duplicates.map(m => `
              <div class="chw-dup-card">
                <strong>${esc(m.patient.fullName)}</strong> (${esc(m.patient.id)}) &bull; ${esc(m.patient.dobOrAge)} / ${esc(m.patient.gender)}<br>
                <span style="font-size:11.5px; color:#92400E;">Match: ${esc(m.reasons.join(", "))}</span>
              </div>
            `).join("")}
            <button type="button" class="btn btn-secondary" onclick="Patients.escalateToIdentitySteward()">
              Send Duplicate Case to Identity Steward
            </button>
          </div>
        ` : `
          <div class="alert-box success" style="margin-bottom:14px;">
            <i data-lucide="shield-check"></i>
            <span>Final duplicate verification passed (simulated central registry check).</span>
          </div>
        `}

        <div class="chw-form-grid" style="margin-bottom:16px;">
          <div class="chw-info-tile"><div class="label">Full Name</div><div class="value">${esc(d.fullName)}</div><div class="sub">${esc(d.dobOrAge)} &bull; ${esc(d.gender)}</div></div>
          <div class="chw-info-tile"><div class="label">Contact</div><div class="value">${esc(d.mobile)}</div><div class="sub">Emergency: ${esc(d.emergencyContact || "—")}</div></div>
          <div class="chw-info-tile"><div class="label">Household</div><div class="value">${selHh ? `${esc(selHh.headName)} (${esc(selHh.id)})` : "—"}</div><div class="sub">${esc(d.relationship)}</div></div>
          <div class="chw-info-tile"><div class="label">Address</div><div class="value" style="font-size:12.5px;">${esc(addrText || "—")}</div></div>
        </div>

        <label class="checkbox-label" style="padding:12px; border:1px solid var(--border-color); border-radius:6px; background:var(--bg-surface-secondary);">
          <input type="checkbox" id="ptConsentCheck" ${d.consentCaptured ? "checked" : ""}>
          <span>I confirm that patient identity was verified and required registration consent has been obtained according to Medora policy.</span>
        </label>

        ${offline ? `<div class="alert-box info" style="margin-top:12px;"><i data-lucide="wifi-off"></i><span>Offline registration will create a temporary reference number. Permanent Medora ID is assigned after online verification.</span></div>` : ""}
      `;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="Patients.cancelWizard()">
              <i data-lucide="arrow-left"></i><span>Back to Patients</span>
            </button>
            <h1 class="page-heading">${w.isEdit ? "Edit Patient Details" : "Register Patient"}</h1>
          </div>
        </div>

        ${w.isEdit ? "" : `
          <div class="chw-wizard-steps four">
            <div class="chw-wizard-step ${w.step === 1 ? 'active' : (w.step > 1 ? 'done' : '')}"><span class="chw-wizard-num">1</span><span>Find Existing</span></div>
            <div class="chw-wizard-step ${w.step === 2 ? 'active' : (w.step > 2 ? 'done' : '')}"><span class="chw-wizard-num">2</span><span>Personal Info</span></div>
            <div class="chw-wizard-step ${w.step === 3 ? 'active' : (w.step > 3 ? 'done' : '')}"><span class="chw-wizard-num">3</span><span>Household</span></div>
            <div class="chw-wizard-step ${w.step === 4 ? 'active' : ''}"><span class="chw-wizard-num">4</span><span>Review &amp; Save</span></div>
          </div>
        `}

        <div class="chw-settings-panel">
          ${stepHtml}
          <div class="chw-wizard-footer">
            <button type="button" class="btn btn-secondary" onclick="${w.step === 1 || (w.isEdit && w.step === 2) ? 'Patients.cancelWizard()' : 'Patients.prevStep()'}">
              ${w.step === 1 || (w.isEdit && w.step === 2) ? "Cancel" : "Previous"}
            </button>
            ${w.step === 1 ? "" : `
              <button type="button" class="btn btn-primary" onclick="Patients.nextStep()">
                ${w.step === 4 ? (w.isEdit ? "Save Changes" : "Confirm &amp; Register Patient") : "Save &amp; Continue"}
              </button>
            `}
          </div>
        </div>
      </div>
    `;

    // Bind Step 1 search
    document.getElementById("wizFindBtn")?.addEventListener("click", () => {
      const q = (document.getElementById("wizFindInput")?.value || "").trim();
      if (!q) {
        App.showToast("Enter Search Term", "Enter a Medora ID, mobile number, or patient name.", "warning");
        return;
      }
      w.searchQuery = q;
      w.searchResults = DataStore.searchCentralRegistry(q);
      w.searchDone = true;
      this._saveDraft();
      this.renderForm(container, editId);
    });

    // Bind Step 3 household change
    document.getElementById("ptHousehold")?.addEventListener("change", (e) => {
      this._readStepFields();
      w.data.householdId = e.target.value;
      w.data.memberId = "";
      const hh = DataStore.getHouseholdById(e.target.value);
      w.data.area = hh?.address?.village || "";
      if (!w.data.differentAddress) w.data.residentialAddress = this._formatHouseholdAddress(hh);
      this._saveDraft();
      this.renderForm(container, editId);
    });

    document.getElementById("ptDiffAddrCheck")?.addEventListener("change", (e) => {
      this._readStepFields();
      w.data.differentAddress = e.target.checked;
      this._saveDraft();
      this.renderForm(container, editId);
    });

    document.getElementById("ptConsentCheck")?.addEventListener("change", (e) => {
      w.data.consentCaptured = e.target.checked;
      this._saveDraft();
    });

    if (window.lucide) lucide.createIcons();
  },

  _readStepFields() {
    const w = this._wizard;
    if (!w) return;
    const val = (id) => (document.getElementById(id)?.value || "").trim();
    if (w.step === 2) {
      w.data.fullName = val("ptFullName");
      w.data.dobOrAge = val("ptDobAge");
      w.data.gender = val("ptGender") || "Female";
      w.data.mobile = val("ptMobile").replace(/[\s\-()]/g, "").replace(/^\+91/, "");
      w.data.altContact = val("ptAltContact");
      w.data.nationalId = val("ptNationalId");
      w.data.emergencyContact = val("ptEmergency");
      w.data.guardianDetails = val("ptGuardian");
    } else if (w.step === 3) {
      w.data.householdId = val("ptHousehold");
      w.data.memberId = val("ptMemberSelect");
      w.data.relationship = val("ptRelationship") || "Other";
      w.data.differentAddress = !!document.getElementById("ptDiffAddrCheck")?.checked;
      const hh = DataStore.getHouseholdById(w.data.householdId);
      w.data.area = hh?.address?.village || w.data.area;
      w.data.residentialAddress = w.data.differentAddress ? val("ptAddress") : this._formatHouseholdAddress(hh);
    } else if (w.step === 4) {
      w.data.consentCaptured = !!document.getElementById("ptConsentCheck")?.checked;
    }
    this._saveDraft();
  },

  goToStep(stepNum) {
    this._wizard.step = stepNum;
    this._saveDraft();
    this.renderForm(document.getElementById("mainContent"), this._wizard.isEdit ? this._wizard.data.id : null);
  },

  prevStep() {
    this._readStepFields();
    if (this._wizard.step > 1) {
      this._wizard.step -= 1;
      this._saveDraft();
      this.renderForm(document.getElementById("mainContent"), this._wizard.isEdit ? this._wizard.data.id : null);
    }
  },

  nextStep() {
    this._readStepFields();
    const w = this._wizard;
    const d = w.data;

    if (w.step === 2) {
      if (!d.fullName || !d.dobOrAge || !d.emergencyContact) {
        App.showToast("Missing Details", "Please fill in full name, age/DOB, and emergency contact.", "warning");
        return;
      }
      if (!Auth.isValidMobile(d.mobile)) {
        App.showToast("Invalid Mobile", "Please enter a valid 10-digit mobile number.", "warning");
        return;
      }
      if (this._isMinor(d.dobOrAge) && !d.guardianDetails) {
        App.showToast("Guardian Required", "Please enter guardian details for a minor patient.", "warning");
        return;
      }
      w.step = 3;
      this._saveDraft();
      this.renderForm(document.getElementById("mainContent"), w.isEdit ? d.id : null);
      return;
    }

    if (w.step === 3) {
      if (!d.householdId) {
        App.showToast("Select Household", "Please select a registered household or register a new one.", "warning");
        return;
      }
      if (d.differentAddress && !d.residentialAddress) {
        App.showToast("Address Required", "Please enter the patient's residential address.", "warning");
        return;
      }
      w.step = 4;
      this._saveDraft();
      this.renderForm(document.getElementById("mainContent"), w.isEdit ? d.id : null);
      return;
    }

    // Step 4 — Commit registration
    if (!d.consentCaptured) {
      App.showToast("Consent Required", "Please confirm identity verification and consent before registering.", "warning");
      return;
    }
    const saved = DataStore.savePatient(d, w.isEdit);
    this._clearDraft();
    if (window.App) App.updateSyncUI();

    if (saved) {
      const offline = saved.syncStatus === "Pending Sync";
      App.openModal(
        w.isEdit ? "Patient Updated" : (offline ? "Provisional Registration Saved" : "Patient Registered"),
        `<div style="text-align:center; padding:8px 0;">
          <div class="chw-success-circle"><i data-lucide="check-circle-2"></i></div>
          <div style="font-size:16px; font-weight:700; margin-bottom:4px;">${DataStore.escapeHtml(saved.fullName)}</div>
          <div class="font-mono" style="font-size:14px; font-weight:600; color:var(--text-primary); margin-bottom:8px;">
            ${offline ? "Temp Ref: " : "Medora ID: "}${DataStore.escapeHtml(saved.id)}
          </div>
          <p class="body-text">${offline ? "Saved offline as Pending Sync. Permanent Medora ID will be issued after online duplicate verification." : "Assigned via simulated central identity service and linked to the household."}</p>
        </div>`,
        `<button type="button" class="btn btn-primary" onclick="App.closeModal(); window.location.hash='#patients/view/${DataStore.escapeHtml(saved.id)}'">View Patient</button>`
      );
    }
  },

  jumpToRegisterHousehold() {
    this._readStepFields();
    App.showToast("Draft Saved", "Your entered patient details are preserved. Return to Patients after adding the household.", "info");
    window.location.hash = "#households/new";
  },

  escalateToIdentitySteward() {
    const d = this._wizard?.data;
    if (!d) return;
    const dups = DataStore.findPotentialPatientDuplicates(d, d.id || null);
    const entry = DataStore.flagDuplicateForIdentitySteward(d, dups);
    App.showToast(
      "Sent to Identity Steward",
      `Case ${entry.id} queued for Identity Steward review (simulated).`,
      "info"
    );
  },

  cancelWizard() {
    this._clearDraft();
    window.location.hash = "#patients";
  },

  // --------------------------------------------------------------------------
  // 3. LINK EXISTING PATIENT TO HOUSEHOLD
  // --------------------------------------------------------------------------
  openLinkToHouseholdModal(patientId, preHouseholdId = "", preMemberId = "") {
    const pt = DataStore.getPatientById(patientId);
    if (!pt) return;
    const households = DataStore.getHouseholds();
    const esc = DataStore.escapeHtml;

    App.openModal(
      "Link Existing Patient to Household",
      `
      <div style="font-size:13px; margin-bottom:14px;">
        <strong>${esc(pt.fullName)}</strong> &bull; <span class="font-mono">${esc(pt.id)}</span><br>
        <span class="secondary-info">Original Medora ID will be retained.</span>
      </div>
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="linkHhSelect">Select Household *</label>
          <select id="linkHhSelect">
            <option value="">Select household...</option>
            ${households.map(h => `<option value="${esc(h.id)}" ${preHouseholdId === h.id ? "selected" : ""}>${esc(h.headName)} Family (${esc(h.id)})</option>`).join("")}
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="linkMemSelect">Select Family Member (optional)</label>
          <select id="linkMemSelect">
            <option value="">+ Add as new member</option>
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label class="checkbox-label">
            <input type="checkbox" id="linkVerifyCheck">
            <span>I verified this patient's identity before linking.</span>
          </label>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Patients.confirmLink('${esc(pt.id)}')">Confirm Link</button>
      `
    );

    const populateMembers = (hhId) => {
      const sel = document.getElementById("linkMemSelect");
      if (!sel) return;
      const hh = DataStore.getHouseholdById(hhId);
      const list = hh ? hh.members.filter(m => !m.patientId) : [];
      sel.innerHTML = `<option value="">+ Add as new member</option>` +
        list.map(m => `<option value="${esc(m.id)}" ${preMemberId === m.id ? "selected" : ""}>${esc(m.fullName)} (${esc(m.relationship)})</option>`).join("");
    };
    document.getElementById("linkHhSelect")?.addEventListener("change", (e) => populateMembers(e.target.value));
    if (preHouseholdId) populateMembers(preHouseholdId);
  },

  // Search & link an existing central-registry patient directly from a Household member
  openLinkExistingForMember(householdId, memberId) {
    const hh = DataStore.getHouseholdById(householdId);
    const mem = hh?.members?.find(m => m.id === memberId);
    if (!hh || !mem) return;
    const esc = DataStore.escapeHtml;

    App.openModal(
      "Link Existing Patient",
      `
      <div style="font-size:12.5px; color:var(--text-secondary); margin-bottom:10px;">
        Linking to <strong>${esc(mem.fullName)}</strong> in ${esc(hh.headName)} Family (${esc(hh.id)}).
      </div>
      <div style="display:flex; gap:8px; margin-bottom:12px;">
        <input type="text" id="hhLinkSearchInp" class="chw-input no-icon" style="flex:1;" placeholder="Search Medora ID, mobile or name..." value="${esc(mem.fullName)}">
        <button type="button" class="btn btn-primary" id="hhLinkSearchBtn">Search</button>
      </div>
      <div id="hhLinkSearchResults" style="display:flex; flex-direction:column; gap:8px;"></div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );

    const run = () => {
      const q = (document.getElementById("hhLinkSearchInp")?.value || "").trim();
      const box = document.getElementById("hhLinkSearchResults");
      if (!box) return;
      const results = DataStore.searchCentralRegistry(q);
      if (!results.length) {
        box.innerHTML = `<div class="secondary-info">No matching patients found.</div>`;
        return;
      }
      box.innerHTML = results.map(r => {
        const p = r.patient;
        return `
          <div class="chw-member-row" style="padding:10px;">
            <div>
              <strong style="font-size:13px;">${esc(p.fullName)}</strong> <span class="font-mono" style="font-size:11.5px;">(${esc(p.id)})</span>
              <div class="secondary-info">${esc(p.dobOrAge)} / ${esc(p.gender)} &bull; ${esc(r.isAuthorizedFull ? p.mobile : DataStore.maskMobile(p.mobile))}</div>
            </div>
            <button type="button" class="btn btn-primary" style="padding:4px 10px; font-size:11.5px;" onclick="Patients.openLinkToHouseholdModal('${esc(p.id)}', '${esc(hh.id)}', '${esc(mem.id)}')">
              Select
            </button>
          </div>
        `;
      }).join("");
    };
    document.getElementById("hhLinkSearchBtn")?.addEventListener("click", run);
    run();
  },

  confirmLink(patientId) {
    const hhId = document.getElementById("linkHhSelect")?.value || "";
    const memId = document.getElementById("linkMemSelect")?.value || "";
    const verified = !!document.getElementById("linkVerifyCheck")?.checked;

    if (!hhId) {
      App.showToast("Select Household", "Please choose a household.", "warning");
      return;
    }
    if (!verified) {
      App.showToast("Verify Identity", "Please confirm patient identity verification.", "warning");
      return;
    }

    const hh = DataStore.getHouseholdById(hhId);
    const mem = hh?.members?.find(m => m.id === memId);
    DataStore.linkExistingPatientToHousehold(patientId, hhId, memId, mem?.relationship || "Other");
    this._clearDraft();
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Patient Linked", `Retained Medora ID ${patientId} and linked to ${hhId}.`, "success");
    window.location.hash = `#patients/view/${patientId}`;
  },

  // --------------------------------------------------------------------------
  // 4. PATIENT DETAILS (Overview, Household, History)
  // --------------------------------------------------------------------------
  renderDetails(container, id, tab = "overview") {
    if (!container) return;
    const pt = DataStore.getPatientById(id);
    if (!pt) {
      container.innerHTML = `<div class="chw-empty-state"><strong>Patient not found</strong><button class="btn btn-secondary" onclick="window.location.hash='#patients'">Back to Patients</button></div>`;
      return;
    }
    this._detailTab = ["overview", "household", "visits", "health", "care", "consents", "history"].includes(tab) ? tab : "overview";
    const hh = pt.householdId ? DataStore.getHouseholdById(pt.householdId) : null;
    const esc = DataStore.escapeHtml;

    let tabHtml = "";
    if (this._detailTab === "overview") {
      tabHtml = `
        <div class="chw-form-grid">
          <div class="chw-info-tile"><div class="label">Medora ID</div><div class="value font-mono">${esc(pt.id)}</div>${pt.tempRef ? `<div class="sub">Temp Ref: ${esc(pt.tempRef)}</div>` : ""}</div>
          <div class="chw-info-tile"><div class="label">Sync &amp; Identity Status</div><div class="value"><span class="chw-pill ${this._syncPillClass(pt.syncStatus)}">${esc(pt.syncStatus)}</span></div><div class="sub">${esc(pt.identityStatus || "Verified")}</div></div>
          <div class="chw-info-tile"><div class="label">Personal Info</div><div class="value">${esc(pt.fullName)}</div><div class="sub">${esc(pt.dobOrAge)} &bull; ${esc(pt.gender)}</div></div>
          <div class="chw-info-tile"><div class="label">Contact Information</div><div class="value">${esc(pt.mobile || "—")}</div><div class="sub">Alt: ${esc(pt.altContact || "None")} &bull; Emergency: ${esc(pt.emergencyContact || "—")}</div></div>
          ${pt.guardianDetails ? `<div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Guardian Details</div><div class="value">${esc(pt.guardianDetails)}</div></div>` : ""}
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Residential Address</div><div class="value">${esc(pt.residentialAddress || "—")}</div><div class="sub">Registered: ${esc(pt.registrationDate)}</div></div>
        </div>
      `;
    } else if (this._detailTab === "household") {
      tabHtml = hh ? `
        <div class="chw-form-grid">
          <div class="chw-info-tile"><div class="label">Linked Household</div><div class="value">${esc(hh.headName)} Family</div><div class="sub font-mono">${esc(hh.id)}</div></div>
          <div class="chw-info-tile"><div class="label">Relationship</div><div class="value">${esc(pt.relationship || "—")}</div><div class="sub">Head: ${esc(hh.headName)}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Household Address</div><div class="value">${esc(this._formatHouseholdAddress(hh))}</div></div>
        </div>
        <div style="margin-top:14px;">
          <button type="button" class="btn btn-primary" onclick="window.location.hash='#households/view/${esc(hh.id)}'">View Household</button>
        </div>
      ` : `<div class="chw-empty-state"><strong>Not linked to a household yet</strong></div>`;
    } else if (this._detailTab === "consents") {
      tabHtml = Consent.renderHistoryList(
        DataStore.getConsentsByPatient(pt.id),
        `Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'consents');`
      );
    } else if (this._detailTab === "care") {
      const vacs = DataStore.getVaccinationsByPatient(pt.id);
      const progs = DataStore.getCareProgramsByPatient(pt.id);
      tabHtml = `
        <div style="font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:6px; text-transform:uppercase;">Assigned Care Programs (${progs.length})</div>
        ${progs.length ? progs.map(cp => `
          <div class="chw-list-item" style="padding-left:0; padding-right:0;">
            <div class="chw-list-main">
              <div class="chw-list-title">${esc(cp.programName)}</div>
              <div class="chw-list-meta">Assigned by ${esc(cp.assignedBy)} &bull; Next follow-up: ${esc(cp.nextFollowUp)}</div>
            </div>
            <button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="window.location.hash='#care-programs/program/${esc(cp.id)}'">Open Program</button>
          </div>
        `).join("") : `<div class="secondary-info" style="margin-bottom:12px;">No assigned care programs.</div>`}
        <div style="font-size:12px; font-weight:600; color:var(--text-secondary); margin:12px 0 6px; text-transform:uppercase;">Vaccination History (${vacs.length})</div>
        ${vacs.length ? vacs.map(v => `
          <div class="chw-list-item" style="padding-left:0; padding-right:0;">
            <div class="chw-list-main">
              <div class="chw-list-title">${esc(v.vaccineName)} (${esc(v.doseNumber)})</div>
              <div class="chw-list-meta">${esc(v.receivedDate || v.dueDate || "—")} &bull; ${esc(v.verificationStatus || v.status)} &bull; Sync: <strong>${esc(v.syncStatus)}</strong></div>
            </div>
          </div>
        `).join("") : `<div class="secondary-info">No vaccination records yet.</div>`}
      `;
    } else if (this._detailTab === "health") {
      const vitals = DataStore.getVitalsByPatient(pt.id);
      const screens = DataStore.getScreeningsByPatient(pt.id);
      tabHtml = `
        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" onclick="window.location.hash='#health-checks/vitals/${esc(pt.id)}'">Record Vitals</button>
          <button type="button" class="btn btn-secondary" onclick="window.location.hash='#health-checks/screening/${esc(pt.id)}'">Conduct Screening</button>
        </div>
        <div style="font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:6px; text-transform:uppercase;">Vitals History (${vitals.length})</div>
        ${vitals.length ? vitals.map(v => `
          <div class="chw-list-item" style="padding-left:0; padding-right:0;">
            <div class="chw-list-main">
              <div class="chw-list-title">${esc(v.recordedAt)} &bull; BP ${esc(v.bpSystolic || "—")}/${esc(v.bpDiastolic || "—")} mmHg</div>
              <div class="chw-list-meta">Pulse ${esc(v.pulse || "—")} bpm &bull; SpO2 ${esc(v.spo2 || "—")}% &bull; Temp ${esc(v.temp || "—")}°${esc(v.tempUnit || "C")} &bull; Sync: <strong>${esc(v.syncStatus)}</strong></div>
            </div>
          </div>
        `).join("") : `<div class="secondary-info" style="margin-bottom:12px;">No vitals recorded yet.</div>`}
        <div style="font-size:12px; font-weight:600; color:var(--text-secondary); margin:12px 0 6px; text-transform:uppercase;">Screening History (${screens.length})</div>
        ${screens.length ? screens.map(s => `
          <div class="chw-list-item" style="padding-left:0; padding-right:0;">
            <div class="chw-list-main">
              <div class="chw-list-title">${esc(s.category)} &bull; ${esc(s.resultStatus)}</div>
              <div class="chw-list-meta">${esc(s.recordedAt)} &bull; ${esc(s.questionnaireVersion)} &bull; Sync: <strong>${esc(s.syncStatus)}</strong></div>
            </div>
          </div>
        `).join("") : `<div class="secondary-info">No screenings recorded yet.</div>`}
      `;
    } else if (this._detailTab === "visits") {
      const ptVisits = DataStore.getVisitsByPatient(pt.id);
      tabHtml = ptVisits.length
        ? ptVisits.map(v => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(v.purpose)} &bull; <span class="font-mono" style="font-size:12px;">${esc(v.id)}</span></div>
                <div class="chw-list-meta">${esc(v.scheduledDate)} ${esc(v.scheduledTime)} &bull; Status: <strong>${esc(v.status)}</strong>${v.pendingInstructions ? ` &bull; ${esc(v.pendingInstructions)}` : ""}</div>
              </div>
              <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">View Visit</button>
            </div>
          `).join("")
        : `<div class="chw-empty-state"><strong>No home visits recorded for this patient yet</strong></div>`;
    } else {
      const hist = pt.history || [];
      tabHtml = hist.length
        ? hist.map(item => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(item.action)}</div>
                <div class="chw-list-meta">${esc(item.detail)}</div>
                <div class="secondary-info" style="margin-top:3px;">${esc(item.timestamp)} &bull; By: ${esc(item.by)}</div>
              </div>
            </div>
          `).join("")
        : `<div class="chw-empty-state"><strong>No history available</strong></div>`;
    }

    const initials = (pt.fullName || "PT").split(" ").filter(Boolean).slice(0, 2).map(n => n[0].toUpperCase()).join("");
    const visitsCount = DataStore.getVisitsByPatient(pt.id).length;
    const checksCount = DataStore.getVitalsByPatient(pt.id).length + DataStore.getScreeningsByPatient(pt.id).length;
    const careCount = DataStore.getCareProgramsByPatient(pt.id).length + DataStore.getVaccinationsByPatient(pt.id).length;
    const consentsCount = DataStore.getConsentsByPatient(pt.id).length;

    container.innerHTML = `
      <div class="fade-in">
        <button type="button" class="chw-back-link" style="margin-bottom:10px;" onclick="window.location.hash='#patients'">
          <i data-lucide="arrow-left"></i><span>Back to Patients</span>
        </button>

        <!-- PATIENT BANNER CARD (EXACT NURSE PORTAL LAYOUT) -->
        <div class="portal-card" style="margin-bottom:16px;">
          <div class="portal-card-body" style="padding:20px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
              <div style="display:flex; gap:16px; align-items:center;">
                <div style="width:56px; height:56px; border-radius:50%; background:#1D211F; color:#fff; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700; flex-shrink:0;">
                  ${esc(initials)}
                </div>
                <div>
                  <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <h2 style="font-size:20px; font-weight:700; margin:0; color:#111827;">${esc(pt.fullName)}</h2>
                    <span class="badge-status ${pt.syncStatus === 'Synced' ? 'status-ready' : 'status-pending'}">${esc(pt.syncStatus)}</span>
                    <span class="cm-pill cm-pill-verified"><span class="cm-dot"></span>${esc(pt.identityStatus || "Verified")}</span>
                  </div>
                  <div style="display:flex; gap:16px; margin-top:6px; font-size:12px; color:var(--text-secondary); flex-wrap:wrap;">
                    <span><strong>ID:</strong> ${esc(pt.id)}</span>
                    <span><strong>Age/Sex:</strong> ${esc(pt.dobOrAge)} &bull; ${esc(pt.gender)}</span>
                    <span><strong>Mobile:</strong> ${esc(pt.mobile || "—")}</span>
                    <span><strong>Household:</strong> ${hh ? `${esc(hh.headName)} (${esc(hh.id)})` : "Unlinked"}</span>
                    <span><strong>Area:</strong> ${esc(pt.area || "—")}</span>
                    <span><strong>Registered:</strong> ${esc(pt.registrationDate || "—")}</span>
                  </div>
                </div>
              </div>

              <!-- Quick Action Buttons -->
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" onclick="window.location.hash='#health-checks/vitals/${esc(pt.id)}'">
                  <i data-lucide="heart-pulse" style="width:14px; height:14px;"></i> Record Vitals
                </button>
                <button type="button" class="btn btn-secondary" onclick="window.location.hash='#health-checks/screening/${esc(pt.id)}'">
                  <i data-lucide="clipboard-plus" style="width:14px; height:14px;"></i> Screening
                </button>
                <button type="button" class="btn btn-secondary" onclick="Referrals.startNew('${esc(pt.id)}')">
                  <i data-lucide="send" style="width:14px; height:14px;"></i> Referral
                </button>
                <button type="button" class="btn btn-secondary" onclick="window.location.hash='#patients/edit/${esc(pt.id)}'">
                  <i data-lucide="file-pen-line" style="width:14px; height:14px;"></i> Edit Details
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- ICON-BACKED PATIENT WORKSPACE TAB BAR (EXACT NURSE PORTAL .portal-tabs) -->
        <div class="portal-tabs" style="margin-bottom:16px;">
          <button type="button" class="portal-tab ${this._detailTab === 'overview' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'overview')">
            <i data-lucide="user"></i><span>Overview</span>
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'household' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'household')">
            <i data-lucide="home"></i><span>Household</span>
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'visits' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'visits')">
            <i data-lucide="calendar-check"></i><span>Visit History</span>
            ${visitsCount > 0 ? `<span class="portal-tab-badge">${visitsCount}</span>` : ""}
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'health' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'health')">
            <i data-lucide="activity"></i><span>Health Checks</span>
            ${checksCount > 0 ? `<span class="portal-tab-badge">${checksCount}</span>` : ""}
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'care' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'care')">
            <i data-lucide="clipboard-list"></i><span>Care &amp; Vaccines</span>
            ${careCount > 0 ? `<span class="portal-tab-badge">${careCount}</span>` : ""}
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'consents' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'consents')">
            <i data-lucide="shield-check"></i><span>Consent History</span>
            ${consentsCount > 0 ? `<span class="portal-tab-badge">${consentsCount}</span>` : ""}
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'history' ? 'active' : ''}" onclick="Patients.renderDetails(document.getElementById('mainContent'), '${esc(pt.id)}', 'history')">
            <i data-lucide="history"></i><span>History</span>
          </button>
        </div>

        <!-- TAB CONTENT CARD -->
        <div class="portal-card">
          <div class="portal-card-body" style="padding:20px;">
            ${tabHtml}
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }
};

window.Patients = Patients;
