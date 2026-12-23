/**
 * PAGES.JS — USER PROFILE (CHW-P1-022), SETTINGS (ACCOUNT, DEVICE SECURITY, SYNC) & HELP
 * Replicates Medora Nurse Portal design structure & tokens.
 */

const Pages = {
  _profileTab: "personal", // personal | area | supervisor | shift | leave
  _editingProfile: false,
  _leaveSubTab: "requests", // requests | schedule | holidays

  // --------------------------------------------------------------------------
  // 1. USER PROFILE (CHW-P1-022)
  // --------------------------------------------------------------------------
  renderProfile(container, tab = "") {
    if (!container) return;
    if (["personal", "area", "supervisor", "shift", "leave"].includes(tab)) this._profileTab = tab;

    const prof = DataStore.getProfile();
    const hr = DataStore.getHrProfile();
    const esc = DataStore.escapeHtml;
    const initials = (prof.name || "CW").split(" ").filter(Boolean).map(n => n[0]).join("").slice(0, 2).toUpperCase();

    let bodyHtml = "";
    if (this._profileTab === "personal") {
      const ro = this._editingProfile ? "" : "readonly";
      bodyHtml = `
        <div class="chw-profile-header-card">
          <div class="chw-avatar-lg">${esc(initials)}</div>
          <div style="flex:1;">
            <div style="font-size:17px; font-weight:700; color:var(--text-primary);">${esc(prof.name)}</div>
            <div style="font-size:12.5px; color:var(--text-secondary); margin-top:2px;">${esc(prof.roleTitle)} &bull; ${esc(hr.department)}</div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">Employee ID: ${esc(hr.employeeId)} &bull; Staff ID: ${esc(prof.id)} &bull; ${esc(hr.employmentStatus)}</div>
          </div>
          <div class="chw-visit-actions">
            ${this._editingProfile ? `
              <button type="button" class="btn btn-secondary" onclick="Pages._editingProfile=false; Pages.renderProfile(document.getElementById('mainContent'));">Cancel</button>
              <button type="button" class="btn btn-primary" id="saveProfileBtn">Save Changes</button>
            ` : `
              <button type="button" class="btn btn-secondary" onclick="Pages.openCorrectionModal()">Request Correction</button>
              <button type="button" class="btn btn-primary" onclick="Pages._editingProfile=true; Pages.renderProfile(document.getElementById('mainContent'));">Edit Profile</button>
            `}
          </div>
        </div>

        <h3 style="font-size:14px; font-weight:700; margin-bottom:10px;">Personal Information</h3>
        <div class="chw-form-grid" style="margin-bottom:18px;">
          <div class="chw-form-field"><label for="profName">Full Name</label><input type="text" id="profName" value="${esc(prof.name)}" ${ro}></div>
          <div class="chw-form-field"><label>Employee ID / Staff ID (Read-only)</label><input type="text" value="${esc(hr.employeeId)} / ${esc(prof.id)}" readonly></div>
          <div class="chw-form-field"><label for="profMobile">Mobile Number</label><input type="tel" id="profMobile" value="${esc(prof.mobile)}" ${ro}></div>
          <div class="chw-form-field"><label for="profEmail">Email Address</label><input type="email" id="profEmail" value="${esc(prof.email)}" ${ro}></div>
          <div class="chw-form-field"><label>Date of Birth (Read-only)</label><input type="text" value="${esc(hr.dob)}" readonly></div>
          <div class="chw-form-field"><label>Gender (Read-only)</label><input type="text" value="${esc(hr.gender)}" readonly></div>
          <div class="chw-form-field" style="grid-column:1 / -1;"><label for="profAddr">Residential Address</label><input type="text" id="profAddr" value="${esc(hr.residentialAddress)}" ${ro}></div>
        </div>

        <h3 style="font-size:14px; font-weight:700; margin-bottom:10px;">Professional Information (HR Record)</h3>
        <div class="chw-form-grid">
          <div class="chw-form-field"><label>Role</label><input type="text" value="Community Health Worker" readonly></div>
          <div class="chw-form-field"><label>Department</label><input type="text" value="${esc(hr.department)}" readonly></div>
          <div class="chw-form-field"><label>Assigned Hospital</label><input type="text" value="${esc(prof.facility)}" readonly></div>
          <div class="chw-form-field"><label>Employee Type</label><input type="text" value="${esc(hr.employeeType)}" readonly></div>
          <div class="chw-form-field"><label>Joining Date</label><input type="text" value="${esc(hr.joiningDate)}" readonly></div>
          <div class="chw-form-field"><label>Employment Status</label><input type="text" value="${esc(hr.employmentStatus)}" readonly></div>
        </div>
      `;
    } else if (this._profileTab === "area") {
      bodyHtml = `
        <div class="chw-form-grid">
          <div class="chw-info-tile"><div class="label">District / City</div><div class="value">${esc(hr.district)} &bull; ${esc(hr.cityVillage)}</div></div>
          <div class="chw-info-tile"><div class="label">Ward / Community</div><div class="value">${esc(hr.ward)}</div><div class="sub">Start date: ${esc(hr.assignmentStartDate)}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;">
            <div class="label">Assigned Localities / Coverage Areas</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
              ${(hr.localities || []).map(l => `<span class="chw-pill neutral">${esc(l)}</span>`).join("")}
            </div>
          </div>
        </div>
        <div style="margin-top:14px;"><button type="button" class="btn btn-secondary" onclick="Pages.openCorrectionModal('Assigned Area')">Request Assignment Correction</button></div>
      `;
    } else if (this._profileTab === "supervisor") {
      const sup = hr.supervisor;
      bodyHtml = `
        <div class="chw-form-grid">
          <div class="chw-info-tile"><div class="label">Supervisor Name</div><div class="value">${esc(sup.name)}</div><div class="sub">${esc(sup.employeeId)}</div></div>
          <div class="chw-info-tile"><div class="label">Designation &amp; Department</div><div class="value">${esc(sup.designation)}</div><div class="sub">${esc(sup.department)}</div></div>
          <div class="chw-info-tile"><div class="label">Official Contact</div><div class="value">${esc(sup.phone)}</div><div class="sub">${esc(sup.email)}</div></div>
        </div>
        <div class="chw-visit-actions" style="margin-top:14px;">
          <a class="btn btn-primary" href="tel:${esc(sup.phone)}">Call Supervisor</a>
          <button type="button" class="btn btn-secondary" onclick="Pages.openCorrectionModal('Supervisor Details')">Request Correction</button>
        </div>
      `;
    } else if (this._profileTab === "shift") {
      const sh = hr.shift;
      bodyHtml = `
        <div class="chw-form-grid" style="margin-bottom:14px;">
          <div class="chw-info-tile"><div class="label">Today's Shift</div><div class="value">${esc(sh.today)}</div><div class="sub">${esc(sh.duty)}</div></div>
          <div class="chw-info-tile"><div class="label">Weekly Off</div><div class="value">${esc(sh.weeklyOff)}</div><div class="sub">Connected to HR Roster (demo)</div></div>
        </div>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Day</th><th>Shift Timing</th><th>Duty Type</th></tr></thead>
          <tbody>${sh.schedule.map(s => `<tr><td><strong>${esc(s.day)}</strong></td><td>${esc(s.time)}</td><td>${esc(s.type)}</td></tr>`).join("")}</tbody>
        </table></div>
      `;
    } else {
      const lv = hr.leaves;
      bodyHtml = `
        <div class="chw-form-grid" style="margin-bottom:14px;">
          <div class="chw-info-tile"><div class="label">Casual Leave Balance</div><div class="value">${lv.balance.casual} days</div></div>
          <div class="chw-info-tile"><div class="label">Sick Leave Balance</div><div class="value">${lv.balance.sick} days</div></div>
          <div class="chw-info-tile"><div class="label">Annual Leave Balance</div><div class="value">${lv.balance.annual} days</div></div>
        </div>
        <div style="margin-bottom:12px;"><button type="button" class="btn btn-primary" onclick="Pages.openApplyLeaveModal()">+ Apply for Leave</button></div>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>ID</th><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${lv.requests.map(r => `
            <tr>
              <td class="font-mono">${esc(r.id)}</td><td>${esc(r.type)}</td><td>${esc(r.from)}</td><td>${esc(r.to)}</td><td>${esc(r.reason)}</td>
              <td><span class="chw-pill ${r.status === 'Approved' ? 'success' : 'warning'}">${esc(r.status)}</span></td>
              <td>${r.status === "Pending Approval" ? `<button type="button" class="btn btn-secondary" style="padding:4px 8px; font-size:11.5px;" onclick="DataStore.requestCancelLeave('${esc(r.id)}'); Pages.renderProfile(document.getElementById('mainContent'), 'leave');">Cancel</button>` : "—"}</td>
            </tr>`).join("")}
          </tbody>
        </table></div>
      `;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <h1 class="page-heading">My Profile</h1>
            <p class="body-text">Personal details, assigned area, supervisor, shifts, and leaves.</p>
          </div>
          <button type="button" class="btn btn-secondary" onclick="window.location.hash='#settings/account'">Change Password</button>
        </div>
        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._profileTab === 'personal' ? 'active' : ''}" onclick="Pages.renderProfile(document.getElementById('mainContent'), 'personal')">Personal &amp; Job</button>
          <button type="button" class="chw-tab-btn ${this._profileTab === 'area' ? 'active' : ''}" onclick="Pages.renderProfile(document.getElementById('mainContent'), 'area')">Assigned Area</button>
          <button type="button" class="chw-tab-btn ${this._profileTab === 'supervisor' ? 'active' : ''}" onclick="Pages.renderProfile(document.getElementById('mainContent'), 'supervisor')">Supervisor</button>
          <button type="button" class="chw-tab-btn ${this._profileTab === 'shift' ? 'active' : ''}" onclick="Pages.renderProfile(document.getElementById('mainContent'), 'shift')">Shift Details</button>
          <button type="button" class="chw-tab-btn ${this._profileTab === 'leave' ? 'active' : ''}" onclick="Pages.renderProfile(document.getElementById('mainContent'), 'leave')">Leaves</button>
        </div>
        <div class="chw-settings-panel">${bodyHtml}</div>
      </div>
    `;

    document.getElementById("saveProfileBtn")?.addEventListener("click", () => {
      const name = (document.getElementById("profName").value || "").trim();
      const email = (document.getElementById("profEmail").value || "").trim().toLowerCase();
      const mobile = (document.getElementById("profMobile").value || "").replace(/[\s\-()]/g, "").replace(/^\+91/, "");
      const addr = (document.getElementById("profAddr").value || "").trim();
      if (!name || !Auth.isValidEmail(email) || !Auth.isValidMobile(mobile)) {
        App.showToast("Check Details", "Enter valid name, email, and 10-digit mobile.", "warning");
        return;
      }
      DataStore.updateProfile({ name, email, mobile });
      DataStore.getHrProfile().residentialAddress = addr;
      DataStore.save();
      this._editingProfile = false;
      App.syncProfileUI();
      App.showToast("Profile Saved", "Updated authorized personal details.", "success");
      this.renderProfile(container, "personal");
    });

    if (window.lucide) lucide.createIcons();
  },

  openCorrectionModal(field = "Personal / Official Record") {
    App.openModal(
      "Request Information Correction",
      `<div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="corField">Section</label><input type="text" id="corField" value="${DataStore.escapeHtml(field)}"></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="corDetails">Correction Needed *</label><input type="text" id="corDetails" placeholder="Describe the change needed"></div>
      </div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="DataStore.requestProfileCorrection(document.getElementById('corField').value, document.getElementById('corDetails').value); App.closeModal(); App.showToast('Sent','Correction request logged for HR/Admin review (simulated).','success');">Submit Request</button>`
    );
  },

  openApplyLeaveModal(prefillDate = "", prefillReason = "") {
    const defDate = prefillDate || DataStore.todayISO();
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Apply for Leave",
      `<div class="chw-form-grid">
        <div class="chw-form-field"><label for="lvType">Leave Type</label><select id="lvType"><option>Casual Leave</option><option>Sick Leave</option><option>Annual Leave</option></select></div>
        <div class="chw-form-field"><label for="lvFrom">From Date *</label><input type="date" id="lvFrom" value="${esc(defDate)}"></div>
        <div class="chw-form-field"><label for="lvTo">To Date *</label><input type="date" id="lvTo" value="${esc(defDate)}"></div>
        <div class="chw-form-field"><label for="lvReason">Reason *</label><input type="text" id="lvReason" placeholder="Brief reason" value="${esc(prefillReason)}"></div>
      </div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="Pages.submitLeave()">Submit Request</button>`
    );
  },

  submitLeave() {
    const reason = (document.getElementById("lvReason")?.value || "").trim();
    if (!reason) { App.showToast("Reason Required", "Enter a short reason.", "warning"); return; }
    DataStore.applyLeave({
      type: document.getElementById("lvType")?.value || "Casual Leave",
      from: document.getElementById("lvFrom")?.value,
      to: document.getElementById("lvTo")?.value,
      reason
    });
    App.closeModal();
    App.showToast("Leave Submitted", "Sent to HR approval workflow (simulated).", "success");
    const main = document.getElementById("mainContent");
    if ((window.location.hash || "").startsWith("#settings")) {
      this._leaveSubTab = "requests";
      this.renderSettings(main, "leaves");
    } else {
      this.renderProfile(main, "leave");
    }
  },

  // --------------------------------------------------------------------------
  // 2. SETTINGS (Matches Nurse Portal settings-v2-* design system)
  // --------------------------------------------------------------------------
  togglePasswordVisibility(inputId, iconId) {
    const inp = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (!inp) return;
    const isPw = inp.type === "password";
    inp.type = isPw ? "text" : "password";
    if (icon) {
      icon.setAttribute("data-lucide", isPw ? "eye-off" : "eye");
      if (window.lucide) lucide.createIcons();
    }
  },

  renderSettings(container, activeTab = "notifications") {
    setTimeout(() => {
      try {
        if (!container || !window.MedoraSettingsV2) return;
        let host = container.querySelector("#medoraHrSettingsV2Mount");
        if (!host) {
          host = document.createElement("div");
          host.id = "medoraHrSettingsV2Mount";
          host.style.marginTop = "18px";
          container.appendChild(host);
          const prof = (window.DataStore && DataStore.get && DataStore.get().profile) || {};
          window.MedoraSettingsV2.render(host, {
            name: prof.name || "Community Health Worker",
            accountId: prof.employeeId || prof.id || "",
            employeeId: prof.employeeId || prof.id || "",
            role: prof.role || "CHW",
            department: prof.department || "Community Health",
            email: prof.email || ""
          }, { portal: "chw-portal" });
        }
      } catch (_e) {}
    }, 0);
    if (!container) return;
    const tabMap = {
      account: "notifications",
      preferences: "notifications",
      security: "password"
    };
    const normalized = tabMap[activeTab] || activeTab;
    const tab = ["leaves", "notifications", "language", "password", "devices", "sync"].includes(normalized)
      ? normalized
      : "notifications";

    const settings = DataStore.getSettings();
    const prof = DataStore.getProfile();
    const hr = DataStore.getHrProfile();
    const esc = DataStore.escapeHtml;
    const initials = (prof.name || "CW").split(" ").filter(Boolean).map(n => n[0]).join("").slice(0, 2).toUpperCase();

    const navItems = [
      { id: "leaves", label: "Leave & Schedule", icon: "calendar-days", route: "#settings/leaves" },
      { id: "notifications", label: "Notification Preferences", icon: "bell", route: "#settings/notifications" },
      { id: "language", label: "Language & Regional", icon: "globe", route: "#settings/language" },
      { id: "password", label: "Change Password", icon: "lock", route: "#settings/password" },
      { id: "devices", label: "Device Security", icon: "smartphone", route: "#settings/devices" },
      { id: "sync", label: "Synchronization", icon: "refresh-cw", route: "#settings/sync" }
    ];

    let rightPanelHtml = "";
    if (tab === "leaves") {
      const lv = hr.leaves || { balance: { annual: 0, sick: 0, casual: 0 }, requests: [] };
      const reqs = lv.requests || [];
      const bal = lv.balance || { annual: 0, sick: 0, casual: 0 };
      const pendingCount = reqs.filter(r => r.status === "Pending Approval").length;
      const sh = hr.shift || { today: "08:00 AM – 04:00 PM", duty: "Field Visits", weeklyOff: "Sunday", schedule: [] };
      const subTab = ["requests", "schedule", "holidays"].includes(this._leaveSubTab) ? this._leaveSubTab : "requests";
      const hols = [
        { date: "25 Dec 2026", isoDate: "2026-12-25", day: "Friday", name: "Christmas Day", type: "Public Holiday", policy: "On-call emergency coverage" },
        { date: "01 Jan 2027", isoDate: "2027-01-01", day: "Friday", name: "New Year's Day", type: "Public Holiday", policy: "Reduced field duty" },
        { date: "26 Jan 2027", isoDate: "2027-01-26", day: "Tuesday", name: "Republic Day", type: "Public Holiday", policy: "Facility closed; emergency only" },
        { date: "08 Mar 2027", isoDate: "2027-03-08", day: "Monday", name: "International Women's Day", type: "Optional Holiday", policy: "Supervisor approval required" }
      ];

      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Leave &amp; Field Schedule</h2>
            <p class="settings-v2-panel-sub">Track remaining leave balances, view weekly field duty schedule, upcoming holidays, and apply for leave.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="Pages.openApplyLeaveModal()" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="calendar-plus" style="width:14px; height:14px;"></i> Apply for Leave
          </button>
        </div>

        <!-- COMPACT LEAVE BALANCE SUMMARY STRIP -->
        <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; margin-bottom:16px;">
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Annual Leave</div>
            <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.annual} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">days left</span></div>
          </div>
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Sick Leave</div>
            <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.sick} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">days left</span></div>
          </div>
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Casual Leave</div>
            <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.casual} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">days left</span></div>
          </div>
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Pending Requests</div>
            <div style="font-size:18px; font-weight:700; color:${pendingCount > 0 ? '#D97706' : '#111827'}; margin-top:2px;">${pendingCount} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">awaiting</span></div>
          </div>
        </div>

        <!-- SUB-TABS -->
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:14px; border-bottom:1px solid #E5E7EB; padding-bottom:10px;">
          <button type="button" class="cp-pill ${subTab === 'requests' ? 'active' : ''}" onclick="Pages._leaveSubTab='requests'; Pages.renderSettings(document.getElementById('mainContent'), 'leaves');">
            My Leave Requests (${reqs.length})
          </button>
          <button type="button" class="cp-pill ${subTab === 'schedule' ? 'active' : ''}" onclick="Pages._leaveSubTab='schedule'; Pages.renderSettings(document.getElementById('mainContent'), 'leaves');">
            Weekly Schedule
          </button>
          <button type="button" class="cp-pill ${subTab === 'holidays' ? 'active' : ''}" onclick="Pages._leaveSubTab='holidays'; Pages.renderSettings(document.getElementById('mainContent'), 'leaves');">
            Hospital Holidays (${hols.length})
          </button>
        </div>

        ${subTab === "schedule" ? `
          <div class="settings-v2-form-grid" style="margin-bottom:14px;">
            <div class="chw-info-tile"><div class="label">Today's Shift</div><div class="value">${esc(sh.today)}</div><div class="sub">${esc(sh.duty)}</div></div>
            <div class="chw-info-tile"><div class="label">Weekly Off</div><div class="value">${esc(sh.weeklyOff)}</div><div class="sub">Connected to HR Roster (simulated)</div></div>
          </div>
          <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Day</th>
                  <th style="padding:10px 14px;">Shift Timing</th>
                  <th style="padding:10px 14px;">Duty Type</th>
                </tr>
              </thead>
              <tbody>
                ${(sh.schedule || []).map(s => `
                  <tr style="cursor:default;">
                    <td style="padding:11px 14px; font-weight:600; color:#111827;">${esc(s.day)}</td>
                    <td style="padding:11px 14px; color:#374151;">${esc(s.time)}</td>
                    <td style="padding:11px 14px; color:#4B5563;">${esc(s.type)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : subTab === "holidays" ? `
          <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Date</th>
                  <th style="padding:10px 14px;">Holiday Name</th>
                  <th style="padding:10px 14px;">Category</th>
                  <th style="padding:10px 14px;">Field Policy</th>
                  <th style="padding:10px 14px; text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${hols.map(h => `
                  <tr style="cursor:default;">
                    <td style="padding:11px 14px; white-space:nowrap;">
                      <strong style="color:#111827; font-size:12.5px;">${esc(h.date)}</strong>
                      <div class="cp-patient-meta">${esc(h.day)}</div>
                    </td>
                    <td style="padding:11px 14px; font-weight:600; color:#111827; font-size:12.5px;">${esc(h.name)}</td>
                    <td style="padding:11px 14px; white-space:nowrap;">
                      <span style="display:inline-flex; padding:2px 8px; border-radius:5px; font-size:11px; font-weight:600; ${h.type === 'Public Holiday' ? 'background:#ECFDF5; color:#047857;' : 'background:#F3F4F6; color:#4B5563;'}">${esc(h.type)}</span>
                    </td>
                    <td style="padding:11px 14px; font-size:12px; color:#4B5563;">${esc(h.policy)}</td>
                    <td style="padding:11px 14px; text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-sm btn-secondary" onclick="Pages.openApplyLeaveModal('${esc(h.isoDate)}', '${esc(h.name)} Holiday Off')" style="padding:4px 10px; font-size:11.5px;">
                        Request Off
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Leave Type</th>
                  <th style="padding:10px 14px;">Dates</th>
                  <th style="padding:10px 14px;">Reason</th>
                  <th style="padding:10px 14px;">Status</th>
                  <th style="padding:10px 14px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${reqs.length === 0 ? `
                  <tr><td colspan="5" style="text-align:center; padding:28px; color:#6B7280;">No leave requests submitted yet. Click <strong>Apply for Leave</strong> above.</td></tr>
                ` : reqs.map(r => {
                  const stStyle = r.status === "Approved"
                    ? "background:#DCFCE7; color:#15803D;"
                    : r.status === "Cancelled" || r.status === "Cancellation Requested"
                      ? "background:#F3F4F6; color:#6B7280;"
                      : "background:#FEF3C7; color:#92400E;";
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:11px 14px;">
                        <div style="font-weight:600; font-size:12.5px; color:#111827;">${esc(r.type)}</div>
                        <div class="cp-patient-meta">${esc(r.id)}</div>
                      </td>
                      <td style="padding:11px 14px; white-space:nowrap;">
                        <div style="font-weight:600; font-size:12.5px; color:#111827;">${esc(r.from)}${r.to && r.to !== r.from ? ` &rarr; ${esc(r.to)}` : ''}</div>
                      </td>
                      <td style="padding:11px 14px; font-size:12px; color:#374151;">${esc(r.reason || '—')}</td>
                      <td style="padding:11px 14px; white-space:nowrap;">
                        <span style="display:inline-flex; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; ${stStyle}">${esc(r.status)}</span>
                      </td>
                      <td style="padding:11px 14px; text-align:right; white-space:nowrap;">
                        ${r.status === "Pending Approval" ? `
                          <button type="button" class="btn btn-sm btn-secondary" onclick="DataStore.requestCancelLeave('${esc(r.id)}'); Pages.renderSettings(document.getElementById('mainContent'), 'leaves');" style="padding:4px 9px; font-size:11.5px; color:#B91C1C; border-color:#FECACA;">Cancel</button>
                        ` : '—'}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      `;
    } else if (tab === "notifications") {
      const n = settings.notifications || {};
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Configure fieldwork visit reminders, urgent patient alerts and SMS fallback options</p>
          </div>
          <button type="button" class="settings-v2-save-btn" id="saveNotifPrefsBtn">Save Preferences</button>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Visit Reminders</div>
            <div class="pref-desc">Receive reminders before scheduled household visits and follow-up tasks.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="notifVisit" ${n.visitReminders ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Urgent Patient Alerts</div>
            <div class="pref-desc">Instant alerts for abnormal vitals, overdue critical follow-ups and emergency escalations.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="notifUrgent" ${n.urgentAlerts ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Critical Safety Alerts (Always Enforced)</div>
            <div class="pref-desc">High-priority red alerts remain visible until acknowledged and managed.</div>
          </div>
          <label class="switch">
            <input type="checkbox" checked disabled>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">SMS Fallback</div>
            <div class="pref-desc">Deliver critical escalation and visit alerts via SMS when mobile data is unavailable.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="notifSms" ${n.smsFallback ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
      `;
    } else if (tab === "language") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Language &amp; Regional Preferences</h2>
            <p class="settings-v2-panel-sub">Select portal display language and regional formatting for fieldwork records</p>
          </div>
          <button type="button" class="settings-v2-save-btn" id="saveLangPrefsBtn">Save Language Settings</button>
        </div>

        <div class="settings-v2-form-grid" style="margin-bottom:20px;">
          <div class="settings-v2-field">
            <label for="langSelect">Preferred Language *</label>
            <select id="langSelect">
              ${["English", "Hindi", "Marathi", "Gujarati", "Tamil"].map(l => `<option value="${l}" ${settings.language === l ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="settings-v2-field">
            <label for="setTimeFormat">Time Format</label>
            <select id="setTimeFormat">
              <option value="12-hour" ${(settings.timeFormat || "12-hour") === "12-hour" ? "selected" : ""}>12-hour (e.g. 02:30 PM)</option>
              <option value="24-hour" ${settings.timeFormat === "24-hour" ? "selected" : ""}>24-hour (e.g. 14:30)</option>
            </select>
          </div>
          <div class="settings-v2-field">
            <label for="setDateFormat">Date Format</label>
            <select id="setDateFormat">
              <option value="DD/MM/YYYY" ${(settings.dateFormat || "DD/MM/YYYY") === "DD/MM/YYYY" ? "selected" : ""}>DD/MM/YYYY (Standard)</option>
              <option value="MM/DD/YYYY" ${settings.dateFormat === "MM/DD/YYYY" ? "selected" : ""}>MM/DD/YYYY</option>
              <option value="YYYY-MM-DD" ${settings.dateFormat === "YYYY-MM-DD" ? "selected" : ""}>YYYY-MM-DD (ISO)</option>
            </select>
          </div>
          <div class="settings-v2-field">
            <label for="setDisplayDensity">Display Density</label>
            <select id="setDisplayDensity">
              <option value="Comfortable" ${(settings.displayDensity || "Comfortable") === "Comfortable" ? "selected" : ""}>Comfortable (Spacious View)</option>
              <option value="Compact" ${settings.displayDensity === "Compact" ? "selected" : ""}>Compact (High Density)</option>
            </select>
          </div>
        </div>
      `;
    } else if (tab === "password") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password &amp; Security</h2>
            <p class="settings-v2-panel-sub">Update account credentials and review password security requirements</p>
          </div>
          <button type="submit" form="settingsPwForm" class="settings-v2-save-btn">Update Password</button>
        </div>

        <div style="background:#F8FAF9; border:1px solid #E5E7EB; border-radius:8px; padding:12px 16px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:12.5px;">
          <div>
            <span style="color:#6B7280;">Account Security:</span>
            <strong style="color:#15803D; margin-left:6px;">Active CHW Demo Credentials</strong>
          </div>
          <span style="color:#6B7280;">Minimum 8 characters with uppercase, numeric &amp; symbol</span>
        </div>

        <form id="settingsPwForm" class="settings-v2-form-grid" novalidate>
          <div class="settings-v2-field" style="grid-column:1 / -1;">
            <label for="curPwInput">Current Password *</label>
            <div style="position:relative;">
              <input type="password" id="curPwInput" placeholder="Enter current password" style="padding-right:36px;" required>
              <i data-lucide="eye" id="chwPwEye1" style="position:absolute; right:12px; top:12px; width:15px; height:15px; cursor:pointer; color:#6B7280;" onclick="Pages.togglePasswordVisibility('curPwInput', 'chwPwEye1')"></i>
            </div>
          </div>

          <div class="settings-v2-field">
            <label for="setNewPwInput">New Password *</label>
            <div style="position:relative;">
              <input type="password" id="setNewPwInput" placeholder="Enter new password (min. 8 characters)" style="padding-right:36px;" required>
              <i data-lucide="eye" id="chwPwEye2" style="position:absolute; right:12px; top:12px; width:15px; height:15px; cursor:pointer; color:#6B7280;" onclick="Pages.togglePasswordVisibility('setNewPwInput', 'chwPwEye2')"></i>
            </div>
          </div>

          <div class="settings-v2-field">
            <label for="setConfirmPwInput">Confirm New Password *</label>
            <div style="position:relative;">
              <input type="password" id="setConfirmPwInput" placeholder="Re-enter new password" style="padding-right:36px;" required>
              <i data-lucide="eye" id="chwPwEye3" style="position:absolute; right:12px; top:12px; width:15px; height:15px; cursor:pointer; color:#6B7280;" onclick="Pages.togglePasswordVisibility('setConfirmPwInput', 'chwPwEye3')"></i>
            </div>
          </div>
        </form>
      `;
    } else if (tab === "devices") {
      const devices = DataStore.getDevices();
      const incidents = DataStore.get().securityIncidents || [];
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Device Security &amp; Lost Device Management</h2>
            <p class="settings-v2-panel-sub">Manage registered field devices, revoke access immediately, or request a simulated remote wipe</p>
          </div>
        </div>

        <div class="chw-table-wrap" style="margin-bottom:20px;"><table class="chw-table">
          <thead><tr><th>Device</th><th>Type / OS</th><th>Registered</th><th>Last Active</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${devices.map(d => `
              <tr>
                <td><strong>${esc(d.name)}</strong>${d.isCurrent ? ` <span class="chw-pill neutral">This Device</span>` : ""}</td>
                <td>${esc(d.type)} &bull; ${esc(d.os)}</td>
                <td>${esc(d.registeredDate)}</td>
                <td>${esc(d.lastActiveAt)}</td>
                <td><span class="chw-pill ${d.status === 'Active' ? 'success' : (d.status === 'Signed Out' ? 'neutral' : 'danger')}">${esc(d.status)}</span></td>
                <td>
                  <div class="chw-visit-actions">
                    ${d.status === "Active" ? `<button type="button" class="btn btn-secondary" style="padding:4px 8px; font-size:11.5px;" onclick="DataStore.signOutDevice('${esc(d.id)}'); Pages.renderSettings(document.getElementById('mainContent'), 'devices');">Sign Out</button>` : ""}
                    ${d.status === "Active" || d.status === "Signed Out" ? `<button type="button" class="btn btn-danger" style="padding:4px 8px; font-size:11.5px;" onclick="Pages.openLostDeviceModal('${esc(d.id)}')">Report Lost/Stolen</button>` : ""}
                    ${d.status === "Lost" || d.status === "Stolen" ? `
                      <button type="button" class="btn btn-danger" style="padding:4px 8px; font-size:11.5px;" onclick="Pages.openRemoteWipeModal('${esc(d.id)}')">Request Remote Wipe</button>
                      <button type="button" class="btn btn-secondary" style="padding:4px 8px; font-size:11.5px;" onclick="DataStore.requestDeviceRecovery('${esc(d.id)}'); App.showToast('Requested','Recovery request sent for security approval.','info'); Pages.renderSettings(document.getElementById('mainContent'), 'devices');">Request Recovery</button>
                    ` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table></div>

        <div style="border-top:1px solid #E5E7EB; padding-top:16px;">
          <h3 style="font-size:14.5px; font-weight:700; color:#171717; margin:0 0 10px 0;">Security Incident History</h3>
          ${incidents.length ? incidents.map(i => `
            <div class="pref-row">
              <div class="pref-info">
                <div class="pref-title">${esc(i.incidentType)} — ${esc(i.deviceName)} (<span class="font-mono">${esc(i.refNo)}</span>)</div>
                <div class="pref-desc">${esc(i.revocationStatus)} &bull; Remote: ${esc(i.remoteWipeStatus)} &bull; ${esc(i.reportedAt)}</div>
              </div>
              <span class="chw-pill ${i.status === 'Access Revoked' ? 'danger' : 'warning'}">${esc(i.status)}</span>
            </div>
          `).join("") : `<div class="secondary-info">No security incidents reported.</div>`}
        </div>
      `;
    } else {
      const s = DataStore.getSyncState();
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Synchronization</h2>
            <p class="settings-v2-panel-sub">Monitor offline queue status, simulated connectivity and open the Sync Centre</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="window.location.hash='#sync-centre'">Open Sync Centre</button>
        </div>

        <div class="settings-v2-form-grid" style="margin-bottom:20px;">
          <div class="chw-info-tile"><div class="label">Connectivity Status</div><div class="value">${DataStore.isEffectivelyOffline() ? "Offline" : "Online"}</div></div>
          <div class="chw-info-tile"><div class="label">Last Successful Sync</div><div class="value" style="font-size:13px;">${esc(DataStore.formatDateTime(s.lastSyncedAt))}</div></div>
          <div class="chw-info-tile"><div class="label">Pending / Failed</div><div class="value">${(s.pendingQueue || []).length} / ${(s.failedQueue || []).length}</div></div>
          <div class="chw-info-tile"><div class="label">Conflicts / Completed</div><div class="value">${(s.conflicts || []).length} / ${(s.syncHistory || []).length}</div></div>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Manual Synchronization</div>
            <div class="pref-desc">Attempt to synchronize all queued offline records now (simulated sync).</div>
          </div>
          <button type="button" class="settings-v2-upload-btn" onclick="App.triggerSync()">Sync Now</button>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Simulate Offline Mode (Demo)</div>
            <div class="pref-desc">Test offline fieldwork capture, banners and queued uploads without disconnecting.</div>
          </div>
          <label class="switch">
            <input type="checkbox" ${s.simulatedOffline ? "checked" : ""} onchange="DataStore.setSimulatedOffline(this.checked); App.updateSyncUI(); Pages.renderSettings(document.getElementById('mainContent'), 'sync');">
            <span class="slider"></span>
          </label>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:18px;">
          <div class="content-title-group">
            <h1 style="font-size:20px; font-weight:700; color:#171717; margin:0 0 4px 0;">Settings &amp; Preferences</h1>
            <p style="font-size:13px; color:#6B7280; margin:0;">Manage CHW notifications, regional language, password security, registered devices and synchronization.</p>
          </div>
        </div>

        <!-- TOP PROFILE SUMMARY BANNER CARD -->
        <div class="settings-v2-banner">
          <div class="settings-v2-banner-left">
            <div class="settings-v2-avatar">${esc(initials)}</div>
            <div>
              <div class="settings-v2-name-row">
                <span class="settings-v2-name">${esc(prof.name)}</span>
                <span class="settings-v2-badge-green">&bull; Active CHW</span>
                <span class="settings-v2-badge-role">Role: CHW</span>
              </div>
              <div class="settings-v2-meta">
                ${esc(prof.roleTitle || "Community Health Worker")} &middot; Staff ID: <strong>${esc(prof.id)}</strong> &middot; Shift: ${esc(hr.shift?.today || "Morning Field Duty")}
              </div>
              <div class="settings-v2-meta" style="margin-top:2px;">
                Assigned Facility: <strong>${esc(prof.facility || "Medora Hospital")}</strong> &middot; Area: <strong>${esc(hr.ward || "Sector 4")}</strong>
              </div>
            </div>
          </div>
          <div>
            <button type="button" class="settings-v2-upload-btn" onclick="window.location.hash='#profile'">View Full Profile</button>
          </div>
        </div>

        <!-- TWO-COLUMN PREFERENCES WORKSPACE -->
        <div class="settings-v2-grid">
          <aside class="settings-v2-nav">
            <div class="settings-v2-nav-title">PERSONAL &amp; FIELD PREFERENCES</div>
            ${navItems.map(item => `
              <button type="button" class="settings-v2-nav-item ${tab === item.id ? "active" : ""}" onclick="window.location.hash='${item.route}'">
                <span class="settings-v2-nav-item-left">
                  <i data-lucide="${item.icon}"></i>
                  <span>${item.label}</span>
                </span>
                <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
              </button>
            `).join("")}
            <div class="settings-v2-nav-divider"></div>
            <button type="button" class="settings-v2-logout" onclick="Auth.logout()">
              <i data-lucide="log-out"></i>
              <span>Logout</span>
            </button>
          </aside>

          <section class="settings-v2-panel">
            ${rightPanelHtml}
          </section>
        </div>
      </div>
    `;

    document.getElementById("saveNotifPrefsBtn")?.addEventListener("click", () => {
      DataStore.updateSettings({
        notifications: {
          visitReminders: !!document.getElementById("notifVisit")?.checked,
          urgentAlerts: !!document.getElementById("notifUrgent")?.checked,
          smsFallback: !!document.getElementById("notifSms")?.checked
        }
      });
      App.showToast("Saved", "Notification preferences updated.", "success");
    });

    document.getElementById("saveLangPrefsBtn")?.addEventListener("click", () => {
      DataStore.updateSettings({
        language: document.getElementById("langSelect")?.value || "English",
        timeFormat: document.getElementById("setTimeFormat")?.value || "12-hour",
        dateFormat: document.getElementById("setDateFormat")?.value || "DD/MM/YYYY",
        displayDensity: document.getElementById("setDisplayDensity")?.value || "Comfortable"
      });
      App.showToast("Saved", "Language and regional preferences updated.", "success");
    });

    document.getElementById("settingsPwForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = document.getElementById("curPwInput")?.value || "";
      const nw = document.getElementById("setNewPwInput")?.value || "";
      const cf = document.getElementById("setConfirmPwInput")?.value || "";
      if (cur !== DataStore.getDemoPassword()) { App.showToast("Error", "Current password is incorrect.", "warning"); return; }
      const r = Auth.checkPasswordRules(nw);
      if (!r.length || !r.upper || !r.number || !r.special || nw !== cf) { App.showToast("Error", "Password must meet rules and match confirmation.", "warning"); return; }
      DataStore.setDemoPassword(nw);
      e.target.reset();
      App.showToast("Updated", "Password changed successfully.", "success");
    });

    if (window.lucide) lucide.createIcons();
  },

  openLostDeviceModal(deviceId) {
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Report Lost or Stolen Device",
      `
      <div class="alert-box danger" style="margin-bottom:10px;"><i data-lucide="alert-triangle"></i><span><strong>Warning:</strong> Access from this device will be revoked immediately (simulated).</span></div>
      <div class="chw-form-grid">
        <div class="chw-form-field"><label for="ldType">Incident Type</label><select id="ldType"><option>Lost</option><option>Stolen</option></select></div>
        <div class="chw-form-field"><label for="ldTime">Last Known Date/Time</label><input type="datetime-local" id="ldTime"></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="ldLoc">Last Known Location</label><input type="text" id="ldLoc" placeholder="Optional"></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="ldRem">Remarks</label><input type="text" id="ldRem" placeholder="Optional"></div>
      </div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-danger" onclick="Pages.confirmLostDevice('${esc(deviceId)}')">Report &amp; Revoke Access</button>`
    );
  },

  confirmLostDevice(deviceId) {
    const inc = DataStore.reportLostDevice({
      deviceId,
      incidentType: document.getElementById("ldType")?.value || "Lost",
      lastSeenAt: document.getElementById("ldTime")?.value || "",
      location: (document.getElementById("ldLoc")?.value || "").trim(),
      remarks: (document.getElementById("ldRem")?.value || "").trim()
    });
    if (!inc) return;
    App.openModal(
      "Access Revoked — Incident Confirmed",
      `<div style="font-size:13px; line-height:1.6;">
        <div><strong>Reference:</strong> <span class="font-mono">${DataStore.escapeHtml(inc.refNo)}</span></div>
        <div><strong>Device:</strong> ${DataStore.escapeHtml(inc.deviceName)} (${DataStore.escapeHtml(inc.incidentType)})</div>
        <div><strong>Server Revocation:</strong> ${DataStore.escapeHtml(inc.revocationStatus)}</div>
        <div><strong>Remote Wipe Status:</strong> ${DataStore.escapeHtml(inc.remoteWipeStatus)}</div>
        <div class="secondary-info" style="margin-top:8px;">Offline data cannot be wiped until the device reconnects. Contact Support (Ext: 1001) if needed.</div>
      </div>`,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal(); Pages.renderSettings(document.getElementById('mainContent'), 'devices');">Done</button>`
    );
  },

  openRemoteWipeModal(deviceId) {
    const d = DataStore.getDevices().find(x => x.id === deviceId);
    if (!d) return;
    const prof = DataStore.getProfile();
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Request Remote Wipe (Simulated)",
      `
      <div class="alert-box danger" style="margin-bottom:10px;">
        <i data-lucide="alert-triangle"></i>
        <span><strong>Demo Simulation Notice:</strong> No real device data is erased in browser demo mode. In production, Security Admin approval triggers selective removal via MDM.</span>
      </div>
      <div class="chw-form-grid" style="margin-bottom:10px; font-size:12.5px;">
        <div><div class="secondary-info">Device</div><strong>${esc(d.name)} (${esc(d.id)})</strong></div>
        <div><div class="secondary-info">Employee</div><strong>${esc(prof.name)} (${esc(prof.id)})</strong></div>
      </div>
      <div style="font-size:12.5px; color:var(--text-secondary); margin-bottom:10px;">
        <strong>Data to be removed (Medora-managed only):</strong> Cached patient/household records, offline visits/vitals/screenings, photos, sync queue, tokens &amp; keys. Central server records and personal device files are preserved.
      </div>
      <div class="chw-form-field">
        <label for="rwWipeReason">Reason for Wipe *</label>
        <input type="text" id="rwWipeReason" value="Device reported ${esc(d.status.toLowerCase())} — protect patient data">
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="Pages.confirmRemoteWipe('${esc(deviceId)}')">Submit Wipe Request</button>
      `
    );
  },

  confirmRemoteWipe(deviceId) {
    const reason = (document.getElementById("rwWipeReason")?.value || "").trim();
    const inc = DataStore.requestRemoteWipe(deviceId, reason);
    if (!inc) return;
    App.closeModal();
    App.showToast("Wipe Requested", `Ref ${inc.refNo}: Pending Authorization (Simulated).`, "warning");
    this.renderSettings(document.getElementById("mainContent"), "devices");
  },

  // --------------------------------------------------------------------------
  // 3. HELP & SUPPORT (User Guide, FAQs & Support Tickets)
  // --------------------------------------------------------------------------
  _helpTab: "guide", // guide | tickets

  renderHelp(container, tab = "") {
    if (!container) return;
    if (tab === "guide" || tab === "tickets") this._helpTab = tab;
    const prof = DataStore.getProfile();
    const esc = DataStore.escapeHtml;
    const tickets = DataStore.getSupportTickets();

    const bodyHtml = this._helpTab === "guide" ? `
      <div class="chw-help-grid">
        <div class="portal-card">
          <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="help-circle"></i> User Guide &amp; FAQs</div></div>
          <div class="portal-card-body" style="display:flex; flex-direction:column; gap:14px; font-size:13px;">
            <div><strong>Lost or stolen device?</strong><p style="color:var(--text-secondary); margin-top:4px;">Use <strong>Report Lost or Stolen Device</strong> on the sign-in screen or in <strong>Settings → Device Security</strong> to revoke access immediately.</p></div>
            <div><strong>How do offline changes sync?</strong><p style="color:var(--text-secondary); margin-top:4px;">Saved work stays queued locally. Open the <strong>Sync Centre</strong> from the header status indicator to review or retry uploads.</p></div>
            <div><strong>Why am I asked for GPS or Photo Consent?</strong><p style="color:var(--text-secondary); margin-top:4px;">Patient privacy requires separate permission for location and photographs before capture.</p></div>
            <div><strong>Need to update your assigned area?</strong><p style="color:var(--text-secondary); margin-top:4px;">Go to <strong>My Profile</strong> and tap <strong>Request Correction</strong> to notify HR/Admin.</p></div>
          </div>
        </div>
        <div class="portal-card">
          <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="phone"></i> Support Contacts</div></div>
          <div class="portal-card-body p-0">
            <div style="padding:12px 16px; border-bottom:1px solid var(--border-color);"><div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">Assigned Supervisor</div><div style="font-weight:600; margin-top:2px;">${esc(prof.supervisor)}</div></div>
            <div style="padding:12px 16px;"><div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">IT &amp; Security Helpdesk</div><div style="font-weight:600; margin-top:2px;">Ext: 1001</div><div class="secondary-info">Login, device recovery &amp; support</div></div>
          </div>
        </div>
      </div>
    ` : `
      <div style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span class="chw-demo-tag">Simulated Helpdesk</span>
        <button type="button" class="btn btn-primary" onclick="Pages.openNewTicketModal()">+ Raise Support Ticket</button>
      </div>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${tickets.map(t => `
          <div class="chw-settings-panel">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
              <div>
                <strong>${esc(t.subject)}</strong> <span class="font-mono secondary-info">(${esc(t.id)})</span>
                <div class="secondary-info">${esc(t.category)} &bull; Created: ${esc(t.createdAt)}${t.attachmentName ? ` &bull; File: ${esc(t.attachmentName)}` : ""}</div>
              </div>
              <span class="chw-pill ${t.status === 'Resolved' ? 'success' : 'warning'}">${esc(t.status)}</span>
            </div>
            <div style="margin:8px 0; display:flex; flex-direction:column; gap:6px; font-size:12.5px;">
              ${(t.replies || []).map(r => `<div style="background:var(--bg-surface-secondary); padding:7px 10px; border-radius:6px;"><strong>${esc(r.author)}:</strong> ${esc(r.text)} <span class="secondary-info">(${esc(r.timestamp)})</span></div>`).join("")}
            </div>
            <div class="chw-visit-actions">
              <button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="Pages.openTicketReplyModal('${esc(t.id)}')">Reply</button>
              ${t.status === "Resolved" ? `<button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="DataStore.reopenSupportTicket('${esc(t.id)}'); Pages.renderHelp(document.getElementById('mainContent'), 'tickets');">Reopen Ticket</button>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <h1 class="page-heading">Help &amp; Support</h1>
            <p class="body-text">User guide, FAQs, and support ticket tracking.</p>
          </div>
        </div>
        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._helpTab === 'guide' ? 'active' : ''}" onclick="Pages.renderHelp(document.getElementById('mainContent'), 'guide')">User Guide &amp; FAQs</button>
          <button type="button" class="chw-tab-btn ${this._helpTab === 'tickets' ? 'active' : ''}" onclick="Pages.renderHelp(document.getElementById('mainContent'), 'tickets')">Support Tickets (${tickets.length})</button>
        </div>
        ${bodyHtml}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openNewTicketModal() {
    App.openModal(
      "Raise Support Ticket",
      `<div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="tkCat">Issue Category</label><select id="tkCat"><option>Login / Account</option><option>Sync / Offline Issue</option><option>App / Device Issue</option><option>Assignment Correction</option><option>Other</option></select></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="tkSubj">Subject *</label><input type="text" id="tkSubj" placeholder="Short summary"></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="tkDesc">Description *</label><input type="text" id="tkDesc" placeholder="Describe what happened"></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="tkFile">Screenshot Attachment (optional)</label><input type="file" id="tkFile" accept="image/jpeg,image/png"></div>
      </div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="Pages.submitNewTicket()">Submit Ticket</button>`
    );
  },

  submitNewTicket() {
    const subject = (document.getElementById("tkSubj")?.value || "").trim();
    const description = (document.getElementById("tkDesc")?.value || "").trim();
    if (!subject || !description) { App.showToast("Missing Details", "Enter subject and description.", "warning"); return; }
    const fileInp = document.getElementById("tkFile");
    const attachmentName = fileInp && fileInp.files && fileInp.files[0] ? fileInp.files[0].name : "";
    const t = DataStore.createSupportTicket({
      category: document.getElementById("tkCat")?.value || "Other",
      subject, description, attachmentName
    });
    App.closeModal();
    App.showToast("Ticket Created", `${t.id} submitted to helpdesk (simulated).`, "success");
    this.renderHelp(document.getElementById("mainContent"), "tickets");
  },

  openTicketReplyModal(ticketId) {
    App.openModal(
      `Reply to Ticket ${ticketId}`,
      `<div class="chw-form-field"><label for="trText">Reply *</label><input type="text" id="trText" placeholder="Write your message"></div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="DataStore.replySupportTicket('${DataStore.escapeHtml(ticketId)}', document.getElementById('trText').value.trim()); App.closeModal(); Pages.renderHelp(document.getElementById('mainContent'), 'tickets');">Send Reply</button>`
    );
  }
};

window.Pages = Pages;
