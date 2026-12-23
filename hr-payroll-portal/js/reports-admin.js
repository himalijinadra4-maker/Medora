/**
 * REPORTS-ADMIN.JS
 * Module 10 (HR-P1-010): Payroll Summary, Attendance, Licence Compliance & Roster Conflict Reports
 * Shared Utilities: Settings (Profile, Audit Log, Preferences) & Help & Support
 */

const ReportsAdminModule = {
  reportState: {
    type: "payroll", // payroll | attendance | licence | roster
    department: "All",
    employeeId: "All",
    status: "All",
    fromDate: "2026-11-01",
    toDate: "2026-12-31"
  },
  settingsTab: "profile",

  // =========================================================================
  // MODULE 10: REPORTS
  // =========================================================================
  renderReportsPage(container, params = {}) {
    if (params.type) this.reportState.type = params.type;
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const facilityStaff = db.staffRecords.filter(s => s.facility === facility);

    const reportData = this.buildReportData(facility);

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>HR &amp; Payroll Reports</h1>
          <div class="hr-page-meta">
            <span>Live DataStore Reports</span>
            <span>&bull;</span>
            <span>${DataStore.escapeHtml(facility)}</span>
          </div>
        </div>
        <div class="hr-actions-row no-print">
          <button type="button" class="btn btn-secondary" onclick="window.print()">
            <i data-lucide="printer" style="width:15px;height:15px;"></i>
            <span>Print</span>
          </button>
          <button type="button" class="btn btn-secondary" onclick="ReportsAdminModule.exportCsv()">
            <i data-lucide="download" style="width:15px;height:15px;"></i>
            <span>Export CSV</span>
          </button>
          <button type="button" class="btn btn-secondary" onclick="ReportsAdminModule.exportExcel()">
            <i data-lucide="file-spreadsheet" style="width:15px;height:15px;"></i>
            <span>Export Excel (.xlsx)</span>
          </button>
          <button type="button" class="btn btn-primary" onclick="ReportsAdminModule.exportPdf()">
            <i data-lucide="file-down" style="width:15px;height:15px;"></i>
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-filter-bar no-print">
          <select class="form-control" onchange="ReportsAdminModule.reportState.type=this.value; ReportsAdminModule.reportState.status='All'; Navigation.refresh();">
            <option value="payroll" ${this.reportState.type === 'payroll' ? 'selected' : ''}>1. Payroll Summary</option>
            <option value="attendance" ${this.reportState.type === 'attendance' ? 'selected' : ''}>2. Attendance Report</option>
            <option value="licence" ${this.reportState.type === 'licence' ? 'selected' : ''}>3. Licence Compliance Report</option>
            <option value="roster" ${this.reportState.type === 'roster' ? 'selected' : ''}>4. Roster Conflict Report</option>
            <option value="headcount" ${this.reportState.type === 'headcount' ? 'selected' : ''}>5. Employee Headcount Report</option>
            <option value="recruitment" ${this.reportState.type === 'recruitment' ? 'selected' : ''}>6. Recruitment Summary Report</option>
          </select>

          <select class="form-control" onchange="ReportsAdminModule.reportState.department=this.value; Navigation.refresh();">
            <option value="All">All Departments</option>
            ${db.departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${this.reportState.department === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
          </select>

          <select class="form-control" onchange="ReportsAdminModule.reportState.employeeId=this.value; Navigation.refresh();">
            <option value="All">All Employees</option>
            ${facilityStaff.map(s => `<option value="${s.id}" ${this.reportState.employeeId === s.id ? 'selected' : ''}>${DataStore.escapeHtml(s.fullName)}</option>`).join("")}
          </select>

          <input type="date" class="form-control" value="${this.reportState.fromDate}" onchange="ReportsAdminModule.reportState.fromDate=this.value; Navigation.refresh();">
          <input type="date" class="form-control" value="${this.reportState.toDate}" onchange="ReportsAdminModule.reportState.toDate=this.value; Navigation.refresh();">
        </div>

        <div class="hr-card-header">
          <h3 class="hr-card-title">${DataStore.escapeHtml(reportData.title)}</h3>
          <span class="hr-badge hr-badge-neutral">${reportData.rows.length} record(s)</span>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>${reportData.columns.map(c => `<th>${DataStore.escapeHtml(c)}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${reportData.rows.length === 0 ? `
                <tr><td colspan="${reportData.columns.length}" class="text-center" style="padding:24px; color:#6B7280;">No matching records for the applied filters.</td></tr>
              ` : reportData.rows.map(r => `
                <tr>${r.map(cell => `<td>${DataStore.escapeHtml(cell)}</td>`).join("")}</tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  buildReportData(facility) {
    const db = DataStore.get();
    const deptFilter = this.reportState.department;
    const empFilter = this.reportState.employeeId;

    if (this.reportState.type === "payroll") {
      const runs = db.payrollRuns.filter(r => r.facility === facility);
      return {
        title: "Payroll Summary Report",
        columns: ["Payroll Period", "Run ID", "Employees", "Mode", "Total Earnings (Gross)", "Total Deductions", "Total Net Pay", "Status"],
        rows: runs.map(r => [
          r.periodLabel,
          r.id,
          String(r.employeeCount),
          r.mode,
          DataStore.formatGHS(r.totalGross),
          DataStore.formatGHS(r.totalDeductions),
          DataStore.formatGHS(r.totalNet),
          r.status
        ])
      };
    }

    if (this.reportState.type === "attendance") {
      const staff = db.staffRecords.filter(s =>
        s.facility === facility &&
        (deptFilter === "All" || s.department === deptFilter) &&
        (empFilter === "All" || s.id === empFilter)
      );
      return {
        title: "Attendance Report",
        columns: ["Employee", "Department", "Scheduled Shifts", "Attendance Records", "Approved Working Hours", "Exceptions", "Absences"],
        rows: staff.map(s => {
          const shifts = db.rosters.filter(r => r.staffId === s.id).length;
          const att = db.attendanceRecords.filter(a => a.staffId === s.id);
          const approvedHrs = att.filter(a => a.verificationStatus === "Verified").reduce((sum, a) => sum + (Number(a.workingHours) || 0), 0);
          const exc = db.attendanceExceptions.filter(e => e.staffId === s.id && e.status === "Open").length;
          const absences = Math.max(0, shifts - att.length);
          return [
            s.fullName,
            s.department,
            String(shifts),
            String(att.length),
            `${approvedHrs.toFixed(2)}h`,
            String(exc),
            String(absences)
          ];
        })
      };
    }

    if (this.reportState.type === "licence") {
      const staff = db.staffRecords.filter(s =>
        s.facility === facility &&
        (deptFilter === "All" || s.department === deptFilter) &&
        (empFilter === "All" || s.id === empFilter)
      );
      return {
        title: "Licence Compliance Report",
        columns: ["Employee", "Professional Licence", "Regulatory Deadline", "Licence Status", "CPD Status", "Council Verification", "Outstanding Actions"],
        rows: staff.map(s => {
          const lic = db.licences.find(l => l.staffId === s.id);
          if (!lic) return [s.fullName, "Not Linked", "—", "Unlinked", "—", "—", "Link Licence"];
          const st = DataStore.computeLicenceStatus(lic);
          const outCpd = Math.max(0, lic.cpdRequired - lic.cpdCouncilConfirmed);
          const action = st === "Expired" ? "Immediate Renewal Required" : (outCpd > 0 ? `Complete ${outCpd} CPD Credits` : "Compliant");
          return [
            s.fullName,
            `${lic.licenceNumber} (${lic.regulator})`,
            lic.actualRegulatoryDeadline,
            st,
            `${lic.cpdCouncilConfirmed}/${lic.cpdRequired} Confirmed`,
            lic.syncStatus,
            action
          ];
        })
      };
    }

    if (this.reportState.type === "headcount") {
      const staff = db.staffRecords.filter(s =>
        s.facility === facility &&
        (deptFilter === "All" || s.department === deptFilter) &&
        (empFilter === "All" || s.id === empFilter)
      );
      return {
        title: "Employee Headcount Report",
        columns: ["Employee ID", "Name", "Department", "Designation", "Employment Type", "Contract End", "Status"],
        rows: staff.map(s => [
          s.id,
          s.fullName,
          s.department,
          s.designation,
          s.contractType,
          s.contractEnd || "Permanent",
          s.status
        ])
      };
    }

    if (this.reportState.type === "recruitment") {
      const jobs = (db.recruitmentJobs || []).filter(j => j.facility === facility && (deptFilter === "All" || j.department === deptFilter));
      const candidates = db.candidates || [];
      return {
        title: "Recruitment Summary Report",
        columns: ["Job ID", "Job Title", "Department", "Vacancies", "Candidates", "Shortlisted/Hired", "Approval Status"],
        rows: jobs.map(j => {
          const jCands = candidates.filter(c => c.jobId === j.id);
          const progressed = jCands.filter(c => ["Offer Accepted", "Verification", "Hired"].includes(c.stage)).length;
          return [
            j.id,
            j.title,
            j.department,
            String(j.vacancies),
            String(jCands.length),
            String(progressed),
            j.approvalStatus
          ];
        })
      };
    }

    // Roster Conflict Report
    const conflicts = DataStore.detectRosterConflicts(db.rosters, facility).filter(c =>
      (deptFilter === "All" || c.department === deptFilter) &&
      (empFilter === "All" || c.staffId === empFilter)
    );
    return {
      title: "Roster Conflict Report",
      columns: ["Department", "Employee", "Scheduled Shift", "Conflict Type", "Constraint Violated", "Severity", "Resolution Status"],
      rows: conflicts.map(c => [
        c.department,
        c.employeeName,
        `${c.date} (${c.shift})`,
        c.conflictType,
        c.constraintViolated,
        c.severity,
        c.resolutionStatus
      ])
    };
  },

  exportCsv() {
    const facility = DataStore.getActiveFacility();
    const data = this.buildReportData(facility);
    const csvLines = [
      data.columns.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","),
      ...data.rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medora_${this.reportState.type}_report_${DataStore.TODAY}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    App.showToast("CSV Exported", `${data.title} exported as CSV.`, "success");
  },

  _xmlEsc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  },

  _buildXlsxBinary(sheetName, columns, rows) {
    const colLetter = (idx) => {
      let s = "";
      let n = idx + 1;
      while (n > 0) {
        const rem = (n - 1) % 26;
        s = String.fromCharCode(65 + rem) + s;
        n = Math.floor((n - 1) / 26);
      }
      return s;
    };
    const allRows = [columns, ...rows];
    const sheetRowsXml = allRows.map((r, rIdx) => {
      const cells = r.map((cell, cIdx) => {
        const ref = `${colLetter(cIdx)}${rIdx + 1}`;
        const raw = String(cell == null ? "" : cell);
        if (rIdx > 0 && /^-?\d+(\.\d+)?$/.test(raw.trim())) {
          return `<c r="${ref}"><v>${raw.trim()}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"${rIdx === 0 ? ' s="1"' : ""}><is><t>${this._xmlEsc(raw)}</t></is></c>`;
      }).join("");
      return `<row r="${rIdx + 1}">${cells}</row>`;
    }).join("");

    const files = [
      {
        name: "[Content_Types].xml",
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
          `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
          `<Default Extension="xml" ContentType="application/xml"/>` +
          `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
          `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
          `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
          `</Types>`
      },
      {
        name: "_rels/.rels",
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
          `</Relationships>`
      },
      {
        name: "xl/workbook.xml",
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
          `<sheets><sheet name="${this._xmlEsc(sheetName.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets>` +
          `</workbook>`
      },
      {
        name: "xl/_rels/workbook.xml.rels",
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
          `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
          `</Relationships>`
      },
      {
        name: "xl/styles.xml",
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
          `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
          `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
          `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
          `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
          `<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>` +
          `</styleSheet>`
      },
      {
        name: "xl/worksheets/sheet1.xml",
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
          `<sheetData>${sheetRowsXml}</sheetData>` +
          `</worksheet>`
      }
    ];

    const crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[i] = c >>> 0;
    }
    const crc32 = (bytes) => {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    };

    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach((f) => {
      const nameBytes = enc.encode(f.name);
      const bodyBytes = enc.encode(f.data);
      const crc = crc32(bodyBytes);

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5421, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, bodyBytes.length, true);
      lv.setUint32(22, bodyBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, bodyBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, bodyBytes.length, true);
      cv.setUint32(24, bodyBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + bodyBytes.length;
    });

    const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
  },

  exportExcel() {
    const facility = DataStore.getActiveFacility();
    const data = this.buildReportData(facility);
    const blob = this._buildXlsxBinary(data.title, data.columns, data.rows);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medora_${this.reportState.type}_report_${DataStore.TODAY}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    App.showToast("Excel (.xlsx) Exported", `${data.title} exported as genuine OOXML workbook.`, "success");
    return blob;
  },

  saveSchedulingPolicy(e) {
    e.preventDefault();
    const db = DataStore.get();
    if (!db.schedulingConstraints) db.schedulingConstraints = { tier1Hard: {}, tier2BestPractice: {}, tier3Preferences: [] };
    db.schedulingConstraints.tier1Hard.maxWeeklyHours = Number(document.getElementById("spMaxHrs")?.value) || 48;
    db.schedulingConstraints.tier1Hard.minRestHoursBetweenShifts = Number(document.getElementById("spMinRest")?.value) || 11;
    db.schedulingConstraints.tier1Hard.requireValidLicence = Boolean(document.getElementById("spReqLic")?.checked);
    db.schedulingConstraints.tier1Hard.preventOverlappingShifts = Boolean(document.getElementById("spNoOverlap")?.checked);
    db.schedulingConstraints.tier2BestPractice.minStaffPerShift = Number(document.getElementById("spMinStaff")?.value) || 2;
    db.schedulingConstraints.tier2BestPractice.maxConsecutiveShifts = Number(document.getElementById("spMaxConsec")?.value) || 5;
    DataStore.save();
    DataStore.logAudit("Settings", "Updated Scheduling Policy", "Saved rostering hour limits, rest rules & licence enforcement under HR & Payroll Defaults");
    App.showToast("Scheduling Policy Saved", "Updated rostering rules applied across departments.", "success");
    Navigation.refresh();
  },

  exportPdf() {
    const facility = DataStore.getActiveFacility();
    const data = this.buildReportData(facility);
    if (!window.PdfExport) return;
    PdfExport.downloadPdf({
      facilityName: `Medora HR & Payroll - ${facility}`,
      subtitle: data.title,
      metaPairs: [
        ["Generated On", DataStore.TODAY],
        ["Facility", facility],
        ["Record Count", String(data.rows.length)]
      ],
      sections: [
        {
          heading: data.title,
          columns: data.columns.map(c => ({ label: c, w: 1 })),
          rows: data.rows
        }
      ],
      footerLines: ["Generated from live Medora HR & Payroll Prototype DataStore."]
    }, `medora_${this.reportState.type}_report.pdf`);
    App.showToast("PDF Downloaded", `${data.title} downloaded as PDF.`, "success");
  },

  // =========================================================================
  // SHARED UTILITIES: SETTINGS & HELP
  // =========================================================================
  renderSettingsPage(container, params = {}) {
    if (params.tab) this.settingsTab = params.tab;
    const validTabs = ["profile", "notifications", "security", "preferences", "audit"];
    if (!validTabs.includes(this.settingsTab)) this.settingsTab = "profile";

    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const initials = (user.name || "HR").split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();

    const navItems = [
      { id: "profile", label: "Profile & Credentials", icon: "user" },
      { id: "notifications", label: "Account & Notifications", icon: "bell" },
      { id: "security", label: "Security & Authentication", icon: "shield-check" },
      { id: "preferences", label: "HR & Payroll Defaults", icon: "sliders-horizontal" },
      { id: "audit", label: "Audit & Activity Trail", icon: "history" }
    ];

    let panelHtml = "";
    if (this.settingsTab === "profile") {
      panelHtml = `
        <form onsubmit="ReportsAdminModule.saveSettingsProfile(event)">
          <div class="settings-v2-panel-header">
            <div>
              <h2 class="settings-v2-panel-title">HR Administrator Profile &amp; Credentials</h2>
              <p class="settings-v2-panel-sub">Institutional HR &amp; payroll administrator identity, contact details and scope</p>
            </div>
            <button type="submit" class="settings-v2-save-btn">Save Profile</button>
          </div>
          <div class="settings-v2-form-grid">
            <div class="settings-v2-field">
              <label>Full Legal Name</label>
              <input type="text" id="spName" value="${DataStore.escapeHtml(user.name)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Employee / Staff ID</label>
              <input type="text" value="${DataStore.escapeHtml(user.id)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Institutional Email</label>
              <input type="email" id="spEmail" value="${DataStore.escapeHtml(user.email)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Assigned Facility</label>
              <input type="text" value="${DataStore.escapeHtml(facility)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Primary Role</label>
              <input type="text" id="spRole" value="${DataStore.escapeHtml(user.role)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Department</label>
              <input type="text" id="spDept" value="${DataStore.escapeHtml(user.department)}" required>
            </div>
          </div>
        </form>
      `;
    } else if (this.settingsTab === "notifications") {
      const rem = db.reminderSchedule || {};
      panelHtml = `
        <form onsubmit="ReportsAdminModule.saveSettingsNotifications(event)">
          <div class="settings-v2-panel-header">
            <div>
              <h2 class="settings-v2-panel-title">Account &amp; Notification Preferences</h2>
              <p class="settings-v2-panel-sub">Manage licence compliance reminders, leave alerts, and payroll deadline notices</p>
            </div>
            <button type="submit" class="settings-v2-save-btn">Save Preferences</button>
          </div>
          <div class="settings-v2-toggle-card">
            <div>
              <h4>90 / 60 / 30 / 7-Day Licence Renewal Reminders</h4>
              <p>Highlight upcoming regulatory licence deadlines in Dashboard and Notifications.</p>
            </div>
            <input type="checkbox" id="snRem" ${rem.days30 ? "checked" : ""}>
          </div>
          <div class="settings-v2-toggle-card">
            <div>
              <h4>In-App Compliance &amp; Leave Alerts</h4>
              <p>Show badge counters and alert notifications for pending leave approvals and attendance exceptions.</p>
            </div>
            <input type="checkbox" id="snInApp" ${rem.inAppNotify !== false ? "checked" : ""}>
          </div>
          <div class="settings-v2-toggle-card">
            <div>
              <h4>Simulated Email Dispatch</h4>
              <p>Log simulated email reminder notifications for expiring credentials (prototype only).</p>
            </div>
            <input type="checkbox" id="snEmail" ${rem.emailNotify !== false ? "checked" : ""}>
          </div>
        </form>
      `;
    } else if (this.settingsTab === "security") {
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Security &amp; Authentication</h2>
            <p class="settings-v2-panel-sub">Administrator credential protection, prototype OTP/MFA enforcement, and password update</p>
          </div>
        </div>
        <div class="settings-v2-toggle-card" style="margin-bottom:20px;">
          <div>
            <h4>Prototype Two-Factor Authentication (OTP / MFA)</h4>
            <p>Two-step verification before entering the HR &amp; Payroll workspace (simulated prototype security).</p>
          </div>
          <span class="hr-badge ${user.mfaRequired ? 'hr-badge-green' : 'hr-badge-amber'}">${user.mfaRequired ? "2FA Enabled" : "2FA Optional"}</span>
        </div>
        <form onsubmit="ReportsAdminModule.changePasswordInline(event)" style="border:1px solid #E5E7EB; border-radius:10px; padding:18px 20px;">
          <h4 style="font-size:14px; font-weight:700; margin-bottom:14px;">Change Account Password</h4>
          <div class="settings-v2-field" style="margin-bottom:12px;">
            <label>Current Password</label>
            <input type="password" id="secCurPwd" required>
          </div>
          <div class="settings-v2-field" style="margin-bottom:14px;">
            <label>New Administrator Password</label>
            <input type="password" id="secNewPwd" minlength="6" placeholder="Min. 6 characters" required>
          </div>
          <button type="submit" class="btn btn-secondary">Update Password</button>
        </form>
      `;
    } else if (this.settingsTab === "preferences") {
      const sc = db.schedulingConstraints || { tier1Hard: {}, tier2BestPractice: {} };
      const t1 = sc.tier1Hard || {};
      const t2 = sc.tier2BestPractice || {};
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">HR, Payroll &amp; Scheduling Policy Defaults</h2>
            <p class="settings-v2-panel-sub">Default currency, payroll mode, plain-English scheduling rules, and prototype controls</p>
          </div>
        </div>
        <div class="settings-v2-form-grid" style="margin-bottom:18px;">
          <div class="settings-v2-field"><label>Default Currency</label><input type="text" value="${DataStore.escapeHtml(db.settings.defaultCurrency)}" readonly></div>
          <div class="settings-v2-field"><label>Default Payroll Mode</label><input type="text" value="${DataStore.escapeHtml(db.settings.defaultPayrollMode)}" readonly></div>
          <div class="settings-v2-field"><label>Hide Salary in Global Search</label><input type="text" value="${db.settings.hideSalaryInGlobalSearch ? 'Enabled (Protected)' : 'Disabled'}" readonly></div>
          <div class="settings-v2-field"><label>Storage Namespace</label><input type="text" class="font-mono" value="${DataStore.STORAGE_KEY}" readonly></div>
        </div>
        <form onsubmit="ReportsAdminModule.saveSchedulingPolicy(event)" style="border:1px solid #E5E7EB; border-radius:10px; padding:16px 18px; margin-bottom:18px; background:#F9FAFB;">
          <h4 style="font-size:14px; font-weight:700; margin-bottom:10px;">Scheduling Policy (Rostering Limits)</h4>
          <div class="settings-v2-form-grid" style="margin-bottom:12px;">
            <div class="settings-v2-field"><label>Max Weekly Hours per Employee</label><input type="number" id="spMaxHrs" min="8" max="80" value="${t1.maxWeeklyHours || 48}"></div>
            <div class="settings-v2-field"><label>Min Rest Between Shifts (Hours)</label><input type="number" id="spMinRest" min="4" max="24" value="${t1.minRestHoursBetweenShifts || 11}"></div>
            <div class="settings-v2-field"><label>Minimum Staff Coverage per Shift</label><input type="number" id="spMinStaff" min="1" max="50" value="${t2.minStaffPerShift || 2}"></div>
            <div class="settings-v2-field"><label>Max Consecutive Working Shifts</label><input type="number" id="spMaxConsec" min="1" max="14" value="${t2.maxConsecutiveShifts || 5}"></div>
          </div>
          <div style="display:flex; gap:16px; flex-wrap:wrap; margin-bottom:12px; font-size:12.5px;">
            <label style="display:flex; gap:6px; align-items:center;"><input type="checkbox" id="spReqLic" ${t1.requireValidLicence !== false ? 'checked' : ''}> Block scheduling when professional licence is expired</label>
            <label style="display:flex; gap:6px; align-items:center;"><input type="checkbox" id="spNoOverlap" ${t1.preventOverlappingShifts !== false ? 'checked' : ''}> Block overlapping shift assignments</label>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Save Scheduling Policy</button>
        </form>
        <button type="button" class="btn btn-secondary" style="color:#DC2626;" onclick="if(confirm('Reset all HR & Payroll prototype data to initial demo seed?')){ DataStore.resetDemoData(); Navigation.refresh(); App.showToast('Demo Data Reset', 'Restored initial HR & Payroll dataset.', 'info'); }">
          Reset Prototype Demo Data
        </button>
      `;
    } else {
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Audit &amp; Activity Trail</h2>
            <p class="settings-v2-panel-sub">Chronological log of HR, credential, attendance, leave, and payroll actions</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Timestamp</th><th>Actor</th><th>Category</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              ${db.auditLogs.map(a => `
                <tr>
                  <td class="font-mono">${DataStore.escapeHtml(a.timestamp)}</td>
                  <td>${DataStore.escapeHtml(a.actor)}</td>
                  <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(a.category)}</span></td>
                  <td><strong>${DataStore.escapeHtml(a.action)}</strong></td>
                  <td>${DataStore.escapeHtml(a.details)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="hr-page-header" style="margin-bottom:16px;">
        <div class="hr-page-title-wrap">
          <h1>Settings &amp; Preferences</h1>
          <div class="hr-page-meta"><span>Administrator Credentials, Security Configurations, Portal Defaults &amp; System Audit Log</span></div>
        </div>
      </div>

      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">
            ${user.photo ? `<img src="${user.photo}" alt="${DataStore.escapeHtml(user.name)}">` : DataStore.escapeHtml(initials)}
          </div>
          <div style="min-width:0;">
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${DataStore.escapeHtml(user.name)}</span>
              <span class="settings-v2-badge-green">Active &amp; Verified</span>
            </div>
            <div class="settings-v2-meta">
              ${DataStore.escapeHtml(user.role)} &bull; <strong>${DataStore.escapeHtml(user.id)}</strong><br>
              Active Facility: <strong>${DataStore.escapeHtml(facility)}</strong> &bull; Department of <strong>${DataStore.escapeHtml(user.department)}</strong>
            </div>
          </div>
        </div>
        <div>
          <input type="file" id="hrPhotoUpload" accept="image/*" class="hidden" onchange="ReportsAdminModule.handlePhotoUpload(event)">
          <button type="button" class="settings-v2-upload-btn" onclick="document.getElementById('hrPhotoUpload').click()">Update Photo</button>
        </div>
      </div>

      <div class="settings-v2-grid">
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">SETTINGS &amp; GOVERNANCE</div>
          ${navItems.map(item => `
            <button type="button" class="settings-v2-nav-item ${this.settingsTab === item.id ? 'active' : ''}" onclick="Navigation.navigateTo('settings', { tab: '${item.id}' })">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${DataStore.escapeHtml(item.label)}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `).join("")}
          <div class="settings-v2-nav-divider"></div>
          <button type="button" class="settings-v2-logout" onclick="Auth.logout()">
            <i data-lucide="log-out"></i>
            <span>Sign Out of MEDORA</span>
          </button>
        </aside>

        <section class="settings-v2-panel">${panelHtml}</section>
      </div>
    `;
  },

  saveSettingsProfile(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    user.name = document.getElementById("spName").value.trim();
    user.email = document.getElementById("spEmail").value.trim();
    user.role = document.getElementById("spRole").value.trim();
    user.department = document.getElementById("spDept").value.trim();
    DataStore.save();
    DataStore.logAudit("Settings", "Updated Profile", `Updated profile for ${user.id}`);
    App.updateHeaderProfile();
    App.showToast("Profile Saved", "Administrator profile updated.", "success");
    Navigation.refresh();
  },

  saveSettingsNotifications(e) {
    e.preventDefault();
    const rem = DataStore.get().reminderSchedule;
    const on = document.getElementById("snRem").checked;
    rem.days90 = on; rem.days60 = on; rem.days30 = on; rem.days7 = on;
    rem.inAppNotify = document.getElementById("snInApp").checked;
    rem.emailNotify = document.getElementById("snEmail").checked;
    DataStore.save();
    App.showToast("Preferences Saved", "Notification preferences updated.", "success");
  },

  changePasswordInline(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const cur = document.getElementById("secCurPwd").value;
    const nw = document.getElementById("secNewPwd").value;
    if (cur !== user.demoPass) {
      App.showToast("Incorrect Password", "Current password does not match.", "error");
      return;
    }
    user.demoPass = nw;
    DataStore.save();
    DataStore.logAudit("Authentication", "Password Changed", `Updated prototype password for ${user.id}`);
    App.showToast("Password Updated", "Prototype password updated.", "success");
    e.target.reset();
  },

  handlePhotoUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file || file.size > 512 * 1024) {
      App.showToast("Photo Limit", "Please choose an image under 512 KB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const user = Auth.getCurrentUser();
      user.photo = reader.result;
      DataStore.save();
      App.updateHeaderProfile();
      Navigation.refresh();
    };
    reader.readAsDataURL(file);
  },

  renderHelpPage(container) {
    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Help &amp; Support</h1>
          <div class="hr-page-meta"><span>Medora HR &amp; Payroll Administrator Quick Guide</span></div>
        </div>
      </div>
      <div class="hr-two-col">
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Connected End-to-End Workflows</h3></div>
          <ul style="margin-left:18px; display:flex; flex-direction:column; gap:8px; font-size:13px; color:#374151;">
            <li><strong>Staff Setup:</strong> Extend an existing Medora Professional Identity → Employment &amp; Contract → Compensation → Documents.</li>
            <li><strong>Licence Compliance:</strong> Track actual regulatory deadlines separately from nominal expiry dates and sync simulated Pharmacy Council CPD credits.</li>
            <li><strong>Workforce Rostering:</strong> Tier 1 regulatory hard constraints block publishing when conflicts exist; On-Call schedules link to simulated Heartbeat escalation.</li>
            <li><strong>Leave &amp; Roster Sync:</strong> Approving leave updates balances and flags overlapping shifts without silently deleting them.</li>
            <li><strong>Payroll:</strong> Manual Entry is the default mode; Technology-Integrated Mode uses only verified attendance and eligible consultations.</li>
          </ul>
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Prototype Integrity Notice</h3></div>
          <p style="margin-bottom:10px;">This desktop web application is a client-side prototype using LocalStorage and SessionStorage.</p>
          <p>Authentication, Pharmacy Council CPD sync, GPS/Biometric feeds, Heartbeat escalation, and demo tax/SSNIT deduction rules are simulated for demonstration and are not production-certified.</p>
        </div>
      </div>
    `;
  }
};

window.ReportsAdminModule = ReportsAdminModule;
