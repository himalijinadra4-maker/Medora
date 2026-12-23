/**
 * EMPLOYER-HEALTH.JS — EXECU-P1-004: Employer Health Platform
 * Features:
 * - Strict Employer-Organization Tenant Isolation
 * - Anonymized Aggregate Workforce Health Dashboard (zero employee identifiers)
 * - Small-Cohort Suppression (n < 5 -> Insufficient Data / Suppressed)
 * - New-Hire & Periodic Staff Medical Assessment Configuration
 * - Employer Portal Access Management
 */

const EmployerHealthModule = {
  _selectedOrgId: "",
  _chart: null,

  destroyChart() {
    if (this._chart) {
      try { this._chart.destroy(); } catch (_) {}
      this._chart = null;
    }
  },

  render(container, subTab = "", params = {}) {
    this.destroyChart();
    const user = Auth.getCurrentUser();
    const allowedOrgs = DataStore.getAuthorizedEmployerOrgs(user);

    if (!allowedOrgs.length) {
      container.innerHTML = `
        <div class="exec-callout red">
          <i data-lucide="shield-x"></i>
          <div><strong>Access Denied:</strong> Your role does not have authorized Employer Health organization access.</div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const requestedOrgId = params.orgId || this._selectedOrgId || allowedOrgs[0].id;
    const orgCheck = DataStore.getEmployerOrgSafely(user, requestedOrgId);
    if (!orgCheck || orgCheck.error) {
      container.innerHTML = `
        <div class="exec-callout red" id="employerTenantDeniedBanner">
          <i data-lucide="shield-alert"></i>
          <div>
            <strong>Tenant Boundary Access Denied:</strong> ${DataStore.escapeHtml((orgCheck && orgCheck.error) || "Unauthorized employer organization.")}
            <div style="margin-top:8px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="EmployerHealthModule.selectOrg('${allowedOrgs[0].id}')">Return to Authorized Employer</button>
            </div>
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const org = orgCheck.org;
    this._selectedOrgId = org.id;
    const tabs = ["dashboard", "new-hire", "periodic", "access"];
    const activeTab = tabs.includes(subTab) ? subTab : "dashboard";

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Employer Health Platform</h1>
          <p class="hr-page-subtitle">
            Anonymized Workforce Health &amp; Occupational Medical Governance &bull; Tenant: <strong>${DataStore.escapeHtml(org.name)}</strong> (${DataStore.escapeHtml(org.industry)})
          </p>
        </div>
        <div class="hr-header-actions">
          <select id="employerOrgSelect" class="form-control" style="width:auto; height:34px; font-size:12.5px;" ${allowedOrgs.length <= 1 ? 'disabled' : ''} onchange="EmployerHealthModule.selectOrg(this.value)">
            ${allowedOrgs.map(o => `<option value="${DataStore.escapeHtml(o.id)}" ${o.id === org.id ? 'selected' : ''}>${DataStore.escapeHtml(o.name)}</option>`).join("")}
          </select>
          <button type="button" class="btn btn-secondary btn-sm" onclick="EmployerHealthModule.exportAnonymizedCsv('${org.id}')">
            <i data-lucide="download"></i> Export Anonymized CSV
          </button>
        </div>
      </div>

      <div class="exec-callout green">
        <i data-lucide="lock"></i>
        <div>
          <strong>Privacy &amp; Small-Cohort Suppression Active:</strong> All employee names, staff IDs, emails, and individual clinical records are excluded from employer views and exports. Any subgroup with fewer than <strong>${DataStore.SMALL_COHORT_THRESHOLD} employees</strong> is automatically suppressed to prevent re-identification.
        </div>
      </div>

      <div class="portal-tabs" role="tablist">
        <button type="button" class="portal-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}" onclick="Navigation.navigateTo('employer-health/dashboard', { orgId: '${org.id}' })">
          <i data-lucide="bar-chart-3" style="width:14px; height:14px;"></i>
          <span>Workforce Health Dashboard</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'new-hire' ? 'active' : ''}" onclick="Navigation.navigateTo('employer-health/new-hire', { orgId: '${org.id}' })">
          <i data-lucide="user-plus" style="width:14px; height:14px;"></i>
          <span>New-Hire Medical Config</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'periodic' ? 'active' : ''}" onclick="Navigation.navigateTo('employer-health/periodic', { orgId: '${org.id}' })">
          <i data-lucide="calendar-check" style="width:14px; height:14px;"></i>
          <span>Periodic Staff Medical Config</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'access' ? 'active' : ''}" onclick="Navigation.navigateTo('employer-health/access', { orgId: '${org.id}' })">
          <i data-lucide="shield" style="width:14px; height:14px;"></i>
          <span>Portal Access Management</span>
        </button>
      </div>

      ${activeTab === "dashboard" ? this.renderDashboardTab(org) : ""}
      ${activeTab === "new-hire" ? this.renderNewHireTab(user, org) : ""}
      ${activeTab === "periodic" ? this.renderPeriodicTab(user, org) : ""}
      ${activeTab === "access" ? this.renderAccessTab(user, org) : ""}
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderDashboardTab(org) {
    const processedCohorts = (org.cohorts || []).map(c => DataStore.applySmallCohortSuppression(c));
    return `
      <div class="exec-summary-strip">
        <strong>Workforce Health Summary (${DataStore.escapeHtml(org.name)}):</strong>
        <strong>${org.enrolledEmployees} enrolled employees</strong> &bull;
        <strong>${org.participationRatePct}%</strong> periodic screening participation &bull;
        <strong>${org.fitForDutyPct}%</strong> fit-for-duty clearance (${org.restrictedDutyPct}% modified, ${org.pendingClearancePct}% pending) &bull;
        <strong>${org.wellnessUptakePct}%</strong> wellness program uptake.
      </div>

      <div class="hr-card" style="margin-bottom:16px;">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Department Cohort Aggregates</h3>
            <p class="hr-card-subtitle">Small-cohort suppression applied automatically when subgroup size is below ${DataStore.SMALL_COHORT_THRESHOLD} employees</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Cohort / Unit</th><th>Headcount</th><th>Fit-for-Duty</th><th>Blood Pressure Risk</th><th>Participation</th></tr></thead>
            <tbody>
              ${processedCohorts.map(c => c.suppressed ? `
                <tr style="background:#FFFBEB;">
                  <td><strong>${DataStore.escapeHtml(c.cohortName)}</strong></td>
                  <td><span class="hr-badge hr-badge-amber">n = ${c.headcount} (&lt; ${DataStore.SMALL_COHORT_THRESHOLD})</span></td>
                  <td colspan="3" style="font-size:12px; color:#92400E;">
                    <strong>Insufficient Data for Safe Display:</strong> Suppressed to protect employee anonymity.
                  </td>
                </tr>
              ` : `
                <tr>
                  <td><strong>${DataStore.escapeHtml(c.cohortName)}</strong></td>
                  <td>${c.headcount} staff</td>
                  <td><span class="hr-badge hr-badge-green">${c.fitPct}%</span></td>
                  <td>${c.hypertensionRiskPct}%</td>
                  <td>${c.participationPct}%</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr style="background:#F9FAFB; font-weight:700;">
                <td>Organization Aggregate</td>
                <td>${org.enrolledEmployees} staff</td>
                <td>${org.fitForDutyPct}%</td>
                <td>—</td>
                <td>${org.participationRatePct}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">6-Month Aggregate Workforce Trends</h3>
            <p class="hr-card-subtitle">Anonymized monthly participation and fit-for-duty percentages</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Month</th><th>Screening Participation</th><th>Fit-for-Duty Clearance</th></tr></thead>
            <tbody>
              ${(org.trendMonths || []).map((m, idx) => `
                <tr>
                  <td><strong>${DataStore.escapeHtml(m)} 2026</strong></td>
                  <td>${(org.trendParticipation || [])[idx]}%</td>
                  <td>${(org.trendFitForDuty || [])[idx]}%</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderNewHireTab(user, org) {
    const cfg = org.newHireConfig;
    const canEdit = Boolean(user.canConfigureEmployerHealth);
    return `
      <div class="hr-card" style="max-width:760px;">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">New-Hire Medical Assessment Configuration</h3>
            <p class="hr-card-subtitle">Last saved ${DataStore.escapeHtml(cfg.updatedAt)} by ${DataStore.escapeHtml(cfg.updatedBy)}</p>
          </div>
          <span class="hr-badge ${canEdit ? 'hr-badge-green' : 'hr-badge-neutral'}">${canEdit ? 'Editable' : 'Read-Only'}</span>
        </div>
        <form id="newHireConfigForm" onsubmit="EmployerHealthModule.saveNewHire(event, '${org.id}')">
          <div class="hr-auth-field">
            <label>Assessment Package Name</label>
            <input type="text" id="nhPackageName" class="form-control" value="${DataStore.escapeHtml(cfg.packageName)}" ${canEdit ? '' : 'disabled'} required>
          </div>
          <div class="hr-auth-field">
            <label>Required Medical Panels (comma-separated)</label>
            <input type="text" id="nhPanels" class="form-control" value="${DataStore.escapeHtml((cfg.requiredPanels || []).join(', '))}" ${canEdit ? '' : 'disabled'} required>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="hr-auth-field">
              <label>Clearance Validity (Days)</label>
              <input type="number" id="nhValidityDays" class="form-control" min="30" max="365" value="${Number(cfg.validityDays)}" ${canEdit ? '' : 'disabled'} required>
            </div>
            <div class="hr-auth-field">
              <label>Abnormal Finding Rule</label>
              <select id="nhAutoHold" class="form-control" ${canEdit ? '' : 'disabled'}>
                <option value="true" ${cfg.autoHoldOnAbnormal ? 'selected' : ''}>Hold Fit-for-Duty &amp; Route to Clinician</option>
                <option value="false" ${!cfg.autoHoldOnAbnormal ? 'selected' : ''}>Flag Advisory Only</option>
              </select>
            </div>
          </div>
          ${canEdit ? `<button type="submit" class="btn btn-primary">Save New-Hire Configuration</button>` : ""}
        </form>
      </div>
    `;
  },

  renderPeriodicTab(user, org) {
    const cfg = org.periodicConfig;
    const canEdit = Boolean(user.canConfigureEmployerHealth);
    return `
      <div class="hr-card" style="max-width:760px;">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Periodic Staff Medical Configuration</h3>
            <p class="hr-card-subtitle">Last saved ${DataStore.escapeHtml(cfg.updatedAt)} by ${DataStore.escapeHtml(cfg.updatedBy)}</p>
          </div>
          <span class="hr-badge ${canEdit ? 'hr-badge-green' : 'hr-badge-neutral'}">${canEdit ? 'Editable' : 'Read-Only'}</span>
        </div>
        <form id="periodicConfigForm" onsubmit="EmployerHealthModule.savePeriodic(event, '${org.id}')">
          <div class="hr-auth-field">
            <label>Assessment Cadence / Frequency</label>
            <select id="perFrequency" class="form-control" ${canEdit ? '' : 'disabled'}>
              ${["Quarterly (Every 3 Months)", "Semi-Annual (Every 6 Months)", "Annual (Every 12 Months)"].map(f =>
                `<option value="${f}" ${cfg.frequency === f ? 'selected' : ''}>${f}</option>`
              ).join("")}
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Occupational Hazard Focus Areas</label>
            <input type="text" id="perHazardFocus" class="form-control" value="${DataStore.escapeHtml(cfg.hazardFocus)}" ${canEdit ? '' : 'disabled'} required>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="hr-auth-field">
              <label>Reminder Lead Time (Days)</label>
              <input type="number" id="perReminderLead" class="form-control" min="7" max="90" value="${Number(cfg.reminderLeadDays)}" ${canEdit ? '' : 'disabled'} required>
            </div>
            <div class="hr-auth-field">
              <label>Overdue Grace Period (Days)</label>
              <input type="number" id="perGraceDays" class="form-control" min="0" max="60" value="${Number(cfg.gracePeriodDays)}" ${canEdit ? '' : 'disabled'} required>
            </div>
          </div>
          ${canEdit ? `<button type="submit" class="btn btn-primary">Save Periodic Configuration</button>` : ""}
        </form>
      </div>
    `;
  },

  renderAccessTab(user, org) {
    const db = DataStore.get();
    const tenantUsers = (db.employerPortalUsers || []).filter(u => u.employerOrgId === org.id);
    const canManage = Boolean(user.canManageEmployerAccess);

    return `
      ${!canManage ? `
        <div class="exec-callout amber">
          <i data-lucide="shield"></i>
          <div><strong>Permission Notice:</strong> Employer Portal Access Management is restricted to Group Owner administrators. You have read-only visibility of authorized users within <strong>${DataStore.escapeHtml(org.name)}</strong>.</div>
        </div>
      ` : ""}
      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Employer Portal Access Management — ${DataStore.escapeHtml(org.name)}</h3>
            <p class="hr-card-subtitle">Authorized employer portal accounts strictly scoped to ${DataStore.escapeHtml(org.id)}</p>
          </div>
          ${canManage ? `<button type="button" class="btn btn-primary btn-sm" onclick="EmployerHealthModule.openAddUserModal('${org.id}')">+ Grant Employer Access</button>` : ""}
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>User ID</th><th>Name</th><th>Role</th><th>Granted Scope</th><th>Last Login</th><th>Status</th>${canManage ? `<th style="text-align:right;">Action</th>` : ""}</tr></thead>
            <tbody>
              ${tenantUsers.map(u => `
                <tr>
                  <td><code>${DataStore.escapeHtml(u.id)}</code></td>
                  <td><strong>${DataStore.escapeHtml(u.displayName)}</strong></td>
                  <td>${DataStore.escapeHtml(u.role)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(u.accessScope)}</td>
                  <td style="font-size:12px; color:#6B7280;">${DataStore.escapeHtml(u.lastLogin)}</td>
                  <td><span class="hr-badge ${u.status === 'Active' ? 'hr-badge-green' : 'hr-badge-red'}">${DataStore.escapeHtml(u.status)}</span></td>
                  ${canManage ? `
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="EmployerHealthModule.toggleUserStatus('${u.id}')">
                        ${u.status === 'Active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  ` : ""}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  mountChart(org) {
    const canvas = document.getElementById("employerTrendChart");
    if (!canvas || !window.Chart) return;
    this._chart = new Chart(canvas, {
      type: "line",
      data: {
        labels: org.trendMonths || [],
        datasets: [
          { label: "Participation %", data: org.trendParticipation || [], borderColor: "#1D211F", backgroundColor: "rgba(29,33,31,0.08)", tension: 0.3, fill: true },
          { label: "Fit-for-Duty %", data: org.trendFitForDuty || [], borderColor: "#16A34A", backgroundColor: "transparent", tension: 0.3 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { min: 50, max: 100 } }
      }
    });
  },

  selectOrg(orgId) {
    this._selectedOrgId = orgId;
    Navigation.navigateTo(`employer-health/${Navigation.currentTab || "dashboard"}`, { orgId });
  },

  saveNewHire(e, orgId) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const res = DataStore.saveEmployerAssessmentConfig(user, orgId, "new-hire", {
      packageName: document.getElementById("nhPackageName").value.trim(),
      requiredPanels: document.getElementById("nhPanels").value.split(",").map(s => s.trim()).filter(Boolean),
      validityDays: Number(document.getElementById("nhValidityDays").value),
      autoHoldOnAbnormal: document.getElementById("nhAutoHold").value === "true"
    });
    if (!res.ok) {
      App.showToast("Save Failed", res.error, "error");
      return;
    }
    App.showToast("Configuration Saved", "New-Hire Medical Assessment configuration updated.", "success");
    Navigation.handleHashChange();
  },

  savePeriodic(e, orgId) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const res = DataStore.saveEmployerAssessmentConfig(user, orgId, "periodic", {
      frequency: document.getElementById("perFrequency").value,
      hazardFocus: document.getElementById("perHazardFocus").value.trim(),
      reminderLeadDays: Number(document.getElementById("perReminderLead").value),
      gracePeriodDays: Number(document.getElementById("perGraceDays").value)
    });
    if (!res.ok) {
      App.showToast("Save Failed", res.error, "error");
      return;
    }
    App.showToast("Configuration Saved", "Periodic Staff Medical configuration updated.", "success");
    Navigation.handleHashChange();
  },

  toggleUserStatus(epuId) {
    const user = Auth.getCurrentUser();
    if (!user.canManageEmployerAccess) {
      App.showToast("Access Denied", "Only Group Owner administrators can manage employer portal access.", "error");
      return;
    }
    const db = DataStore.get();
    const target = (db.employerPortalUsers || []).find(u => u.id === epuId);
    if (!target) return;
    target.status = target.status === "Active" ? "Suspended" : "Active";
    DataStore.save();
    DataStore.logAudit("Employer Access", "Status Changed", `${target.id} (${target.displayName}) -> ${target.status}`, user.name);
    App.showToast("Access Updated", `${target.displayName} is now ${target.status}.`, "info");
    Navigation.handleHashChange();
  },

  openAddUserModal(orgId) {
    const user = Auth.getCurrentUser();
    if (!user.canManageEmployerAccess) return;
    App.openModal("Grant Employer Portal Access", `
      <form id="addEmpUserForm" onsubmit="EmployerHealthModule.addUserSubmit(event, '${orgId}')">
        <div class="hr-auth-field"><label>Display Name</label><input type="text" id="euName" class="form-control" required></div>
        <div class="hr-auth-field"><label>Role Title</label><input type="text" id="euRole" class="form-control" value="Employer Safety Viewer" required></div>
        <div class="hr-auth-field">
          <label>Access Scope</label>
          <select id="euScope" class="form-control">
            <option value="Aggregate Dashboard (Read-Only)">Aggregate Dashboard (Read-Only)</option>
            <option value="Aggregate Dashboard + Periodic Config">Aggregate Dashboard + Periodic Config</option>
          </select>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="addEmpUserForm" class="btn btn-primary">Grant Access</button>
    `);
  },

  addUserSubmit(e, orgId) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    if (!user.canManageEmployerAccess) return;
    const db = DataStore.get();
    db.employerPortalUsers.push({
      id: DataStore.uid("EPU"),
      employerOrgId: orgId,
      displayName: document.getElementById("euName").value.trim(),
      role: document.getElementById("euRole").value.trim(),
      accessScope: document.getElementById("euScope").value,
      status: "Active",
      lastLogin: "Pending First Sign-In"
    });
    DataStore.save();
    App.closeModal();
    App.showToast("Access Granted", `Employer portal user added to ${orgId}.`, "success");
    Navigation.handleHashChange();
  },

  exportAnonymizedCsv(orgId) {
    const user = Auth.getCurrentUser();
    const check = DataStore.getEmployerOrgSafely(user, orgId);
    if (!check || check.error) return;
    const org = check.org;
    const rows = [
      ["Employer Organization", "Cohort Unit", "Headcount", "Fit For Duty %", "Hypertension Risk %", "Participation %", "Privacy Status"],
      ...(org.cohorts || []).map(c => {
        const p = DataStore.applySmallCohortSuppression(c);
        if (p.suppressed) {
          return [org.name, p.cohortName, `< ${DataStore.SMALL_COHORT_THRESHOLD}`, "SUPPRESSED", "SUPPRESSED", "SUPPRESSED", "Insufficient data / suppressed"];
        }
        return [org.name, p.cohortName, p.headcount, `${p.fitPct}%`, `${p.hypertensionRiskPct}%`, `${p.participationPct}%`, "Anonymized Aggregate"];
      })
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `medora_employer_health_${org.id}_anonymized.csv`;
    a.click();
    App.showToast("Exported Anonymized CSV", "Small-cohort suppression applied; zero employee identifiers included.", "success");
  }
};

window.EmployerHealthModule = EmployerHealthModule;
