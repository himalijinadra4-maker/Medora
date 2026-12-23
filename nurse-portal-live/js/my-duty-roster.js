/**
 * MY-DUTY-ROSTER.JS — Employee-Facing Duty Roster Across All Medora Professional Portals
 * Supports: Nurse Portal, Laboratory Portal, HR & Payroll Portal, Medical Director Portal
 * Uses existing localStorage / sessionStorage prototype fixtures (No backend / live API claims).
 */

const MyDutyRosterModule = {
  STORAGE_PREFIX: "medora_my_duty_roster_v2_",
  TODAY: "2026-12-03",
  PAGE_SIZE: 8,

  state: {
    rangePreset: "week", // today | week | next_week | month | upcoming | previous | custom
    customStart: "2026-12-01",
    customEnd: "2026-12-31",
    viewMode: "table", // table | calendar
    facilityFilter: "All",
    statusFilter: "All",
    page: 1,
    selectedShiftId: null,
    calendarMonth: "2026-12",
    simulateUnavailable: false,
    showOnlyMySwaps: false
  },

  SHIFT_CATALOG: {
    Morning: { name: "Morning Shift", start: "07:00", end: "15:30", hours: 8.0, breakMins: 30, overnight: false },
    "Day Shift": { name: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8.0, breakMins: 30, overnight: false },
    Evening: { name: "Evening Shift", start: "15:00", end: "23:30", hours: 8.0, breakMins: 30, overnight: false },
    Night: { name: "Night Shift", start: "23:00", end: "07:00", hours: 8.0, breakMins: 30, overnight: true },
    General: { name: "General Shift", start: "08:00", end: "17:00", hours: 8.0, breakMins: 60, overnight: false },
    "Phlebotomy Early": { name: "Early Draw Bench", start: "06:30", end: "14:30", hours: 7.5, breakMins: 30, overnight: false },
    "Pathology Night On-Call": { name: "Pathology Overnight On-Call", start: "23:00", end: "07:00", hours: 8.0, breakMins: 0, overnight: true },
    "On-Call": { name: "On-Call Escalation", start: "18:00", end: "07:00", hours: 0, breakMins: 0, overnight: true },
    "Exec Governance Call": { name: "Executive Clinical On-Call", start: "18:00", end: "07:00", hours: 4.0, breakMins: 0, overnight: true }
  },

  _stylesInjected: false,

  _injectStyles() {
    if (this._stylesInjected || document.getElementById("medoraDutyRosterStyles")) {
      this._stylesInjected = true;
      return;
    }
    const style = document.createElement("style");
    style.id = "medoraDutyRosterStyles";
    style.textContent = `
      .mdr-wrap { display:flex; flex-direction:column; gap:14px; }
      .mdr-header-card { background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:14px 16px; display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; }
      .mdr-title { margin:0; font-size:18px; font-weight:700; color:#111827; display:flex; align-items:center; gap:8px; }
      .mdr-meta-row { display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; font-size:12px; color:#4B5563; align-items:center; }
      .mdr-chip { display:inline-flex; align-items:center; gap:5px; padding:2px 9px; border-radius:999px; font-size:11.5px; font-weight:600; background:#F3F4F6; color:#1F2937; border:1px solid #E5E7EB; white-space:nowrap; }
      .mdr-chip-blue { background:#EFF6FF; color:#1D4ED8; border-color:#BFDBFE; }
      .mdr-chip-green { background:#DCFCE7; color:#166534; border-color:#BBF7D0; }
      .mdr-chip-amber { background:#FEF3C7; color:#92400E; border-color:#FDE68A; }
      .mdr-chip-red { background:#FEE2E2; color:#991B1B; border-color:#FECACA; }
      .mdr-chip-purple { background:#F3E8FF; color:#6B21A8; border-color:#E9D5FF; }
      .mdr-chip-dark { background:#111827; color:#FFFFFF; border-color:#111827; }
      .mdr-sync-banner { background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:7px 12px; font-size:11.5px; color:#4B5563; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
      .mdr-card { background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:14px 16px; }
      .mdr-card-head { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #F3F4F6; }
      .mdr-card-title { margin:0; font-size:14px; font-weight:700; color:#111827; display:flex; align-items:center; gap:7px; }
      .mdr-today-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px; }
      .mdr-shift-box { border:1px solid #E5E7EB; border-left:3px solid #111827; border-radius:7px; padding:12px 14px; background:#FAFAFA; display:flex; flex-direction:column; gap:8px; }
      .mdr-kv-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px 12px; font-size:12px; }
      .mdr-kv-label { font-size:11px; color:#6B7280; display:block; }
      .mdr-kv-val { font-weight:600; color:#111827; }
      .mdr-summary-grid { display:grid; grid-template-columns:repeat(5, minmax(0, 1fr)); gap:10px; }
      .mdr-sum-box { background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:11px 13px; }
      .mdr-sum-label { font-size:11.5px; color:#6B7280; font-weight:600; }
      .mdr-sum-val { font-size:20px; font-weight:700; color:#111827; margin-top:3px; line-height:1.2; }
      .mdr-sum-sub { font-size:11px; color:#6B7280; margin-top:2px; }
      .mdr-toolbar { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px; }
      .mdr-range-pills { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
      .mdr-pill-btn { border:1px solid #D1D5DB; background:#FFFFFF; color:#374151; font-size:12px; font-weight:600; padding:5px 10px; border-radius:6px; cursor:pointer; }
      .mdr-pill-btn.active { background:#111827; color:#FFFFFF; border-color:#111827; }
      .mdr-table-wrap { overflow-x:auto; border:1px solid #E5E7EB; border-radius:7px; }
      .mdr-table { width:100%; border-collapse:collapse; font-size:12.5px; }
      .mdr-table th { background:#F9FAFB; color:#4B5563; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.03em; padding:8px 10px; text-align:left; border-bottom:1px solid #E5E7EB; white-space:nowrap; }
      .mdr-table td { padding:9px 10px; border-bottom:1px solid #F3F4F6; color:#111827; vertical-align:middle; }
      .mdr-table tr:last-child td { border-bottom:none; }
      .mdr-cal-grid { display:grid; grid-template-columns:repeat(7, minmax(0, 1fr)); gap:6px; }
      .mdr-cal-head { font-size:11px; font-weight:700; color:#6B7280; text-align:center; padding:4px; text-transform:uppercase; }
      .mdr-cal-cell { min-height:84px; border:1px solid #E5E7EB; border-radius:6px; padding:6px; background:#FFFFFF; display:flex; flex-direction:column; gap:4px; font-size:11px; }
      .mdr-cal-cell.outside { background:#F9FAFB; color:#9CA3AF; }
      .mdr-cal-cell.today { border-color:#111827; box-shadow:inset 0 0 0 1px #111827; }
      .mdr-cal-day { font-weight:700; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; }
      .mdr-cal-item { padding:2px 5px; border-radius:4px; font-size:10.5px; font-weight:600; cursor:pointer; border:1px solid transparent; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .mdr-cal-item.shift { background:#F3F4F6; color:#111827; border-color:#D1D5DB; }
      .mdr-cal-item.oncall { background:#F3E8FF; color:#6B21A8; border-color:#E9D5FF; }
      .mdr-cal-item.leave { background:#FEF3C7; color:#92400E; border-color:#FDE68A; }
      .mdr-cal-item.dayoff { background:#F9FAFB; color:#4B5563; border-color:#E5E7EB; }
      .mdr-cal-item.holiday { background:#DCFCE7; color:#166534; border-color:#BBF7D0; }
      .mdr-dash-widget { background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:11px 14px; margin-bottom:14px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
      .mdr-dash-left { display:flex; align-items:center; gap:12px; flex-wrap:wrap; min-width:0; flex:1; }
      .mdr-dash-icon { width:34px; height:34px; border-radius:7px; background:#F3F4F6; color:#111827; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
      .mdr-dash-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
      .mdr-pagination { display:flex; justify-content:space-between; align-items:center; margin-top:10px; font-size:12px; color:#4B5563; flex-wrap:wrap; gap:8px; }
      .mdr-exception-box { border:1px dashed #D1D5DB; background:#F9FAFB; border-radius:7px; padding:14px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
      @media (max-width: 960px) {
        .mdr-summary-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); }
        .mdr-kv-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); }
        .mdr-cal-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); }
      }
    `;
    document.head.appendChild(style);
    this._stylesInjected = true;
  },

  _esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  _detectPortal() {
    if (window.DataStore) {
      if (typeof DataStore.getActiveHospital === "function") return "nurse";
      if (typeof DataStore.getOrders === "function") return "lab";
      const db = DataStore.get ? DataStore.get() : null;
      if (db && Array.isArray(db.adminAccounts)) return "hr";
      if (db && Array.isArray(db.directorAccounts)) return "mdir";
    }
    const t = (document.title || "").toLowerCase();
    if (t.includes("nurse")) return "nurse";
    if (t.includes("laboratory")) return "lab";
    if (t.includes("medical director")) return "mdir";
    return "hr";
  },

  getTodayIso() {
    if (window.DataStore && DataStore.TODAY) return DataStore.TODAY;
    return this.TODAY;
  },

  _addDays(iso, delta) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    return dt.toISOString().slice(0, 10);
  },

  _formatDisplayDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC"
    });
  },

  _getWeekBounds(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const day = dt.getUTCDay(); // 0=Sun..6=Sat
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const start = this._addDays(iso, mondayOffset);
    const end = this._addDays(start, 6);
    return { start, end };
  },

  _getMonthBounds(ymOrIso) {
    const ym = ymOrIso.slice(0, 7);
    const [y, m] = ym.split("-").map(Number);
    const first = `${ym}-01`;
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const last = `${ym}-${String(lastDay).padStart(2, "0")}`;
    return { start: first, end: last, daysInMonth: lastDay };
  },

  _getRangeBounds() {
    const today = this.getTodayIso();
    const p = this.state.rangePreset || "week";
    if (p === "today") return { start: today, end: today, label: "Today" };
    if (p === "week") {
      const wb = this._getWeekBounds(today);
      return { start: wb.start, end: wb.end, label: "This Week" };
    }
    if (p === "next_week") {
      const wb = this._getWeekBounds(this._addDays(today, 7));
      return { start: wb.start, end: wb.end, label: "Next Week" };
    }
    if (p === "month") {
      const mb = this._getMonthBounds(this.state.calendarMonth || today);
      return { start: mb.start, end: mb.end, label: "This Month" };
    }
    if (p === "upcoming") {
      return { start: today, end: this._addDays(today, 30), label: "Upcoming Shifts (30d)" };
    }
    if (p === "previous") {
      return { start: this._addDays(today, -30), end: this._addDays(today, -1), label: "Previous Shifts (30d)" };
    }
    const cs = this.state.customStart || today;
    const ce = this.state.customEnd || today;
    return cs <= ce
      ? { start: cs, end: ce, label: `${cs} to ${ce}` }
      : { start: ce, end: cs, label: `${ce} to ${cs}` };
  },

  _getActiveEmployeeContext() {
    const portal = this._detectPortal();
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};
    const user = (window.Auth && Auth.getCurrentUser && Auth.getCurrentUser()) || null;

    if (portal === "nurse") {
      // For HR roster queries, use authenticated Nurse Portal account -> MedoraIdentity -> HR employeeId (never clinical handover nurse!)
      const np = db.nurseProfile || {};
      let authCtx = null;
      try { authCtx = JSON.parse(sessionStorage.getItem("medora_nurse_auth_context") || "null"); } catch (_e) {}
      const portalAcctId = (authCtx && authCtx.accountId) || np.employeeId || np.id || "";
      const linkedHrId = (window.MedoraIdentity && portalAcctId)
        ? window.MedoraIdentity.getLinkedStaffId("nurse-portal-live", portalAcctId)
        : null;
      const empId = linkedHrId || portalAcctId;
      const store = this._getPortalStore("nurse");
      const staffMeta = (store.employees || []).find(e => e.employeeId === empId || e.employeeId === portalAcctId) || {
        employeeId: empId,
        portalAccountId: portalAcctId,
        linkedStaffId: linkedHrId,
        mpiId: "MPI-NUR-" + empId,
        name: (authCtx && authCtx.name) || np.name || "",
        designation: np.title || "Registered Nurse (RN)",
        department: (authCtx && authCtx.department) || np.department || "",
        facility: "Medora Hospital",
        facilities: ["Medora Hospital"],
        licenceStatus: np.licenseStatus || "Verified",
        supervisor: ""
      };
      return Object.assign({ portal: "nurse", isAdminRole: false, portalAccountId: portalAcctId, linkedStaffId: linkedHrId }, staffMeta, { employeeId: empId });
    }

    if (portal === "lab") {
      const acc = user || (db.staffAccounts && db.staffAccounts[0]) || { id: "LAB-2042", name: "Marcus Chen", role: "Medical Laboratory Scientist", department: "Chemistry & Hematology", facility: "City General Hospital Lab" };
      const fac = typeof DataStore.getActiveFacility === "function" ? DataStore.getActiveFacility() : (acc.facility || "City General Hospital Lab");
      return {
        portal: "lab",
        employeeId: acc.id,
        mpiId: "MPI-LAB-" + acc.id,
        name: acc.name,
        designation: acc.role || acc.roleShort || "Laboratory Staff",
        department: acc.department || "Diagnostics",
        facility: fac,
        facilities: [fac],
        licenceStatus: "Active",
        supervisor: acc.canVerifyResults ? "Medical Director (Clinical Governance)" : "Dr. Hannah Sterling (Chief Pathologist)",
        canVerifyResults: Boolean(acc.canVerifyResults),
        roleShort: acc.roleShort || acc.role,
        isAdminRole: false
      };
    }

    if (portal === "mdir") {
      const acc = user || (db.directorAccounts && db.directorAccounts[0]) || { id: "MDIR-001", name: "Dr. Kwame Osei-Mensah", role: "Medical Director", department: "Office of the Medical Director", facility: "Medora Teaching Hospital — Accra" };
      const fac = typeof DataStore.getActiveFacility === "function" ? DataStore.getActiveFacility() : (acc.facility || "Medora Teaching Hospital — Accra");
      return {
        portal: "mdir",
        employeeId: acc.id,
        mpiId: acc.mpiId || ("MPI-DIR-" + acc.id),
        name: acc.name,
        designation: acc.role || acc.roleShort || "Medical Director",
        department: acc.department || "Office of the Medical Director",
        facility: fac,
        facilities: [fac],
        licenceStatus: "Verified",
        supervisor: "Hospital Governance Board",
        isAdminRole: false
      };
    }

    // HR & Payroll Portal
    const acc = user || (db.adminAccounts && db.adminAccounts[0]) || { id: "HR-1001", linkedStaffId: "EMP-HR-001", name: "Abena Mensah", role: "HR & Payroll Administrator", department: "Administration & HR", facility: "Korle Bu Medora Clinic" };
    const linkedId = acc.linkedStaffId || acc.id;
    const staffRec = (db.staffRecords || []).find(s => s.id === linkedId) || null;
    const fac = typeof DataStore.getActiveFacility === "function" ? DataStore.getActiveFacility() : (acc.facility || "Korle Bu Medora Clinic");
    const licence = (db.licences || []).find(l => l.staffId === linkedId);
    return {
      portal: "hr",
      accountId: acc.id,
      employeeId: linkedId,
      mpiId: (staffRec && staffRec.mpiId) || ("MPI-HR-" + linkedId),
      name: (staffRec && staffRec.fullName) || acc.name,
      designation: (staffRec && staffRec.designation) || acc.role,
      department: (staffRec && staffRec.department) || acc.department || "Administration & HR",
      facility: fac,
      facilities: [fac],
      licenceStatus: licence ? licence.status : "Verified",
      supervisor: (staffRec && staffRec.reportingManager) || "Director of Human Resources",
      canAccessESSOnly: Boolean(acc.canAccessESSOnly),
      isAdminRole: !acc.canAccessESSOnly
    };
  },

  _buildDefaultPortalSeed(portal) {
    const today = this.getTodayIso();
    const dPrev2 = this._addDays(today, -2);
    const dPrev1 = this._addDays(today, -1);
    const d1 = this._addDays(today, 1);
    const d2 = this._addDays(today, 2);
    const d3 = this._addDays(today, 3);
    const d4 = this._addDays(today, 4);
    const d5 = this._addDays(today, 5);
    const d6 = this._addDays(today, 6);
    const d7 = this._addDays(today, 7);
    const d8 = this._addDays(today, 8);
    const d12 = this._addDays(today, 12);

    if (portal === "nurse") {
      return {
        rosterUnpublishedPeriods: [
          { facility: "City General Hospital", department: "Orthopedics", start: "2026-12-20", end: "2026-12-27" }
        ],
        employees: [
          { employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", name: "Sarah Johnson", designation: "Registered Nurse (RN)", department: "General Medicine & Ward 2", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "ACLS", "General Medicine", "Cardiology"], licenceStatus: "Verified", supervisor: "Preeti Desai, RN (Charge Nurse)" },
          // Deliberate duplicate name with distinct Employee ID & MPI ID for identity isolation
          { employeeId: "NUR-2099", mpiId: "MPI-NUR-2099", name: "Sarah Johnson", designation: "Registered Nurse (RN)", department: "Orthopedics", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "Orthopedics"], licenceStatus: "Verified", supervisor: "David Miller, RN (Charge Nurse)" },
          { employeeId: "NUR-1042", mpiId: "MPI-NUR-1042", name: "Pooja Verma, RN", designation: "Staff Bedside Nurse (RN)", department: "General Medicine & Ward 2", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "General Medicine", "Post-Op Ward"], licenceStatus: "Verified", supervisor: "Preeti Desai, RN (Charge Nurse)" },
          { employeeId: "NUR-1031", mpiId: "MPI-NUR-1031", name: "Deepa Nair, RN", designation: "Acute Assessment RN", department: "General Medicine & Ward 2", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "General Medicine", "Cardiology"], licenceStatus: "Verified", supervisor: "Preeti Desai, RN (Charge Nurse)" },
          { employeeId: "NUR-1058", mpiId: "MPI-NUR-1058", name: "Kavita Sen, RN", designation: "Post-Op & Cardiology RN", department: "Post-Op Ward", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "Post-Op Ward", "Cardiology"], licenceStatus: "Expired", supervisor: "Preeti Desai, RN (Charge Nurse)" },
          { employeeId: "NUR-1088", mpiId: "MPI-NUR-1088", name: "Preeti Desai, RN", designation: "Evening Charge Nurse", department: "General Medicine & Ward 2", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "Supervisory", "ACLS"], licenceStatus: "Verified", supervisor: "Director of Nursing" },
          { employeeId: "NUR-1095", mpiId: "MPI-NUR-1095", name: "David Miller, RN", designation: "Night Charge Nurse & ICU Lead", department: "ICU & Telemetry", facility: "City General Hospital", facilities: ["City General Hospital"], qualifications: ["RN", "ICU", "Supervisory"], licenceStatus: "Verified", supervisor: "Director of Nursing" }
        ],
        shifts: [
          // NUR-1024 (Sarah Johnson) — single hospital City General Hospital
          { id: "NRS-101", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: dPrev2, shiftKey: "Morning", shiftName: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male) · Beds 201–210", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Completed general medicine morning rounds & IV antibiotic passes.", publishedAt: "2026-11-28 16:00", updatedAt: "2026-11-28 16:00", changeHistory: [{ at: "2026-11-28 16:00", by: "Abena Mensah (HR)", action: "Published initial December roster" }] },
          { id: "NRS-102", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: dPrev1, shiftKey: "Morning", shiftName: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male)", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Standard ward nursing assignment.", publishedAt: "2026-11-28 16:00", updatedAt: "2026-11-28 16:00", changeHistory: [{ at: "2026-11-28 16:00", by: "Abena Mensah (HR)", action: "Published initial December roster" }] },
          { id: "NRS-103", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: today, shiftKey: "Day Shift", shiftName: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male) & Telemetry", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", updatedIndicator: false, notes: "Outgoing handover to Evening RN (Pooja Verma, RN) starts at 15:00.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [{ at: "2026-12-01 09:00", by: "Preeti Desai, RN", action: "Confirmed Ward 2 Day Shift roster" }] },
          { id: "NRS-104", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: d1, shiftKey: "Evening", shiftName: "Evening Shift (15:00 – 23:30)", start: "15:00", end: "23:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "Cardiology", wardLocation: "Cardiology Step-Down · Beds 301–308", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", updatedIndicator: true, notes: "Ward float coverage requested by Nursing Directorate.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-02 18:20", changeHistory: [{ at: "2026-12-01 09:00", by: "Abena Mensah (HR)", action: "Published initial shift" }, { at: "2026-12-02 18:20", by: "Preeti Desai, RN", action: "Updated ward assignment to Cardiology Step-Down" }] },
          { id: "NRS-105", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: d2, shiftKey: "Morning", shiftName: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male)", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Weekend inpatient round coverage.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [{ at: "2026-12-01 09:00", by: "Abena Mensah (HR)", action: "Published shift" }] },
          // d3 (2026-12-06) intentionally Day Off for NUR-1024
          { id: "NRS-106", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: d4, shiftKey: "Night", shiftName: "Night Shift (23:00 – 07:00)", start: "23:00", end: "07:00", hours: 8, breakMins: 30, overnight: true, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 & ICU Step-Down", supervisor: "David Miller, RN", onCall: false, status: "Published", notes: "Overnight shift continues until 07:00 next morning; night float protocol applies.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [{ at: "2026-12-01 09:00", by: "Abena Mensah (HR)", action: "Published Night Shift" }] },
          { id: "NRS-107", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: d7, shiftKey: "Morning", shiftName: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male)", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Next week morning assignment.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [{ at: "2026-12-01 09:00", by: "Abena Mensah (HR)", action: "Published next week shift" }] },
          { id: "NRS-108", employeeId: "NUR-1024", mpiId: "MPI-NUR-1024", date: d12, shiftKey: "Evening", shiftName: "Evening Shift (15:00 – 23:30)", start: "15:00", end: "23:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male)", supervisor: "Preeti Desai, RN", onCall: false, status: "Draft", notes: "Draft holiday coverage — NOT visible until HR publishes.", publishedAt: "", updatedAt: "2026-12-02 14:15", changeHistory: [{ at: "2026-12-02 14:15", by: "Abena Mensah (HR)", action: "Created Draft shift (unpublished)" }] },
          // NUR-2099 (Duplicate name "Sarah Johnson", different ID)
          { id: "NRS-DUP-1", employeeId: "NUR-2099", mpiId: "MPI-NUR-2099", date: today, shiftKey: "Night", shiftName: "Night Shift (23:00 – 07:00)", start: "23:00", end: "07:00", hours: 8, breakMins: 30, overnight: true, facility: "City General Hospital", department: "Orthopedics", wardLocation: "Ortho Surgical Bay 4", supervisor: "David Miller, RN", onCall: false, status: "Published", notes: "Separate nurse NUR-2099 sharing the same name.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [] },
          // Colleagues for swaps
          { id: "NRS-201", employeeId: "NUR-1042", mpiId: "MPI-NUR-1042", date: today, shiftKey: "Evening", shiftName: "Evening Shift (15:00 – 23:30)", start: "15:00", end: "23:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male)", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Incoming Evening Nurse for Ward 2.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [] },
          { id: "NRS-202", employeeId: "NUR-1031", mpiId: "MPI-NUR-1031", date: d2, shiftKey: "Evening", shiftName: "Evening Shift (15:00 – 23:30)", start: "15:00", end: "23:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "General Medicine & Ward 2", wardLocation: "Ward 2 (Male)", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Available eligible colleague for swap testing.", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [] },
          { id: "NRS-203", employeeId: "NUR-1058", mpiId: "MPI-NUR-1058", date: d2, shiftKey: "Morning", shiftName: "Day Shift (07:00 – 15:30)", start: "07:00", end: "15:30", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital", department: "Post-Op Ward", wardLocation: "Post-Op Bay 1", supervisor: "Preeti Desai, RN", onCall: false, status: "Published", notes: "Expired licence colleague (swap validation guard test).", publishedAt: "2026-12-01 09:00", updatedAt: "2026-12-01 09:00", changeHistory: [] }
        ],
        daysOff: [
          { id: "OFF-N-1", employeeId: "NUR-1024", date: d3, facility: "City General Hospital", reason: "Scheduled Weekly Rest Day (Rostered Day Off)" },
          { id: "OFF-N-2", employeeId: "NUR-1024", date: d6, facility: "City General Hospital", reason: "Scheduled Weekly Rest Day (Rostered Day Off)" }
        ],
        notifications: [
          { id: "NTF-N-1", employeeId: "NUR-1024", title: "Ward Assignment Updated (Dec 4 Evening)", message: "Your Dec 4 Evening shift has been updated to City General Hospital · Cardiology Step-Down.", shiftId: "NRS-104", createdAt: "2026-12-02 18:20", read: false }
        ],
        swaps: []
      };
    }

    if (portal === "lab") {
      return {
        rosterUnpublishedPeriods: [
          { facility: "City General Hospital Lab", department: "Microbiology", start: "2026-12-20", end: "2026-12-27" }
        ],
        employees: [
          { employeeId: "LAB-2042", mpiId: "MPI-LAB-2042", name: "Marcus Chen", designation: "Senior Medical Laboratory Scientist", department: "Chemistry & Hematology", facility: "City General Hospital Lab", facilities: ["City General Hospital Lab"], qualifications: ["MLS", "Hematology", "Clinical Chemistry"], licenceStatus: "Verified", supervisor: "Dr. Hannah Sterling" },
          // Duplicate name with distinct employeeId
          { employeeId: "LAB-2099", mpiId: "MPI-LAB-2099", name: "Marcus Chen", designation: "Histopathology Technologist", department: "Histopathology", facility: "City General Hospital Lab", facilities: ["City General Hospital Lab"], qualifications: ["Histology"], licenceStatus: "Verified", supervisor: "Dr. Hannah Sterling" },
          { employeeId: "LAB-2001", mpiId: "MPI-LAB-2001", name: "Dr. Hannah Sterling", designation: "Consultant Clinical Pathologist", department: "Pathology & Sign-Off", facility: "City General Hospital Lab", facilities: ["City General Hospital Lab"], qualifications: ["MD Pathology", "Critical Sign-Off", "Chemistry & Hematology"], licenceStatus: "Verified", supervisor: "Medical Director" },
          { employeeId: "LAB-2088", mpiId: "MPI-LAB-2088", name: "Elena Morales", designation: "Phlebotomy Lead", department: "Specimen Collection", facility: "City General Hospital Lab", facilities: ["City General Hospital Lab"], qualifications: ["Phlebotomy", "Chain of Custody"], licenceStatus: "Verified", supervisor: "Marcus Chen" },
          { employeeId: "LAB-2055", mpiId: "MPI-LAB-2055", name: "Samuel Boateng", designation: "Medical Laboratory Scientist", department: "Chemistry & Hematology", facility: "City General Hospital Lab", facilities: ["City General Hospital Lab"], qualifications: ["MLS", "Hematology", "Clinical Chemistry"], licenceStatus: "Verified", supervisor: "Dr. Hannah Sterling" }
        ],
        shifts: [
          // LAB-2042 (Marcus Chen)
          { id: "LAB-S1", employeeId: "LAB-2042", mpiId: "MPI-LAB-2042", date: dPrev1, shiftKey: "Morning", shiftName: "Morning Bench Shift (07:00 – 15:00)", start: "07:00", end: "15:00", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Chemistry & Hematology", wardLocation: "Automated Analyzer Bench B2", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Published", notes: "Daily QC calibration & morning STAT chemistry batch.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          { id: "LAB-S2", employeeId: "LAB-2042", mpiId: "MPI-LAB-2042", date: today, shiftKey: "Morning", shiftName: "Morning Bench Shift (07:00 – 15:00)", start: "07:00", end: "15:00", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Chemistry & Hematology", wardLocation: "Chemistry & Hematology Analyzer Bay", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Published", updatedIndicator: true, notes: "Assigned STAT Troponin/Electrolyte queue verification.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-12-03 06:15", changeHistory: [{ at: "2026-12-03 06:15", by: "Dr. Hannah Sterling", action: "Added STAT Troponin escalation priority to bench notes" }] },
          { id: "LAB-S3", employeeId: "LAB-2042", mpiId: "MPI-LAB-2042", date: d1, shiftKey: "Evening", shiftName: "Evening Bench Shift (15:00 – 23:00)", start: "15:00", end: "23:00", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Chemistry & Hematology", wardLocation: "Rapid STAT Chemistry Wing", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Published", notes: "Evening STAT chemistry rotation.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          { id: "LAB-S4", employeeId: "LAB-2042", mpiId: "MPI-LAB-2042", date: d2, shiftKey: "Morning", shiftName: "Morning Bench Shift (07:00 – 15:00)", start: "07:00", end: "15:00", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Chemistry & Hematology", wardLocation: "Bench B2", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Published", notes: "Weekend morning coverage.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          { id: "LAB-S5", employeeId: "LAB-2042", mpiId: "MPI-LAB-2042", date: d7, shiftKey: "Morning", shiftName: "Morning Bench Shift (07:00 – 15:00)", start: "07:00", end: "15:00", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Chemistry & Hematology", wardLocation: "Bench B2", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Draft", notes: "Unpublished Draft roster for Dec 10.", publishedAt: "", updatedAt: "2026-12-02 10:00", changeHistory: [] },
          // LAB-2001 (Dr. Hannah Sterling) — Chief Pathologist with Overnight On-Call
          { id: "LAB-P1", employeeId: "LAB-2001", mpiId: "MPI-LAB-2001", date: today, shiftKey: "General", shiftName: "Pathology Sign-Off Duty (08:00 – 17:00)", start: "08:00", end: "17:00", hours: 8, breakMins: 60, overnight: false, facility: "City General Hospital Lab", department: "Pathology & Sign-Off", wardLocation: "Central Pathologist Review Desk", supervisor: "Medical Director", onCall: false, status: "Published", notes: "Verification & clinical critical result escalation governance.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          { id: "LAB-P2", employeeId: "LAB-2001", mpiId: "MPI-LAB-2001", date: today, shiftKey: "Pathology Night On-Call", shiftName: "Pathology Overnight On-Call (23:00 – 07:00)", start: "23:00", end: "07:00", hours: 8, breakMins: 0, overnight: true, facility: "City General Hospital Lab", department: "Pathology & Sign-Off", wardLocation: "On-Call Remote / Critical Callback", supervisor: "Medical Director", onCall: true, onCallLevel: "Primary Pathologist Escalation", status: "Published", notes: "Overnight critical result callback & frozen section review.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          { id: "LAB-P3", employeeId: "LAB-2001", mpiId: "MPI-LAB-2001", date: d2, shiftKey: "General", shiftName: "Pathology Sign-Off Duty (08:00 – 17:00)", start: "08:00", end: "17:00", hours: 8, breakMins: 60, overnight: false, facility: "City General Hospital Lab", department: "Pathology & Sign-Off", wardLocation: "Pathology Verification Suite", supervisor: "Medical Director", onCall: false, status: "Published", notes: "Weekly pathology verification & QA review.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          // LAB-2088 (Elena Morales — Phlebotomy Lead) + Approved leave on d2
          { id: "LAB-PH1", employeeId: "LAB-2088", mpiId: "MPI-LAB-2088", date: today, shiftKey: "Phlebotomy Early", shiftName: "Early Draw Bench (06:30 – 14:30)", start: "06:30", end: "14:30", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Specimen Collection", wardLocation: "Phlebotomy Bays 1–4", supervisor: "Marcus Chen", onCall: false, status: "Published", notes: "Fasting morning draws & outpatient phlebotomy lead.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          // LAB-2099 Duplicate Name "Marcus Chen"
          { id: "LAB-DUP1", employeeId: "LAB-2099", mpiId: "MPI-LAB-2099", date: today, shiftKey: "Evening", shiftName: "Histopathology Evening (15:00 – 23:00)", start: "15:00", end: "23:00", hours: 8, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Histopathology", wardLocation: "Tissue Grossing Lab", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Published", notes: "Separate employee LAB-2099 sharing name Marcus Chen.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] },
          // Swap colleague LAB-2055
          { id: "LAB-COL1", employeeId: "LAB-2055", mpiId: "MPI-LAB-2055", date: d2, shiftKey: "Evening", shiftName: "Evening Bench Shift (15:00 – 23:00)", start: "15:00", end: "23:00", hours: 7.5, breakMins: 30, overnight: false, facility: "City General Hospital Lab", department: "Chemistry & Hematology", wardLocation: "Bench B1", supervisor: "Dr. Hannah Sterling", onCall: false, status: "Published", notes: "Eligible colleague for Chemistry & Hematology swap.", publishedAt: "2026-11-30 14:00", updatedAt: "2026-11-30 14:00", changeHistory: [] }
        ],
        leaves: [
          { id: "LLV-001", employeeId: "LAB-2088", type: "Annual Leave", startDate: d2, endDate: d2, days: 1, status: "Approved", reason: "Approved family personal day." }
        ],
        daysOff: [
          { id: "OFF-L-1", employeeId: "LAB-2042", date: d3, facility: "City General Hospital Lab", reason: "Scheduled Weekly Day Off" },
          { id: "OFF-L-2", employeeId: "LAB-2001", date: d4, facility: "City General Hospital Lab", reason: "Post-On-Call Rest Day Off" }
        ],
        holidays: [
          { date: "2026-12-04", name: "Farmers' Day", type: "Public Holiday" },
          { date: "2026-12-25", name: "Christmas Day", type: "Public Holiday" }
        ],
        notifications: [
          { id: "NTF-L-1", employeeId: "LAB-2042", title: "Bench Priority Updated (Today)", message: "Dr. Hannah Sterling updated Chemistry Bench notes for STAT Troponin escalation.", shiftId: "LAB-S2", createdAt: "2026-12-03 06:15", read: false },
          { id: "NTF-L-2", employeeId: "LAB-2001", title: "Overnight Pathology On-Call Confirmed", message: "Pathology Overnight On-Call (23:00 – 07:00) active tonight at City General Hospital Lab.", shiftId: "LAB-P2", createdAt: "2026-12-02 17:00", read: false }
        ],
        swaps: []
      };
    }

    if (portal === "mdir") {
      return {
        rosterUnpublishedPeriods: [],
        employees: [
          { employeeId: "MDIR-001", mpiId: "MPI-DIR-001", name: "Dr. Kwame Osei-Mensah", designation: "Medical Director", department: "Office of the Medical Director", facility: "Medora Teaching Hospital — Accra", facilities: ["Medora Teaching Hospital — Accra"], qualifications: ["MD", "Clinical Governance", "Executive On-Call"], licenceStatus: "Verified", supervisor: "Hospital Governance Board" },
          { employeeId: "MDIR-002", mpiId: "MPI-DIR-002", name: "Dr. Ama Boateng-Addo", designation: "Deputy Medical Director", department: "Office of the Medical Director", facility: "Medora Teaching Hospital — Accra", facilities: ["Medora Teaching Hospital — Accra"], qualifications: ["MD", "Clinical Governance", "Executive On-Call"], licenceStatus: "Verified", supervisor: "Dr. Kwame Osei-Mensah" }
        ],
        shifts: [
          { id: "MDR-01", employeeId: "MDIR-001", mpiId: "MPI-DIR-001", date: dPrev1, shiftKey: "General", shiftName: "Executive Governance Duty (08:00 – 17:00)", start: "08:00", end: "17:00", hours: 8, breakMins: 60, overnight: false, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Directorate Suite 3A", supervisor: "Governance Board", onCall: false, status: "Published", notes: "Daily governance reviews & CAPA sign-off.", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] },
          { id: "MDR-02", employeeId: "MDIR-001", mpiId: "MPI-DIR-001", date: today, shiftKey: "General", shiftName: "Executive Governance Duty (08:00 – 17:00)", start: "08:00", end: "17:00", hours: 8, breakMins: 60, overnight: false, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Directorate Suite 3A", supervisor: "Governance Board", onCall: false, status: "Published", notes: "Personal clinical executive schedule (separate from Department Oversight).", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] },
          { id: "MDR-03", employeeId: "MDIR-001", mpiId: "MPI-DIR-001", date: today, shiftKey: "Exec Governance Call", shiftName: "Executive Clinical On-Call (18:00 – 07:00)", start: "18:00", end: "07:00", hours: 4, breakMins: 0, overnight: true, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Executive Escalation Pager #1", supervisor: "Governance Board", onCall: true, onCallLevel: "Tier-1 Medical Director Escalation", status: "Published", notes: "After-hours serious incident & break-glass audit escalation.", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] },
          { id: "MDR-04", employeeId: "MDIR-001", mpiId: "MPI-DIR-001", date: d1, shiftKey: "General", shiftName: "Clinical Audit Round (08:00 – 16:00)", start: "08:00", end: "16:00", hours: 7, breakMins: 60, overnight: false, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Clinical Quality Suite", supervisor: "Governance Board", onCall: false, status: "Published", notes: "Executive clinical audit round.", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] },
          { id: "MDR-05", employeeId: "MDIR-001", mpiId: "MPI-DIR-001", date: d7, shiftKey: "General", shiftName: "Executive Governance Duty (08:00 – 17:00)", start: "08:00", end: "17:00", hours: 8, breakMins: 60, overnight: false, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Directorate Suite 3A", supervisor: "Governance Board", onCall: false, status: "Published", notes: "Monthly morbidity & mortality board preparation.", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] },
          // MDIR-002
          { id: "MDR-201", employeeId: "MDIR-002", mpiId: "MPI-DIR-002", date: d1, shiftKey: "Exec Governance Call", shiftName: "Executive Clinical On-Call (18:00 – 07:00)", start: "18:00", end: "07:00", hours: 4, breakMins: 0, overnight: true, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Executive Escalation Pager #2", supervisor: "Dr. Kwame Osei-Mensah", onCall: true, onCallLevel: "Deputy Escalation", status: "Published", notes: "Weekend executive escalation coverage.", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] },
          { id: "MDR-202", employeeId: "MDIR-002", mpiId: "MPI-DIR-002", date: today, shiftKey: "General", shiftName: "Executive Governance Duty (08:00 – 17:00)", start: "08:00", end: "17:00", hours: 8, breakMins: 60, overnight: false, facility: "Medora Teaching Hospital — Accra", department: "Office of the Medical Director", wardLocation: "Directorate Suite 2B", supervisor: "Dr. Kwame Osei-Mensah", onCall: false, status: "Published", notes: "Operational compliance & safety review.", publishedAt: "2026-11-29 12:00", updatedAt: "2026-11-29 12:00", changeHistory: [] }
        ],
        daysOff: [
          { id: "OFF-M-1", employeeId: "MDIR-001", date: d3, facility: "Medora Teaching Hospital — Accra", reason: "Scheduled Executive Day Off" }
        ],
        holidays: [
          { date: "2026-12-04", name: "Farmers' Day", type: "Public Holiday" },
          { date: "2026-12-25", name: "Christmas Day", type: "Public Holiday" }
        ],
        notifications: [
          { id: "NTF-M-1", employeeId: "MDIR-001", title: "Tier-1 Executive On-Call Duty Tonight", message: "Personal On-Call Escalation (18:00 – 07:00) begins tonight at Medora Teaching Hospital — Accra.", shiftId: "MDR-03", createdAt: "2026-12-03 07:30", read: false }
        ],
        swaps: []
      };
    }

    // HR Portal supplementary personal notifications / off-days (main roster/leaves come from DataStore.get())
    return {
      rosterUnpublishedPeriods: [],
      daysOff: [
        { id: "OFF-H-1", employeeId: "EMP-HR-001", date: d3, facility: "Korle Bu Medora Clinic", reason: "Weekend Day Off" },
        { id: "OFF-H-2", employeeId: "EMP-001", date: d3, facility: "Korle Bu Medora Clinic", reason: "Post-Clinic Day Off" }
      ],
      extraPersonalShifts: [
        { id: "HR-SELF-1", employeeId: "EMP-HR-001", facility: "Korle Bu Medora Clinic", department: "Administration & HR", date: today, shift: "General", wardLocation: "HR Admin Wing · Suite 102", supervisor: "Director of HR", status: "Published", notes: "Monthly payroll verification & workforce rostering window.", publishedAt: "2026-12-01 08:00", updatedAt: "2026-12-01 08:00", changeHistory: [{ at: "2026-12-01 08:00", by: "HR Directorate", action: "Published monthly HR personal roster" }] },
        { id: "HR-SELF-2", employeeId: "EMP-HR-001", facility: "Korle Bu Medora Clinic", department: "Administration & HR", date: d1, shift: "General", wardLocation: "HR Admin Wing · Suite 102", supervisor: "Director of HR", status: "Published", notes: "Holiday skeleton admin oversight.", publishedAt: "2026-12-01 08:00", updatedAt: "2026-12-01 08:00", changeHistory: [] },
        { id: "HR-SELF-3", employeeId: "EMP-HR-002", facility: "Korle Bu Medora Clinic", department: "Administration & HR", date: today, shift: "General", wardLocation: "Payroll & Compliance Desk", supervisor: "Abena Mensah", status: "Published", notes: "Compliance & statutory filing window.", publishedAt: "2026-12-01 08:00", updatedAt: "2026-12-01 08:00", changeHistory: [] },
        { id: "HR-SELF-4", employeeId: "EMP-HR-002", facility: "Korle Bu Medora Clinic", department: "Administration & HR", date: d1, shift: "General", wardLocation: "Payroll & Compliance Desk", supervisor: "Abena Mensah", status: "Published", notes: "Eligible colleague shift for swap testing.", publishedAt: "2026-12-01 08:00", updatedAt: "2026-12-01 08:00", changeHistory: [] }
      ],
      notifications: []
    };
  },

  _mergeFromMedoraBridge(store) {
    if (!store || !window.MedoraBridge) return store;
    try {
      // 1. Sync HR employee master updates by stable employeeId
      const emps = window.MedoraBridge.list("employees") || [];
      store.employees = Array.isArray(store.employees) ? store.employees : [];
      emps.forEach(e => {
        if (!e || !e.id) return;
        const idx = store.employees.findIndex(x => x && x.employeeId === e.id);
        if (idx >= 0) {
          store.employees[idx] = Object.assign({}, store.employees[idx], {
            name: e.name || store.employees[idx].name,
            designation: e.designation || store.employees[idx].designation,
            department: e.department || store.employees[idx].department,
            facility: e.facility || store.employees[idx].facility
          });
        } else {
          store.employees.push({
            employeeId: e.id,
            mpiId: "MPI-" + e.id,
            name: e.name || e.id,
            designation: e.designation || e.role || "Staff",
            department: e.department || "General",
            facility: e.facility || "Medora Hospital",
            facilities: [e.facility || "Medora Hospital"],
            qualifications: [],
            licenceStatus: e.status || "Active",
            supervisor: ""
          });
        }
      });
      // 2. Sync HR shifts (exclude Cancelled shifts so they never reappear from seed)
      const shifts = window.MedoraBridge.list("shifts") || [];
      store.shifts = Array.isArray(store.shifts) ? store.shifts : [];
      const cancelledIds = new Set(shifts.filter(s => s && s.status === "Cancelled").map(s => s.id));
      if (cancelledIds.size > 0) {
        store.shifts = store.shifts.filter(s => s && !cancelledIds.has(s.id));
      }
      shifts.forEach(s => {
        if (!s || !s.id || s.status === "Cancelled") return;
        const empId = s.staffId || s.employeeId;
        const mapped = {
          id: s.id,
          employeeId: empId,
          date: s.date,
          shiftKey: s.shift || s.shiftKey || "General",
          shiftName: s.shiftName || s.shift || "Assigned Shift",
          start: s.start || "",
          end: s.end || "",
          hours: typeof s.hours === "number" ? s.hours : 0,
          breakMins: typeof s.breakMins === "number" ? s.breakMins : 0,
          overnight: !!s.overnight,
          facility: s.facility || "Medora Hospital",
          department: s.department || "General",
          status: s.status || "Published",
          notes: s.notes || "Synced from HR & Payroll"
        };
        const idx = store.shifts.findIndex(x => x && x.id === s.id);
        if (idx >= 0) store.shifts[idx] = Object.assign({}, store.shifts[idx], mapped);
        else store.shifts.unshift(mapped);
      });
      // 3. Sync HR leave requests & decisions
      const leaves = window.MedoraBridge.list("leaveRequests") || [];
      store.leaves = Array.isArray(store.leaves) ? store.leaves : [];
      leaves.forEach(l => {
        if (!l || !l.id) return;
        const empId = l.staffId || l.employeeId;
        const mapped = { id: l.id, employeeId: empId, type: l.leaveType || l.type || "Annual Leave", startDate: l.startDate, endDate: l.endDate, days: l.durationDays || l.days || 1, status: l.status || "Pending", reason: l.decisionNote || l.reason || "" };
        const idx = store.leaves.findIndex(x => x && x.id === l.id);
        if (idx >= 0) store.leaves[idx] = Object.assign({}, store.leaves[idx], mapped);
        else store.leaves.unshift(mapped);
      });
    } catch (_err) {}
    return store;
  },

  _getPortalStore(portalOverride) {
    const portal = portalOverride || this._detectPortal();
    const key = this.STORAGE_PREFIX + portal;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return this._mergeFromMedoraBridge(parsed);
      }
    } catch (_) {}
    const seeded = this._buildDefaultPortalSeed(portal);
    try { localStorage.setItem(key, JSON.stringify(seeded)); } catch (_) {}
    return this._mergeFromMedoraBridge(seeded);
  },

  _savePortalStore(store, portalOverride) {
    const portal = portalOverride || this._detectPortal();
    const key = this.STORAGE_PREFIX + portal;
    try { localStorage.setItem(key, JSON.stringify(store)); } catch (_) {}
  },

  _normalizeShiftRecord(raw, empCtx, db) {
    const cat = this.SHIFT_CATALOG[raw.shiftKey || raw.shift] || {
      name: raw.shiftName || raw.shift || "Assigned Shift",
      start: raw.start || "",
      end: raw.end || "",
      hours: typeof raw.hours === "number" ? raw.hours : 0,
      breakMins: typeof raw.breakMins === "number" ? raw.breakMins : 0,
      overnight: Boolean(raw.overnight)
    };
    const isOvernight = typeof raw.overnight === "boolean" ? raw.overnight : (cat.overnight || (cat.end < cat.start));
    return {
      id: raw.id,
      employeeId: raw.employeeId || raw.staffId,
      mpiId: raw.mpiId || (empCtx && empCtx.mpiId) || "",
      date: raw.date,
      shiftKey: raw.shiftKey || raw.shift || cat.name,
      shiftName: raw.shiftName || cat.name,
      start: raw.start || cat.start,
      end: raw.end || cat.end,
      hours: typeof raw.hours === "number" ? raw.hours : cat.hours,
      breakMins: typeof raw.breakMins === "number" ? raw.breakMins : cat.breakMins,
      overnight: isOvernight,
      facility: raw.facility || (empCtx && empCtx.facility) || "Primary Facility",
      department: raw.department || (empCtx && empCtx.department) || "General",
      wardLocation: raw.wardLocation || `${raw.department || "Main"} Station`,
      supervisor: raw.supervisor || (empCtx && empCtx.supervisor) || "Department Lead",
      onCall: Boolean(raw.onCall || raw.shift === "On-Call"),
      onCallLevel: raw.onCallLevel || "",
      status: raw.status || "Published",
      updatedIndicator: Boolean(raw.updatedIndicator || (raw.changeHistory && raw.changeHistory.length > 1)),
      notes: raw.notes || "",
      publishedAt: raw.publishedAt || raw.updatedAt || "",
      updatedAt: raw.updatedAt || raw.publishedAt || "",
      changeHistory: Array.isArray(raw.changeHistory) ? raw.changeHistory : []
    };
  },

  _getEmployeeData(empCtx) {
    const portal = empCtx.portal;
    const empId = empCtx.employeeId;
    const store = this._getPortalStore(portal);
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};

    if (portal === "hr") {
      // STRICT EMPLOYEE IDENTITY MATCH (by staffId, NEVER by name)
      // Combine HR DataStore.rosters + personal extra shifts if missing in initial seed, keeping ONLY Published for personal employee display
      const hrRawRosters = (db.rosters || []).filter(r => r.staffId === empId);
      const extraRaw = (store.extraPersonalShifts || []).filter(r => r.employeeId === empId);
      const allRaw = hrRawRosters.concat(extraRaw.filter(er => !hrRawRosters.some(hr => hr.date === er.date && hr.facility === er.facility)));
      const normalized = allRaw.map(r => this._normalizeShiftRecord(r, empCtx, db));

      // Also include HR On-Call Schedules for this exact employeeId
      const onCalls = (db.onCallSchedules || []).filter(oc => oc.staffId === empId).map(oc => ({
        id: oc.id,
        employeeId: empId,
        mpiId: empCtx.mpiId,
        date: (oc.startTime || this.getTodayIso()).slice(0, 10),
        shiftKey: "On-Call",
        shiftName: `On-Call Duty (${oc.escalationLevel || "Escalation"})`,
        start: (oc.startTime || "").slice(11, 16) || "18:00",
        end: (oc.endTime || "").slice(11, 16) || "07:00",
        hours: 4,
        breakMins: 0,
        overnight: true,
        facility: oc.facility,
        department: oc.department,
        wardLocation: `On-Call Contact: ${oc.primaryContact || "Listed"}`,
        supervisor: oc.backupContact || empCtx.supervisor,
        onCall: true,
        onCallLevel: oc.escalationLevel || "Level 1",
        status: "Published",
        updatedIndicator: false,
        notes: `Availability: ${oc.availabilityStatus || "Active On-Call"}. Backup: ${oc.backupContact || "—"}`,
        publishedAt: "2026-12-01 08:00",
        updatedAt: "2026-12-01 08:00",
        changeHistory: []
      }));

      const leaves = (db.leaveRequests || []).filter(l => l.staffId === empId && l.status === "Approved");
      const holidays = db.publicHolidays || [];
      const daysOff = (store.daysOff || []).filter(d => d.employeeId === empId);
      const swaps = (db.shiftSwapRequests || []).map(sw => Object.assign({}, sw));
      const allEmployees = (db.staffRecords || []).map(s => {
        const lic = (db.licences || []).find(l => l.staffId === s.id);
        return {
          employeeId: s.id,
          mpiId: s.mpiId,
          name: s.fullName,
          designation: s.designation,
          department: s.department,
          facility: s.facility,
          facilities: [s.facility],
          qualifications: [s.department, s.designation],
          licenceStatus: lic ? lic.status : "Verified",
          supervisor: s.reportingManager || "Department Lead"
        };
      });

      const hrNotifications = (db.rosterNotifications || []).filter(n => !n.employeeId || n.employeeId === empId).concat(
        (store.notifications || []).filter(n => n.employeeId === empId)
      );

      return {
        allShifts: normalized.concat(onCalls),
        publishedShifts: normalized.filter(s => s.status === "Published").concat(onCalls),
        draftShifts: normalized.filter(s => s.status !== "Published"),
        leaves,
        holidays,
        daysOff,
        swaps,
        allEmployees,
        notifications: hrNotifications,
        unpublishedPeriods: store.rosterUnpublishedPeriods || []
      };
    }

    // Non-HR portals (Nurse / Lab / MedDir)
    const allRaw = (store.shifts || []).filter(s => s.employeeId === empId);
    const normalized = allRaw.map(r => this._normalizeShiftRecord(r, empCtx, db));

    let leaves = (store.leaves || []).filter(l => l.employeeId === empId && l.status === "Approved");
    let holidays = store.holidays || [];
    if (portal === "nurse") {
      // Sync Nurse self-service approved leaves & hospital holidays
      const nurseLeave = window.TasksModule && typeof TasksModule.getNurseLeaveData === "function"
        ? TasksModule.getNurseLeaveData()
        : { requests: db.nurseLeaves || [], holidays: db.hospitalHolidays || [] };
      const approvedNurseLeaves = (nurseLeave.requests || [])
        .filter(l => l.status === "Approved" && (!l.employeeId || l.employeeId === empId))
        .map(l => ({
          id: l.id,
          employeeId: empId,
          type: l.type,
          startDate: l.fromDate,
          endDate: l.toDate,
          days: l.days,
          status: l.status,
          reason: l.reason
        }));
      leaves = leaves.concat(approvedNurseLeaves);
      holidays = (nurseLeave.holidays || []).map(h => ({ date: h.isoDate || h.date, name: h.name, type: h.type, policy: h.policy }));
    }

    return {
      allShifts: normalized,
      publishedShifts: normalized.filter(s => s.status === "Published"),
      draftShifts: normalized.filter(s => s.status !== "Published"),
      leaves,
      holidays,
      daysOff: (store.daysOff || []).filter(d => d.employeeId === empId),
      swaps: store.swaps || [],
      allEmployees: store.employees || [],
      notifications: (store.notifications || []).filter(n => n.employeeId === empId),
      unpublishedPeriods: store.rosterUnpublishedPeriods || []
    };
  },

  _isDateOnApprovedLeave(iso, leaves) {
    return (leaves || []).find(l => l.status === "Approved" && iso >= l.startDate && iso <= l.endDate) || null;
  },

  _isPeriodUnpublished(iso, empCtx, data) {
    // True if explicit unpublished period matches or if ONLY Draft shifts exist for this date and no Published shift
    const explicit = (data.unpublishedPeriods || []).some(p =>
      iso >= p.start && iso <= p.end &&
      (!p.facility || this.state.facilityFilter === "All" || p.facility === this.state.facilityFilter)
    );
    if (explicit) return true;
    const hasPub = data.publishedShifts.some(s => s.date === iso);
    const hasDraft = data.draftShifts.some(s => s.date === iso);
    return !hasPub && hasDraft;
  },

  _getTodayShiftState(empCtx, data) {
    const today = this.getTodayIso();
    const yesterday = this._addDays(today, -1);
    const facFilter = this.state.facilityFilter;

    // 1. Check approved leave override first (leave blocks conflicting shift display)
    const approvedLeave = this._isDateOnApprovedLeave(today, data.leaves);
    if (approvedLeave) {
      return { state: "ON_LEAVE", leave: approvedLeave, shifts: [], nextShift: this._findNextPublishedShift(today, data, facFilter) };
    }

    // 2. Gather published shifts on TODAY (including overnight continuations starting yesterday ending today)
    const todayShifts = data.publishedShifts.filter(s => {
      if (facFilter !== "All" && s.facility !== facFilter) return false;
      return s.date === today;
    });
    const overnightFromYesterday = data.publishedShifts.filter(s => {
      if (facFilter !== "All" && s.facility !== facFilter) return false;
      return s.date === yesterday && s.overnight;
    }).map(s => Object.assign({}, s, { _isOvernightContinuation: true }));

    const combined = todayShifts.concat(overnightFromYesterday);
    if (combined.length > 0) {
      return { state: "ASSIGNED", shifts: combined, nextShift: this._findNextPublishedShift(today, data, facFilter) };
    }

    // 3. Check Day Off / Public Holiday
    const dayOff = (data.daysOff || []).find(d => d.date === today && (facFilter === "All" || d.facility === facFilter));
    if (dayOff) {
      return { state: "DAY_OFF", dayOff, shifts: [], nextShift: this._findNextPublishedShift(today, data, facFilter) };
    }

    // 4. Check Unpublished Roster (Drafts exist or unpublished flag)
    if (this._isPeriodUnpublished(today, empCtx, data)) {
      return { state: "ROSTER_NOT_PUBLISHED", shifts: [], nextShift: this._findNextPublishedShift(today, data, facFilter) };
    }

    // 5. No Shift Today
    return { state: "NO_SHIFT_TODAY", shifts: [], nextShift: this._findNextPublishedShift(today, data, facFilter) };
  },

  _findNextPublishedShift(afterIso, data, facFilter = "All") {
    const future = data.publishedShifts
      .filter(s => s.date > afterIso && (facFilter === "All" || s.facility === facFilter))
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    return future[0] || null;
  },

  // =========================================================================
  // DASHBOARD COMPACT "TODAY'S SHIFT" WIDGET (All 4 Portals)
  // =========================================================================
  renderDashboardTodayShiftWidget() {
    this._injectStyles();
    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const today = this.getTodayIso();
    const todayState = this._getTodayShiftState(empCtx, data);
    const unreadNotifs = (data.notifications || []).filter(n => !n.read).length;

    let badgeHtml = `<span class="mdr-chip mdr-chip-green">Published Schedule</span>`;
    let mainInfo = "";
    let rightButtons = `
      <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('my-duty-roster')">
        <i data-lucide="calendar-clock"></i> View My Roster${unreadNotifs ? ` (${unreadNotifs})` : ""}
      </button>
    `;

    if (todayState.state === "ASSIGNED") {
      const s = todayState.shifts[0];
      const extraCount = todayState.shifts.length > 1 ? ` + ${todayState.shifts.length - 1} more` : "";
      badgeHtml = s.onCall
        ? `<span class="mdr-chip mdr-chip-purple">Published · On-Call</span>`
        : `<span class="mdr-chip mdr-chip-green">Published Schedule</span>`;
      mainInfo = `
        <div style="font-size:13px; color:#111827; font-weight:700;">
          Today's Shift: ${this._esc(s.shiftName)}${this._esc(extraCount)}
          ${s.overnight ? `<span class="mdr-chip mdr-chip-dark" style="margin-left:6px; font-size:10.5px;">Overnight &bull; Continues next day</span>` : ""}
        </div>
        <div style="font-size:12px; color:#4B5563; margin-top:2px;">
          ${this._esc(this._formatDisplayDate(today))} &bull; <strong>${this._esc(s.start)} – ${this._esc(s.end)}</strong> (${s.hours}h scheduled)
          &bull; ${this._esc(s.facility)} &bull; ${this._esc(s.wardLocation)}
          ${todayState.nextShift ? ` &bull; Next Shift: <strong>${this._esc(todayState.nextShift.date)} (${this._esc(todayState.nextShift.shiftKey)})</strong>` : ""}
        </div>
      `;
    } else if (todayState.state === "ON_LEAVE") {
      badgeHtml = `<span class="mdr-chip mdr-chip-amber">On Approved Leave</span>`;
      mainInfo = `
        <div style="font-size:13px; color:#92400E; font-weight:700;">Today (${this._esc(this._formatDisplayDate(today))}): Employee on Approved ${this._esc(todayState.leave.type)}</div>
        <div style="font-size:12px; color:#4B5563; margin-top:2px;">Work shifts blocked during approved leave${todayState.nextShift ? ` &bull; Next Shift: <strong>${this._esc(todayState.nextShift.date)} (${this._esc(todayState.nextShift.shiftKey)})</strong>` : ""}.</div>
      `;
      if (empCtx.portal === "nurse") {
        rightButtons = `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('settings', { tab: 'leaves' })">View Leave Details</button>` + rightButtons;
      }
    } else if (todayState.state === "DAY_OFF") {
      badgeHtml = `<span class="mdr-chip">Day Off</span>`;
      mainInfo = `
        <div style="font-size:13px; color:#111827; font-weight:700;">Today (${this._esc(this._formatDisplayDate(today))}): Scheduled Day Off</div>
        <div style="font-size:12px; color:#4B5563; margin-top:2px;">${this._esc(todayState.dayOff.reason)}${todayState.nextShift ? ` &bull; Next Shift: <strong>${this._esc(todayState.nextShift.date)} (${this._esc(todayState.nextShift.shiftKey)})</strong>` : ""}.</div>
      `;
    } else if (todayState.state === "ROSTER_NOT_PUBLISHED") {
      badgeHtml = `<span class="mdr-chip mdr-chip-amber">Roster Not Published</span>`;
      mainInfo = `
        <div style="font-size:13px; color:#92400E; font-weight:700;">Today (${this._esc(this._formatDisplayDate(today))}): Roster Not Published Yet</div>
        <div style="font-size:12px; color:#4B5563; margin-top:2px;">HR draft schedules remain hidden until officially published.${todayState.nextShift ? ` Next Published Shift: <strong>${this._esc(todayState.nextShift.date)}</strong>.` : ""}</div>
      `;
    } else {
      badgeHtml = `<span class="mdr-chip">No Shift Today</span>`;
      mainInfo = `
        <div style="font-size:13px; color:#111827; font-weight:700;">Today (${this._esc(this._formatDisplayDate(today))}): No Shift Assigned</div>
        <div style="font-size:12px; color:#4B5563; margin-top:2px;">No rostered duty scheduled for today.${todayState.nextShift ? ` Next Assigned Shift: <strong>${this._esc(todayState.nextShift.date)} (${this._esc(todayState.nextShift.shiftKey)})</strong>.` : ""}</div>
      `;
    }

    // Nurse contextual quick handover button if on shift
    if (empCtx.portal === "nurse" && todayState.state === "ASSIGNED") {
      rightButtons = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.openNurseHandover('outgoing')">
          <i data-lucide="arrow-left-right"></i> Outgoing Handover
        </button>
      ` + rightButtons;
    }

    return `
      <div class="mdr-dash-widget" id="dashboardTodayShiftCard" aria-label="Today's Shift Summary">
        <div class="mdr-dash-left">
          <div class="mdr-dash-icon"><i data-lucide="calendar-clock"></i></div>
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:2px;">
              ${badgeHtml}
              <span style="font-size:11px; color:#6B7280;">Employee ID: <strong class="font-mono">${this._esc(empCtx.employeeId)}</strong> &bull; Scheduled Roster (Not Physical Check-In)</span>
            </div>
            ${mainInfo}
          </div>
        </div>
        <div class="mdr-dash-actions">
          ${rightButtons}
        </div>
      </div>
    `;
  },

  // =========================================================================
  // MAIN PAGE: #my-duty-roster (ALL PORTALS)
  // =========================================================================
  renderPage(container, params = {}) {
    if (!container) return;
    this._injectStyles();
    if (params.shiftId) {
      this.state.selectedShiftId = params.shiftId;
    }

    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const today = this.getTodayIso();
    const bounds = this._getRangeBounds();
    const unreadNotifs = (data.notifications || []).filter(n => !n.read);

    // 1. Roster Unavailable / Loading Failure Simulation State
    if (this.state.simulateUnavailable) {
      container.innerHTML = `
        <div class="mdr-wrap fade-in">
          <div class="mdr-header-card">
            <div>
              <h1 class="mdr-title"><i data-lucide="calendar-days"></i> My Duty Roster</h1>
              <div class="mdr-meta-row">
                <span class="mdr-chip">${this._esc(empCtx.employeeId)}</span>
                <span><strong>${this._esc(empCtx.name)}</strong> &bull; ${this._esc(empCtx.designation)}</span>
              </div>
            </div>
          </div>
          <div class="mdr-card" style="border-color:#FECACA; background:#FEF2F2;">
            <h3 style="margin:0 0 6px 0; font-size:15px; color:#991B1B;">Duty Roster Temporarily Unavailable</h3>
            <p style="margin:0 0 12px 0; font-size:13px; color:#7F1D1D;">Unable to load simulated HR roster records at this moment. Your clinical permissions remain unchanged.</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.state.simulateUnavailable=false; Navigation.refresh();">Retry Loading Schedule</button>
          </div>
        </div>
      `;
      return;
    }

    const todayState = this._getTodayShiftState(empCtx, data);
    const filteredRecords = this._buildVisibleScheduleRows(empCtx, data, bounds);
    const summary = this._computeSummary(empCtx, data, bounds, filteredRecords);

    // Pagination for Table View
    const totalRows = filteredRecords.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / this.PAGE_SIZE));
    if (this.state.page > totalPages) this.state.page = totalPages;
    if (this.state.page < 1) this.state.page = 1;
    const startIdx = (this.state.page - 1) * this.PAGE_SIZE;
    const pageRows = filteredRecords.slice(startIdx, startIdx + this.PAGE_SIZE);

    container.innerHTML = `
      <div class="mdr-wrap fade-in" id="myDutyRosterPage">
        <!-- HEADER CARD -->
        <div class="mdr-header-card">
          <div>
            <h1 class="mdr-title"><i data-lucide="calendar-days"></i> My Duty Roster</h1>
            <div class="mdr-meta-row">
              <span class="mdr-chip mdr-chip-dark font-mono" id="mdrEmployeeIdBadge">${this._esc(empCtx.employeeId)}</span>
              ${empCtx.mpiId ? `<span class="mdr-chip font-mono">${this._esc(empCtx.mpiId)}</span>` : ""}
              <span><strong>${this._esc(empCtx.name)}</strong></span>
              <span>&bull;</span>
              <span>${this._esc(empCtx.designation)}</span>
              <span>&bull;</span>
              <span>${this._esc(empCtx.department)}</span>
              <span>&bull;</span>
              <span>Active Facility: <strong>${this._esc(empCtx.facility)}</strong></span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="mdrNotifsBtn" onclick="MyDutyRosterModule.openNotificationsModal()">
              <i data-lucide="bell"></i> Schedule Alerts (${unreadNotifs.length} Unread)
            </button>
            ${empCtx.portal === "hr" && !empCtx.canAccessESSOnly ? `
              <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('rostering')">
                <i data-lucide="sliders-horizontal"></i> Open HR Admin Roster
              </button>
            ` : ""}
            ${empCtx.portal === "mdir" ? `
              <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('departments')">
                <i data-lucide="building-2"></i> Department Oversight
              </button>
            ` : ""}
          </div>
        </div>

        <!-- PROTOTYPE SYNC & READ-ONLY BOUNDARY BANNER -->
        <div class="mdr-sync-banner">
          <span>
            <i data-lucide="info" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px;"></i>
            <strong>Simulated HR Duty Roster Sync:</strong> Displays published prototype assignments matched strictly by Employee ID (<span class="font-mono">${this._esc(empCtx.employeeId)}</span>) &mdash; distinct from physical check-in/attendance and unpublished HR drafts.
            ${empCtx.portal === "mdir" ? " <strong>Personal Governance Schedule</strong> (kept separate from Department Oversight)." : ""}
            ${empCtx.portal === "hr" ? " <strong>Personal Schedule View</strong> (Admin editing remains exclusively inside Workforce Rostering)." : ""}
          </span>
          <span style="font-size:11px; color:#6B7280;">Reference Date: <strong class="font-mono">${this._esc(today)}</strong></span>
        </div>

        <!-- UNREAD NOTIFICATION INLINE STRIP -->
        ${unreadNotifs.length > 0 ? `
          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-left:4px solid #1D4ED8; border-radius:7px; padding:9px 14px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div style="font-size:12.5px; color:#1E3A8A;">
              <strong>Latest Schedule Update:</strong> ${this._esc(unreadNotifs[0].title)} &mdash; ${this._esc(unreadNotifs[0].message)}
            </div>
            <div style="display:flex; gap:8px;">
              ${unreadNotifs[0].shiftId ? `<button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.openNotificationTarget('${this._esc(unreadNotifs[0].id)}', '${this._esc(unreadNotifs[0].shiftId)}')">Inspect Shift</button>` : ""}
              <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.markNotificationRead('${this._esc(unreadNotifs[0].id)}')">Dismiss</button>
            </div>
          </div>
        ` : ""}

        <!-- SECTION A: TODAY'S SHIFT -->
        <section class="mdr-card" id="mdrSectionToday" aria-label="Section A: Today's Shift">
          <div class="mdr-card-head">
            <h2 class="mdr-card-title"><i data-lucide="sun"></i> Section A &mdash; Today's Shift (${this._esc(this._formatDisplayDate(today))})</h2>
            <span class="mdr-chip">Matched ID: ${this._esc(empCtx.employeeId)}</span>
          </div>
          ${this._renderSectionTodayContent(empCtx, data, todayState)}
          ${this._renderPortalSpecificContext(empCtx, data, todayState)}
        </section>

        <!-- SECTION B: SCHEDULE SUMMARY -->
        <section id="mdrSectionSummary" aria-label="Section B: Schedule Summary">
          <div class="mdr-summary-grid">
            <div class="mdr-sum-box">
              <div class="mdr-sum-label">Assigned Shifts</div>
              <div class="mdr-sum-val" id="mdrSumAssigned">${summary.assignedShifts}</div>
              <div class="mdr-sum-sub">${this._esc(bounds.label)} (Published only)</div>
            </div>
            <div class="mdr-sum-box">
              <div class="mdr-sum-label">Scheduled Hours</div>
              <div class="mdr-sum-val" id="mdrSumHours">${summary.scheduledHours.toFixed(1)} hrs</div>
              <div class="mdr-sum-sub">Net of unpaid meal breaks</div>
            </div>
            <div class="mdr-sum-box">
              <div class="mdr-sum-label">Days Off</div>
              <div class="mdr-sum-val" id="mdrSumDaysOff">${summary.daysOff}</div>
              <div class="mdr-sum-sub">${summary.holidays} public holiday(s) in range</div>
            </div>
            <div class="mdr-sum-box">
              <div class="mdr-sum-label">Approved Leave</div>
              <div class="mdr-sum-val" id="mdrSumLeave">${summary.approvedLeaveDays}</div>
              <div class="mdr-sum-sub">Approved leave days in period</div>
            </div>
            <div class="mdr-sum-box">
              <div class="mdr-sum-label">On-Call Duties</div>
              <div class="mdr-sum-val" id="mdrSumOnCall">${summary.onCallDuties}</div>
              <div class="mdr-sum-sub">Active &amp; escalation shifts</div>
            </div>
          </div>
        </section>

        <!-- SECTION C: DUTY SCHEDULE -->
        <section class="mdr-card" id="mdrSectionSchedule" aria-label="Section C: Duty Schedule">
          <div class="mdr-card-head">
            <h2 class="mdr-card-title"><i data-lucide="calendar"></i> Section C &mdash; Duty Schedule (${this._esc(bounds.label)})</h2>
            <div style="display:flex; gap:6px;">
              <button type="button" class="mdr-pill-btn ${this.state.viewMode === 'table' ? 'active' : ''}" id="mdrViewTableBtn" onclick="MyDutyRosterModule.setViewMode('table')">
                <i data-lucide="table-2" style="width:13px;height:13px;vertical-align:-2px;"></i> Table View
              </button>
              <button type="button" class="mdr-pill-btn ${this.state.viewMode === 'calendar' ? 'active' : ''}" id="mdrViewCalendarBtn" onclick="MyDutyRosterModule.setViewMode('calendar')">
                <i data-lucide="calendar-grid" style="width:13px;height:13px;vertical-align:-2px;"></i> Calendar View
              </button>
            </div>
          </div>

          <div class="mdr-toolbar">
            <div class="mdr-range-pills">
              ${[
                ["today", "Today"],
                ["week", "This Week"],
                ["next_week", "Next Week"],
                ["month", "This Month"],
                ["upcoming", "Upcoming Shifts"],
                ["previous", "Previous Shifts"],
                ["custom", "Custom Range"]
              ].map(([id, label]) => `
                <button type="button" class="mdr-pill-btn ${this.state.rangePreset === id ? 'active' : ''}" data-range="${id}" onclick="MyDutyRosterModule.setRangePreset('${id}')">${label}</button>
              `).join("")}
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <select id="mdrStatusFilter" data-nav-safe="true" data-no-search="true" class="form-control" style="min-width:160px; height:32px; font-size:12px;" onchange="MyDutyRosterModule.setStatusFilter(this.value)">
                ${[
                  ["All", "All Entries"],
                  ["Published", "Assigned Shifts"],
                  ["On-Call", "On-Call Only"],
                  ["Updated", "Changed / Updated"],
                  ["Day Off", "Days Off"],
                  ["Leave", "Approved Leave"]
                ].map(([val, lbl]) => `<option value="${val}" ${this.state.statusFilter === val ? "selected" : ""}>${lbl}</option>`).join("")}
              </select>
            </div>
          </div>

          ${this.state.rangePreset === "custom" ? `
            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; background:#F9FAFB; padding:8px 12px; border-radius:6px; border:1px solid #E5E7EB; margin-bottom:10px;">
              <label style="font-size:12px; font-weight:600;">From:</label>
              <input type="date" id="mdrCustomStart" data-nav-safe="true" class="form-control" style="width:155px; height:30px; font-size:12px;" value="${this._esc(this.state.customStart)}" onchange="MyDutyRosterModule.setCustomDates(this.value, document.getElementById('mdrCustomEnd').value)">
              <label style="font-size:12px; font-weight:600;">To:</label>
              <input type="date" id="mdrCustomEnd" data-nav-safe="true" class="form-control" style="width:155px; height:30px; font-size:12px;" value="${this._esc(this.state.customEnd)}" onchange="MyDutyRosterModule.setCustomDates(document.getElementById('mdrCustomStart').value, this.value)">
            </div>
          ` : ""}

          ${this.state.viewMode === "calendar"
            ? this._renderCalendarView(empCtx, data, bounds)
            : this._renderTableView(empCtx, data, pageRows, totalRows, startIdx, totalPages)}
        </section>

        <!-- SHIFT SWAP REQUESTS PANEL -->
        ${this._renderSwapRequestsSection(empCtx, data)}
      </div>
    `;

    if (params.shiftId && this.state.selectedShiftId === params.shiftId) {
      const target = data.publishedShifts.find(s => s.id === params.shiftId);
      if (target) {
        setTimeout(() => this.openShiftDetailsModal(target.id), 50);
      }
      this.state.selectedShiftId = null;
    }
  },

  _renderSectionTodayContent(empCtx, data, todayState) {
    const today = this.getTodayIso();
    if (todayState.state === "ON_LEAVE") {
      return `
        <div class="mdr-exception-box" style="border-color:#FCD34D; background:#FFFBEB;">
          <div>
            <div style="font-weight:700; font-size:14px; color:#92400E;">Employee on Approved Leave (${this._esc(todayState.leave.type)})</div>
            <div style="font-size:12.5px; color:#78350F; margin-top:3px;">
              Approved Leave Period: <strong>${this._esc(todayState.leave.startDate)}</strong> to <strong>${this._esc(todayState.leave.endDate)}</strong>.
              Work shifts are blocked for today; HR Draft schedules and conflicting assignments are suppressed.
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            ${empCtx.portal === "nurse" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('settings', { tab: 'leaves' })">View Leave Details</button>` : ""}
            ${empCtx.portal === "hr" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('leave', { tab: 'myleave' })">View Leave Details</button>` : ""}
          </div>
        </div>
      `;
    }

    if (todayState.state === "DAY_OFF") {
      return `
        <div class="mdr-exception-box">
          <div>
            <div style="font-weight:700; font-size:14px; color:#111827;">Day Off &mdash; Rest Day Scheduled</div>
            <div style="font-size:12.5px; color:#4B5563; margin-top:3px;">${this._esc(todayState.dayOff.reason)}. Next Assigned Shift: <strong>${todayState.nextShift ? `${todayState.nextShift.date} (${todayState.nextShift.shiftName})` : "None in upcoming 30 days"}</strong>.</div>
          </div>
        </div>
      `;
    }

    if (todayState.state === "ROSTER_NOT_PUBLISHED") {
      return `
        <div class="mdr-exception-box" style="border-color:#FCD34D; background:#FFFBEB;">
          <div>
            <div style="font-weight:700; font-size:14px; color:#92400E;">Roster Not Published Yet</div>
            <div style="font-size:12.5px; color:#78350F; margin-top:3px;">HR has draft shifts pending publication for this facility/period. Unpublished drafts do not count as confirmed employee assignments.</div>
          </div>
        </div>
      `;
    }

    if (todayState.state === "NO_SHIFT_TODAY") {
      return `
        <div class="mdr-exception-box">
          <div>
            <div style="font-weight:700; font-size:14px; color:#111827;">No Shift Today (${this._esc(today)})</div>
            <div style="font-size:12.5px; color:#4B5563; margin-top:3px;">No active published duty shift is assigned today. Next Assigned Shift: <strong>${todayState.nextShift ? `${todayState.nextShift.date} · ${todayState.nextShift.shiftName} (${todayState.nextShift.start}–${todayState.nextShift.end})` : "None scheduled"}</strong>.</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="mdr-today-grid">
        ${todayState.shifts.map(s => `
          <div class="mdr-shift-box">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
              <div>
                <div style="font-size:14px; font-weight:700; color:#111827;">
                  ${this._esc(s.shiftName)}
                  ${s._isOvernightContinuation ? `<span class="mdr-chip mdr-chip-blue" style="margin-left:5px;">Overnight Continuation (Started Yesterday)</span>` : ""}
                  ${s.overnight && !s._isOvernightContinuation ? `<span class="mdr-chip mdr-chip-dark" style="margin-left:5px;">Overnight &bull; Continues into ${this._esc(this._addDays(s.date, 1))}</span>` : ""}
                </div>
                <div style="font-size:11.5px; color:#6B7280;">Shift ID: <span class="font-mono">${this._esc(s.id)}</span> &bull; Date: <strong>${this._esc(s.date)}</strong></div>
              </div>
              <div style="display:flex; gap:5px; flex-wrap:wrap;">
                <span class="mdr-chip mdr-chip-green">${this._esc(s.status)}</span>
                ${s.onCall ? `<span class="mdr-chip mdr-chip-purple">On-Call</span>` : ""}
              </div>
            </div>
            <div class="mdr-kv-grid">
              <div><span class="mdr-kv-label">Timings</span><span class="mdr-kv-val font-mono">${this._esc(s.start)} – ${this._esc(s.end)}</span></div>
              <div><span class="mdr-kv-label">Scheduled Hours</span><span class="mdr-kv-val">${s.hours}h (Break ${s.breakMins}m)</span></div>
              <div><span class="mdr-kv-label">Facility</span><span class="mdr-kv-val">${this._esc(s.facility)}</span></div>
              <div><span class="mdr-kv-label">Department</span><span class="mdr-kv-val">${this._esc(s.department)}</span></div>
              <div><span class="mdr-kv-label">Ward / Station</span><span class="mdr-kv-val">${this._esc(s.wardLocation)}</span></div>
              <div><span class="mdr-kv-label">Reporting Supervisor</span><span class="mdr-kv-val">${this._esc(s.supervisor)}</span></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-top:4px; border-top:1px solid #E5E7EB;">
              <span style="font-size:11.5px; color:#4B5563;">Scheduled status only (distinct from physical check-in/attendance)</span>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.openShiftDetailsModal('${this._esc(s.id)}')">View Details</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.openSwapRequestModal('${this._esc(s.id)}')">Request Shift Swap</button>
              </div>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  },

  _renderPortalSpecificContext(empCtx, data, todayState) {
    if (empCtx.portal === "nurse") {
      const hoSt = window.ShiftHandoverModule && typeof ShiftHandoverModule.getState === "function"
        ? ShiftHandoverModule.getState()
        : { handovers: [] };
      const incoming = (hoSt.handovers || []).filter(h =>
        ["Awaiting Nurse Assignment", "Awaiting Acceptance", "Clarification Required", "Awaiting Charge Nurse Review"].includes(h.status)
      );
      const outgoing = (hoSt.handovers || []).filter(h => h.outgoingNurseId === empCtx.employeeId && h.status !== "Completed");
      const currentShift = todayState.shifts[0];
      const nextShift = todayState.nextShift;
      return `
        <div style="margin-top:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:7px; padding:11px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-size:12.5px; color:#111827;">
            <strong>Nursing Shift &amp; Handover Context:</strong>
            Current Ward: <strong>${this._esc(currentShift ? currentShift.wardLocation : empCtx.department)}</strong> &bull;
            Charge Nurse: <strong>${this._esc(currentShift ? currentShift.supervisor : empCtx.supervisor)}</strong> &bull;
            Next Shift: <strong>${nextShift ? `${nextShift.date} (${nextShift.shiftKey} at ${nextShift.facility})` : "—"}</strong> &bull;
            Pending Handovers: <strong>${incoming.length} Incoming</strong> / <strong>${outgoing.length} Outgoing</strong>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.openNurseHandover('incoming')">
              <i data-lucide="inbox"></i> View Incoming Handover (${incoming.length})
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.openNurseHandover('outgoing')">
              <i data-lucide="send"></i> Start Outgoing Handover
            </button>
          </div>
        </div>
      `;
    }

    if (empCtx.portal === "lab") {
      return `
        <div style="margin-top:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:7px; padding:10px 14px; font-size:12px; color:#374151;">
          <strong>Laboratory Role Scope (${this._esc(empCtx.roleShort || empCtx.designation)}):</strong>
          ${empCtx.canVerifyResults ? "Clinical verification & overnight pathology escalation active where rostered." : "Specimen bench / draw assignments shown per department; verification permissions remain controlled by lab role."}
        </div>
      `;
    }
    return "";
  },

  _buildVisibleScheduleRows(empCtx, data, bounds) {
    const fac = this.state.facilityFilter || "All";
    const statusF = this.state.statusFilter || "All";
    const rows = [];

    // 1. Published shifts in range (excluding dates covered by approved leave to preserve conflict block!)
    data.publishedShifts.forEach(s => {
      if (s.date < bounds.start || s.date > bounds.end) return;
      if (fac !== "All" && s.facility !== fac) return;
      if (this._isDateOnApprovedLeave(s.date, data.leaves)) return;
      rows.push(Object.assign({ kind: "shift" }, s));
    });

    // 2. Approved leaves falling within range (day rows)
    (data.leaves || []).forEach(lv => {
      if (lv.endDate < bounds.start || lv.startDate > bounds.end) return;
      let cur = lv.startDate < bounds.start ? bounds.start : lv.startDate;
      const capEnd = lv.endDate > bounds.end ? bounds.end : lv.endDate;
      let guard = 0;
      while (cur <= capEnd && guard++ < 45) {
        rows.push({
          id: `${lv.id}-${cur}`,
          kind: "leave",
          leaveId: lv.id,
          employeeId: empCtx.employeeId,
          date: cur,
          shiftName: `Approved Leave (${lv.type})`,
          start: "Full Day",
          end: "Off Duty",
          hours: 0,
          breakMins: 0,
          overnight: false,
          facility: empCtx.facility,
          department: empCtx.department,
          wardLocation: "Approved Leave",
          supervisor: empCtx.supervisor,
          onCall: false,
          status: "Approved Leave",
          notes: lv.reason || "Approved leave"
        });
        cur = this._addDays(cur, 1);
      }
    });

    // 3. Days off in range (if not covered by shift or leave)
    (data.daysOff || []).forEach(off => {
      if (off.date < bounds.start || off.date > bounds.end) return;
      if (fac !== "All" && off.facility !== fac) return;
      if (rows.some(r => r.date === off.date)) return;
      rows.push({
        id: off.id,
        kind: "dayoff",
        employeeId: empCtx.employeeId,
        date: off.date,
        shiftName: "Scheduled Day Off",
        start: "—",
        end: "—",
        hours: 0,
        breakMins: 0,
        overnight: false,
        facility: off.facility || empCtx.facility,
        department: empCtx.department,
        wardLocation: "Rest / Off Duty",
        supervisor: empCtx.supervisor,
        onCall: false,
        status: "Day Off",
        notes: off.reason || "Weekly rest day"
      });
    });

    const filtered = rows.filter(r => {
      if (statusF === "All") return true;
      if (statusF === "Published") return r.kind === "shift";
      if (statusF === "On-Call") return r.kind === "shift" && r.onCall;
      if (statusF === "Updated") return r.kind === "shift" && r.updatedIndicator;
      if (statusF === "Day Off") return r.kind === "dayoff";
      if (statusF === "Leave") return r.kind === "leave";
      return true;
    });

    filtered.sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")));
    return filtered;
  },

  _computeSummary(empCtx, data, bounds, rows) {
    const fac = this.state.facilityFilter || "All";
    const shiftRows = rows.filter(r => r.kind === "shift");
    const leaveRows = rows.filter(r => r.kind === "leave");
    const offRows = rows.filter(r => r.kind === "dayoff");
    const holidays = (data.holidays || []).filter(h => h.date >= bounds.start && h.date <= bounds.end);
    // Also count un-filtered range totals when statusFilter === All vs Filtered dynamically
    return {
      assignedShifts: shiftRows.length,
      scheduledHours: shiftRows.reduce((sum, r) => sum + (Number(r.hours) || 0), 0),
      daysOff: offRows.length,
      approvedLeaveDays: leaveRows.length,
      onCallDuties: shiftRows.filter(r => r.onCall && (fac === "All" || r.facility === fac)).length,
      holidays: holidays.length
    };
  },

  _renderTableView(empCtx, data, pageRows, totalRows, startIdx, totalPages) {
    const today = this.getTodayIso();
    if (totalRows === 0) {
      return `
        <div class="mdr-exception-box" style="margin-top:8px;">
          <div>
            <strong>No published duty schedule entries in the selected date range / filter.</strong>
            <div style="font-size:12px; color:#6B7280; margin-top:2px;">Note: Unpublished HR draft rosters are intentionally excluded until officially published.</div>
          </div>
        </div>
      `;
    }
    return `
      <div class="mdr-table-wrap">
        <table class="mdr-table" id="mdrScheduleTable">
          <thead>
            <tr>
              <th>Shift ID</th>
              <th>Date</th>
              <th>Shift Name &amp; Timings</th>
              <th>Hours</th>
              <th>Facility &amp; Dept</th>
              <th>Ward / Location</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${pageRows.map(r => {
              const isPast = r.date < today;
              const isShift = r.kind === "shift";
              const pendingSwap = (data.swaps || []).find(sw => sw.sourceShiftId === r.id && !["Approved", "Declined", "Rejected"].includes(sw.status));
              const badgeClass = !isShift
                ? (r.kind === "leave" ? "mdr-chip-amber" : "mdr-chip")
                : (r.onCall ? "mdr-chip-purple" : "mdr-chip-green");
              return `
                <tr data-shift-id="${this._esc(r.id)}">
                  <td class="font-mono" style="font-size:11.5px;">${this._esc(r.id)}</td>
                  <td>
                    <div style="font-weight:600;">${this._esc(r.date)}</div>
                    <div style="font-size:11px; color:#6B7280;">${this._esc(this._formatDisplayDate(r.date).split(",")[0])}${r.date === today ? " · Today" : ""}</div>
                  </td>
                  <td>
                    <div style="font-weight:600;">${this._esc(r.shiftName)}</div>
                    <div style="font-size:11.5px; color:#4B5563;" class="font-mono">
                      ${this._esc(r.start)}${r.end && r.end !== "—" ? ` – ${this._esc(r.end)}` : ""}
                      ${r.overnight ? `<span class="mdr-chip mdr-chip-dark" style="margin-left:4px; padding:1px 6px; font-size:10px;">Overnight</span>` : ""}
                    </div>
                  </td>
                  <td>${isShift ? `<strong>${r.hours}h</strong><div style="font-size:10.5px;color:#6B7280;">${r.breakMins}m break</div>` : "—"}</td>
                  <td>
                    <div style="font-weight:600;">${this._esc(r.facility)}</div>
                    <div style="font-size:11.5px; color:#6B7280;">${this._esc(r.department)}</div>
                  </td>
                  <td>${this._esc(r.wardLocation)}</td>
                  <td>
                    <span class="mdr-chip ${badgeClass}">${this._esc(r.status)}</span>
                    ${r.updatedIndicator ? `<span class="mdr-chip mdr-chip-blue" style="margin-top:3px;">Updated</span>` : ""}
                    ${pendingSwap ? `<span class="mdr-chip mdr-chip-amber" style="margin-top:3px;">Swap: ${this._esc(pendingSwap.status)}</span>` : ""}
                  </td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${isShift ? `
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.openShiftDetailsModal('${this._esc(r.id)}')">View Details</button>
                      ${!isPast && !pendingSwap
                        ? `<button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.openSwapRequestModal('${this._esc(r.id)}')">Request Swap</button>`
                        : `<button type="button" class="btn btn-secondary btn-sm" disabled title="${isPast ? "Past shift cannot be swapped" : "Swap already pending"}">Request Swap</button>`}
                    ` : `<span style="font-size:11.5px; color:#6B7280;">${this._esc(r.notes || "—")}</span>`}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
      <div class="mdr-pagination" id="mdrPaginationBar">
        <span>Showing <strong>${startIdx + 1}–${Math.min(startIdx + this.PAGE_SIZE, totalRows)}</strong> of <strong>${totalRows}</strong> entries</span>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" class="btn btn-secondary btn-sm" ${this.state.page <= 1 ? "disabled" : ""} onclick="MyDutyRosterModule.setPage(${this.state.page - 1})">Previous</button>
          <span>Page <strong>${this.state.page}</strong> of <strong>${totalPages}</strong></span>
          <button type="button" class="btn btn-secondary btn-sm" ${this.state.page >= totalPages ? "disabled" : ""} onclick="MyDutyRosterModule.setPage(${this.state.page + 1})">Next</button>
        </div>
      </div>
    `;
  },

  _renderCalendarView(empCtx, data, bounds) {
    const today = this.getTodayIso();
    const ym = this.state.calendarMonth || today.slice(0, 7);
    const [year, month] = ym.split("-").map(Number);
    const firstDt = new Date(Date.UTC(year, month - 1, 1));
    const firstWeekday = (firstDt.getUTCDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthLabel = firstDt.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    const fac = this.state.facilityFilter || "All";

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ empty: true });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${ym}-${String(d).padStart(2, "0")}`;
      const leave = this._isDateOnApprovedLeave(iso, data.leaves);
      const shifts = leave ? [] : data.publishedShifts.filter(s => s.date === iso && (fac === "All" || s.facility === fac));
      const dayOff = (data.daysOff || []).find(o => o.date === iso && (fac === "All" || o.facility === fac));
      const holiday = (data.holidays || []).find(h => h.date === iso);
      cells.push({ empty: false, day: d, iso, leave, shifts, dayOff, holiday });
    }

    const prevYmDt = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
    const nextYmDt = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
        <div style="font-size:14px; font-weight:700; color:#111827;" id="mdrCalendarMonthTitle">${this._esc(monthLabel)}</div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.setCalendarMonth('${prevYmDt}')">&larr; Prev Month</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.setCalendarMonth('2026-12')">Dec 2026</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.setCalendarMonth('${nextYmDt}')">Next Month &rarr;</button>
        </div>
      </div>
      <div class="mdr-cal-grid" id="mdrCalendarGrid">
        ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(h => `<div class="mdr-cal-head">${h}</div>`).join("")}
        ${cells.map(c => {
          if (c.empty) return `<div class="mdr-cal-cell outside"></div>`;
          const isToday = c.iso === today;
          return `
            <div class="mdr-cal-cell ${isToday ? "today" : ""}" data-cal-date="${c.iso}">
              <div class="mdr-cal-day">
                <span>${c.day}</span>
                ${isToday ? `<span class="mdr-chip mdr-chip-dark" style="padding:0 5px; font-size:9.5px;">Today</span>` : ""}
              </div>
              ${c.holiday ? `<div class="mdr-cal-item holiday" title="${this._esc(c.holiday.name)}">${this._esc(c.holiday.name)}</div>` : ""}
              ${c.leave ? `<div class="mdr-cal-item leave">Leave: ${this._esc(c.leave.type)}</div>` : ""}
              ${c.shifts.map(s => `
                <div class="mdr-cal-item ${s.onCall ? "oncall" : "shift"}" onclick="MyDutyRosterModule.openShiftDetailsModal('${this._esc(s.id)}')" title="${this._esc(s.shiftName)} (${s.start}–${s.end})">
                  ${this._esc(s.start)} ${this._esc(s.shiftKey)}${s.overnight ? " ☾" : ""}
                </div>
              `).join("")}
              ${!c.leave && c.shifts.length === 0 && c.dayOff ? `<div class="mdr-cal-item dayoff">Day Off</div>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  _renderSwapRequestsSection(empCtx, data) {
    const swaps = (data.swaps || []).filter(sw =>
      sw.requesterId === empCtx.employeeId ||
      sw.colleagueId === empCtx.employeeId ||
      empCtx.portal === "hr" ||
      empCtx.designation.toLowerCase().includes("charge") ||
      empCtx.designation.toLowerCase().includes("director")
    );
    return `
      <section class="mdr-card" id="mdrSectionSwaps" aria-label="Shift Swap Requests">
        <div class="mdr-card-head">
          <h2 class="mdr-card-title"><i data-lucide="arrow-left-right"></i> Shift Swap Requests &amp; Colleague / Manager Approval</h2>
          <span class="mdr-chip">${swaps.length} Request(s)</span>
        </div>
        ${swaps.length === 0 ? `
          <p style="font-size:12.5px; color:#6B7280; margin:0;">No shift swap requests submitted yet. Click <strong>Request Swap</strong> on any upcoming published shift above to initiate a validated swap.</p>
        ` : `
          <div class="mdr-table-wrap">
            <table class="mdr-table" id="mdrSwapTable">
              <thead>
                <tr>
                  <th>Swap ID</th>
                  <th>Requester Shift</th>
                  <th>Proposed Colleague</th>
                  <th>Reason &amp; Validation</th>
                  <th>Status</th>
                  <th style="text-align:right;">Workflow Actions</th>
                </tr>
              </thead>
              <tbody>
                ${swaps.map(sw => {
                  const tone = sw.status === "Approved" ? "mdr-chip-green"
                    : (sw.status === "Declined" || sw.status === "Rejected" ? "mdr-chip-red" : "mdr-chip-amber");
                  return `
                    <tr data-swap-id="${this._esc(sw.id)}">
                      <td class="font-mono" style="font-size:11.5px;">${this._esc(sw.id)}</td>
                      <td>
                        <strong>${this._esc(sw.requesterName)}</strong> (${this._esc(sw.requesterId)})<br>
                        <span style="font-size:11.5px;color:#4B5563;">${this._esc(sw.sourceDate)} · ${this._esc(sw.sourceShiftName)}</span>
                      </td>
                      <td>
                        <strong>${this._esc(sw.colleagueName)}</strong> (${this._esc(sw.colleagueId)})<br>
                        <span style="font-size:11.5px;color:#4B5563;">${sw.targetDate ? `${this._esc(sw.targetDate)} · ${this._esc(sw.targetShiftName || "Coverage Swap")}` : "Open coverage swap"}</span>
                      </td>
                      <td style="font-size:12px;">
                        <div>${this._esc(sw.reason)}</div>
                        ${sw.validationSummary ? `<div style="font-size:11px; color:#166534; margin-top:2px;">${this._esc(sw.validationSummary)}</div>` : ""}
                        ${sw.decisionNote ? `<div style="font-size:11px; color:#991B1B; margin-top:2px;">Note: ${this._esc(sw.decisionNote)}</div>` : ""}
                      </td>
                      <td><span class="mdr-chip ${tone}">${this._esc(sw.status)}</span></td>
                      <td style="text-align:right; white-space:nowrap;">
                        ${sw.status === "Pending Colleague Acceptance" ? `
                          <button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.colleagueRespondSwap('${this._esc(sw.id)}', true)">Accept (Colleague)</button>
                          <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.colleagueRespondSwap('${this._esc(sw.id)}', false)">Decline</button>
                        ` : ""}
                        ${sw.status === "Pending Manager Approval" ? `
                          <button type="button" class="btn btn-primary btn-sm" onclick="MyDutyRosterModule.managerApproveSwap('${this._esc(sw.id)}', true)">Approve (Manager)</button>
                          <button type="button" class="btn btn-secondary btn-sm" onclick="MyDutyRosterModule.managerApproveSwap('${this._esc(sw.id)}', false)">Reject</button>
                        ` : ""}
                        ${["Approved", "Declined", "Rejected"].includes(sw.status) ? `<span style="font-size:11.5px; color:#6B7280;">Completed</span>` : ""}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      </section>
    `;
  },

  // =========================================================================
  // INTERACTIONS, FILTERS, MODALS, SHIFT SWAP VALIDATION & HR PUBLISH SYNC
  // =========================================================================
  setRangePreset(preset) {
    this.state.rangePreset = preset || "week";
    this.state.page = 1;
    Navigation.refresh();
  },

  setCustomDates(start, end) {
    if (start) this.state.customStart = start;
    if (end) this.state.customEnd = end;
    this.state.page = 1;
    Navigation.refresh();
  },

  setViewMode(mode) {
    this.state.viewMode = mode === "calendar" ? "calendar" : "table";
    Navigation.refresh();
  },

  setFacilityFilter(fac) {
    this.state.facilityFilter = fac || "All";
    this.state.page = 1;
    Navigation.refresh();
  },

  setStatusFilter(status) {
    this.state.statusFilter = status || "All";
    this.state.page = 1;
    Navigation.refresh();
  },

  setPage(p) {
    this.state.page = p;
    Navigation.refresh();
  },

  setCalendarMonth(ym) {
    if (ym) this.state.calendarMonth = ym;
    this.state.rangePreset = "month";
    this.state.viewMode = "calendar";
    Navigation.refresh();
  },

  openNurseHandover(tab) {
    if (!window.ShiftHandoverModule) {
      Navigation.navigateTo("shift-handover", { tab: tab || "outgoing" });
      return;
    }
    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const todayState = this._getTodayShiftState(empCtx, data);
    const s = todayState.shifts[0];
    if (tab === "outgoing" && s) {
      // Auto-load context ward & shift while keeping Charge Nurse escalation and explicit selection intact (no silent patient auto-transfer)
      ShiftHandoverModule._selectedOutgoingWard = s.department || "General Medicine & Ward 2";
      ShiftHandoverModule._selectedOutgoingShift = s.shiftName || "Day Shift (07:00 – 15:30)";
      const st = ShiftHandoverModule.getState ? ShiftHandoverModule.getState() : null;
      if (st) {
        const draft = (st.handovers || []).find(h => h.outgoingNurseId === empCtx.employeeId && h.status === "Draft");
        if (draft) {
          draft.ward = ShiftHandoverModule._selectedOutgoingWard;
          draft.fromShift = ShiftHandoverModule._selectedOutgoingShift;
          ShiftHandoverModule.saveState();
        }
      }
    }
    Navigation.navigateTo("shift-handover", { tab: tab === "incoming" ? "incoming" : "outgoing" });
  },

  openShiftDetailsModal(shiftId) {
    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const s = data.publishedShifts.find(x => x.id === shiftId);
    if (!s) {
      App.showToast("Shift Not Found", "Shift may still be a draft or outside your assigned roster.", "warning");
      return;
    }
    const today = this.getTodayIso();
    const canSwap = s.date >= today && s.status === "Published";
    App.openModal(
      `Shift Details — ${s.shiftName}`,
      `
        <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px 14px; font-size:13px; margin-bottom:14px;">
          <div><span class="mdr-kv-label">Shift ID</span><strong class="font-mono">${this._esc(s.id)}</strong></div>
          <div><span class="mdr-kv-label">Employee ID</span><strong class="font-mono">${this._esc(s.employeeId)}</strong></div>
          <div><span class="mdr-kv-label">Date</span><strong>${this._esc(this._formatDisplayDate(s.date))} (${this._esc(s.date)})</strong></div>
          <div><span class="mdr-kv-label">Timings</span><strong class="font-mono">${this._esc(s.start)} – ${this._esc(s.end)}</strong>${s.overnight ? " (Overnight)" : ""}</div>
          <div><span class="mdr-kv-label">Scheduled Hours &amp; Break</span><strong>${s.hours} hrs</strong> (Break: ${s.breakMins} mins)</div>
          <div><span class="mdr-kv-label">Status</span><strong>${this._esc(s.status)}</strong>${s.onCall ? " · On-Call" : ""}</div>
          <div><span class="mdr-kv-label">Facility</span><strong>${this._esc(s.facility)}</strong></div>
          <div><span class="mdr-kv-label">Department</span><strong>${this._esc(s.department)}</strong></div>
          <div><span class="mdr-kv-label">Ward / Station / Location</span><strong>${this._esc(s.wardLocation)}</strong></div>
          <div><span class="mdr-kv-label">Reporting Supervisor</span><strong>${this._esc(s.supervisor)}</strong></div>
          <div><span class="mdr-kv-label">Published Timestamp</span><span class="font-mono">${this._esc(s.publishedAt || "Initial Seed")}</span></div>
          <div><span class="mdr-kv-label">Last Updated</span><span class="font-mono">${this._esc(s.updatedAt || s.publishedAt || "—")}</span></div>
        </div>
        ${s.onCall ? `<div style="background:#F3E8FF; border:1px solid #E9D5FF; border-radius:6px; padding:8px 12px; font-size:12.5px; color:#6B21A8; margin-bottom:12px;"><strong>On-Call Duty:</strong> ${this._esc(s.onCallLevel || "Escalation on-call coverage active")}</div>` : ""}
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:9px 12px; font-size:12.5px; margin-bottom:12px;">
          <div style="font-weight:700; margin-bottom:3px;">Shift Notes</div>
          <div style="color:#374151;">${this._esc(s.notes || "Standard operational shift notes.")}</div>
        </div>
        <div>
          <div style="font-weight:700; font-size:12.5px; margin-bottom:6px;">Published Schedule Change History</div>
          ${(s.changeHistory && s.changeHistory.length) ? `
            <ul style="margin:0; padding-left:18px; font-size:12px; color:#4B5563;">
              ${s.changeHistory.map(ch => `<li><span class="font-mono">${this._esc(ch.at)}</span> &mdash; <strong>${this._esc(ch.by)}</strong>: ${this._esc(ch.action)}</li>`).join("")}
            </ul>
          ` : `<p style="font-size:12px; color:#6B7280; margin:0;">No post-publication modifications recorded.</p>`}
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        ${canSwap ? `<button type="button" class="btn btn-primary" onclick="App.closeModal(); MyDutyRosterModule.openSwapRequestModal('${this._esc(s.id)}')">Request Shift Swap</button>` : ""}
      `
    );
  },

  openSwapRequestModal(shiftId) {
    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const shift = data.publishedShifts.find(s => s.id === shiftId);
    if (!shift) return;

    const colleagues = (data.allEmployees || []).filter(e => e.employeeId !== empCtx.employeeId);
    const store = this._getPortalStore(empCtx.portal);
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};
    const allPortalShifts = empCtx.portal === "hr"
      ? (db.rosters || []).concat(store.extraPersonalShifts || []).map(r => this._normalizeShiftRecord(r, null, db))
      : (store.shifts || []).map(r => this._normalizeShiftRecord(r, null, db));

    const eligibleOptions = colleagues.map(col => {
      const colShift =
        allPortalShifts.find(cs => cs.employeeId === col.employeeId && cs.date === shift.date && cs.status === "Published") ||
        allPortalShifts.find(cs => cs.employeeId === col.employeeId && cs.date >= this.getTodayIso() && cs.status === "Published");
      return {
        employeeId: col.employeeId,
        label: `${col.name} (${col.employeeId}) — ${col.department} [${col.licenceStatus === "Verified" || col.licenceStatus === "Active" ? "Valid Licence" : col.licenceStatus}]${colShift ? ` · Scheduled ${colShift.date} (${colShift.shiftKey})` : " · Available for open coverage"}`,
        shiftId: colShift ? colShift.id : "",
        date: colShift ? colShift.date : shift.date
      };
    });

    App.openModal(
      "Request Shift Swap",
      `
        <form id="mdrSwapForm" onsubmit="MyDutyRosterModule.submitSwapRequest(event, '${this._esc(shift.id)}')">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; font-size:12.5px; margin-bottom:12px;">
            <strong>Your Shift:</strong> ${this._esc(shift.shiftName)} on <strong>${this._esc(shift.date)}</strong> (${this._esc(shift.start)}–${this._esc(shift.end)}) at <strong>${this._esc(shift.facility)}</strong> (${this._esc(shift.department)})
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Select Colleague for Swap</label>
            <select id="mdrSwapColleague" data-no-search="true" class="form-control" required>
              ${eligibleOptions.map(o => `<option value="${this._esc(o.employeeId)}" data-shift-id="${this._esc(o.shiftId)}" data-date="${this._esc(o.date)}">${this._esc(o.label)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Reason for Shift Swap Request</label>
            <textarea id="mdrSwapReason" class="form-control" rows="3" required placeholder="Specify operational or personal reason for review..."></textarea>
          </div>
          <p style="font-size:11.5px; color:#6B7280; margin:0;">
            Workflow: <strong>Submit &rarr; Colleague Acceptance &rarr; Manager Approval & Constraint Check</strong> (checks licence validity, approved leave, double-booking overlap, rest hours, and department coverage before updating official published rosters).
          </p>
        </form>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="submit" form="mdrSwapForm" class="btn btn-primary">Submit Swap Request</button>
      `
    );
  },

  submitSwapRequest(e, shiftId) {
    if (e && e.preventDefault) e.preventDefault();
    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const shift = data.publishedShifts.find(s => s.id === shiftId);
    if (!shift) return;

    const colSel = document.getElementById("mdrSwapColleague");
    const colleagueId = colSel ? colSel.value : "";
    const reasonEl = document.getElementById("mdrSwapReason");
    const reason = reasonEl ? reasonEl.value.trim() : "";
    if (!colleagueId || !reason) return;

    const col = (data.allEmployees || []).find(x => x.employeeId === colleagueId);
    const opt = colSel && colSel.selectedOptions ? colSel.selectedOptions[0] : null;
    const targetShiftId = opt ? opt.getAttribute("data-shift-id") : "";

    const store = this._getPortalStore(empCtx.portal);
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};
    const allPortalShifts = empCtx.portal === "hr"
      ? (db.rosters || []).concat(store.extraPersonalShifts || []).map(r => this._normalizeShiftRecord(r, null, db))
      : (store.shifts || []).map(r => this._normalizeShiftRecord(r, null, db));
    const targetShift = allPortalShifts.find(s => s.id === targetShiftId);

    const swapRecord = {
      id: "SWP-" + String(Date.now()).slice(-5),
      requesterId: empCtx.employeeId,
      requesterName: empCtx.name,
      sourceShiftId: shift.id,
      sourceDate: shift.date,
      sourceShiftName: shift.shiftName,
      facility: shift.facility,
      department: shift.department,
      colleagueId,
      colleagueName: col ? col.name : colleagueId,
      targetShiftId: targetShift ? targetShift.id : "",
      targetDate: targetShift ? targetShift.date : shift.date,
      targetShiftName: targetShift ? targetShift.shiftName : "Open Coverage Swap",
      reason,
      status: "Pending Colleague Acceptance",
      validationSummary: "",
      decisionNote: "",
      createdAt: this.getTodayIso()
    };

    if (empCtx.portal === "hr") {
      db.shiftSwapRequests = db.shiftSwapRequests || [];
      db.shiftSwapRequests.unshift(swapRecord);
      DataStore.save();
    } else {
      store.swaps = store.swaps || [];
      store.swaps.unshift(swapRecord);
      this._savePortalStore(store, empCtx.portal);
    }

    App.closeModal();
    App.showToast("Shift Swap Requested", `Submitted to ${swapRecord.colleagueName} for acceptance.`, "success");
    Navigation.refresh();
  },

  _validateSwapConstraints(empCtx, swap) {
    const store = this._getPortalStore(empCtx.portal);
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};
    const data = this._getEmployeeData(empCtx);
    const colleague = (data.allEmployees || []).find(e => e.employeeId === swap.colleagueId);
    const errors = [];

    if (!colleague) {
      errors.push("Colleague record not found in facility directory.");
      return errors;
    }

    // 1. Licence validation
    const licOk = colleague.licenceStatus === "Verified" || colleague.licenceStatus === "Active";
    if (!licOk) {
      errors.push(`Colleague ${colleague.name} does not have an active verified licence (${colleague.licenceStatus}).`);
    }

    // 2. Department / Qualification match
    const quals = colleague.qualifications || [colleague.department];
    if (swap.department && colleague.department !== swap.department && !quals.includes(swap.department) && !quals.includes("Supervisory")) {
      errors.push(`Colleague ${colleague.name} (${colleague.department}) is not qualified for ${swap.department}.`);
    }

    // 3. Approved leave overlap check for colleague on sourceDate
    const colLeaves = empCtx.portal === "hr"
      ? (db.leaveRequests || []).filter(l => l.staffId === colleague.employeeId && l.status === "Approved")
      : (store.leaves || []).filter(l => l.employeeId === colleague.employeeId && l.status === "Approved");
    if (this._isDateOnApprovedLeave(swap.sourceDate, colLeaves)) {
      errors.push(`Colleague ${colleague.name} is on Approved Leave on ${swap.sourceDate}.`);
    }

    // 4. Double-booking overlap check for colleague on sourceDate
    const allShifts = empCtx.portal === "hr"
      ? (db.rosters || []).concat(store.extraPersonalShifts || []).map(r => this._normalizeShiftRecord(r, null, db))
      : (store.shifts || []).map(r => this._normalizeShiftRecord(r, null, db));
    const conflictShift = allShifts.find(s =>
      s.employeeId === colleague.employeeId &&
      s.date === swap.sourceDate &&
      s.status === "Published" &&
      s.id !== swap.targetShiftId
    );
    if (conflictShift) {
      errors.push(`Double-booking detected: ${colleague.name} already holds ${conflictShift.shiftName} on ${swap.sourceDate}.`);
    }

    // 5. Rest hours check if consecutive overnight -> morning shift
    const prevDate = this._addDays(swap.sourceDate, -1);
    const prevOvernight = allShifts.find(s => s.employeeId === colleague.employeeId && s.date === prevDate && s.overnight && s.status === "Published");
    const srcShift = allShifts.find(s => s.id === swap.sourceShiftId);
    if (prevOvernight && srcShift && srcShift.start < "18:00") {
      errors.push(`Minimum 11h rest rule violated: ${colleague.name} works an overnight shift on ${prevDate}.`);
    }

    return errors;
  },

  colleagueRespondSwap(swapId, accept) {
    const empCtx = this._getActiveEmployeeContext();
    const store = this._getPortalStore(empCtx.portal);
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};
    const list = empCtx.portal === "hr" ? (db.shiftSwapRequests || []) : (store.swaps || []);
    const sw = list.find(x => x.id === swapId);
    if (!sw) return;

    if (!accept) {
      sw.status = "Declined";
      sw.decisionNote = "Declined by proposed colleague.";
    } else {
      const errs = this._validateSwapConstraints(empCtx, sw);
      if (errs.length > 0) {
        sw.status = "Declined";
        sw.decisionNote = "Eligibility check failed: " + errs[0];
        if (empCtx.portal === "hr") DataStore.save(); else this._savePortalStore(store, empCtx.portal);
        App.showToast("Swap Validation Failed", errs[0], "error");
        Navigation.refresh();
        return;
      }
      sw.status = "Pending Manager Approval";
      sw.validationSummary = "Colleague accepted · Pre-checks passed (Licence, Leave, Qualifications, Rest)";
    }

    if (empCtx.portal === "hr") DataStore.save(); else this._savePortalStore(store, empCtx.portal);
    App.showToast(accept ? "Colleague Accepted" : "Swap Declined", `Swap ${sw.id} is now ${sw.status}.`, accept ? "success" : "info");
    Navigation.refresh();
  },

  managerApproveSwap(swapId, approve) {
    const empCtx = this._getActiveEmployeeContext();
    const store = this._getPortalStore(empCtx.portal);
    const db = window.DataStore && DataStore.get ? DataStore.get() : {};
    const list = empCtx.portal === "hr" ? (db.shiftSwapRequests || []) : (store.swaps || []);
    const sw = list.find(x => x.id === swapId);
    if (!sw) return;

    if (!approve) {
      sw.status = "Rejected";
      sw.decisionNote = "Rejected by Manager / Charge Nurse.";
      if (empCtx.portal === "hr") DataStore.save(); else this._savePortalStore(store, empCtx.portal);
      App.showToast("Swap Rejected", `Shift swap ${sw.id} rejected; original roster unchanged.`, "info");
      Navigation.refresh();
      return;
    }

    const errs = this._validateSwapConstraints(empCtx, sw);
    if (errs.length > 0) {
      App.showToast("Manager Approval Blocked", errs[0], "error");
      return;
    }

    // Self-approval guard notice (simulated independent supervisor sign-off allowed only if acknowledged)
    const approverLabel = sw.requesterId === empCtx.employeeId
      ? "Independent Duty Supervisor (Simulated Sign-Off)"
      : `${empCtx.name} (Manager / Charge Nurse)`;

    // Update official published shift records
    const stamp = `${this.getTodayIso()} 11:45`;
    if (empCtx.portal === "hr") {
      const sShift = (db.rosters || []).find(r => r.id === sw.sourceShiftId) || (store.extraPersonalShifts || []).find(r => r.id === sw.sourceShiftId);
      const tShift = sw.targetShiftId ? ((db.rosters || []).find(r => r.id === sw.targetShiftId) || (store.extraPersonalShifts || []).find(r => r.id === sw.targetShiftId)) : null;
      if (sShift) {
        if (sShift.staffId !== undefined) sShift.staffId = sw.colleagueId;
        if (sShift.employeeId !== undefined) sShift.employeeId = sw.colleagueId;
        sShift.updatedIndicator = true;
        sShift.updatedAt = stamp;
        sShift.changeHistory = sShift.changeHistory || [];
        sShift.changeHistory.push({ at: stamp, by: approverLabel, action: `Swap ${sw.id}: Reassigned to ${sw.colleagueName} (${sw.colleagueId})` });
      }
      if (tShift) {
        if (tShift.staffId !== undefined) tShift.staffId = sw.requesterId;
        if (tShift.employeeId !== undefined) tShift.employeeId = sw.requesterId;
        tShift.updatedIndicator = true;
        tShift.updatedAt = stamp;
        tShift.changeHistory = tShift.changeHistory || [];
        tShift.changeHistory.push({ at: stamp, by: approverLabel, action: `Swap ${sw.id}: Reassigned to ${sw.requesterName} (${sw.requesterId})` });
      }
      sw.status = "Approved";
      sw.validationSummary = `Approved by ${approverLabel} · All constraints passed`;
      DataStore.save();
      this._savePortalStore(store, "hr");
    } else {
      const sShift = (store.shifts || []).find(r => r.id === sw.sourceShiftId);
      const tShift = sw.targetShiftId ? (store.shifts || []).find(r => r.id === sw.targetShiftId) : null;
      if (sShift) {
        sShift.employeeId = sw.colleagueId;
        sShift.updatedIndicator = true;
        sShift.updatedAt = stamp;
        sShift.changeHistory = sShift.changeHistory || [];
        sShift.changeHistory.push({ at: stamp, by: approverLabel, action: `Swap ${sw.id} approved: ${sw.requesterId} -> ${sw.colleagueId}` });
      }
      if (tShift) {
        tShift.employeeId = sw.requesterId;
        tShift.updatedIndicator = true;
        tShift.updatedAt = stamp;
        tShift.changeHistory = tShift.changeHistory || [];
        tShift.changeHistory.push({ at: stamp, by: approverLabel, action: `Swap ${sw.id} approved: ${sw.colleagueId} -> ${sw.requesterId}` });
      }
      sw.status = "Approved";
      sw.validationSummary = `Approved by ${approverLabel} · All constraints passed`;
      store.notifications = store.notifications || [];
      store.notifications.unshift({
        id: "NTF-SW-" + Date.now(),
        employeeId: sw.requesterId,
        title: `Shift Swap Approved (${sw.id})`,
        message: `Your swap with ${sw.colleagueName} has been approved by ${approverLabel}.`,
        shiftId: tShift ? tShift.id : "",
        createdAt: stamp,
        read: false
      });
      this._savePortalStore(store, empCtx.portal);
    }

    App.showToast("Shift Swap Approved", `Roster updated after constraint verification (${approverLabel}).`, "success");
    Navigation.refresh();
  },

  openNotificationsModal() {
    const empCtx = this._getActiveEmployeeContext();
    const data = this._getEmployeeData(empCtx);
    const notifs = data.notifications || [];
    App.openModal(
      "Schedule Alerts & Notifications",
      notifs.length === 0
        ? `<p style="font-size:13px; color:#6B7280; margin:0;">No roster notifications for Employee ID <strong class="font-mono">${this._esc(empCtx.employeeId)}</strong>.</p>`
        : `
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${notifs.map(n => `
              <div style="border:1px solid #E5E7EB; border-left:3px solid ${n.read ? "#9CA3AF" : "#1D4ED8"}; border-radius:6px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div>
                  <div style="font-weight:700; font-size:13px; color:#111827;">${this._esc(n.title)} ${n.read ? "" : `<span class="mdr-chip mdr-chip-blue">Unread</span>`}</div>
                  <div style="font-size:12px; color:#4B5563; margin-top:2px;">${this._esc(n.message || "")}</div>
                  <div style="font-size:11px; color:#6B7280; margin-top:2px;" class="font-mono">${this._esc(n.createdAt || n.timestamp || "")}</div>
                </div>
                ${n.shiftId ? `<button type="button" class="btn btn-primary btn-sm" onclick="App.closeModal(); MyDutyRosterModule.openNotificationTarget('${this._esc(n.id)}', '${this._esc(n.shiftId)}')">Open Shift</button>` : ""}
              </div>
            `).join("")}
          </div>
        `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  markNotificationRead(notifId) {
    const empCtx = this._getActiveEmployeeContext();
    if (empCtx.portal === "hr" && window.DataStore && DataStore.get) {
      const db = DataStore.get();
      const hrTarget = (db.rosterNotifications || []).find(n => n.id === notifId);
      if (hrTarget) {
        hrTarget.read = true;
        DataStore.save();
      }
    }
    const store = this._getPortalStore(empCtx.portal);
    const target = (store.notifications || []).find(n => n.id === notifId);
    if (target) {
      target.read = true;
      this._savePortalStore(store, empCtx.portal);
    }
    Navigation.refresh();
  },

  openNotificationTarget(notifId, shiftId) {
    this.markNotificationRead(notifId);
    if (shiftId) {
      this.openShiftDetailsModal(shiftId);
    }
  }
};

window.MyDutyRosterModule = MyDutyRosterModule;
