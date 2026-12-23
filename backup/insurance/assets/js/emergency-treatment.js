/**
 * Medora Insurance Claims Portal - INS-P1-027 Emergency Treatment Exception
 * Manages emergency treatment exceptions, post-stabilization eligibility/policy review,
 * emergency notifications, and routing to retrospective authorization.
 */
window.EmergencyData = (function () {
  'use strict';

  const STORAGE_KEY = 'medora_ins_emergency_cases';

  function relDate(offset) {
    if (window.Utils && Utils.getRelativeDateISO) return Utils.getRelativeDateISO(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function seedCases() {
    return [
      {
        emergencyCaseId: 'EMG-2026-001',
        patientId: 'PAT-1001',
        patientName: 'Aarav Sharma',
        visitId: 'VIS-EMG-901',
        admissionId: 'ADM-9901',
        clinicalEmergencyReference: 'CLIN-EMG-7712',
        emergencyArrivalAt: relDate(-7) + ' 02:15',
        treatmentStartedAt: relDate(-7) + ' 02:20',
        department: 'Emergency & Trauma',
        treatingDoctor: 'Dr. K. Deshmukh',
        documentedEmergencyReason: 'Acute Road Traffic Trauma — Immediate stabilization & orthopedic intervention required',
        emergencyExceptionReason: 'Immediate Emergency Treatment Required',
        stabilizationStatus: 'Stabilized',
        stabilizationReference: 'STAB-7712-OK',
        stabilizedAt: relDate(-6) + ' 10:30',
        insuranceProvider: 'ICICI Lombard',
        policyNumber: 'POL-ICICI-44102',
        membershipId: 'MEM-IC-8812',
        eligibilityVerificationId: 'ELG-EMG-001',
        eligibilityStatus: 'Eligible',
        policyReviewStatus: 'Reviewed',
        retrospectiveAuthorizationPermission: 'Permitted',
        policyDeadline: relDate(3),
        emergencyNotificationReference: 'NOTIF-EMG-001',
        notificationStatus: 'Recorded',
        retrospectiveAuthorizationRequestId: 'RETRO-2026-001',
        authorizationStatus: 'Approved',
        insuranceProcessingStatus: 'Insurance Processing Completed',
        assignedOfficer: 'Ananya Verma',
        recordedBy: 'Ananya Verma',
        recordedAt: relDate(-7) + ' 08:00',
        caseHistory: [
          { dateTime: relDate(-7) + ' 08:00', action: 'Emergency Case Registered', user: 'Ananya Verma', ref: 'EMG-2026-001', prev: '—', next: 'Emergency Case Registered', remarks: 'Immediate emergency trauma treatment started prior to verification' },
          { dateTime: relDate(-6) + ' 10:35', action: 'Stabilization Confirmation Received', user: 'Clinical Record', ref: 'STAB-7712-OK', prev: 'Treatment Ongoing', next: 'Stabilized', remarks: 'Patient stabilized per Dr. K. Deshmukh' },
          { dateTime: relDate(-6) + ' 11:00', action: 'Eligibility Verification Completed', user: 'Ananya Verma', ref: 'ELG-EMG-001', prev: 'Pending', next: 'Eligible', remarks: 'Verified against emergency service date' },
          { dateTime: relDate(-5) + ' 14:00', action: 'Insurer Decision Received', user: 'Simulated Insurer', ref: 'RETRO-2026-001', prev: 'Submitted', next: 'Approved', remarks: 'Retrospective authorization approved' }
        ]
      },
      {
        emergencyCaseId: 'EMG-2026-002',
        patientId: 'PAT-1002',
        patientName: 'Priya Sharma',
        visitId: 'VIS-EMG-902',
        admissionId: 'ADM-9902',
        clinicalEmergencyReference: 'CLIN-EMG-7804',
        emergencyArrivalAt: relDate(-3) + ' 23:40',
        treatmentStartedAt: relDate(-3) + ' 23:45',
        department: 'Cardiology Emergency',
        treatingDoctor: 'Dr. R. Nair',
        documentedEmergencyReason: 'Acute Coronary Syndrome — Emergency Cath Lab Intervention',
        emergencyExceptionReason: 'Prior Authorization Could Not Be Obtained Before Treatment',
        stabilizationStatus: 'Stabilized',
        stabilizationReference: 'STAB-7804-OK',
        stabilizedAt: relDate(-2) + ' 09:15',
        insuranceProvider: 'Star Health Insurance',
        policyNumber: 'POL-STAR-99210',
        membershipId: 'MEM-ST-4401',
        eligibilityVerificationId: 'ELG-EMG-002',
        eligibilityStatus: 'Eligible',
        policyReviewStatus: 'Reviewed',
        retrospectiveAuthorizationPermission: 'Permitted',
        policyDeadline: relDate(4),
        emergencyNotificationReference: 'NOTIF-EMG-002',
        notificationStatus: 'Recorded',
        retrospectiveAuthorizationRequestId: 'RETRO-2026-002',
        authorizationStatus: 'Draft',
        insuranceProcessingStatus: 'Retrospective Authorization Required',
        assignedOfficer: 'Rohan Mehta',
        recordedBy: 'Rohan Mehta',
        recordedAt: relDate(-2) + ' 09:30',
        caseHistory: [
          { dateTime: relDate(-2) + ' 09:30', action: 'Emergency Case Registered', user: 'Rohan Mehta', ref: 'EMG-2026-002', prev: '—', next: 'Retrospective Authorization Required', remarks: 'Stabilized & eligible; retrospective auth draft initiated' }
        ]
      },
      {
        emergencyCaseId: 'EMG-2026-003',
        patientId: 'PAT-1007',
        patientName: 'Deepak Joshi',
        visitId: 'VIS-EMG-903',
        admissionId: 'ADM-9903',
        clinicalEmergencyReference: 'CLIN-EMG-7910',
        emergencyArrivalAt: relDate(0) + ' 04:10',
        treatmentStartedAt: relDate(0) + ' 04:12',
        department: 'Neurology ICU',
        treatingDoctor: 'Dr. S. Kulkarni',
        documentedEmergencyReason: 'Acute Stroke — Thrombolysis & ICU Monitoring',
        emergencyExceptionReason: 'Insurance Information Not Available at Admission',
        stabilizationStatus: 'Awaiting Clinical Confirmation',
        stabilizationReference: '',
        stabilizedAt: '',
        insuranceProvider: '',
        policyNumber: '',
        membershipId: '',
        eligibilityVerificationId: '',
        eligibilityStatus: 'Pending Verification',
        policyReviewStatus: 'Pending',
        retrospectiveAuthorizationPermission: 'Policy Information Unavailable',
        emergencyNotificationReference: '',
        notificationStatus: 'Pending',
        retrospectiveAuthorizationRequestId: '',
        authorizationStatus: 'Not Initiated',
        insuranceProcessingStatus: 'Awaiting Stabilization Confirmation',
        assignedOfficer: 'Ananya Verma',
        recordedBy: 'Ananya Verma',
        recordedAt: relDate(0) + ' 06:00',
        caseHistory: [
          { dateTime: relDate(0) + ' 06:00', action: 'Emergency Case Registered', user: 'Ananya Verma', ref: 'EMG-2026-003', prev: '—', next: 'Awaiting Stabilization Confirmation', remarks: 'Patient arrived unconscious; insurance details pending family confirmation' }
        ]
      },
      {
        emergencyCaseId: 'EMG-2026-004',
        patientId: 'PAT-1005',
        patientName: 'Vikram Singh',
        visitId: 'VIS-EMG-904',
        admissionId: 'ADM-9904',
        clinicalEmergencyReference: 'CLIN-EMG-7650',
        emergencyArrivalAt: relDate(-5) + ' 19:20',
        treatmentStartedAt: relDate(-5) + ' 19:25',
        department: 'Emergency Surgery',
        treatingDoctor: 'Dr. M. Verma',
        documentedEmergencyReason: 'Acute Appendicitis with Perforation — Emergency Laparotomy',
        emergencyExceptionReason: 'Immediate Emergency Treatment Required',
        stabilizationStatus: 'Stabilized',
        stabilizationReference: 'STAB-7650-OK',
        stabilizedAt: relDate(-4) + ' 11:00',
        insuranceProvider: 'Niva Bupa',
        policyNumber: 'POL-NIVA-55109',
        membershipId: 'MEM-NB-1120',
        eligibilityVerificationId: 'ELG-EMG-004',
        eligibilityStatus: 'Eligible',
        policyReviewStatus: 'Reviewed',
        retrospectiveAuthorizationPermission: 'Not Permitted',
        emergencyNotificationReference: 'NOTIF-EMG-004',
        notificationStatus: 'Recorded',
        retrospectiveAuthorizationRequestId: '',
        authorizationStatus: 'Not Permitted by Policy',
        insuranceProcessingStatus: 'Exception Requires Review',
        assignedOfficer: 'Rohan Mehta',
        recordedBy: 'Rohan Mehta',
        recordedAt: relDate(-4) + ' 12:00',
        caseHistory: [
          { dateTime: relDate(-4) + ' 12:00', action: 'Emergency Policy Reviewed', user: 'Rohan Mehta', ref: 'POL-NIVA-55109', prev: 'Policy Review Required', next: 'Exception Requires Review', remarks: 'Policy excludes retrospective auth; routed for standard post-care reimbursement/coverage review' }
        ]
      }
    ];
  }

  function getCases() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedCases();
    saveCases(seeded);
    return seeded;
  }

  function saveCases(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  return { getCases, saveCases };
})();

window.EmergencyModule = (function () {
  'use strict';

  const state = {
    mode: 'list', // list | details
    activeCaseId: null,
    detailTab: 'overview',
    search: '',
    providerFilter: 'All',
    stabFilter: 'All',
    procFilter: 'All'
  };

  function getBadgeClass(st) {
    const s = String(st || '').toLowerCase();
    if (s.includes('completed') || s.includes('stabilized') || s.includes('eligible') && !s.includes('not') || s.includes('approved')) return 'cl-approved';
    if (s.includes('submitted') || s.includes('ongoing') || s.includes('required')) return 'cl-submitted';
    if (s.includes('awaiting') || s.includes('pending') || s.includes('review') || s.includes('draft')) return 'cl-processing';
    if (s.includes('not permitted') || s.includes('rejected') || s.includes('exception')) return 'cl-rejected';
    return 'cl-not-submitted';
  }

  function render(container) {
    if (!container) return;
    if (state.mode === 'details' && state.activeCaseId) {
      renderDetails(container);
      return;
    }
    renderMainPage(container);
  }

  function renderMainPage(container) {
    const list = EmergencyData.getCases();
    const esc = Utils.escapeHtml;

    const activeCases = list.filter(c => c.insuranceProcessingStatus !== 'Insurance Processing Completed' && c.insuranceProcessingStatus !== 'Closed With Documented Disposition').length;
    const awaitingStab = list.filter(c => c.stabilizationStatus === 'Awaiting Clinical Confirmation' || c.stabilizationStatus === 'Treatment Ongoing').length;
    const pendingElig = list.filter(c => c.eligibilityStatus === 'Pending Verification').length;
    const retroReq = list.filter(c => c.retrospectiveAuthorizationPermission === 'Permitted' && c.authorizationStatus !== 'Approved').length;
    const authPending = list.filter(c => ['Submitted', 'Under Review', 'Additional Information Required'].includes(c.authorizationStatus)).length;
    const completed = list.filter(c => c.insuranceProcessingStatus === 'Insurance Processing Completed').length;

    const providers = [...new Set(list.map(c => c.insuranceProvider).filter(Boolean))];

    const filtered = list.filter(c => {
      if (state.providerFilter !== 'All' && (c.insuranceProvider || 'Unknown') !== state.providerFilter) return false;
      if (state.stabFilter !== 'All' && c.stabilizationStatus !== state.stabFilter) return false;
      if (state.procFilter !== 'All') {
        if (state.procFilter === 'ACTIVE' && c.insuranceProcessingStatus === 'Insurance Processing Completed') return false;
        else if (state.procFilter === 'AWAIT_STAB' && c.stabilizationStatus !== 'Awaiting Clinical Confirmation') return false;
        else if (state.procFilter === 'PEND_ELIG' && c.eligibilityStatus !== 'Pending Verification') return false;
        else if (state.procFilter === 'RETRO_REQ' && !(c.retrospectiveAuthorizationPermission === 'Permitted' && c.authorizationStatus !== 'Approved')) return false;
        else if (!['ACTIVE', 'AWAIT_STAB', 'PEND_ELIG', 'RETRO_REQ'].includes(state.procFilter) && c.insuranceProcessingStatus !== state.procFilter) return false;
      }
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = `${c.emergencyCaseId} ${c.patientName} ${c.patientId} ${c.visitId} ${c.insuranceProvider} ${c.retrospectiveAuthorizationRequestId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Emergency Treatment</h1>
          <p>Record emergency cases and complete insurance checks after stabilization.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="EmergencyModule.refresh()">
            <i data-lucide="refresh-cw"></i><span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="EmergencyModule.openRegisterModal()">
            <i data-lucide="plus"></i><span>Register Emergency Case</span>
          </button>
        </div>
      </div>

      <div class="elig-banner elig-banner-danger" style="margin-bottom:14px;">
        <i data-lucide="alert-circle"></i>
        <span><strong>Clinical Priority Policy:</strong> Emergency medical treatment must not be delayed while insurance eligibility or authorization is pending.</span>
      </div>

      <div class="pre-kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:14px;">
        <button type="button" class="pre-kpi-card ${state.procFilter === 'ACTIVE' ? 'active' : ''}" onclick="EmergencyModule.setProcFilter('ACTIVE')">
          <div class="kpi-top"><span class="kpi-label">Active Emergency Cases</span></div>
          <div class="kpi-value">${activeCases}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-info-req ${state.procFilter === 'AWAIT_STAB' ? 'active' : ''}" onclick="EmergencyModule.setProcFilter('AWAIT_STAB')">
          <div class="kpi-top"><span class="kpi-label">Awaiting Stabilization</span></div>
          <div class="kpi-value">${awaitingStab}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-partial ${state.procFilter === 'PEND_ELIG' ? 'active' : ''}" onclick="EmergencyModule.setProcFilter('PEND_ELIG')">
          <div class="kpi-top"><span class="kpi-label">Pending Eligibility</span></div>
          <div class="kpi-value">${pendingElig}</div>
        </button>
        <button type="button" class="pre-kpi-card ${state.procFilter === 'RETRO_REQ' ? 'active' : ''}" onclick="EmergencyModule.setProcFilter('RETRO_REQ')">
          <div class="kpi-top"><span class="kpi-label">Retro Auth Required</span></div>
          <div class="kpi-value">${retroReq}</div>
        </button>
        <div class="pre-kpi-card">
          <div class="kpi-top"><span class="kpi-label">Auth Pending Decision</span></div>
          <div class="kpi-value">${authPending}</div>
        </div>
        <button type="button" class="pre-kpi-card kpi-approved ${state.procFilter === 'Insurance Processing Completed' ? 'active' : ''}" onclick="EmergencyModule.setProcFilter('Insurance Processing Completed')">
          <div class="kpi-top"><span class="kpi-label">Processing Completed</span></div>
          <div class="kpi-value">${completed}</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr 1fr auto;">
            <input type="text" class="ins-input" placeholder="Search Case ID, Patient, Visit ID, Auth Ref..." value="${esc(state.search)}" oninput="EmergencyModule.setSearch(this.value)" />
            <select class="ins-select" onchange="EmergencyModule.setProviderFilter(this.value)">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${esc(p)}" ${state.providerFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
            <select class="ins-select" onchange="EmergencyModule.setStabFilter(this.value)">
              <option value="All">All Stabilization</option>
              ${['Awaiting Clinical Confirmation', 'Treatment Ongoing', 'Stabilized', 'Clinical Information Requires Review'].map(s => `<option value="${s}" ${state.stabFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <select class="ins-select" onchange="EmergencyModule.setProcFilter(this.value)">
              <option value="All">All Processing Status</option>
              ${['Emergency Case Registered', 'Awaiting Stabilization Confirmation', 'Retrospective Authorization Required', 'Authorization Submitted', 'Exception Requires Review', 'Insurance Processing Completed'].map(s => `<option value="${s}" ${state.procFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EmergencyModule.clearFilters()">Clear</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Patient Name</th>
                <th>Visit ID</th>
                <th>Admission Date</th>
                <th>Insurance Provider</th>
                <th>Stabilization</th>
                <th>Eligibility</th>
                <th>Auth Status</th>
                <th>Processing Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="10" style="text-align:center;padding:24px;color:#64748b;">No emergency cases match these filters.</td></tr>` : filtered.map(c => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${esc(c.emergencyCaseId)}</td>
                  <td><strong>${esc(c.patientName)}</strong> <span style="font-size:11px;color:#64748b;">(${esc(c.patientId)})</span></td>
                  <td class="font-mono">${esc(c.visitId)}</td>
                  <td>${esc(c.emergencyArrivalAt)}</td>
                  <td>${esc(c.insuranceProvider || 'Pending Info')}</td>
                  <td><span class="cl-badge ${getBadgeClass(c.stabilizationStatus)}">${esc(c.stabilizationStatus)}</span></td>
                  <td><span class="cl-badge ${getBadgeClass(c.eligibilityStatus)}">${esc(c.eligibilityStatus)}</span></td>
                  <td><span class="cl-badge ${getBadgeClass(c.authorizationStatus)}">${esc(c.authorizationStatus)}</span></td>
                  <td><span class="cl-badge ${getBadgeClass(c.insuranceProcessingStatus)}">${esc(c.insuranceProcessingStatus)}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EmergencyModule.openDetails('${esc(c.emergencyCaseId)}')">View</button>
                      ${c.retrospectiveAuthorizationPermission === 'Permitted' && !c.retrospectiveAuthorizationRequestId ? `
                        <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="EmergencyModule.goToRetroAuth('${esc(c.emergencyCaseId)}')">Request Retro Auth</button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function openDetails(caseId, tab = 'overview') {
    state.activeCaseId = caseId;
    state.detailTab = tab;
    state.mode = 'details';
    renderDetails(AppLayout.getModuleContainer());
  }

  function renderDetails(container) {
    const c = EmergencyData.getCases().find(x => x.emergencyCaseId === state.activeCaseId);
    if (!c) { state.mode = 'list'; renderMainPage(container); return; }
    const esc = Utils.escapeHtml;

    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'encounter', label: 'Emergency Encounter' },
      { id: 'eligpolicy', label: 'Eligibility & Policy Review' },
      { id: 'notification', label: 'Emergency Notification' },
      { id: 'retroauth', label: 'Retrospective Authorization' },
      { id: 'history', label: 'Activity History' }
    ];

    let body = '';
    if (state.detailTab === 'overview') {
      body = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Emergency Case ID</div><div class="detail-kv-val font-mono">${esc(c.emergencyCaseId)}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${esc(c.patientName)} (${esc(c.patientId)})</div></div>
          <div><div class="detail-kv-label">Visit / Admission ID</div><div class="detail-kv-val font-mono">${esc(c.visitId)} / ${esc(c.admissionId)}</div></div>
          <div><div class="detail-kv-label">Stabilization Status</div><div class="detail-kv-val"><span class="cl-badge ${getBadgeClass(c.stabilizationStatus)}">${esc(c.stabilizationStatus)}</span></div></div>
          <div><div class="detail-kv-label">Eligibility Status</div><div class="detail-kv-val"><span class="cl-badge ${getBadgeClass(c.eligibilityStatus)}">${esc(c.eligibilityStatus)}</span></div></div>
          <div><div class="detail-kv-label">Retro Auth Permission</div><div class="detail-kv-val"><strong>${esc(c.retrospectiveAuthorizationPermission)}</strong></div></div>
        </div>
        <div class="elig-banner elig-banner-info" style="margin-bottom:12px;">
          <span><strong>Exception Reason:</strong> ${esc(c.emergencyExceptionReason)} (Clinical Ref: ${esc(c.clinicalEmergencyReference)})</span>
        </div>
      `;
    } else if (state.detailTab === 'encounter') {
      body = `
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Arrival Date/Time</div><div class="detail-kv-val">${esc(c.emergencyArrivalAt)}</div></div>
          <div><div class="detail-kv-label">Treatment Started</div><div class="detail-kv-val">${esc(c.treatmentStartedAt)}</div></div>
          <div><div class="detail-kv-label">Department / Doctor</div><div class="detail-kv-val">${esc(c.department)} / ${esc(c.treatingDoctor)}</div></div>
          <div><div class="detail-kv-label">Stabilization Ref</div><div class="detail-kv-val font-mono">${esc(c.stabilizationReference || 'Pending Clinical Confirmation')}</div></div>
          <div><div class="detail-kv-label">Stabilized At</div><div class="detail-kv-val">${esc(c.stabilizedAt || '—')}</div></div>
          <div style="grid-column:span 3;"><div class="detail-kv-label">Documented Emergency Reason</div><div class="detail-kv-val">${esc(c.documentedEmergencyReason)}</div></div>
        </div>
      `;
    } else if (state.detailTab === 'eligpolicy') {
      body = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${esc(c.insuranceProvider || 'Not Provided')}</div></div>
          <div><div class="detail-kv-label">Policy / Membership</div><div class="detail-kv-val font-mono">${esc(c.policyNumber || '—')} / ${esc(c.membershipId || '—')}</div></div>
          <div><div class="detail-kv-label">Eligibility Ref</div><div class="detail-kv-val font-mono">${esc(c.eligibilityVerificationId || 'Pending')} (${esc(c.eligibilityStatus)})</div></div>
          <div><div class="detail-kv-label">Policy Review Status</div><div class="detail-kv-val">${esc(c.policyReviewStatus)}</div></div>
          <div><div class="detail-kv-label">Retrospective Auth</div><div class="detail-kv-val"><strong>${esc(c.retrospectiveAuthorizationPermission)}</strong></div></div>
          <div><div class="detail-kv-label">Policy Submission Deadline</div><div class="detail-kv-val">${esc(c.policyDeadline ? Utils.formatDate(c.policyDeadline) : 'Not Documented')}</div></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${c.eligibilityStatus === 'Pending Verification' ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="EmergencyModule.runRetroEligibility('${esc(c.emergencyCaseId)}')">Verify Retrospective Eligibility</button>` : ''}
          ${c.retrospectiveAuthorizationPermission === 'Policy Information Unavailable' ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EmergencyModule.reviewPolicyModal('${esc(c.emergencyCaseId)}')">Update Insurance &amp; Review Policy</button>` : ''}
        </div>
      `;
    } else if (state.detailTab === 'notification') {
      body = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Notification Ref</div><div class="detail-kv-val font-mono">${esc(c.emergencyNotificationReference || 'Not Recorded')}</div></div>
          <div><div class="detail-kv-label">Notification Status</div><div class="detail-kv-val"><span class="cl-badge ${getBadgeClass(c.notificationStatus)}">${esc(c.notificationStatus)}</span></div></div>
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${esc(c.insuranceProvider || '—')}</div></div>
        </div>
        ${c.notificationStatus !== 'Recorded' && c.insuranceProvider ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="EmergencyModule.recordNotification('${esc(c.emergencyCaseId)}')">Record Simulated Emergency Notification</button>` : ''}
      `;
    } else if (state.detailTab === 'retroauth') {
      body = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Retro Auth Request ID</div><div class="detail-kv-val font-mono">${esc(c.retrospectiveAuthorizationRequestId || 'Not Created')}</div></div>
          <div><div class="detail-kv-label">Authorization Status</div><div class="detail-kv-val"><span class="cl-badge ${getBadgeClass(c.authorizationStatus)}">${esc(c.authorizationStatus)}</span></div></div>
          <div><div class="detail-kv-label">Policy Permission</div><div class="detail-kv-val">${esc(c.retrospectiveAuthorizationPermission)}</div></div>
        </div>
        ${c.retrospectiveAuthorizationPermission === 'Permitted' ? `
          <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="EmergencyModule.goToRetroAuth('${esc(c.emergencyCaseId)}')">
            ${c.retrospectiveAuthorizationRequestId ? 'Open Retrospective Authorization' : 'Create Retrospective Authorization Request'}
          </button>
        ` : `<div class="elig-banner elig-banner-warning"><span>Retrospective authorization is ${esc(c.retrospectiveAuthorizationPermission)}. Route through standard coverage/financial review.</span></div>`}
      `;
    } else if (state.detailTab === 'history') {
      body = `
        <div class="pre-timeline">
          ${(c.caseHistory || []).map(h => `
            <div class="pre-timeline-item">
              <strong>${esc(h.action)}</strong>
              <div class="history-meta">${esc(h.dateTime)} &bull; ${esc(h.user)} &bull; Ref: ${esc(h.ref)}</div>
              <div class="history-remarks">${esc(h.remarks)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Emergency Case — ${esc(c.emergencyCaseId)}</h1>
          <p>${esc(c.patientName)} (${esc(c.patientId)}) &bull; <span class="cl-badge ${getBadgeClass(c.insuranceProcessingStatus)}">${esc(c.insuranceProcessingStatus)}</span></p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="EmergencyModule.backToList()">&larr; Back</button>
          ${c.insuranceProcessingStatus !== 'Insurance Processing Completed' && c.stabilizationStatus === 'Stabilized' && c.eligibilityStatus !== 'Pending Verification' ? `
            <button type="button" class="ins-btn ins-btn-primary" onclick="EmergencyModule.completeProcessing('${esc(c.emergencyCaseId)}')">Complete Insurance Processing</button>
          ` : ''}
        </div>
      </div>
      <div class="ins-card">
        <div class="settings-tabs">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${state.detailTab === t.id ? 'active' : ''}" onclick="EmergencyModule.openDetails('${esc(c.emergencyCaseId)}', '${t.id}')">${t.label}</button>`).join('')}
        </div>
        ${body}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function runRetroEligibility(caseId) {
    const list = EmergencyData.getCases();
    const c = list.find(x => x.emergencyCaseId === caseId);
    if (!c) return;
    if (!c.insuranceProvider || !c.policyNumber) {
      Utils.showToast('Please enter Insurance Provider and Policy Number first.', 'warning');
      reviewPolicyModal(caseId);
      return;
    }
    c.eligibilityVerificationId = 'ELG-EMG-' + Date.now().toString().slice(-4);
    c.eligibilityStatus = 'Eligible';
    c.policyReviewStatus = 'Reviewed';
    c.retrospectiveAuthorizationPermission = c.insuranceProvider === 'Niva Bupa' ? 'Not Permitted' : 'Permitted';
    c.insuranceProcessingStatus = c.retrospectiveAuthorizationPermission === 'Permitted' ? 'Retrospective Authorization Required' : 'Exception Requires Review';
    c.caseHistory.push({
      dateTime: Utils.formatDateTime(new Date()),
      action: 'Eligibility Verification Completed',
      user: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer',
      ref: c.eligibilityVerificationId,
      prev: 'Pending Verification',
      next: 'Eligible',
      remarks: `Verified against emergency treatment date ${c.treatmentStartedAt}`
    });
    EmergencyData.saveCases(list);
    Utils.showToast(`Retrospective eligibility verified (${c.eligibilityVerificationId}).`, 'success');
    renderDetails(AppLayout.getModuleContainer());
  }

  function reviewPolicyModal(caseId) {
    const c = EmergencyData.getCases().find(x => x.emergencyCaseId === caseId);
    if (!c) return;
    const esc = Utils.escapeHtml;
    const body = `
      <div>
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Insurance Provider</label>
          <select id="emgPolProv" class="ins-select">
            <option value="ICICI Lombard" ${c.insuranceProvider === 'ICICI Lombard' ? 'selected' : ''}>ICICI Lombard</option>
            <option value="Star Health Insurance" ${c.insuranceProvider === 'Star Health Insurance' ? 'selected' : ''}>Star Health Insurance</option>
            <option value="HDFC ERGO" ${c.insuranceProvider === 'HDFC ERGO' ? 'selected' : ''}>HDFC ERGO</option>
            <option value="Niva Bupa" ${c.insuranceProvider === 'Niva Bupa' ? 'selected' : ''}>Niva Bupa</option>
          </select>
        </div>
        <div class="elig-grid-2">
          <div class="ins-form-group"><label class="ins-label">Policy Number</label><input type="text" id="emgPolNum" class="ins-input" value="${esc(c.policyNumber || 'POL-EMG-9901')}" /></div>
          <div class="ins-form-group"><label class="ins-label">Membership ID</label><input type="text" id="emgMemId" class="ins-input" value="${esc(c.membershipId || 'MEM-EMG-101')}" /></div>
        </div>
      </div>
    `;
    const footer = `
      <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
      <button type="button" class="ins-btn ins-btn-primary" onclick="EmergencyModule.savePolicyUpdate('${esc(caseId)}')">Save &amp; Verify</button>
    `;
    AppLayout.openModal(`Update Insurance Information — ${caseId}`, body, footer);
  }

  function savePolicyUpdate(caseId) {
    const list = EmergencyData.getCases();
    const c = list.find(x => x.emergencyCaseId === caseId);
    if (!c) return;
    c.insuranceProvider = document.getElementById('emgPolProv').value;
    c.policyNumber = document.getElementById('emgPolNum').value.trim();
    c.membershipId = document.getElementById('emgMemId').value.trim();
    EmergencyData.saveCases(list);
    AppLayout.closeModal();
    runRetroEligibility(caseId);
  }

  function recordNotification(caseId) {
    const list = EmergencyData.getCases();
    const c = list.find(x => x.emergencyCaseId === caseId);
    if (!c) return;
    c.emergencyNotificationReference = 'NOTIF-EMG-' + Date.now().toString().slice(-4);
    c.notificationStatus = 'Recorded';
    c.caseHistory.push({
      dateTime: Utils.formatDateTime(new Date()),
      action: 'Emergency Notification Recorded',
      user: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer',
      ref: c.emergencyNotificationReference,
      prev: 'Pending',
      next: 'Recorded',
      remarks: `Simulated emergency admission notification logged for ${c.insuranceProvider}`
    });
    EmergencyData.saveCases(list);
    Utils.showToast(`Emergency notification ${c.emergencyNotificationReference} recorded.`, 'success');
    renderDetails(AppLayout.getModuleContainer());
  }

  function completeProcessing(caseId) {
    const list = EmergencyData.getCases();
    const c = list.find(x => x.emergencyCaseId === caseId);
    if (!c) return;
    c.insuranceProcessingStatus = 'Insurance Processing Completed';
    c.caseHistory.push({
      dateTime: Utils.formatDateTime(new Date()),
      action: 'Insurance Processing Completed',
      user: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer',
      ref: c.emergencyCaseId,
      prev: 'Active',
      next: 'Insurance Processing Completed',
      remarks: 'Administrative emergency insurance processing completed'
    });
    EmergencyData.saveCases(list);
    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Emergency Treatment',
        category: 'Emergency Exception',
        action: 'Emergency Insurance Processing Completed',
        entityType: 'EmergencyCase',
        entityId: c.emergencyCaseId,
        newState: 'Insurance Processing Completed',
        outcome: 'Success',
        remarks: `Completed processing for ${c.patientId}`
      });
    }
    Utils.showToast(`Emergency case ${caseId} processing completed.`, 'success');
    renderDetails(AppLayout.getModuleContainer());
  }

  function openRegisterModal() {
    const body = `
      <div>
        <div class="elig-banner elig-banner-info" style="margin-bottom:10px;">
          <span>Policy number and prior authorization are NOT required to register an emergency treatment exception.</span>
        </div>
        <div class="elig-grid-2" style="margin-bottom:10px;">
          <div class="ins-form-group"><label class="ins-label">Patient Name <span class="required">*</span></label><input type="text" id="newEmgPatName" class="ins-input" placeholder="e.g. Suresh Menon" /></div>
          <div class="ins-form-group"><label class="ins-label">Patient ID / MRN <span class="required">*</span></label><input type="text" id="newEmgPatId" class="ins-input" placeholder="e.g. PAT-1010" /></div>
          <div class="ins-form-group"><label class="ins-label">Visit ID <span class="required">*</span></label><input type="text" id="newEmgVisitId" class="ins-input" placeholder="e.g. VIS-EMG-909" /></div>
          <div class="ins-form-group"><label class="ins-label">Clinical Emergency Ref</label><input type="text" id="newEmgClinRef" class="ins-input" value="CLIN-EMG-${Math.floor(1000 + Math.random() * 9000)}" /></div>
        </div>
        <div class="elig-grid-2" style="margin-bottom:10px;">
          <div class="ins-form-group">
            <label class="ins-label">Exception Reason</label>
            <select id="newEmgExReason" class="ins-select">
              <option value="Immediate Emergency Treatment Required">Immediate Emergency Treatment Required</option>
              <option value="Patient Unable to Provide Insurance Details">Patient Unable to Provide Insurance Details</option>
              <option value="Insurance Information Not Available at Admission">Insurance Information Not Available at Admission</option>
              <option value="Prior Authorization Could Not Be Obtained Before Treatment">Prior Authorization Could Not Be Obtained Before Treatment</option>
            </select>
          </div>
          <div class="ins-form-group">
            <label class="ins-label">Insurance Provider (Optional)</label>
            <input type="text" id="newEmgProv" class="ins-input" placeholder="Leave blank if unavailable" />
          </div>
        </div>
        <div class="ins-form-group">
          <label class="ins-label">Documented Clinical Emergency Summary</label>
          <input type="text" id="newEmgDocSummary" class="ins-input" placeholder="From clinical encounter record..." />
        </div>
      </div>
    `;
    const footer = `
      <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
      <button type="button" class="ins-btn ins-btn-primary" onclick="EmergencyModule.saveNewCase()">Register Emergency Case</button>
    `;
    AppLayout.openModal('Register Emergency Treatment Exception', body, footer);
  }

  function saveNewCase() {
    const patName = (document.getElementById('newEmgPatName').value || '').trim();
    const patId = (document.getElementById('newEmgPatId').value || '').trim();
    const visitId = (document.getElementById('newEmgVisitId').value || '').trim();
    const clinRef = (document.getElementById('newEmgClinRef').value || '').trim();
    const exReason = document.getElementById('newEmgExReason').value;
    const prov = (document.getElementById('newEmgProv').value || '').trim();
    const summary = (document.getElementById('newEmgDocSummary').value || '').trim();

    if (!patName || !patId || !visitId) {
      Utils.showToast('Patient Name, Patient ID, and Visit ID are required.', 'error');
      return;
    }

    const list = EmergencyData.getCases();
    if (list.some(c => c.visitId === visitId)) {
      Utils.showToast(`An emergency exception already exists for Visit ${visitId}.`, 'error');
      return;
    }

    const id = 'EMG-2026-' + String(list.length + 1).padStart(3, '0');
    const nowStr = Utils.formatDateTime(new Date());
    list.unshift({
      emergencyCaseId: id,
      patientId: patId,
      patientName: patName,
      visitId,
      admissionId: 'ADM-' + visitId.replace(/\D/g, '').slice(-4),
      clinicalEmergencyReference: clinRef,
      emergencyArrivalAt: nowStr,
      treatmentStartedAt: nowStr,
      department: 'Emergency & Trauma',
      treatingDoctor: 'Duty Emergency Physician',
      documentedEmergencyReason: summary || 'Emergency care initiated per clinical record',
      emergencyExceptionReason: exReason,
      stabilizationStatus: 'Awaiting Clinical Confirmation',
      stabilizationReference: '',
      stabilizedAt: '',
      insuranceProvider: prov,
      policyNumber: '',
      membershipId: '',
      eligibilityVerificationId: '',
      eligibilityStatus: 'Pending Verification',
      policyReviewStatus: 'Pending',
      retrospectiveAuthorizationPermission: 'Policy Information Unavailable',
      emergencyNotificationReference: '',
      notificationStatus: prov ? 'Pending' : 'Not Required',
      retrospectiveAuthorizationRequestId: '',
      authorizationStatus: 'Not Initiated',
      insuranceProcessingStatus: 'Emergency Case Registered',
      assignedOfficer: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer',
      recordedBy: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer',
      recordedAt: nowStr,
      caseHistory: [
        { dateTime: nowStr, action: 'Emergency Case Registered', user: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer', ref: id, prev: '—', next: 'Emergency Case Registered', remarks: exReason }
      ]
    });
    EmergencyData.saveCases(list);
    AppLayout.closeModal();
    Utils.showToast(`Emergency case ${id} registered.`, 'success');
    renderMainPage(AppLayout.getModuleContainer());
  }

  function goToRetroAuth(caseId) {
    if (typeof RetrospectiveAuthModule !== 'undefined') {
      RetrospectiveAuthModule.openFromEmergencyCase(caseId);
      AppLayout.navigate('preauth', true, 'retrospective');
    }
  }

  function backToList() { state.mode = 'list'; state.activeCaseId = null; renderMainPage(AppLayout.getModuleContainer()); }
  function refresh() { Utils.showToast('Emergency cases refreshed.', 'info'); render(AppLayout.getModuleContainer()); }
  function setSearch(v) { state.search = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setProviderFilter(v) { state.providerFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setStabFilter(v) { state.stabFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setProcFilter(v) { state.procFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function clearFilters() { state.search = ''; state.providerFilter = 'All'; state.stabFilter = 'All'; state.procFilter = 'All'; renderMainPage(AppLayout.getModuleContainer()); }

  return {
    render,
    openDetails,
    runRetroEligibility,
    reviewPolicyModal,
    savePolicyUpdate,
    recordNotification,
    completeProcessing,
    openRegisterModal,
    saveNewCase,
    goToRetroAuth,
    backToList,
    refresh,
    setSearch,
    setProviderFilter,
    setStabFilter,
    setProcFilter,
    clearFilters
  };
})();
