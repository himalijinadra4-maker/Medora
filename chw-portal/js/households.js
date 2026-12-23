/**
 * HOUSEHOLDS.JS — MODULE 03: HOUSEHOLD REGISTRATION (CHW-P1-003)
 *
 * Includes:
 * - Household List (Search, Area/Date/Sync filters, table + mobile cards, NO KPI cards)
 * - 3-Step Registration / Edit Form (Details -> Address & GPS -> Family Members)
 * - Duplicate Prevention before saving (mobile, name, address, GPS proximity <= 100m)
 * - Offline registration support (temporary ID, Pending Sync, queued for sync)
 * - Household Details with internal tabs: Overview, Family Members, History
 */

const Households = {
  _filters: {
    search: "",
    area: "",
    date: "",
    sync: ""
  },
  _detailTab: "overview",
  _wizard: null, // active draft for 3-step register/edit flow

  _syncPillClass(status) {
    if (status === "Synced") return "success";
    if (status === "Pending Sync") return "warning";
    if (status === "Sync Failed" || status === "Conflict") return "danger";
    return "neutral";
  },

  _formatShortAddr(addr) {
    if (!addr) return "";
    return [addr.houseNo ? `House ${addr.houseNo}` : "", addr.street, addr.village].filter(Boolean).join(", ");
  },

  // --------------------------------------------------------------------------
  // 1. HOUSEHOLD LIST
  // --------------------------------------------------------------------------
  renderList(container) {
    if (!container) return;
    const all = DataStore.getHouseholds();
    const areas = DataStore.getUniqueAreas();
    const esc = DataStore.escapeHtml;
    const f = this._filters;

    const filtered = all.filter(h => {
      if (f.area && h.address?.village !== f.area) return false;
      if (f.date && h.registrationDate !== f.date) return false;
      if (f.sync && h.syncStatus !== f.sync) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        const hay = `${h.id} ${h.tempId || ""} ${h.headName} ${h.mobile} ${this._formatShortAddr(h.address)} ${h.address?.district || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rowsHtml = filtered.length
      ? filtered.map(h => `
          <tr>
            <td><strong class="font-mono" style="font-size:12px;">${esc(h.id)}</strong></td>
            <td><strong>${esc(h.headName)}</strong></td>
            <td>${esc(h.mobile)}</td>
            <td>${esc(h.address?.village || "—")}</td>
            <td>${h.members ? h.members.length : h.totalMembers}</td>
            <td>${esc(h.registrationDate)}</td>
            <td><span class="chw-pill ${this._syncPillClass(h.syncStatus)}">${esc(h.syncStatus)}</span></td>
            <td>
              <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#households/view/${esc(h.id)}'">
                View Details
              </button>
            </td>
          </tr>
        `).join("")
      : `
          <tr>
            <td colspan="8">
              <div class="chw-empty-state">
                <i data-lucide="home"></i>
                <strong>No households found</strong>
                <span>Try clearing filters or register a new household.</span>
              </div>
            </td>
          </tr>
        `;

    const mobileCardsHtml = filtered.length
      ? filtered.map(h => `
          <div class="chw-hh-card">
            <div class="chw-hh-card-head">
              <div>
                <div style="font-size:14px; font-weight:700; color:var(--text-primary);">${esc(h.headName)}</div>
                <div class="font-mono" style="font-size:11.5px; color:var(--text-secondary);">${esc(h.id)}</div>
              </div>
              <span class="chw-pill ${this._syncPillClass(h.syncStatus)}">${esc(h.syncStatus)}</span>
            </div>
            <div class="chw-hh-card-meta">
              <div><strong>Mobile:</strong> ${esc(h.mobile)}</div>
              <div><strong>Area:</strong> ${esc(h.address?.village || "—")}</div>
              <div><strong>Members:</strong> ${h.members ? h.members.length : h.totalMembers}</div>
              <div><strong>Date:</strong> ${esc(h.registrationDate)}</div>
            </div>
            <button type="button" class="btn btn-secondary" style="width:100%; height:38px;" onclick="window.location.hash='#households/view/${esc(h.id)}'">
              View Details
            </button>
          </div>
        `).join("")
      : `
          <div class="chw-hh-card chw-empty-state">
            <i data-lucide="home"></i>
            <strong>No households found</strong>
            <span>Try clearing filters or register a new household.</span>
          </div>
        `;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <h1 class="page-heading">Households</h1>
            <p class="body-text">Assigned households in your community area. No patient records are created automatically.</p>
          </div>
          <button type="button" class="btn btn-primary" onclick="window.location.hash='#households/new'" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="plus" style="width:15px; height:15px;"></i>
            <span>Register Household</span>
          </button>
        </div>

        <div class="chw-filter-bar">
          <input type="text" id="hhSearchInput" placeholder="Search by ID, family head, mobile or address..." value="${esc(f.search)}">
          <select id="hhAreaFilter">
            <option value="">All Areas</option>
            ${areas.map(a => `<option value="${esc(a)}" ${f.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}
          </select>
          <input type="date" id="hhDateFilter" value="${esc(f.date)}" aria-label="Registration Date Filter">
          <select id="hhSyncFilter">
            <option value="">All Sync Statuses</option>
            <option value="Synced" ${f.sync === "Synced" ? "selected" : ""}>Synced</option>
            <option value="Pending Sync" ${f.sync === "Pending Sync" ? "selected" : ""}>Pending Sync</option>
            <option value="Sync Failed" ${f.sync === "Sync Failed" ? "selected" : ""}>Sync Failed</option>
            <option value="Conflict" ${f.sync === "Conflict" ? "selected" : ""}>Conflict</option>
          </select>
        </div>

        <div class="chw-table-wrap">
          <table class="chw-table">
            <thead>
              <tr>
                <th>Household ID</th>
                <th>Family Head</th>
                <th>Mobile Number</th>
                <th>Area / Village</th>
                <th>Family Members</th>
                <th>Registration Date</th>
                <th>Sync Status</th>
                <th>View Details</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>

        <div class="chw-mobile-cards">${mobileCardsHtml}</div>
      </div>
    `;

    document.getElementById("hhSearchInput")?.addEventListener("input", (e) => {
      this._filters.search = e.target.value;
      this.renderList(container);
    });
    document.getElementById("hhAreaFilter")?.addEventListener("change", (e) => {
      this._filters.area = e.target.value;
      this.renderList(container);
    });
    document.getElementById("hhDateFilter")?.addEventListener("change", (e) => {
      this._filters.date = e.target.value;
      this.renderList(container);
    });
    document.getElementById("hhSyncFilter")?.addEventListener("change", (e) => {
      this._filters.sync = e.target.value;
      this.renderList(container);
    });

    if (window.lucide) lucide.createIcons();
  },

  // --------------------------------------------------------------------------
  // 2. 3-STEP HOUSEHOLD REGISTRATION / EDIT WIZARD
  // --------------------------------------------------------------------------
  startWizard(existingHousehold = null) {
    const prof = DataStore.getProfile();
    const offline = DataStore.isEffectivelyOffline();

    if (existingHousehold) {
      this._wizard = {
        isEdit: true,
        step: 1,
        data: JSON.parse(JSON.stringify(existingHousehold))
      };
      return;
    }

    const autoId = offline ? DataStore.generateTempHouseholdId() : DataStore.generatePermanentHouseholdId();
    this._wizard = {
      isEdit: false,
      step: 1,
      data: {
        id: autoId,
        assignedChwId: prof.id,
        assignedChwName: prof.name,
        headName: "",
        mobile: "",
        altMobile: "",
        totalMembers: 1,
        registrationDate: DataStore.todayISO(),
        address: {
          houseNo: "",
          street: "",
          village: "",
          district: "",
          state: "",
          pin: "",
          landmark: ""
        },
        gps: {
          captured: false,
          lat: null,
          lng: null,
          capturedAt: ""
        },
        members: []
      }
    };
  },

  renderForm(container, editId = null) {
    if (!container) return;
    if (editId) {
      const existing = DataStore.getHouseholdById(editId);
      if (!existing) {
        container.innerHTML = `<div class="chw-empty-state"><strong>Household not found</strong><button class="btn btn-secondary" onclick="window.location.hash='#households'">Back to Households</button></div>`;
        return;
      }
      if (!this._wizard || !this._wizard.isEdit || this._wizard.data.id !== existing.id) {
        this.startWizard(existing);
      }
    } else if (!this._wizard || this._wizard.isEdit) {
      this.startWizard(null);
    }

    const w = this._wizard;
    const d = w.data;
    const esc = DataStore.escapeHtml;
    const offline = DataStore.isEffectivelyOffline();

    let stepHtml = "";
    if (w.step === 1) {
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 1 — Household Details</h2>
        <p class="body-text" style="margin-bottom:16px;">Enter the primary family head details. ${offline ? "Offline mode: a temporary ID will be assigned until synced." : ""}</p>
        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="wizHhId">Household ID (Auto-generated)</label>
            <input type="text" id="wizHhId" value="${esc(d.id)}" readonly>
          </div>
          <div class="chw-form-field">
            <label for="wizRegDate">Registration Date (Auto-filled)</label>
            <input type="date" id="wizRegDate" value="${esc(d.registrationDate)}" readonly>
          </div>
          <div class="chw-form-field">
            <label for="wizHeadName">Family Head Name *</label>
            <input type="text" id="wizHeadName" value="${esc(d.headName)}" placeholder="Full name of family head" required>
          </div>
          <div class="chw-form-field">
            <label for="wizMobile">Mobile Number *</label>
            <input type="tel" id="wizMobile" value="${esc(d.mobile)}" placeholder="10-digit mobile number" required>
          </div>
          <div class="chw-form-field">
            <label for="wizAltMobile">Alternate Mobile Number (Optional)</label>
            <input type="tel" id="wizAltMobile" value="${esc(d.altMobile || "")}" placeholder="Optional backup number">
          </div>
          <div class="chw-form-field">
            <label for="wizTotalMembers">Total Family Members *</label>
            <input type="number" id="wizTotalMembers" min="1" max="30" value="${d.totalMembers || 1}" required>
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="wizChw">Assigned CHW (Auto-filled)</label>
            <input type="text" id="wizChw" value="${esc(d.assignedChwName)} (${esc(d.assignedChwId)})" readonly>
          </div>
        </div>
      `;
    } else if (w.step === 2) {
      const gpsCaptured = !!(d.gps && d.gps.captured);
      const mapUrl = gpsCaptured
        ? `https://www.openstreetmap.org/export/embed.html?bbox=${d.gps.lng - 0.005}%2C${d.gps.lat - 0.003}%2C${d.gps.lng + 0.005}%2C${d.gps.lat + 0.003}&layer=mapnik&marker=${d.gps.lat}%2C${d.gps.lng}`
        : "";
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 2 — Address &amp; Location</h2>
        <p class="body-text" style="margin-bottom:16px;">Enter the address manually or capture GPS location if available.</p>
        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="wizHouseNo">House Number *</label>
            <input type="text" id="wizHouseNo" value="${esc(d.address.houseNo)}" placeholder="e.g. 14 / Flat 3B" required>
          </div>
          <div class="chw-form-field">
            <label for="wizStreet">Street / Locality *</label>
            <input type="text" id="wizStreet" value="${esc(d.address.street)}" placeholder="Street or colony name" required>
          </div>
          <div class="chw-form-field">
            <label for="wizVillage">Village / City / Area *</label>
            <input type="text" id="wizVillage" value="${esc(d.address.village)}" placeholder="e.g. Sector 4" required>
          </div>
          <div class="chw-form-field">
            <label for="wizDistrict">District *</label>
            <input type="text" id="wizDistrict" value="${esc(d.address.district)}" placeholder="District" required>
          </div>
          <div class="chw-form-field">
            <label for="wizState">State *</label>
            <input type="text" id="wizState" value="${esc(d.address.state)}" placeholder="State" required>
          </div>
          <div class="chw-form-field">
            <label for="wizPin">PIN / Postal Code *</label>
            <input type="text" id="wizPin" value="${esc(d.address.pin)}" placeholder="6-digit PIN" required>
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="wizLandmark">Nearby Landmark</label>
            <input type="text" id="wizLandmark" value="${esc(d.address.landmark || "")}" placeholder="e.g. Near primary school or water tank">
          </div>
        </div>

        <div class="chw-gps-box">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
            <div>
              <strong style="font-size:13px; color:var(--text-primary);">GPS Location</strong>
              <span class="chw-pill ${gpsCaptured ? 'success' : 'neutral'}" style="margin-left:8px;">
                ${gpsCaptured ? "GPS Captured" : "GPS Not Captured"}
              </span>
            </div>
            <button type="button" class="btn btn-secondary" id="captureGpsBtn" style="display:inline-flex; align-items:center; gap:6px;">
              <i data-lucide="map-pin" style="width:14px; height:14px;"></i>
              <span>Capture Current Location</span>
            </button>
          </div>
          <div class="chw-form-grid">
            <div class="chw-form-field">
              <label for="wizLat">Latitude (Auto-filled)</label>
              <input type="text" id="wizLat" value="${gpsCaptured ? esc(String(d.gps.lat)) : ""}" readonly placeholder="Not captured">
            </div>
            <div class="chw-form-field">
              <label for="wizLng">Longitude (Auto-filled)</label>
              <input type="text" id="wizLng" value="${gpsCaptured ? esc(String(d.gps.lng)) : ""}" readonly placeholder="Not captured">
            </div>
          </div>
          <div id="gpsStatusMsg" class="secondary-info" style="margin-top:8px;">
            ${gpsCaptured ? `Captured at ${esc(d.gps.capturedAt || "just now")}.` : "If GPS is unavailable, you can continue with manual address entry."}
          </div>
          <div class="chw-map-preview">
            ${gpsCaptured && !offline
              ? `<iframe title="Household GPS Map Preview" src="${mapUrl}"></iframe>`
              : gpsCaptured
                ? `<div style="text-align:center; padding:16px;"><i data-lucide="map-pin" style="width:24px; height:24px;"></i><br>Saved coordinates: <strong>${esc(String(d.gps.lat))}, ${esc(String(d.gps.lng))}</strong><br><span class="secondary-info">Map preview loads when online.</span></div>`
                : `<span>Map preview will appear after capturing GPS location.</span>`}
          </div>
        </div>
      `;
    } else {
      // Ensure family head is automatically included once
      this._ensureHeadMemberInDraft();
      const mems = d.members;
      stepHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
          <div>
            <h2 style="font-size:16px; font-weight:700; margin-bottom:2px;">Step 3 — Family Information</h2>
            <p class="body-text">Family head is included automatically. Add remaining members below (does not create patient records).</p>
          </div>
          <button type="button" class="btn btn-secondary" id="wizAddMemberBtn" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="user-plus" style="width:14px; height:14px;"></i>
            <span>Add Member</span>
          </button>
        </div>

        <div style="margin-bottom:12px; font-size:12.5px; color:var(--text-secondary);">
          Members added: <strong style="color:var(--text-primary);">${mems.length}</strong> &bull;
          Declared total: <strong style="color:var(--text-primary);">${d.totalMembers}</strong>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px;">
          ${mems.map((m, idx) => `
            <div class="chw-member-row">
              <div>
                <div style="font-weight:600; font-size:13px; color:var(--text-primary);">
                  ${esc(m.fullName)}
                  ${m.isHead ? `<span class="chw-pill neutral" style="margin-left:6px;">Family Head</span>` : ""}
                </div>
                <div class="chw-list-meta">
                  ${esc(m.relationship)} &bull; ${esc(m.dobOrAge || "Age N/A")} &bull; ${esc(m.gender || "Gender N/A")}
                  ${m.mobile ? ` &bull; ${esc(m.mobile)}` : ""}
                  ${m.patientId ? ` &bull; Patient ID: <strong>${esc(m.patientId)}</strong>` : ""}
                </div>
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="Households.openWizardMemberModal(${idx})">Edit</button>
                ${m.isHead ? "" : `<button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px; color:#991B1B;" onclick="Households.removeWizardMember(${idx})">Remove</button>`}
              </div>
            </div>
          `).join("")}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="Households.cancelWizard()">
              <i data-lucide="arrow-left"></i><span>Back to Households</span>
            </button>
            <h1 class="page-heading">${w.isEdit ? "Edit Household" : "Register Household"}</h1>
          </div>
        </div>

        <div class="chw-wizard-steps">
          <div class="chw-wizard-step ${w.step === 1 ? 'active' : (w.step > 1 ? 'done' : '')}">
            <span class="chw-wizard-num">1</span><span>Household Details</span>
          </div>
          <div class="chw-wizard-step ${w.step === 2 ? 'active' : (w.step > 2 ? 'done' : '')}">
            <span class="chw-wizard-num">2</span><span>Address &amp; Location</span>
          </div>
          <div class="chw-wizard-step ${w.step === 3 ? 'active' : ''}">
            <span class="chw-wizard-num">3</span><span>Family Information</span>
          </div>
        </div>

        <div class="chw-settings-panel">
          ${stepHtml}
          <div class="chw-wizard-footer">
            <button type="button" class="btn btn-secondary" id="wizPrevBtn" ${w.step === 1 ? 'onclick="Households.cancelWizard()"' : 'onclick="Households.prevStep()"'}>
              ${w.step === 1 ? "Cancel" : "Previous"}
            </button>
            <button type="button" class="btn btn-primary" id="wizNextBtn" onclick="Households.nextStep()">
              ${w.step === 3 ? "Review &amp; Save Household" : "Save &amp; Continue"}
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("captureGpsBtn")?.addEventListener("click", () => this.captureGps(container));
    document.getElementById("wizAddMemberBtn")?.addEventListener("click", () => this.openWizardMemberModal(null));
    if (window.lucide) lucide.createIcons();
  },

  _ensureHeadMemberInDraft() {
    const d = this._wizard.data;
    if (!Array.isArray(d.members)) d.members = [];
    const existingHead = d.members.find(m => m.isHead);
    if (existingHead) {
      existingHead.fullName = d.headName || existingHead.fullName;
      existingHead.mobile = d.mobile || existingHead.mobile;
    } else if (d.headName) {
      d.members.unshift({
        id: "MEM-HEAD-" + Date.now(),
        fullName: d.headName,
        relationship: "Self (Family Head)",
        dobOrAge: "",
        gender: "",
        mobile: d.mobile || "",
        patientId: "",
        isHead: true
      });
    }
  },

  _readCurrentStepFields() {
    const w = this._wizard;
    if (!w) return;
    const val = (id) => (document.getElementById(id)?.value || "").trim();
    if (w.step === 1) {
      w.data.headName = val("wizHeadName");
      w.data.mobile = val("wizMobile").replace(/[\s\-()]/g, "").replace(/^\+91/, "");
      w.data.altMobile = val("wizAltMobile").replace(/[\s\-()]/g, "").replace(/^\+91/, "");
      w.data.totalMembers = Math.max(1, parseInt(val("wizTotalMembers") || "1", 10));
    } else if (w.step === 2) {
      w.data.address = {
        houseNo: val("wizHouseNo"),
        street: val("wizStreet"),
        village: val("wizVillage"),
        district: val("wizDistrict"),
        state: val("wizState"),
        pin: val("wizPin"),
        landmark: val("wizLandmark")
      };
    }
  },

  captureGps(container) {
    this._readCurrentStepFields();
    const d = this._wizard.data;
    Consent.requestGpsConsent({
      householdId: d.id,
      headName: d.headName,
      onGiven: () => {
        const msg = document.getElementById("gpsStatusMsg");
        if (!navigator.geolocation) {
          if (msg) msg.textContent = "GPS is not supported on this device. Please enter the address manually.";
          App.showToast("GPS Unavailable", "Enter the address manually to continue.", "warning");
          return;
        }
        if (msg) msg.textContent = "Requesting device location...";
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            this._wizard.data.gps = {
              captured: true,
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
              capturedAt: new Date().toLocaleTimeString()
            };
            App.showToast("Location Captured", "GPS coordinates saved to this household.", "success");
            this.renderForm(container, this._wizard.isEdit ? this._wizard.data.id : null);
          },
          () => {
            if (msg) msg.textContent = "Could not capture GPS location (permission denied or unavailable). Please enter the address manually.";
            App.showToast("GPS Not Captured", "You can continue with manual address entry.", "warning");
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      },
      onDeclined: () => {
        const msg = document.getElementById("gpsStatusMsg");
        if (msg) msg.textContent = "GPS consent declined. Continue with manual address entry.";
      }
    });
  },

  prevStep() {
    this._readCurrentStepFields();
    if (this._wizard.step > 1) {
      this._wizard.step -= 1;
      this.renderForm(document.getElementById("mainContent"), this._wizard.isEdit ? this._wizard.data.id : null);
    }
  },

  nextStep() {
    this._readCurrentStepFields();
    const w = this._wizard;
    const d = w.data;

    if (w.step === 1) {
      if (!d.headName) {
        App.showToast("Required Field", "Please enter the family head name.", "warning");
        return;
      }
      if (!Auth.isValidMobile(d.mobile)) {
        App.showToast("Invalid Mobile", "Please enter a valid 10-digit mobile number.", "warning");
        return;
      }
      if (d.altMobile && !Auth.isValidMobile(d.altMobile)) {
        App.showToast("Invalid Alternate Mobile", "Enter a valid 10-digit alternate mobile number or leave it blank.", "warning");
        return;
      }
      w.step = 2;
      this.renderForm(document.getElementById("mainContent"), w.isEdit ? d.id : null);
      return;
    }

    if (w.step === 2) {
      const a = d.address;
      if (!a.houseNo || !a.street || !a.village || !a.district || !a.state || !a.pin) {
        App.showToast("Incomplete Address", "Please fill in all required address fields.", "warning");
        return;
      }
      w.step = 3;
      this.renderForm(document.getElementById("mainContent"), w.isEdit ? d.id : null);
      return;
    }

    // Step 3 -> Duplicate check -> Confirm & Save
    d.totalMembers = d.members.length;
    const duplicates = DataStore.findPotentialDuplicates(d, w.isEdit ? d.id : null);
    this._showReviewAndDuplicateModal(duplicates);
  },

  _showReviewAndDuplicateModal(duplicates) {
    const w = this._wizard;
    const d = w.data;
    const esc = DataStore.escapeHtml;
    const offline = DataStore.isEffectivelyOffline();

    const dupHtml = duplicates.length ? `
      <div style="margin-bottom:14px;">
        <div class="alert-box warning" style="margin-bottom:10px;">
          <i data-lucide="alert-triangle"></i>
          <span><strong>Possible duplicate household(s) found.</strong> Review below before saving. Records are never merged automatically.</span>
        </div>
        ${duplicates.map(m => `
          <div class="chw-dup-card">
            <strong>${esc(m.household.headName)}</strong> (${esc(m.household.id)}) &bull; ${esc(m.household.mobile)}<br>
            <span class="secondary-info">${esc(this._formatShortAddr(m.household.address))}</span><br>
            <span style="font-size:11.5px; color:#92400E;">Match: ${esc(m.reasons.join(", "))}</span>
          </div>
        `).join("")}
      </div>
    ` : "";

    App.openModal(
      duplicates.length ? "Review Duplicate Warning & Save" : "Review & Save Household",
      `
        ${dupHtml}
        <div style="font-size:13px; line-height:1.6;">
          <div class="chw-form-grid">
            <div><div class="secondary-info">Household ID</div><strong>${esc(d.id)}</strong></div>
            <div><div class="secondary-info">Family Head</div><strong>${esc(d.headName)}</strong></div>
            <div><div class="secondary-info">Mobile</div><strong>${esc(d.mobile)}</strong></div>
            <div><div class="secondary-info">Family Members</div><strong>${d.members.length}</strong></div>
            <div style="grid-column:1 / -1;"><div class="secondary-info">Address</div><strong>${esc(this._formatShortAddr(d.address))}, ${esc(d.address.district)}, ${esc(d.address.state)} - ${esc(d.address.pin)}</strong></div>
            <div style="grid-column:1 / -1;"><div class="secondary-info">GPS Status</div><strong>${d.gps?.captured ? `Captured (${d.gps.lat}, ${d.gps.lng})` : "Not captured (manual address)"}</strong></div>
          </div>
          ${offline ? `<div class="alert-box info" style="margin-top:12px;"><i data-lucide="wifi-off"></i><span>You are offline. This household will be saved locally as <strong>Pending Sync</strong>.</span></div>` : ""}
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Back to Edit</button>
        <button type="button" class="btn btn-primary" onclick="Households.commitWizardSave()">
          ${duplicates.length ? "Save as Separate Household" : "Save Household"}
        </button>
      `
    );
  },

  commitWizardSave() {
    const w = this._wizard;
    if (!w) return;
    const saved = DataStore.saveHousehold(w.data, w.isEdit);
    App.closeModal();
    this._wizard = null;
    if (window.App) App.updateSyncUI();

    if (saved) {
      const offline = saved.syncStatus === "Pending Sync";
      App.showToast(
        w.isEdit ? "Household Updated" : "Household Registered",
        offline
          ? `${saved.id} saved offline and queued for sync.`
          : `${saved.id} saved successfully.`,
        offline ? "warning" : "success"
      );
      window.location.hash = `#households/view/${saved.id}`;
    }
  },

  cancelWizard() {
    this._wizard = null;
    window.location.hash = "#households";
  },

  openWizardMemberModal(idx) {
    const isEdit = idx !== null && idx !== undefined;
    const m = isEdit ? this._wizard.data.members[idx] : {
      fullName: "",
      relationship: "Spouse",
      dobOrAge: "",
      gender: "Female",
      mobile: "",
      patientId: "",
      isHead: false
    };
    const esc = DataStore.escapeHtml;

    App.openModal(
      isEdit ? "Edit Family Member" : "Add Family Member",
      `
      <form id="wizMemberForm" class="chw-form-grid">
        <div class="chw-form-field">
          <label for="memFullName">Full Name *</label>
          <input type="text" id="memFullName" value="${esc(m.fullName)}" ${m.isHead ? "readonly" : ""} required>
        </div>
        <div class="chw-form-field">
          <label for="memRel">Relationship *</label>
          <select id="memRel" ${m.isHead ? "disabled" : ""}>
            ${["Self (Family Head)", "Spouse", "Son", "Daughter", "Child", "Parent", "Sibling", "Other"].map(r =>
              `<option value="${r}" ${m.relationship === r ? "selected" : ""}>${r}</option>`
            ).join("")}
          </select>
        </div>
        <div class="chw-form-field">
          <label for="memAge">Date of Birth or Age *</label>
          <input type="text" id="memAge" value="${esc(m.dobOrAge)}" placeholder="e.g. 28 yrs or 1998-05-12" required>
        </div>
        <div class="chw-form-field">
          <label for="memGender">Gender *</label>
          <select id="memGender">
            ${["Female", "Male", "Other"].map(g =>
              `<option value="${g}" ${m.gender === g ? "selected" : ""}>${g}</option>`
            ).join("")}
          </select>
        </div>
        <div class="chw-form-field">
          <label for="memMobile">Mobile Number (Optional)</label>
          <input type="tel" id="memMobile" value="${esc(m.mobile || "")}" placeholder="Optional">
        </div>
        <div class="chw-form-field">
          <label for="memPatientId">Existing Medora Patient ID (Optional)</label>
          <input type="text" id="memPatientId" value="${esc(m.patientId || "")}" placeholder="e.g. MED-PT-4102">
        </div>
      </form>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Households.saveWizardMember(${isEdit ? idx : 'null'})">Save Member</button>
      `
    );
  },

  saveWizardMember(idx) {
    const fullName = (document.getElementById("memFullName")?.value || "").trim();
    const dobOrAge = (document.getElementById("memAge")?.value || "").trim();
    const gender = document.getElementById("memGender")?.value || "";
    const rel = document.getElementById("memRel")?.value || "Other";
    const mobile = (document.getElementById("memMobile")?.value || "").trim();
    const patientId = (document.getElementById("memPatientId")?.value || "").trim();

    if (!fullName || !dobOrAge) {
      App.showToast("Missing Details", "Please enter full name and age or date of birth.", "warning");
      return;
    }

    if (idx !== null && idx !== undefined) {
      const existing = this._wizard.data.members[idx];
      Object.assign(existing, {
        fullName: existing.isHead ? existing.fullName : fullName,
        relationship: existing.isHead ? existing.relationship : rel,
        dobOrAge,
        gender,
        mobile,
        patientId
      });
    } else {
      this._wizard.data.members.push({
        id: "MEM-" + Date.now(),
        fullName,
        relationship: rel,
        dobOrAge,
        gender,
        mobile,
        patientId,
        isHead: false
      });
    }
    this._wizard.data.totalMembers = this._wizard.data.members.length;
    App.closeModal();
    this.renderForm(document.getElementById("mainContent"), this._wizard.isEdit ? this._wizard.data.id : null);
  },

  removeWizardMember(idx) {
    this._wizard.data.members.splice(idx, 1);
    this._wizard.data.totalMembers = Math.max(1, this._wizard.data.members.length);
    this.renderForm(document.getElementById("mainContent"), this._wizard.isEdit ? this._wizard.data.id : null);
  },

  // --------------------------------------------------------------------------
  // 3. HOUSEHOLD DETAILS PAGE (Overview, Family Members, History)
  // --------------------------------------------------------------------------
  renderDetails(container, id, tab = "overview") {
    if (!container) return;
    const hh = DataStore.getHouseholdById(id);
    if (!hh) {
      container.innerHTML = `
        <div class="chw-empty-state">
          <i data-lucide="home"></i>
          <strong>Household not found</strong>
          <button type="button" class="btn btn-secondary" style="margin-top:10px;" onclick="window.location.hash='#households'">Back to Households</button>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    this._detailTab = ["overview", "members", "visits", "consents", "history"].includes(tab) ? tab : "overview";
    const esc = DataStore.escapeHtml;

    let tabHtml = "";
    if (this._detailTab === "overview") {
      tabHtml = `
        <div class="chw-form-grid">
          <div class="chw-info-tile"><div class="label">Household ID</div><div class="value font-mono">${esc(hh.id)}</div>${hh.tempId ? `<div class="sub">Temp ID: ${esc(hh.tempId)}</div>` : ""}</div>
          <div class="chw-info-tile"><div class="label">Sync Status</div><div class="value"><span class="chw-pill ${this._syncPillClass(hh.syncStatus)}">${esc(hh.syncStatus)}</span></div><div class="sub">Updated: ${esc(hh.lastUpdatedAt)}</div></div>
          <div class="chw-info-tile"><div class="label">Family Head</div><div class="value">${esc(hh.headName)}</div><div class="sub">${hh.members.length} registered member(s)</div></div>
          <div class="chw-info-tile"><div class="label">Contact Details</div><div class="value">${esc(hh.mobile)}</div><div class="sub">${hh.altMobile ? "Alt: " + esc(hh.altMobile) : "No alternate number"}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Address &amp; Landmark</div><div class="value">${esc(this._formatShortAddr(hh.address))}, ${esc(hh.address?.district || "")}, ${esc(hh.address?.state || "")} - ${esc(hh.address?.pin || "")}</div><div class="sub">${hh.address?.landmark ? "Landmark: " + esc(hh.address.landmark) : "No landmark added"}</div></div>
          <div class="chw-info-tile"><div class="label">GPS Location</div><div class="value">${hh.gps?.captured ? `${hh.gps.lat}, ${hh.gps.lng}` : "Not captured"}</div><div class="sub">${hh.gps?.captured ? "Captured: " + esc(hh.gps.capturedAt || "Yes") : "Manual address entry"}</div></div>
          <div class="chw-info-tile"><div class="label">Assigned CHW &amp; Date</div><div class="value">${esc(hh.assignedChwName)} (${esc(hh.assignedChwId)})</div><div class="sub">Registered: ${esc(hh.registrationDate)}</div></div>
        </div>
      `;
    } else if (this._detailTab === "members") {
      tabHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; gap:10px; flex-wrap:wrap;">
          <div class="body-text">Total registered members: <strong>${hh.members.length}</strong></div>
          <button type="button" class="btn btn-primary" onclick="Households.openDetailMemberModal('${esc(hh.id)}', null)" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="user-plus" style="width:14px; height:14px;"></i>
            <span>Add Member</span>
          </button>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${hh.members.map(m => {
            const linkedPt = m.patientId ? DataStore.getPatientById(m.patientId) : null;
            const regStatus = !m.patientId
              ? "Not Registered"
              : (linkedPt && linkedPt.syncStatus === "Pending Sync" ? "Pending Sync" : "Registered");
            const regPill = regStatus === "Registered" ? "success" : (regStatus === "Pending Sync" ? "warning" : "neutral");
            return `
            <div class="chw-member-row">
              <div>
                <div style="font-weight:600; font-size:13.5px; color:var(--text-primary); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span>${esc(m.fullName)}</span>
                  ${m.isHead ? `<span class="chw-pill neutral">Family Head</span>` : ""}
                  <span class="chw-pill ${regPill}">${regStatus}</span>
                </div>
                <div class="chw-list-meta">
                  ${esc(m.relationship)} &bull; ${esc(m.dobOrAge || "Age N/A")} &bull; ${esc(m.gender || "Gender N/A")}
                  ${m.mobile ? ` &bull; ${esc(m.mobile)}` : ""}
                  ${m.patientId ? ` &bull; Medora ID: <strong class="font-mono">${esc(m.patientId)}</strong>` : ""}
                </div>
              </div>
              <div class="chw-member-actions">
                ${m.patientId ? `
                  <button type="button" class="btn btn-primary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#patients/view/${esc(m.patientId)}'">
                    View Patient
                  </button>
                ` : `
                  <button type="button" class="btn btn-primary" style="padding:5px 10px; font-size:11.5px;" onclick="Patients.startFromHouseholdMember('${esc(hh.id)}', '${esc(m.id)}')">
                    Register Patient
                  </button>
                  <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="Patients.openLinkExistingForMember('${esc(hh.id)}', '${esc(m.id)}')">
                    Link Existing Patient
                  </button>
                `}
                <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="Households.openDetailMemberModal('${esc(hh.id)}', '${esc(m.id)}')">
                  Edit
                </button>
              </div>
            </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (this._detailTab === "consents") {
      tabHtml = Consent.renderHistoryList(
        DataStore.getConsentsByHousehold(hh.id),
        `Households.renderDetails(document.getElementById('mainContent'), '${esc(hh.id)}', 'consents');`
      );
    } else if (this._detailTab === "visits") {
      const hhVisits = DataStore.getVisitsByHousehold(hh.id);
      tabHtml = hhVisits.length
        ? hhVisits.map(v => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(v.patientName)} &bull; ${esc(v.purpose)}</div>
                <div class="chw-list-meta">${esc(v.id)} &bull; ${esc(v.scheduledDate)} ${esc(v.scheduledTime)} &bull; Status: <strong>${esc(v.status)}</strong></div>
              </div>
              <button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">View Visit</button>
            </div>
          `).join("")
        : `<div class="chw-empty-state"><strong>No home visits recorded for this household yet</strong></div>`;
    } else {
      const hist = hh.history || [];
      tabHtml = hist.length
        ? hist.map(item => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(item.action)}</div>
                <div class="chw-list-meta">${esc(item.detail)}</div>
                <div class="secondary-info" style="margin-top:3px;">${esc(item.timestamp)} &bull; Updated by: ${esc(item.by)}</div>
              </div>
            </div>
          `).join("")
        : `<div class="chw-empty-state"><strong>No history available</strong></div>`;
    }

    const initials = (hh.headName || "HH").split(" ").filter(Boolean).slice(0, 2).map(n => n[0].toUpperCase()).join("");
    const visitsCount = DataStore.getVisitsByHousehold(hh.id).length;
    const consentsCount = DataStore.getConsentsByHousehold(hh.id).length;

    container.innerHTML = `
      <div class="fade-in">
        <button type="button" class="chw-back-link" style="margin-bottom:10px;" onclick="window.location.hash='#households'">
          <i data-lucide="arrow-left"></i><span>Back to Households</span>
        </button>

        <!-- HOUSEHOLD BANNER CARD (EXACT PATIENT DETAILS / NURSE PORTAL LAYOUT) -->
        <div class="portal-card" style="margin-bottom:16px;">
          <div class="portal-card-body" style="padding:20px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
              <div style="display:flex; gap:16px; align-items:center;">
                <div style="width:56px; height:56px; border-radius:50%; background:#1D211F; color:#fff; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700; flex-shrink:0;">
                  ${esc(initials)}
                </div>
                <div>
                  <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <h2 style="font-size:20px; font-weight:700; margin:0; color:#111827;">${esc(hh.headName)} Family</h2>
                    <span class="badge-status ${hh.syncStatus === 'Synced' ? 'status-ready' : 'status-pending'}">${esc(hh.syncStatus)}</span>
                    <span class="cm-pill ${hh.gps?.captured ? 'cm-pill-verified' : 'cm-pill-pending'}"><span class="cm-dot"></span>${hh.gps?.captured ? "GPS Captured" : "Manual Address"}</span>
                  </div>
                  <div style="display:flex; gap:16px; margin-top:6px; font-size:12px; color:var(--text-secondary); flex-wrap:wrap;">
                    <span><strong>ID:</strong> ${esc(hh.id)}</span>
                    <span><strong>Head:</strong> ${esc(hh.headName)}</span>
                    <span><strong>Mobile:</strong> ${esc(hh.mobile || "—")}</span>
                    <span><strong>Members:</strong> ${hh.members.length}</span>
                    <span><strong>Area:</strong> ${esc(hh.address?.village || "—")}</span>
                    <span><strong>Registered:</strong> ${esc(hh.registrationDate || "—")}</span>
                  </div>
                </div>
              </div>

              <!-- Quick Action Buttons -->
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" onclick="Households.openDetailMemberModal('${esc(hh.id)}', null)">
                  <i data-lucide="user-plus" style="width:14px; height:14px;"></i> Add Member
                </button>
                <button type="button" class="btn btn-secondary" onclick="window.location.hash='#households/edit/${esc(hh.id)}'">
                  <i data-lucide="file-pen-line" style="width:14px; height:14px;"></i> Edit Household
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- ICON-BACKED WORKSPACE TAB BAR (EXACT NURSE PORTAL .portal-tabs) -->
        <div class="portal-tabs" style="margin-bottom:16px;">
          <button type="button" class="portal-tab ${this._detailTab === 'overview' ? 'active' : ''}" onclick="Households.renderDetails(document.getElementById('mainContent'), '${esc(hh.id)}', 'overview')">
            <i data-lucide="home"></i><span>Overview</span>
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'members' ? 'active' : ''}" onclick="Households.renderDetails(document.getElementById('mainContent'), '${esc(hh.id)}', 'members')">
            <i data-lucide="users"></i><span>Family Members</span>
            <span class="portal-tab-badge">${hh.members.length}</span>
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'visits' ? 'active' : ''}" onclick="Households.renderDetails(document.getElementById('mainContent'), '${esc(hh.id)}', 'visits')">
            <i data-lucide="calendar-check"></i><span>Visit History</span>
            ${visitsCount > 0 ? `<span class="portal-tab-badge">${visitsCount}</span>` : ""}
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'consents' ? 'active' : ''}" onclick="Households.renderDetails(document.getElementById('mainContent'), '${esc(hh.id)}', 'consents')">
            <i data-lucide="shield-check"></i><span>Consent History</span>
            ${consentsCount > 0 ? `<span class="portal-tab-badge">${consentsCount}</span>` : ""}
          </button>
          <button type="button" class="portal-tab ${this._detailTab === 'history' ? 'active' : ''}" onclick="Households.renderDetails(document.getElementById('mainContent'), '${esc(hh.id)}', 'history')">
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
  },

  openDetailMemberModal(householdId, memberId) {
    const hh = DataStore.getHouseholdById(householdId);
    if (!hh) return;
    const isEdit = !!memberId;
    const m = isEdit ? hh.members.find(x => x.id === memberId) : {
      fullName: "",
      relationship: "Child",
      dobOrAge: "",
      gender: "Female",
      mobile: "",
      patientId: "",
      isHead: false
    };
    const esc = DataStore.escapeHtml;

    App.openModal(
      isEdit ? "Edit Family Member" : "Add Family Member",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="detMemName">Full Name *</label>
          <input type="text" id="detMemName" value="${esc(m.fullName)}" ${m.isHead ? "readonly" : ""}>
        </div>
        <div class="chw-form-field">
          <label for="detMemRel">Relationship *</label>
          <select id="detMemRel" ${m.isHead ? "disabled" : ""}>
            ${["Self (Family Head)", "Spouse", "Son", "Daughter", "Child", "Parent", "Sibling", "Other"].map(r =>
              `<option value="${r}" ${m.relationship === r ? "selected" : ""}>${r}</option>`
            ).join("")}
          </select>
        </div>
        <div class="chw-form-field">
          <label for="detMemAge">Date of Birth or Age *</label>
          <input type="text" id="detMemAge" value="${esc(m.dobOrAge)}" placeholder="e.g. 28 yrs">
        </div>
        <div class="chw-form-field">
          <label for="detMemGender">Gender *</label>
          <select id="detMemGender">
            ${["Female", "Male", "Other"].map(g =>
              `<option value="${g}" ${m.gender === g ? "selected" : ""}>${g}</option>`
            ).join("")}
          </select>
        </div>
        <div class="chw-form-field">
          <label for="detMemMobile">Mobile Number (Optional)</label>
          <input type="tel" id="detMemMobile" value="${esc(m.mobile || "")}">
        </div>
        <div class="chw-form-field">
          <label for="detMemPid">Existing Medora Patient ID (Optional)</label>
          <input type="text" id="detMemPid" value="${esc(m.patientId || "")}" placeholder="e.g. MED-PT-4102">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Households.saveDetailMember('${esc(householdId)}', ${isEdit ? `'${esc(memberId)}'` : 'null'})">Save Member</button>
      `
    );
  },

  saveDetailMember(householdId, memberId) {
    const fullName = (document.getElementById("detMemName")?.value || "").trim();
    const relationship = document.getElementById("detMemRel")?.value || "Other";
    const dobOrAge = (document.getElementById("detMemAge")?.value || "").trim();
    const gender = document.getElementById("detMemGender")?.value || "";
    const mobile = (document.getElementById("detMemMobile")?.value || "").trim();
    const patientId = (document.getElementById("detMemPid")?.value || "").trim();

    if (!fullName || !dobOrAge) {
      App.showToast("Missing Details", "Please enter full name and age or date of birth.", "warning");
      return;
    }

    DataStore.addOrUpdateMember(
      householdId,
      { id: memberId, fullName, relationship, dobOrAge, gender, mobile, patientId },
      !!memberId
    );
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Saved", memberId ? "Family member updated." : "Family member added.", "success");
    this.renderDetails(document.getElementById("mainContent"), householdId, "members");
  }
};

window.Households = Households;
