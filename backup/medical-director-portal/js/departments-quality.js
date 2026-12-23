/**
 * DEPARTMENTS-QUALITY.JS — Phase D Modules:
 * - MDIR-P1-008: Department Oversight (Department Status, Clinical Capacity, Staffing Review)
 * - MDIR-P1-009: Quality Improvement (Improvement Plans, KPI Tracking, Outcomes)
 */

const DepartmentsQualityModule = {
  _deptAttentionOnly: false,
  // =========================================================================
  // MODULE 8 — DEPARTMENT OVERSIGHT (MDIR-P1-008)
  // =========================================================================
  renderDepartmentsPage(container, params = {}) {
    const db = DataStore.get();
    const selectedDeptName = params.dept ? decodeURIComponent(params.dept) : "";
    const selectedDept = selectedDeptName ? db.departments.find(d => d.name === selectedDeptName) : null;
    const allDepts = db.departments || [];
    const shownDepts = this._deptAttentionOnly
      ? allDepts.filter(d => d.status === "Critical Watch" || d.status === "High Demand" || d.status === "Attention Needed" || d.staffingCoveragePct < 90 || d.outstandingIssuesCount > 0)
      : allDepts;

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Department Oversight</h1>
          <p class="hr-page-subtitle">Department status, clinical capacity, staffing coverage, and department performance across all ${allDepts.length} hospital departments</p>
        </div>
      </div>

      <div class="mdir-readonly-banner">
        <i data-lucide="info" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Operational Oversight Scope: Supervise department heads, capacity, staffing, and performance using simulated cross-portal data. Employee hiring, payroll editing, workforce scheduling, and clinical treatment entry are excluded from this portal.</span>
      </div>

      <div class="hr-card">
        <div class="hr-card-header" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h3 class="hr-card-title">Hospital Departments (${shownDepts.length}${this._deptAttentionOnly ? ` of ${allDepts.length}` : ""})</h3>
            <p class="hr-card-subtitle">Click Review to view performance, staffing concerns, safety indicators, open incidents, and log department head supervision</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn btn-sm ${this._deptAttentionOnly ? 'btn-primary' : 'btn-secondary'}" onclick="DepartmentsQualityModule._deptAttentionOnly = !DepartmentsQualityModule._deptAttentionOnly; Navigation.refresh();">
              ${this._deptAttentionOnly ? 'Showing Needs Attention Only (Clear)' : 'Needs Attention Only'}
            </button>
            <span class="hr-badge hr-badge-neutral">Simulated Cross-Portal Feed</span>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Department Head</th>
                <th>Operational Status</th>
                <th>Available Capacity</th>
                <th>Occupancy</th>
                <th>Staffing</th>
                <th>Performance</th>
                <th>Open Issues</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${shownDepts.length === 0 ? `
                <tr><td colspan="9" style="text-align:center; padding:24px; color:#6B7280;">All departments are currently within healthy capacity and staffing thresholds.</td></tr>
              ` : shownDepts.map(d => {
                const statusCls = d.status === "Critical Watch" ? "hr-badge-red" : (d.status === "High Demand" || d.status === "Attention Needed" ? "hr-badge-amber" : "hr-badge-green");
                const staffCls = d.staffingCoveragePct < 85 ? "hr-badge-red" : (d.staffingCoveragePct < 90 ? "hr-badge-amber" : "hr-badge-green");
                const perf = DataStore.getDepartmentPerformanceScore(d);
                const perfCls = perf >= 92 ? "hr-badge-green" : (perf >= 85 ? "hr-badge-amber" : "hr-badge-red");
                return `
                  <tr>
                    <td style="font-weight:600; color:#111827;">${DataStore.escapeHtml(d.name)}</td>
                    <td>${DataStore.escapeHtml(d.head)}</td>
                    <td><span class="hr-badge ${statusCls}">${DataStore.escapeHtml(d.status)}</span></td>
                    <td class="font-mono">${d.capacityAvailable} / ${d.capacityTotal}</td>
                    <td class="font-mono">${d.occupancyPct != null ? d.occupancyPct + "%" : "N/A"}</td>
                    <td><span class="hr-badge ${staffCls}">${d.staffingCoveragePct}%</span></td>
                    <td><span class="hr-badge ${perfCls}">${perf}%</span></td>
                    <td class="font-mono">${d.outstandingIssuesCount}</td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="DepartmentsQualityModule.openDepartmentDrawer('${d.id}')">Review</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (selectedDept) {
      setTimeout(() => this.openDepartmentDrawer(selectedDept.id), 30);
    }
  },

  openDepartmentDrawer(deptId) {
    const db = DataStore.get();
    const d = db.departments.find(x => x.id === deptId);
    if (!d) return;

    const deptIncidents = db.clinicalIncidents.filter(i => i.department === d.name && !i.closureReview.closed);
    const deptApprovals = db.clinicalApprovals.filter(r => r.department === d.name && (r.status === "Pending Clinical Review" || r.status === "Re-Review Required"));
    const deptPlans = db.qualityPlans.filter(q => q.department === d.name);

    App.openDrawer(
      `${d.name} Department`,
      `
        <div class="mdir-readonly-banner"><i data-lucide="building-2" style="width:14px;height:14px;"></i> Read-only operational oversight (simulated cross-portal capacity &amp; staffing data).</div>
        <div class="mdir-kv-grid" style="margin-bottom:14px;">
          <div class="mdir-kv-item"><div class="mdir-kv-label">Department Head</div><div class="mdir-kv-value">${DataStore.escapeHtml(d.head)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Operational Status</div><div class="mdir-kv-value">${DataStore.escapeHtml(d.status)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Clinical Capacity</div><div class="mdir-kv-value font-mono">${d.capacityAvailable} available / ${d.capacityTotal} total (${d.occupancyPct != null ? d.occupancyPct + "% occupied" : "Float pool"})</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Staffing Coverage</div><div class="mdir-kv-value font-mono">${d.staffingCoveragePct}%</div></div>
        </div>

        <div class="mdir-kv-item" style="margin-bottom:12px;">
          <div class="mdir-kv-label">Staffing Summary</div>
          <div class="mdir-kv-value">${DataStore.escapeHtml(d.staffingSummary)}</div>
        </div>

        <div class="mdir-kv-item" style="margin-bottom:12px;">
          <div class="mdir-kv-label">Outstanding Staffing &amp; Operational Concerns</div>
          <ul style="margin:4px 0 0 18px; font-size:12.5px; color:#374151; line-height:1.55;">
            ${d.staffingConcerns.map(c => `<li>${DataStore.escapeHtml(c)}</li>`).join("")}
          </ul>
        </div>

        <div class="mdir-kv-item" style="margin-bottom:14px;">
          <div class="mdir-kv-label">Performance &amp; Safety Indicators</div>
          <div class="mdir-kv-grid" style="margin-top:6px;">
            <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px; font-size:12px;">Composite Performance: <strong>${DataStore.getDepartmentPerformanceScore(d)}%</strong></div>
            <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px; font-size:12px;">Hand Hygiene: <strong>${d.safetyIndicators.handHygienePct}%</strong></div>
            <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px; font-size:12px;">Escalation Response: <strong>${d.safetyIndicators.escalationResponseMin} min</strong></div>
            <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px; font-size:12px;">Fall Rate / 1k Days: <strong>${d.safetyIndicators.fallRatePer1k}</strong></div>
          </div>
        </div>

        <div class="mdir-kv-item" style="margin-bottom:14px;">
          <div class="mdir-kv-label">Linked Governance Activity</div>
          <div style="font-size:12.5px; color:#374151; margin-top:4px;">
            Open Incidents: <strong>${deptIncidents.length}</strong> &bull;
            Pending Approvals: <strong>${deptApprovals.length}</strong> &bull;
            Active QI Plans: <strong>${deptPlans.length}</strong>
          </div>
        </div>

        <div style="border-top:1px solid #E5E7EB; padding-top:12px;">
          <div class="mdir-kv-label" style="margin-bottom:6px;">Supervise Department Head (${DataStore.escapeHtml(d.head)})</div>
          <div style="display:flex; gap:6px; margin-bottom:10px;">
            <input type="text" id="deptSupervisionInput" class="form-control" placeholder="Record supervision or performance review note...">
            <button type="button" class="btn btn-primary btn-sm" onclick="DepartmentsQualityModule.saveSupervisionNote('${d.id}')">Log</button>
          </div>
          ${(d.supervisionNotes || []).length > 0 ? `
            <div class="mdir-timeline">
              ${d.supervisionNotes.slice(0, 4).map(n => `
                <div class="mdir-timeline-item">
                  <div style="font-weight:600; font-size:12px;">${DataStore.escapeHtml(n.actor)}</div>
                  <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(DataStore.formatDateTime(n.timestamp))}</div>
                  <div style="font-size:12px; margin-top:2px;">${DataStore.escapeHtml(n.note)}</div>
                </div>
              `).join("")}
            </div>
          ` : `<div style="font-size:11.5px; color:#6B7280;">No department head supervision notes recorded yet.</div>`}
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeDrawer(); Navigation.navigateTo('incidents', { dept: '${encodeURIComponent(d.name)}' })">Incidents (${deptIncidents.length})</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeDrawer(); Navigation.navigateTo('quality', { dept: '${encodeURIComponent(d.name)}' })">Quality (${deptPlans.length})</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="App.closeDrawer(); Navigation.navigateTo('approvals', { dept: '${encodeURIComponent(d.name)}' })">Approvals (${deptApprovals.length})</button>
      `,
      "Department Oversight"
    );
  },

  saveSupervisionNote(deptId) {
    const note = (document.getElementById("deptSupervisionInput") || {}).value || "";
    const res = DataStore.addDepartmentSupervisionNote(deptId, note);
    if (!res.ok) {
      App.showToast("Note Required", res.error, "error");
      return;
    }
    App.showToast("Supervision Note Logged", `Recorded governance note for ${res.department.name}.`, "success");
    this.openDepartmentDrawer(deptId);
  },

  // =========================================================================
  // MODULE 9 — QUALITY IMPROVEMENT (MDIR-P1-009)
  // =========================================================================
  renderQualityPage(container, params = {}) {
    const db = DataStore.get();
    if (params.planId) {
      const plan = db.qualityPlans.find(p => p.id === params.planId);
      if (plan) {
        this.renderPlanWorkspace(container, plan);
        return;
      }
    }

    const activeTab = params.tab || "plans";
    const tabs = [
      { id: "plans", label: "Improvement Plans", icon: "target", badge: db.qualityPlans.length },
      { id: "kpis", label: "KPI Tracking", icon: "activity", badge: db.clinicalKpis.length },
      { id: "outcomes", label: "Outcomes", icon: "check-square", badge: db.qualityOutcomes.length }
    ];

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Quality Improvement</h1>
          <p class="hr-page-subtitle">Clinical improvement initiatives, configurable demonstration KPIs, and outcome monitoring</p>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "quality")}
      <div id="qualityTabBody"></div>
    `;

    const body = document.getElementById("qualityTabBody");
    if (activeTab === "kpis") this.renderKpiTrackingTab(body, params);
    else if (activeTab === "outcomes") this.renderOutcomesTab(body);
    else this.renderImprovementPlansTab(body, params);
  },

  renderImprovementPlansTab(container, params = {}) {
    const db = DataStore.get();
    const deptFilter = params.dept ? decodeURIComponent(params.dept) : "";
    const plans = deptFilter ? db.qualityPlans.filter(p => p.department === deptFilter) : db.qualityPlans;

    container.innerHTML = `
      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Quality Improvement Plans ${deptFilter ? `— ${DataStore.escapeHtml(deptFilter)}` : ""}</h3>
            <p class="hr-card-subtitle">Linked to clinical incidents, CAPA actions, and audit findings</p>
          </div>
          ${deptFilter ? `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('quality', { tab: 'plans' })">Show All Departments</button>` : ""}
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr><th>Plan ID</th><th>Initiative Title</th><th>Department</th><th>Responsible Owner</th><th>Start / Target</th><th>Status</th><th style="text-align:right;">Workspace</th></tr>
            </thead>
            <tbody>
              ${plans.map(p => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(p.id)}</td>
                  <td>
                    <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(p.title)}</div>
                    <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(p.issue)}</div>
                  </td>
                  <td>${DataStore.escapeHtml(p.department)}</td>
                  <td>${DataStore.escapeHtml(p.owner)}</td>
                  <td class="font-mono" style="font-size:11.5px;">${DataStore.escapeHtml(p.startDate)} &rarr; ${DataStore.escapeHtml(p.targetDate)}</td>
                  <td><span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(p.status)}">${DataStore.escapeHtml(p.status)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('quality', { planId: '${p.id}' })">Open Plan</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderPlanWorkspace(container, plan) {
    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">${DataStore.escapeHtml(plan.id)} — ${DataStore.escapeHtml(plan.title)}</h1>
          <p class="hr-page-subtitle">${DataStore.escapeHtml(plan.department)} &bull; Owner: ${DataStore.escapeHtml(plan.owner)} &bull; Review Frequency: ${DataStore.escapeHtml(plan.reviewFrequency)}</p>
        </div>
        <div class="hr-header-actions">
          ${plan.linkedIncidentId ? `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('incidents', { incidentId: '${plan.linkedIncidentId}' })">Incident ${DataStore.escapeHtml(plan.linkedIncidentId)}</button>` : ""}
          ${plan.linkedAuditId ? `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('audits', { tab: 'reports', auditId: '${plan.linkedAuditId}' })">Audit ${DataStore.escapeHtml(plan.linkedAuditId)}</button>` : ""}
          <span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(plan.status)}">${DataStore.escapeHtml(plan.status)}</span>
        </div>
      </div>

      <div class="mdir-detail-section">
        <h4><i data-lucide="target" style="width:15px;height:15px;"></i> Initiative Specification &amp; Monitoring</h4>
        <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Problem Statement</div><div class="mdir-kv-value">${DataStore.escapeHtml(plan.problemStatement)}</div></div>
        <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Improvement Objective</div><div class="mdir-kv-value">${DataStore.escapeHtml(plan.objective)}</div></div>
        <div class="mdir-kv-grid" style="margin-bottom:12px;">
          <div class="mdir-kv-item"><div class="mdir-kv-label">Baseline Measurement</div><div class="mdir-kv-value">${DataStore.escapeHtml(plan.baseline)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Target Measurement</div><div class="mdir-kv-value">${DataStore.escapeHtml(plan.target)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Planned Interventions</div><div class="mdir-kv-value">${DataStore.escapeHtml(plan.interventions)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Supporting Evidence</div><div class="mdir-kv-value">${DataStore.escapeHtml(plan.evidence)}</div></div>
        </div>
        <div style="display:flex; gap:8px; margin-top:14px;">
          <button type="button" class="btn btn-primary btn-sm" onclick="DepartmentsQualityModule.recordPlanReview('${plan.id}', 'On Track')">Mark Review: On Track</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="DepartmentsQualityModule.recordPlanReview('${plan.id}', 'Needs Attention')">Flag: Needs Attention</button>
        </div>
      </div>
    `;
  },

  recordPlanReview(planId, newStatus) {
    const plan = DataStore.get().qualityPlans.find(p => p.id === planId);
    if (!plan) return;
    plan.status = newStatus;
    DataStore.logAudit("Quality Improvement", "Updated QI Plan Status", `${plan.id} status set to ${newStatus}`);
    DataStore.save();
    App.showToast("QI Plan Updated", `${plan.id} marked as ${newStatus}.`, "success");
    Navigation.refresh();
  },

  renderKpiTrackingTab(container, params = {}) {
    const db = DataStore.get();
    const deptFilter = params.dept ? decodeURIComponent(params.dept) : "";
    const kpis = deptFilter ? db.clinicalKpis.filter(k => k.department === deptFilter) : db.clinicalKpis;

    container.innerHTML = `
      <div class="mdir-readonly-banner">
        <i data-lucide="info" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Configurable fictional demonstration quality indicators only — targets are internal prototype settings and do not represent medically validated or regulatory compliance thresholds. Zero denominators and missing baselines are handled safely without division errors.</span>
      </div>

      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>KPI Name &amp; Definition</th>
                <th>Dept / Period</th>
                <th>Num / Denom</th>
                <th>Baseline</th>
                <th>Target</th>
                <th>Actual</th>
                <th>Variance</th>
                <th>Status</th>
                <th>Reporting</th>
              </tr>
            </thead>
            <tbody>
              ${kpis.map(k => {
                const m = DataStore.computeKpiMetrics(k);
                const badgeCls = m.tone === "green" ? "hr-badge-green" : (m.tone === "amber" ? "hr-badge-amber" : (m.tone === "red" ? "hr-badge-red" : "hr-badge-neutral"));
                return `
                  <tr>
                    <td>
                      <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(k.name)}</div>
                      <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(k.definition)}</div>
                    </td>
                    <td>${DataStore.escapeHtml(k.department)}<div style="font-size:11px;color:#6B7280;">${DataStore.escapeHtml(k.period)}</div></td>
                    <td class="font-mono">${k.numerator} / ${k.denominator}</td>
                    <td class="font-mono">${k.baseline != null ? k.baseline + "%" : "N/A"}</td>
                    <td class="font-mono">${k.target != null ? k.target + "%" : "—"}</td>
                    <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(m.actualDisplay)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(m.varianceDisplay)}</td>
                    <td><span class="hr-badge ${badgeCls}">${DataStore.escapeHtml(m.status)}</span></td>
                    <td><span class="hr-badge ${k.approvedForReporting ? 'hr-badge-green' : 'hr-badge-amber'}">${k.approvedForReporting ? 'Approved' : k.reviewStatus}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderOutcomesTab(container) {
    const db = DataStore.get();
    container.innerHTML = `
      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Outcome Monitoring Comparison</h3>
            <p class="hr-card-subtitle">Baseline vs current vs target results with contextual governance links</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr><th>Improvement Initiative</th><th>Baseline Result</th><th>Current Result</th><th>Target Result</th><th>Recorded Outcome</th><th>Follow-up &amp; Links</th></tr>
            </thead>
            <tbody>
              ${db.qualityOutcomes.map(o => `
                <tr>
                  <td>
                    <div style="font-weight:600;">${DataStore.escapeHtml(o.initiative)}</div>
                    <div style="font-size:11.5px; color:#6B7280;">Evidence: ${DataStore.escapeHtml(o.evidence)}</div>
                  </td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(o.baselineResult)}</td>
                  <td style="font-size:12px; font-weight:600;">${DataStore.escapeHtml(o.currentResult)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(o.targetResult)}</td>
                  <td><span class="hr-badge hr-badge-green">${DataStore.escapeHtml(o.recordedOutcome)}</span></td>
                  <td>
                    <div style="font-size:12px; margin-bottom:4px;">${DataStore.escapeHtml(o.followUpStatus)}</div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      ${o.linkedIncidentId ? `<button type="button" class="btn-link" style="font-size:11.5px;" onclick="Navigation.navigateTo('incidents', { incidentId: '${o.linkedIncidentId}' })">${DataStore.escapeHtml(o.linkedIncidentId)}</button>` : ""}
                      ${o.linkedAuditId ? `<button type="button" class="btn-link" style="font-size:11.5px;" onclick="Navigation.navigateTo('audits', { tab: 'reports', auditId: '${o.linkedAuditId}' })">${DataStore.escapeHtml(o.linkedAuditId)}</button>` : ""}
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
};

window.DepartmentsQualityModule = DepartmentsQualityModule;
