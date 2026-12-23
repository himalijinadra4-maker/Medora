/**
 * APPROVALS-POLICIES-AUDITS.JS — Phase B Modules:
 * - MDIR-P1-003: Clinical Approvals (Care Plans, High-Risk Medications, Clinical Workflows)
 * - MDIR-P1-004: Clinical Policy Management (SOPs, Clinical Protocols, Version Approvals, Published Guidelines)
 * - MDIR-P1-005: Clinical Audit Oversight (Audit Dashboard, Audit Reports, Follow-up Actions)
 */

const ApprovalsPoliciesAuditsModule = {
  approvalFilters: { search: "", department: "All", priority: "All", status: "All", quickMode: "all", page: 1, pageSize: 25 },
  auditFilters: { search: "", department: "All" },

  // =========================================================================
  // MODULE 3 — CLINICAL APPROVALS (MDIR-P1-003)
  // =========================================================================
  renderApprovalsPage(container, params = {}) {
    const db = DataStore.get();
    if (params.dept && this.approvalFilters.department === "All") {
      this.approvalFilters.department = params.dept;
    }

    // If a specific requestId is selected, open Supporting Document Viewer or Approval Workspace
    if (params.requestId) {
      const req = db.clinicalApprovals.find(r => r.id === params.requestId);
      if (req) {
        if (params.docIdx !== undefined) {
          this.renderSupportingDocWorkspace(container, req, Number(params.docIdx));
          return;
        }
        this.renderApprovalWorkspace(container, req);
        return;
      }
    }

    const activeTab = params.tab || "careplans";
    const tabMap = {
      careplans: "Care Plan",
      programs: "Care Program",
      medications: "High-Risk Medication",
      workflows: "Clinical Workflow"
    };
    const activeType = tabMap[activeTab] || "Care Plan";

    const countByType = (t) => db.clinicalApprovals.filter(r => r.type === t && (r.status === "Pending Clinical Review" || r.status === "Re-Review Required")).length;

    const tabs = [
      { id: "careplans", label: "Care Plans", icon: "heart-pulse", badge: countByType("Care Plan") || "", badgeTone: "hr-badge-amber" },
      { id: "programs", label: "Care Programs", icon: "folder-heart", badge: countByType("Care Program") || "", badgeTone: "hr-badge-amber" },
      { id: "medications", label: "High-Risk Medications", icon: "pill", badge: countByType("High-Risk Medication") || "", badgeTone: "hr-badge-red" },
      { id: "workflows", label: "Clinical Workflows", icon: "git-branch", badge: countByType("Clinical Workflow") || "", badgeTone: "hr-badge-neutral" }
    ];

    const f = this.approvalFilters;
    const todayStr = DataStore.todayDate ? DataStore.todayDate() : new Date().toISOString().slice(0, 10);
    const filtered = db.clinicalApprovals.filter(r => {
      if (r.type !== activeType) return false;
      if (f.quickMode === "pending" && !["Pending Clinical Review", "Re-Review Required"].includes(r.status)) return false;
      if (f.quickMode === "urgent" && !["Critical", "High"].includes(r.priority)) return false;
      if (f.quickMode === "overdue" && !(r.dueDate && r.dueDate < todayStr && !["Approved", "Rejected"].includes(r.status))) return false;
      if (f.department !== "All" && r.department !== f.department) return false;
      if (f.priority !== "All" && r.priority !== f.priority) return false;
      if (f.status !== "All" && r.status !== f.status) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!`${r.id} ${r.reference} ${r.clinician} ${r.department}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const pageSize = f.pageSize || 25;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const curPage = Math.min(Math.max(1, f.page || 1), totalPages);
    f.page = curPage;
    const startIdx = (curPage - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);

    const departments = ["All", ...db.departments.map(d => d.name)];

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Clinical Approvals</h1>
          <p class="hr-page-subtitle">Governance review for submitted care plans, care programs, high-risk medications, and clinical workflows</p>
        </div>
      </div>

      <div class="mdir-readonly-banner">
        <i data-lucide="shield-check" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Governance Review Scope: The Medical Director reviews submitted requests with prototype digital attribution. Independent prescription-writing or direct treatment execution is excluded.</span>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "approvals")}

      <div class="hr-card">
        <div class="hr-card-header" style="flex-wrap:wrap; gap:10px;">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            ${[
              { id: "all", label: "All" },
              { id: "pending", label: "Pending Review" },
              { id: "urgent", label: "Urgent / Critical" },
              { id: "overdue", label: "Overdue" }
            ].map(qm => `
              <button type="button" class="btn btn-sm ${f.quickMode === qm.id ? 'btn-primary' : 'btn-secondary'}" onclick="ApprovalsPoliciesAuditsModule.approvalFilters.quickMode='${qm.id}'; ApprovalsPoliciesAuditsModule.approvalFilters.page=1; Navigation.refresh();">${qm.label}</button>
            `).join("")}
            <input type="text" class="form-control" style="width:210px;" placeholder="Search ID, reference, clinician..." value="${DataStore.escapeHtml(f.search)}" oninput="ApprovalsPoliciesAuditsModule.approvalFilters.search=this.value; ApprovalsPoliciesAuditsModule.approvalFilters.page=1; Navigation.refresh();">
            <select class="form-control" style="width:155px;" onchange="ApprovalsPoliciesAuditsModule.approvalFilters.department=this.value; ApprovalsPoliciesAuditsModule.approvalFilters.page=1; Navigation.refresh();">
              ${departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${f.department === d ? "selected" : ""}>Dept: ${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
            <select class="form-control" style="width:130px;" onchange="ApprovalsPoliciesAuditsModule.approvalFilters.priority=this.value; ApprovalsPoliciesAuditsModule.approvalFilters.page=1; Navigation.refresh();">
              ${["All", "Critical", "High", "Medium"].map(p => `<option value="${p}" ${f.priority === p ? "selected" : ""}>Priority: ${p}</option>`).join("")}
            </select>
            <select class="form-control" style="width:170px;" onchange="ApprovalsPoliciesAuditsModule.approvalFilters.status=this.value; ApprovalsPoliciesAuditsModule.approvalFilters.page=1; Navigation.refresh();">
              ${["All", "Pending Clinical Review", "Re-Review Required", "Approved", "Returned for Revision", "Rejected"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>Status: ${s}</option>`).join("")}
            </select>
          </div>
          <span class="hr-badge hr-badge-neutral">${filtered.length} requests</span>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient / Workflow Reference</th>
                <th>Requesting Clinician</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Submitted</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:24px; color:#6B7280;">No matching ${DataStore.escapeHtml(activeType.toLowerCase())} requests.</td></tr>
              ` : pageRows.map(r => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(r.id)} <span style="font-size:11px;color:#6B7280;">v${r.version}</span></td>
                  <td style="font-weight:500; color:#111827;">${DataStore.escapeHtml(r.reference)}</td>
                  <td>${DataStore.escapeHtml(r.clinician)}</td>
                  <td>${DataStore.escapeHtml(r.department)}</td>
                  <td><span class="hr-badge ${r.priority === 'Critical' ? 'hr-badge-red' : (r.priority === 'High' ? 'hr-badge-amber' : 'hr-badge-neutral')}">${DataStore.escapeHtml(r.priority)}</span></td>
                  <td class="font-mono">${DataStore.escapeHtml(r.submittedDate)}</td>
                  <td><span class="hr-badge ${this.statusTone(r.status)}">${DataStore.escapeHtml(r.status)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('approvals', { tab: '${activeTab}', requestId: '${r.id}' })">Open Workspace</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        ${filtered.length > pageSize ? `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 16px; border-top:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
            <span>Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, filtered.length)} of ${filtered.length} (Page ${curPage} of ${totalPages})</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" ${curPage <= 1 ? "disabled" : ""} onclick="ApprovalsPoliciesAuditsModule.approvalFilters.page=${curPage - 1}; Navigation.refresh();">Previous</button>
              <button type="button" class="btn btn-secondary btn-sm" ${curPage >= totalPages ? "disabled" : ""} onclick="ApprovalsPoliciesAuditsModule.approvalFilters.page=${curPage + 1}; Navigation.refresh();">Next</button>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  },

  renderApprovalWorkspace(container, req) {
    const tab = req.type === "High-Risk Medication" ? "medications" : (req.type === "Clinical Workflow" ? "workflows" : (req.type === "Care Program" ? "programs" : "careplans"));
    const db = DataStore.get();
    const patient = req.patientId ? db.patients.find(p => p.id === req.patientId) : null;
    const isDecidable = req.status === "Pending Clinical Review" || req.status === "Re-Review Required";

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">${DataStore.escapeHtml(req.id)} — ${DataStore.escapeHtml(req.reference)}</h1>
          <p class="hr-page-subtitle">${DataStore.escapeHtml(req.type)} &bull; Version v${req.version} &bull; ${DataStore.escapeHtml(req.department)} &bull; Submitted ${DataStore.escapeHtml(req.submittedDate)}</p>
        </div>
        <div class="hr-header-actions">
          <span class="hr-badge ${this.statusTone(req.status)}" style="font-size:12px; padding:5px 12px;">${DataStore.escapeHtml(req.status)}</span>
        </div>
      </div>

      <div class="mdir-workspace-grid">
        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="file-text" style="width:15px;height:15px;"></i> Submitted Clinical Request (Version v${req.version})</h4>
            <div class="mdir-kv-grid" style="margin-bottom:14px;">
              <div class="mdir-kv-item"><div class="mdir-kv-label">Requesting Clinician</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.clinician)}</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Department</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.department)}</div></div>
              ${patient ? `
                <div class="mdir-kv-item"><div class="mdir-kv-label">Patient Reference (Fictional)</div><div class="mdir-kv-value">${DataStore.escapeHtml(patient.refName)} (${DataStore.escapeHtml(patient.ageSex)})</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Location</div><div class="mdir-kv-value">${DataStore.escapeHtml(patient.ward)}</div></div>
              ` : ""}
              <div class="mdir-kv-item"><div class="mdir-kv-label">Priority</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.priority)}</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Facility</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.facility)}</div></div>
            </div>

            <div class="mdir-kv-item" style="margin-bottom:12px;">
              <div class="mdir-kv-label">Documented Clinical Rationale</div>
              <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(req.rationale)}</div>
            </div>
            ${(() => {
              const missing = [];
              if (!req.rationale || req.rationale.trim().length < 15) missing.push("Detailed Clinical Rationale");
              if (!(req.details?.supportingDocs && req.details.supportingDocs.length)) missing.push("Supporting Clinical Documents");
              if (req.type === "High-Risk Medication" && !req.details?.safetyReview) missing.push("Medication Safety Review");
              return `
                <div style="padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid ${missing.length ? '#FDE68A' : '#BBF7D0'}; background:${missing.length ? '#FFFBEB' : '#F0FDF4'}; font-size:12px;">
                  <strong>Required Information (v${req.version}):</strong>
                  ${missing.length ? `Missing / Incomplete: <span style="color:#92400E; font-weight:600;">${missing.join(", ")}</span>` : "All required clinical information provided."}
                  ${req.version > 1 ? ` &bull; <span class="hr-badge hr-badge-neutral">Revision v${req.version} (Resubmitted after prior feedback)</span>` : ""}
                </div>
              `;
            })()}

            ${req.type === "Care Plan" ? `
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Proposed Care Plan</div>
                <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(req.details.proposedPlan)}</div>
              </div>
            ` : ""}

            ${req.type === "Care Program" ? `
              <div class="mdir-kv-grid" style="margin-bottom:12px;">
                <div class="mdir-kv-item"><div class="mdir-kv-label">Care Program Name</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.details.programName)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Category &amp; Duration</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.details.programCategory)} &bull; ${DataStore.escapeHtml(req.details.duration)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Program Leads</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.details.programLead)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Target Cohort Scope</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.details.cohortScope)}</div></div>
              </div>
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Eligibility &amp; Consent Prerequisite</div>
                <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(req.details.eligibilityCriteria)}</div>
              </div>
              ${(req.details.targetOutcomes && req.details.targetOutcomes.length) ? `
                <div class="mdir-kv-item" style="margin-bottom:12px;">
                  <div class="mdir-kv-label">Target Program Outcomes</div>
                  <table class="hr-table" style="margin-top:6px;">
                    <thead><tr><th>Outcome Metric</th><th>Baseline</th><th>Target</th><th>Monitoring</th></tr></thead>
                    <tbody>
                      ${req.details.targetOutcomes.map(o => `
                        <tr>
                          <td style="font-weight:600;">${DataStore.escapeHtml(o.metric)}</td>
                          <td class="font-mono">${DataStore.escapeHtml(o.baseline)}</td>
                          <td class="font-mono">${DataStore.escapeHtml(o.targetRate)}</td>
                          <td>${DataStore.escapeHtml(o.monitoring)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              ` : ""}
            ` : ""}

            ${req.type === "High-Risk Medication" ? `
              <div class="mdir-kv-grid" style="margin-bottom:12px;">
                <div class="mdir-kv-item"><div class="mdir-kv-label">Medication Request</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.details.medicationName)}</div></div>
                <div class="mdir-kv-item"><div class="mdir-kv-label">Submitted Regimen</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.details.dosageAndDuration)}</div></div>
              </div>
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Available Safety Review Information</div>
                <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(req.details.safetyReview)}</div>
              </div>
            ` : ""}

            ${req.type === "Clinical Workflow" ? `
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Proposed Clinical Workflow</div>
                <div class="mdir-kv-value" style="line-height:1.55;">${DataStore.escapeHtml(req.details.proposedWorkflow)}</div>
              </div>
              <div class="mdir-kv-item" style="margin-bottom:12px;">
                <div class="mdir-kv-label">Supporting Policy References</div>
                <div class="mdir-kv-value">${(req.details.policyReferences || []).map(p => DataStore.escapeHtml(p)).join(" • ")}</div>
              </div>
            ` : ""}

            <div class="mdir-kv-item">
              <div class="mdir-kv-label">Supporting Documentation</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px;">
                ${(req.details.supportingDocs || []).map((doc, idx) => `
                  <button type="button" class="btn btn-secondary btn-sm" style="height:28px; font-size:11.5px;" onclick="Navigation.navigateTo('approvals', { requestId: '${DataStore.escapeHtml(req.id)}', docIdx: '${idx}' })">
                    <i data-lucide="file-text" style="width:13px;height:13px;"></i> ${DataStore.escapeHtml(doc)}
                  </button>
                `).join("") || "<span style='color:#6B7280;'>None attached</span>"}
              </div>
            </div>
          </div>

          ${req.approvedVersionSnapshot ? `
            <div class="mdir-detail-section" style="border-color:#BBF7D0; background:#F0FDF4;">
              <h4 style="color:#166534;"><i data-lucide="badge-check" style="width:15px;height:15px;"></i> Preserved Approved Version Snapshot (v${req.approvedVersionSnapshot.version})</h4>
              <div style="font-size:12.5px; color:#166534; line-height:1.5;">
                <div><strong>${DataStore.escapeHtml(req.approvedVersionSnapshot.signatureNote)}</strong></div>
                <div>Timestamp: ${DataStore.escapeHtml(DataStore.formatDateTime(req.approvedVersionSnapshot.timestamp))} &bull; Role: ${DataStore.escapeHtml(req.approvedVersionSnapshot.role)}</div>
                <div style="margin-top:6px; font-size:11.5px;">Prototype digital attribution only (not a cryptographic PKI signature). If the request is subsequently modified, this snapshot remains preserved and formal re-review is mandatory.</div>
              </div>
              ${req.status === "Approved" ? `
                <button type="button" class="btn btn-secondary btn-sm" style="margin-top:10px;" onclick="ApprovalsPoliciesAuditsModule.simulatePostApprovalEdit('${req.id}')">
                  Simulate Clinician Post-Approval Modification (Triggers Re-Review)
                </button>
              ` : ""}
            </div>
          ` : ""}
        </div>

        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="gavel" style="width:15px;height:15px;"></i> Medical Director Decision</h4>
            ${isDecidable ? `
              <div class="hr-auth-field">
                <label for="approvalReasonInput">Governance Decision Reason / Clinical Comments</label>
                <textarea id="approvalReasonInput" class="form-control" rows="3" placeholder="Required for Rejection or Return for Revision (min 8 chars); optional note for Approval..."></textarea>
              </div>
              <label style="display:flex; align-items:flex-start; gap:8px; font-size:12px; color:#374151; margin-bottom:14px; cursor:pointer;">
                <input type="checkbox" id="approvalConfirmSig">
                <span>I confirm governance review of <strong>v${req.version}</strong> and apply my <strong>prototype digital approval attribution</strong> (${DataStore.escapeHtml(Auth.getCurrentUser().name)}).</span>
              </label>
              <div style="display:flex; flex-direction:column; gap:8px;">
                <button type="button" class="btn btn-primary" onclick="ApprovalsPoliciesAuditsModule.submitApprovalDecision('${req.id}', 'Approve')">
                  <i data-lucide="check-circle"></i> Approve Request (v${req.version})
                </button>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="ApprovalsPoliciesAuditsModule.submitApprovalDecision('${req.id}', 'Return for Revision')">
                    Return for Revision
                  </button>
                  <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="ApprovalsPoliciesAuditsModule.submitApprovalDecision('${req.id}', 'Reject')">
                    Reject Request
                  </button>
                </div>
              </div>
            ` : `
              <p style="font-size:12.5px; color:#4B5563;">Current status is <strong>${DataStore.escapeHtml(req.status)}</strong>. All decisions are logged in the review history below.</p>
            `}
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="history" style="width:15px;height:15px;"></i> Review &amp; Audit History</h4>
            <div class="mdir-timeline">
              ${req.history.slice().reverse().map(h => `
                <div class="mdir-timeline-item ${h.action.includes('Approved') ? 'tone-approved' : (h.action.includes('Rejected') ? 'tone-rejected' : 'tone-warning')}">
                  <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(h.action)} <span style="font-weight:400; color:#6B7280;">(v${h.version})</span></div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(h.actor)} &bull; ${DataStore.escapeHtml(DataStore.formatDateTime(h.timestamp))}</div>
                  <div style="margin-top:3px; color:#374151;">${DataStore.escapeHtml(h.comment)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  submitApprovalDecision(requestId, decision) {
    const reason = (document.getElementById("approvalReasonInput") || {}).value || "";
    const confirmSig = !!(document.getElementById("approvalConfirmSig") || {}).checked;
    const res = DataStore.decideClinicalApproval(requestId, decision, reason, confirmSig);
    if (!res.ok) {
      App.showToast("Decision Blocked", res.error, "error");
      return;
    }
    App.showToast("Decision Recorded", `${requestId} marked as ${res.request.status}. Requesting department notified.`, "success");
    Navigation.refresh();
  },

  simulatePostApprovalEdit(requestId) {
    const res = DataStore.reviseClinicalApprovalRequest(requestId, "Updated dosing schedule submitted by clinician after initial approval — requires fresh Medical Director governance review.");
    if (!res.ok) {
      App.showToast("Action Blocked", res.error, "error");
      return;
    }
    App.showToast("Re-Review Triggered", `${requestId} incremented to v${res.request.version}. Original approved snapshot preserved.`, "warning");
    Navigation.refresh();
  },

  // =========================================================================
  // MODULE 4 — CLINICAL POLICY MANAGEMENT (MDIR-P1-004)
  // =========================================================================
  renderPoliciesPage(container, params = {}) {
    const db = DataStore.get();
    if (params.policyId) {
      const pol = db.clinicalPolicies.find(p => p.id === params.policyId);
      if (pol) {
        this.renderPolicyWorkspace(container, pol);
        return;
      }
    }

    const rawTab = params.tab || "pending";
    const activeTab = (rawTab === "published" || rawTab === "archive") ? "published" : "pending";
    const catFilter = this.policyCatFilter || "All";
    const tabs = [
      { id: "pending", label: "Pending Approval", icon: "stamp", badge: db.clinicalPolicies.filter(p => p.status !== "Published").length || "", badgeTone: "hr-badge-amber" },
      { id: "published", label: "Published & Archive", icon: "book-open-check", badge: db.clinicalPolicies.filter(p => p.status === "Published").length, badgeTone: "hr-badge-green" }
    ];

    const filtered = db.clinicalPolicies.filter(p => {
      if (activeTab === "pending" && p.status === "Published") return false;
      if (activeTab === "published" && p.status !== "Published") return false;
      if (catFilter !== "All" && p.category !== catFilter) return false;
      return true;
    });

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Clinical Protocols &amp; Guidelines</h1>
          <p class="hr-page-subtitle">Create, review, approve, and publish version-controlled hospital SOPs, clinical protocols, and guidelines</p>
        </div>
        <div class="hr-header-actions" style="display:flex; gap:8px; align-items:center;">
          <select class="form-control" style="width:185px;" onchange="ApprovalsPoliciesAuditsModule.policyCatFilter=this.value; Navigation.refresh();">
            <option value="All" ${catFilter === "All" ? "selected" : ""}>All Types (SOP &amp; Protocol)</option>
            <option value="SOP" ${catFilter === "SOP" ? "selected" : ""}>SOPs Only</option>
            <option value="Clinical Protocol" ${catFilter === "Clinical Protocol" ? "selected" : ""}>Clinical Protocols Only</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" onclick="ApprovalsPoliciesAuditsModule.openCreatePolicyModal()">
            <i data-lucide="plus"></i> Create Protocol / SOP
          </button>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "policies")}

      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Policy ID</th>
                <th>Policy Title</th>
                <th>Category</th>
                <th>Department</th>
                <th>Version</th>
                <th>Effective / Review</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:24px; color:#6B7280;">No policies in this view.</td></tr>
              ` : filtered.map(p => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(p.id)}</td>
                  <td style="font-weight:500; color:#111827;">${DataStore.escapeHtml(p.title)}</td>
                  <td>${DataStore.escapeHtml(p.category)}</td>
                  <td>${DataStore.escapeHtml(p.department)}</td>
                  <td class="font-mono">v${DataStore.escapeHtml(p.currentVersion)}</td>
                  <td class="font-mono" style="font-size:11.5px;">${DataStore.escapeHtml(p.effectiveDate)} / ${DataStore.escapeHtml(p.reviewDate)}</td>
                  <td><span class="hr-badge ${this.statusTone(p.status)}">${DataStore.escapeHtml(p.status)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('policies', { tab: '${activeTab}', policyId: '${p.id}' })">Review Policy</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderSupportingDocWorkspace(container, req, docIdx = 0) {
    const docs = req.details?.supportingDocs || [];
    const docName = docs[docIdx] || docs[0] || "Supporting Clinical Document";
    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Supporting Evidence — ${DataStore.escapeHtml(docName)}</h1>
          <p class="hr-page-subtitle">Attached to ${DataStore.escapeHtml(req.id)} (${DataStore.escapeHtml(req.reference)}) &bull; ${DataStore.escapeHtml(req.department)} &bull; Read-Only Clinical Evidence View</p>
        </div>
        <span class="hr-badge ${this.statusTone(req.status)}">${DataStore.escapeHtml(req.status)}</span>
      </div>
      <div class="hr-card">
        <div class="mdir-kv-grid" style="margin-bottom:14px;">
          <div class="mdir-kv-item"><div class="mdir-kv-label">Approval Request</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(req.id)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Requesting Clinician</div><div class="mdir-kv-value">${DataStore.escapeHtml(req.clinician)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Version</div><div class="mdir-kv-value">v${req.version}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Document Reference</div><div class="mdir-kv-value">${DataStore.escapeHtml(docName)}</div></div>
        </div>
        <div style="padding:16px; border:1px solid #E5E7EB; border-radius:8px; background:#F9FAFB; font-size:13px; line-height:1.6;">
          <strong>Clinical Summary &amp; Review Confirmation:</strong>
          <p style="margin:6px 0 0 0;">${DataStore.escapeHtml(req.rationale)}</p>
        </div>
      </div>
    `;
  },

  renderPolicyWorkspace(container, pol) {
    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">${DataStore.escapeHtml(pol.id)} — ${DataStore.escapeHtml(pol.title)}</h1>
          <p class="hr-page-subtitle">${DataStore.escapeHtml(pol.category)} &bull; Current Version v${DataStore.escapeHtml(pol.currentVersion)} &bull; ${DataStore.escapeHtml(pol.department)}</p>
        </div>
        <span class="hr-badge ${this.statusTone(pol.status)}" style="font-size:12px; padding:5px 12px;">${DataStore.escapeHtml(pol.status)}</span>
      </div>

      <div class="mdir-workspace-grid">
        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="file-text" style="width:15px;height:15px;"></i> Policy Content &amp; Change Summary</h4>
            <div class="mdir-kv-grid" style="margin-bottom:14px;">
              <div class="mdir-kv-item"><div class="mdir-kv-label">Proposed Effective Date</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(pol.effectiveDate)}</div></div>
              <div class="mdir-kv-item"><div class="mdir-kv-label">Next Scheduled Review</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(pol.reviewDate)}</div></div>
            </div>
            <div class="mdir-kv-item" style="margin-bottom:12px;">
              <div class="mdir-kv-label">Change Summary (v${DataStore.escapeHtml(pol.currentVersion)})</div>
              <div class="mdir-kv-value">${DataStore.escapeHtml(pol.changeSummary)}</div>
            </div>
            <div class="mdir-kv-item">
              <div class="mdir-kv-label">Submitted Policy Content</div>
              <pre style="white-space:pre-wrap; font-family:inherit; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px; font-size:12.5px; line-height:1.6; color:#111827; margin-top:4px;">${DataStore.escapeHtml(pol.content)}</pre>
            </div>
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="layers" style="width:15px;height:15px;"></i> Immutable Version History (${pol.versions.length} versions)</h4>
            <table class="hr-table">
              <thead>
                <tr><th>Version</th><th>Status</th><th>Approved By</th><th>Published At</th><th>Change Summary</th></tr>
              </thead>
              <tbody>
                ${pol.versions.slice().reverse().map(v => `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">v${DataStore.escapeHtml(v.version)}</td>
                    <td><span class="hr-badge ${this.statusTone(v.status)}">${DataStore.escapeHtml(v.status)}</span></td>
                    <td>${DataStore.escapeHtml(v.approvedBy || "—")}</td>
                    <td class="font-mono" style="font-size:11.5px;">${DataStore.escapeHtml(DataStore.formatDateTime(v.publishedAt))}</td>
                    <td style="font-size:12px;">${DataStore.escapeHtml(v.changeSummary)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div class="mdir-detail-section">
            <h4><i data-lucide="stamp" style="width:15px;height:15px;"></i> Governance Lifecycle Actions</h4>
            <p style="font-size:12px; color:#6B7280; margin-bottom:12px;">
              Lifecycle: Draft &rarr; Submitted &rarr; Under Review &rarr; Approved &rarr; Published &rarr; Superseded. Only Approved versions may be published; publishing preserves all previous versions.
            </p>
            <div class="hr-auth-field">
              <label for="policyReviewComment">Review Comment / Governance Note</label>
              <textarea id="policyReviewComment" class="form-control" rows="3" placeholder="Required for Return for Revision or Reject (min 8 chars)..."></textarea>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${(pol.status === "Under Review" || pol.status === "Submitted for Review") ? `
                <button type="button" class="btn btn-primary" onclick="ApprovalsPoliciesAuditsModule.submitPolicyDecision('${pol.id}', 'Approve')">
                  <i data-lucide="check-circle"></i> Approve Version v${DataStore.escapeHtml(pol.currentVersion)}
                </button>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="ApprovalsPoliciesAuditsModule.submitPolicyDecision('${pol.id}', 'Return for Revision')">Return for Revision</button>
                  <button type="button" class="btn btn-secondary" style="color:#991B1B; border-color:#FECACA;" onclick="ApprovalsPoliciesAuditsModule.submitPolicyDecision('${pol.id}', 'Reject')">Reject Version</button>
                </div>
              ` : ""}
              ${pol.status === "Approved" ? `
                <button type="button" class="btn btn-primary" style="background:#16A34A; border-color:#16A34A;" onclick="ApprovalsPoliciesAuditsModule.publishPolicy('${pol.id}')">
                  <i data-lucide="send"></i> Publish Approved Guideline (v${DataStore.escapeHtml(pol.currentVersion)})
                </button>
              ` : ""}
              ${(pol.status === "Draft" || pol.status === "Returned for Revision") ? `
                <div class="mdir-readonly-banner" style="margin-bottom:6px;">
                  <i data-lucide="lock" style="width:14px;height:14px;"></i>
                  <span>${DataStore.escapeHtml(pol.status)} version cannot be approved or published until formally submitted for review.</span>
                </div>
                <button type="button" class="btn btn-primary" onclick="ApprovalsPoliciesAuditsModule.submitDraftForReview('${pol.id}')">
                  <i data-lucide="send"></i> Submit v${DataStore.escapeHtml(pol.currentVersion)} for Review
                </button>
              ` : ""}
            </div>
          </div>

          <div class="mdir-detail-section">
            <h4><i data-lucide="message-square" style="width:15px;height:15px;"></i> Review Comments</h4>
            <div class="mdir-timeline">
              ${pol.reviewComments.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No review comments recorded yet.</div>` : pol.reviewComments.slice().reverse().map(c => `
                <div class="mdir-timeline-item">
                  <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(c.actor)} <span style="font-weight:400; color:#6B7280;">(${DataStore.escapeHtml(c.role)})</span></div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(DataStore.formatDateTime(c.timestamp))}</div>
                  <div style="margin-top:3px;">${DataStore.escapeHtml(c.comment)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  submitPolicyDecision(policyId, decision) {
    const comment = (document.getElementById("policyReviewComment") || {}).value || "";
    const res = DataStore.decidePolicyVersion(policyId, decision, comment);
    if (!res.ok) {
      App.showToast("Policy Action Blocked", res.error, "error");
      return;
    }
    App.showToast("Policy Updated", `${policyId} v${res.policy.currentVersion} is now ${res.policy.status}.`, "success");
    Navigation.refresh();
  },

  publishPolicy(policyId) {
    const res = DataStore.publishApprovedPolicy(policyId);
    if (!res.ok) {
      App.showToast("Publication Blocked", res.error, "error");
      return;
    }
    App.showToast("Guideline Published", `${policyId} v${res.policy.currentVersion} published. Prior version preserved as Superseded.`, "success");
    Navigation.refresh();
  },

  submitDraftForReview(policyId) {
    const res = DataStore.submitPolicyForReview(policyId);
    if (!res.ok) {
      App.showToast("Submission Blocked", res.error, "error");
      return;
    }
    App.showToast("Submitted for Review", `${policyId} v${res.policy.currentVersion} is now Submitted for Review.`, "success");
    Navigation.refresh();
  },

  openCreatePolicyModal() {
    const depts = DataStore.get().departments.map(d => d.name);
    App.openModal("Create Clinical Protocol / SOP", `
      <form id="createPolicyForm" onsubmit="ApprovalsPoliciesAuditsModule.handleCreatePolicy(event)">
        <div class="hr-auth-field">
          <label>Protocol / SOP Title</label>
          <input type="text" id="newPolTitle" class="form-control" placeholder="e.g., Acute Stroke Thrombolysis Triage Protocol" required>
        </div>
        <div class="mdir-kv-grid">
          <div class="hr-auth-field">
            <label>Category</label>
            <select id="newPolCat" class="form-control">
              <option value="Clinical Protocol">Clinical Protocol</option>
              <option value="SOP">SOP</option>
              <option value="Clinical Guideline">Clinical Guideline</option>
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Responsible Department</label>
            <select id="newPolDept" class="form-control">
              ${depts.map(d => `<option value="${DataStore.escapeHtml(d)}">${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Initial Version</label>
            <input type="text" id="newPolVer" class="form-control font-mono" value="1.0" required>
          </div>
          <div class="hr-auth-field">
            <label>Proposed Effective Date</label>
            <input type="date" id="newPolEff" class="form-control" value="${DataStore.todayDate()}" required>
          </div>
        </div>
        <div class="hr-auth-field">
          <label>Change Summary</label>
          <input type="text" id="newPolSummary" class="form-control" placeholder="Brief summary of scope and clinical governance purpose" required>
        </div>
        <div class="hr-auth-field">
          <label>Protocol / SOP Clinical Content</label>
          <textarea id="newPolContent" class="form-control" rows="4" placeholder="1. Scope\n2. Inclusion / Safety Criteria\n3. Escalation & Monitoring..." required></textarea>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:#374151; cursor:pointer;">
          <input type="checkbox" id="newPolSubmitNow" checked>
          <span>Submit immediately for Medical Director governance review (uncheck to save as Draft)</span>
        </label>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="createPolicyForm" class="btn btn-primary">Create Protocol / SOP</button>
    `);
  },

  handleCreatePolicy(e) {
    e.preventDefault();
    const res = DataStore.createClinicalPolicy({
      title: document.getElementById("newPolTitle").value,
      category: document.getElementById("newPolCat").value,
      department: document.getElementById("newPolDept").value,
      version: document.getElementById("newPolVer").value,
      effectiveDate: document.getElementById("newPolEff").value,
      changeSummary: document.getElementById("newPolSummary").value,
      content: document.getElementById("newPolContent").value,
      submitForReview: document.getElementById("newPolSubmitNow").checked
    });
    if (!res.ok) {
      App.showToast("Cannot Create Protocol", res.error, "error");
      return;
    }
    App.closeModal();
    App.showToast("Protocol Created", `${res.policy.id} (${res.policy.status}) created.`, "success");
    Navigation.navigateTo("policies", { policyId: res.policy.id });
  },

  // =========================================================================
  // MODULE 5 — CLINICAL AUDIT OVERSIGHT (MDIR-P1-005)
  // =========================================================================
  renderAuditsPage(container, params = {}) {
    const db = DataStore.get();
    const activeTab = params.tab || "dashboard";
    const overdueCount = db.auditFollowUps.filter(f => f.status === "Overdue" || (f.status !== "Completed" && f.dueDate < DataStore.todayDate())).length;

    const tabs = [
      { id: "dashboard", label: "Audit Dashboard", icon: "layout-grid" },
      { id: "reports", label: "Audit Reports", icon: "file-search", badge: db.clinicalAudits.length },
      { id: "followups", label: "Follow-up Actions", icon: "list-checks", badge: overdueCount ? `${overdueCount} Overdue` : db.auditFollowUps.length, badgeTone: overdueCount ? "hr-badge-red" : "hr-badge-neutral" }
    ];

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Clinical Audit Oversight</h1>
          <p class="hr-page-subtitle">Read-only source clinical audit reports and separately tracked governance follow-up actions</p>
        </div>
        <div class="hr-header-actions">
          <button type="button" class="btn btn-primary btn-sm" onclick="ApprovalsPoliciesAuditsModule.openNewFollowUpModal()">
            <i data-lucide="plus"></i> Assign Follow-up Action
          </button>
        </div>
      </div>

      <div class="mdir-readonly-banner">
        <i data-lucide="lock" style="width:15px;height:15px;flex-shrink:0;"></i>
        <span>Source clinical audit evidence and findings are strictly read-only. Governance follow-up actions are stored separately. Prototype browser storage is not tamper-proof.</span>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "audits")}
      <div id="auditTabBody"></div>
    `;

    const body = document.getElementById("auditTabBody");
    if (activeTab === "reports") this.renderAuditReportsTab(body);
    else if (activeTab === "followups") this.renderAuditFollowUpsTab(body);
    else this.renderAuditDashboardTab(body);
  },

  renderAuditDashboardTab(container) {
    const db = DataStore.get();
    const completedAudits = db.clinicalAudits.length;
    const allFindings = db.clinicalAudits.flatMap(a => a.findings.map(f => ({ ...f, auditId: a.id, department: a.department, auditType: a.type })));
    const openFindings = allFindings.filter(f => f.status === "Open");
    const highPriorityFindings = openFindings.filter(f => f.severity === "Critical" || f.severity === "High");
    const pendingFollowUps = db.auditFollowUps.filter(f => f.status !== "Completed");
    const overdueFollowUps = pendingFollowUps.filter(f => f.status === "Overdue" || f.dueDate < DataStore.todayDate());

    container.innerHTML = `
      <div class="hr-card">
        <div class="hr-card-header" style="flex-wrap:wrap; gap:12px;">
          <div>
            <h3 class="hr-card-title">Open Clinical Audit Findings (Read-Only Source)</h3>
            <p class="hr-card-subtitle">
              Completed Audits: <strong>${completedAudits}</strong> &bull;
              Open Findings: <strong>${openFindings.length}</strong> (${highPriorityFindings.length} High/Critical) &bull;
              Pending Follow-ups: <strong>${pendingFollowUps.length}</strong> &bull;
              Overdue Actions: <strong style="color:${overdueFollowUps.length ? '#DC2626' : '#16A34A'};">${overdueFollowUps.length}</strong>
            </p>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('audits', { tab: 'reports' })">All Audit Reports</button>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr><th>Finding</th><th>Audit</th><th>Department</th><th>Severity</th><th>Description</th><th style="text-align:right;">Governance Action</th></tr>
            </thead>
            <tbody>
              ${openFindings.map(f => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(f.id)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(f.auditId)}</td>
                  <td>${DataStore.escapeHtml(f.department)}</td>
                  <td><span class="hr-badge ${f.severity === 'Critical' ? 'hr-badge-red' : (f.severity === 'High' ? 'hr-badge-amber' : 'hr-badge-neutral')}">${DataStore.escapeHtml(f.severity)}</span></td>
                  <td>${DataStore.escapeHtml(f.description)}</td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="ApprovalsPoliciesAuditsModule.openNewFollowUpModal('${f.auditId}', '${f.id}')">Create Follow-up</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderAuditReportsTab(container) {
    const db = DataStore.get();
    const f = this.auditFilters;
    const departments = ["All", ...db.departments.map(d => d.name)];
    const filtered = db.clinicalAudits.filter(a => {
      if (f.department !== "All" && a.department !== f.department) return false;
      if (f.search && !`${a.id} ${a.type} ${a.department} ${a.auditor}`.toLowerCase().includes(f.search.toLowerCase())) return false;
      return true;
    });

    container.innerHTML = `
      <div class="hr-card">
        <div class="hr-card-header" style="gap:10px; flex-wrap:wrap;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" class="form-control" style="width:240px;" placeholder="Search audit ID, type, auditor..." value="${DataStore.escapeHtml(f.search)}" oninput="ApprovalsPoliciesAuditsModule.auditFilters.search=this.value; Navigation.refresh();">
            <select class="form-control" style="width:170px;" onchange="ApprovalsPoliciesAuditsModule.auditFilters.department=this.value; Navigation.refresh();">
              ${departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${f.department === d ? "selected" : ""}>Dept: ${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
          </div>
          <span class="hr-badge hr-badge-neutral">Read-Only Evidence</span>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr><th>Audit ID</th><th>Audit Type</th><th>Department</th><th>Date</th><th>Auditor</th><th>Severity</th><th>Compliance Status</th><th style="text-align:right;">View Details</th></tr>
            </thead>
            <tbody>
              ${filtered.map(a => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(a.id)}</td>
                  <td style="font-weight:500;">${DataStore.escapeHtml(a.type)}</td>
                  <td>${DataStore.escapeHtml(a.department)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(a.auditDate)}</td>
                  <td>${DataStore.escapeHtml(a.auditor)}</td>
                  <td><span class="hr-badge ${a.severity === 'Critical' ? 'hr-badge-red' : (a.severity === 'High' ? 'hr-badge-amber' : 'hr-badge-neutral')}">${DataStore.escapeHtml(a.severity)}</span></td>
                  <td><span class="hr-badge ${a.approvedForReporting ? 'hr-badge-green' : 'hr-badge-amber'}">${DataStore.escapeHtml(a.complianceStatus)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="ApprovalsPoliciesAuditsModule.openAuditDrawer('${a.id}')">View Evidence</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openAuditDrawer(auditId) {
    const a = DataStore.get().clinicalAudits.find(x => x.id === auditId);
    if (!a) return;
    App.openDrawer(
      `${a.id} — ${a.type}`,
      `
        <div class="mdir-readonly-banner"><i data-lucide="lock" style="width:14px;height:14px;"></i> Read-only source audit evidence. Editing or deleting source findings is disabled by governance policy.</div>
        <div class="mdir-kv-grid" style="margin-bottom:14px;">
          <div class="mdir-kv-item"><div class="mdir-kv-label">Department</div><div class="mdir-kv-value">${DataStore.escapeHtml(a.department)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Audit Date</div><div class="mdir-kv-value font-mono">${DataStore.escapeHtml(a.auditDate)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Auditor</div><div class="mdir-kv-value">${DataStore.escapeHtml(a.auditor)}</div></div>
          <div class="mdir-kv-item"><div class="mdir-kv-label">Reporting Eligibility</div><div class="mdir-kv-value">${a.approvedForReporting ? "Approved for Official Reports" : "Preliminary (Excluded from Official Reports)"}</div></div>
        </div>
        <div class="mdir-kv-item" style="margin-bottom:14px;"><div class="mdir-kv-label">Supporting Evidence</div><div class="mdir-kv-value">${DataStore.escapeHtml(a.evidenceRef)}</div></div>
        <h5 style="font-size:12.5px; font-weight:700; margin-bottom:8px;">Source Audit Findings</h5>
        ${a.findings.map(f => `
          <div style="border:1px solid #E5E7EB; border-radius:8px; padding:10px; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
              <strong class="font-mono">${DataStore.escapeHtml(f.id)}</strong>
              <div style="display:flex; align-items:center; gap:6px;">
                <span class="hr-badge ${f.severity === 'Critical' ? 'hr-badge-red' : 'hr-badge-amber'}">${DataStore.escapeHtml(f.severity)} &bull; ${DataStore.escapeHtml(f.status)}</span>
                <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="App.closeDrawer(); ApprovalsPoliciesAuditsModule.openNewFollowUpModal('${a.id}', '${f.id}')">+ Create Follow-Up</button>
              </div>
            </div>
            <div style="font-size:12.5px; color:#374151;">${DataStore.escapeHtml(f.description)}</div>
          </div>
        `).join("")}
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>
        <button type="button" class="btn btn-primary" onclick="App.closeDrawer(); ApprovalsPoliciesAuditsModule.openNewFollowUpModal('${a.id}')">Create Follow-up Action</button>
      `,
      "Read-Only Clinical Audit"
    );
  },

  renderAuditFollowUpsTab(container) {
    const db = DataStore.get();
    container.innerHTML = `
      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Governance Follow-up Actions</h3>
            <p class="hr-card-subtitle">Tracked separately from read-only clinical audit records</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('quality')">Open Quality Improvement</button>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr><th>Action ID</th><th>Audit / Finding</th><th>Description</th><th>Responsible Owner</th><th>Due Date</th><th>Status</th><th style="text-align:right;">Update</th></tr>
            </thead>
            <tbody>
              ${db.auditFollowUps.map(f => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(f.id)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(f.auditId)} / ${DataStore.escapeHtml(f.findingId)}</td>
                  <td>
                    <div style="font-weight:500;">${DataStore.escapeHtml(f.description)}</div>
                    ${f.completionEvidence ? `<div style="font-size:11.5px; color:#6B7280; margin-top:2px;">Evidence: ${DataStore.escapeHtml(f.completionEvidence)}</div>` : ""}
                  </td>
                  <td>${DataStore.escapeHtml(f.owner)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(f.dueDate)}</td>
                  <td><span class="hr-badge ${this.statusTone(f.status)}">${DataStore.escapeHtml(f.status)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="ApprovalsPoliciesAuditsModule.openUpdateFollowUpModal('${f.id}')">Update</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewFollowUpModal(auditId = "", findingId = "") {
    const audits = DataStore.get().clinicalAudits;
    App.openModal("Assign Audit Follow-up Action", `
      <form id="newFollowUpForm" onsubmit="ApprovalsPoliciesAuditsModule.handleCreateFollowUp(event)">
        <div class="hr-auth-field">
          <label>Source Clinical Audit</label>
          <select id="fupAuditId" class="form-control" required>
            ${audits.map(a => `<option value="${a.id}" ${a.id === auditId ? "selected" : ""}>${DataStore.escapeHtml(a.id)} — ${DataStore.escapeHtml(a.type)} (${DataStore.escapeHtml(a.department)})</option>`).join("")}
          </select>
        </div>
        <div class="hr-auth-field">
          <label>Finding Reference</label>
          <input type="text" id="fupFindingId" class="form-control font-mono" value="${DataStore.escapeHtml(findingId || "FND-01A")}" required>
        </div>
        <div class="hr-auth-field">
          <label>Follow-up Action Description</label>
          <textarea id="fupDesc" class="form-control" rows="3" placeholder="Specify required corrective verification or audit spot-check..." required></textarea>
        </div>
        <div class="mdir-kv-grid">
          <div class="hr-auth-field">
            <label>Responsible Owner</label>
            <input type="text" id="fupOwner" class="form-control" placeholder="e.g., Prof. Kojo Mensah" required>
          </div>
          <div class="hr-auth-field">
            <label>Due Date</label>
            <input type="date" id="fupDueDate" class="form-control" value="2026-12-15" required>
          </div>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="newFollowUpForm" class="btn btn-primary">Assign Follow-up</button>
    `);
  },

  handleCreateFollowUp(e) {
    e.preventDefault();
    const res = DataStore.createAuditFollowUp({
      auditId: document.getElementById("fupAuditId").value,
      findingId: document.getElementById("fupFindingId").value,
      description: document.getElementById("fupDesc").value,
      owner: document.getElementById("fupOwner").value,
      dueDate: document.getElementById("fupDueDate").value
    });
    if (!res.ok) {
      App.showToast("Cannot Create Follow-up", res.error, "error");
      return;
    }
    App.closeModal();
    App.showToast("Follow-up Assigned", `${res.followUp.id} created separately from read-only source audit.`, "success");
    Navigation.navigateTo("audits", { tab: "followups" });
  },

  openUpdateFollowUpModal(followUpId) {
    const f = DataStore.get().auditFollowUps.find(x => x.id === followUpId);
    if (!f) return;
    App.openModal(`Update Follow-up ${f.id}`, `
      <form id="updFollowUpForm" onsubmit="ApprovalsPoliciesAuditsModule.handleUpdateFollowUp(event, '${f.id}')">
        <div class="hr-auth-field">
          <label>Status</label>
          <select id="updFupStatus" class="form-control">
            ${["Assigned", "In Progress", "Overdue", "Completed"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </div>
        <div class="hr-auth-field">
          <label>Completion / Monitoring Evidence</label>
          <textarea id="updFupEvidence" class="form-control" rows="3">${DataStore.escapeHtml(f.completionEvidence || "")}</textarea>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="updFollowUpForm" class="btn btn-primary">Save Progress</button>
    `);
  },

  handleUpdateFollowUp(e, followUpId) {
    e.preventDefault();
    const res = DataStore.updateAuditFollowUp(
      followUpId,
      document.getElementById("updFupStatus").value,
      document.getElementById("updFupEvidence").value
    );
    if (!res.ok) {
      App.showToast("Update Failed", res.error, "error");
      return;
    }
    App.closeModal();
    App.showToast("Follow-up Updated", `${followUpId} status updated to ${res.followUp.status}.`, "success");
    Navigation.refresh();
  },

  statusTone(status) {
    if (!status) return "hr-badge-neutral";
    const s = status.toLowerCase();
    if (s.includes("approved") || s.includes("published") || s.includes("completed") || s.includes("active") || s.includes("closed")) return "hr-badge-green";
    if (s.includes("rejected") || s.includes("overdue") || s.includes("critical") || s.includes("revoked")) return "hr-badge-red";
    if (s.includes("pending") || s.includes("review") || s.includes("revision") || s.includes("progress")) return "hr-badge-amber";
    return "hr-badge-neutral";
  }
};

window.ApprovalsPoliciesAuditsModule = ApprovalsPoliciesAuditsModule;
