/**
 * COMP-ESS-DOCS.JS
 * Module 6: Compensation & Salary Structure (#compensation)
 * Module 11: Document Management (#documents)
 * Module 13: Employee Self-Service (#ess)
 */

const CompEssDocsModule = {
  COMP_MODELS: [
    "Fixed Monthly Salary",
    "Monthly Salary + Bonus",
    "Per-Patient Fee",
    "Per-Hour Fee",
    "Per-Consultation Fee",
    "Per-Procedure Fee",
    "Fixed Retainer",
    "Revenue Sharing",
    "Combination Compensation"
  ],

  docFilterCat: "All",
  docFilterStatus: "All",
  docSearch: "",
  essTab: "overview",

  // =========================================================================
  // MODULE 6: COMPENSATION & SALARY STRUCTURE
  // =========================================================================
  renderCompensationPage(container) {
    const currentUser = Auth.getCurrentUser();
    if (!currentUser || !currentUser.canViewCompensation) {
      container.innerHTML = `<div class="hr-banner-notice hr-banner-red"><span><strong>Access Restricted:</strong> Salary and compensation structures are accessible only to authorized HR/Payroll users.</span></div>`;
      return;
    }
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staff = db.staffRecords.filter(s => s.facility === facility);
    const history = (db.compensationHistory || []).filter(h => staff.some(s => s.id === h.staffId));

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Salary &amp; Pay Structure</h1>
          <div class="hr-page-meta"><span>${staff.length} Staff Profiles &bull; 9 Pay Models &bull; Click Edit to update an employee's pay</span></div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-secondary" onclick="Navigation.navigateTo('payroll', { tab: 'manual' })">Open Payroll Issues</button>
          <button type="button" class="btn btn-primary" onclick="CompEssDocsModule.openNewCompVersionModal()">+ New Salary Change</button>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-card-header"><h3 class="hr-card-title">Current Employee Salary Setup</h3></div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Model</th><th class="text-right">Base Salary</th><th class="text-right">Rate (Hr/Pt/Consult)</th><th class="text-right">Allowances</th><th class="text-right">Incentives</th><th class="text-right">Action</th></tr></thead>
            <tbody>
              ${staff.map(s => {
                const c = s.compensation || {};
                const rate = c.perHourRate || c.perPatientRate || c.perConsultationRate || c.perProcedureRate || 0;
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(s.fullName)}</strong><div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(s.department)}</div></td>
                    <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(c.type || "—")}</span></td>
                    <td class="font-mono text-right">${DataStore.formatGHS(c.monthlySalary || 0)}</td>
                    <td class="font-mono text-right">${DataStore.formatGHS(rate)}</td>
                    <td class="font-mono text-right">${DataStore.formatGHS(c.otherEarnings || 0)}</td>
                    <td class="font-mono text-right">${DataStore.formatGHS(c.defaultBonus || 0)}</td>
                    <td class="text-right"><button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openEmployeeDrawer('${s.id}', 'compensation')">Edit</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-card-header"><h3 class="hr-card-title">Salary Change History</h3></div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Model</th><th>Effective Date</th><th>Frequency</th><th>Base Amount</th><th>Rate</th><th>Contract Ref</th><th>Status</th></tr></thead>
            <tbody>
              ${history.map(h => {
                const emp = staff.find(s => s.id === h.staffId) || {};
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp.fullName || h.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(h.model)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(h.effectiveDate)}</td>
                    <td>${DataStore.escapeHtml(h.frequency)}</td>
                    <td class="font-mono">${DataStore.formatGHS(h.baseAmount)}</td>
                    <td class="font-mono">${DataStore.formatGHS(h.rate)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(h.contractRef)}</td>
                    <td><span class="hr-badge hr-badge-green">${DataStore.escapeHtml(h.approvalStatus)}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _toggleCompModalFields() {
    const modelEl = document.getElementById("cvModel");
    const baseWrap = document.getElementById("cvBaseWrap");
    const rateWrap = document.getElementById("cvRateWrap");
    const shareWrap = document.getElementById("cvShareWrap");
    const comboWrap = document.getElementById("cvComboWrap");
    const incWrap = document.getElementById("cvIncWrap");
    const baseLabel = document.getElementById("cvBaseLabel");
    const rateLabel = document.getElementById("cvRateLabel");
    if (!modelEl || !baseWrap || !rateWrap) return;
    const m = modelEl.value;
    const isFixedOnly = m === "Fixed Monthly Salary";
    const needsBase = isFixedOnly || m === "Monthly Salary + Bonus" || m === "Fixed Retainer" || m === "Combination Compensation" || m === "Combination";
    const needsRate = ["Per-Patient Fee", "Per-Hour Fee", "Per-Consultation Fee", "Per-Procedure Fee"].includes(m);
    const needsShare = m === "Revenue Sharing";
    const isCombo = m === "Combination Compensation" || m === "Combination";
    baseWrap.style.display = needsBase ? "block" : "none";
    rateWrap.style.display = needsRate ? "block" : "none";
    if (shareWrap) shareWrap.style.display = needsShare ? "block" : "none";
    if (comboWrap) comboWrap.style.display = isCombo ? "block" : "none";
    if (incWrap) incWrap.style.display = isFixedOnly ? "none" : "block";
    if (baseLabel) {
      baseLabel.textContent = m === "Fixed Retainer" ? "Fixed Retainer Fee (GHS)" : "Base Monthly Salary (GHS)";
    }
    if (rateLabel) {
      rateLabel.textContent = `${m} Rate (GHS)`;
    }
  },

  openNewCompVersionModal(preselectStaffId) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staff = db.staffRecords.filter(s => s.facility === facility);
    App.openModal("New Effective-Dated Compensation Structure", `
      <form id="newCompVerForm" onsubmit="CompEssDocsModule.handleSaveCompVersion(event)">
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Employee</label><select id="cvStaff" class="form-control">${staff.map(s => `<option value="${s.id}" ${s.id === preselectStaffId ? "selected" : ""}>${DataStore.escapeHtml(s.fullName)}</option>`).join("")}</select></div>
          <div class="hr-auth-field"><label>Compensation Model</label><select id="cvModel" class="form-control" onchange="CompEssDocsModule._toggleCompModalFields()">${this.COMP_MODELS.map(m => `<option>${m}</option>`).join("")}</select></div>
          <div class="hr-auth-field" id="cvBaseWrap"><label id="cvBaseLabel">Base Monthly Salary (GHS)</label><input type="number" step="0.01" min="0" id="cvBase" class="form-control" value="6000"></div>
          <div class="hr-auth-field" id="cvRateWrap" style="display:none;"><label id="cvRateLabel">Unit Rate (GHS)</label><input type="number" step="0.01" min="0" id="cvRate" class="form-control" value="0"></div>
          <div class="hr-auth-field" id="cvShareWrap" style="display:none;"><label>Revenue Share Percentage (%)</label><input type="number" step="0.1" min="0" max="100" id="cvSharePct" class="form-control" value="15"></div>
          <div class="hr-auth-field"><label>Effective Date</label><input type="date" id="cvDate" class="form-control" value="${DataStore.TODAY}" required></div>
          <div class="hr-auth-field"><label>Payment Frequency</label><select id="cvFreq" class="form-control"><option>Monthly</option><option>Bi-Weekly</option><option>Per-Session</option></select></div>
          <div class="hr-auth-field"><label>Approved Allowances (GHS)</label><input type="number" step="0.01" min="0" id="cvAllow" class="form-control" value="0"></div>
          <div class="hr-auth-field" id="cvIncWrap"><label>Applicable Incentives / Bonus (GHS)</label><input type="number" step="0.01" min="0" id="cvInc" class="form-control" value="0"></div>
          <div class="hr-auth-field"><label>Contract Reference</label><input type="text" id="cvRef" class="form-control" value="CON-2026-REV"></div>
        </div>
        <div id="cvComboWrap" style="display:none; margin-top:10px; padding:10px; border:1px solid #E5E7EB; border-radius:6px; background:#F9FAFB;">
          <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Combination Component Rates (Any non-zero applies)</div>
          <div class="hr-kv-grid">
            <div class="hr-auth-field"><label>Per-Hour Rate (GHS)</label><input type="number" step="0.01" min="0" id="cvComboHr" class="form-control" value="0"></div>
            <div class="hr-auth-field"><label>Per-Patient Rate (GHS)</label><input type="number" step="0.01" min="0" id="cvComboPt" class="form-control" value="0"></div>
            <div class="hr-auth-field"><label>Per-Consultation Rate (GHS)</label><input type="number" step="0.01" min="0" id="cvComboCons" class="form-control" value="0"></div>
            <div class="hr-auth-field"><label>Per-Procedure Rate (GHS)</label><input type="number" step="0.01" min="0" id="cvComboProc" class="form-control" value="0"></div>
            <div class="hr-auth-field"><label>Revenue Share (%)</label><input type="number" step="0.1" min="0" max="100" id="cvComboShare" class="form-control" value="0"></div>
          </div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button type="submit" form="newCompVerForm" class="btn btn-primary">Save New Version</button>`);
    this._toggleCompModalFields();
  },

  handleSaveCompVersion(e) {
    e.preventDefault();
    const db = DataStore.get();
    const staffId = document.getElementById("cvStaff").value;
    const model = document.getElementById("cvModel").value;
    const baseRaw = Number(document.getElementById("cvBase").value);
    const rateRaw = Number(document.getElementById("cvRate").value);
    const shareRaw = Number(document.getElementById("cvSharePct")?.value || 0);
    const allowRaw = Number(document.getElementById("cvAllow").value);
    const incRaw = Number(document.getElementById("cvInc").value);
    if ([baseRaw, rateRaw, shareRaw, allowRaw, incRaw].some(v => isNaN(v) || v < 0)) {
      App.showToast("Invalid Compensation Input", "Compensation amounts and rates cannot be negative.", "error");
      return;
    }

    const base = baseRaw || 0;
    const rate = rateRaw || 0;
    const sharePct = model === "Revenue Sharing" ? (shareRaw || 0) : (model === "Combination Compensation" ? (Number(document.getElementById("cvComboShare")?.value) || 0) : 0);
    const allow = allowRaw || 0;
    const inc = model === "Fixed Monthly Salary" ? 0 : (incRaw || 0);

    db.compensationHistory.unshift({
      id: DataStore.uid("CH"),
      staffId,
      model,
      baseAmount: base,
      rate: model === "Revenue Sharing" ? sharePct : rate,
      effectiveDate: document.getElementById("cvDate").value,
      frequency: document.getElementById("cvFreq").value,
      allowances: allow,
      incentives: inc,
      contractRef: document.getElementById("cvRef").value.trim(),
      approvalStatus: "Approved"
    });

    const emp = db.staffRecords.find(s => s.id === staffId);
    if (emp) {
      const isCombo = model === "Combination Compensation" || model === "Combination";
      emp.compensation = {
        type: model,
        monthlySalary: (model === "Fixed Monthly Salary" || model === "Monthly Salary + Bonus" || isCombo) ? base : 0,
        retainerAmount: model === "Fixed Retainer" ? base : 0,
        revenueSharePct: sharePct,
        defaultBonus: inc,
        perPatientRate: model === "Per-Patient Fee" ? rate : (isCombo ? Math.max(0, Number(document.getElementById("cvComboPt")?.value) || 0) : 0),
        perHourRate: model === "Per-Hour Fee" ? rate : (isCombo ? Math.max(0, Number(document.getElementById("cvComboHr")?.value) || 0) : 0),
        perConsultationRate: model === "Per-Consultation Fee" ? rate : (isCombo ? Math.max(0, Number(document.getElementById("cvComboCons")?.value) || 0) : 0),
        perProcedureRate: model === "Per-Procedure Fee" ? rate : (isCombo ? Math.max(0, Number(document.getElementById("cvComboProc")?.value) || 0) : 0),
        otherEarnings: allow,
        allowDuplicateActivity: false
      };
    }

    DataStore.save();
    DataStore.logAudit("Compensation", "Added Effective-Dated Compensation", `${staffId} -> ${model} effective ${document.getElementById("cvDate").value}`);
    App.closeModal();
    App.showToast("Compensation Updated", "New effective-dated structure saved (historical finalized payroll unaffected).", "success");
    Navigation.refresh();
  },

  // =========================================================================
  // MODULE 11: CENTRAL DOCUMENT MANAGEMENT
  // =========================================================================
  renderDocumentsPage(container) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staffMap = new Map(db.staffRecords.filter(s => s.facility === facility).map(s => [s.id, s]));
    const q = this.docSearch.toLowerCase();

    const docs = db.documents.filter(d => {
      if (!staffMap.has(d.staffId)) return false;
      if (!StaffLicencesModule.canAccessDocument(d)) return false;
      if (this.docFilterCat !== "All" && d.category !== this.docFilterCat) return false;
      if (this.docFilterStatus !== "All" && (d.verificationStatus || "Pending Verification") !== this.docFilterStatus) return false;
      const emp = staffMap.get(d.staffId);
      if (q && !(d.title.toLowerCase().includes(q) || (d.fileName || "").toLowerCase().includes(q) || (emp.fullName || "").toLowerCase().includes(q))) return false;
      return true;
    });

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Document Management</h1>
          <div class="hr-page-meta"><span>${DataStore.escapeHtml(facility)}</span> &bull; <span>Centralized Access-Controlled HR Document Repository</span></div>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-filter-bar">
          <input type="text" class="form-control" placeholder="Search document or employee..." value="${DataStore.escapeHtml(this.docSearch)}" oninput="CompEssDocsModule.docSearch=this.value; Navigation.refresh();">
          <select class="form-control" onchange="CompEssDocsModule.docFilterCat=this.value; Navigation.refresh();">
            <option value="All">All Categories</option>
            ${StaffLicencesModule.DOCUMENT_CATEGORIES.map(c => `<option ${this.docFilterCat === c ? 'selected' : ''}>${DataStore.escapeHtml(c)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="CompEssDocsModule.docFilterStatus=this.value; Navigation.refresh();">
            <option value="All">All Statuses</option>
            <option ${this.docFilterStatus === 'Verified' ? 'selected' : ''}>Verified</option>
            <option ${this.docFilterStatus === 'Pending Verification' ? 'selected' : ''}>Pending Verification</option>
            <option ${this.docFilterStatus === 'Rejected' ? 'selected' : ''}>Rejected</option>
          </select>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Document Name</th><th>Employee</th><th>Category</th><th>Version</th><th>Upload Date</th><th>Expiry</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
            <tbody>
              ${docs.length === 0 ? `<tr><td colspan="8" class="text-center" style="padding:24px; color:#6B7280;">No authorized documents match filters.</td></tr>` : docs.map(d => {
                const emp = staffMap.get(d.staffId) || {};
                const vSt = d.verificationStatus || "Pending Verification";
                const tone = vSt === "Verified" ? "hr-badge-green" : (vSt === "Rejected" ? "hr-badge-red" : "hr-badge-amber");
                return `
                  <tr>
                    <td>
                      <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(d.title)}</div>
                      <div style="font-size:11px; color:#6B7280; margin-top:2px;">${DataStore.escapeHtml(d.fileName)}</div>
                    </td>
                    <td style="white-space:nowrap;">${DataStore.escapeHtml(emp.fullName || d.staffId)}</td>
                    <td>${DataStore.escapeHtml(d.category)}</td>
                    <td class="font-mono" style="white-space:nowrap;">v${d.version || 1}</td>
                    <td class="font-mono" style="white-space:nowrap;">${DataStore.escapeHtml(d.uploadedAt)}</td>
                    <td class="font-mono" style="white-space:nowrap;">${DataStore.escapeHtml(d.expiryDate || "—")}</td>
                    <td style="white-space:nowrap;"><span class="hr-badge ${tone}">${DataStore.escapeHtml(vSt)}</span></td>
                    <td class="text-right">
                      <div class="hr-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.previewDocument('${d.id}')">Preview</button>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.downloadDocument('${d.id}')">Download</button>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openEmployeeDrawer('${d.staffId}', 'documents')">Manage</button>
                      </div>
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
  // MODULE 13: EMPLOYEE SELF-SERVICE PORTAL (#ess)
  // =========================================================================
  renderESSPage(container, params = {}) {
    if (params.tab) this.essTab = params.tab;
    const db = DataStore.get();
    const user = Auth.getCurrentUser();
    const emp = db.staffRecords.find(s => s.id === user.linkedStaffId);
    if (!emp) {
      container.innerHTML = `<div class="hr-banner-notice hr-banner-amber"><span>Your account (${DataStore.escapeHtml(user.id)}) is not linked to an employee profile.</span></div>`;
      return;
    }

    const myLic = db.licences.find(l => l.staffId === emp.id);
    const myPayslips = db.payslips.filter(p => p.staffId === emp.id);
    const myRoster = db.rosters.filter(r => r.staffId === emp.id);
    const myAtt = db.attendanceRecords.filter(a => a.staffId === emp.id);
    const myBalances = db.leaveBalances.filter(b => b.staffId === emp.id);
    const mySwaps = (db.shiftSwapRequests || []).filter(sw => sw.staffId === emp.id);
    const myReqs = (db.hrRequests || []).filter(rq => rq.staffId === emp.id);

    const tabs = [
      { id: "overview", label: "Profile & Compensation", icon: "user" },
      { id: "attendance", label: "My Attendance & Check-In", icon: "clock" },
      { id: "roster", label: "My Roster & Shift Swaps", icon: "calendar" },
      { id: "payslips", label: "My Payslips & Licences", icon: "file-text" },
      { id: "requests", label: "HR Requests & Leave", icon: "inbox" }
    ];

    let body = "";
    if (this.essTab === "overview") {
      const c = emp.compensation || {};
      body = `
        <div class="hr-two-col">
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">My Employment Profile</h3></div>
            <div class="hr-kv-grid">
              <div class="hr-kv-item"><label>Employee ID</label><div class="font-mono">${DataStore.escapeHtml(emp.id)}</div></div>
              <div class="hr-kv-item"><label>Medora ID</label><div class="font-mono">${DataStore.escapeHtml(emp.mpiId)}</div></div>
              <div class="hr-kv-item"><label>Department</label><div>${DataStore.escapeHtml(emp.department)}</div></div>
              <div class="hr-kv-item"><label>Designation</label><div>${DataStore.escapeHtml(emp.designation)}</div></div>
              <div class="hr-kv-item"><label>Contract</label><div>${DataStore.escapeHtml(emp.contractType)}</div></div>
              <div class="hr-kv-item"><label>Reporting Manager</label><div>${DataStore.escapeHtml(emp.reportingManager)}</div></div>
            </div>
          </div>
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">My Compensation Details (Private)</h3></div>
            <div class="hr-kv-grid">
              <div class="hr-kv-item"><label>Structure</label><div>${DataStore.escapeHtml(c.type || "—")}</div></div>
              <div class="hr-kv-item"><label>Base Monthly Salary</label><div class="font-mono">${DataStore.formatGHS(c.monthlySalary || 0)}</div></div>
              <div class="hr-kv-item"><label>Default Bonus</label><div class="font-mono">${DataStore.formatGHS(c.defaultBonus || 0)}</div></div>
              <div class="hr-kv-item"><label>Other Allowances</label><div class="font-mono">${DataStore.formatGHS(c.otherEarnings || 0)}</div></div>
            </div>
          </div>
        </div>
      `;
    } else if (this.essTab === "attendance") {
      body = `
        <div class="hr-card">
          <div class="hr-card-header">
            <h3 class="hr-card-title">Self-Service GPS / Web Check-In (Simulated)</h3>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="CompEssDocsModule.essCheckIn('${emp.id}')">Check In Now</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="CompEssDocsModule.essCheckOut('${emp.id}')">Check Out Now</button>
            </div>
          </div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Date</th><th>Shift</th><th>Check-In</th><th>Check-Out</th><th>Source</th><th>Hours</th><th>Status</th></tr></thead>
              <tbody>
                ${myAtt.map(a => `
                  <tr>
                    <td class="font-mono">${a.date}</td><td>${DataStore.escapeHtml(a.shift)}</td>
                    <td class="font-mono">${a.checkIn || "—"}</td><td class="font-mono">${a.checkOut || "—"}</td>
                    <td>${DataStore.escapeHtml(a.source)}</td><td class="font-mono">${a.workingHours}h</td>
                    <td><span class="hr-badge ${a.verificationStatus === 'Verified' ? 'hr-badge-green' : 'hr-badge-amber'}">${DataStore.escapeHtml(a.attendanceStatus)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (this.essTab === "roster") {
      body = `
        <div class="hr-two-col">
          <div class="hr-card">
            <div class="hr-card-header">
              <h3 class="hr-card-title">My Assigned Duty Roster</h3>
              <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('my-duty-roster')">Open Full Duty Roster</button>
            </div>
            <div class="hr-table-wrap">
              <table class="hr-table">
                <thead><tr><th>Date</th><th>Shift</th><th>Department</th><th>Status</th></tr></thead>
                <tbody>
                  ${myRoster.map(r => `<tr><td class="font-mono">${r.date}</td><td>${DataStore.escapeHtml(r.shift)}</td><td>${DataStore.escapeHtml(r.department)}</td><td>${DataStore.escapeHtml(r.status)}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">Request Shift Swap</h3></div>
            <form onsubmit="CompEssDocsModule.submitShiftSwap(event, '${emp.id}')" style="margin-bottom:14px;">
              <div class="hr-kv-grid">
                <div class="hr-auth-field"><label>Shift Date</label><input type="date" id="swDate" class="form-control" value="2026-12-04" required></div>
                <div class="hr-auth-field"><label>Current Shift</label><select id="swShift" class="form-control"><option>Morning</option><option>Evening</option><option>Night</option></select></div>
              </div>
              <div class="hr-auth-field"><label>Reason *</label><input type="text" id="swReason" class="form-control" required></div>
              <button type="submit" class="btn btn-primary btn-sm">Submit Shift Swap</button>
            </form>
            ${mySwaps.map(sw => `<div style="font-size:12px; padding:6px 8px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:4px;">${sw.currentDate} (${sw.currentShift}) — <strong>${sw.status}</strong>: ${DataStore.escapeHtml(sw.reason)}</div>`).join("")}
          </div>
        </div>
      `;
    } else if (this.essTab === "payslips") {
      body = `
        <div class="hr-two-col">
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">My Payslips (${myPayslips.length})</h3></div>
            ${myPayslips.length === 0 ? `<p>No finalized payslips yet.</p>` : myPayslips.map(p => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:8px;">
                <div><strong>${DataStore.escapeHtml(p.periodLabel)}</strong><div class="font-mono" style="font-size:12px; color:#166534;">Net: ${DataStore.formatGHS(p.netPay)}</div></div>
                <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.downloadPayslipPdf('${p.id}')">Download PDF</button>
              </div>
            `).join("")}
          </div>
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">My Licence &amp; CPD Status</h3></div>
            ${myLic ? `
              <div class="hr-kv-grid">
                <div class="hr-kv-item"><label>Licence #</label><div class="font-mono">${DataStore.escapeHtml(myLic.licenceNumber)}</div></div>
                <div class="hr-kv-item"><label>Regulator</label><div>${DataStore.escapeHtml(myLic.regulator)}</div></div>
                <div class="hr-kv-item"><label>Regulatory Deadline</label><div class="font-mono">${DataStore.escapeHtml(myLic.actualRegulatoryDeadline)}</div></div>
                <div class="hr-kv-item"><label>CPD Confirmed</label><div>${myLic.cpdCouncilConfirmed} / ${myLic.cpdRequired}</div></div>
              </div>
            ` : `<p>No regulatory licence linked.</p>`}
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="hr-two-col">
          <div class="hr-card">
            <div class="hr-card-header">
              <h3 class="hr-card-title">My Leave Balances</h3>
              <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('leave', { tab: 'myleave' })">Apply for Leave</button>
            </div>
            ${myBalances.map(b => `<div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #F3F4F6;"><span>${DataStore.escapeHtml(b.leaveType)}</span><strong>${b.allocated - b.used - b.pending} / ${b.allocated} days left</strong></div>`).join("")}
          </div>
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">Submit HR Request</h3></div>
            <form onsubmit="CompEssDocsModule.submitHrRequest(event, '${emp.id}')" style="margin-bottom:12px;">
              <div class="hr-auth-field"><label>Request Type</label><select id="hrqType" class="form-control"><option>Employment Confirmation Letter</option><option>Salary Certificate</option><option>Document Update</option></select></div>
              <div class="hr-auth-field"><label>Details *</label><input type="text" id="hrqDet" class="form-control" required></div>
              <button type="submit" class="btn btn-primary btn-sm">Submit HR Request</button>
            </form>
            ${myReqs.map(r => `<div style="font-size:12px; padding:6px 8px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:4px;"><strong>${DataStore.escapeHtml(r.type)}</strong> (${r.status}): ${DataStore.escapeHtml(r.details)}</div>`).join("")}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Employee Self-Service</h1>
          <div class="hr-page-meta"><span>Signed in as <strong>${DataStore.escapeHtml(emp.fullName)}</strong> (${DataStore.escapeHtml(emp.id)}) &bull; Private Employee View</span></div>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, this.essTab, "ess")}
      ${body}
    `;
  },

  essCheckIn(staffId) {
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;
    // Prevent duplicate active check-in on the same date
    const existing = db.attendanceRecords.find(a => a.staffId === staffId && a.date === DataStore.TODAY && !a.checkOut);
    if (existing) {
      App.showToast("Already Checked In", `Open check-in already exists for ${DataStore.TODAY} at ${existing.checkIn}.`, "warning");
      return;
    }
    const roster = (db.rosters || []).find(r => r.staffId === staffId && r.date === DataStore.TODAY && r.status === "Published");
    const attRec = {
      id: DataStore.uid("ATT"),
      facility: emp.facility,
      staffId,
      date: DataStore.TODAY,
      shift: roster ? roster.shift : "Unscheduled",
      checkIn: new Date().toTimeString().slice(0, 5),
      checkOut: "",
      source: "GPS Mobile",
      terminalId: "",
      gpsLocation: `${emp.facility} (Simulated Self-Service)`,
      workingHours: 0,
      verificationStatus: "Pending Verification",
      attendanceStatus: "Checked In",
      correctionHistory: []
    };
    db.attendanceRecords.unshift(attRec);
    DataStore.save();
    if (window.MedoraBridge) {
      const savedIn = window.MedoraBridge.upsert("attendanceRecords", Object.assign({}, attRec), "hr-payroll");
      if (!savedIn) App.showToast("Sync Warning", "Check-in saved locally, shared bridge sync failed.", "warning");
    }
    App.showToast("Checked In", "Self-service GPS check-in recorded (simulated).", "success");
    Navigation.refresh();
  },

  essCheckOut(staffId) {
    const db = DataStore.get();
    const todayDate = new Date(DataStore.TODAY + "T00:00:00");
    todayDate.setDate(todayDate.getDate() - 1);
    const yday = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;
    // Validate yesterday's open check-in against an actual published overnight shift
    const hasOvernightShift = (d) => {
      const r = (db.rosters || []).find(x => x.staffId === staffId && x.date === d && x.status === "Published");
      if (!r) return false;
      const def = (db.shiftDefinitions || []).find(s => s.name === r.shift || s.code === r.shift || s.id === r.shift);
      return Boolean(def && (def.endHour > 24 || def.endHour < def.startHour));
    };
    const rec = db.attendanceRecords.find(a =>
      a.staffId === staffId && !a.checkOut && a.attendanceStatus === "Checked In" &&
      (a.date === DataStore.TODAY || (a.date === yday && hasOvernightShift(yday)))
    );
    if (!rec) { App.showToast("No Active Check-In", "No open check-in found for today or a published overnight shift.", "warning"); return; }
    rec.checkOut = new Date().toTimeString().slice(0, 5);
    const inTs = new Date(`${rec.date}T${rec.checkIn || "00:00"}:00`);
    const outTs = new Date(`${DataStore.TODAY}T${rec.checkOut}:00`);
    let hours = (outTs.getTime() - inTs.getTime()) / 3600000;
    if (!Number.isFinite(hours) || hours < 0) hours = 0;
    rec.workingHours = Math.round(hours * 100) / 100;
    rec.attendanceStatus = "Present";
    DataStore.save();
    if (window.MedoraBridge) {
      const saved = window.MedoraBridge.upsert("attendanceRecords", Object.assign({}, rec), "hr-payroll");
      if (saved) {
        window.MedoraBridge.notify({ title: `Check-Out Recorded (${rec.date})`, targetPortal: "employee", staffId: rec.staffId, recordId: rec.id, sourcePortal: "hr-payroll" });
      }
    }
    App.showToast("Checked Out", "Check-out recorded.", "success");
    Navigation.refresh();
  },

  submitShiftSwap(e, staffId) {
    e.preventDefault();
    const db = DataStore.get();
    if (!db.shiftSwapRequests) db.shiftSwapRequests = [];
    db.shiftSwapRequests.unshift({
      id: DataStore.uid("SWP"),
      staffId,
      facility: DataStore.getActiveFacility(),
      currentDate: document.getElementById("swDate").value,
      currentShift: document.getElementById("swShift").value,
      reason: document.getElementById("swReason").value.trim(),
      status: "Pending"
    });
    DataStore.save();
    App.showToast("Swap Requested", "Shift swap request sent to manager.", "success");
    Navigation.refresh();
  },

  submitHrRequest(e, staffId) {
    e.preventDefault();
    const db = DataStore.get();
    if (!db.hrRequests) db.hrRequests = [];
    db.hrRequests.unshift({
      id: DataStore.uid("HRQ"),
      staffId,
      type: document.getElementById("hrqType").value,
      details: document.getElementById("hrqDet").value.trim(),
      date: DataStore.TODAY,
      status: "Open"
    });
    DataStore.save();
    App.showToast("Request Submitted", "HR request logged.", "success");
    Navigation.refresh();
  }
};

window.CompEssDocsModule = CompEssDocsModule;
