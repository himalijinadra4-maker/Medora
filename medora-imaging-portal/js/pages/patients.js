/**
 * MEDORA IMAGING PORTAL — PATIENTS DIRECTORY, DETAILS & PATIENT VERIFICATION
 * Matches Doctor Portal design with 4 directory tabs, Barcode/QR scanner,
 * 7-tab Patient Details Page, consent/role masking (Ghana Card & restricted data),
 * and examination-specific Patient Verification workflow.
 */

window.PatientsPage = (function() {
  'use strict';

  let activeMainTab = 'all'; // 'all' | 'verified' | 'pending'
  let activeDetailTab = 'overview'; // 'overview' | 'medical-records' | 'orders' | 'appointments' | 'history-reports' | 'documents' | 'consent'
  let lastViewedPatientId = null;
  let searchTerm = '';
  let verificationFilter = 'all';

  function getPatientCurrentOrder(patientId, orders) {
    const pOrders = (orders || []).filter(o => o.patientId === patientId);
    return pOrders.find(o => o.orderStatus !== 'Completed' && o.orderStatus !== 'Cancelled') || pOrders[0] || null;
  }

  function getOrderVerificationRecord(order, patient, state) {
    if (!order) return null;
    const saved = (state.verifications || {})[order.id];
    if (saved) return saved;
    if (order.orderStatus === 'Completed' && patient && patient.verificationStatus === 'Verified') {
      const snap = buildDefaultVerification(order, patient);
      snap.identityVerified = true;
      snap.orderConfirmed = true;
      snap.doctorOrderVerified = true;
      snap.examTypeVerified = true;
      snap.consentVerified = true;
      snap.contrastAllergyChecked = true;
      snap.pregnancyStatus = patient.gender === 'Female' ? 'Negative (Screened)' : 'Not Applicable';
      snap.prepChecklist = snap.prepChecklist.map(item => ({ label: item.label, checked: true }));
      snap.status = 'Verified';
      snap.verifiedBy = `${state.staffProfile.name} (${state.staffProfile.staffId})`;
      snap.verifiedDate = `${order.orderDate || MedoraData.today} 09:00 AM`;
      snap.notes = 'Completed pre-scan verification archived with completed examination.';
      return snap;
    }
    return buildDefaultVerification(order, patient || {});
  }

  function getEffectivePatientVerificationStatus(patient, state) {
    const ord = getPatientCurrentOrder(patient.id, state.imagingOrders || []);
    if (!ord) return patient.verificationStatus === 'Verified' ? 'Verified' : 'Pending Verification';
    const vRec = getOrderVerificationRecord(ord, patient, state);
    return vRec && vRec.status === 'Verified' ? 'Verified' : 'Pending Verification';
  }

  function render(container, params = {}) {
    if (params && params.patientId) {
      if (params.detailTab) {
        activeDetailTab = params.detailTab;
      } else if (lastViewedPatientId !== params.patientId) {
        activeDetailTab = 'overview';
      }
      lastViewedPatientId = params.patientId;
      renderPatientDetails(container, params.patientId);
      return;
    }
    lastViewedPatientId = null;

    if (params && (params.verifyOrderId || params.orderId)) {
      const targetOrderId = params.verifyOrderId || params.orderId;
      const readOnly = params.mode === 'view';
      renderVerificationPage(container, targetOrderId, readOnly);
      return;
    }

    activeMainTab = 'all';

    const state = MedoraStore.getState();
    const patients = state.patients || [];
    const orders = state.imagingOrders || [];
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    const enrichedRows = patients.map(p => {
      const ord = getPatientCurrentOrder(p.id, orders);
      const effStatus = getEffectivePatientVerificationStatus(p, state);
      return { patient: p, order: ord, verificationStatus: effStatus };
    });

    const verifiedCount = enrichedRows.filter(r => r.verificationStatus === 'Verified').length;
    const pendingCount = enrichedRows.filter(r => r.verificationStatus !== 'Verified').length;

    const filtered = enrichedRows.filter(({ patient: p, order: ord, verificationStatus }) => {
      if (activeMainTab === 'verified' && verificationStatus !== 'Verified') return false;
      if (activeMainTab === 'pending' && verificationStatus === 'Verified') return false;
      if (verificationFilter !== 'all' && verificationStatus !== verificationFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const match =
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          (ord && (ord.examination.toLowerCase().includes(q) || ord.orderingDoctor.toLowerCase().includes(q)));
        if (!match) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Patients Directory</h1>
          <p class="page-subtitle">Patient identity verification, imaging orders, consent checks, and diagnostic history at St. Jude Medical Center.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="btn-scan-barcode">
            ${ic('qrCode')} Scan Barcode / QR
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button type="button" class="tab-btn active" data-ptab="all">
          All Patients <span class="tab-count">${patients.length}</span>
        </button>
      </div>

      <div class="card" style="margin-bottom:18px; padding:14px 18px;">
        <div class="filter-bar" style="margin-bottom:0;">
          <div class="search-input-wrapper">
            <span class="search-icon">${ic('search')}</span>
            <input type="text" class="form-control" id="patients-search-input" placeholder="Search patient name, MRN, Patient ID, exam or ordering doctor..." value="${esc(searchTerm)}" />
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <select class="form-control" id="patients-verif-filter" style="width:auto; min-width:180px; height:36px;">
              <option value="all" ${verificationFilter === 'all' ? 'selected' : ''}>All Verification Statuses</option>
              <option value="Verified" ${verificationFilter === 'Verified' ? 'selected' : ''}>Verified</option>
              <option value="Pending Verification" ${verificationFilter === 'Pending Verification' ? 'selected' : ''}>Pending Verification</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>MRN & Patient ID</th>
                <th>Age & Gender</th>
                <th>Requested Examination</th>
                <th>Ordering Doctor</th>
                <th>Consent Status</th>
                <th>Verification Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients match your search or filter.</td></tr>
              ` : filtered.map(({ patient: p, order: ord, verificationStatus }) => {
                const consent = MedoraStore.getPatientConsentState(p.id);
                const isVerified = verificationStatus === 'Verified';
                return `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(p.name, null, 34)}
                        <div>
                          ${MedoraComponents.renderPatientNameLink(p.name, p.id)}
                          <div class="text-sub">${esc(p.phone)}${p.isEmergencyTemp ? ' · <span class="badge badge-warning" style="font-size:10px;">Emergency / Temp ID</span>' : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="text-mono semibold" style="font-size:12px;">${esc(p.mrn)}</div>
                      <div class="text-sub text-mono" style="font-size:10.5px;">${p.universalMedoraId ? esc(p.universalMedoraId) : (p.temporaryPatientId ? esc(p.temporaryPatientId) : esc(p.id))}</div>
                    </td>
                    <td>
                      <div>${esc(MedoraComponents.formatPatientAgeDob(p))}</div>
                      <div class="text-sub">${esc(p.gender || 'Unknown')}</div>
                    </td>
                    <td>${ord ? `<div>${esc(ord.examination)}</div><span class="tag-chip" style="font-size:10px;">${esc(ord.modality)}</span>` : '<span class="text-sub">No active order</span>'}</td>
                    <td>${ord ? esc(ord.orderingDoctor) : '—'}</td>
                    <td>${MedoraComponents.renderBadge(consent.status)}</td>
                    <td>${MedoraComponents.renderBadge(verificationStatus)}</td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${p.id}')">View Details</button>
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

    attachDirectoryListeners(container);
  }

  function renderVerificationPage(container, orderId, forceViewMode = false) {
    const state = MedoraStore.getState();
    const orders = state.imagingOrders || [];
    const order = orders.find(o => o.id === orderId);
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;

    if (!order) {
      container.innerHTML = `
        <div style="margin-bottom:16px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients')">
            ← Back to Patients Directory
          </button>
        </div>
        <div class="card" style="padding:36px; text-align:center;">
          <h3>Imaging Order Not Found for Verification</h3>
          <p class="text-sub" style="margin-top:6px;">The selected imaging order could not be located.</p>
          <button type="button" class="btn btn-primary" style="margin-top:12px;" onclick="MedoraRouter.navigate('patients')">Back to Patients Directory</button>
        </div>
      `;
      return;
    }

    const patient = (state.patients || []).find(p => p.id === order.patientId) || { id: order.patientId, name: order.patientName, mrn: order.mrn, age: null, gender: 'Unknown' };
    const consent = MedoraStore.getPatientConsentState(order.patientId);
    const pConsents = (state.consentRecords || []).filter(c => c.patientId === patient.id);
    const procConsent = pConsents.find(c => c.consentCategory !== 'Cross-Facility Data-Sharing Consent') || null;
    const crossConsent = pConsents.find(c => c.consentCategory === 'Cross-Facility Data-Sharing Consent') || null;
    const v = getOrderVerificationRecord(order, patient, state);
    const isReadOnly = Boolean(forceViewMode || v.status === 'Verified');
    const disAttr = isReadOnly ? 'disabled' : '';
    const roAttr = isReadOnly ? 'readonly' : '';

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:12px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients')">
          ← Back to Patients Directory
        </button>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="text-mono tag-chip">${esc(order.id)}</span>
          <span class="badge badge-neutral">${order.encounterType === 'IPD' ? 'Inpatient (IPD)' : 'Outpatient (OPD)'}</span>
          ${(patient.isEmergencyTemp || order.isEmergency) ? '<span class="badge badge-warning">Emergency / Temporary Patient ID</span>' : ''}
          ${MedoraComponents.renderBadge(v.status)}
          ${isReadOnly ? '<span class="tag-chip">Read-Only Verification Record</span>' : ''}
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">${ic('shield')} Patient Verification & Pre-Scan Safety Checklist</div>
            <div class="text-sub" style="margin-top:4px;">
              ${isReadOnly
                ? 'Completed pre-scan verification record linked to this specific imaging order (read-only view).'
                : 'Routine imaging scans cannot start until identity, doctor order, consent, and exam-specific preparation checks are verified.'}
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            ${MedoraComponents.renderBadge(v.status)}
          </div>
        </div>

        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:14px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div style="font-size:12.5px; line-height:1.7;">
            <div>
              <strong>Patient:</strong> ${MedoraComponents.renderPatientNameLink(patient.name, patient.id)}
              <span class="text-mono" style="margin-left:6px; background:#F3F4F6; padding:1px 6px; border-radius:4px; font-weight:600;">${esc(patient.mrn)}</span>
              <span class="text-sub" style="margin-left:6px;">(${esc(MedoraComponents.formatPatientAgeDob(patient))} · ${esc(patient.gender || 'Unknown')})</span>
            </div>
            <div>
              ${MedoraComponents.renderPatientIdsBadgeLine(patient)}
              · <strong>Hospital:</strong> ${esc(patient.facility || 'St. Jude Medical Center')}
            </div>
            <div>
              <strong>Requested Examination:</strong> ${esc(order.examination)} <span class="tag-chip">${esc(order.modality)}</span>
              · <strong>Referring Doctor:</strong> ${esc(order.orderingDoctor)}
              · <strong>Order:</strong> <span class="text-mono">${esc(order.id)}</span>
              ${order.encounterId ? `· <strong>Encounter:</strong> <span class="text-mono">${esc(order.encounterId)}</span>` : ''}
              ${order.admissionId ? `· <strong>Admission:</strong> <span class="text-mono">${esc(order.admissionId)}</span>` : ''}
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:600; margin-bottom:4px;">Consent Status</div>
            ${MedoraComponents.renderBadge(procConsent ? (procConsent.digitalStatus || consent.status) : consent.status)}
          </div>
        </div>

        ${patient.isEmergencyTemp ? `
          <div class="masked-data-notice" style="margin-bottom:16px; background:var(--warning-bg); border-color:#FDE68A; color:var(--warning-text);">
            <span><strong>Emergency Patient Workflow (Temporary ID ${esc(patient.temporaryPatientId || patient.id)}):</strong> Incomplete name, DOB, or Universal Medora ID does not block clinical intake, but all safety checks and consent verification rules remain active without automatic bypass.</span>
          </div>
        ` : ''}

        <!-- Digital Consent Verification Summary (Procedure-Specific vs Cross-Facility) -->
        <div style="padding:12px 14px; border:1px solid var(--border-color); border-radius:8px; margin-bottom:16px; background:#FFFFFF;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div class="semibold" style="font-size:13px;">Digital Consent Verification Record</div>
            <span class="text-sub" style="font-size:11px;">Procedure-specific consent is verified separately from registration &amp; cross-facility sharing consent. Staff cannot accept consent on behalf of patients.</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px; font-size:12px;">
            <div style="padding:10px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; line-height:1.6;">
              <div class="semibold" style="margin-bottom:4px;">Procedure-Specific Imaging Consent</div>
              ${procConsent ? `
                <div><strong>Consent Type:</strong> ${esc(procConsent.consentType)}</div>
                <div><strong>Consent Reference:</strong> <span class="text-mono">${esc(procConsent.consentReference || procConsent.id)}</span></div>
                <div><strong>Status:</strong> ${MedoraComponents.renderBadge(procConsent.digitalStatus || procConsent.consentStatus)}</div>
                <div><strong>Method:</strong> ${esc(procConsent.consentMethod || 'Electronic / Signed Record')}</div>
                <div><strong>Accepted:</strong> ${esc(procConsent.acceptanceDateTime || '—')} · <strong>Valid Until:</strong> ${esc(procConsent.expiryDate || '—')}</div>
              ` : `<div><strong>Status:</strong> ${MedoraComponents.renderBadge('Not Available')} (No procedure consent record on file)</div>`}
            </div>
            <div style="padding:10px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; line-height:1.6;">
              <div class="semibold" style="margin-bottom:4px;">Cross-Facility Data-Sharing Consent</div>
              ${crossConsent ? `
                <div><strong>Consent Type:</strong> ${esc(crossConsent.consentType)}</div>
                <div><strong>Consent Reference:</strong> <span class="text-mono">${esc(crossConsent.consentReference || crossConsent.id)}</span></div>
                <div><strong>Status:</strong> ${MedoraComponents.renderBadge(crossConsent.digitalStatus || crossConsent.consentStatus)}</div>
                <div><strong>Method:</strong> ${esc(crossConsent.consentMethod || 'Cross-Facility Release')}</div>
                <div><strong>Accepted:</strong> ${esc(crossConsent.acceptanceDateTime || '—')} · <strong>Valid Until:</strong> ${esc(crossConsent.expiryDate || '—')}</div>
              ` : `<div class="text-sub">No external cross-facility data-sharing directive linked; local hospital records follow institutional policy.</div>`}
            </div>
          </div>
        </div>

        ${!isReadOnly && !consent.isAuthorized ? `
          <div class="masked-data-notice" style="margin-bottom:16px; background:var(--critical-bg); border-color:#FECACA; color:var(--critical-text);">
            <span><strong>Consent Hold (${esc(consent.status)}):</strong> Routine verification cannot mark this order cleared until valid procedure consent is Accepted / Authorized. Imaging staff cannot manually accept or override patient consent.</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consent-management')">Open Consent Management</button>
          </div>
        ` : ''}

        <form id="patient-verification-form">
          <div class="form-grid" style="margin-bottom:14px;">
            <div style="padding:14px; border:1px solid var(--border-color); border-radius:8px;">
              <div class="semibold" style="font-size:13px; margin-bottom:10px;">Core Identity & Order Checks</div>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:${isReadOnly ? 'default' : 'pointer'}; font-size:12.5px;">
                <input type="checkbox" id="v-identity" ${v.identityVerified ? 'checked' : ''} ${disAttr} />
                <span>${patient.isEmergencyTemp ? 'Verify Emergency Identity (Temporary ID / Encounter ID)' : 'Verify Patient Identity (Name, Age/DOB, Universal / Local ID / Ghana Card)'}</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:${isReadOnly ? 'default' : 'pointer'}; font-size:12.5px;">
                <input type="checkbox" id="v-request" ${v.orderConfirmed ? 'checked' : ''} ${disAttr} />
                <span>Confirm Imaging Request (${esc(order.id)})</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:${isReadOnly ? 'default' : 'pointer'}; font-size:12.5px;">
                <input type="checkbox" id="v-doctor-order" ${v.doctorOrderVerified ? 'checked' : ''} ${disAttr} />
                <span>Verify Doctor Order (${esc(order.orderingDoctor)})</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:${isReadOnly ? 'default' : 'pointer'}; font-size:12.5px;">
                <input type="checkbox" id="v-exam-type" ${v.examTypeVerified ? 'checked' : ''} ${disAttr} />
                <span>Verify Examination Type (${esc(order.examination)})</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; cursor:${isReadOnly ? 'default' : 'pointer'}; font-size:12.5px;">
                <input type="checkbox" id="v-consent" ${v.consentVerified ? 'checked' : ''} ${isReadOnly || !consent.isAuthorized ? 'disabled' : ''} />
                <span>Verify Patient Consent (${esc(consent.status)})</span>
              </label>
            </div>

            <div style="padding:14px; border:1px solid var(--border-color); border-radius:8px;">
              <div class="semibold" style="font-size:13px; margin-bottom:10px;">Clinical Safety & Contrast Screening</div>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label">Pregnancy Status (Where Applicable)</label>
                <select class="form-control" id="v-pregnancy" style="height:34px;" ${disAttr}>
                  <option value="Not Applicable" ${v.pregnancyStatus === 'Not Applicable' ? 'selected' : ''}>Not Applicable</option>
                  <option value="Negative (Screened)" ${v.pregnancyStatus === 'Negative (Screened)' ? 'selected' : ''}>Negative (Screened)</option>
                  <option value="To Be Confirmed" ${v.pregnancyStatus === 'To Be Confirmed' ? 'selected' : ''}>To Be Confirmed</option>
                  <option value="Positive — Hold Ionizing Study" ${v.pregnancyStatus === 'Positive — Hold Ionizing Study' ? 'selected' : ''}>Positive — Hold Ionizing Study</option>
                </select>
              </div>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:${isReadOnly ? 'default' : 'pointer'}; font-size:12.5px;">
                <input type="checkbox" id="v-contrast-allergy" ${v.contrastAllergyChecked ? 'checked' : ''} ${disAttr} />
                <span>Allergy Information Checked for Contrast Studies</span>
              </label>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Allergy Information & Contrast Notes</label>
                <input type="text" class="form-control" id="v-allergy-notes" value="${esc(v.allergyNotes || order.sharedAllergies)}" style="height:34px;" ${roAttr} />
              </div>
            </div>
          </div>

          <div style="padding:14px; border:1px solid var(--border-color); border-radius:8px; margin-bottom:16px; background:#FAFCFB;">
            <div class="semibold" style="font-size:13px; margin-bottom:8px;">Examination-Specific Preparation Checklist (${esc(order.modality)} — ${esc(order.examination)})</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              ${(v.prepChecklist || []).map((item, idx) => `
                <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:${isReadOnly ? 'default' : 'pointer'};">
                  <input type="checkbox" class="v-prep-cb" data-idx="${idx}" ${item.checked ? 'checked' : ''} ${disAttr} />
                  <span>${esc(item.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Verification Notes</label>
              <input type="text" class="form-control" id="v-notes" value="${esc(v.notes || '')}" placeholder="${isReadOnly ? 'No verification notes recorded' : 'Add safety or preparation notes...'}" ${roAttr} />
            </div>
            <div class="form-group">
              <label class="form-label">Verified By & Timestamp</label>
              <input type="text" class="form-control" value="${esc(v.verifiedBy ? `${v.verifiedBy} · ${v.verifiedDate}` : 'Not yet verified')}" readonly />
            </div>
          </div>

          <div id="verif-validation-error" style="color:var(--critical); font-size:12.5px; margin-bottom:8px;"></div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-top:12px; border-top:1px solid var(--border-light);">
            ${isReadOnly ? `
              <span class="text-sub">Verification record is locked and linked to order <span class="text-mono">${esc(order.id)}</span>.</span>
              <button type="button" class="btn btn-secondary" onclick="MedoraRouter.navigate('patients')">← Back to Patients Directory</button>
            ` : `
              <button type="button" class="btn btn-secondary" onclick="ImagingOrdersPage.openClarifyModal('${order.id}')">
                Request Clarification
              </button>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary" id="btn-save-verif">Save Verification</button>
                <button type="button" class="btn btn-primary" id="btn-mark-verified">${ic('check')} Mark as Verified</button>
              </div>
            `}
          </div>
        </form>
      </div>
    `;

    if (!isReadOnly) {
      attachVerificationPageListeners(container, order.id);
    }
  }

  function buildDefaultVerification(order, patient) {
    const mod = order.modality;
    let checklist = [];
    if (mod === 'MRI') {
      checklist = [
        { label: 'MRI ferromagnetic safety questionnaire signed', checked: false },
        { label: 'Metallic jewelry, hairpins & electronics removed', checked: false },
        { label: 'Pregnancy screening confirmed prior to MRI', checked: false },
        { label: 'Allergy/latex precautions staged', checked: false }
      ];
    } else if (mod === 'CT Scan') {
      checklist = [
        { label: 'NPO 4 hours confirmed (if contrast ordered)', checked: false },
        { label: 'Renal function (creatinine/eGFR) reviewed', checked: false },
        { label: 'IV cannula patency confirmed', checked: false },
        { label: 'Metallic chest/abdomen artifacts removed', checked: false }
      ];
    } else if (mod === 'Mammography') {
      checklist = [
        { label: 'No deodorant, lotion, or talcum powder applied', checked: false },
        { label: 'Prior mammograms available for comparison', checked: false },
        { label: 'Pregnancy/lactation status confirmed', checked: false }
      ];
    } else if (mod === 'Fluoroscopy') {
      checklist = [
        { label: 'NPO after midnight confirmed', checked: false },
        { label: 'Negative pregnancy screen documented', checked: false },
        { label: 'Oral contrast allergies screened', checked: false }
      ];
    } else {
      checklist = [
        { label: 'Metallic objects removed from region of interest', checked: false },
        { label: 'Radiology gown provided where needed', checked: false },
        { label: 'Pregnancy status checked (where applicable)', checked: false }
      ];
    }
    return {
      orderId: order.id,
      patientId: order.patientId,
      identityVerified: false,
      orderConfirmed: true,
      doctorOrderVerified: true,
      examTypeVerified: true,
      consentVerified: false,
      pregnancyStatus: patient.gender === 'Female' ? 'To Be Confirmed' : 'Not Applicable',
      contrastAllergyChecked: false,
      allergyNotes: order.sharedAllergies || '',
      prepChecklist: checklist,
      status: 'Pending Verification',
      verifiedBy: '',
      verifiedDate: '',
      notes: ''
    };
  }

  function attachDirectoryListeners(container) {
    container.querySelectorAll('[data-ptab]').forEach(btn => {
      btn.onclick = () => {
        activeMainTab = btn.getAttribute('data-ptab');
        render(container);
      };
    });

    const scanBtn = container.querySelector('#btn-scan-barcode');
    if (scanBtn) scanBtn.onclick = openBarcodeScanModal;

    const sInp = container.querySelector('#patients-search-input');
    if (sInp) sInp.oninput = (e) => { searchTerm = e.target.value; render(container); };

    const vf = container.querySelector('#patients-verif-filter');
    if (vf) vf.onchange = (e) => { verificationFilter = e.target.value; render(container); };
  }

  function attachVerificationPageListeners(container, orderId) {
    const errBox = container.querySelector('#verif-validation-error');
    const saveVerif = (markVerified) => {
      const state = MedoraStore.getState();
      const order = (state.imagingOrders || []).find(o => o.id === orderId);
      if (!order) return;
      const patient = (state.patients || []).find(p => p.id === order.patientId);
      const consent = MedoraStore.getPatientConsentState(order.patientId);
      const existing = state.verifications[order.id] || buildDefaultVerification(order, patient || {});

      existing.identityVerified = container.querySelector('#v-identity').checked;
      existing.orderConfirmed = container.querySelector('#v-request').checked;
      existing.doctorOrderVerified = container.querySelector('#v-doctor-order').checked;
      existing.examTypeVerified = container.querySelector('#v-exam-type').checked;
      existing.consentVerified = container.querySelector('#v-consent').checked;
      existing.pregnancyStatus = container.querySelector('#v-pregnancy').value;
      existing.contrastAllergyChecked = container.querySelector('#v-contrast-allergy').checked;
      existing.allergyNotes = container.querySelector('#v-allergy-notes').value.trim();
      existing.notes = container.querySelector('#v-notes').value.trim();

      container.querySelectorAll('.v-prep-cb').forEach(cb => {
        const idx = parseInt(cb.getAttribute('data-idx'), 10);
        if (existing.prepChecklist[idx]) existing.prepChecklist[idx].checked = cb.checked;
      });

      if (markVerified) {
        const fail = (msg, type = 'warning') => {
          if (errBox) errBox.textContent = msg;
          MedoraComponents.showToast(msg, type, 4500);
        };

        if (!consent.isAuthorized) {
          fail(`Cannot mark verified: Patient consent is ${consent.status}. Missing, restricted, or expired consent cannot be overridden.`, 'error');
          return;
        }
        const allPrepDone = (existing.prepChecklist || []).every(c => c.checked);
        if (!existing.identityVerified || !existing.orderConfirmed || !existing.doctorOrderVerified || !existing.examTypeVerified || !existing.consentVerified || !allPrepDone) {
          fail('Complete all mandatory identity, order, consent, and preparation checklist items before marking as Verified.');
          return;
        }
        if (existing.pregnancyStatus === 'To Be Confirmed') {
          fail('Update Pregnancy Status screening before marking this examination as Verified.');
          return;
        }
        if (existing.pregnancyStatus.includes('Positive')) {
          fail('Positive pregnancy screen — hold ionizing study and request clarification from the ordering physician.', 'error');
          return;
        }
        const needsContrastCheck = order.contrastRequired && !/^(no|none)$/i.test(String(order.contrastRequired).trim());
        if (needsContrastCheck && !existing.contrastAllergyChecked) {
          fail('Confirm Allergy Information Checked for Contrast Studies before completing verification.');
          return;
        }

        existing.status = 'Verified';
        existing.verifiedBy = `${state.staffProfile.name} (${state.staffProfile.staffId})`;
        existing.verifiedDate = MedoraStore.nowTimeStr();
        if (patient) patient.verificationStatus = 'Verified';
        if (order.orderStatus === 'Scheduled' || order.orderStatus === 'Pending Request') {
          order.orderStatus = 'Awaiting Scan';
        }
        if (!state.studies.some(s => s.orderId === order.id)) {
          state.studies.unshift({
            id: 'STD-2026-' + Math.floor(410 + Math.random() * 500),
            orderId: order.id,
            patientId: order.patientId,
            patientName: order.patientName,
            mrn: order.mrn,
            examination: order.examination,
            modality: order.modality,
            room: 'Imaging Suite',
            technician: state.staffProfile.name,
            radiologist: 'Dr. Karen Zhao, MD',
            examDate: MedoraData.today,
            studyStatus: 'Awaiting Scan',
            reportStatus: 'Not Started',
            reportId: null,
            examNotes: '',
            technique: '',
            findings: '',
            impression: '',
            additionalNotes: '',
            isCritical: false,
            files: []
          });
        }
        state.verifications[order.id] = existing;
        MedoraStore.addAuditLog({
          category: 'User Activity',
          activity: 'Patient Verification Completed',
          recordId: order.id,
          module: 'Patients',
          details: `Verified identity, order, consent, and prep checklist for ${order.patientName} (${order.id}).`
        });
        MedoraStore.saveState();
        MedoraComponents.showToast(`${order.patientName} verified for ${order.examination}!`, 'success');
        MedoraRouter.navigate('patients');
        return;
      }

      if (errBox) errBox.textContent = '';
      existing.status = 'Pending Verification';
      state.verifications[order.id] = existing;
      MedoraStore.saveState();
      MedoraComponents.showToast('Verification progress saved (still Pending Verification).', 'info');
      renderVerificationPage(container, order.id, false);
    };

    const btnSave = container.querySelector('#btn-save-verif');
    const btnMark = container.querySelector('#btn-mark-verified');
    if (btnSave) btnSave.onclick = () => saveVerif(false);
    if (btnMark) btnMark.onclick = () => saveVerif(true);
  }

  const PATIENT_CLINICAL_PROFILES = {
    'P-10294': {
      bloodGroup: 'O+',
      status: 'Urgent Follow-Up',
      flags: ['PE Alert', 'Contrast Caution'],
      emergencyContact: 'Eleanor Vance (Spouse) · +233 24 418 7701',
      conditions: [
        'Acute Right Interlobar & Segmental Pulmonary Embolism (Suspected)',
        'Hypertension (Stage 1)',
        'Post-Operative DVT Prophylaxis'
      ],
      contrastSensitivity: 'No prior anaphylaxis; verify baseline renal panel before iodinated contrast bolus.',
      vitals: { bp: '136/84 mmHg', hr: '94 bpm', spo2: '94% on 2L O₂', temp: '37.1°C', egfr: '78 mL/min/1.73m²', creatinine: '1.0 mg/dL', recordedAt: '2026-12-01 07:45' },
      medications: [
        'Enoxaparin 80 mg SC q12h (Anticoagulant — verify before invasive procedure)',
        'Amlodipine 5 mg PO Daily'
      ],
      labs: [
        { test: 'Serum Creatinine', value: '1.0 mg/dL', ref: '0.7–1.3 mg/dL', date: '2026-12-01', flag: 'Normal' },
        { test: 'eGFR (CKD-EPI)', value: '78 mL/min/1.73m²', ref: '≥ 60', date: '2026-12-01', flag: 'Cleared for Contrast' },
        { test: 'D-Dimer', value: '1,840 ng/mL FEU', ref: '< 500 ng/mL', date: '2026-12-01', flag: 'Critical High' }
      ],
      clinicalNotes: [
        { date: '2026-12-01', author: 'Dr. Sarah Bennett', title: 'Emergency Pulmonology Imaging Referral', summary: 'Acute pleuritic chest pain and mild hypoxia. Urgent CT Pulmonary Angiography ordered to evaluate for acute PE.' }
      ]
    },
    'P-10419': {
      bloodGroup: 'A+',
      status: 'Active Outpatient',
      flags: ['Contrast Safe'],
      emergencyContact: 'Grace Kim (Spouse) · +233 24 552 0198',
      conditions: [
        'Cervical Disc Degeneration (C5–C6)',
        'Recurrent Tension Headaches'
      ],
      contrastSensitivity: 'No known drug or contrast media allergies.',
      vitals: { bp: '122/78 mmHg', hr: '72 bpm', spo2: '99% RA', temp: '36.6°C', egfr: '92 mL/min/1.73m²', creatinine: '0.88 mg/dL', recordedAt: '2026-12-01 08:20' },
      medications: [
        'Ibuprofen 400 mg PRN',
        'Cyclobenzaprine 5 mg QHS PRN'
      ],
      labs: [
        { test: 'Serum Creatinine', value: '0.88 mg/dL', ref: '0.7–1.3 mg/dL', date: '2026-11-29', flag: 'Normal' },
        { test: 'eGFR (CKD-EPI)', value: '92 mL/min/1.73m²', ref: '≥ 60', date: '2026-11-29', flag: 'Cleared for Contrast' }
      ],
      clinicalNotes: [
        { date: '2026-11-30', author: 'Dr. Michael Chen', title: 'Neurology Outpatient Consultation', summary: 'Non-contrast MRI Brain ordered to evaluate persistent headaches; screen for metallic implants before MRI zone entry.' }
      ]
    },
    'P-10711': {
      bloodGroup: 'B+',
      status: 'Pending Consent',
      flags: ['Pregnancy Check Required'],
      emergencyContact: 'Daniel Wilson (Brother) · +233 20 884 1140',
      conditions: [
        'Chronic Lumbar Radiculopathy (L4–L5)',
        'Lower Back Pain'
      ],
      contrastSensitivity: 'NKDA — Verify pregnancy screening checklist prior to ionizing radiation or contrast.',
      vitals: { bp: '116/74 mmHg', hr: '76 bpm', spo2: '99% RA', temp: '36.7°C', egfr: '104 mL/min/1.73m²', creatinine: '0.72 mg/dL', recordedAt: '2026-11-30 14:15' },
      medications: [
        'Naproxen 250 mg BID PRN',
        'Multivitamin Daily'
      ],
      labs: [
        { test: 'Serum Creatinine', value: '0.72 mg/dL', ref: '0.6–1.1 mg/dL', date: '2026-11-28', flag: 'Normal' }
      ],
      clinicalNotes: [
        { date: '2026-11-30', author: 'Dr. Amara Osei', title: 'Orthopedic Spine Evaluation', summary: 'Radiating left leg pain. Lumbar MRI protocol requested; patient consent pending final signature.' }
      ]
    },
    'P-10602': {
      bloodGroup: 'O-',
      status: 'Scheduled Imaging',
      flags: ['High Risk', 'Iodinated Contrast Allergy'],
      emergencyContact: 'Hannah Brooks (Spouse) · +233 54 912 3304',
      conditions: [
        'Suspected Left Ureteral Calculus (Renal Colic)',
        'Documented Iodinated Contrast Anaphylactoid History'
      ],
      contrastSensitivity: 'CONTRAST ALLERGY: Previous moderate urticaria & bronchospasm with iodinated IV contrast. Non-contrast protocol mandatory unless pre-medicated & approved by Radiologist.',
      vitals: { bp: '142/88 mmHg', hr: '88 bpm', spo2: '98% RA', temp: '37.0°C', egfr: '64 mL/min/1.73m²', creatinine: '1.31 mg/dL', recordedAt: '2026-12-01 09:05' },
      medications: [
        'Tamsulosin 0.4 mg PO Daily',
        'Ketorolac 10 mg PO PRN (Avoid NSAIDs if Cr rises)'
      ],
      labs: [
        { test: 'Serum Creatinine', value: '1.31 mg/dL', ref: '0.7–1.3 mg/dL', date: '2026-12-01', flag: 'Borderline' },
        { test: 'eGFR (CKD-EPI)', value: '64 mL/min/1.73m²', ref: '≥ 60', date: '2026-12-01', flag: 'Contrast Caution' }
      ],
      clinicalNotes: [
        { date: '2026-12-01', author: 'Dr. Sarah Bennett', title: 'Urology Stone Protocol Order', summary: 'Non-contrast KUB CT requested specifically due to documented iodinated contrast hypersensitivity.' }
      ]
    },
    'P-10603': {
      bloodGroup: 'A-',
      status: 'Restricted Consent',
      flags: ['Restricted Data'],
      emergencyContact: 'Restricted per patient directive',
      conditions: ['Protected under Restricted Consent Directive'],
      contrastSensitivity: 'Allergy disclosure masked unless explicit access authorization is granted.',
      vitals: { bp: 'Restricted', hr: 'Restricted', spo2: 'Restricted', temp: 'Restricted', egfr: 'Restricted', creatinine: 'Restricted', recordedAt: 'Protected' },
      medications: [],
      labs: [],
      clinicalNotes: []
    },
    'P-10822': {
      bloodGroup: 'AB+',
      status: 'Completed Scan',
      flags: ['Routine Follow-Up'],
      emergencyContact: 'Kwame Mensah (Son) · +233 24 301 9920',
      conditions: [
        'Bilateral Knee Osteoarthritis',
        'Post-Infectious Mild Cough'
      ],
      contrastSensitivity: 'No known allergies (NKDA).',
      vitals: { bp: '128/80 mmHg', hr: '70 bpm', spo2: '98% RA', temp: '36.5°C', egfr: '81 mL/min/1.73m²', creatinine: '0.96 mg/dL', recordedAt: '2026-11-30 11:00' },
      medications: [
        'Paracetamol 1 g TID PRN'
      ],
      labs: [
        { test: 'Serum Creatinine', value: '0.96 mg/dL', ref: '0.7–1.3 mg/dL', date: '2026-11-29', flag: 'Normal' }
      ],
      clinicalNotes: [
        { date: '2026-11-30', author: 'Dr. Michael Chen', title: 'Chest & Joint Radiograph Follow-Up', summary: 'Routine PA/Lateral chest X-ray completed without acute cardiopulmonary infiltrates.' }
      ]
    },
    'P-10933': {
      bloodGroup: 'B-',
      status: 'Expired Consent',
      flags: ['Consent Renewal Required'],
      emergencyContact: 'Kofi Owusu (Spouse) · +233 27 611 4520',
      conditions: [
        'Right Upper Quadrant Pain — Rule Out Cholelithiasis'
      ],
      contrastSensitivity: 'No contrast allergy reported (NKDA); Ultrasound protocol does not require IV contrast.',
      vitals: { bp: '118/76 mmHg', hr: '78 bpm', spo2: '99% RA', temp: '36.8°C', egfr: '96 mL/min/1.73m²', creatinine: '0.78 mg/dL', recordedAt: '2026-11-28 16:30' },
      medications: [
        'Omeprazole 20 mg PO Daily'
      ],
      labs: [
        { test: 'Serum Bilirubin (Total)', value: '1.1 mg/dL', ref: '0.2–1.2 mg/dL', date: '2026-11-28', flag: 'Normal' },
        { test: 'ALT / AST', value: '34 / 29 U/L', ref: '< 40 U/L', date: '2026-11-28', flag: 'Normal' }
      ],
      clinicalNotes: [
        { date: '2026-11-28', author: 'Dr. Amara Osei', title: 'Hepatobiliary Ultrasound Referral', summary: 'Patient previously authorized abdominal ultrasound in 2025; consent renewal required before releasing updated diagnostic records.' }
      ]
    },
    'P-10382': {
      bloodGroup: 'O+',
      status: 'Awaiting Consent Verification',
      flags: ['Contrast Allergy', 'Gadolinium Caution'],
      emergencyContact: 'Viktor Rostov (Son) · +233 24 778 9012',
      conditions: [
        'Post-Colectomy Abdominal Surveillance',
        'Shellfish & Gadolinium Contrast Sensitivity'
      ],
      contrastSensitivity: 'GADOLINIUM & SHELLFISH ALLERGY: Signed contrast risk acknowledgement awaiting staff verification before contrast CT/MRI.',
      vitals: { bp: '124/79 mmHg', hr: '74 bpm', spo2: '98% RA', temp: '36.7°C', egfr: '72 mL/min/1.73m²', creatinine: '0.95 mg/dL', recordedAt: '2026-12-01 08:50' },
      medications: [
        'Atorvastatin 20 mg PO QHS',
        'Metformin 500 mg PO BID (Hold 48h per institutional iodinated contrast protocol if eGFR < 60)'
      ],
      labs: [
        { test: 'Serum Creatinine', value: '0.95 mg/dL', ref: '0.6–1.1 mg/dL', date: '2026-12-01', flag: 'Normal' },
        { test: 'eGFR (CKD-EPI)', value: '72 mL/min/1.73m²', ref: '≥ 60', date: '2026-12-01', flag: 'Cleared with Precaution' }
      ],
      clinicalNotes: [
        { date: '2026-11-29', author: 'Dr. Elena Martinez', title: 'Oncologic Surveillance Imaging Plan', summary: 'Annual abdominal surveillance requested. Signed consent PDF uploaded and awaiting imaging verification.' }
      ]
    }
  };

  function getEnrichedPatient(patient) {
    const profile = PATIENT_CLINICAL_PROFILES[patient.id] || {};
    return Object.assign({}, patient, {
      bloodGroup: patient.bloodGroup || profile.bloodGroup || 'O+',
      status: patient.status || profile.status || 'Active Outpatient',
      flags: patient.flags || profile.flags || [],
      emergencyContact: patient.emergencyContact || profile.emergencyContact || 'On File at St. Jude Medical Center',
      conditions: patient.conditions || profile.conditions || (patient.medicalSummary ? [patient.medicalSummary] : []),
      contrastSensitivity: patient.contrastSensitivity || profile.contrastSensitivity || 'Verify contrast screening prior to scan.',
      vitals: patient.vitals || profile.vitals || { bp: '120/80 mmHg', hr: '74 bpm', spo2: '98% RA', temp: '36.7°C', egfr: '85 mL/min/1.73m²', creatinine: '0.90 mg/dL', recordedAt: 'Today' },
      medications: patient.medications || profile.medications || [],
      labs: patient.labs || profile.labs || [],
      clinicalNotes: patient.clinicalNotes || profile.clinicalNotes || []
    });
  }

  function renderFlagBadgeClass(flag) {
    const f = String(flag).toLowerCase();
    if (f.includes('high risk') || f.includes('allergy') || f.includes('pe alert')) return 'badge-critical';
    if (f.includes('caution') || f.includes('consent') || f.includes('pregnancy') || f.includes('restricted')) return 'badge-warning';
    if (f.includes('safe')) return 'badge-mint';
    return 'badge-neutral';
  }

  function renderPatientDetails(container, patientId) {
    const state = MedoraStore.getState();
    const rawPatient = (state.patients || []).find(p => p.id === patientId);
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;

    if (!rawPatient) {
      container.innerHTML = `
        <div class="card" style="padding:36px; text-align:center;">
          <h3>Patient Not Found</h3>
          <button type="button" class="btn btn-primary" style="margin-top:12px;" onclick="MedoraRouter.navigate('patients')">Back to Patients Directory</button>
        </div>
      `;
      return;
    }

    const patient = getEnrichedPatient(rawPatient);
    const consent = MedoraStore.getPatientConsentState(patient.id);
    const staffPerms = state.staffProfile.permissions || {};
    const canViewGhanaCard = staffPerms.canViewGhanaCard && consent.isAuthorized;
    const pOrders = (state.imagingOrders || []).filter(o => o.patientId === patient.id);
    const currentOrder = getPatientCurrentOrder(patient.id, state.imagingOrders || []);
    const effVerifStatus = getEffectivePatientVerificationStatus(patient, state);
    const pApts = (state.appointments || []).filter(a => a.patientId === patient.id);
    const pStudies = (state.studies || []).filter(s => s.patientId === patient.id);
    const pConsents = (state.consentRecords || []).filter(c => c.patientId === patient.id);
    const historyCount = pStudies.length + (patient.lastImagingHistory || []).length;

    container.innerHTML = `
      <!-- Top Navigation Bar (Aligned with MEDORA Doctor Portal) -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:12px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients')">
          ← Back to Patients Directory
        </button>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}')">
            ${ic('consent-management')} Request Additional Access
          </button>
          ${currentOrder ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openViewVerification('${currentOrder.id}')">${ic('shield')} View Verification Record</button>` : ''}
        </div>
      </div>

      <!-- Patient Information Header Card (Doctor Portal Visual Structure) -->
      <div class="card" style="margin-bottom:20px; padding:18px 22px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:16px;">
            ${MedoraComponents.renderAvatar(patient.name, null, 54)}
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h1 style="font-size:20px; margin:0; font-weight:700;">${esc(patient.name)}</h1>
                <span class="text-mono" style="font-size:12.5px; font-weight:600; color:var(--text-primary); background:#F3F4F6; padding:2px 8px; border-radius:4px;">${esc(patient.mrn)}</span>
                <span class="text-sub" style="font-size:12px;">ID: ${esc(patient.id)}</span>
                ${patient.isEmergencyTemp ? '<span class="badge badge-warning" style="font-size:11px;">Emergency / Temporary Patient ID</span>' : ''}
                ${patient.crossFacilityRegistration && patient.crossFacilityRegistration.isCrossFacility ? `<span class="tag-chip" style="font-size:11px;">Registered from ${esc(patient.crossFacilityRegistration.homeFacilityName)}</span>` : ''}
                <span class="tag-chip" style="font-size:11px; background:#EEF3F0; color:var(--text-primary); font-weight:600;">${esc(patient.status)}</span>
                ${MedoraComponents.renderBadge(effVerifStatus)}
                ${(patient.flags || []).map(f => `<span class="badge ${renderFlagBadgeClass(f)}" style="font-size:11px;">${esc(f)}</span>`).join('')}
              </div>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:6px; line-height:1.5;">
                ${MedoraComponents.renderPatientIdsBadgeLine(patient)} ·
                ${esc(MedoraComponents.formatPatientAgeDob(patient))} ·
                Gender: <strong>${esc(patient.gender || 'Unknown')}</strong> ·
                Blood Group: <strong>${esc(patient.bloodGroup)}</strong> ·
                Phone: <strong>${esc(patient.phone)}</strong> ·
                Email: <strong>${esc(patient.email)}</strong>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; text-transform:uppercase; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Overall Consent Status</div>
            ${MedoraComponents.renderBadge(consent.status)}
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">Facility: <strong>${esc(patient.facility)}</strong></div>
          </div>
        </div>
      </div>

      <!-- 7 Imaging-Specific Patient Details Tabs -->
      <div class="tabs-header" style="margin-bottom:16px;">
        <button type="button" class="tab-btn ${activeDetailTab === 'overview' ? 'active' : ''}" data-dtab="overview">Overview</button>
        <button type="button" class="tab-btn ${activeDetailTab === 'medical-records' ? 'active' : ''}" data-dtab="medical-records">Medical Records</button>
        <button type="button" class="tab-btn ${activeDetailTab === 'orders' ? 'active' : ''}" data-dtab="orders">Imaging Orders <span class="tab-count">${pOrders.length}</span></button>
        <button type="button" class="tab-btn ${activeDetailTab === 'appointments' ? 'active' : ''}" data-dtab="appointments">Imaging Appointments <span class="tab-count">${pApts.length}</span></button>
        <button type="button" class="tab-btn ${activeDetailTab === 'history-reports' ? 'active' : ''}" data-dtab="history-reports">Imaging History & Reports <span class="tab-count">${historyCount}</span></button>
        <button type="button" class="tab-btn ${activeDetailTab === 'documents' ? 'active' : ''}" data-dtab="documents">Documents</button>
        <button type="button" class="tab-btn ${activeDetailTab === 'consent' ? 'active' : ''}" data-dtab="consent">Consent & Access</button>
      </div>

      <div id="patient-detail-workspace">
        ${renderDetailTabBody(patient, consent, canViewGhanaCard, pOrders, pApts, pStudies, pConsents)}
      </div>
    `;

    container.querySelectorAll('[data-dtab]').forEach(btn => {
      btn.onclick = () => {
        activeDetailTab = btn.getAttribute('data-dtab');
        renderPatientDetails(container, patientId);
      };
    });
  }

  function renderDetailTabBody(patient, consent, canViewGhanaCard, pOrders, pApts, pStudies, pConsents) {
    switch (activeDetailTab) {
      case 'overview':
        return renderDetailOverviewTab(patient, consent, canViewGhanaCard, pOrders, pApts, pStudies);
      case 'medical-records':
        return renderDetailMedicalRecordsTab(patient, consent);
      case 'orders':
        return renderDetailOrdersTab(patient, pOrders);
      case 'appointments':
        return renderDetailAppointmentsTab(patient, pApts);
      case 'history-reports':
        return renderDetailHistoryReportsTab(patient, consent, pStudies);
      case 'documents':
        return renderDetailDocumentsTab(patient, consent, canViewGhanaCard, pStudies, pConsents);
      case 'consent':
        return renderDetailConsentTab(patient, consent, canViewGhanaCard, pOrders, pConsents);
      default:
        return renderDetailOverviewTab(patient, consent, canViewGhanaCard, pOrders, pApts, pStudies);
    }
  }

  function renderDetailOverviewTab(patient, consent, canViewGhanaCard, pOrders, pApts, pStudies) {
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;
    const v = patient.vitals || {};
    const upcomingApts = pApts.filter(a => a.status !== 'Completed' && a.status !== 'Cancelled');
    const recentExams = (patient.lastImagingHistory || []).concat(
      pStudies.map(s => ({ date: s.examDate, exam: s.examination, modality: s.modality, result: `${s.studyStatus} (${s.reportStatus})`, reportId: s.reportId || s.id, studyId: s.id }))
    );

    return `
      <div class="patient-overview-grid">
        <!-- 1. Personal & Demographic Information + Ghana Card -->
        <div class="card">
          <div class="card-header"><div class="card-title">${ic('user')} Personal & Demographic Information</div></div>
          <div style="font-size:12.5px; line-height:1.8;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div><strong>Universal Medora ID:</strong> ${patient.universalMedoraId ? `<span class="text-mono semibold">${esc(patient.universalMedoraId)}</span>` : '<span class="text-sub">Pending Identity Reconciliation</span>'}</div>
              <div><strong>Local Hospital ID:</strong> <span class="text-mono semibold">${esc(patient.localPatientId || patient.id)}</span></div>
              <div><strong>Age / DOB:</strong> ${esc(MedoraComponents.formatPatientAgeDob(patient))}</div>
              <div><strong>Gender / Blood Group:</strong> ${esc(patient.gender || 'Unknown')} · <span class="tag-chip">${esc(patient.bloodGroup)}</span></div>
              <div><strong>Phone:</strong> ${esc(patient.phone)}</div>
              <div><strong>Email:</strong> ${esc(patient.email)}</div>
              <div><strong>Current Hospital:</strong> ${esc(patient.facility)}</div>
              ${patient.temporaryPatientId ? `<div><strong>Temporary ID:</strong> <span class="badge badge-warning">${esc(patient.temporaryPatientId)}</span></div>` : ''}
            </div>
            ${Array.isArray(patient.historicalTempIds) && patient.historicalTempIds.length > 0 ? `<div style="margin-top:6px;"><strong>Historical Temporary ID(s):</strong> <span class="text-mono">${esc(patient.historicalTempIds.join(', '))}</span></div>` : ''}
            ${patient.crossFacilityRegistration && patient.crossFacilityRegistration.isCrossFacility ? `<div style="margin-top:6px;"><strong>Cross-Facility Registration:</strong> Registered at St. Jude from <strong>${esc(patient.crossFacilityRegistration.homeFacilityName)}</strong> (Registration Consent: ${esc(patient.crossFacilityRegistration.registrationConsentStatus)})</div>` : ''}
            <div style="margin-top:6px;"><strong>Emergency Contact:</strong> ${esc(patient.emergencyContact)}</div>
            <div style="margin-top:4px;"><strong>Address:</strong> ${esc(patient.address)}</div>
            <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border-light); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <div>
                <strong>Ghana Card Number:</strong>
                ${canViewGhanaCard
                  ? `<span class="text-mono semibold">${esc(patient.ghanaCardId)}</span>`
                  : `<span class="clinical-restricted-mask">Masked — Restricted by Consent (${esc(consent.status)})</span>`
                }
              </div>
              ${canViewGhanaCard && patient.ghanaCardDoc ? `
                <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.previewGhanaCard('${patient.id}')">${ic('eye')} Preview Document</button>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- 2. Known Allergies & Contrast Sensitivities -->
        <div class="card">
          <div class="card-header"><div class="card-title">${ic('alertTriangle')} Known Allergies & Contrast Sensitivities</div></div>
          <div style="font-size:12.5px; line-height:1.7;">
            <ul style="list-style:none; padding:0; margin:0 0 10px 0;">
              ${(patient.allergies || []).map(a => {
                const isNkda = a.toLowerCase().includes('no known') || a.toLowerCase().includes('nkda');
                return `
                  <li style="padding:8px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <span class="semibold" style="color:${isNkda ? 'var(--text-primary)' : 'var(--critical)'};">${esc(a)}</span>
                    <span class="badge ${isNkda ? 'badge-mint' : 'badge-critical'}">${isNkda ? 'Verified Negative' : 'Contrast / Clinical Alert'}</span>
                  </li>
                `;
              }).join('')}
            </ul>
            <div style="padding:8px 10px; background:#F8FAFC; border:1px solid var(--border-light); border-radius:6px; font-size:12px; color:var(--text-secondary);">
              <strong>Contrast Screening Protocol:</strong> ${esc(patient.contrastSensitivity)}
            </div>
          </div>
        </div>

        <!-- 3. Relevant Medical Conditions -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('activity')} Relevant Medical Conditions</div>
            <span class="badge badge-neutral">Read-Only</span>
          </div>
          ${!consent.isAuthorized ? `
            <div class="masked-data-notice">
              <span>Medical conditions and clinical history are masked under Restricted Consent (${esc(consent.status)}).</span>
              <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', 'Contrast & Clinical History Summary')">Request Access</button>
            </div>
          ` : `
            <ul style="list-style:none; padding:0; margin:0;">
              ${(patient.conditions || []).map(c => `
                <li style="padding:8px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <span class="semibold" style="font-size:12.5px;">${esc(c)}</span>
                  <span class="tag-chip">Clinical Context</span>
                </li>
              `).join('')}
            </ul>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:10px;">${esc(patient.medicalSummary)}</div>
          `}
        </div>

        <!-- 4. Relevant Recent Vitals -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('activity')} Relevant Recent Vitals & Renal Check</div>
            <span class="text-sub" style="font-size:11px;">Recorded: ${esc(v.recordedAt)}</span>
          </div>
          ${!consent.isAuthorized ? `
            <div class="masked-data-notice">
              <span>Vitals and renal function metrics masked due to Restricted Consent.</span>
            </div>
          ` : `
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; font-size:12.5px;">
              <div style="padding:10px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px;">
                <div class="text-sub" style="font-size:11px;">Blood Pressure</div>
                <div class="semibold">${esc(v.bp)}</div>
              </div>
              <div style="padding:10px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px;">
                <div class="text-sub" style="font-size:11px;">Heart Rate</div>
                <div class="semibold">${esc(v.hr)}</div>
              </div>
              <div style="padding:10px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px;">
                <div class="text-sub" style="font-size:11px;">SpO₂</div>
                <div class="semibold">${esc(v.spo2)}</div>
              </div>
              <div style="padding:10px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px;">
                <div class="text-sub" style="font-size:11px;">Temperature</div>
                <div class="semibold">${esc(v.temp)}</div>
              </div>
              <div style="padding:10px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px;">
                <div class="text-sub" style="font-size:11px;">eGFR (Contrast Safety)</div>
                <div class="semibold">${esc(v.egfr)}</div>
              </div>
              <div style="padding:10px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px;">
                <div class="text-sub" style="font-size:11px;">Serum Creatinine</div>
                <div class="semibold">${esc(v.creatinine)}</div>
              </div>
            </div>
          `}
        </div>

        <!-- 5. Recent Imaging Examinations -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('imaging-orders')} Recent Imaging Examinations</div>
            <button type="button" class="btn btn-secondary btn-sm" data-dtab="orders">All Orders (${pOrders.length})</button>
          </div>
          ${pOrders[0] ? `
            <div style="padding:10px; background:#F8FAFC; border:1px solid var(--border-light); border-radius:6px; margin-bottom:10px; font-size:12.5px; line-height:1.6;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>Latest Request: ${esc(pOrders[0].examination)}</strong>
                ${MedoraComponents.renderBadge(pOrders[0].orderStatus)}
              </div>
              <div class="text-sub">Order <span class="text-mono">${esc(pOrders[0].id)}</span> · ${esc(pOrders[0].orderingDoctor)} · ${esc(consent.isAuthorized ? pOrders[0].clinicalIndication : 'Clinical detail restricted')}</div>
            </div>
          ` : ''}
          ${recentExams.length === 0 ? `<div class="text-sub">No recent imaging examinations recorded.</div>` : recentExams.slice(0, 3).map(h => `
            <div style="padding:8px 0; border-bottom:1px solid var(--border-light); font-size:12.5px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <div class="semibold">${esc(h.exam)} <span class="tag-chip">${esc(h.modality)}</span></div>
                <div class="text-sub">${esc(h.date)} · ${!consent.isAuthorized ? 'Result masked under consent' : esc(h.result)} (<span class="text-mono">${esc(h.reportId)}</span>)</div>
              </div>
              ${h.studyId && consent.isAuthorized ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-reports?studyId=${h.studyId}')">Open</button>` : ''}
            </div>
          `).join('')}
        </div>

        <!-- 6. Upcoming Imaging Appointments -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('appointments')} Upcoming Imaging Appointments</div>
            <button type="button" class="btn btn-secondary btn-sm" data-dtab="appointments">All (${pApts.length})</button>
          </div>
          ${upcomingApts.length === 0 ? `<div class="text-sub">No upcoming scheduled imaging appointments.</div>` : upcomingApts.map(a => `
            <div style="padding:8px 0; border-bottom:1px solid var(--border-light); font-size:12.5px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <div class="semibold">${esc(a.examination)}</div>
                <div class="text-sub">${esc(a.date)} at ${esc(a.time)} · ${esc(a.room)} · ${esc(a.technician)}</div>
              </div>
              ${MedoraComponents.renderBadge(a.status)}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderDetailMedicalRecordsTab(patient, consent) {
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;

    if (!consent.isAuthorized) {
      return `
        <div class="card">
          <div class="masked-data-notice">
            <span><strong>Restricted Clinical Access:</strong> Physician-controlled medical history, medications, and lab panels for ${esc(patient.name)} are masked under Restricted Consent (${esc(consent.status)}).</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', 'Contrast & Clinical History Summary')">Request Additional Access</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="masked-data-notice" style="margin-bottom:16px; background:#F8FAFC; border-color:var(--border-color); color:var(--text-secondary);">
        <span><strong>Read-Only Clinical Reference:</strong> Imaging staff can review authorized medical conditions, medications affecting contrast/procedure safety, and renal function results. Physician-controlled records cannot be edited in the Imaging Portal.</span>
      </div>

      <div class="patient-overview-grid">
        <div class="card">
          <div class="card-header"><div class="card-title">${ic('activity')} Active Conditions & Relevant History</div></div>
          <ul style="list-style:none; padding:0; margin:0;">
            ${(patient.conditions || []).map(c => `
              <li style="padding:9px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center;">
                <span class="semibold" style="font-size:13px;">${esc(c)}</span>
                <span class="badge badge-neutral">Read-Only</span>
              </li>
            `).join('')}
          </ul>
          <div style="margin-top:10px; font-size:12.5px; color:var(--text-secondary);">${esc(patient.medicalSummary)}</div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">${ic('shield')} Medications & Contrast Precaution Screen</div></div>
          ${(patient.medications || []).length === 0 ? `<div class="text-sub">No active contrast-relevant medications documented.</div>` : `
            <ul style="list-style:none; padding:0; margin:0;">
              ${patient.medications.map(m => `
                <li style="padding:9px 0; border-bottom:1px solid var(--border-light); font-size:12.5px;">
                  <div class="semibold">${esc(m)}</div>
                </li>
              `).join('')}
            </ul>
          `}
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">${ic('clipboard')} Relevant Laboratory & Renal Clearance</div></div>
          ${(patient.labs || []).length === 0 ? `<div class="text-sub">No recent laboratory results linked.</div>` : `
            <table class="table">
              <thead><tr><th>Test</th><th>Value</th><th>Reference</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                ${patient.labs.map(l => `
                  <tr>
                    <td class="semibold">${esc(l.test)}</td>
                    <td class="text-mono">${esc(l.value)}</td>
                    <td class="text-sub">${esc(l.ref)}</td>
                    <td>${esc(l.date)}</td>
                    <td>${MedoraComponents.renderBadge(l.flag)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `}
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">${ic('fileText')} Authorized Physician Referral Notes</div></div>
          ${(patient.clinicalNotes || []).length === 0 ? `<div class="text-sub">No authorized physician notes attached.</div>` : patient.clinicalNotes.map(n => `
            <div style="padding:10px 0; border-bottom:1px solid var(--border-light); font-size:12.5px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${esc(n.title)}</strong>
                <span class="text-sub">${esc(n.date)}</span>
              </div>
              <div class="text-sub" style="margin:2px 0 4px;">Ordering Physician: ${esc(n.author)}</div>
              <div style="color:var(--text-secondary);">${esc(n.summary)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderDetailOrdersTab(patient, pOrders) {
    const esc = MedoraComponents.escapeHtml;
    const consent = MedoraStore.getPatientConsentState(patient.id);
    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header" style="padding:14px 18px; margin:0; border-bottom:1px solid var(--border-light);">
          <div class="card-title">Patient Imaging Orders <span class="badge badge-neutral" style="margin-left:8px;">Physician-Ordered Only</span></div>
          <span class="text-sub">${pOrders.length} order(s) on file</span>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Requested Examination</th>
                <th>Ordering Doctor</th>
                <th>Clinical Indication</th>
                <th>Priority</th>
                <th>Consent Status</th>
                <th>Order Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${pOrders.length === 0 ? `<tr><td colspan="8" style="text-align:center; padding:28px; color:var(--text-secondary);">No imaging orders found for this patient.</td></tr>` : pOrders.map(o => `
                <tr>
                  <td class="text-mono semibold">${esc(o.id)}</td>
                  <td>
                    <div class="semibold">${esc(o.examination)}</div>
                    <span class="tag-chip" style="font-size:10.5px;">${esc(o.modality)}</span>
                  </td>
                  <td>${esc(o.orderingDoctor)}</td>
                  <td style="max-width:220px; font-size:12px; color:var(--text-secondary);">${esc(o.clinicalIndication)}</td>
                  <td>${MedoraComponents.renderBadge(o.priority)}</td>
                  <td>${MedoraComponents.renderBadge(consent.status)}</td>
                  <td>${MedoraComponents.renderBadge(o.orderStatus)}</td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders?orderId=${o.id}')">View Order</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderDetailAppointmentsTab(patient, pApts) {
    const esc = MedoraComponents.escapeHtml;
    const upcomingCount = pApts.filter(a => a.status !== 'Completed' && a.status !== 'Cancelled').length;
    const previousCount = pApts.length - upcomingCount;

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header" style="padding:14px 18px; margin:0; border-bottom:1px solid var(--border-light);">
          <div class="card-title">Patient Imaging Appointments (${upcomingCount} Upcoming · ${previousCount} Previous)</div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('appointments')">Open Appointments Module</button>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Appointment ID</th>
                <th>Date & Time</th>
                <th>Imaging Examination</th>
                <th>Room & Technician</th>
                <th>Check-In / Queue</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${pApts.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-secondary);">No imaging appointments recorded for this patient.</td></tr>` : pApts.map(a => `
                <tr>
                  <td class="text-mono semibold">${esc(a.id)}</td>
                  <td><div>${esc(a.date)}</div><div class="text-sub">${esc(a.time)}</div></td>
                  <td>${esc(a.examination)}</td>
                  <td><div>${esc(a.room)}</div><div class="text-sub">${esc(a.technician)}</div></td>
                  <td>
                    <div>${MedoraComponents.renderBadge(a.checkInStatus || 'Not Checked-In')}</div>
                    ${a.queueToken ? `<div class="text-sub text-mono" style="margin-top:2px;">Token ${esc(a.queueToken)}</div>` : ''}
                  </td>
                  <td>${MedoraComponents.renderBadge(a.status)}</td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('appointments')">Manage</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderDetailHistoryReportsTab(patient, consent, pStudies) {
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;

    if (!consent.isAuthorized) {
      return `
        <div class="card">
          <div class="masked-data-notice">
            <span><strong>Consent Restriction Enforced:</strong> Previous imaging examinations, uploaded images, and diagnostic reports are restricted under ${esc(patient.name)}'s active privacy directive (${esc(consent.status)}).</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', 'Previous Imaging Studies & Finalized Reports')">Request Additional Access</button>
          </div>
        </div>
      `;
    }

    const canViewUnfinalized = true; // Imaging staff can open exam/report workspaces for authorized active studies
    return `
      <div class="card" style="padding:0; overflow:hidden; margin-bottom:18px;">
        <div class="card-header" style="padding:14px 18px; margin:0; border-bottom:1px solid var(--border-light);">
          <div class="card-title">${ic('imaging-reports')} Current Imaging Studies & Finalized Reports</div>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Study / Report ID</th>
                <th>Examination</th>
                <th>Modality</th>
                <th>Exam Date</th>
                <th>Radiologist</th>
                <th>Study & Report Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${pStudies.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No current studies or reports on file.</td></tr>` : pStudies.map(s => {
                const isFinal = s.reportStatus === 'Finalized' || s.reportStatus === 'Verified';
                const targetUrl = (isFinal || s.studyStatus === 'Completed')
                  ? `imaging-reports?studyId=${s.id}&mode=report`
                  : `imaging-reports?studyId=${s.id}`;
                return `
                  <tr>
                    <td class="text-mono semibold">${esc(s.reportId || s.id)}</td>
                    <td>${esc(s.examination)}</td>
                    <td><span class="tag-chip">${esc(s.modality)}</span></td>
                    <td>${esc(s.examDate)}</td>
                    <td>${esc(s.radiologist)}</td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        ${MedoraComponents.renderBadge(s.studyStatus)}
                        ${MedoraComponents.renderBadge(s.reportStatus)}
                      </div>
                    </td>
                    <td style="text-align:right;">
                      ${canViewUnfinalized ? `
                        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('${targetUrl}')">
                          ${isFinal ? 'View Report & Images' : 'Open Workspace'}
                        </button>
                      ` : '<span class="text-sub">Not permitted</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">${ic('clock')} Historical Prior Imaging Examinations (Local Facility)</div></div>
        ${(patient.lastImagingHistory || []).length === 0 ? `<div class="text-sub">No historical imaging examinations archived at St. Jude Medical Center.</div>` : patient.lastImagingHistory.map(h => `
          <div style="padding:10px 0; border-bottom:1px solid var(--border-light); font-size:12.5px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div class="semibold">${esc(h.exam)} <span class="tag-chip">${esc(h.modality)}</span></div>
              <div class="text-sub">${esc(h.date)} · ${esc(h.result)}</div>
            </div>
            <span class="text-mono tag-chip">${esc(h.reportId)}</span>
          </div>
        `).join('')}
      </div>

      ${(() => {
        const ext = MedoraStore.getExternalImagingAccess(patient.id);
        if (!ext.isCrossFacility && ext.totalExternalCount === 0) return '';
        if (!ext.isExternalAuthorized) {
          return `
            <div class="card">
              <div class="card-header">
                <div class="card-title">${ic('shield')} External Hospital Imaging Records (${esc(ext.homeFacilityName || 'Cross-Facility')})</div>
                ${MedoraComponents.renderBadge(ext.externalConsentStatus)}
              </div>
              <div class="masked-data-notice">
                <span>${esc(ext.restrictedNotice)}</span>
                <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', 'Cross-Facility Data Sharing Consent')">Request External Access</button>
              </div>
            </div>
          `;
        }
        return `
          <div class="card">
            <div class="card-header">
              <div class="card-title">${ic('shield')} External Hospital Imaging Records — ${esc(ext.homeFacilityName)}</div>
              <div style="display:flex; gap:6px; align-items:center;">
                ${MedoraComponents.renderBadge('Accepted')}
                <span class="text-sub" style="font-size:11px;">Valid: ${esc(ext.validityPeriod)}</span>
              </div>
            </div>
            <div class="text-sub" style="margin-bottom:10px;">Permitted Categories: ${(ext.permittedCategories || []).map(c => `<span class="tag-chip">${esc(c)}</span>`).join(' ')}</div>
            ${ext.authorizedRecords.length === 0 ? `<div class="text-sub">No external records match the permitted consent categories.</div>` : ext.authorizedRecords.map(r => `
              <div style="padding:10px 0; border-bottom:1px solid var(--border-light); font-size:12.5px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <div class="semibold">${esc(r.examination)} <span class="tag-chip">${esc(r.modality)}</span> <span class="tag-chip">${esc(r.recordCategory)}</span></div>
                  <span class="text-mono tag-chip">${esc(r.reportId)}</span>
                </div>
                <div class="text-sub" style="margin-top:2px;">${esc(r.examDate)} · ${esc(r.sourceFacilityName)} · ${esc(r.radiologist)}</div>
                <div style="margin-top:4px; color:var(--text-secondary);"><strong>Impression:</strong> ${esc(r.impression)}</div>
              </div>
            `).join('')}
          </div>
        `;
      })()}
    `;
  }

  function renderDetailDocumentsTab(patient, consent, canViewGhanaCard, pStudies, pConsents) {
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;
    const studyFiles = [];
    if (consent.isAuthorized) {
      pStudies.forEach(s => {
        (s.files || []).forEach(f => {
          studyFiles.push({ studyId: s.id, examination: s.examination, name: f.name, fileType: f.fileType, uploadDate: f.uploadDate, uploadedBy: f.uploadedBy });
        });
      });
    }

    return `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">${ic('fileText')} Authorized Identity, Consent & Imaging Documents</div></div>

        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid var(--border-light); gap:12px; flex-wrap:wrap;">
          <div>
            <div class="semibold">Ghana Card National Identity Attachment</div>
            <div class="text-sub text-mono">${canViewGhanaCard && patient.ghanaCardDoc ? `${esc(patient.ghanaCardDoc.fileName)} · ${esc(patient.ghanaCardDoc.status)}` : `Masked — Consent / Role Restriction (${esc(consent.status)})`}</div>
          </div>
          ${canViewGhanaCard && patient.ghanaCardDoc
            ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.previewGhanaCard('${patient.id}')">${ic('eye')} Preview Document</button>`
            : `<span class="badge badge-warning">Restricted</span>`
          }
        </div>

        ${pConsents.map(c => {
          const docAllowed = Boolean(c.hasDocument && c.documentPermitted);
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid var(--border-light); gap:12px; flex-wrap:wrap;">
              <div>
                <div class="semibold">${esc(c.consentType)} <span class="text-mono text-sub">(${esc(c.id)})</span></div>
                <div class="text-sub text-mono">${esc(c.docName || 'Pending upload')} · ${esc(c.consentStatus)}</div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                ${MedoraComponents.renderBadge(c.consentStatus)}
                ${docAllowed
                  ? `<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.previewSignedDoc('${c.id}')">${ic('eye')} View Document</button>`
                  : `<span class="text-sub" style="font-size:11.5px;">${c.consentStatus === 'Restricted' ? 'Restricted' : 'Document unavailable'}</span>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header" style="padding:14px 18px; margin:0; border-bottom:1px solid var(--border-light);">
          <div class="card-title">${ic('imaging-reports')} Uploaded Imaging Files & Attachments</div>
        </div>
        ${!consent.isAuthorized ? `
          <div style="padding:16px;"><div class="masked-data-notice"><span>Imaging files and attachments are masked under Restricted Consent.</span></div></div>
        ` : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Study ID</th><th>Examination</th><th>Filename</th><th>Type</th><th>Uploaded</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>
                ${studyFiles.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-secondary);">No uploaded imaging documents or DICOM files attached.</td></tr>` : studyFiles.map(f => `
                  <tr>
                    <td class="text-mono semibold">${esc(f.studyId)}</td>
                    <td>${esc(f.examination)}</td>
                    <td class="text-mono" style="font-size:12px;">${esc(f.name)}</td>
                    <td><span class="tag-chip">${esc(f.fileType)}</span></td>
                    <td style="font-size:12px;">${esc(f.uploadDate)} · ${esc(f.uploadedBy)}</td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-reports?studyId=${f.studyId}')">Inspect</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderDetailConsentTab(patient, consent, canViewGhanaCard, pOrders, pConsents) {
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;
    const state = MedoraStore.getState();

    const ghanaCardStatus = !consent.isAuthorized ? 'Restricted' : (canViewGhanaCard ? 'Authorized' : 'Role Restricted');
    const reportsCatStatus = consent.status;
    const categoryRows = [
      { category: 'Demographics & Scheduling Basic', scope: 'Imaging Intake & Queue Coordination', status: 'Authorized', expiry: 'Active' },
      { category: 'Ghana Card & Identity Attachment', scope: 'National Identity Verification', status: ghanaCardStatus, expiry: !consent.isAuthorized ? 'Restricted' : '2027-01-15' },
      { category: 'Contrast Safety, Allergies & Vitals', scope: 'Pre-Procedure Clinical Screening', status: !consent.isAuthorized ? 'Restricted' : 'Authorized', expiry: !consent.isAuthorized ? 'Restricted' : '2027-01-15' },
      { category: 'Imaging Orders & Diagnostic Reports', scope: 'Modality Acquisition & Report Access', status: reportsCatStatus, expiry: (pConsents[0] && pConsents[0].validUntil) || 'Pending' },
      { category: 'Restricted Sensitive Clinical Records', scope: 'Protected Physician Notes & Sensitive History', status: !consent.isAuthorized ? 'Restricted' : 'Limited Read-Only', expiry: !consent.isAuthorized ? 'Patient Lock Active' : 'Visit Scope' }
    ];

    const relatedIds = new Set([patient.id, patient.mrn, ...pOrders.map(o => o.id), ...pConsents.map(c => c.id)]);
    const patientLogs = (state.auditLogs || []).filter(l =>
      relatedIds.has(l.recordId) ||
      (l.details && l.details.toLowerCase().includes(patient.name.toLowerCase()))
    ).slice(0, 8);

    const renderConsentRowActions = (c) => {
      const buttons = [`<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.viewConsent('${c.id}')">View Consent</button>`];
      if ((c.consentStatus === 'Authorized' || c.consentStatus === 'Verified' || c.consentStatus === 'Awaiting Verification') && c.hasDocument && c.documentPermitted) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.previewSignedDoc('${c.id}')">View Document</button>`);
      }
      if (c.consentStatus === 'Awaiting Verification') {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementPage.openVerifyModal('${c.id}')">Verify Consent</button>`);
      } else if (c.consentStatus === 'Pending Consent' || c.consentStatus === 'Consent Requested') {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', '${esc(c.consentType)}')">Request Consent</button>`);
      } else if (c.consentStatus === 'Restricted') {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', 'Restricted Sensitive Clinical Records')">Request Access</button>`);
      } else if (c.consentStatus === 'Expired') {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', 'Consent Renewal — ${esc(c.consentType)}')">Request Renewal</button>`);
      }
      return buttons.join(' ');
    };

    return `
      <!-- Header Row Matching Doctor Portal Consent & Access -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:12px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Patient Consent & Category Access Matrix</h2>
          <div class="text-sub">Institutional imaging data access permissions, verification directives, and release audit history</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}')">
          ${ic('plus')} Request Additional Access
        </button>
      </div>

      <!-- Consent Status Overview Card -->
      <div class="card" style="margin-bottom:20px; padding:18px 22px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="font-weight:600; font-size:14px; display:flex; align-items:center; gap:8px;">
              Overall General & Imaging Consent: ${MedoraComponents.renderBadge(consent.status)}
            </div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
              Managed under St. Jude Medical Center privacy policy. Imaging staff cannot grant, approve on behalf of the patient, or override consent.
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consent-management')">
            ${ic('consent-management')} Open Consent Module
          </button>
        </div>
      </div>

      <!-- Category Permissions Table -->
      <div class="card" style="padding:0; overflow:hidden; margin-bottom:20px;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Information Category</th>
                <th>Authorization Scope</th>
                <th>Current Authorization Status</th>
                <th>Expiration / Scope</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${categoryRows.map(row => {
                const needsAccess = row.status === 'Restricted' || row.status === 'Expired' || row.status === 'Pending Consent' || row.status === 'Consent Requested' || row.status === 'Role Restricted';
                return `
                  <tr ${row.status === 'Restricted' ? 'style="background:#FFFDF7;"' : ''}>
                    <td class="semibold">${esc(row.category)}</td>
                    <td>${esc(row.scope)}</td>
                    <td>${MedoraComponents.renderBadge(row.status)}</td>
                    <td>${esc(row.expiry)}</td>
                    <td style="text-align:right;">
                      ${needsAccess
                        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openPatientAccessRequest('${patient.id}', '${esc(row.category)}')">Request Access</button>`
                        : `<span class="text-sub">Permitted (Read-Only)</span>`
                      }
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Associated Imaging Consent Records -->
      ${pConsents.length > 0 ? `
        <div class="card" style="padding:0; overflow:hidden; margin-bottom:20px;">
          <div class="card-header" style="padding:14px 18px; margin:0; border-bottom:1px solid var(--border-light);">
            <div class="card-title">Patient Consent Directives & Signed Forms</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Consent ID</th>
                  <th>Imaging Examination</th>
                  <th>Consent Type</th>
                  <th>Recorded Date</th>
                  <th>Valid Until</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pConsents.map(c => `
                  <tr>
                    <td class="text-mono semibold">${esc(c.id)}${c.consentReference ? `<div class="text-sub">${esc(c.consentReference)}</div>` : ''}</td>
                    <td>${esc(c.examination)}</td>
                    <td>
                      <div>${esc(c.consentType)}</div>
                      ${c.consentCategory ? `<span class="tag-chip" style="font-size:10px;">${esc(c.consentCategory)}</span>` : ''}
                    </td>
                    <td>
                      <div>${esc(c.recordedDate || '—')}</div>
                      ${c.acceptanceDateTime && c.acceptanceDateTime !== '—' ? `<div class="text-sub" style="font-size:10.5px;">Accepted: ${esc(c.acceptanceDateTime)}</div>` : ''}
                    </td>
                    <td>${esc(c.expiryDate || c.validUntil || '—')}</td>
                    <td>
                      ${MedoraComponents.renderBadge(c.digitalStatus || c.consentStatus)}
                      ${c.consentMethod ? `<div class="text-sub" style="font-size:10.5px; margin-top:2px;">${esc(c.consentMethod)}</div>` : ''}
                    </td>
                    <td style="text-align:right;"><div class="table-actions" style="justify-content:flex-end;">${renderConsentRowActions(c)}</div></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <div class="masked-data-notice" style="margin-bottom:20px;">
        <span><strong>Consent Safety Policy:</strong> Restricted information categories remain masked until the patient executes an electronic authorization release. Staff verification confirms signed identity only and never grants consent.</span>
      </div>

      <!-- Patient Consent & Access Audit Logs -->
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header" style="padding:14px 18px; margin:0; border-bottom:1px solid var(--border-light);">
          <div class="card-title">${ic('shield')} Patient Access & Consent Audit Logs</div>
          <span class="text-sub">Read-Only Activity Trail</span>
        </div>
        ${consent.isRestricted && patientLogs.length === 0 ? `
          <div style="padding:16px;" class="text-sub">Restricted records remain sealed; all access requests are logged automatically.</div>
        ` : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Timestamp</th><th>Activity</th><th>Module</th><th>Actor</th><th>Details</th></tr></thead>
              <tbody>
                ${patientLogs.length === 0 ? `<tr><td colspan="5" style="text-align:center; padding:20px; color:var(--text-secondary);">No patient-specific audit entries recorded yet in this session.</td></tr>` : patientLogs.map(l => `
                  <tr>
                    <td class="text-mono" style="font-size:11.5px;">${esc(l.time)}</td>
                    <td class="semibold">${esc(l.activity)}</td>
                    <td><span class="tag-chip">${esc(l.module)}</span></td>
                    <td>${esc(l.staff)}</td>
                    <td style="font-size:12px; color:var(--text-secondary);">${esc(l.details)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function openPatientAccessRequest(patientId) {
    ImagingWorkflow.requestClinicalAccess('', patientId);
  }

  function previewGhanaCard(patientId) {
    const patient = (MedoraStore.getState().patients || []).find(p => p.id === patientId);
    if (!patient || !MedoraStore.getStaffProfile().permissions.canViewGhanaCard || !MedoraStore.getPatientConsentState(patientId).isAuthorized) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Ghana Card Identity Preview — ${patient.name}`,
      bodyHtml: `
        <div style="border:1px solid var(--border-color); border-radius:10px; padding:18px; background:#FAFBFB;">
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-bottom:12px;">
            <strong style="font-size:14px;">REPUBLIC OF GHANA — NATIONAL IDENTITY CARD (SIMULATED PREVIEW)</strong>
            ${MedoraComponents.renderBadge(patient.ghanaCardDoc ? patient.ghanaCardDoc.status : 'Verified')}
          </div>
          <div style="display:flex; gap:16px; align-items:center;">
            ${MedoraComponents.renderAvatar(patient.name, null, 64)}
            <div style="font-size:12.5px; line-height:1.7;">
              <div><strong>Full Name:</strong> ${esc(patient.name)}</div>
              <div><strong>Personal ID Number:</strong> <span class="text-mono semibold">${esc(patient.ghanaCardId)}</span></div>
              <div><strong>Date of Birth:</strong> ${esc(patient.dob)} · <strong>Gender:</strong> ${esc(patient.gender)}</div>
              <div><strong>Document File:</strong> <span class="text-mono">${esc(patient.ghanaCardDoc ? patient.ghanaCardDoc.fileName : 'GhanaCard.pdf')}</span></div>
            </div>
          </div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close Preview</button>`
    });
  }

  function openBarcodeScanModal() {
    const patients = MedoraStore.getState().patients || [];
    MedoraComponents.openModal({
      title: 'Scan Patient Wristband Barcode / QR Code',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Scan or Enter Patient ID / MRN</label>
          <input type="text" class="form-control text-mono" id="qr-scan-input" placeholder="e.g. P-10294 or MRN-10294" value="P-10294" />
          <div class="form-hint">Quick select sample wristbands below to simulate barcode scan:</div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
          ${patients.slice(0, 4).map(p => `
            <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('qr-scan-input').value='${p.id}'">${MedoraComponents.escapeHtml(p.name)} (${p.mrn})</button>
          `).join('')}
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-resolve-scan">Open Patient Record</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-resolve-scan').onclick = () => {
          const val = overlay.querySelector('#qr-scan-input').value.trim().toLowerCase();
          const match = patients.find(p => p.id.toLowerCase() === val || p.mrn.toLowerCase() === val || p.name.toLowerCase().includes(val));
          if (!match) {
            MedoraComponents.showToast('No patient record matched scanned code.', 'error');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Barcode matched: ${match.name} (${match.mrn}).`, 'success');
          MedoraRouter.navigate(`patients?patientId=${match.id}`);
        };
      }
    });
  }

  function openVerifyOrder(orderId) {
    MedoraRouter.navigate(`patients?verifyOrderId=${orderId}`);
  }

  function openViewVerification(orderId) {
    MedoraRouter.navigate(`patients?verifyOrderId=${orderId}&mode=view`);
  }

  return {
    render,
    openVerifyOrder,
    openViewVerification,
    previewGhanaCard,
    openBarcodeScanModal,
    openPatientAccessRequest
  };
})();
