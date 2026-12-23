/**
 * MEDORA DOCTOR PORTAL — E-PRESCRIPTIONS MANAGEMENT
 * Multi-medication e-prescriptions with independent notes, drug intake instructions, safety verification, and active therapies.
 */

window.PrescriptionsPage = (function() {
  'use strict';

  let currentTab = 'all';
  let searchTerm = '';

  function calculateEndDate(startDate, durationStr) {
    if (!startDate) return '--';
    const daysMatch = (durationStr || '').match(/(\d+)\s*Day/i);
    const days = daysMatch ? parseInt(daysMatch[1], 10) : 90;
    try {
      const d = new Date(startDate);
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    } catch (e) {
      return '--';
    }
  }

  function render(container, params = {}) {
    if (params && params.tab) {
      currentTab = params.tab;
    }

    const facility = MedoraStore.getActiveFacility();
    const allPrescriptions = MedoraStore.getPrescriptions();
    const rxRequests = MedoraStore.getPrescriptionRequests();

    // Extract all individual active therapy records
    const activeTherapies = [];
    allPrescriptions.filter(p => p.status === 'Active').forEach(rx => {
      (rx.medications || []).forEach((m, idx) => {
        if (m.status !== 'Discontinued') {
          activeTherapies.push({
            rxId: rx.id,
            rxCode: rx.rxCode,
            patientId: rx.patientId,
            patientName: rx.patientName,
            mrn: rx.mrn || ('MRN-' + (rx.patientId ? rx.patientId.replace('P-', '') : '10294')),
            medIndex: idx,
            medName: m.name,
            strength: m.strength || m.dosage || '--',
            route: m.route || 'Oral',
            freq: m.freq || m.frequency || 'Once Daily',
            intakeInstructions: m.intakeInstructions || m.instructions || 'With or Without Food',
            duration: m.duration || '90 Days',
            startDate: rx.date,
            endDate: m.endDate || calculateEndDate(rx.date, m.duration),
            status: m.status || 'Active',
            notes: m.notes || ''
          });
        }
      });
    });

    const activeCount = activeTherapies.length;
    const pendingCount = allPrescriptions.filter(p => p.status === 'Pending Verification').length;
    const reqCount = rxRequests.filter(r => r.status === 'Pending Review').length;
    const historyCount = allPrescriptions.filter(p => p.status.includes('Cancelled') || p.status === 'Completed' || p.status === 'Discontinued').length;

    let filteredPrescriptions = allPrescriptions;
    if (currentTab === 'pending') filteredPrescriptions = allPrescriptions.filter(p => p.status === 'Pending Verification');
    if (currentTab === 'history') filteredPrescriptions = allPrescriptions.filter(p => p.status.includes('Cancelled') || p.status === 'Completed' || p.status === 'Discontinued');

    let filteredActiveTherapies = activeTherapies;
    let filteredRequests = rxRequests;

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filteredPrescriptions = filteredPrescriptions.filter(p => 
        (p.patientName || '').toLowerCase().includes(q) ||
        (p.rxCode || '').toLowerCase().includes(q) ||
        (p.patientId || '').toLowerCase().includes(q) ||
        (p.medications || []).some(m => (m.name || '').toLowerCase().includes(q))
      );

      filteredActiveTherapies = filteredActiveTherapies.filter(t =>
        t.medName.toLowerCase().includes(q) ||
        t.patientName.toLowerCase().includes(q) ||
        t.patientId.toLowerCase().includes(q) ||
        t.rxCode.toLowerCase().includes(q)
      );

      filteredRequests = filteredRequests.filter(r =>
        (r.patientName || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q) ||
        (r.requestedMedication || '').toLowerCase().includes(q)
      );
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Prescriptions</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Digital e-Prescriptions, Multi-Medication Therapy Regimens & Pharmacy Requests for <strong>${facility.name}</strong>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          <button class="btn btn-primary" onclick="MedoraActions.openNewPrescriptionModal()">
            ${MedoraComponents.getIcon('plus')} New e-Prescription
          </button>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tabs-header" style="margin-bottom: 18px; display:flex; gap:8px; border-bottom:1px solid var(--border-light); padding-bottom:1px;">
        <button class="tab-btn ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
          All Prescriptions <span class="tab-count">${allPrescriptions.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'active' ? 'active' : ''}" data-tab="active">
          Active Therapies <span class="tab-count">${activeCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'requests' ? 'active' : ''}" data-tab="requests">
          Prescription Requests <span class="tab-count">${reqCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pending' ? 'active' : ''}" data-tab="pending">
          Pending Verification <span class="tab-count">${pendingCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'history' ? 'active' : ''}" data-tab="history">
          Prescription History <span class="tab-count">${historyCount}</span>
        </button>
      </div>

      <!-- Search Toolbar -->
      <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="position:relative; width: 100%; max-width: 420px;">
            <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
              ${MedoraComponents.getIcon('search')}
            </span>
            <input type="text" class="form-control" id="rx-search-input" 
                   placeholder="Search Rx code, patient name, medication..." 
                   value="${searchTerm}" style="padding-left: 36px; height: 36px;" />
          </div>
          <div style="font-size: 12px; color: var(--text-secondary);">
            Showing <strong>${
              currentTab === 'active' ? filteredActiveTherapies.length :
              (currentTab === 'requests' ? filteredRequests.length : filteredPrescriptions.length)
            }</strong> records
          </div>
        </div>
      </div>

      <!-- Content Area -->
      ${renderTabContent(currentTab, filteredPrescriptions, filteredActiveTherapies, filteredRequests)}
    `;

    attachListeners(container);
  }

  function renderTabContent(tab, prescriptions, activeTherapies, requests) {
    if (tab === 'active') {
      return renderActiveTherapiesTable(activeTherapies);
    } else if (tab === 'requests') {
      return renderRequestsTable(requests);
    } else {
      return renderPrescriptionsTable(prescriptions);
    }
  }

  // Dedicated Active Therapies View
  function renderActiveTherapiesTable(therapies) {
    if (therapies.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">💊</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Active Therapies Found</div>
          <div style="font-size: 12px;">There are no active medication regimens matching your criteria.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Prescription ID</th>
                <th>Patient Details</th>
                <th>Medication Name</th>
                <th>Strength</th>
                <th>Frequency</th>
                <th>Drug Intake Instructions</th>
                <th>Treatment Duration</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Therapy Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${therapies.map(t => `
                <tr>
                  <td>
                    <strong class="text-mono" style="cursor:pointer; color:var(--text-primary);" onclick="MedoraActions.openPrintPrescriptionModal('${t.rxId}')">
                      ${t.rxCode}
                    </strong>
                  </td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(t.patientName, null, 28)}
                      <div>
                        <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${t.patientId}')">
                          ${t.patientName}
                        </div>
                        <div class="text-sub">${t.patientId} · <span style="font-family:monospace; font-weight:600;">${t.mrn}</span></div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="semibold" style="color:var(--text-primary);">${t.medName}</div>
                    <div class="text-sub">${t.route}</div>
                  </td>
                  <td><span class="tag-chip">${t.strength}</span></td>
                  <td>${t.freq}</td>
                  <td style="max-width:180px;">
                    <div style="font-size:12px; color:var(--text-primary); font-weight:500;">${t.intakeInstructions}</div>
                    ${t.notes ? `<div style="font-size:11px; color:var(--mint-text); font-style:italic; margin-top:2px;">${t.notes}</div>` : ''}
                  </td>
                  <td>${t.duration}</td>
                  <td style="font-size:12px;">${t.startDate}</td>
                  <td style="font-size:12px;">${t.endDate}</td>
                  <td>${MedoraComponents.renderBadge(t.status)}</td>
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openPrintPrescriptionModal('${t.rxId}')" title="View Details">
                        ${MedoraComponents.getIcon('eye')} Details
                      </button>
                      <button class="btn btn-primary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${t.patientId}')" title="Create New Prescription">
                        ${MedoraComponents.getIcon('plus')} Create Rx
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openPrintPrescriptionModal('${t.rxId}')" title="Print Prescription">
                        ${MedoraComponents.getIcon('printer')} Print
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="PrescriptionsPage.cancelAndReissue('${t.rxId}')" title="Reissue">
                        Reissue
                      </button>
                      <button class="btn btn-secondary btn-sm" style="color:var(--critical); border-color:#FCA5A5;" onclick="PrescriptionsPage.openDiscontinueTherapyModal('${t.rxId}', '${t.medName}')" title="Discontinue Therapy">
                        Discontinue
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderPrescriptionsTable(prescriptions) {
    if (prescriptions.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">💊</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Prescriptions Found</div>
          <div style="font-size: 12px;">No electronic prescriptions matching criteria.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Rx Code</th>
                <th>Patient Details</th>
                <th>Prescribed Medications & Regimen (Multi-Item)</th>
                <th>Date Issued</th>
                <th>Safety Matrix Review</th>
                <th>Therapy Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${prescriptions.map(r => `
                <tr>
                  <td>
                    <strong class="text-mono" style="cursor:pointer; color:var(--text-primary);" onclick="MedoraActions.openPrintPrescriptionModal('${r.id}')">${r.rxCode}</strong>
                  </td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(r.patientName, null, 28)}
                      <div>
                        <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${r.patientId}')">${r.patientName}</div>
                        <div class="text-sub">${r.patientId} · <span style="font-family:monospace; font-weight:600;">${r.mrn || ('MRN-' + (r.patientId ? r.patientId.replace('P-', '') : '10294'))}</span></div>
                      </div>
                    </div>
                  </td>
                  <td style="max-width:320px;">
                    <div style="display:flex; flex-direction:column; gap:6px;">
                      ${(r.medications || []).map(m => `
                        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:4px; padding:6px 8px; font-size:11.5px;">
                          <div style="font-weight:600; color:var(--text-primary);">${m.name} (${m.strength || m.dosage})</div>
                          <div style="color:var(--text-secondary); margin-top:1px;">${m.route || 'Oral'} · ${m.freq || m.frequency || 'Daily'} · ${m.duration || '90 Days'} (Qty: ${m.qty || '90'})</div>
                          ${m.intakeInstructions ? `<div style="color:var(--text-primary); margin-top:2px; font-size:11px;">Intake: <strong>${m.intakeInstructions}</strong></div>` : ''}
                          ${m.notes ? `<div style="font-style:italic; color:var(--mint-text); margin-top:2px; font-size:11px;">Note: ${m.notes}</div>` : ''}
                        </div>
                      `).join('')}
                    </div>
                  </td>
                  <td>
                    <div style="font-size:12.5px;">${r.date}</div>
                    <div class="text-sub">Refills: ${r.refillsRemaining !== undefined ? r.refillsRemaining : 2}</div>
                  </td>
                  <td>
                    <span class="badge badge-mint" style="font-size:11px;">
                      ✓ ${r.safetyCheck || 'Formulary & Allergy Verified'}
                    </span>
                  </td>
                  <td>
                    ${MedoraComponents.renderBadge(r.status)}
                  </td>
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openPrintPrescriptionModal('${r.id}')" title="View Details">
                        ${MedoraComponents.getIcon('eye')} Details
                      </button>
                      <button class="btn btn-primary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${r.patientId}')" title="Create new prescription for ${r.patientName}">
                        ${MedoraComponents.getIcon('plus')} Create Prescription
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openPrintPrescriptionModal('${r.id}')" title="Print official e-Prescription format">
                        ${MedoraComponents.getIcon('printer')} Print
                      </button>
                      ${r.status === 'Active' ? `
                        <button class="btn btn-secondary btn-sm" onclick="PrescriptionsPage.cancelAndReissue('${r.id}')" title="Reissue">
                          Reissue
                        </button>
                        <button class="btn btn-secondary btn-sm" style="color:var(--critical); border-color:#FCA5A5;" onclick="PrescriptionsPage.openDiscontinueTherapyModal('${r.id}')" title="Discontinue Therapy">
                          Discontinue
                        </button>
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
  }

  function renderRequestsTable(requests) {
    if (requests.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">📬</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Prescription Requests Pending</div>
          <div style="font-size: 12px;">All patient renewal requests have been reviewed.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient Details</th>
                <th>Requested Medication & Regimen</th>
                <th>Date Requested</th>
                <th>Patient Clinical Justification</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${requests.map(req => `
                <tr>
                  <td style="font-family:monospace; font-weight:600;">${req.id}</td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(req.patientName, null, 28)}
                      <div>
                        <div class="semibold">${req.patientName}</div>
                        <div class="text-sub">${req.patientId}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="semibold">${req.requestedMedication}</div>
                    <div class="text-sub">${req.requestedDosage || 'Standard Refill'} · 90-Day Supply</div>
                  </td>
                  <td style="font-size:12px;">${req.requestDate}</td>
                  <td class="truncate" style="max-width:220px;" title="${req.reason}">
                    <div style="font-size:12px;">${req.reason}</div>
                  </td>
                  <td>${MedoraComponents.renderBadge(req.status)}</td>
                  <td style="text-align:right;">
                    ${req.status === 'Pending Review' ? `
                      <div style="display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-mint btn-sm" onclick="PrescriptionsPage.approveRequest('${req.id}')">
                          Approve Refill
                        </button>
                        <button class="btn btn-secondary btn-sm" style="color:var(--critical);" onclick="PrescriptionsPage.declineRequest('${req.id}')">
                          Decline
                        </button>
                      </div>
                    ` : `
                      <span style="font-size:11.5px; color:var(--text-secondary);">${req.status}</span>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-btn, .tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });

    const searchInput = container.querySelector('#rx-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }
  }

  function openDiscontinueTherapyModal(rxId, medName = '') {
    const rx = MedoraStore.getPrescriptionById(rxId);
    if (!rx) return;

    const patient = MedoraStore.getPatientById(rx.patientId);

    MedoraComponents.openModal({
      title: 'Discontinue Active Medication Therapy',
      bodyHtml: `
        <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:8px; padding:12px; margin-bottom:16px;">
          <div style="font-weight:600; color:var(--critical); font-size:13px; margin-bottom:4px;">
            Therapy Cessation Protocol
          </div>
          <div style="font-size:12px; color:var(--text-primary); line-height:1.4;">
            Patient: <strong>${rx.patientName}</strong> (${rx.patientId}) · Prescription: <strong style="font-family:monospace;">${rx.rxCode}</strong><br>
            Target Medication: <strong>${medName || 'All medications on this prescription'}</strong>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Mandatory Clinical Discontinuation Reason <span class="required">*</span></label>
          <select class="form-control" id="discontinue-reason-select" required>
            <option value="" disabled selected>Select clinical justification...</option>
            <option value="Adverse Drug Reaction / Intolerance">Adverse Drug Reaction / Intolerance</option>
            <option value="Therapy Ineffective / Clinical Target Reached">Therapy Ineffective / Clinical Target Reached</option>
            <option value="Clinical Condition Resolved">Clinical Condition Resolved</option>
            <option value="Switched to Alternative Agent / New Regimen">Switched to Alternative Agent / New Regimen</option>
            <option value="Contraindication Identified on Repeat Diagnostics">Contraindication Identified on Repeat Diagnostics</option>
            <option value="Patient Non-Compliance / Physician Directive">Patient Non-Compliance / Physician Directive</option>
            <option value="Other Clinical Reason">Other Clinical Reason</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Detailed Clinical Notes & Titration Instructions <span class="required">*</span></label>
          <textarea class="form-control" id="discontinue-notes" rows="3" placeholder="Provide specific clinical rationale, taper guidance if applicable, and replacement medication plan..." required></textarea>
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <input type="checkbox" id="discontinue-confirm-check" checked style="cursor:pointer;" />
          <label for="discontinue-confirm-check" style="font-size:11.5px; color:var(--text-primary); margin:0; cursor:pointer;">
            I confirm immediate cessation of this medication therapy and transmission of stop-order to the hospital dispensing pharmacy.
          </label>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-discontinue" style="background:var(--critical); border-color:var(--critical);">
          Confirm Discontinue
        </button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-discontinue').onclick = () => {
          const reasonSelect = modalEl.querySelector('#discontinue-reason-select');
          const notesEl = modalEl.querySelector('#discontinue-notes');
          const checkEl = modalEl.querySelector('#discontinue-confirm-check');

          if (!reasonSelect.value) {
            MedoraComponents.showToast('Please select a mandatory discontinuation reason.', 'error');
            reasonSelect.focus();
            return;
          }

          if (!notesEl.value.trim()) {
            MedoraComponents.showToast('Please provide detailed clinical discontinuation notes.', 'error');
            notesEl.focus();
            return;
          }

          if (!checkEl.checked) {
            MedoraComponents.showToast('Please acknowledge the confirmation checkbox.', 'warning');
            return;
          }

          MedoraStore.discontinuePrescriptionTherapy(rxId, medName, {
            reason: reasonSelect.value,
            notes: notesEl.value.trim()
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Therapy ${medName || rx.rxCode} discontinued. Recorded in patient audit trail.`, 'success');

          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  function cancelAndReissue(rxId) {
    MedoraComponents.confirmDialog(
      'Cancel & Reissue Prescription',
      'Are you sure you want to cancel this active prescription? It will be marked as Cancelled & Replaced in the pharmacy registry and a new editable prescription draft will be initiated.',
      'Cancel & Reissue',
      () => {
        const newRx = MedoraStore.cancelAndReissuePrescription(rxId);
        MedoraComponents.showToast(`Prescription cancelled. Reissued new draft prescription ${newRx.rxCode}.`, 'success');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      }
    );
  }

  function approveRequest(reqId) {
    MedoraStore.approvePrescriptionRequest(reqId);
    MedoraComponents.showToast('Prescription renewal authorized and transmitted to pharmacy network.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function declineRequest(reqId) {
    MedoraComponents.openModal({
      title: 'Decline Prescription Refill Request',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Mandatory Clinical Reason for Declining <span class="required">*</span></label>
          <textarea class="form-control" id="decline-rx-text" rows="3" placeholder="e.g. Lab check required before authorizing next refill..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-decline-rx" style="background:var(--critical); border-color:var(--critical);">Confirm Decline</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-decline-rx').onclick = () => {
          const reason = modalEl.querySelector('#decline-rx-text').value.trim();
          if (!reason) {
            MedoraComponents.showToast('Please provide a reason.', 'error');
            return;
          }
          MedoraStore.declinePrescriptionRequest(reqId, reason);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Prescription request declined.', 'info');
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  return {
    render,
    cancelAndReissue,
    approveRequest,
    declineRequest,
    openDiscontinueTherapyModal
  };
})();
