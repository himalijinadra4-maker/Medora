/**
 * RECRUITMENT-EXIT.JS
 * Module 2: Recruitment & Hiring (#recruitment)
 * Module 4: Employment Management (#employment)
 * Module 14: Exit & Clearance (#exit)
 */

const RecruitmentExitModule = {
  recTab: "pipeline", // pipeline | jobs
  empFilterStatus: "All",
  empFilterType: "All",
  exitTab: "list", // list | clearance
  exitFilterStage: "All",
  exitSearch: "",

  PIPELINE_STAGES: [
    "Applied", "Screening", "Shortlisted", "Interview", "Selected",
    "Offer Sent", "Offer Accepted", "Verification", "Hired",
    "Rejected", "Withdrawn", "Offer Declined"
  ],

  EMPLOYMENT_TYPES: ["Full-Time", "Part-Time", "Visiting Consultant", "Contract", "Locum", "Temporary"],
  EMPLOYMENT_STATUSES: ["Active", "Probation", "On Leave", "Suspended", "Notice Period", "Resigned", "Terminated"],

  // =========================================================================
  // MODULE 2: RECRUITMENT & HIRING
  // =========================================================================
  renderRecruitmentPage(container, params = {}) {
    if (params.tab) this.recTab = params.tab;
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const jobs = (db.recruitmentJobs || []).filter(j => j.facility === facility);
    const jobIds = new Set(jobs.map(j => j.id));
    const candidates = (db.candidates || []).filter(c => jobIds.has(c.jobId));

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Recruitment &amp; Hiring</h1>
          <div class="hr-page-meta"><span>${DataStore.escapeHtml(facility)}</span> &bull; <span>Hiring → Existing Medora Identity Linkage</span></div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-secondary" onclick="RecruitmentExitModule.openNewCandidateModal()">+ Add Candidate</button>
          <button type="button" class="btn btn-primary" onclick="RecruitmentExitModule.openNewJobModal()">+ Create Job Request</button>
        </div>
      </div>

      ${Navigation.renderTabs([
        { id: "pipeline", label: "Candidate Pipeline", icon: "users" },
        { id: "jobs", label: "Job Requests & Approvals", icon: "briefcase" }
      ], this.recTab, "recruitment")}

      ${this.recTab === "jobs" ? `
        <div class="hr-card">
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Job Title</th><th>Department</th><th>Type</th><th>Vacancies</th><th>Licence Req</th><th>Compensation Range</th><th>Deadline</th><th>Approval Status</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${jobs.map(j => `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(j.title)}</strong></td>
                    <td>${DataStore.escapeHtml(j.department)}</td>
                    <td>${DataStore.escapeHtml(j.employmentType)}</td>
                    <td class="font-mono">${j.vacancies}</td>
                    <td>${DataStore.escapeHtml(j.licenceReq)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(j.compRange)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(j.deadline)}</td>
                    <td><span class="hr-badge ${j.approvalStatus.includes('Posted') ? 'hr-badge-green' : 'hr-badge-amber'}">${DataStore.escapeHtml(j.approvalStatus)}</span></td>
                    <td class="text-right">
                      ${j.approvalStatus === "Pending Department Approval"
                        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RecruitmentExitModule.approveJobDept('${j.id}')">Dept Manager Approve</button>`
                        : (j.approvalStatus !== "HR Approved (Posted)"
                            ? `<button type="button" class="btn btn-primary btn-sm" onclick="RecruitmentExitModule.approveJob('${j.id}')">HR Approve &amp; Post</button>`
                            : `<span style="font-size:12px; color:#6B7280;">Posted</span>`)}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="hr-card">
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Candidate</th><th>Applied Role</th><th>Qualifications</th><th>Expected Comp</th><th>Stage</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${candidates.map(c => {
                  const job = jobs.find(j => j.id === c.jobId) || {};
                  const tone = c.stage === "Hired" ? "hr-badge-green" : (["Rejected", "Withdrawn", "Offer Declined"].includes(c.stage) ? "hr-badge-red" : "hr-badge-amber");
                  return `
                    <tr>
                      <td><strong>${DataStore.escapeHtml(c.fullName)}</strong><div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(c.email)}</div></td>
                      <td>${DataStore.escapeHtml(job.title || c.jobId)}</td>
                      <td>${DataStore.escapeHtml(c.qualifications)}</td>
                      <td class="font-mono">${DataStore.escapeHtml(c.expectedComp)}</td>
                      <td><span class="hr-badge ${tone}">${DataStore.escapeHtml(c.stage)}</span></td>
                      <td class="text-right" style="white-space:nowrap;">
                        ${["Offer Accepted", "Verification", "Hired"].includes(c.stage) ? `
                          <button type="button" class="btn btn-primary btn-sm" style="margin-right:4px;" onclick="StaffLicencesModule.initOnboarding(); if('${c.linkedMpiId}') StaffLicencesModule.selectOnboardingMpi('${c.linkedMpiId}'); Navigation.navigateTo('staff');">Start Onboarding</button>
                        ` : ""}
                        <button type="button" class="btn btn-secondary btn-sm" onclick="RecruitmentExitModule.openCandidateDrawer('${c.id}')">Manage</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  },

  approveJobDept(jobId) {
    const user = Auth.getCurrentUser();
    if (!user) return;
    const job = DataStore.get().recruitmentJobs.find(j => j.id === jobId);
    if (!job) return;
    job.approvalStatus = "Pending HR Approval";
    job.deptApprovedBy = user.name;
    job.deptApprovedAt = DataStore.TODAY;
    DataStore.save();
    DataStore.logAudit("Recruitment", "Department Approved Requisition", `${job.title} (${job.id}) -> Pending HR Approval`);
    App.showToast("Department Approved", `${job.title} forwarded to HR for final posting approval.`, "info");
    Navigation.refresh();
  },

  approveJob(jobId) {
    const user = Auth.getCurrentUser();
    if (!user || !user.canApproveRecruitment) {
      App.showToast("Access Denied", "Only authorized HR/Executive approvers can publish job postings.", "error");
      return;
    }
    const job = DataStore.get().recruitmentJobs.find(j => j.id === jobId);
    if (!job) return;
    if (job.approvalStatus === "Pending Department Approval") {
      App.showToast("Department Sign-Off Required", "Complete Step 1 (Department Manager Approval) before HR final posting.", "warning");
      return;
    }
    job.approvalStatus = "HR Approved (Posted)";
    job.hrApprovedBy = user.name;
    job.hrApprovedAt = DataStore.TODAY;
    DataStore.save();
    DataStore.logAudit("Recruitment", "HR Approved & Posted Job", `Posted ${job.title} (${job.id})`);
    App.showToast("Job Posted", `${job.title} is now open for candidates.`, "success");
    Navigation.refresh();
  },

  openNewJobModal() {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    App.openModal("Create Job Request", `
      <form id="newJobForm" onsubmit="RecruitmentExitModule.handleCreateJob(event)">
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Job Title *</label><input type="text" id="njTitle" class="form-control" required></div>
          <div class="hr-auth-field"><label>Department</label><select id="njDept" class="form-control">${db.departments.map(d => `<option>${DataStore.escapeHtml(d)}</option>`).join("")}</select></div>
          <div class="hr-auth-field"><label>Facility</label><input type="text" id="njFac" class="form-control" value="${DataStore.escapeHtml(facility)}" readonly></div>
          <div class="hr-auth-field"><label>Vacancies</label><input type="number" id="njVac" class="form-control" min="1" value="1"></div>
          <div class="hr-auth-field"><label>Employment Type</label><select id="njType" class="form-control">${this.EMPLOYMENT_TYPES.map(t => `<option>${t}</option>`).join("")}</select></div>
          <div class="hr-auth-field"><label>Required Qualifications</label><input type="text" id="njQual" class="form-control" placeholder="e.g., BSc Nursing"></div>
          <div class="hr-auth-field"><label>Required Experience</label><input type="text" id="njExp" class="form-control" placeholder="e.g., 2+ years"></div>
          <div class="hr-auth-field"><label>Professional Licence Req</label><input type="text" id="njLic" class="form-control" placeholder="e.g., NMC Pin"></div>
          <div class="hr-auth-field"><label>Compensation Range</label><input type="text" id="njComp" class="form-control" placeholder="e.g., GHS 5,000 - 6,500"></div>
          <div class="hr-auth-field"><label>Shift Requirements</label><input type="text" id="njShift" class="form-control" value="Morning / Evening"></div>
          <div class="hr-auth-field"><label>Reporting Manager</label><input type="text" id="njMgr" class="form-control" value="Department Head"></div>
          <div class="hr-auth-field"><label>Application Deadline</label><input type="date" id="njDead" class="form-control" value="2026-12-31"></div>
        </div>
        <div class="hr-auth-field"><label>Job Description</label><input type="text" id="njDesc" class="form-control" required></div>
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button type="submit" form="newJobForm" class="btn btn-primary">Submit Job Request</button>`);
  },

  handleCreateJob(e) {
    e.preventDefault();
    const db = DataStore.get();
    db.recruitmentJobs.unshift({
      id: DataStore.uid("JOB"),
      title: document.getElementById("njTitle").value.trim(),
      department: document.getElementById("njDept").value,
      facility: document.getElementById("njFac").value,
      vacancies: Number(document.getElementById("njVac").value) || 1,
      employmentType: document.getElementById("njType").value,
      qualifications: document.getElementById("njQual").value.trim(),
      experience: document.getElementById("njExp").value.trim(),
      licenceReq: document.getElementById("njLic").value.trim(),
      compRange: document.getElementById("njComp").value.trim(),
      shiftReq: document.getElementById("njShift").value.trim(),
      reportingManager: document.getElementById("njMgr").value.trim(),
      deadline: document.getElementById("njDead").value,
      description: document.getElementById("njDesc").value.trim(),
      approvalStatus: "Pending Department Approval"
    });
    DataStore.save();
    App.closeModal();
    App.showToast("Job Request Created", "Submitted for Department & HR approval.", "success");
    Navigation.refresh();
  },

  openNewCandidateModal() {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const jobs = db.recruitmentJobs.filter(j => j.facility === facility);
    App.openModal("Add Candidate", `
      <form id="newCanForm" onsubmit="RecruitmentExitModule.handleCreateCandidate(event)">
        <div class="hr-auth-field"><label>Job Opening</label><select id="ncJob" class="form-control">${jobs.map(j => `<option value="${j.id}">${DataStore.escapeHtml(j.title)}</option>`).join("")}</select></div>
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Full Name *</label><input type="text" id="ncName" class="form-control" required></div>
          <div class="hr-auth-field"><label>Email *</label><input type="email" id="ncEmail" class="form-control" required></div>
          <div class="hr-auth-field"><label>Phone</label><input type="text" id="ncPhone" class="form-control"></div>
          <div class="hr-auth-field"><label>Qualifications</label><input type="text" id="ncQual" class="form-control"></div>
          <div class="hr-auth-field"><label>Experience</label><input type="text" id="ncExp" class="form-control"></div>
          <div class="hr-auth-field"><label>Expected Compensation</label><input type="text" id="ncComp" class="form-control"></div>
        </div>
        <div class="hr-auth-field" style="margin-top:8px;">
          <label>Resume / CV Document * (PDF, DOC, DOCX, JPG, PNG)</label>
          <input type="file" id="ncResume" class="form-control" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" required>
        </div>
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button type="submit" form="newCanForm" class="btn btn-primary">Add Candidate</button>`);
  },

  handleCreateCandidate(e) {
    e.preventDefault();
    const db = DataStore.get();
    const canId = DataStore.uid("CAN");
    const fileInput = document.getElementById("ncResume");
    const file = fileInput && fileInput.files && fileInput.files[0];

    const finalizeCreate = (resumeFileName = "", resumeDocId = "") => {
      db.candidates.unshift({
        id: canId,
        jobId: document.getElementById("ncJob").value,
        fullName: document.getElementById("ncName").value.trim(),
        email: document.getElementById("ncEmail").value.trim(),
        phone: document.getElementById("ncPhone").value.trim(),
        qualifications: document.getElementById("ncQual").value.trim(),
        experience: document.getElementById("ncExp").value.trim(),
        expectedComp: document.getElementById("ncComp").value.trim(),
        resumeFileName,
        resumeDocId,
        stage: "Applied",
        linkedMpiId: "",
        feedback: "",
        history: [`Applied (${DataStore.TODAY})`]
      });
      DataStore.save();
      DataStore.logAudit("Recruitment", "Added Candidate", `Added ${document.getElementById("ncName").value.trim()} (${canId})${resumeFileName ? ` with resume ${resumeFileName}` : ""}`);
      App.closeModal();
      App.showToast("Candidate Added", "Added to Applied pipeline stage.", "success");
      Navigation.refresh();
    };

    if (file && typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        let docId = "";
        if (window.StaffLicencesModule && typeof StaffLicencesModule.saveDocumentRecordAsync === "function") {
          const saved = await StaffLicencesModule.saveDocumentRecordAsync({
            staffId: canId,
            category: "Recruitment & Resume Documents",
            title: `Candidate Resume — ${document.getElementById("ncName").value.trim()}`,
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
            fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
            dataUrl: evt.target.result,
            verificationStatus: "Pending"
          });
          if (saved && saved.id) docId = saved.id;
        }
        finalizeCreate(file.name, docId);
      };
      reader.readAsDataURL(file);
    } else {
      finalizeCreate(file ? file.name : "", "");
    }
  },

  openCandidateDrawer(canId) {
    const db = DataStore.get();
    const c = db.candidates.find(x => x.id === canId);
    if (!c) return;
    const resumeDocs = (db.documents || []).filter(d => d.staffId === c.id || (c.resumeDocId && d.id === c.resumeDocId));
    App.openDrawer("Candidate Profile", c.fullName, `
      <div class="hr-kv-grid" style="margin-bottom:14px;">
        <div class="hr-kv-item"><label>Email</label><div>${DataStore.escapeHtml(c.email)}</div></div>
        <div class="hr-kv-item"><label>Phone</label><div>${DataStore.escapeHtml(c.phone)}</div></div>
        <div class="hr-kv-item"><label>Qualifications</label><div>${DataStore.escapeHtml(c.qualifications)}</div></div>
        <div class="hr-kv-item"><label>Experience</label><div>${DataStore.escapeHtml(c.experience)}</div></div>
        <div class="hr-kv-item"><label>Expected Comp</label><div>${DataStore.escapeHtml(c.expectedComp)}</div></div>
        <div class="hr-kv-item"><label>Current Stage</label><div>${DataStore.escapeHtml(c.stage)}</div></div>
      </div>

      <div style="margin-bottom:14px; padding:10px 12px; border:1px solid var(--border); border-radius:6px;">
        <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Resume / CV Document</div>
        ${resumeDocs.length > 0 ? `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span style="font-size:12.5px;"><strong>${DataStore.escapeHtml(resumeDocs[0].fileName)}</strong></span>
            ${window.StaffLicencesModule && StaffLicencesModule.openDocumentPreviewModal ? `<button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openDocumentPreviewModal('${resumeDocs[0].id}')">Preview Resume</button>` : ""}
          </div>
        ` : (c.resumeFileName ? `<div style="font-size:12.5px;">Uploaded: <strong>${DataStore.escapeHtml(c.resumeFileName)}</strong></div>` : `<div style="font-size:12px; color:var(--text-muted);">No resume uploaded yet.</div>`)}
      </div>

      <div class="hr-auth-field">
        <label>Move Pipeline Stage</label>
        <select id="canStageSel" class="form-control">
          ${this.PIPELINE_STAGES.map(st => `<option ${c.stage === st ? 'selected' : ''}>${st}</option>`).join("")}
        </select>
      </div>
      <div class="hr-auth-field">
        <label>Interview Feedback / Notes</label>
        <input type="text" id="canFeedback" class="form-control" value="${DataStore.escapeHtml(c.feedback || '')}">
      </div>
      <div style="display:flex; gap:8px; margin-bottom:16px;">
        <button type="button" class="btn btn-primary btn-sm" onclick="RecruitmentExitModule.updateCandidateStage('${c.id}')">Update Stage</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeDrawer(); StaffLicencesModule.initOnboarding(); if('${c.linkedMpiId}') StaffLicencesModule.selectOnboardingMpi('${c.linkedMpiId}'); Navigation.navigateTo('staff');">Onboard to Staff Records →</button>
      </div>

      <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Recruitment History</div>
      <ul style="list-style:none; padding:0; display:flex; flex-direction:column; gap:5px;">
        ${(c.history || []).map(h => `<li style="font-size:12px; padding:5px 8px; border:1px solid #E5E7EB; border-radius:6px;">${DataStore.escapeHtml(h)}</li>`).join("")}
      </ul>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>`);
  },

  updateCandidateStage(canId) {
    const db = DataStore.get();
    const c = db.candidates.find(x => x.id === canId);
    if (!c) return;
    const newStage = document.getElementById("canStageSel").value;
    c.feedback = document.getElementById("canFeedback").value;
    if (c.stage !== newStage) {
      c.stage = newStage;
      c.history.push(`${newStage} (${DataStore.TODAY})`);
    }
    DataStore.save();
    DataStore.logAudit("Recruitment", "Updated Candidate Stage", `${c.fullName} moved to ${newStage}`);
    App.showToast("Candidate Updated", `${c.fullName} is now in ${newStage}.`, "success");
    this.openCandidateDrawer(canId);
    Navigation.refresh();
  },

  // =========================================================================
  // MODULE 4: EMPLOYMENT MANAGEMENT
  // =========================================================================
  renderEmploymentPage(container) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staff = db.staffRecords.filter(s =>
      s.facility === facility &&
      (this.empFilterStatus === "All" || s.status === this.empFilterStatus) &&
      (this.empFilterType === "All" || s.contractType === this.empFilterType)
    );

    const probationCount = db.staffRecords.filter(s => s.facility === facility && s.status === "Probation").length;
    const expContracts = db.staffRecords.filter(s => s.facility === facility && s.contractEnd && s.contractEnd !== "Permanent").length;

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Employment &amp; Contract Review Queue</h1>
          <div class="hr-page-meta"><span>${DataStore.escapeHtml(facility)}</span> &bull; <span>Probation (${probationCount}), Fixed-Term Contracts (${expContracts}) &amp; Employee Drawer Shortcuts</span></div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-secondary" onclick="Navigation.navigateTo('staff')">Open Staff Directory</button>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-filter-bar">
          <select class="form-control" onchange="RecruitmentExitModule.empFilterType=this.value; Navigation.refresh();">
            <option value="All">All Employment Types</option>
            ${this.EMPLOYMENT_TYPES.map(t => `<option ${this.empFilterType === t ? 'selected' : ''}>${t}</option>`).join("")}
          </select>
          <select class="form-control" onchange="RecruitmentExitModule.empFilterStatus=this.value; Navigation.refresh();">
            <option value="All">All Employment Statuses</option>
            ${this.EMPLOYMENT_STATUSES.map(st => `<option ${this.empFilterStatus === st ? 'selected' : ''}>${st}</option>`).join("")}
          </select>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee ID</th><th>Professional ID</th><th>Name</th><th>Department &amp; Role</th><th>Employment Type</th><th>Joining Date</th><th>Contract End</th><th>Manager</th><th>Status</th><th class="text-right">Action</th></tr></thead>
            <tbody>
              ${staff.map(s => {
                const stTone = s.status === "Active" ? "hr-badge-green" : (["Suspended", "Resigned", "Terminated"].includes(s.status) ? "hr-badge-red" : "hr-badge-amber");
                return `
                  <tr>
                    <td class="font-mono font-semibold">${DataStore.escapeHtml(s.id)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(s.mpiId)}</td>
                    <td><strong>${DataStore.escapeHtml(s.fullName)}</strong></td>
                    <td>${DataStore.escapeHtml(s.department)} &bull; ${DataStore.escapeHtml(s.designation)}</td>
                    <td>${DataStore.escapeHtml(s.contractType)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(s.startDate)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(s.contractEnd || "Permanent")}</td>
                    <td>${DataStore.escapeHtml(s.reportingManager)}</td>
                    <td><span class="hr-badge ${stTone}">${DataStore.escapeHtml(s.status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openEmployeeDrawer('${s.id}', 'contract')">Manage</button>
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

  // =========================================================================
  // MODULE 14: RESIGNATION LIST & EXIT MANAGEMENT
  // =========================================================================
  _daysRemaining(lastWorkingDay) {
    if (!lastWorkingDay) return null;
    const today = new Date(`${DataStore.TODAY}T00:00:00Z`);
    const lwd = new Date(`${lastWorkingDay}T00:00:00Z`);
    if (isNaN(today.getTime()) || isNaN(lwd.getTime())) return null;
    return Math.ceil((lwd - today) / (1000 * 60 * 60 * 24));
  },

  _exitStageBadge(stage) {
    if (stage === "Completed") return "hr-badge-green";
    if (stage === "Withdrawn") return "hr-badge-neutral";
    if (stage === "Manager Approval" || stage === "HR Review") return "hr-badge-amber";
    return "hr-badge-blue";
  },

  renderExitPage(container, params = {}) {
    if (params.tab) this.exitTab = params.tab;
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const allList = (db.exitRequests || []).filter(x => x.facility === facility);

    const kpiTotal = allList.length;
    const kpiMgr = allList.filter(x => x.stage === "Manager Approval").length;
    const kpiHr = allList.filter(x => x.stage === "HR Review").length;
    const kpiNotice = allList.filter(x => x.stage === "Notice Period" || x.stage === "Clearance").length;
    const kpiDone = allList.filter(x => x.stage === "Completed").length;

    const q = (this.exitSearch || "").trim().toLowerCase();
    const filtered = allList.filter(ex => {
      if (this.exitFilterStage !== "All" && ex.stage !== this.exitFilterStage) return false;
      if (!q) return true;
      const emp = db.staffRecords.find(s => s.id === ex.staffId) || {};
      return (
        (ex.id || "").toLowerCase().includes(q) ||
        (ex.staffId || "").toLowerCase().includes(q) ||
        (emp.fullName || "").toLowerCase().includes(q) ||
        (emp.department || "").toLowerCase().includes(q) ||
        (ex.reason || "").toLowerCase().includes(q)
      );
    });

    const tabsHtml = Navigation.renderTabs([
      { id: "list", label: "Resignation List", badge: allList.length },
      { id: "clearance", label: "Clearance & Handover", badge: allList.filter(x => x.stage !== "Completed" && x.stage !== "Withdrawn").length }
    ], this.exitTab, "#exit");

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Exit &amp; Clearance — Resignation List</h1>
          <div class="hr-page-meta"><span>Resignation Request → Manager Approval → HR Review → Notice Period → Clearance → Completed</span></div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-primary" onclick="RecruitmentExitModule.openNewExitModal()">+ Start Exit / Resignation</button>
        </div>
      </div>

      <div class="hr-kpi-grid" style="grid-template-columns: repeat(5, minmax(0, 1fr)); margin-bottom:16px;">
        <div class="hr-kpi-card"><div class="hr-kpi-label">Total Resignations</div><div class="hr-kpi-value">${kpiTotal}</div><div class="hr-kpi-sub">All recorded requests</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">Pending Manager</div><div class="hr-kpi-value">${kpiMgr}</div><div class="hr-kpi-sub">Awaiting line approval</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">Pending HR Review</div><div class="hr-kpi-value">${kpiHr}</div><div class="hr-kpi-sub">Confirm notice &amp; LWD</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">In Notice Period</div><div class="hr-kpi-value">${kpiNotice}</div><div class="hr-kpi-sub">Active handover &amp; clearance</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">Completed / Resigned</div><div class="hr-kpi-value">${kpiDone}</div><div class="hr-kpi-sub">Offboarded &amp; cleared</div></div>
      </div>

      ${tabsHtml}

      <div class="hr-card" style="margin-bottom:14px; padding:12px 16px;">
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <input type="text" id="exitSearchInput" class="form-control" style="max-width:280px;" placeholder="Search employee, ID, department, reason..." value="${DataStore.escapeHtml(this.exitSearch)}" oninput="RecruitmentExitModule.exitSearch = this.value; RecruitmentExitModule.renderExitPage(document.getElementById('pageContent'));">
          <select id="exitStageFilter" class="form-control" style="max-width:210px;" onchange="RecruitmentExitModule.exitFilterStage = this.value; RecruitmentExitModule.renderExitPage(document.getElementById('pageContent'));">
            ${["All", "Manager Approval", "HR Review", "Notice Period", "Clearance", "Completed", "Withdrawn"].map(st => `<option value="${st}" ${this.exitFilterStage === st ? "selected" : ""}>${st === "All" ? "All Stages" : st}</option>`).join("")}
          </select>
          ${(this.exitSearch || this.exitFilterStage !== "All") ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RecruitmentExitModule.exitSearch=''; RecruitmentExitModule.exitFilterStage='All'; RecruitmentExitModule.renderExitPage(document.getElementById('pageContent'));">Reset Filters</button>` : ""}
        </div>
      </div>

      ${this.exitTab === "list" ? `
        <div class="hr-card">
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Exit ID</th><th>Employee</th><th>Department / Role</th><th>Reason</th><th>Submitted</th><th>Last Working Day</th><th>Stage</th><th>Clearance</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${filtered.length === 0 ? `<tr><td colspan="9" class="text-center" style="padding:24px; color:var(--text-muted);">No resignation requests match the current filter.</td></tr>` : filtered.map(ex => {
                  const emp = db.staffRecords.find(s => s.id === ex.staffId) || {};
                  const cl = ex.clearance || {};
                  const doneCount = [cl.itAccess, cl.financeSettlement, cl.clinicalAssets, cl.hrExitInterview].filter(Boolean).length;
                  const daysLeft = this._daysRemaining(ex.lastWorkingDay);
                  const daysBadge = (ex.stage !== "Completed" && ex.stage !== "Withdrawn" && daysLeft !== null)
                    ? `<div style="font-size:11px; color:var(--text-muted);">${daysLeft >= 0 ? `${daysLeft}d left` : `${Math.abs(daysLeft)}d overdue`}</div>`
                    : "";
                  const tone = this._exitStageBadge(ex.stage);
                  return `
                    <tr>
                      <td class="font-mono font-semibold">${DataStore.escapeHtml(ex.id)}</td>
                      <td>
                        <strong>${DataStore.escapeHtml(emp.fullName || ex.staffId)}</strong>
                        <div class="font-mono" style="font-size:11px; color:var(--text-muted);">${DataStore.escapeHtml(ex.staffId)}</div>
                      </td>
                      <td>
                        <div>${DataStore.escapeHtml(emp.department || "—")}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${DataStore.escapeHtml(emp.profession || emp.jobTitle || "—")}</div>
                      </td>
                      <td>${DataStore.escapeHtml(ex.reason)}</td>
                      <td class="font-mono">${DataStore.escapeHtml(ex.submissionDate)}</td>
                      <td class="font-mono">
                        <div>${DataStore.escapeHtml(ex.lastWorkingDay)}</div>
                        ${daysBadge}
                      </td>
                      <td><span class="hr-badge ${tone}">${DataStore.escapeHtml(ex.stage)}</span></td>
                      <td class="font-mono">${doneCount} / 4 cleared</td>
                      <td class="text-right">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="RecruitmentExitModule.openExitDrawer('${ex.id}')">Manage</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="hr-card">
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Exit ID</th><th>Employee</th><th>Stage</th><th>IT Access</th><th>Finance</th><th>Clinical Assets</th><th>Exit Interview</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${filtered.filter(x => x.stage !== "Withdrawn").map(ex => {
                  const emp = db.staffRecords.find(s => s.id === ex.staffId) || {};
                  const cl = ex.clearance || {};
                  const badge = (ok) => `<span class="hr-badge ${ok ? "hr-badge-green" : "hr-badge-neutral"}">${ok ? "Cleared" : "Pending"}</span>`;
                  return `
                    <tr>
                      <td class="font-mono font-semibold">${DataStore.escapeHtml(ex.id)}</td>
                      <td><strong>${DataStore.escapeHtml(emp.fullName || ex.staffId)}</strong></td>
                      <td><span class="hr-badge ${this._exitStageBadge(ex.stage)}">${DataStore.escapeHtml(ex.stage)}</span></td>
                      <td>${badge(cl.itAccess)}</td>
                      <td>${badge(cl.financeSettlement)}</td>
                      <td>${badge(cl.clinicalAssets)}</td>
                      <td>${badge(cl.hrExitInterview)}</td>
                      <td class="text-right">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="RecruitmentExitModule.openExitDrawer('${ex.id}')">Manage</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  },

  openNewExitModal() {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staff = db.staffRecords.filter(s => s.facility === facility && s.status !== "Resigned" && s.status !== "Terminated");
    App.openModal("Start Exit / Resignation", `
      <form id="newExitForm" onsubmit="RecruitmentExitModule.handleCreateExit(event)">
        <div class="hr-auth-field"><label>Employee</label><select id="exStaff" class="form-control">${staff.map(s => `<option value="${s.id}">${DataStore.escapeHtml(s.fullName)} (${s.id})</option>`).join("")}</select></div>
        <div class="hr-auth-field"><label>Last Working Day</label><input type="date" id="exLastDay" class="form-control" value="2026-12-31" required></div>
        <div class="hr-auth-field"><label>Reason *</label><input type="text" id="exReason" class="form-control" required></div>
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button type="submit" form="newExitForm" class="btn btn-primary">Submit Resignation</button>`);
  },

  handleCreateExit(e) {
    e.preventDefault();
    const db = DataStore.get();
    const staffId = document.getElementById("exStaff").value;
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (emp) emp.status = "Notice Period";
    db.exitRequests.unshift({
      id: DataStore.uid("EXT"),
      staffId,
      facility: DataStore.getActiveFacility(),
      reason: document.getElementById("exReason").value.trim(),
      submissionDate: DataStore.TODAY,
      lastWorkingDay: document.getElementById("exLastDay").value,
      stage: "Manager Approval",
      managerApproved: false,
      hrReviewed: false,
      clearance: { itAccess: false, financeSettlement: false, clinicalAssets: false, hrExitInterview: false }
    });
    DataStore.save();
    DataStore.logAudit("Exit", "Initiated Resignation", `Submitted resignation request for ${staffId}`);
    App.closeModal();
    App.showToast("Exit Started", "Resignation added to Manager Approval queue.", "info");
    Navigation.refresh();
  },

  openExitDrawer(exitId) {
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    const emp = db.staffRecords.find(s => s.id === ex.staffId) || {};
    const cl = ex.clearance || {};
    const docs = (db.documents || []).filter(d => d.staffId === ex.staffId && d.category === "Resignation Documents");
    const isClosed = ex.stage === "Completed" || ex.stage === "Withdrawn";

    App.openDrawer("Resignation & Exit Management", `${emp.fullName || ex.staffId} (${ex.id})`, `
      <div class="hr-kv-grid" style="margin-bottom:14px;">
        <div class="hr-kv-item"><label>Current Stage</label><div><span class="hr-badge ${this._exitStageBadge(ex.stage)}">${DataStore.escapeHtml(ex.stage)}</span></div></div>
        <div class="hr-kv-item"><label>Employee Status</label><div>${DataStore.escapeHtml(emp.status || "—")}</div></div>
        <div class="hr-kv-item"><label>Submitted</label><div class="font-mono">${DataStore.escapeHtml(ex.submissionDate)}</div></div>
        <div class="hr-kv-item"><label>Last Working Day</label><div class="font-mono">${DataStore.escapeHtml(ex.lastWorkingDay)}</div></div>
      </div>

      <div style="margin-bottom:14px; padding:10px 12px; border:1px solid var(--border); border-radius:6px; background:var(--surface-subtle);">
        <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:4px;">Resignation Reason</div>
        <div style="font-size:13px;">${DataStore.escapeHtml(ex.reason)}</div>
      </div>

      ${ex.stage === "Manager Approval" ? `
        <div style="margin-bottom:14px; padding:12px; border:1px solid var(--border); border-radius:6px;">
          <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Step 1: Department Manager Approval</div>
          <p style="font-size:12px; color:var(--text-muted); margin:0 0 10px 0;">Approve this resignation to forward it to HR Review.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="RecruitmentExitModule.approveExitManager('${ex.id}')">Approve as Manager</button>
        </div>
      ` : ""}

      ${ex.stage === "HR Review" ? `
        <div style="margin-bottom:14px; padding:12px; border:1px solid var(--border); border-radius:6px;">
          <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Step 2: HR Review &amp; Notice Period Confirmation</div>
          <div class="hr-auth-field" style="margin-bottom:10px;">
            <label>Confirm / Adjust Last Working Day</label>
            <input type="date" id="exDrawerLastDay" class="form-control" value="${DataStore.escapeHtml(ex.lastWorkingDay)}">
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="RecruitmentExitModule.confirmExitHrReview('${ex.id}')">Confirm HR Review &amp; Start Notice Period</button>
        </div>
      ` : ""}

      <div style="margin-bottom:16px; padding:12px; border:1px solid var(--border); border-radius:6px;">
        <div style="font-size:12px; font-weight:700; margin-bottom:8px;">Resignation Letter / Handover Document</div>
        ${docs.length > 0 ? `<div style="margin-bottom:8px; font-size:12px;">Uploaded: <strong>${DataStore.escapeHtml(docs[0].fileName)}</strong> (${DataStore.escapeHtml(docs[0].uploadedAt || DataStore.TODAY)})</div>` : `<div style="margin-bottom:8px; font-size:12px; color:var(--text-muted);">No resignation document uploaded yet.</div>`}
        ${!isClosed ? `<input type="file" id="exDocFileInput" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onchange="RecruitmentExitModule.uploadResignationDoc('${ex.id}', this)">` : ""}
      </div>

      <div style="font-size:12px; font-weight:700; margin-bottom:8px;">Department Clearance Checklist</div>
      <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
        <label style="display:flex; gap:8px;"><input type="checkbox" id="clIt" ${cl.itAccess ? 'checked' : ''} ${isClosed ? 'disabled' : ''}> IT &amp; Medora Access Revoked</label>
        <label style="display:flex; gap:8px;"><input type="checkbox" id="clFin" ${cl.financeSettlement ? 'checked' : ''} ${isClosed ? 'disabled' : ''}> Finance &amp; Final Payroll Settlement Verified</label>
        <label style="display:flex; gap:8px;"><input type="checkbox" id="clClin" ${cl.clinicalAssets ? 'checked' : ''} ${isClosed ? 'disabled' : ''}> Clinical / Facility Assets Returned</label>
        <label style="display:flex; gap:8px;"><input type="checkbox" id="clHr" ${cl.hrExitInterview ? 'checked' : ''} ${isClosed ? 'disabled' : ''}> HR Exit Interview Completed</label>
      </div>

      ${!isClosed ? `
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="RecruitmentExitModule.saveExitClearance('${ex.id}')">Save Clearance</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="RecruitmentExitModule.completeExit('${ex.id}')">Complete Exit &amp; Mark Resigned</button>
          <button type="button" class="btn btn-secondary btn-sm" style="color:var(--danger);" onclick="RecruitmentExitModule.withdrawExit('${ex.id}')">Withdraw Resignation</button>
        </div>
      ` : ""}
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>`);
  },

  approveExitManager(exitId) {
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    ex.managerApproved = true;
    ex.stage = "HR Review";
    DataStore.save();
    DataStore.logAudit("Exit", "Manager Approved Resignation", `Manager approved ${ex.id} for ${ex.staffId}`);
    App.showToast("Manager Approved", "Moved to HR Review.", "success");
    this.openExitDrawer(exitId);
    Navigation.refresh();
  },

  confirmExitHrReview(exitId) {
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    const lwdInput = document.getElementById("exDrawerLastDay");
    if (lwdInput && lwdInput.value) ex.lastWorkingDay = lwdInput.value;
    ex.hrReviewed = true;
    ex.stage = "Notice Period";
    const emp = db.staffRecords.find(s => s.id === ex.staffId);
    if (emp && emp.status !== "Resigned" && emp.status !== "Terminated") emp.status = "Notice Period";
    DataStore.save();
    DataStore.logAudit("Exit", "HR Confirmed Notice Period", `HR confirmed notice period for ${ex.id} (LWD: ${ex.lastWorkingDay})`);
    App.showToast("HR Review Confirmed", "Employee moved to Notice Period.", "success");
    this.openExitDrawer(exitId);
    Navigation.refresh();
  },

  uploadResignationDoc(exitId, inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const dataUrl = evt.target.result;
      if (window.StaffLicencesModule && typeof StaffLicencesModule.saveDocumentRecordAsync === "function") {
        await StaffLicencesModule.saveDocumentRecordAsync({
          staffId: ex.staffId,
          category: "Resignation Documents",
          title: `Resignation / Handover (${ex.id})`,
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
          dataUrl,
          verificationStatus: "Verified"
        });
      }
      ex.resignationDocName = file.name;
      DataStore.save();
      DataStore.logAudit("Exit", "Uploaded Resignation Document", `Uploaded ${file.name} for ${ex.id}`);
      App.showToast("Document Uploaded", `${file.name} attached to resignation ${ex.id}.`, "success");
      this.openExitDrawer(exitId);
    };
    reader.readAsDataURL(file);
  },

  saveExitClearance(exitId) {
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    ex.clearance = {
      itAccess: document.getElementById("clIt").checked,
      financeSettlement: document.getElementById("clFin").checked,
      clinicalAssets: document.getElementById("clClin").checked,
      hrExitInterview: document.getElementById("clHr").checked
    };
    if (ex.stage !== "Completed" && ex.stage !== "Withdrawn") {
      ex.stage = "Notice Period";
    }
    DataStore.save();
    App.showToast("Clearance Saved", "Department clearance checklist updated.", "success");
    Navigation.refresh();
  },

  completeExit(exitId) {
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    const cl = ex.clearance || {};
    if (!(cl.itAccess && cl.financeSettlement && cl.clinicalAssets && cl.hrExitInterview)) {
      App.showToast("Clearance Incomplete", "All 4 department clearance items must be checked before completing exit.", "error");
      return;
    }
    ex.stage = "Completed";
    const emp = db.staffRecords.find(s => s.id === ex.staffId);
    if (emp) emp.status = "Resigned";
    if (Array.isArray(db.rosterShifts)) {
      db.rosterShifts = db.rosterShifts.filter(r => !(r.staffId === ex.staffId && r.date > DataStore.TODAY && r.status === "Draft"));
    }
    DataStore.save();
    DataStore.logAudit("Exit", "Completed Employee Exit", `Completed clearance for ${ex.staffId}`);
    App.closeDrawer();
    App.showToast("Exit Completed", "Employee marked Resigned.", "success");
    Navigation.refresh();
  },

  withdrawExit(exitId) {
    const db = DataStore.get();
    const ex = db.exitRequests.find(x => x.id === exitId);
    if (!ex) return;
    ex.stage = "Withdrawn";
    const emp = db.staffRecords.find(s => s.id === ex.staffId);
    if (emp && emp.status !== "Resigned" && emp.status !== "Terminated") {
      emp.status = "Active";
    }
    DataStore.save();
    DataStore.logAudit("Exit", "Withdrew Resignation", `Withdrew resignation ${ex.id} for ${ex.staffId}; employee restored to Active.`);
    App.closeDrawer();
    App.showToast("Resignation Withdrawn", "Employee status restored to Active.", "info");
    Navigation.refresh();
  }
};

window.RecruitmentExitModule = RecruitmentExitModule;
