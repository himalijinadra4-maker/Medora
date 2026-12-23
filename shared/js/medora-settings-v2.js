/**
 * MEDORA-SETTINGS-V2.JS — Reusable Nurse-Portal settings-v2 Component
 * Renders exact two-column settings-v2 markup with live HR Shift & Leave
 * integration over window.MedoraBridge.
 */
(function (global) {
  "use strict";

  const PREFS_KEY = "medora_user_prefs_v2";

  function _esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function _getPrefs(empId) {
    try {
      const all = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      return all[empId || "default"] || { emailAlerts: true, inAppAlerts: true, shiftReminders: true, compactTables: false };
    } catch (_e) {
      return { emailAlerts: true, inAppAlerts: true, shiftReminders: true, compactTables: false };
    }
  }

  function _savePrefs(empId, prefs) {
    try {
      const all = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      all[empId || "default"] = prefs;
      localStorage.setItem(PREFS_KEY, JSON.stringify(all));
      return true;
    } catch (_e) {
      return false;
    }
  }

  const MedoraSettingsV2 = {
    _state: { tab: "profile", user: null, portal: "medora", container: null },

    render(container, user, options) {
      if (!container) return;
      const opts = options || {};
      this._state.container = container;
      this._state.user = Object.assign({
        name: "Medora Staff",
        accountId: "",
        employeeId: "",
        role: "Staff Member",
        department: "",
        email: "",
        hospital: "Medora Hospital"
      }, user || {});
      this._state.portal = opts.portal || "medora";
      if (opts.tab) this._state.tab = opts.tab;

      const u = this._state.user;
      const acctId = u.accountId || u.employeeId || "";
      const linkedStaffId = (global.MedoraIdentity && acctId)
        ? global.MedoraIdentity.getLinkedStaffId(this._state.portal, acctId)
        : null;
      this._state.linkedStaffId = linkedStaffId;
      const initials = (u.name || "MS").split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();
      const tab = this._state.tab;

      const nav = [
        { id: "profile", label: "My Profile", icon: "user" },
        { id: "security", label: "Security & Password", icon: "shield-check" },
        { id: "notifications", label: "Notifications & Preferences", icon: "bell" },
        { id: "shifts", label: "Shift Details", icon: "calendar-clock" },
        { id: "leave", label: "Leave Management", icon: "calendar-off" },
        { id: "attendance", label: "My Attendance", icon: "clock" },
        { id: "payslips", label: "My Payslips", icon: "wallet" }
      ];

      container.innerHTML = `
        <div class="settings-v2-banner">
          <div class="settings-v2-avatar">${_esc(initials)}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:16px;font-weight:700;color:#111827;">${_esc(u.name)}</div>
            <div style="font-size:12px;color:#6B7280;margin-top:2px;">
              Employee ID: <strong>${_esc(u.employeeId)}</strong> &bull; ${_esc(u.role)} &bull; ${_esc(u.department)}
            </div>
            <div style="font-size:11.5px;color:#6B7280;margin-top:2px;">
              Assigned Hospital: <strong>${_esc(u.hospital || "Medora Hospital")}</strong>
            </div>
          </div>
        </div>
        <div class="settings-v2-grid">
          <aside class="settings-v2-nav">
            ${nav.map(item => `
              <button type="button" class="settings-v2-nav-item ${tab === item.id ? "active" : ""}" onclick="MedoraSettingsV2.switchTab('${item.id}')">
                <span style="display:inline-flex;align-items:center;gap:8px;"><i data-lucide="${item.icon}" style="width:15px;height:15px;"></i>${_esc(item.label)}</span>
                <i data-lucide="chevron-right" style="width:14px;height:14px;opacity:0.6;"></i>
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

    switchTab(tab) {
      this._state.tab = tab;
      this.render(this._state.container, this._state.user, { portal: this._state.portal, tab });
    },

    _renderTabBody(tab) {
      const u = this._state.user;
      if (tab === "profile") {
        const acctId = u.accountId || u.employeeId || "";
        const linkedId = this._state.linkedStaffId;
        const liveEmp = (global.MedoraIdentity && acctId) ? global.MedoraIdentity.getCurrentEmployee(this._state.portal, acctId) : null;
        const p = liveEmp ? Object.assign({}, u, liveEmp) : u;
        const linkedNotice = linkedId
          ? `<span style="color:#059669;font-weight:600;">Linked to HR (${_esc(linkedId)})</span>`
          : `<span style="color:#B45309;font-weight:600;">Unlinked account (${_esc(acctId || "No Account ID")}) — ask Facility Admin/HR to link</span>`;
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">My Profile</h3>
          <p style="margin:0 0 16px;font-size:12px;color:#6B7280;">HR-controlled fields are read-only. ${linkedNotice}</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
            <label style="font-size:12px;">Full Name<input class="form-control" value="${_esc(p.name)}" readonly></label>
            <label style="font-size:12px;">Portal Account ID<input class="form-control" value="${_esc(acctId || "Unassigned")}" readonly></label>
            <label style="font-size:12px;">Linked HR Employee ID<input class="form-control" value="${_esc(linkedId || "Unlinked")}" readonly></label>
            <label style="font-size:12px;">Email<input class="form-control" value="${_esc(p.email)}" readonly></label>
            <label style="font-size:12px;">Role<input class="form-control" value="${_esc(p.role)}" readonly></label>
            <label style="font-size:12px;">Department<input class="form-control" value="${_esc(p.department)}" readonly></label>
          </div>
        `;
      }
      if (tab === "security") {
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">Security &amp; Password</h3>
          <p style="margin:0 0 16px;font-size:12px;color:#6B7280;">Manage your account security preferences (password changes are handled by backend auth in production).</p>
          <div style="max-width:380px;display:flex;flex-direction:column;gap:10px;">
            <label style="font-size:12px;">Current Password<input type="password" class="form-control" placeholder="Enter current password"></label>
            <label style="font-size:12px;">New Password<input type="password" class="form-control" placeholder="Minimum 8 characters"></label>
            <label style="font-size:12px;">Confirm New Password<input type="password" class="form-control" placeholder="Re-enter new password"></label>
            <button type="button" class="btn btn-primary" style="width:fit-content;" onclick="alert('Demo mode: password update requires backend authentication service.')">Update Password</button>
          </div>
        `;
      }
      if (tab === "notifications") {
        const prefs = _getPrefs(u.employeeId);
        return `
          <h3 style="margin:0 0 14px;font-size:15px;font-weight:700;">Notifications &amp; Preferences</h3>
          <div style="display:flex;flex-direction:column;gap:10px;max-width:420px;font-size:12.5px;">
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>Email Alerts</span><input type="checkbox" id="msv2Email" ${prefs.emailAlerts ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>In-App Notifications</span><input type="checkbox" id="msv2InApp" ${prefs.inAppAlerts ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>Shift Reminders</span><input type="checkbox" id="msv2Shift" ${prefs.shiftReminders ? "checked" : ""}></label>
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>Compact Table Density</span><input type="checkbox" id="msv2Compact" ${prefs.compactTables ? "checked" : ""}></label>
            <div style="display:flex;gap:8px;margin-top:6px;">
              <button type="button" class="btn btn-primary" onclick="MedoraSettingsV2.savePrefs()">Save Preferences</button>
              <span id="msv2PrefsMsg" style="font-size:12px;color:#059669;align-self:center;"></span>
            </div>
          </div>
        `;
      }
      if (tab === "shifts") {
        const linkedId = this._state.linkedStaffId;
        if (!linkedId) {
          return `<h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">Shift Details</h3><div style="padding:16px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;font-size:12px;color:#92400E;">This portal account is not linked to an HR employee ID. Published shifts cannot be loaded until an administrator links your account.</div>`;
        }
        const all = global.MedoraBridge ? global.MedoraBridge.list("shifts") : [];
        // Strict linked HR employeeId match + Published only
        const mine = all.filter(s => s && s.staffId && s.staffId === linkedId && s.status === "Published");
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">Shift Details</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Published shifts synced strictly for linked HR Employee ID <strong>${_esc(linkedId)}</strong>.</p>
          ${mine.length ? `
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead><tr><th style="text-align:left;padding:8px;">Date</th><th style="text-align:left;padding:8px;">Shift</th><th style="text-align:left;padding:8px;">Timing</th><th style="text-align:left;padding:8px;">Department</th><th style="text-align:left;padding:8px;">Status</th></tr></thead>
              <tbody>${mine.map(s => `<tr style="border-top:1px solid #E5E7EB;"><td style="padding:8px;">${_esc(s.date)}</td><td style="padding:8px;">${_esc(s.shiftName || s.shift)}</td><td style="padding:8px;">${_esc(s.start && s.end ? `${s.start} – ${s.end}` : "—")}${s.overnight ? " <span style=\"color:#6B21A8;font-weight:600;\">(Overnight)</span>" : ""}</td><td style="padding:8px;">${_esc(s.department)}</td><td style="padding:8px;">${_esc(s.status)}</td></tr>`).join("")}</tbody>
            </table>
          ` : `<div style="padding:16px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;font-size:12px;color:#6B7280;">No published shifts found for linked HR Employee ID ${_esc(linkedId)}.</div>`}
        `;
      }
      if (tab === "leave") {
        const linkedId = this._state.linkedStaffId;
        if (!linkedId) {
          return `<h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">Leave Management</h3><div style="padding:16px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;font-size:12px;color:#92400E;">Leave submissions are disabled because this portal account is not linked to an HR employee ID. Contact Facility Admin/HR to link your account.</div>`;
        }
        const all = global.MedoraBridge ? global.MedoraBridge.list("leaveRequests") : [];
        const mine = all.filter(l => l.staffId === linkedId);
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">Leave Management</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Submit leave requests directly to HR &amp; Payroll and track approval status.</p>
          <form onsubmit="MedoraSettingsV2.submitLeave(event)" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:18px;max-width:680px;">
            <label style="font-size:12px;">Leave Type<select id="msv2LeaveType" class="form-control"><option>Annual Leave</option><option>Sick Leave</option><option>Casual Leave</option><option>Emergency Leave</option></select></label>
            <label style="font-size:12px;">Start Date<input type="date" id="msv2LeaveStart" class="form-control" required></label>
            <label style="font-size:12px;">End Date<input type="date" id="msv2LeaveEnd" class="form-control" required></label>
            <label style="font-size:12px;grid-column:1 / -1;">Reason<input type="text" id="msv2LeaveReason" class="form-control" placeholder="Enter leave reason" required></label>
            <div><button type="submit" class="btn btn-primary">Submit Leave Request</button></div>
          </form>
          ${mine.length ? `
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead><tr><th style="text-align:left;padding:8px;">ID</th><th style="text-align:left;padding:8px;">Type</th><th style="text-align:left;padding:8px;">Dates</th><th style="text-align:left;padding:8px;">Status</th></tr></thead>
              <tbody>${mine.map(l => `<tr style="border-top:1px solid #E5E7EB;"><td style="padding:8px;">${_esc(l.id)}</td><td style="padding:8px;">${_esc(l.leaveType)}</td><td style="padding:8px;">${_esc(l.startDate)} to ${_esc(l.endDate)}</td><td style="padding:8px;"><strong>${_esc(l.status)}</strong></td></tr>`).join("")}</tbody>
            </table>
          ` : `<div style="font-size:12px;color:#6B7280;">No leave requests submitted yet.</div>`}
        `;
      }
      if (tab === "attendance") {
        const linkedId = this._state.linkedStaffId;
        if (!linkedId) {
          return `<h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">My Attendance</h3><div style="padding:16px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;font-size:12px;color:#92400E;">This portal account is not linked to an HR employee ID. Attendance records cannot be loaded.</div>`;
        }
        const recs = (global.MedoraBridge ? global.MedoraBridge.list("attendanceRecords") : []).filter(a => a && a.staffId === linkedId);
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">My Attendance</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Attendance records synced strictly for linked HR Employee ID <strong>${_esc(linkedId)}</strong>.</p>
          ${recs.length ? `
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead><tr><th style="text-align:left;padding:8px;">Date</th><th style="text-align:left;padding:8px;">Shift</th><th style="text-align:left;padding:8px;">Check-In</th><th style="text-align:left;padding:8px;">Check-Out</th><th style="text-align:left;padding:8px;">Hours</th><th style="text-align:left;padding:8px;">Status</th></tr></thead>
              <tbody>${recs.map(a => `<tr style="border-top:1px solid #E5E7EB;"><td style="padding:8px;">${_esc(a.date)}</td><td style="padding:8px;">${_esc(a.shift || "—")}</td><td style="padding:8px;">${_esc(a.checkIn || "—")}</td><td style="padding:8px;">${_esc(a.checkOut || "—")}</td><td style="padding:8px;">${_esc(a.workingHours ?? "—")}</td><td style="padding:8px;">${_esc(a.attendanceStatus || a.verificationStatus || "Recorded")}</td></tr>`).join("")}</tbody>
            </table>
          ` : `<div style="padding:16px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;font-size:12px;color:#6B7280;">No attendance records synced yet for ${_esc(linkedId)}.</div>`}
        `;
      }
      if (tab === "payslips") {
        const linkedId = this._state.linkedStaffId;
        if (!linkedId) {
          return `<h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">My Payslips</h3><div style="padding:16px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;font-size:12px;color:#92400E;">This portal account is not linked to an HR employee ID. Payslips cannot be loaded.</div>`;
        }
        const slips = (global.MedoraBridge ? global.MedoraBridge.list("payslips") : []).filter(p => p && p.staffId === linkedId && (p.status === "Finalized" || p.status === "Locked" || p.status === "Paid"));
        return `
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:700;">My Payslips</h3>
          <p style="margin:0 0 14px;font-size:12px;color:#6B7280;">Finalized synthetic payslips synced strictly for linked HR Employee ID <strong>${_esc(linkedId)}</strong>.</p>
          ${slips.length ? `
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead><tr><th style="text-align:left;padding:8px;">ID</th><th style="text-align:left;padding:8px;">Period</th><th style="text-align:left;padding:8px;">Net Pay</th><th style="text-align:left;padding:8px;">Status</th><th style="text-align:left;padding:8px;">Actions</th></tr></thead>
              <tbody>${slips.map(p => `<tr style="border-top:1px solid #E5E7EB;"><td style="padding:8px;">${_esc(p.id)}</td><td style="padding:8px;">${_esc(p.periodLabel || p.period || "—")}</td><td style="padding:8px;"><strong>${_esc(p.netPay != null ? p.netPay : "—")}</strong></td><td style="padding:8px;">${_esc(p.status || "Pending")}</td><td style="padding:8px;"><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraSettingsV2.viewPayslip('${_esc(p.id)}')">View</button> <button type="button" class="btn btn-primary btn-sm" onclick="MedoraSettingsV2.downloadPayslip('${_esc(p.id)}')">PDF</button></td></tr>`).join("")}</tbody>
            </table>
          ` : `<div style="padding:16px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;font-size:12px;color:#6B7280;">No finalized payslips available yet for ${_esc(linkedId)}.</div>`}
        `;
      }
      return "";
    },

    viewPayslip(payslipId) {
      const linkedId = this._state.linkedStaffId;
      const p = global.MedoraBridge ? global.MedoraBridge.findById("payslips", payslipId) : null;
      const okStatus = p && (p.status === "Finalized" || p.status === "Locked" || p.status === "Paid");
      if (!p || !linkedId || p.staffId !== linkedId || !okStatus) {
        alert("Access denied: finalized payslip not found for your linked HR employee ID.");
        return;
      }
      const existing = document.getElementById("msv2PayslipModal");
      if (existing) existing.remove();
      const earnRows = (p.earnings || []).map(e => `<tr><td style="padding:6px;border-bottom:1px solid #E5E7EB;">${_esc(e.label)}</td><td style="padding:6px;border-bottom:1px solid #E5E7EB;text-align:right;">${_esc(e.amount)}</td></tr>`).join("") || `<tr><td colspan="2" style="padding:6px;color:#6B7280;">—</td></tr>`;
      const dedRows = (p.deductions || []).map(d => `<tr><td style="padding:6px;border-bottom:1px solid #E5E7EB;">${_esc(d.label)}</td><td style="padding:6px;border-bottom:1px solid #E5E7EB;text-align:right;">${_esc(d.amount)}</td></tr>`).join("") || `<tr><td colspan="2" style="padding:6px;color:#6B7280;">—</td></tr>`;
      const modal = document.createElement("div");
      modal.id = "msv2PayslipModal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
      modal.innerHTML = `<div style="background:#fff;border-radius:10px;max-width:520px;width:100%;padding:20px;box-shadow:0 20px 40px rgba(0,0,0,0.2);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><h3 style="margin:0;font-size:15px;">Payslip ${_esc(p.id)}</h3><button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('msv2PayslipModal')?.remove()">Close</button></div><p style="font-size:12px;color:#6B7280;margin:0 0 12px;">Employee: <strong>${_esc(p.staffName || p.staffId)}</strong> (${_esc(p.staffId)}) &bull; Period: <strong>${_esc(p.periodLabel || p.period || "—")}</strong> &bull; Status: <strong>${_esc(p.status)}</strong></p><h4 style="margin:8px 0 4px;font-size:12.5px;">Earnings</h4><table style="width:100%;border-collapse:collapse;font-size:12px;">${earnRows}</table><h4 style="margin:12px 0 4px;font-size:12.5px;">Deductions</h4><table style="width:100%;border-collapse:collapse;font-size:12px;">${dedRows}</table><div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;"><strong>Net Pay: ${_esc(p.netPay != null ? p.netPay : "—")}</strong><button type="button" class="btn btn-primary btn-sm" onclick="MedoraSettingsV2.downloadPayslip('${_esc(p.id)}')">Download / Print</button></div></div>`;
      document.body.appendChild(modal);
    },

    downloadPayslip(payslipId) {
      const linkedId = this._state.linkedStaffId;
      const p = global.MedoraBridge ? global.MedoraBridge.findById("payslips", payslipId) : null;
      const okStatus = p && (p.status === "Finalized" || p.status === "Locked" || p.status === "Paid");
      if (!p || !linkedId || p.staffId !== linkedId || !okStatus) {
        alert("Access denied: finalized payslip not found for your linked HR employee ID.");
        return;
      }
      if (global.PdfExport && typeof global.PdfExport.downloadPdf === "function") {
        const docSpec = {
          facilityName: "Medora Hospital",
          title: `Payslip ${p.id}`,
          subtitle: `Payroll Period: ${p.periodLabel || p.period || "—"} | Status: ${p.status}`,
          metaPairs: [
            ["Employee", p.staffName || p.staffId],
            ["Employee ID", p.staffId],
            ["Period", p.periodLabel || p.period || "—"],
            ["Status", p.status]
          ],
          sections: [
            {
              heading: "Earnings",
              columns: [{ label: "Description", width: 340 }, { label: "Amount", width: 160 }],
              rows: (p.earnings || []).map(e => [String(e.label), String(e.amount)])
            },
            {
              heading: "Deductions",
              columns: [{ label: "Description", width: 340 }, { label: "Amount", width: 160 }],
              rows: (p.deductions || []).map(d => [String(d.label), String(d.amount)])
            },
            {
              heading: "Net Summary",
              columns: [{ label: "Item", width: 340 }, { label: "Amount", width: 160 }],
              rows: [["Net Pay", String(p.netPay != null ? p.netPay : "—")]]
            }
          ],
          footerLines: ["Synthetic demo payslip — Medora Hospital Management System."]
        };
        global.PdfExport.downloadPdf(docSpec, `Payslip_${p.id}.pdf`);
        return;
      }
      const earnRows = (p.earnings || []).map(e => `<tr><td>${_esc(e.label)}</td><td style="text-align:right;">${_esc(e.amount)}</td></tr>`).join("");
      const dedRows = (p.deductions || []).map(d => `<tr><td>${_esc(d.label)}</td><td style="text-align:right;">${_esc(d.amount)}</td></tr>`).join("");
      const html = `<html><head><title>Payslip ${_esc(p.id)}</title><style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#111827;}table{width:100%;border-collapse:collapse;margin:12px 0;}th,td{border:1px solid #E5E7EB;padding:8px;font-size:12px;}</style></head><body><h2>Medora Hospital — Payslip ${_esc(p.id)}</h2><p><strong>Employee:</strong> ${_esc(p.staffName || p.staffId)} (${_esc(p.staffId)})<br><strong>Period:</strong> ${_esc(p.periodLabel || p.period || "—")}<br><strong>Status:</strong> ${_esc(p.status)}</p><h3>Earnings</h3><table>${earnRows}</table><h3>Deductions</h3><table>${dedRows}</table><h3>Net Pay: ${_esc(p.netPay != null ? p.netPay : "—")}</h3></body></html>`;
      const w = window.open("", "_blank");
      if (w) { w.document.write(html); w.document.close(); w.print(); }
    },

    savePrefs() {
      const prefs = {
        emailAlerts: !!document.getElementById("msv2Email")?.checked,
        inAppAlerts: !!document.getElementById("msv2InApp")?.checked,
        shiftReminders: !!document.getElementById("msv2Shift")?.checked,
        compactTables: !!document.getElementById("msv2Compact")?.checked
      };
      _savePrefs(this._state.user.employeeId, prefs);
      const msg = document.getElementById("msv2PrefsMsg");
      if (msg) msg.textContent = "Preferences saved.";
    },

    submitLeave(e) {
      e.preventDefault();
      if (!global.MedoraBridge) return;
      const u = this._state.user;
      const linkedId = this._state.linkedStaffId;
      if (!linkedId) {
        alert("Cannot submit leave: this portal account is not linked to an HR employee ID.");
        return;
      }
      const leaveType = document.getElementById("msv2LeaveType")?.value || "Annual Leave";
      const startDate = document.getElementById("msv2LeaveStart")?.value || "";
      const endDate = document.getElementById("msv2LeaveEnd")?.value || "";
      const reason = (document.getElementById("msv2LeaveReason")?.value || "").trim();
      if (!startDate || !endDate || endDate < startDate) {
        alert("Please select a valid date range (end date cannot be before start date).");
        return;
      }
      const existing = global.MedoraBridge.list("leaveRequests");
      const dup = existing.find(l => l.staffId === linkedId && l.leaveType === leaveType && l.startDate === startDate && l.endDate === endDate && l.status === "Pending");
      if (dup) {
        alert(`A pending ${leaveType} request already exists for ${startDate} to ${endDate} (${dup.id}).`);
        return;
      }
      const rec = {
        id: "LV-" + linkedId.replace(/[^A-Za-z0-9]/g, "") + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 5).toUpperCase(),
        staffId: linkedId,
        staffName: u.name,
        department: u.department,
        leaveType,
        startDate,
        endDate,
        reason,
        status: "Pending",
        origin: this._state.portal
      };
      const saved = global.MedoraBridge.upsert("leaveRequests", rec, this._state.portal);
      if (!saved) {
        alert("Failed to save leave request. Storage may be unavailable — please retry.");
        return;
      }
      global.MedoraBridge.notify({ title: `New Leave Request: ${rec.staffName} (${rec.id})`, targetPortal: "hr-payroll", staffId: rec.staffId, recordId: rec.id, sourcePortal: this._state.portal });
      this.switchTab("leave");
    }
  };

  global.MedoraSettingsV2 = MedoraSettingsV2;
})(window);
