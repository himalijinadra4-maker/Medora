/**
 * MEDORA DOCTOR PORTAL — DIAGNOSTIC ORDERS & LABORATORY CENTER
 * Pathology requisitions and imaging studies with multi-test order support, PACS review, patient-row order actions, and critical results escalation.
 */

window.DiagnosticsPage = (function() {
  'use strict';

  let currentTab = 'all';
  let searchTerm = '';

  const ESCALATION_RECIPIENTS = {
    'Nurse': [
      'Nurse Brenda Moore, RN (Care Manager)',
      'Nurse David Jenkins, RN (Charge Nurse)',
      'Nurse Kelly Adams, RN (STAT Triage)'
    ],
    'Senior Doctor': [
      'Dr. Robert Chen, MD (Chief of Medicine)',
      'Dr. Marcus Miller, MD (Attending Physician)',
      'Dr. Emily Watson, MD (Clinical Director)'
    ],
    'Specialist': [
      'Dr. Arthur Campbell, MD (Cardiovascular Specialist)',
      'Dr. Karen Zhao, MD (Diagnostic Radiologist)',
      'Dr. Elena Rostova, MD (Endocrinologist)'
    ],
    'Laboratory Staff': [
      'James Wilson (Chief Pathologist)',
      'Dr. Kevin Scott (Clinical Chemistry Director)',
      'STAT Blood Bank & Hematology Desk'
    ],
    'Radiology Department': [
      'Dr. Karen Zhao, MD (Lead Radiologist)',
      'On-Call Interventional Radiologist',
      'Senior PACS Administrator'
    ],
    'Clinical Care Team': [
      'Rapid Response Team Alpha',
      'Cardio-Renal Collaborative Care Team',
      'Inpatient Pharmacotherapy Specialist'
    ],
    'Other Authorized Healthcare Professional': [
      'Patient Safety & Quality Officer',
      'Hospital Clinical Operations Coordinator'
    ]
  };

  function isLabCritical(lab) {
    if (lab.isCritical || lab.status === 'Critical' || lab.critical) return true;
    if (Array.isArray(lab.results)) {
      return lab.results.some(r => r.flag === 'Critical');
    }
    return false;
  }

  function getLabCriticalDetails(lab) {
    if (Array.isArray(lab.results)) {
      const crit = lab.results.find(r => r.flag === 'Critical');
      if (crit) {
        return {
          testName: crit.testName || crit.name,
          result: `${crit.value} ${crit.unit || ''} (Ref: ${crit.range || crit.refRange || '< 450'})`
        };
      }
    }
    return {
      testName: lab.testName || 'Critical Analyte Panel',
      result: 'Critical Pathological Value Marked'
    };
  }

  function isImagingCritical(img) {
    if (img.isCritical || img.critical || img.status === 'Critical') return true;
    if (img.findings && (img.findings.toLowerCase().includes('critical') || img.findings.toLowerCase().includes('38%'))) return true;
    if (img.impression && (img.impression.toLowerCase().includes('cardiomyopathy') || img.impression.toLowerCase().includes('hfref') || img.impression.toLowerCase().includes('critical'))) return true;
    return false;
  }

  function getImagingCriticalDetails(img) {
    return {
      testName: img.modality || 'Diagnostic Imaging Study',
      result: img.impression || 'Critical diagnostic imaging finding marked by radiologist'
    };
  }

  function render(container, params = {}) {
    if (params && params.tab) {
      currentTab = params.tab;
    }

    const facility = MedoraStore.getActiveFacility();
    const labOrders = MedoraStore.getLabOrders();
    const imagingReports = MedoraStore.getImagingReports();

    const readyCount = labOrders.filter(l => l.status === 'Results Ready').length + imagingReports.filter(i => i.status === 'Results Ready').length;

    let labsFiltered = labOrders;
    let imagingFiltered = imagingReports;

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      labsFiltered = labsFiltered.filter(l => 
        (l.patientName || '').toLowerCase().includes(q) ||
        (l.id || '').toLowerCase().includes(q) ||
        (l.patientId || '').toLowerCase().includes(q) ||
        (l.testName || '').toLowerCase().includes(q) ||
        (l.tests || []).some(t => (typeof t === 'string' ? t : t.name || '').toLowerCase().includes(q))
      );
      imagingFiltered = imagingFiltered.filter(i => 
        (i.patientName || '').toLowerCase().includes(q) ||
        (i.id || '').toLowerCase().includes(q) ||
        (i.modality || '').toLowerCase().includes(q) ||
        (i.studies || []).some(s => (s.name || '').toLowerCase().includes(q))
      );
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Diagnostic Orders</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Laboratory Requisitions, Pathology Results & Radiology Imaging PACS for <strong>${facility.name}</strong>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          <button class="btn btn-primary" onclick="MedoraActions.openCreateDiagnosticOrderModal()">
            ${MedoraComponents.getIcon('plus')} Create Diagnostic Order
          </button>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tab-nav" style="margin-bottom: 18px;">
        <button class="tab-item ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
          All Orders (${labOrders.length + imagingReports.length})
        </button>
        <button class="tab-item ${currentTab === 'labs' ? 'active' : ''}" data-tab="labs">
          Laboratory Pathology (${labOrders.length})
        </button>
        <button class="tab-item ${currentTab === 'imaging' ? 'active' : ''}" data-tab="imaging">
          Radiology & Imaging (${imagingReports.length})
        </button>
        <button class="tab-item ${currentTab === 'ready' ? 'active' : ''}" data-tab="ready">
          Results Ready (${readyCount})
        </button>
      </div>

      <!-- Search Toolbar -->
      <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="position:relative; width: 100%; max-width: 420px;">
            <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
              ${MedoraComponents.getIcon('search')}
            </span>
            <input type="text" class="form-control" id="diag-search-input" 
                   placeholder="Search test name, patient, study ID, MRN..." 
                   value="${searchTerm}" style="padding-left: 36px; height: 36px;" />
          </div>
          <div style="font-size: 12px; color: var(--text-secondary);">
            Showing <strong>${
              currentTab === 'labs' ? labsFiltered.length :
              (currentTab === 'imaging' ? imagingFiltered.length : labsFiltered.length + imagingFiltered.length)
            }</strong> active diagnostic records
          </div>
        </div>
      </div>

      <!-- Content Area -->
      ${renderDiagnosticContent(currentTab, labsFiltered, imagingFiltered)}
    `;

    attachListeners(container);
  }

  function renderDiagnosticContent(tab, labs, imaging) {
    if (tab === 'labs') {
      return renderLabTable(labs);
    } else if (tab === 'imaging') {
      return renderImagingTable(imaging);
    } else if (tab === 'ready') {
      const readyLabs = labs.filter(l => l.status === 'Results Ready');
      const readyImaging = imaging.filter(i => i.status === 'Results Ready');
      return `
        <div style="display:flex; flex-direction:column; gap:20px;">
          <div>
            <h3 style="font-size:14px; margin-bottom:10px;">Laboratory Findings Awaiting Review (${readyLabs.length})</h3>
            ${renderLabTable(readyLabs)}
          </div>
          <div>
            <h3 style="font-size:14px; margin-bottom:10px;">Imaging Studies Ready (${readyImaging.length})</h3>
            ${renderImagingTable(readyImaging)}
          </div>
        </div>
      `;
    }

    // Default 'all': render both tables
    return `
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div>
          <h3 style="font-size:14px; margin-bottom:10px;">Laboratory Requisitions (${labs.length})</h3>
          ${renderLabTable(labs)}
        </div>
        <div>
          <h3 style="font-size:14px; margin-bottom:10px;">Diagnostic Imaging Studies (${imaging.length})</h3>
          ${renderImagingTable(imaging)}
        </div>
      </div>
    `;
  }

  function renderLabTable(labOrders) {
    if (labOrders.length === 0) {
      return `
        <div class="card" style="padding:30px; text-align:center; color:var(--text-secondary);">
          No laboratory orders match criteria.
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient Details</th>
                <th>Tests / Analytes (Multi-Test)</th>
                <th>Order Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${labOrders.map(lab => {
                const testsList = Array.isArray(lab.tests) 
                  ? lab.tests.map(t => typeof t === 'string' ? t : t.name)
                  : [lab.testName || 'Laboratory Panel'];

                const critical = isLabCritical(lab);
                const escalated = lab.escalated === true;
                const mrn = lab.mrn || ('MRN-' + (lab.patientId ? lab.patientId.replace('P-', '') : '10294'));

                return `
                  <tr>
                    <td><strong class="text-mono">${lab.id}</strong></td>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(lab.patientName, null, 28)}
                        <div>
                          <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${lab.patientId}')">
                            ${lab.patientName}
                          </div>
                          <div class="text-sub">${lab.patientId} · <span style="font-family:monospace; font-weight:600;">${mrn}</span></div>
                        </div>
                      </div>
                    </td>
                    <td style="max-width:280px;">
                      <div style="display:flex; flex-direction:column; gap:3px;">
                        ${testsList.map(tName => `
                          <div style="display:flex; align-items:center; gap:6px;">
                            <span style="width:4px; height:4px; border-radius:50%; background:var(--mint-text);"></span>
                            <span style="font-weight:600; font-size:12px;">${tName}</span>
                          </div>
                        `).join('')}
                        ${lab.externalProvider ? `<div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">Provider: <strong>${lab.externalProvider}</strong></div>` : ''}
                      </div>
                    </td>
                    <td style="font-size:12px;">${lab.orderDate || lab.date}</td>
                    <td>${MedoraComponents.renderBadge(lab.priority)}</td>
                    <td>
                      <div style="display:flex; align-items:center; gap:6px;">
                        ${critical ? `
                          <span class="badge badge-critical" style="font-size:10.5px; font-weight:700;">
                            CRITICAL
                          </span>
                        ` : ''}
                        ${MedoraComponents.renderBadge(lab.status)}
                      </div>
                    </td>
                    <td style="text-align:right;">
                      <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap; align-items:center;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openLabResultsModal('${lab.id}')" title="View Results">
                          ${MedoraComponents.getIcon('eye')} Results
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateDiagnosticOrderModal('${lab.patientId}', 'Laboratory')" title="Create Diagnostic Order for ${lab.patientName}">
                          ${MedoraComponents.getIcon('plus')} Create Order
                        </button>
                        ${critical ? (
                          escalated ? `
                            <span class="badge" style="background:#FEF2F2; color:var(--critical); border:1px solid #FCA5A5; cursor:pointer; font-size:11px; padding:4px 8px;" onclick="DiagnosticsPage.viewEscalationDetails('${lab.id}', 'Laboratory')" title="View Escalation Audit Trail">
                              Escalated
                            </span>
                          ` : `
                            <button class="btn btn-secondary btn-sm" style="color:var(--critical); border-color:#FCA5A5; background:#FEF2F2;" onclick="DiagnosticsPage.openEscalationModal('${lab.id}', 'Laboratory')" title="Escalate Critical Diagnostic Result">
                              ${MedoraComponents.getIcon('alertTriangle')} Escalate
                            </button>
                          `
                        ) : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderImagingTable(imagingReports) {
    if (imagingReports.length === 0) {
      return `
        <div class="card" style="padding:30px; text-align:center; color:var(--text-secondary);">
          No imaging studies match criteria.
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Study ID</th>
                <th>Patient Details</th>
                <th>Modality & Studies (Multi-Study)</th>
                <th>Radiologist</th>
                <th>Date</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${imagingReports.map(img => {
                const studiesList = img.studies && img.studies.length > 0 
                  ? img.studies.map(s => s.name)
                  : [img.modality || 'Diagnostic Study'];

                const critical = isImagingCritical(img);
                const escalated = img.escalated === true;
                const mrn = img.mrn || ('MRN-' + (img.patientId ? img.patientId.replace('P-', '') : '10294'));

                return `
                  <tr>
                    <td><strong class="text-mono">${img.id}</strong></td>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(img.patientName, null, 28)}
                        <div>
                          <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${img.patientId}')">
                            ${img.patientName}
                          </div>
                          <div class="text-sub">${img.patientId} · <span style="font-family:monospace; font-weight:600;">${mrn}</span></div>
                        </div>
                      </div>
                    </td>
                    <td style="max-width:280px;">
                      <div style="display:flex; flex-direction:column; gap:3px;">
                        ${studiesList.map(sName => `
                          <div style="display:flex; align-items:center; gap:6px;">
                            <span style="width:4px; height:4px; border-radius:50%; background:var(--mint-text);"></span>
                            <span style="font-weight:600; font-size:12px;">${sName}</span>
                          </div>
                        `).join('')}
                      </div>
                    </td>
                    <td style="font-size:12px;">${img.radiologist}</td>
                    <td style="font-size:12px;">${img.date}</td>
                    <td>
                      <div style="display:flex; align-items:center; gap:6px;">
                        ${critical ? `
                          <span class="badge badge-critical" style="font-size:10.5px; font-weight:700;">
                            CRITICAL
                          </span>
                        ` : ''}
                        ${MedoraComponents.renderBadge(img.status)}
                      </div>
                    </td>
                    <td style="text-align:right;">
                      <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap; align-items:center;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openImagingReportModal('${img.id}')" title="View Report / PACS">
                          ${MedoraComponents.getIcon('eye')} Report
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateDiagnosticOrderModal('${img.patientId}', 'Imaging')" title="Create Diagnostic Order for ${img.patientName}">
                          ${MedoraComponents.getIcon('plus')} Create Order
                        </button>
                        ${critical ? (
                          escalated ? `
                            <span class="badge" style="background:#FEF2F2; color:var(--critical); border:1px solid #FCA5A5; cursor:pointer; font-size:11px; padding:4px 8px;" onclick="DiagnosticsPage.viewEscalationDetails('${img.id}', 'Imaging')" title="View Escalation Audit Trail">
                              Escalated
                            </span>
                          ` : `
                            <button class="btn btn-secondary btn-sm" style="color:var(--critical); border-color:#FCA5A5; background:#FEF2F2;" onclick="DiagnosticsPage.openEscalationModal('${img.id}', 'Imaging')" title="Escalate Critical Diagnostic Result">
                              ${MedoraComponents.getIcon('alertTriangle')} Escalate
                            </button>
                          `
                        ) : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openEscalationModal(orderId, category) {
    const isImaging = (category === 'Imaging' || category === 'imaging');
    const order = isImaging 
      ? MedoraStore.getImagingReports().find(i => i.id === orderId)
      : MedoraStore.getLabOrders().find(l => l.id === orderId);

    if (!order) return;

    const patient = MedoraStore.getPatientById(order.patientId);
    const critDetails = isImaging ? getImagingCriticalDetails(order) : getLabCriticalDetails(order);
    const mrn = order.mrn || (patient ? patient.mrn : ('MRN-' + order.patientId.replace('P-', '')));

    const bodyHtml = `
      <form id="diag-escalation-form" style="max-height: calc(85vh - 140px); overflow-y: auto; padding-right: 4px;">
        <!-- Alert Header Box -->
        <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:8px; padding:12px 14px; margin-bottom:16px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="color:var(--critical);">${MedoraComponents.getIcon('alertTriangle')}</span>
            <strong style="color:var(--critical); font-size:13px;">Critical Diagnostic Result Escalation Protocol</strong>
          </div>
          <div style="font-size:12px; color:var(--text-primary); line-height:1.45;">
            Order: <strong style="font-family:monospace;">${order.id}</strong> (${category}) · Patient: <strong>${order.patientName}</strong> (${order.patientId}) · MRN: <strong style="font-family:monospace;">${mrn}</strong><br>
            Flagged Finding: <strong style="color:var(--critical);">${critDetails.testName}</strong> — <em>${critDetails.result}</em>
          </div>
        </div>

        <!-- Read-Only Context Fields -->
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <label class="form-label" style="font-size:11px;">Patient Name (Auto-Selected)</label>
            <input type="text" class="form-control" value="${order.patientName} (${order.patientId})" readonly style="background:#F9FAFB;" />
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Diagnostic Order & MRN</label>
            <input type="text" class="form-control" value="${order.id} · ${mrn}" readonly style="background:#F9FAFB;" />
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 2fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <label class="form-label" style="font-size:11px;">Critical Test or Study</label>
            <input type="text" class="form-control" id="esc-crit-test" value="${critDetails.testName}" readonly style="background:#F9FAFB;" />
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Escalation Priority <span class="required">*</span></label>
            <select class="form-control" id="esc-priority" required>
              <option value="Critical STAT" selected>Critical STAT (Immediate)</option>
              <option value="Urgent (Within 2 Hours)">Urgent (Within 2 Hours)</option>
              <option value="High Urgency">High Urgency</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label" style="font-size:11px;">Critical Result Finding</label>
          <input type="text" class="form-control" id="esc-crit-result" value="${critDetails.result}" readonly style="background:#F9FAFB;" />
        </div>

        <!-- Escalate To (Role/Department) & Assigned Professional Dropdowns -->
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <label class="form-label" style="font-size:11px;">${(MedoraStore.isPrivatePractice && MedoraStore.isPrivatePractice()) ? 'Authorized Escalation Pathway' : 'Escalate To (Role / Department)'} <span class="required">*</span></label>
            <select class="form-control" id="esc-role-select" required>
              ${(MedoraStore.isPrivatePractice && MedoraStore.isPrivatePractice()) ? `
                <option value="External Hospital ED" selected>External Hospital Emergency Referral</option>
                <option value="External Specialist">External Specialist Partner</option>
                <option value="Primary Physician">Primary Physician (Direct Patient Outreach)</option>
              ` : `
                <option value="Senior Doctor" selected>Senior Doctor</option>
                <option value="Nurse">Nurse</option>
                <option value="Specialist">Specialist</option>
                <option value="Laboratory Staff">Laboratory Staff</option>
                <option value="Radiology Department">Radiology Department</option>
                <option value="Clinical Care Team">Clinical Care Team</option>
                <option value="Other Authorized Healthcare Professional">Other Authorized Healthcare Professional</option>
              `}
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Assigned Professional <span class="required">*</span></label>
            <select class="form-control" id="esc-assigned-professional" required>
              <!-- Populated dynamically based on role -->
            </select>
          </div>
        </div>

        <!-- Mandatory Escalation Reason -->
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Mandatory Escalation Reason <span class="required">*</span></label>
          <select class="form-control" id="esc-reason-select" required style="margin-bottom:6px;">
            <option value="" disabled selected>Select clinical escalation trigger...</option>
            <option value="Critical biometric threshold exceeded requiring immediate physician assessment">Critical biometric threshold exceeded requiring immediate physician assessment</option>
            <option value="Acute pathological lab finding with potential rapid clinical deterioration">Acute pathological lab finding with potential rapid clinical deterioration</option>
            <option value="STAT confirmatory redraw required due to abnormal cardiac or renal marker">STAT confirmatory redraw required due to abnormal cardiac or renal marker</option>
            <option value="Immediate medication dose hold or titration required per protocol">Immediate medication dose hold or titration required per protocol</option>
            <option value="Specialist consult requested for emergent imaging finding">Specialist consult requested for emergent imaging finding</option>
            <option value="Other clinical urgency">Other clinical urgency</option>
          </select>
          <input type="text" class="form-control" id="esc-custom-reason" placeholder="Specific clinical reason details..." required value="Critical laboratory threshold marked — immediate bedside evaluation and repeat verification required." />
        </div>

        <!-- Mandatory Clinical Notes -->
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Clinical Notes & Action Guidance <span class="required">*</span></label>
          <textarea class="form-control" id="esc-clinical-notes" rows="3" placeholder="Provide detailed clinical assessment, history, physical context, and guidance..." required>Abnormal critical marker flagged. Notify lead physician, repeat diagnostic panel stat, withhold nephrotoxic or interacting therapies, and monitor bedside vitals every 30 minutes.</textarea>
        </div>

        <!-- Required Action & Response Due -->
        <div style="display:grid; grid-template-columns: 2fr 1fr; gap:12px; margin-bottom:14px;">
          <div>
            <label class="form-label" style="font-size:11px;">Required Clinical Action <span class="required">*</span></label>
            <select class="form-control" id="esc-required-action" required>
              <option value="Immediate Bedside Clinical Evaluation" selected>Immediate Bedside Clinical Evaluation</option>
              <option value="STAT Confirmatory / Repeat Blood Draw">STAT Confirmatory / Repeat Blood Draw</option>
              <option value="Medication Hold / Urgent Dose Adjustment">Medication Hold / Urgent Dose Adjustment</option>
              <option value="Urgent Specialist Consult">Urgent Specialist Consult</option>
              <option value="Direct Patient Contact & Clinic Visit">Direct Patient Contact & Clinic Visit</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Response Due Date & Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="esc-due-time" value="Within 60 Minutes" required />
          </div>
        </div>

        <div style="font-size:11px; color:var(--text-muted); background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 12px;">
          Confirming this escalation will record the protocol in the patient's medical records, raise a Critical Alert, schedule an escalated task, update the dashboard metrics, and notify the selected professional. Escalating does not mark the critical result resolved.
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Escalate Critical Diagnostic Result',
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-diag-escalation" style="background:var(--critical); border-color:var(--critical);">
          Confirm Escalation
        </button>
      `,
      onRender: (modalEl) => {
        const form = modalEl.querySelector('#diag-escalation-form');
        const roleSelect = modalEl.querySelector('#esc-role-select');
        const profSelect = modalEl.querySelector('#esc-assigned-professional');
        const reasonSelect = modalEl.querySelector('#esc-reason-select');
        const customReasonInput = modalEl.querySelector('#esc-custom-reason');

        function updateProfessionals(role) {
          const privateMap = {
            'External Hospital ED': ['St. Jude Medical Center ED', 'Mercy General Hospital ED'],
            'External Specialist': ['Dr. Miriam Kofi, MD (External Ophthalmology)', 'Dr. Arthur Campbell, MD (Cardiology Partner)'],
            'Primary Physician': ['Dr. Sarah Bennett, MD (Direct Patient Contact)']
          };
          const list = (MedoraStore.isPrivatePractice && MedoraStore.isPrivatePractice())
            ? (privateMap[role] || privateMap['External Hospital ED'])
            : (ESCALATION_RECIPIENTS[role] || ESCALATION_RECIPIENTS['Senior Doctor']);
          profSelect.innerHTML = list.map((p, idx) => `
            <option value="${p}" ${idx === 0 ? 'selected' : ''}>${p}</option>
          `).join('');
        }

        roleSelect.onchange = () => updateProfessionals(roleSelect.value);
        updateProfessionals(roleSelect.value);

        if (reasonSelect) {
          reasonSelect.onchange = () => {
            if (reasonSelect.value) {
              customReasonInput.value = reasonSelect.value;
            }
          };
        }

        modalEl.querySelector('#btn-confirm-diag-escalation').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const priority = modalEl.querySelector('#esc-priority').value;
          const role = roleSelect.value;
          const assignedProfessional = profSelect.value;
          const reason = customReasonInput.value.trim();
          const notes = modalEl.querySelector('#esc-clinical-notes').value.trim();
          const requiredAction = modalEl.querySelector('#esc-required-action').value;
          const dueTime = modalEl.querySelector('#esc-due-time').value.trim();

          if (!reason) {
            MedoraComponents.showToast('Please specify a mandatory escalation reason.', 'error');
            customReasonInput.focus();
            return;
          }

          if (!notes) {
            MedoraComponents.showToast('Please enter detailed clinical notes.', 'error');
            modalEl.querySelector('#esc-clinical-notes').focus();
            return;
          }

          MedoraStore.addDiagnosticEscalation(orderId, category, {
            criticalTest: critDetails.testName,
            criticalResult: critDetails.result,
            priority: priority,
            escalateTo: role,
            assignedProfessional: assignedProfessional,
            reason: reason,
            notes: notes,
            requiredAction: requiredAction,
            responseDueDate: dueTime
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Critical finding escalated to ${assignedProfessional}. Alerts, tasks, and patient records updated.`, 'success');

          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  function viewEscalationDetails(orderId, category) {
    const isImaging = (category === 'Imaging' || category === 'imaging');
    const order = isImaging 
      ? MedoraStore.getImagingReports().find(i => i.id === orderId)
      : MedoraStore.getLabOrders().find(l => l.id === orderId);

    if (!order || !order.escalations || order.escalations.length === 0) {
      MedoraComponents.showToast('No active escalation history found for this record.', 'info');
      return;
    }

    const esc = order.escalations[0];

    MedoraComponents.openModal({
      title: 'Diagnostic Escalation History & Protocol Audit',
      size: 'lg',
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <strong style="font-size:13px; color:var(--text-primary);">${esc.criticalTest}</strong>
              <div style="font-size:11px; color:var(--critical); font-weight:600;">${esc.criticalResult}</div>
            </div>
            <span class="badge badge-critical" style="font-size:11px;">${esc.status} · ${esc.priority}</span>
          </div>
          <div style="font-size:12px; color:var(--text-secondary); line-height:1.4;">
            Order ID: <strong>${esc.orderId}</strong> · Patient: <strong>${esc.patientName}</strong> (${esc.patientId}) · MRN: <strong style="font-family:monospace;">${esc.patientMrn}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
          <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:500;">Escalated By</div>
            <div style="font-size:12.5px; font-weight:600; color:var(--text-primary); margin-top:2px;">${esc.escalatedBy}</div>
            <div style="font-size:11px; color:var(--text-muted);">${esc.date}</div>
          </div>
          <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:500;">Escalated To</div>
            <div style="font-size:12.5px; font-weight:600; color:var(--text-primary); margin-top:2px;">${esc.assignedProfessional}</div>
            <div style="font-size:11px; color:var(--text-muted);">${esc.escalateTo}</div>
          </div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:10px; margin-bottom:12px;">
          <div style="font-size:11px; color:var(--text-secondary); font-weight:500; margin-bottom:2px;">Mandatory Escalation Reason</div>
          <div style="font-size:12.5px; color:var(--text-primary);">${esc.reason}</div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:10px; margin-bottom:12px;">
          <div style="font-size:11px; color:var(--text-secondary); font-weight:500; margin-bottom:2px;">Clinical Instructions & Notes</div>
          <div style="font-size:12px; color:var(--text-primary); line-height:1.4;">${esc.clinicalNotes}</div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
          <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:500;">Required Action</div>
            <div style="font-size:12px; font-weight:600; color:var(--text-primary); margin-top:2px;">${esc.requiredAction}</div>
          </div>
          <div style="background:#FFFFFF; border:1px solid var(--border-light); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:500;">Response Due</div>
            <div style="font-size:12px; font-weight:600; color:var(--critical); margin-top:2px;">${esc.responseDueDate}</div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });

    const searchInput = container.querySelector('#diag-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }
  }

  return {
    render,
    openEscalationModal,
    viewEscalationDetails
  };
})();
