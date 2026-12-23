/**
 * REPORTS-SETTINGS-HELP.JS — Phase E Modules:
 * - MDIR-P1-010: Regulatory Clinical Reports (Clinical KPI, Patient Safety, Accreditation — Approved Data Only)
 * - MDIR-P1-011: Settings & Help (Profile Settings, Notification Preferences, Help & Simulated Support Tickets)
 */

const ReportsSettingsHelpModule = {
  reportFilters: {
    reportType: "kpi",
    department: "All",
    preliminaryPreview: false
  },

  // =========================================================================
  // MODULE 10 — REGULATORY CLINICAL REPORTS (MDIR-P1-010)
  // =========================================================================
  renderReportsPage(container, params = {}) {
    const db = DataStore.get();
    if (params.type) this.reportFilters.reportType = params.type;
    const f = this.reportFilters;
    const departments = ["All", ...db.departments.map(d => d.name)];
    const dataset = DataStore.generateRegulatoryReportDataset(f.reportType, f);

    container.innerHTML = `
      <div class="hr-page-header no-print">
        <div>
          <h1 class="hr-page-title">Reports</h1>
          <p class="hr-page-subtitle">Clinical KPI, Patient Safety, and Accreditation Readiness reports generated from approved hospital data</p>
        </div>
        <div class="hr-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">
            <i data-lucide="printer"></i> Print Report
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="ReportsSettingsHelpModule.exportCsv()">
            <i data-lucide="table"></i> Export CSV
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="ReportsSettingsHelpModule.downloadPdf()">
            <i data-lucide="file-down"></i> Download PDF
          </button>
        </div>
      </div>

      <div class="hr-card no-print" style="margin-bottom:16px; padding:14px 16px;">
        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <select class="form-control" style="width:220px;" onchange="ReportsSettingsHelpModule.reportFilters.reportType=this.value; Navigation.refresh();">
              <option value="kpi" ${f.reportType === 'kpi' ? 'selected' : ''}>1. Clinical KPI Report</option>
              <option value="safety" ${f.reportType === 'safety' ? 'selected' : ''}>2. Patient Safety Report</option>
              <option value="accreditation" ${f.reportType === 'accreditation' ? 'selected' : ''}>3. Accreditation Report</option>
            </select>
            <select class="form-control" style="width:185px;" onchange="ReportsSettingsHelpModule.reportFilters.department=this.value; Navigation.refresh();">
              ${departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${f.department === d ? 'selected' : ''}>Department: ${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
            <label style="display:flex; align-items:center; gap:6px; font-size:12.5px; color:#374151; cursor:pointer;">
              <input type="checkbox" ${f.preliminaryPreview ? "checked" : ""} onchange="ReportsSettingsHelpModule.reportFilters.preliminaryPreview=this.checked; Navigation.refresh();">
              <span>Include unapproved items (Preliminary Preview ONLY)</span>
            </label>
          </div>
          <span class="mdir-report-watermark ${dataset.officialApprovedOnly ? 'approved' : 'preview'}">
            <i data-lucide="${dataset.officialApprovedOnly ? 'shield-check' : 'alert-triangle'}" style="width:13px;height:13px;"></i>
            <span>${dataset.officialApprovedOnly ? 'Official Approved Data Only' : 'PRELIMINARY PREVIEW (Includes Unapproved Drafts)'}</span>
          </span>
        </div>
      </div>

      <div class="mdir-report-sheet">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; border-bottom:1px solid #E5E7EB; padding-bottom:14px; margin-bottom:16px; flex-wrap:wrap;">
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; color:#6B7280; text-transform:uppercase;">Medora Clinical Governance Report</div>
            <h2 style="font-size:19px; font-weight:700; color:#111827; margin:4px 0;">${DataStore.escapeHtml(dataset.reportType)}</h2>
            <div style="font-size:12px; color:#4B5563;">
              Facility: ${DataStore.escapeHtml(DataStore.getActiveFacility())} &bull;
              Department Scope: ${DataStore.escapeHtml(f.department)} &bull;
              Period: ${DataStore.escapeHtml(db.meta.reportingPeriod)} &bull;
              Generated: ${DataStore.escapeHtml(DataStore.formatDateTime(DataStore.nowIso()))}
            </div>
          </div>
          <span class="mdir-report-watermark ${dataset.officialApprovedOnly ? 'approved' : 'preview'}">
            ${dataset.officialApprovedOnly ? 'APPROVED DATA ONLY' : 'PRELIMINARY PREVIEW'}
          </span>
        </div>

        ${this.renderReportBodyHtml(f.reportType, dataset)}

        <div style="margin-top:18px; padding-top:12px; border-top:1px solid #E5E7EB; font-size:11.5px; color:#6B7280;">
          Prototype Governance Notice: Generated from local demonstration data. Patient identifiers are omitted or anonymized. This report does not claim external regulatory compliance or formal accreditation status.
        </div>
      </div>
    `;
  },

  renderReportBodyHtml(type, ds) {
    if (type === "kpi") {
      return `
        <div style="font-size:12px; color:#4B5563; margin-bottom:12px;">
          ${ds.officialApprovedOnly ? `Showing ${ds.rows.length} approved clinical KPI records (${ds.excludedCount} unapproved/draft KPI records strictly excluded).` : `Preliminary preview including unapproved/draft metrics.`}
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr><th>Clinical Indicator</th><th>Period</th><th>Department</th><th>Baseline</th><th>Target</th><th>Actual</th><th>Variance</th><th>Review Status</th></tr>
            </thead>
            <tbody>
              ${ds.rows.map(r => `
                <tr>
                  <td style="font-weight:600;">${DataStore.escapeHtml(r.name)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(r.period)}</td>
                  <td>${DataStore.escapeHtml(r.department)}</td>
                  <td class="font-mono">${r.baseline != null ? r.baseline + "%" : "N/A"}</td>
                  <td class="font-mono">${r.target != null ? r.target + "%" : "—"}</td>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(r.computed.actualDisplay)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(r.computed.varianceDisplay)}</td>
                  <td><span class="hr-badge ${r.approvedForReporting ? 'hr-badge-green' : 'hr-badge-amber'}">${DataStore.escapeHtml(r.reviewStatus)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (type === "safety") {
      return `
        <div style="font-size:12px; color:#4B5563; margin-bottom:12px;">
          ${ds.officialApprovedOnly ? `Official approved safety summary (${ds.excludedAuditCount} unapproved preliminary audit excluded).` : `Preliminary preview including unapproved investigations and audits.`}
        </div>
        <h4 style="font-size:13.5px; font-weight:700; margin:12px 0 8px;">1. Reviewed Clinical Incidents &amp; CAPA Status (${ds.incidents.length})</h4>
        <table class="hr-table" style="margin-bottom:16px;">
          <thead><tr><th>Incident ID</th><th>Category</th><th>Department</th><th>Severity</th><th>CAPA Status</th><th>Stage</th></tr></thead>
          <tbody>
            ${ds.incidents.map(i => `
              <tr>
                <td class="font-mono">${DataStore.escapeHtml(i.id)}</td>
                <td>${DataStore.escapeHtml(i.category)}</td>
                <td>${DataStore.escapeHtml(i.department)}</td>
                <td>${DataStore.escapeHtml(i.severity)}</td>
                <td>${DataStore.escapeHtml(i.capa.status)}</td>
                <td>${DataStore.escapeHtml(i.investigationStatus)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <h4 style="font-size:13.5px; font-weight:700; margin:12px 0 8px;">2. Patient Safety Alerts &amp; Escalations (${ds.alerts.length})</h4>
        <table class="hr-table" style="margin-bottom:16px;">
          <thead><tr><th>Alert ID</th><th>Severity</th><th>Department</th><th>Title</th><th>Status</th></tr></thead>
          <tbody>
            ${ds.alerts.map(a => `
              <tr>
                <td class="font-mono">${DataStore.escapeHtml(a.id)}</td>
                <td>${DataStore.escapeHtml(a.severity)}</td>
                <td>${DataStore.escapeHtml(a.department)}</td>
                <td>${DataStore.escapeHtml(a.title)}</td>
                <td>${DataStore.escapeHtml(a.status)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <h4 style="font-size:13.5px; font-weight:700; margin:12px 0 8px;">3. Approved Audit Findings &amp; Follow-up Actions (${ds.audits.length} Audits / ${ds.followUps.length} Follow-ups)</h4>
        <table class="hr-table">
          <thead><tr><th>Follow-up ID</th><th>Audit Ref</th><th>Department</th><th>Owner</th><th>Due Date</th><th>Status</th></tr></thead>
          <tbody>
            ${ds.followUps.map(f => `
              <tr>
                <td class="font-mono">${DataStore.escapeHtml(f.id)}</td>
                <td class="font-mono">${DataStore.escapeHtml(f.auditId)} / ${DataStore.escapeHtml(f.findingId)}</td>
                <td>${DataStore.escapeHtml(f.department)}</td>
                <td>${DataStore.escapeHtml(f.owner)}</td>
                <td class="font-mono">${DataStore.escapeHtml(f.dueDate)}</td>
                <td>${DataStore.escapeHtml(f.status)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // Accreditation Report
    return `
      <div class="mdir-readonly-banner" style="background:#FFFBEB; border-color:#FDE68A; color:#92400E;">
        <i data-lucide="alert-triangle" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Disclaimer: This summary tracks internal readiness evidence only. It does NOT claim accreditation has been granted or regulatory compliance has been established. ${ds.officialApprovedOnly ? `(${ds.excludedDraftPolicies} draft/unapproved policies and ${ds.excludedAudits} unapproved audits excluded.)` : ""}</span>
      </div>

      <h4 style="font-size:13.5px; font-weight:700; margin:12px 0 8px;">Configured Accreditation Criteria &amp; Evidence</h4>
      <table class="hr-table" style="margin-bottom:16px;">
        <thead><tr><th>ID</th><th>Domain</th><th>Criterion</th><th>Evidence Reference</th><th>Review Status</th></tr></thead>
        <tbody>
          ${ds.criteria.map(c => `
            <tr>
              <td class="font-mono">${DataStore.escapeHtml(c.id)}</td>
              <td style="font-weight:600;">${DataStore.escapeHtml(c.domain)}</td>
              <td>${DataStore.escapeHtml(c.criterion)}</td>
              <td style="font-size:12px;">${DataStore.escapeHtml(c.evidenceRef)}</td>
              <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(c.status)}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <h4 style="font-size:13.5px; font-weight:700; margin:12px 0 8px;">Approved &amp; Published Clinical Policies (${ds.policies.length})</h4>
      <table class="hr-table">
        <thead><tr><th>Policy ID</th><th>Title</th><th>Version</th><th>Department</th><th>Status</th></tr></thead>
        <tbody>
          ${ds.policies.map(p => `
            <tr>
              <td class="font-mono">${DataStore.escapeHtml(p.id)}</td>
              <td>${DataStore.escapeHtml(p.title)}</td>
              <td class="font-mono">v${DataStore.escapeHtml(p.currentVersion)}</td>
              <td>${DataStore.escapeHtml(p.department)}</td>
              <td><span class="hr-badge hr-badge-green">${DataStore.escapeHtml(p.status)}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  },

  buildPdfSpec() {
    const f = this.reportFilters;
    const ds = DataStore.generateRegulatoryReportDataset(f.reportType, f);
    const db = DataStore.get();
    const sections = [];

    if (f.reportType === "kpi") {
      sections.push({
        heading: "Approved Clinical KPI Performance",
        columns: [
          { label: "Indicator", w: 3 },
          { label: "Dept", w: 1.4 },
          { label: "Baseline", w: 1 },
          { label: "Target", w: 1 },
          { label: "Actual", w: 1.2 },
          { label: "Status", w: 1.2 }
        ],
        rows: ds.rows.map(r => [r.name, r.department, r.baseline != null ? r.baseline + "%" : "N/A", r.target != null ? r.target + "%" : "-", r.computed.actualDisplay, r.reviewStatus])
      });
    } else if (f.reportType === "safety") {
      sections.push({
        heading: "Reviewed Clinical Incidents & CAPA Status",
        columns: [
          { label: "ID", w: 1.2 },
          { label: "Category", w: 2 },
          { label: "Department", w: 1.4 },
          { label: "Severity", w: 1 },
          { label: "CAPA Status", w: 1.6 }
        ],
        rows: ds.incidents.map(i => [i.id, i.category, i.department, i.severity, i.capa.status])
      });
    } else {
      sections.push({
        heading: "Approved Policies & Accreditation Evidence",
        columns: [
          { label: "Policy ID", w: 1.2 },
          { label: "Title", w: 3 },
          { label: "Ver", w: 0.7 },
          { label: "Department", w: 1.4 },
          { label: "Status", w: 1.2 }
        ],
        rows: ds.policies.map(p => [p.id, p.title, "v" + p.currentVersion, p.department, p.status])
      });
    }

    return {
      facilityName: DataStore.getActiveFacility(),
      subtitle: `${ds.reportType} (${ds.officialApprovedOnly ? "Approved Data Only" : "Preliminary Preview"})`,
      metaPairs: [
        ["Reporting Period", db.meta.reportingPeriod],
        ["Department Scope", f.department],
        ["Generated At", DataStore.formatDateTime(DataStore.nowIso())],
        ["Prepared For", Auth.getCurrentUser() ? `${Auth.getCurrentUser().name} (${Auth.getCurrentUser().id})` : "Medical Director"]
      ],
      sections,
      footerLines: [
        "Medora Medical Director Portal — Prototype Governance Export",
        "Does not establish external regulatory compliance or formal accreditation status."
      ]
    };
  },

  downloadPdf() {
    const spec = this.buildPdfSpec();
    const fname = `medora-mdir-${this.reportFilters.reportType}-report-${DataStore.todayDate()}.pdf`;
    PdfExport.downloadPdf(spec, fname);
    DataStore.logAudit("Regulatory Reports", "Downloaded PDF Report", `Exported ${fname}`);
    App.showToast("PDF Downloaded", `${fname} generated via Medora PDF utility.`, "success");
  },

  exportCsv() {
    const f = this.reportFilters;
    const ds = DataStore.generateRegulatoryReportDataset(f.reportType, f);
    let lines = [];
    if (f.reportType === "kpi") {
      lines.push("ID,Indicator,Department,Period,Baseline,Target,Actual,Variance,Status");
      ds.rows.forEach(r => {
        lines.push(`"${r.id}","${r.name}","${r.department}","${r.period}","${r.baseline ?? "N/A"}","${r.target ?? ""}","${r.computed.actualDisplay}","${r.computed.varianceDisplay}","${r.reviewStatus}"`);
      });
    } else if (f.reportType === "safety") {
      lines.push("IncidentID,Category,Department,Severity,CAPAStatus,Stage");
      ds.incidents.forEach(i => {
        lines.push(`"${i.id}","${i.category}","${i.department}","${i.severity}","${i.capa.status}","${i.investigationStatus}"`);
      });
    } else {
      lines.push("PolicyID,Title,Version,Department,Status");
      ds.policies.forEach(p => {
        lines.push(`"${p.id}","${p.title}","v${p.currentVersion}","${p.department}","${p.status}"`);
      });
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medora-mdir-${f.reportType}-${DataStore.todayDate()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    DataStore.logAudit("Regulatory Reports", "Exported CSV Report", `Exported ${f.reportType} CSV`);
    App.showToast("CSV Exported", "Report data downloaded as CSV.", "success");
  },

  // =========================================================================
  // MODULE 11 — SETTINGS (MDIR-P1-011: Standard Medora Settings v2 Layout)
  // =========================================================================
  settingsTab: "profile",

  renderSettingsPage(container, params = {}) {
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
            name: prof.name || "",
            accountId: prof.employeeId || prof.id || "",
            employeeId: prof.employeeId || prof.id || "",
            role: prof.role || "Medical Director",
            department: prof.department || "",
            email: prof.email || ""
          }, { portal: "medical-director-portal", tab: "attendance" });
        }
      } catch (_e) {}
    }, 0);
    if (params.tab) this.settingsTab = params.tab;
    const validTabs = ["profile", "notifications", "security", "preferences", "audit"];
    if (!validTabs.includes(this.settingsTab)) this.settingsTab = "profile";

    const user = Auth.getCurrentUser();
    if (!user) return;
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const initials = user.avatarInitials || (user.name || "MD").split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();

    const navItems = [
      { id: "profile", label: "Profile & Credentials", icon: "user" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "security", label: "Security & Authentication", icon: "shield-check" },
      { id: "preferences", label: "Governance Defaults", icon: "sliders-horizontal" },
      { id: "audit", label: "Audit & Activity Trail", icon: "history" }
    ];

    let panelHtml = "";
    if (this.settingsTab === "profile") {
      panelHtml = `
        <form onsubmit="ReportsSettingsHelpModule.saveProfile(event)">
          <div class="settings-v2-panel-header">
            <div>
              <h2 class="settings-v2-panel-title">Medical Director Profile &amp; Credentials</h2>
              <p class="settings-v2-panel-sub">Institutional clinical governance identity, medical licence reference, and contact details</p>
            </div>
            <button type="submit" class="settings-v2-save-btn">Save Profile</button>
          </div>
          <div class="settings-v2-form-grid">
            <div class="settings-v2-field">
              <label>Full Legal Name</label>
              <input type="text" id="profName" value="${DataStore.escapeHtml(user.name)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Employee / Staff ID</label>
              <input type="text" value="${DataStore.escapeHtml(user.id)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Designation</label>
              <input type="text" id="profDesignation" value="${DataStore.escapeHtml(user.designation)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Medical Council Licence (Fictional)</label>
              <input type="text" value="${DataStore.escapeHtml(user.licenceNo)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Institutional Email</label>
              <input type="email" id="profEmail" value="${DataStore.escapeHtml(user.email)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Contact Phone</label>
              <input type="text" id="profPhone" value="${DataStore.escapeHtml(user.phone)}" required>
            </div>
            <div class="settings-v2-field">
              <label>Assigned Facility</label>
              <input type="text" value="${DataStore.escapeHtml(facility)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Department</label>
              <input type="text" value="${DataStore.escapeHtml(user.department)}" readonly>
            </div>
          </div>
        </form>
      `;
    } else if (this.settingsTab === "notifications") {
      const prefs = DataStore.getNotificationPrefs(user.id);
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Persisted per active Medical Director account. Critical Patient Safety Alerts and mandatory escalations cannot be disabled.</p>
          </div>
        </div>
        ${db.notificationCategories.map(cat => {
          const checked = !!prefs[cat.key];
          return `
            <div class="settings-v2-toggle-card" style="${cat.mandatory ? 'background:#FEF2F2; border-color:#FECACA;' : ''}">
              <div>
                <h4 style="display:flex; align-items:center; gap:8px;">
                  <span>${DataStore.escapeHtml(cat.label)}</span>
                  ${cat.mandatory ? `<span class="mdir-locked-pill"><i data-lucide="lock" style="width:11px;height:11px;"></i> Mandatory — Always On</span>` : ""}
                </h4>
                <p>${DataStore.escapeHtml(cat.desc)}</p>
              </div>
              <input type="checkbox" ${checked ? "checked" : ""} ${cat.mandatory ? "disabled" : ""} onchange="ReportsSettingsHelpModule.toggleNotifPref('${cat.key}', this.checked)">
            </div>
          `;
        }).join("")}
      `;
    } else if (this.settingsTab === "security") {
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Security &amp; Authentication</h2>
            <p class="settings-v2-panel-sub">Mandatory Medical Director MFA/OTP enforcement and prototype password management</p>
          </div>
        </div>
        <div class="settings-v2-toggle-card" style="margin-bottom:20px;">
          <div>
            <h4>Mandatory Prototype Two-Factor Authentication (OTP / MFA)</h4>
            <p>Two-step verification is strictly enforced before any privileged clinical governance action (simulated prototype security).</p>
          </div>
          <span class="hr-badge hr-badge-green">Mandatory 2FA Active</span>
        </div>
        <form onsubmit="ReportsSettingsHelpModule.changePasswordInline(event)" style="border:1px solid #E5E7EB; border-radius:10px; padding:18px 20px;">
          <h4 style="font-size:14px; font-weight:700; margin-bottom:14px;">Change Account Password</h4>
          <div class="settings-v2-field" style="margin-bottom:12px;">
            <label>Current Password</label>
            <input type="password" id="secCurPwd" required>
          </div>
          <div class="settings-v2-field" style="margin-bottom:14px;">
            <label>New Prototype Password (min 8 characters)</label>
            <input type="password" id="secNewPwd" minlength="8" placeholder="Min. 8 characters" required>
          </div>
          <button type="submit" class="btn btn-secondary">Update Password</button>
        </form>
      `;
    } else if (this.settingsTab === "preferences") {
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Governance Defaults &amp; Prototype Storage</h2>
            <p class="settings-v2-panel-sub">Active reporting cycle, isolated portal storage namespaces, and demonstration dataset reset</p>
          </div>
        </div>
        <div class="settings-v2-form-grid" style="margin-bottom:20px;">
          <div class="settings-v2-field"><label>Active Reporting Period</label><input type="text" value="${DataStore.escapeHtml(db.meta.reportingPeriod)}" readonly></div>
          <div class="settings-v2-field"><label>Official Report Policy</label><input type="text" value="Approved Governance Data Only" readonly></div>
          <div class="settings-v2-field"><label>DataStore Namespace</label><input type="text" class="font-mono" value="${DataStore.STORAGE_KEY}" readonly></div>
          <div class="settings-v2-field"><label>Session Namespace</label><input type="text" class="font-mono" value="${Auth.SESSION_KEY}" readonly></div>
        </div>
        <button type="button" class="btn btn-secondary" style="color:#DC2626;" onclick="if(confirm('Reset all Medical Director prototype data to initial demo seed?')){ DataStore.resetDemoData(); Navigation.refresh(); App.showToast('Demo Data Reset', 'Restored initial clinical governance dataset.', 'info'); }">
          Reset Prototype Demo Data
        </button>
      `;
    } else {
      panelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Audit &amp; Activity Trail</h2>
            <p class="settings-v2-panel-sub">Chronological governance log stored in local browser storage (prototype only — not tamper-proof)</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Timestamp</th><th>Module</th><th>Action</th><th>Actor</th><th>Details</th></tr></thead>
            <tbody>
              ${db.governanceAuditLog.slice(0, 40).map(l => `
                <tr>
                  <td class="font-mono" style="font-size:11.5px;">${DataStore.escapeHtml(DataStore.formatDateTime(l.timestamp))}</td>
                  <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(l.module)}</span></td>
                  <td style="font-weight:600;">${DataStore.escapeHtml(l.action)}</td>
                  <td>${DataStore.escapeHtml(l.actor)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(l.details)}</td>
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
          <div class="hr-page-meta"><span>Medical Director Credentials, Notification Controls, Security &amp; Governance Audit Log</span></div>
        </div>
      </div>

      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">
            ${user.avatarPhotoDataUrl ? `<img src="${user.avatarPhotoDataUrl}" alt="${DataStore.escapeHtml(user.name)}">` : DataStore.escapeHtml(initials)}
          </div>
          <div style="min-width:0;">
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${DataStore.escapeHtml(user.name)}</span>
              <span class="settings-v2-badge-green">Active &amp; MFA Verified</span>
            </div>
            <div class="settings-v2-meta">
              ${DataStore.escapeHtml(user.designation)} &bull; <strong>${DataStore.escapeHtml(user.id)}</strong><br>
              Active Facility: <strong>${DataStore.escapeHtml(facility)}</strong> &bull; <strong>${DataStore.escapeHtml(user.department)}</strong>
            </div>
          </div>
        </div>
        <div>
          <input type="file" id="mdirPhotoUpload" accept="image/*" class="hidden" onchange="ReportsSettingsHelpModule.handleAvatarUpload(event)">
          <button type="button" class="settings-v2-upload-btn" onclick="document.getElementById('mdirPhotoUpload').click()">Update Photo</button>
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

  changePasswordInline(e) {
    e.preventDefault();
    const cur = document.getElementById("secCurPwd").value;
    const nw = document.getElementById("secNewPwd").value;
    const user = Auth.getCurrentUser();
    if (!user) return;
    if (cur !== user.demoPass) {
      App.showToast("Incorrect Password", "Current password does not match.", "error");
      return;
    }
    user.demoPass = nw;
    DataStore.save();
    DataStore.logAudit("Authentication", "Password Changed", `Prototype password updated for ${user.id}`, `${user.name} (${user.id})`);
    App.showToast("Password Updated", "Prototype password updated successfully.", "success");
    Navigation.refresh();
  },

  handleAvatarUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 250 * 1024) {
      App.showToast("File Too Large", "Please choose an image smaller than 250 KB for prototype storage.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const user = Auth.getCurrentUser();
      if (!user) return;
      user.avatarPhotoDataUrl = reader.result;
      DataStore.save();
      App.updateHeaderProfile();
      Navigation.refresh();
      App.showToast("Profile Picture Updated", "Saved to local prototype storage.", "success");
    };
    reader.readAsDataURL(file);
  },

  saveProfile(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    if (!user) return;
    user.name = document.getElementById("profName").value.trim();
    user.designation = document.getElementById("profDesignation").value.trim();
    user.email = document.getElementById("profEmail").value.trim();
    user.phone = document.getElementById("profPhone").value.trim();
    DataStore.save();
    DataStore.logAudit("Settings", "Updated Profile", `Profile settings updated for ${user.id}`);
    App.updateHeaderProfile();
    App.showToast("Profile Saved", "Medical Director profile settings updated.", "success");
    Navigation.refresh();
  },

  toggleNotifPref(key, enabled) {
    const user = Auth.getCurrentUser();
    const res = DataStore.updateNotificationPref(user.id, key, enabled);
    if (!res.ok) {
      App.showToast("Preference Protected", res.error, "error");
    } else {
      App.showToast("Preferences Saved", "Notification preference persisted for your account.", "success");
    }
    Navigation.refresh();
  },

  // =========================================================================
  // MODULE 11 — HELP & SUPPORT (MDIR-P1-011: Help + Simulated Support Tickets)
  // =========================================================================
  renderHelpPage(container) {
    const db = DataStore.get();
    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Help &amp; Support</h1>
          <p class="hr-page-subtitle">Clinical governance user guidance, workflow assistance, and simulated support ticket handling</p>
        </div>
      </div>

      <div class="mdir-workspace-grid">
        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="book-open" style="width:15px;height:15px;"></i> Medical Director — Role &amp; Workflow in Medora</h4>
            <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px; margin-bottom:12px; font-size:12.5px; color:#374151; line-height:1.55;">
              <div><strong>Who is a Medical Director?</strong> A senior medical professional overseeing clinical quality, patient safety, and medical operations across all hospital departments.</div>
              <div style="margin-top:4px;"><strong>Main Goal:</strong> Ensure consistent, safe, high-quality, and policy-compliant patient care across the hospital.</div>
              <div style="margin-top:4px;"><strong>Key Areas of Focus:</strong> Clinical Quality &amp; Patient Safety &bull; Hospital Clinical Policies &amp; Protocols &bull; Department Performance &bull; Compliance &amp; Continuous Improvement.</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; font-size:12.5px; color:#374151; line-height:1.55;">
              <div><strong>1. Login to Medora:</strong> Secure sign-in with mandatory MFA/OTP verification.</div>
              <div><strong>2. View Dashboard:</strong> Review hospital clinical overview, critical safety alerts, KPIs, and pending action status.</div>
              <div><strong>3. Review Approvals:</strong> If pending actions exist, approve, reject, or return care plans, high-risk medications, and workflows (and two-person special access requests). If none, go straight to hospital quality review.</div>
              <div><strong>4. Manage Protocols &amp; Guidelines:</strong> Create, review, approve, and publish version-controlled SOPs, clinical protocols, and guidelines.</div>
              <div><strong>5. Review Clinical Audits:</strong> View read-only clinical audit reports, spot gaps, and assign follow-up actions.</div>
              <div><strong>6. Handle Incidents &amp; CAPA:</strong> Review incident reports, Incident Cause Analysis, and approve Corrective &amp; Preventive Action (CAPA) plans.</div>
              <div><strong>7. Oversee Departments:</strong> Supervise department heads, clinical capacity, staffing coverage, and department performance.</div>
              <div><strong>8. Track Quality Initiatives:</strong> Monitor improvement plans, quality indicators, and patient outcomes.</div>
              <div><strong>9. Generate Reports:</strong> Produce Clinical KPI, Patient Safety, and Accreditation Readiness reports (PDF/CSV/Print), then Sign Out securely.</div>
            </div>
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="ticket" style="width:15px;height:15px;"></i> Support Ticket History (Simulated)</h4>
            <table class="hr-table">
              <thead><tr><th>Ticket ID</th><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                ${db.supportTickets.map(t => `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(t.id)}</td>
                    <td>
                      <div style="font-weight:600;">${DataStore.escapeHtml(t.subject)}</div>
                      <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(t.description)}</div>
                    </td>
                    <td>${DataStore.escapeHtml(t.category)}</td>
                    <td>${DataStore.escapeHtml(t.priority)}</td>
                    <td><span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(t.status)}">${DataStore.escapeHtml(t.status)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="life-buoy" style="width:15px;height:15px;"></i> Submit Support Ticket (Simulated)</h4>
            <p style="font-size:12px; color:#6B7280; margin-bottom:12px;">Prototype support queue only — tickets are stored locally in browser storage and do not connect to a live IT service desk.</p>
            <form onsubmit="ReportsSettingsHelpModule.submitSupportTicket(event)">
              <div class="hr-auth-field">
                <label>Subject</label>
                <input type="text" id="tktSubject" class="form-control" placeholder="Brief summary of governance or portal issue" required>
              </div>
              <div class="mdir-kv-grid">
                <div class="hr-auth-field">
                  <label>Category</label>
                  <select id="tktCategory" class="form-control">
                    <option>Clinical Governance Workflow</option>
                    <option>Regulatory Reporting</option>
                    <option>Access &amp; MFA</option>
                    <option>Audit &amp; Policy Version Control</option>
                  </select>
                </div>
                <div class="hr-auth-field">
                  <label>Priority</label>
                  <select id="tktPriority" class="form-control">
                    <option>Medium</option>
                    <option>High</option>
                    <option>Low</option>
                  </select>
                </div>
              </div>
              <div class="hr-auth-field">
                <label>Description</label>
                <textarea id="tktDesc" class="form-control" rows="4" placeholder="Describe what you need assistance with..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-block">Submit Simulated Support Ticket</button>
            </form>
          </div>
        </div>
      </div>
    `;
  },

  submitSupportTicket(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    const ticket = {
      id: DataStore.uid("TKT"),
      subject: document.getElementById("tktSubject").value.trim(),
      category: document.getElementById("tktCategory").value,
      priority: document.getElementById("tktPriority").value,
      status: "Open (Simulated)",
      submittedBy: user ? user.name : "Medical Director",
      createdAt: DataStore.nowIso(),
      description: document.getElementById("tktDesc").value.trim()
    };
    db.supportTickets.unshift(ticket);
    DataStore.logAudit("Help & Support", "Submitted Simulated Support Ticket", `${ticket.id}: ${ticket.subject}`);
    DataStore.save();
    App.showToast("Ticket Submitted (Simulated)", `${ticket.id} logged in local prototype history.`, "success");
    Navigation.refresh();
  }
};

window.ReportsSettingsHelpModule = ReportsSettingsHelpModule;
