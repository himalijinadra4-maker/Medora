/**
 * MEDORA-SETTINGS-V2.JS — Unified 10-Item Settings & Preferences Component
 *
 * Structure & HR Flow Reference : Head Nurse Portal
 * Visual & Typography Reference : Doctor Portal (Inter, 13px body, 18px outline icons)
 * Backend / Data Layer          : window.MedoraBridge + window.MedoraIdentity
 *                                 (Simulated single-origin demo sync; NOT production backend auth)
 *
 * Strict rules:
 * - Never matches HR records by name/email/role alone (explicit MedoraIdentity link only).
 * - Unlinked accounts show a clear account-linking message instead of another employee's data.
 * - Employees cannot edit shifts, attendance, or approve their own leave requests.
 * - Payslips default to GHS for Ghana-based facilities.
 */
(function (global) {
  "use strict";

  const PREFS_KEY = "medora_user_prefs_v2";
  const DEFAULT_CURRENCY = "GHS";

  const DEFAULT_HOLIDAYS = [
    { date: "2027-01-01", name: "New Year's Day", type: "Public Holiday" },
    { date: "2027-03-06", name: "Independence Day", type: "Public Holiday" },
    { date: "2027-04-02", name: "Good Friday", type: "Public Holiday" },
    { date: "2027-05-01", name: "May Day (Workers' Day)", type: "Public Holiday" }
  ];

  function _esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function _money(val, currency) {
    if (val == null || val === "" || Number.isNaN(Number(val))) return "—";
    const cur = currency || DEFAULT_CURRENCY;
    return `${cur} ${Number(val).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function _todayIso() {
    return new Date().toISOString().split("T")[0];
  }

  function _relDate(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split("T")[0];
  }

  function _monthLabel(monthsAgo) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsAgo);
    return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  }

  // Realistic role-specific base monthly gross salary bands (GHS, prototype demo data only)
  function _roleSalary(role, dept) {
    const r = `${role || ""} ${dept || ""}`.toLowerCase();
    if (r.includes("director") || r.includes("executive")) return 18500;
    if (r.includes("radiologist") || r.includes("doctor") || r.includes("physician")) return 15200;
    if (r.includes("compliance") || r.includes("quality") || r.includes("facility admin")) return 9800;
    if (r.includes("department lead") || r.includes("head nurse") || r.includes("hr")) return 9200;
    if (r.includes("billing") || r.includes("insurance") || r.includes("procurement")) return 6800;
    if (r.includes("radiographer") || r.includes("imaging") || r.includes("lab")) return 7400;
    if (r.includes("support") || r.includes("steward")) return 6500;
    if (r.includes("nurse")) return 7100;
    if (r.includes("reception")) return 4800;
    if (r.includes("chw") || r.includes("community")) return 4200;
    return 6400;
  }

  /**
   * Idempotent prototype HR demo seeder for a logged-in demo staff account.
   * - Never fabricates records for independent professionals.
   * - Never auto-relinks accounts explicitly marked "Unlinked" in medora_identity_links_v1.
   * - Clearly tags every seeded record with demoSeed: true ("Prototype Demo Data").
   */
  function _ensurePrototypeHrSeed(portal, u) {
    if (!global.MedoraBridge || !u) return null;
    const acctId = String(u.accountId || u.staffId || u.employeeId || "").trim();
    if (!acctId) return null;

    // Respect independent professionals — never fabricate employer HR records
    const isIndependent = !!u.isIndependent ||
      /independent/i.test(String(u.hospital || "")) ||
      /independent/i.test(String(u.employmentStatus || "")) ||
      /^IND[-_]/i.test(acctId);
    if (isIndependent) return null;

    // Respect explicit "Unlinked" state in MedoraIdentity
    if (global.MedoraIdentity && typeof global.MedoraIdentity.listLinks === "function") {
      const explicit = global.MedoraIdentity.listLinks().find(
        l => l && String(l.portal || "").toLowerCase() === String(portal || "").toLowerCase() && l.portalAccountId === acctId
      );
      if (explicit && explicit.status === "Unlinked") return null;
    }

    // Resolve or create explicit linked HR Employee ID
    let linkedId = _resolveLinkedId(portal, acctId);
    if (!linkedId) {
      linkedId = "EMP-" + acctId.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(-8);
      if (!global.MedoraBridge.findById("employees", linkedId)) {
        global.MedoraBridge.upsert("employees", {
          id: linkedId,
          employeeId: linkedId,
          portalAccountId: acctId,
          name: u.name || "Demo Staff",
          role: u.role || "Staff Member",
          designation: u.role || "Staff Member",
          department: u.department || "Hospital Operations",
          email: u.email || "",
          phone: u.phone || "+233 24 000 0000",
          facility: u.hospital || "St. Jude Medical Center",
          shift: u.shift || "Mon–Fri, 08:00 AM – 05:00 PM",
          status: u.employmentStatus || "Active",
          demoSeed: true,
          dataClassification: "Prototype Demo Data"
        }, portal);
      }
      if (global.MedoraIdentity && typeof global.MedoraIdentity.linkAccount === "function") {
        global.MedoraIdentity.linkAccount({
          portal,
          portalAccountId: acctId,
          hrEmployeeId: linkedId,
          role: u.role || "Staff Member",
          linkedBy: "Prototype Demo Seed"
        });
      }
    }

    const prefix = linkedId.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    const dept = u.department || "Hospital Operations";
    const fac = u.hospital || "St. Jude Medical Center";

    // 1. Seed 5 published Shift Details records (if none exist for this employee)
    const existingShifts = global.MedoraBridge.list("shifts").filter(s => s && s.staffId === linkedId);
    if (existingShifts.length === 0) {
      const shiftTemplates = [
        { offset: 0, name: "Day Shift", start: "08:00", end: "16:30" },
        { offset: 1, name: "Morning Shift", start: "07:30", end: "16:00" },
        { offset: 2, name: "Day Shift", start: "08:00", end: "16:30" },
        { offset: 4, name: "Afternoon Shift", start: "12:00", end: "20:00" },
        { offset: 5, name: "Day Shift", start: "08:00", end: "16:30" }
      ];
      shiftTemplates.forEach((st, i) => {
        global.MedoraBridge.upsert("shifts", {
          id: `SHF-${prefix}-${i + 1}`,
          staffId: linkedId,
          staffName: u.name,
          date: _relDate(st.offset),
          shiftName: st.name,
          shift: st.name,
          start: st.start,
          end: st.end,
          timings: `${st.start} – ${st.end}`,
          department: `${dept} · ${fac}`,
          status: "Published",
          demoSeed: true,
          dataClassification: "Prototype Demo Data"
        }, portal);
      });
    }

    // 2. Seed 4 Leave Requests (Approved, Pending Approval, Rejected)
    const existingLeaves = global.MedoraBridge.list("leaveRequests").filter(l => l && l.staffId === linkedId);
    if (existingLeaves.length === 0) {
      const seedLeaves = [
        { id: `LV-${prefix}-1`, type: "Annual Leave", s: -18, e: -16, halfDay: false, status: "Approved", reason: "Scheduled family travel (Prototype Demo)" },
        { id: `LV-${prefix}-2`, type: "Sick Leave", s: -7, e: -7, halfDay: true, status: "Approved", reason: "Medical dental appointment (Prototype Demo)" },
        { id: `LV-${prefix}-3`, type: "Annual Leave", s: 10, e: 12, halfDay: false, status: "Pending Approval", reason: "Personal leave request awaiting HR review (Prototype Demo)" },
        { id: `LV-${prefix}-4`, type: "Emergency Leave", s: -32, e: -31, halfDay: false, status: "Rejected", reason: "Peak department coverage period (Prototype Demo)" }
      ];
      seedLeaves.forEach(l => {
        global.MedoraBridge.upsert("leaveRequests", {
          id: l.id,
          staffId: linkedId,
          staffName: u.name,
          department: dept,
          leaveType: l.type,
          type: l.type,
          startDate: _relDate(l.s),
          endDate: _relDate(l.e),
          halfDay: l.halfDay,
          reason: l.reason,
          status: l.status,
          origin: portal,
          sourcePortal: portal,
          demoSeed: true,
          dataClassification: "Prototype Demo Data"
        }, portal);
      });
    }

    // 3. Seed 5 Attendance Records (read-only HR records)
    const existingAtt = global.MedoraBridge.list("attendanceRecords").filter(a => a && a.staffId === linkedId);
    if (existingAtt.length === 0) {
      const seedAtt = [
        { offset: -1, shift: "Day Shift", inT: "07:54 AM", outT: "04:38 PM", status: "Present" },
        { offset: -2, shift: "Morning Shift", inT: "07:28 AM", outT: "04:05 PM", status: "Present" },
        { offset: -3, shift: "Day Shift", inT: "08:19 AM", outT: "04:42 PM", status: "Late" },
        { offset: -4, shift: "Day Shift", inT: "07:58 AM", outT: "04:31 PM", status: "Present" },
        { offset: -5, shift: "Afternoon Shift", inT: "11:55 AM", outT: "08:06 PM", status: "Present" }
      ];
      seedAtt.forEach((a, i) => {
        global.MedoraBridge.upsert("attendanceRecords", {
          id: `ATT-${prefix}-${i + 1}`,
          staffId: linkedId,
          staffName: u.name,
          date: _relDate(a.offset),
          shift: a.shift,
          checkIn: a.inT,
          checkOut: a.outT,
          attendanceStatus: a.status,
          verificationStatus: a.status,
          demoSeed: true,
          dataClassification: "Prototype Demo Data"
        }, portal);
      });
    }

    // 4. Seed 3 Monthly Payslips (GHS for Ghana-based facilities)
    const existingSlips = global.MedoraBridge.list("payslips").filter(p => p && p.staffId === linkedId);
    if (existingSlips.length === 0) {
      const baseGross = _roleSalary(u.role, dept);
      [0, 1, 2].forEach((mAgo, i) => {
        const gross = baseGross + (i === 0 ? 350 : 0);
        const ded = Math.round(gross * 0.145 * 100) / 100; // SSNIT/tax demo estimate
        const net = Math.round((gross - ded) * 100) / 100;
        global.MedoraBridge.upsert("payslips", {
          id: `PAY-${prefix}-${mAgo + 1}`,
          staffId: linkedId,
          staffName: u.name,
          department: dept,
          role: u.role || "Staff Member",
          periodLabel: _monthLabel(mAgo + 1),
          period: _monthLabel(mAgo + 1),
          currency: u.currency || DEFAULT_CURRENCY,
          grossEarnings: gross,
          totalDeductions: ded,
          netPay: net,
          earnings: [{ label: "Basic Salary", amount: baseGross }, ...(i === 0 ? [{ label: "Duty Allowance", amount: 350 }] : [])],
          deductions: [{ label: "Statutory Deductions (Demo)", amount: ded }],
          status: mAgo === 0 ? "Finalized" : "Paid",
          demoSeed: true,
          dataClassification: "Prototype Demo Data"
        }, portal);
      });
    }

    // 5. Seed 5 Audit Log Records for this portal
    const existingAudit = global.MedoraBridge.list("auditEvents").filter(e => e && e.sourcePortal === portal && e.demoSeed);
    if (existingAudit.length === 0) {
      const seedAudits = [
        { cat: "Authentication", act: "Portal Sign-In", det: `${u.name} (${acctId}) signed in to ${portal}` },
        { cat: "Settings", act: "Profile Viewed", det: `Reviewed staff credentials & facility assignment (${fac})` },
        { cat: "HR Sync", act: "Shift Roster Synced", det: `Loaded 5 published shifts for ${linkedId}` },
        { cat: "Leave", act: "Leave Request Submitted", det: `Prototype request LV-${prefix}-3 queued as Pending Approval` },
        { cat: "Payroll", act: "Payslip Viewed", det: `Accessed finalized demo payslip PAY-${prefix}-1` }
      ];
      seedAudits.forEach((ev, i) => {
        global.MedoraBridge.upsert("auditEvents", {
          id: `AUD-${prefix}-${i + 1}`,
          timestamp: new Date(Date.now() - i * 3600 * 1000).toISOString(),
          category: ev.cat,
          action: ev.act,
          details: ev.det,
          recordId: linkedId,
          sourcePortal: portal,
          demoSeed: true,
          dataClassification: "Prototype Demo Data"
        }, portal);
      });
    }

    return linkedId;
  }

  function _getPrefs(empKey) {
    try {
      const all = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      return all[empKey || "default"] || {
        emailAlerts: true,
        inAppAlerts: true,
        shiftReminders: true,
        leaveAlerts: true,
        compactTables: false,
        language: "English (GH)",
        dateFormat: "DD/MM/YYYY",
        timeFormat: "12-hour",
        timeZone: "GMT (Africa/Accra)"
      };
    } catch (_e) {
      return {
        emailAlerts: true,
        inAppAlerts: true,
        shiftReminders: true,
        leaveAlerts: true,
        compactTables: false,
        language: "English (GH)",
        dateFormat: "DD/MM/YYYY",
        timeFormat: "12-hour",
        timeZone: "GMT (Africa/Accra)"
      };
    }
  }

  function _savePrefs(empKey, prefs) {
    try {
      const all = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      all[empKey || "default"] = prefs;
      localStorage.setItem(PREFS_KEY, JSON.stringify(all));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function _resolveLinkedId(portal, acctId) {
    if (!acctId || !global.MedoraIdentity || typeof global.MedoraIdentity.getLinkedStaffId !== "function") {
      return null;
    }
    try {
      return global.MedoraIdentity.getLinkedStaffId(portal, acctId);
    } catch (_e) {
      return null;
    }
  }

  function _statusBadge(status) {
    const s = String(status || "Pending Approval");
    if (["Approved", "Published", "Present", "Finalized", "Locked", "Paid", "Released"].includes(s)) {
      return `<span class="badge badge-success"><span class="badge-dot"></span>${_esc(s)}</span>`;
    }
    if (["Rejected", "Absent", "Cancelled"].includes(s)) {
      return `<span class="badge badge-critical"><span class="badge-dot"></span>${_esc(s)}</span>`;
    }
    return `<span class="badge badge-warning"><span class="badge-dot"></span>${_esc(s)}</span>`;
  }

  function _unlinkedBox(title, acctId) {
    return `
      <h3 style="margin:0 0 8px;font-size:15px;font-weight:600;">${_esc(title)}</h3>
      <div style="padding:14px 16px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;font-size:12.5px;color:#92400E;">
        <strong>Account Not Linked to HR:</strong> Portal account <code>${_esc(acctId || "Unassigned")}</code> is not linked to an authoritative HR Employee ID.
        Contact your Facility Administrator or HR &amp; Payroll Officer to link this account. No other employee's records are shown.
      </div>
    `;
  }

  const NAV_ITEMS = [
    { id: "profile", label: "Profile Settings", icon: "user" },
    { id: "shifts", label: "Shift Details", icon: "calendar-clock" },
    { id: "leave", label: "Leave & Holidays", icon: "calendar-off" },
    { id: "attendance", label: "My Attendance", icon: "clock" },
    { id: "payslips", label: "My Payslips", icon: "wallet" },
    { id: "notifications", label: "Notification Preferences", icon: "bell" },
    { id: "language", label: "Language & Preferences", icon: "globe" },
    { id: "security", label: "Security & Password", icon: "shield-check" },
    { id: "audit", label: "Audit Log", icon: "file-text" },
    { id: "logout", label: "Logout", icon: "log-out", danger: true }
  ];

  const MedoraSettingsV2 = {
    _state: { tab: "profile", user: null, portal: "medora", container: null, linkedStaffId: null, onLogout: null },

    _normalizeUser(user) {
      return Object.assign({
        name: "Medora Staff",
        accountId: "",
        employeeId: "",
        staffId: "",
        role: "Staff Member",
        department: "",
        email: "",
        phone: "",
        shift: "",
        employmentStatus: "Active",
        credentials: "",
        hospital: "St. Jude Medical Center",
        currency: DEFAULT_CURRENCY,
        requireHandover: false
      }, user || {});
    },

    render(container, user, options) {
      if (!container) return;
      const opts = options || {};
      this._state.container = container;
      this._state.user = this._normalizeUser(user);
      this._state.portal = opts.portal || "medora";
      this._state.onLogout = typeof opts.onLogout === "function" ? opts.onLogout : null;
      if (opts.tab) this._state.tab = opts.tab;

      const u = this._state.user;
      const acctId = u.accountId || u.staffId || u.employeeId || "";
      const linkedStaffId = _ensurePrototypeHrSeed(this._state.portal, u) || _resolveLinkedId(this._state.portal, acctId);
      this._state.linkedStaffId = linkedStaffId;

      const initials = (u.name || "MS").split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();
      const tab = this._state.tab;

      container.innerHTML = `
        <div class="settings-v2-banner">
          <div class="settings-v2-avatar">${_esc(initials)}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:17px;font-weight:600;color:#111827;">${_esc(u.name)}</div>
            <div style="font-size:12.5px;color:#6B7280;margin-top:2px;">
              Staff ID: <strong style="font-family:monospace;">${_esc(acctId || "Unassigned")}</strong> &bull; ${_esc(u.role)} &bull; ${_esc(u.department || "General")}
            </div>
            <div style="font-size:12px;color:#6B7280;margin-top:2px;">
              Assigned Facility: <strong>${_esc(u.hospital || "Medora Hospital")}</strong>
            </div>
          </div>
          <span class="badge ${linkedStaffId ? "badge-success" : "badge-warning"}">
            ${linkedStaffId ? `HR Linked: ${_esc(linkedStaffId)}` : "Unlinked Demo Profile"}
          </span>
        </div>
        <div class="settings-v2-grid">
          <aside class="settings-v2-nav">
            ${NAV_ITEMS.map(item => `
              ${item.id === "logout" ? `<div style="border-top:1px solid #E5E7EB;margin:6px 0;"></div>` : ""}
              <button type="button" class="settings-v2-nav-item ${tab === item.id ? "active" : ""}" style="${item.danger ? "color:#B91C1C;" : ""}" onclick="MedoraSettingsV2.switchTab('${item.id}')">
                <span style="display:inline-flex;align-items:center;gap:8px;"><i data-lucide="${item.icon}" style="width:16px;height:16px;"></i>${_esc(item.label)}</span>
                <i data-lucide="chevron-right" style="width:14px;height:14px;opacity:0.55;"></i>
              </button>
            `).join("")}
          </aside>
          <section class="settings-v2-panel">${this._renderTabBody(tab)}</section>
        </div>
      `;

      if (global.MedoraUI && typeof global.MedoraUI.refreshLucide === "function") {
        global.MedoraUI.refreshLucide();
      } else if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons();
      }
    },

    /** Render ONLY the right-side body inside an existing portal's single Settings panel (zero duplicate header/nav). */
    renderPanel(tab, user, options) {
      const opts = options || {};
      this._state.user = this._normalizeUser(user);
      this._state.portal = opts.portal || this._state.portal || "medora";
      this._state.tab = tab;
      const acctId = this._state.user.accountId || this._state.user.staffId || this._state.user.employeeId || "";
      this._state.linkedStaffId = _ensurePrototypeHrSeed(this._state.portal, this._state.user) || _resolveLinkedId(this._state.portal, acctId);
      this._state.onRefresh = typeof opts.onRefresh === "function" ? opts.onRefresh : null;
      return this._renderTabBody(tab);
    },

    switchTab(tab) {
      if (tab === "logout") {
        if (typeof this._state.onLogout === "function") {
          this._state.onLogout();
        } else if (global.MedoraApp && typeof global.MedoraApp.logout === "function") {
          global.MedoraApp.logout();
        } else if (confirm("Sign out of MEDORA?")) {
          try { sessionStorage.clear(); } catch (_e) {}
          location.reload();
        }
        return;
      }
      this._state.tab = tab;
      this.render(this._state.container, this._state.user, {
        portal: this._state.portal,
        tab,
        onLogout: this._state.onLogout
      });
    },

    _renderTabBody(tab) {
      const u = this._state.user;
      const acctId = u.accountId || u.staffId || u.employeeId || "";
      const linkedId = this._state.linkedStaffId;
      const cur = u.currency || DEFAULT_CURRENCY;

      if (tab === "profile") {
        const liveEmp = (global.MedoraIdentity && acctId) ? global.MedoraIdentity.getCurrentEmployee(this._state.portal, acctId) : null;
        const p = liveEmp ? Object.assign({}, u, liveEmp) : u;
        const linkedNotice = linkedId
          ? `<span style="color:#059669;font-weight:600;">Linked to HR (${_esc(linkedId)})</span>`
          : `<span style="color:#B45309;font-weight:600;">Unlinked account (${_esc(acctId || "No ID")}) — HR-controlled records require linking</span>`;
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #E5E7EB;">
            <div>
              <h3 style="margin:0;font-size:15px;font-weight:600;">Profile Settings</h3>
              <p style="margin:2px 0 0;font-size:12px;color:#6B7280;">HR-controlled employment fields are read-only. ${linkedNotice}</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="MedoraSettingsV2.saveProfileContact()">Save Contact</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
            <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" value="${_esc(p.name)}" readonly style="background:#F3F4F6;"></div>
            <div class="form-group"><label class="form-label">Medora Staff ID</label><input class="form-control text-mono" value="${_esc(acctId || "Unassigned")}" readonly style="background:#F3F4F6;"></div>
            <div class="form-group"><label class="form-label">Email</label><input id="msv2ProfEmail" class="form-control" value="${_esc(p.email)}"></div>
            <div class="form-group"><label class="form-label">Contact Number</label><input id="msv2ProfPhone" class="form-control" value="${_esc(p.phone)}"></div>
            <div class="form-group"><label class="form-label">Assigned Hospital / Facility</label><input class="form-control" value="${_esc(p.hospital)}" readonly style="background:#F3F4F6;"></div>
            <div class="form-group"><label class="form-label">Department</label><input class="form-control" value="${_esc(p.department)}" readonly style="background:#F3F4F6;"></div>
            <div class="form-group"><label class="form-label">Role</label><input class="form-control" value="${_esc(p.role)}" readonly style="background:#F3F4F6;"></div>
            <div class="form-group"><label class="form-label">Working Hours / Shift</label><input class="form-control" value="${_esc(p.shift || "Mon–Fri, 08:00 AM – 05:00 PM")}" readonly style="background:#F3F4F6;"></div>
            <div class="form-group"><label class="form-label">Employment / Affiliation Status</label><input class="form-control" value="${_esc(p.employmentStatus || "Active")}" readonly style="background:#F3F4F6;"></div>
            ${p.credentials ? `<div class="form-group"><label class="form-label">Professional Credentials</label><input class="form-control" value="${_esc(p.credentials)}" readonly style="background:#F3F4F6;"></div>` : ""}
          </div>
          <div id="msv2ProfileMsg" style="font-size:12px;color:#059669;margin-top:8px;"></div>
        `;
      }

      if (tab === "shifts") {
        if (!linkedId) return _unlinkedBox("Shift Details", acctId);
        const all = global.MedoraBridge ? global.MedoraBridge.list("shifts") : [];
        const mine = all.filter(s => s && s.staffId === linkedId && s.status === "Published");
        return `
          <div style="margin-bottom:14px;">
            <h3 style="margin:0 0 4px;font-size:15px;font-weight:600;">Shift Details</h3>
            <p style="margin:0;font-size:12px;color:#6B7280;">Read-only published shifts from HR for Employee ID <strong>${_esc(linkedId)}</strong> (demo sync).</p>
          </div>
          ${mine.length ? `
            <div class="table-responsive"><table class="table" style="width:100%;border-collapse:collapse;">
              <thead><tr><th>Date</th><th>Shift Name</th><th>Shift Timings</th><th>Department / Facility</th><th>Shift Status</th></tr></thead>
              <tbody>${mine.map(s => `
                <tr>
                  <td>${_esc(s.date)}</td>
                  <td><strong>${_esc(s.shiftName || s.shift || "—")}</strong></td>
                  <td>${_esc(s.start && s.end ? `${s.start} – ${s.end}` : (s.timings || "—"))}</td>
                  <td>${_esc(s.department || u.department || u.hospital)}</td>
                  <td>${_statusBadge(s.status)}</td>
                </tr>`).join("")}
              </tbody>
            </table></div>
          ` : `<div class="leave-settings-empty text-sub">No published shifts found for HR Employee ID ${_esc(linkedId)}.</div>`}
        `;
      }

      if (tab === "leave") {
        if (!linkedId) return _unlinkedBox("Leave & Holidays", acctId);
        const all = global.MedoraBridge ? global.MedoraBridge.list("leaveRequests") : [];
        const mine = all.filter(l => l && l.staffId === linkedId);
        const today = _todayIso();
        const approved = mine.filter(l => l.status === "Approved");
        const pending = mine.filter(l => l.status === "Pending" || l.status === "Pending Approval");
        const upcomingApproved = approved.filter(l => (l.endDate || "") >= today);
        const balance = Math.max(0, 21 - approved.length);

        return `
          <div class="leave-settings">
            <div class="leave-settings-header">
              <div>
                <h3 style="margin:0 0 2px;font-size:15px;font-weight:600;">Leave &amp; Holidays</h3>
                <p class="text-sub" style="margin:0;">Balances, holidays, and leave requests for HR Employee ID <strong>${_esc(linkedId)}</strong>. Employees cannot self-approve leave.</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" onclick="MedoraSettingsV2.openApplyLeaveModal()">Apply for Leave</button>
            </div>
            <dl class="leave-settings-summary" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
              <div><dt>Available Leave Balance</dt><dd>${balance} days</dd></div>
              <div><dt>Approved Leave</dt><dd>${approved.length}</dd></div>
              <div><dt>Pending Leave Requests</dt><dd>${pending.length}</dd></div>
              <div><dt>Working Hours / Shift</dt><dd>${_esc(u.shift || "Mon–Fri, 08:00 AM – 05:00 PM")}</dd></div>
            </dl>
            <section class="leave-settings-section">
              <h3>Upcoming Holidays</h3>
              <ul class="leave-approved-list">
                ${DEFAULT_HOLIDAYS.map(h => `<li><strong>${_esc(h.name)}</strong><span>${_esc(h.date)} &bull; ${_esc(h.type)}</span></li>`).join("")}
              </ul>
            </section>
            <section class="leave-settings-section">
              <h3>Upcoming Approved Leave</h3>
              ${upcomingApproved.length ? `
                <ul class="leave-approved-list">
                  ${upcomingApproved.map(l => `<li><strong>${_esc(l.leaveType || l.type)}</strong><span>${_esc(l.startDate)} – ${_esc(l.endDate)}</span></li>`).join("")}
                </ul>
              ` : `<p class="leave-settings-empty text-sub">No upcoming approved leave.</p>`}
            </section>
            <section class="leave-settings-section">
              <h3>My Leave Requests</h3>
              ${mine.length ? `
                <div class="table-responsive"><table class="table">
                  <thead><tr><th>Leave Type</th><th>Start Date</th><th>End Date</th><th>Half-Day</th><th>Status</th></tr></thead>
                  <tbody>${mine.map(l => `
                    <tr>
                      <td>${_esc(l.leaveType || l.type)}</td>
                      <td>${_esc(l.startDate)}</td>
                      <td>${_esc(l.endDate)}</td>
                      <td>${l.halfDay ? "Yes" : "No"}</td>
                      <td>${_statusBadge(l.status === "Pending" ? "Pending Approval" : l.status)}</td>
                    </tr>`).join("")}
                  </tbody>
                </table></div>
              ` : `<p class="leave-settings-empty text-sub">No leave requests submitted yet.</p>`}
            </section>
          </div>
        `;
      }

      if (tab === "attendance") {
        if (!linkedId) return _unlinkedBox("My Attendance", acctId);
        const recs = (global.MedoraBridge ? global.MedoraBridge.list("attendanceRecords") : []).filter(a => a && a.staffId === linkedId);
        return `
          <div style="margin-bottom:14px;">
            <h3 style="margin:0 0 4px;font-size:15px;font-weight:600;">My Attendance</h3>
            <p style="margin:0;font-size:12px;color:#6B7280;">Read-only HR attendance records for <strong>${_esc(linkedId)}</strong>. Portal Online/Offline status is not treated as attendance.</p>
          </div>
          ${recs.length ? `
            <div class="table-responsive"><table class="table">
              <thead><tr><th>Date</th><th>Assigned Shift</th><th>Check-in Time</th><th>Check-out Time</th><th>Attendance Status</th></tr></thead>
              <tbody>${recs.map(a => `
                <tr>
                  <td>${_esc(a.date)}</td>
                  <td>${_esc(a.shift || "—")}</td>
                  <td>${_esc(a.checkIn || "—")}</td>
                  <td>${_esc(a.checkOut || "—")}</td>
                  <td>${_statusBadge(a.attendanceStatus || a.verificationStatus || "Present")}</td>
                </tr>`).join("")}
              </tbody>
            </table></div>
          ` : `<div class="leave-settings-empty text-sub">No HR attendance records found for ${_esc(linkedId)}.</div>`}
        `;
      }

      if (tab === "payslips") {
        if (!linkedId) return _unlinkedBox("My Payslips", acctId);
        const slips = (global.MedoraBridge ? global.MedoraBridge.list("payslips") : [])
          .filter(p => p && p.staffId === linkedId && ["Finalized", "Locked", "Paid", "Released"].includes(p.status));
        return `
          <div style="margin-bottom:14px;">
            <h3 style="margin:0 0 4px;font-size:15px;font-weight:600;">My Payslips</h3>
            <p style="margin:0;font-size:12px;color:#6B7280;">Released payslips strictly for HR Employee ID <strong>${_esc(linkedId)}</strong> (${_esc(cur)}).</p>
          </div>
          ${slips.length ? `
            <div class="table-responsive"><table class="table">
              <thead><tr><th>Salary Period</th><th>Gross Earnings</th><th>Deductions</th><th>Net Salary</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${slips.map(p => {
                const gross = p.grossEarnings != null ? p.grossEarnings : (Array.isArray(p.earnings) ? p.earnings.reduce((s, e) => s + (Number(e.amount) || 0), 0) : null);
                const ded = p.totalDeductions != null ? p.totalDeductions : (Array.isArray(p.deductions) ? p.deductions.reduce((s, d) => s + (Number(d.amount) || 0), 0) : null);
                return `
                  <tr>
                    <td>${_esc(p.periodLabel || p.period || "—")}</td>
                    <td>${_money(gross, p.currency || cur)}</td>
                    <td>${_money(ded, p.currency || cur)}</td>
                    <td><strong>${_money(p.netPay, p.currency || cur)}</strong></td>
                    <td>${_statusBadge(p.status)}</td>
                    <td><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraSettingsV2.viewPayslip('${_esc(p.id)}')">View</button></td>
                  </tr>`;
              }).join("")}
              </tbody>
            </table></div>
          ` : `<div class="leave-settings-empty text-sub">No released payslips available yet for ${_esc(linkedId)}.</div>`}
        `;
      }

      if (tab === "notifications") {
        const prefs = _getPrefs(acctId);
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:600;">Notification Preferences</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Mandatory clinical, financial, operational, and security alerts remain enabled per policy.</p>
          <div style="display:flex;flex-direction:column;gap:10px;max-width:460px;font-size:13px;">
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>Email Alerts</span><input type="checkbox" id="msv2Email" ${prefs.emailAlerts ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>In-App Notifications</span><input type="checkbox" id="msv2InApp" ${prefs.inAppAlerts ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>Shift Reminders</span><input type="checkbox" id="msv2Shift" ${prefs.shiftReminders ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>Leave Approval Alerts</span><input type="checkbox" id="msv2Leave" ${prefs.leaveAlerts !== false ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;opacity:0.7;"><span><strong>Mandatory Security &amp; Policy Alerts</strong></span><input type="checkbox" checked disabled></label>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="MedoraSettingsV2.savePrefs()">Save Preferences</button>
              <span id="msv2PrefsMsg" style="font-size:12px;color:#059669;align-self:center;"></span>
            </div>
          </div>
        `;
      }

      if (tab === "language") {
        const prefs = _getPrefs(acctId);
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:600;">Language &amp; Preferences</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Regional display settings for your workspace.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;max-width:560px;">
            <div class="form-group"><label class="form-label">Language</label><select id="msv2Lang" class="form-control"><option ${prefs.language === "English (GH)" ? "selected" : ""}>English (GH)</option><option ${prefs.language === "English (US)" ? "selected" : ""}>English (US)</option><option ${prefs.language === "French" ? "selected" : ""}>French</option></select></div>
            <div class="form-group"><label class="form-label">Date Format</label><select id="msv2DateFmt" class="form-control"><option ${prefs.dateFormat === "DD/MM/YYYY" ? "selected" : ""}>DD/MM/YYYY</option><option ${prefs.dateFormat === "YYYY-MM-DD" ? "selected" : ""}>YYYY-MM-DD</option></select></div>
            <div class="form-group"><label class="form-label">Time Format</label><select id="msv2TimeFmt" class="form-control"><option ${prefs.timeFormat === "12-hour" ? "selected" : ""}>12-hour</option><option ${prefs.timeFormat === "24-hour" ? "selected" : ""}>24-hour</option></select></div>
            <div class="form-group"><label class="form-label">Currency</label><input class="form-control" value="${_esc(cur)}" readonly style="background:#F3F4F6;"></div>
          </div>
          <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;margin-top:10px;"><input type="checkbox" id="msv2Compact" ${prefs.compactTables ? "checked" : ""}> Compact table density</label>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" onclick="MedoraSettingsV2.savePrefs()">Save Preferences</button>
            <span id="msv2PrefsMsg" style="font-size:12px;color:#059669;align-self:center;"></span>
          </div>
        `;
      }

      if (tab === "security") {
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:600;">Security &amp; Password</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Demo mode: password updates require backend authentication in production.</p>
          <div style="max-width:380px;display:flex;flex-direction:column;gap:10px;">
            <div class="form-group"><label class="form-label">Current Password</label><input type="password" class="form-control" placeholder="Enter current password"></div>
            <div class="form-group"><label class="form-label">New Password</label><input type="password" class="form-control" placeholder="Minimum 8 characters"></div>
            <div class="form-group"><label class="form-label">Confirm New Password</label><input type="password" class="form-control" placeholder="Re-enter new password"></div>
            <button type="button" class="btn btn-primary btn-sm" style="width:fit-content;" onclick="alert('Demo mode: password update requires backend authentication service.')">Update Password</button>
          </div>
        `;
      }

      if (tab === "audit") {
        const events = (global.MedoraBridge ? global.MedoraBridge.list("auditEvents") : [])
          .filter(e => !e.sourcePortal || e.sourcePortal === this._state.portal)
          .slice(0, 25);
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:600;">Audit Log</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Read-only recent activity recorded for this portal (demo sync).</p>
          ${events.length ? `
            <div class="table-responsive"><table class="table">
              <thead><tr><th>Timestamp</th><th>Category</th><th>Action</th><th>Details</th></tr></thead>
              <tbody>${events.map(ev => `
                <tr>
                  <td class="text-mono">${_esc(String(ev.timestamp || "").slice(0, 19).replace("T", " "))}</td>
                  <td>${_esc(ev.category || "Workflow")}</td>
                  <td><strong>${_esc(ev.action || "—")}</strong></td>
                  <td>${_esc(ev.details || ev.recordId || "—")}</td>
                </tr>`).join("")}
              </tbody>
            </table></div>
          ` : `<div class="leave-settings-empty text-sub">No audit events recorded yet.</div>`}
        `;
      }

      return "";
    },

    openApplyLeaveModal() {
      const u = this._state.user;
      const linkedId = this._state.linkedStaffId;
      if (!linkedId) {
        alert("Cannot submit leave: this portal account is not linked to an HR employee ID.");
        return;
      }
      const existing = document.getElementById("msv2LeaveModalOverlay");
      if (existing) existing.remove();
      const today = _todayIso();
      const overlay = document.createElement("div");
      overlay.id = "msv2LeaveModalOverlay";
      overlay.className = "medora-al-modal-overlay";
      overlay.innerHTML = `
        <div class="medora-al-modal" role="dialog" aria-modal="true">
          <div class="medora-al-modal-header">
            <h3>Apply for Leave</h3>
            <button type="button" class="medora-al-close" onclick="document.getElementById('msv2LeaveModalOverlay')?.remove()">&times;</button>
          </div>
          <form id="msv2LeaveForm" onsubmit="MedoraSettingsV2.submitLeave(event)" class="medora-al-modal-body">
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Leave Type <span class="required">*</span></label>
              <select id="msv2LeaveType" class="form-control" required>
                <option value="Annual Leave">Annual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Casual Leave">Casual Leave</option>
                <option value="Emergency Leave">Emergency Leave</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
              <div class="form-group"><label class="form-label">Start Date <span class="required">*</span></label><input type="date" id="msv2LeaveStart" class="form-control" min="${today}" required></div>
              <div class="form-group"><label class="form-label">End Date <span class="required">*</span></label><input type="date" id="msv2LeaveEnd" class="form-control" min="${today}" required></div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:10px;">
              <input type="checkbox" id="msv2LeaveHalfDay"> Half-day Leave
            </label>
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Reason <span class="required">*</span></label>
              <textarea id="msv2LeaveReason" class="form-control" rows="3" placeholder="Enter leave reason" required></textarea>
            </div>
            ${u.requireHandover ? `<div class="form-group"><label class="form-label">Staff Coverage / Handover</label><input id="msv2LeaveHandover" class="form-control" placeholder="Name or ID of covering colleague"></div>` : ""}
            <div id="msv2LeaveError" style="display:none;color:#B91C1C;font-size:12px;margin-top:8px;"></div>
          </form>
          <div class="medora-al-modal-footer">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('msv2LeaveModalOverlay')?.remove()">Cancel</button>
            <button type="submit" form="msv2LeaveForm" class="btn btn-primary">Submit to HR</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
      overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    },

    submitLeave(e) {
      e.preventDefault();
      if (!global.MedoraBridge) return;
      const u = this._state.user;
      const linkedId = this._state.linkedStaffId;
      const errEl = document.getElementById("msv2LeaveError");
      const showErr = (m) => { if (errEl) { errEl.style.display = "block"; errEl.textContent = m; } else alert(m); };
      if (!linkedId) return showErr("Cannot submit leave: account is not linked to an HR employee ID.");

      const leaveType = document.getElementById("msv2LeaveType")?.value || "Annual Leave";
      const startDate = document.getElementById("msv2LeaveStart")?.value || "";
      const endDate = document.getElementById("msv2LeaveEnd")?.value || "";
      const halfDay = !!document.getElementById("msv2LeaveHalfDay")?.checked;
      const reason = (document.getElementById("msv2LeaveReason")?.value || "").trim();
      const handover = (document.getElementById("msv2LeaveHandover")?.value || "").trim();

      if (!startDate || !endDate || endDate < startDate || !reason) {
        return showErr("Enter a valid date range and reason.");
      }
      const existing = global.MedoraBridge.list("leaveRequests");
      const overlap = existing.find(l =>
        l && l.staffId === linkedId &&
        ["Pending", "Pending Approval", "Approved"].includes(l.status) &&
        l.startDate <= endDate && l.endDate >= startDate
      );
      if (overlap) {
        return showErr(`Overlaps an existing ${overlap.status} request (${overlap.id}).`);
      }

      const rec = {
        id: "LV-" + linkedId.replace(/[^A-Za-z0-9]/g, "") + "-" + Date.now().toString(36).toUpperCase(),
        staffId: linkedId,
        staffName: u.name,
        department: u.department,
        leaveType,
        type: leaveType,
        startDate,
        endDate,
        halfDay,
        reason,
        handover,
        status: "Pending Approval",
        origin: this._state.portal,
        sourcePortal: this._state.portal
      };
      const saved = global.MedoraBridge.upsert("leaveRequests", rec, this._state.portal);
      if (!saved) return showErr("Failed to save leave request. Storage may be unavailable.");

      global.MedoraBridge.notify({
        title: `Leave Request Pending — ${rec.staffName} (${rec.id})`,
        targetPortal: "hr-payroll",
        staffId: rec.staffId,
        recordId: rec.id,
        sourcePortal: this._state.portal
      });

      document.getElementById("msv2LeaveModalOverlay")?.remove();
      if (typeof this._state.onRefresh === "function") this._state.onRefresh();
      else if (this._state.container) this.switchTab("leave");
    },

    viewPayslip(payslipId) {
      const linkedId = this._state.linkedStaffId;
      const u = this._state.user;
      const p = global.MedoraBridge ? global.MedoraBridge.findById("payslips", payslipId) : null;
      const okStatus = p && ["Finalized", "Locked", "Paid", "Released"].includes(p.status);
      if (!p || !linkedId || p.staffId !== linkedId || !okStatus) {
        alert("Access denied: released payslip not found for your linked HR employee ID.");
        return;
      }
      const cur = p.currency || u.currency || DEFAULT_CURRENCY;
      const gross = p.grossEarnings != null ? p.grossEarnings : (Array.isArray(p.earnings) ? p.earnings.reduce((s, e) => s + (Number(e.amount) || 0), 0) : 0);
      const ded = p.totalDeductions != null ? p.totalDeductions : (Array.isArray(p.deductions) ? p.deductions.reduce((s, d) => s + (Number(d.amount) || 0), 0) : 0);
      const existing = document.getElementById("msv2PayslipModal");
      if (existing) existing.remove();
      const modal = document.createElement("div");
      modal.id = "msv2PayslipModal";
      modal.className = "medora-al-modal-overlay";
      modal.innerHTML = `
        <div class="medora-al-modal" role="dialog" aria-modal="true" style="max-width:520px;">
          <div class="medora-al-modal-header">
            <h3>Payslip Details — ${_esc(p.id)}</h3>
            <button type="button" class="medora-al-close" onclick="document.getElementById('msv2PayslipModal')?.remove()">&times;</button>
          </div>
          <div class="medora-al-modal-body" style="font-size:13px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
              <div><span style="color:#6B7280;font-size:11.5px;">Employee Name &amp; ID</span><div><strong>${_esc(p.staffName || u.name)}</strong> (${_esc(p.staffId)})</div></div>
              <div><span style="color:#6B7280;font-size:11.5px;">Department &amp; Role</span><div><strong>${_esc(p.department || u.department)}</strong> &bull; ${_esc(p.role || u.role)}</div></div>
              <div><span style="color:#6B7280;font-size:11.5px;">Salary Period</span><div><strong>${_esc(p.periodLabel || p.period || "—")}</strong></div></div>
              <div><span style="color:#6B7280;font-size:11.5px;">Payslip Status</span><div>${_statusBadge(p.status)}</div></div>
            </div>
            <div style="border-top:1px solid #E5E7EB;padding-top:10px;display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;justify-content:space-between;"><span>Gross Earnings</span><strong>${_money(gross, cur)}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Total Deductions</span><strong>${_money(ded, cur)}</strong></div>
              <div style="display:flex;justify-content:space-between;border-top:1px solid #111827;padding-top:8px;font-size:14.5px;"><span><strong>Net Pay</strong></span><strong>${_money(p.netPay, cur)}</strong></div>
            </div>
          </div>
          <div class="medora-al-modal-footer">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('msv2PayslipModal')?.remove()">Close</button>
            <button type="button" class="btn btn-primary" onclick="MedoraSettingsV2.downloadPayslip('${_esc(p.id)}')">Print Payslip</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    },

    downloadPayslip(payslipId) {
      const linkedId = this._state.linkedStaffId;
      const u = this._state.user;
      const p = global.MedoraBridge ? global.MedoraBridge.findById("payslips", payslipId) : null;
      const okStatus = p && ["Finalized", "Locked", "Paid", "Released"].includes(p.status);
      if (!p || !linkedId || p.staffId !== linkedId || !okStatus) {
        alert("Access denied: released payslip not found.");
        return;
      }
      const cur = p.currency || u.currency || DEFAULT_CURRENCY;
      const gross = p.grossEarnings != null ? p.grossEarnings : (Array.isArray(p.earnings) ? p.earnings.reduce((s, e) => s + (Number(e.amount) || 0), 0) : 0);
      const ded = p.totalDeductions != null ? p.totalDeductions : (Array.isArray(p.deductions) ? p.deductions.reduce((s, d) => s + (Number(d.amount) || 0), 0) : 0);
      const w = window.open("", "_blank", "width=640,height=600");
      if (w) {
        w.document.write(`<html><head><title>Payslip ${_esc(p.id)}</title><style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#111827;}h2{margin:0 0 8px;}table{width:100%;border-collapse:collapse;margin:14px 0;}th,td{border:1px solid #D1D5DB;padding:8px;font-size:13px;text-align:left;}</style></head><body><h2>${_esc(u.hospital || "Medora Hospital")} — Payslip ${_esc(p.id)}</h2><p><strong>Employee:</strong> ${_esc(p.staffName || u.name)} (${_esc(p.staffId)})<br><strong>Department / Role:</strong> ${_esc(p.department || u.department)} — ${_esc(p.role || u.role)}<br><strong>Period:</strong> ${_esc(p.periodLabel || p.period || "—")}<br><strong>Status:</strong> ${_esc(p.status)}</p><table><tr><th>Item</th><th>Amount</th></tr><tr><td>Gross Earnings</td><td>${_money(gross, cur)}</td></tr><tr><td>Total Deductions</td><td>${_money(ded, cur)}</td></tr><tr><th>Net Pay</th><th>${_money(p.netPay, cur)}</th></tr></table><script>window.onload=function(){window.print();};</script></body></html>`);
        w.document.close();
      }
    },

    saveProfileContact() {
      const email = document.getElementById("msv2ProfEmail")?.value.trim();
      const phone = document.getElementById("msv2ProfPhone")?.value.trim();
      if (email) this._state.user.email = email;
      if (phone) this._state.user.phone = phone;
      const msg = document.getElementById("msv2ProfileMsg");
      if (msg) msg.textContent = "Contact details updated locally (demo mode).";
    },

    savePrefs() {
      const acctId = this._state.user.accountId || this._state.user.staffId || this._state.user.employeeId || "default";
      const existing = _getPrefs(acctId);
      const prefs = Object.assign({}, existing, {
        emailAlerts: document.getElementById("msv2Email") ? !!document.getElementById("msv2Email").checked : existing.emailAlerts,
        inAppAlerts: document.getElementById("msv2InApp") ? !!document.getElementById("msv2InApp").checked : existing.inAppAlerts,
        shiftReminders: document.getElementById("msv2Shift") ? !!document.getElementById("msv2Shift").checked : existing.shiftReminders,
        leaveAlerts: document.getElementById("msv2Leave") ? !!document.getElementById("msv2Leave").checked : existing.leaveAlerts,
        compactTables: document.getElementById("msv2Compact") ? !!document.getElementById("msv2Compact").checked : existing.compactTables,
        language: document.getElementById("msv2Lang")?.value || existing.language,
        dateFormat: document.getElementById("msv2DateFmt")?.value || existing.dateFormat,
        timeFormat: document.getElementById("msv2TimeFmt")?.value || existing.timeFormat
      });
      _savePrefs(acctId, prefs);
      const msg = document.getElementById("msv2PrefsMsg");
      if (msg) msg.textContent = "Preferences saved.";
    }
  };

  global.MedoraSettingsV2 = MedoraSettingsV2;
})(window);
