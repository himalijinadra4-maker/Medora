/**
 * ACCESS-INCIDENTS.JS — Phase C Modules:
 * - MDIR-P1-006: Exceptional Clinical Access Approval (Dual Independent Approval, Reason, Expiry)
 * - MDIR-P1-007: Clinical Incident Review (Incident Review, Root Cause Analysis, CAPA Approval)
 */

const AccessIncidentsModule = {
  // =========================================================================
  // MODULE 6 — EXCEPTIONAL CLINICAL ACCESS APPROVAL (MDIR-P1-006)
  // =========================================================================
  renderAccessPage(container, params = {}) {
    DataStore.enforceExpiries(true);
    const db = DataStore.get();

    if (params.requestId) {
      const req = db.exceptionalAccessRequests.find(r => r.id === params.requestId);
      if (req) {
        this.renderAccessWorkspace(container, req);
        return;
      }
    }

    const activeFilter = params.tab || "all";
    const tabs = [
      { id: "all", label: "All Requests", icon: "list" },
      { id: "pending", label: "Pending Dual Approval", icon: "clock", badge: db.exceptionalAccessRequests.filter(r => r.status.startsWith("Pending")).length || "", badgeTone: "hr-badge-amber" },
      { id: "active", label: "Active Temporary Access", icon: "key-round", badge: db.exceptionalAccessRequests.filter(r => r.status === "Active").length || "", badgeTone: "hr-badge-green" },
      { id: "closed", label: "Expired / Rejected / Revoked", icon: "archive" }
    ];

    const filtered = db.exceptionalAccessRequests.filter(r => {
      if (activeFilter === "pending") return r.status === "Pending First Approval" || r.status === "Pending Second Approval";
      if (activeFilter === "active") return r.status === "Active";
      if (activeFilter === "closed") return r.status === "Expired" || r.status === "Rejected" || r.status === "Revoked";
      return true;
    });

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Special Access Requests</h1>
          <p class="hr-page-subtitle">Two-person approval for temporary emergency record access with time expiry</p>
        </div>
      </div>

      <div class="mdir-readonly-banner">
        <i data-lucide="shield-check" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Privacy Safeguard: Requires two distinct authorized approvers. Access never activates after first approval alone, never modifies patient consent records, and enforces prototype expiry. (Simulated cross-portal enforcement — no live EHR backend connected.)</span>
      </div>

      ${Navigation.renderTabs(tabs, activeFilter, "access")}

      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Requesting Professional</th>
                <th>Department</th>
                <th>Patient Ref</th>
                <th>Requested Data Scope</th>
                <th>Duration / Expiry</th>
                <th>Status</th>
                <th style="text-align:right;">Review</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:24px; color:#6B7280;">No special access requests in this view.</td></tr>
              ` : filtered.map(r => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(r.id)}</td>
                  <td>
                    <div style="font-weight:600;">${DataStore.escapeHtml(r.requesterName)}</div>
                    <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(r.requesterRole)}</div>
                  </td>
                  <td>${DataStore.escapeHtml(r.department)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(r.patientId)}</td>
                  <td style="max-width:240px;">${DataStore.escapeHtml(r.dataScope)}</td>
                  <td class="font-mono" style="font-size:11.5px;">
                    ${r.requestedDurationHours}h
                    ${r.expiresAt ? `<div style="color:#6B7280;">Exp: ${DataStore.escapeHtml(DataStore.formatDateTime(r.expiresAt))}</div>` : ""}
                  </td>
                  <td><span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(r.status)}">${DataStore.escapeHtml(r.status)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('access', { requestId: '${r.id}' })">Review Request</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderAccessWorkspace(container, req) {
    const db = DataStore.get();
    const user = Auth.getCurrentUser();
    const patient = db.patients.find(p => p.id === req.patientId);
    const sameAsFirstApprover = req.firstApproval && req.firstApproval.approverId === user.id;

    // Independent approvers available for clearly labeled simulated 2nd approval demo
    const eligibleSimulatedCoApprovers = db.independentApprovers.filter(a =>
      (!req.firstApproval || a.id !== req.firstApproval.approverId) && a.id !== user.id
    );

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">${DataStore.escapeHtml(req.id)} — Special Access Request Review</h1>
          <p class="hr-page-subtitle">${DataStore.escapeHtml(req.requesterName)} (${DataStore.escapeHtml(req.department)}) &bull; Patient ${DataStore.escapeHtml(req.patientId)}</p>
        </div>
        <span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(req.status)}" style="font-size:12px; padding:5px 12px;">${DataStore.escapeHtml(req.status)}</span>
      </div>

      <div class="mdir-workspace-grid">
        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="user-check" style="width:15px;height:15px;"></i> Minimum Necessary Review Information</h4>
            <div class="mdir-kv-grid" style="margin-bottom:14px;">
              <div class="mdir-kv-item"><div class="mdir-kv-label">Requesting Professional</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.requesterName)} (${DataStore.escapeHtml(req.requesterId)})</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Role &amp; Department</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.requesterRole)} &bull; ${DataStore.escapeHtml(req.department)}</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Patient Reference</div><div class="mdir-kv-value">${patient ? DataStore.escapeHtml(patient.refName) : DataStore.escapeHtml(req.patientId)}</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Patient Consent Record</div><div class="mdir-kv-value">${patient ? DataStore.escapeHtml(patient.consentStatus) : "Unchanged"} (Not modified by approval)</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Requested Scope</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.dataScope)}</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Requested Duration / Expiry</div><div class="mdir-kv-value font-mono">${req.requestedDurationHours} hours ${req.expiresAt ? "· Expires " + DataStore.formatDateTime(req.expiresAt) : "(Not active yet)"}</div></div>
            </div>
            <div class="mdir-kv-item">
              <div class="mdir-kv-label">Clinical Justification</div>
              <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(req.reason)}</div>
            </div>
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="shield-check" style="width:15px;height:15px;"></i> Dual Independent Authorization Status</h4>
            <div class="mdir-kv-grid">
              <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
                <div class="mdir-kv-label">First Authorized Approver</div>
                ${req.firstApproval ? `
                  <div style="font-weight:600; color:#166534; margin-top:4px;">${DataStore.escapeHtml(req.firstApproval.approverName)} (${DataStore.escapeHtml(req.firstApproval.approverId)})</div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(req.firstApproval.approverRole)} &bull; ${DataStore.escapeHtml(DataStore.formatDateTime(req.firstApproval.timestamp))}</div>
                  <div style="font-size:12px; margin-top:4px;">Reason: ${DataStore.escapeHtml(req.firstApproval.reason)}</div>
                ` : `<div style="font-size:12.5px; color:#92400E; margin-top:4px;">Pending First Approval</div>`}
              </div>
              <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
                <div class="mdir-kv-label">Second Independent Approver</div>
                ${req.secondApproval ? `
                  <div style="font-weight:600; color:#166534; margin-top:4px;">${DataStore.escapeHtml(req.secondApproval.approverName)} (${DataStore.escapeHtml(req.secondApproval.approverId)})</div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(req.secondApproval.approverRole)} &bull; ${DataStore.escapeHtml(DataStore.formatDateTime(req.secondApproval.timestamp))}</div>
                  <div style="font-size:12px; margin-top:4px;">Reason: ${DataStore.escapeHtml(req.secondApproval.reason)}</div>
                ` : `<div style="font-size:12.5px; color:#6B7280; margin-top:4px;">${req.status === "Rejected" ? "Blocked (Rejected)" : "Awaiting Independent 2nd Approver"}</div>`}
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="key-round" style="width:15px;height:15px;"></i> Governance Decision</h4>

            ${req.status === "Pending First Approval" ? `
              <div class="hr-auth-field">
                <label for="accessDurationHrs">Approved Duration (Hours, 1–72)</label>
                <input type="number" id="accessDurationHrs" class="form-control font-mono" min="1" max="72" value="${req.requestedDurationHours}">
              </div>
              <div class="hr-auth-field">
                <label for="accessReasonInput">Documented Governance Reason (Required, min 8 chars)</label>
                <textarea id="accessReasonInput" class="form-control" rows="3" placeholder="Document privacy & clinical necessity rationale..."></textarea>
              </div>
              <div style="display:flex; flex-direction:column; gap:8px;">
                <button type="button" class="btn btn-primary" onclick="AccessIncidentsModule.handleApproveAccess('${req.id}', 'first')">
                  Record First Approval (Access Remains Inactive)
                </button>
                <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="AccessIncidentsModule.handleRejectAccess('${req.id}')">
                  Reject Access Request
                </button>
              </div>
            ` : ""}

            ${req.status === "Pending Second Approval" ? `
              ${sameAsFirstApprover ? `
                <div class="mdir-readonly-banner" style="background:#FFFBEB; border-color:#FDE68A; color:#92400E;">
                  <i data-lucide="alert-triangle" style="width:15px;height:15px;flex-shrink:0;"></i>
                  <span>You (${DataStore.escapeHtml(user.name)}) already provided First Approval. Dual-approval policy prohibits one individual from approving twice.</span>
                </div>
                <div style="border:1px dashed #D1D5DB; border-radius:8px; padding:12px; margin-bottom:12px; background:#F9FAFB;">
                  <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:6px;">Simulated Independent Co-Approver Event (Prototype Demo)</div>
                  <p style="font-size:11.5px; color:#6B7280; margin-bottom:8px;">For frontend demonstration only — simulates an independent authorized officer completing Stage 2 rather than the same user clicking twice:</p>
                  <select id="simCoApproverId" class="form-control" style="margin-bottom:8px;">
                    ${eligibleSimulatedCoApprovers.map(a => `<option value="${a.id}">${DataStore.escapeHtml(a.name)} — ${DataStore.escapeHtml(a.role)}</option>`).join("")}
                  </select>
                  <input type="text" id="simCoApproverReason" class="form-control" style="margin-bottom:8px;" value="Independent privacy & clinical review confirmed; scoped temporary access approved." placeholder="Independent approver reason">
                  <button type="button" class="btn btn-primary btn-sm btn-block" onclick="AccessIncidentsModule.handleSimulatedIndependentSecondApproval('${req.id}')">
                    Simulate Independent 2nd Approval &amp; Activate
                  </button>
                </div>
              ` : `
                <div class="hr-auth-field">
                  <label for="accessDurationHrs">Confirmed Expiry Window (Hours, 1–72)</label>
                  <input type="number" id="accessDurationHrs" class="form-control font-mono" min="1" max="72" value="${req.requestedDurationHours}">
                </div>
                <div class="hr-auth-field">
                  <label for="accessReasonInput">Second Approver Documented Reason (Required)</label>
                  <textarea id="accessReasonInput" class="form-control" rows="3" placeholder="Confirm independent second review rationale..."></textarea>
                </div>
                <div style="display:flex; flex-direction:column; gap:8px;">
                  <button type="button" class="btn btn-primary" style="background:#16A34A; border-color:#16A34A;" onclick="AccessIncidentsModule.handleApproveAccess('${req.id}', 'second')">
                    Provide Independent 2nd Approval &amp; Activate
                  </button>
                  <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="AccessIncidentsModule.handleRejectAccess('${req.id}')">
                    Reject at Stage 2 (Blocks Activation)
                  </button>
                </div>
              `}
            ` : ""}

            ${req.status === "Active" ? `
              <p style="font-size:12.5px; color:#166534; margin-bottom:10px;">
                Simulated temporary permission is <strong>ACTIVE</strong> for ${DataStore.escapeHtml(req.patientId)} until <strong>${DataStore.escapeHtml(DataStore.formatDateTime(req.expiresAt))}</strong>.
              </p>
              <div class="hr-auth-field">
                <label for="revokeReasonInput">Revocation Reason (Optional Early Revocation)</label>
                <input type="text" id="revokeReasonInput" class="form-control" placeholder="Reason to revoke before scheduled expiry...">
              </div>
              <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="AccessIncidentsModule.handleRevokeAccess('${req.id}')">
                Revoke Active Temporary Access
              </button>
            ` : ""}

            ${(req.status === "Rejected" || req.status === "Expired" || req.status === "Revoked") ? `
              <p style="font-size:12.5px; color:#4B5563;">This access request is <strong>${DataStore.escapeHtml(req.status)}</strong> and cannot be activated.</p>
            ` : ""}
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="history" style="width:15px;height:15px;"></i> Request &amp; Approval Audit History</h4>
            <div class="mdir-timeline">
              ${req.history.slice().reverse().map(h => `
                <div class="mdir-timeline-item ${h.action.includes('Activated') ? 'tone-approved' : (h.action.includes('Rejected') || h.action.includes('Revoked') ? 'tone-rejected' : 'tone-warning')}">
                  <div style="font-weight:600;">${DataStore.escapeHtml(h.action)}</div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(h.actor)} (${DataStore.escapeHtml(h.role)}) &bull; ${DataStore.escapeHtml(DataStore.formatDateTime(h.timestamp))}</div>
                  <div style="margin-top:3px;">${DataStore.escapeHtml(h.comment)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  handleApproveAccess(requestId, stage) {
    const reason = (document.getElementById("accessReasonInput") || {}).value || "";
    const hrs = (document.getElementById("accessDurationHrs") || {}).value;
    const res = DataStore.approveExceptionalAccess(requestId, stage, reason, hrs);
    if (!res.ok) {
      App.showToast("Approval Blocked", res.error, "error");
      return;
    }
    App.showToast(
      stage === "first" ? "First Approval Recorded" : "Dual Approval Complete",
      stage === "first" ? "Access remains INACTIVE pending independent second approval." : `Simulated temporary permission active until ${DataStore.formatDateTime(res.request.expiresAt)}.`,
      "success"
    );
    Navigation.refresh();
  },

  handleSimulatedIndependentSecondApproval(requestId) {
    const coId = (document.getElementById("simCoApproverId") || {}).value;
    const reason = (document.getElementById("simCoApproverReason") || {}).value || "";
    const coApprover = DataStore.get().independentApprovers.find(a => a.id === coId);
    if (!coApprover) return;
    const res = DataStore.approveExceptionalAccess(requestId, "second", reason, null, {
      id: coApprover.id,
      name: coApprover.name,
      roleShort: coApprover.role,
      simulatedIndependentEvent: true
    });
    if (!res.ok) {
      App.showToast("Approval Blocked", res.error, "error");
      return;
    }
    App.showToast("Simulated Independent 2nd Approval", `${coApprover.name} completed Stage 2. Temporary access is now Active.`, "success");
    Navigation.refresh();
  },

  handleRejectAccess(requestId) {
    const reason = (document.getElementById("accessReasonInput") || {}).value || "";
    const res = DataStore.rejectExceptionalAccess(requestId, reason);
    if (!res.ok) {
      App.showToast("Rejection Blocked", res.error, "error");
      return;
    }
    App.showToast("Request Rejected", `${requestId} rejected. Access activation permanently blocked.`, "warning");
    Navigation.refresh();
  },

  handleRevokeAccess(requestId) {
    const reason = (document.getElementById("revokeReasonInput") || {}).value || "";
    const res = DataStore.revokeExceptionalAccess(requestId, reason);
    if (!res.ok) {
      App.showToast("Revocation Blocked", res.error, "error");
      return;
    }
    App.showToast("Access Revoked", `${requestId} temporary permission revoked immediately.`, "warning");
    Navigation.refresh();
  },

  // =========================================================================
  // MODULE 7 — CLINICAL INCIDENT REVIEW, RCA & CAPA (MDIR-P1-007)
  // =========================================================================
  renderIncidentsPage(container, params = {}) {
    const db = DataStore.get();
    if (params.incidentId) {
      const inc = db.clinicalIncidents.find(i => i.id === params.incidentId);
      if (inc) {
        this.renderIncidentWorkspace(container, inc, params.tab || "review");
        return;
      }
    }

    const activeTab = params.tab || "register";
    const tabs = [
      { id: "register", label: "Incident Review", icon: "shield-alert", badge: db.clinicalIncidents.filter(i => !i.closureReview.closed).length, badgeTone: "hr-badge-red" },
      { id: "rca", label: "Incident Cause Analysis", icon: "search-check" },
      { id: "capa", label: "CAPA Approvals", icon: "clipboard-check", badge: db.clinicalIncidents.filter(i => i.capa.status === "Pending Medical Director Review").length || "", badgeTone: "hr-badge-amber" }
    ];

    const list = db.clinicalIncidents.filter(i => {
      if (params.severity && i.severity !== params.severity) return false;
      if (params.dept && i.department !== params.dept) return false;
      if (activeTab === "capa") return i.capa && i.capa.status !== "Draft";
      return true;
    });

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Incident Management &amp; CAPA</h1>
          <p class="hr-page-subtitle">Incident register, Incident Cause Analysis review, and Corrective &amp; Preventive Action (CAPA) approvals</p>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "incidents")}

      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Category</th>
                <th>Department</th>
                <th>Reported Date</th>
                <th>Severity</th>
                <th>Investigation Status</th>
                <th>CAPA / Review Status</th>
                <th style="text-align:right;">Workspace</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(i => {
                const todayIso = DataStore.todayDate ? DataStore.todayDate() : new Date().toISOString().slice(0, 10);
                const capaOverdue = i.capa && !i.closureReview.closed && i.capa.targetDate && i.capa.targetDate < todayIso && i.capa.status !== "Approved";
                return `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(i.id)}</td>
                  <td style="font-weight:500;">${DataStore.escapeHtml(i.category)}</td>
                  <td>${DataStore.escapeHtml(i.department)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(i.reportedDate)}</td>
                  <td><span class="hr-badge ${i.severity === 'Critical' ? 'hr-badge-red' : (i.severity === 'High' ? 'hr-badge-amber' : 'hr-badge-neutral')}">${DataStore.escapeHtml(i.severity)}</span></td>
                  <td>${DataStore.escapeHtml(i.investigationStatus)}</td>
                  <td>
                    <span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(i.reviewStatus)}">${DataStore.escapeHtml(i.reviewStatus)}</span>
                    ${capaOverdue ? `<span class="hr-badge hr-badge-red" style="margin-left:4px;">CAPA Overdue</span>` : ""}
                  </td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('incidents', { tab: '${activeTab === 'register' ? 'review' : activeTab}', incidentId: '${i.id}' })">Open Investigation</button>
                  </td>
                </tr>
              `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderIncidentWorkspace(container, inc, subTab = "review") {
    const subTabs = [
      { id: "review", label: "Original Report & Timeline" },
      { id: "rca", label: "Incident Cause Analysis" },
      { id: "capa", label: `CAPA Approval (v${inc.capa.version})` }
    ];

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">${DataStore.escapeHtml(inc.id)} — ${DataStore.escapeHtml(inc.category)}</h1>
          <p class="hr-page-subtitle">${DataStore.escapeHtml(inc.department)} &bull; Severity: ${DataStore.escapeHtml(inc.severity)} &bull; Stage: ${DataStore.escapeHtml(inc.investigationStatus)} &bull; Patient: ${DataStore.escapeHtml(inc.patientId || "N/A")}</p>
        </div>
        <div class="hr-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('quality', { dept: '${encodeURIComponent(inc.department)}' })">
            Link to Quality Improvement
          </button>
          <span class="hr-badge ${ApprovalsPoliciesAuditsModule.statusTone(inc.reviewStatus)}" style="font-size:12px; padding:5px 12px;">${DataStore.escapeHtml(inc.reviewStatus)}</span>
        </div>
      </div>

      <div class="hr-tabs no-print">
        ${subTabs.map(t => `
          <button type="button" class="hr-tab-btn ${subTab === t.id ? 'active' : ''}" onclick="Navigation.navigateTo('incidents', { tab: '${t.id}', incidentId: '${inc.id}' })">
            <span>${DataStore.escapeHtml(t.label)}</span>
          </button>
        `).join("")}
      </div>

      <div class="mdir-workspace-grid">
        <div>
          ${subTab === "review" ? `
            <div class="mdir-detail-section">
              <h4><i data-lucide="lock" style="width:15px;height:15px;"></i> Original Incident Report (Preserved Read-Only)</h4>
              <div class="mdir-kv-grid" style="margin-bottom:12px;">
                <div class="mdir-kv-item"><div class="mdir-kv-label">Reported By</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.originalReport.reportedBy)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Reported Timestamp</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(DataStore.formatDateTime(inc.originalReport.reportedAt))}</div></div>
              </div>
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Original Narrative</div>
                <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(inc.originalReport.summary)}</div>
              </div>
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Immediate Actions Already Recorded</div>
                <div class="mdir-kv-value">${DataStore.escapeHtml(inc.originalReport.immediateActions)}</div>
              </div>
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Reported Timeline</div>
                <ul style="margin:4px 0 0 18px; font-size:12.5px; color:#374151; line-height:1.6;">
                  ${inc.originalReport.timeline.map(t => `<li>${DataStore.escapeHtml(t)}</li>`).join("")}
                </ul>
              </div>
              <div class="mdir-kv-item">
                <div class="mdir-kv-label">Supporting Evidence</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px;">
                  ${inc.originalReport.evidence.map(e => `<span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(e)}</span>`).join("")}
                </div>
              </div>
            </div>
          ` : ""}

          ${subTab === "rca" ? `
            <div class="mdir-detail-section">
              <h4><i data-lucide="search-check" style="width:15px;height:15px;"></i> Incident Cause Analysis (${DataStore.escapeHtml(inc.rca.status)})</h4>
              <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Incident Description</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.rca.incidentDescription)}</div></div>
              <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Contributing Factors</div><pre style="white-space:pre-wrap; font-family:inherit; font-size:12.5px; margin:4px 0 0;">${DataStore.escapeHtml(inc.rca.contributingFactors)}</pre></div>
              <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Identified Root Causes</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.rca.identifiedRootCauses || "Not yet finalised by investigation team (not auto-generated).")}</div></div>
              <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Investigation Evidence &amp; Existing Findings</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.rca.investigationEvidence)} — ${DataStore.escapeHtml(inc.rca.existingFindings)}</div></div>

              <div style="border-top:1px solid #E5E7EB; padding-top:12px; margin-top:14px;">
                <label style="display:block; font-size:12px; font-weight:600; margin-bottom:6px;">Add Medical Director RCA Review Comment</label>
                <textarea id="rcaCommentInput" class="form-control" rows="2" placeholder="Record clinical governance observations on RCA findings..."></textarea>
                <button type="button" class="btn btn-primary btn-sm" style="margin-top:8px;" onclick="AccessIncidentsModule.handleAddRcaComment('${inc.id}')">Record RCA Review Comment</button>
              </div>
            </div>
          ` : ""}

          ${subTab === "capa" ? `
            <div class="mdir-detail-section">
              <h4><i data-lucide="clipboard-check" style="width:15px;height:15px;"></i> Corrective &amp; Preventive Action Plan (v${inc.capa.version} — ${DataStore.escapeHtml(inc.capa.status)})</h4>
              <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Corrective Action</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.capa.correctiveAction)}</div></div>
              <div class="mdir-kv-item" style="margin-bottom:12px;"><div class="mdir-kv-label">Preventive Action</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.capa.preventiveAction)}</div></div>
              <div class="mdir-kv-grid" style="margin-bottom:12px;">
                <div class="mdir-kv-item"><div class="mdir-kv-label">Responsible Owner</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.capa.owner)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Target Completion Date</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(inc.capa.targetDate)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Proposed Outcome</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.capa.proposedOutcome)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Monitoring Method</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.capa.monitoringMethod)}</div></div>
              </div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Completion Evidence</div><div class="mdir-kv-value">${DataStore.escapeHtml(inc.capa.completionEvidence)}</div></div>
            </div>
          ` : ""}
        </div>

        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="gavel" style="width:15px;height:15px;"></i> CAPA &amp; Closure Governance</h4>
            ${inc.capa.status === "Pending Medical Director Review" ? `
              <div class="hr-auth-field">
                <label for="capaReasonInput">CAPA Review Reason (Required, min 8 chars)</label>
                <textarea id="capaReasonInput" class="form-control" rows="3" placeholder="Document governance rationale for CAPA approval, revision, or rejection..."></textarea>
              </div>
              <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
                <button type="button" class="btn btn-primary" onclick="AccessIncidentsModule.handleDecideCapa('${inc.id}', 'Approve CAPA')">
                  Approve CAPA (Moves to Action Monitoring)
                </button>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="AccessIncidentsModule.handleDecideCapa('${inc.id}', 'Return for Revision')">Return for Revision</button>
                  <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="AccessIncidentsModule.handleDecideCapa('${inc.id}', 'Reject CAPA')">Reject CAPA</button>
                </div>
              </div>
              <div style="font-size:11.5px; color:#6B7280;">Note: Approving a CAPA plan transitions the incident to Action Monitoring and does NOT automatically close the incident.</div>
            ` : ""}

            ${inc.capa.status === "Approved" && !inc.closureReview.closed ? `
              <div class="mdir-readonly-banner" style="background:#FFFBEB; border-color:#FDE68A; color:#92400E;">
                <i data-lucide="activity" style="width:14px;height:14px;flex-shrink:0;"></i>
                <span>CAPA v${inc.capa.version} is Approved. Incident remains OPEN in Action Monitoring until formal Closure Review.</span>
              </div>
              <div class="hr-auth-field">
                <label for="closureNotesInput">Formal Closure Review Verification Notes (min 10 chars)</label>
                <textarea id="closureNotesInput" class="form-control" rows="3" placeholder="Verify monitoring evidence and outcome effectiveness before closing incident..."></textarea>
              </div>
              <button type="button" class="btn btn-primary" style="background:#16A34A; border-color:#16A34A;" onclick="AccessIncidentsModule.handleCloseIncident('${inc.id}')">
                Complete Closure Review &amp; Close Incident
              </button>
            ` : ""}

            ${inc.closureReview.closed ? `
              <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:8px; padding:12px; font-size:12.5px; color:#166534;">
                <strong>Closed After Formal Verification</strong><br>
                By: ${DataStore.escapeHtml(inc.closureReview.closedBy)}<br>
                At: ${DataStore.escapeHtml(DataStore.formatDateTime(inc.closureReview.closedAt))}<br>
                Notes: ${DataStore.escapeHtml(inc.closureReview.closureNotes)}
              </div>
            ` : ""}
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="history" style="width:15px;height:15px;"></i> Full Incident &amp; Decision History</h4>
            <div class="mdir-timeline">
              ${inc.history.slice().reverse().map(h => `
                <div class="mdir-timeline-item ${h.action.includes('Approved') || h.action.includes('Closure') ? 'tone-approved' : 'tone-warning'}">
                  <div style="font-weight:600;">${DataStore.escapeHtml(h.action)}</div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(h.actor)} &bull; ${DataStore.escapeHtml(DataStore.formatDateTime(h.timestamp))}</div>
                  <div style="margin-top:3px;">${DataStore.escapeHtml(h.comment)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  handleAddRcaComment(incidentId) {
    const comment = (document.getElementById("rcaCommentInput") || {}).value || "";
    const res = DataStore.addRcaReviewComment(incidentId, comment);
    if (!res.ok) {
      App.showToast("Comment Required", res.error, "error");
      return;
    }
    App.showToast("RCA Comment Logged", "Governance observation appended to incident history.", "success");
    Navigation.refresh();
  },

  handleDecideCapa(incidentId, decision) {
    const reason = (document.getElementById("capaReasonInput") || {}).value || "";
    const res = DataStore.decideCapa(incidentId, decision, reason);
    if (!res.ok) {
      App.showToast("CAPA Decision Blocked", res.error, "error");
      return;
    }
    App.showToast("CAPA Decision Recorded", `${incidentId}: ${decision}. Incident closed: ${res.incident.closureReview.closed ? "Yes" : "No (Open in Monitoring)"}.`, "success");
    Navigation.refresh();
  },

  handleCloseIncident(incidentId) {
    const notes = (document.getElementById("closureNotesInput") || {}).value || "";
    const res = DataStore.closeIncidentAfterReview(incidentId, notes);
    if (!res.ok) {
      App.showToast("Closure Blocked", res.error, "error");
      return;
    }
    App.showToast("Incident Closed", `${incidentId} formally closed after verification.`, "success");
    Navigation.refresh();
  }
};

window.AccessIncidentsModule = AccessIncidentsModule;
