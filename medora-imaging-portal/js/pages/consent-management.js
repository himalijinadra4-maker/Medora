/**
 * MEDORA IMAGING PORTAL — CONSENT MANAGEMENT MODULE
 * Visual alignment with MEDORA Doctor & Reception Portals.
 * Features:
 * - Patient Details combined column (Avatar + Name link + Patient ID & MRN)
 * - 8-column layout: Consent ID, Patient Details, Imaging Examination, Consent Type,
 *   Recorded Date, Valid Until, Consent Status, Actions
 * - Tabs & filters including Awaiting Verification
 * - Strict status-based actions (no redundant or unavailable actions)
 * - Functional modals for View Consent, View Document, Verify Consent, Request Consent,
 *   Request Access, Request Renewal, and selectable + Request Consent or Renewal
 * - Strict consent safety: imaging staff cannot grant/override consent or open restricted docs
 */

window.ConsentManagementPage = (function() {
  'use strict';

  let activeTab = 'all'; // 'all' | 'pending' | 'awaiting-verification' | 'authorized' | 'restricted' | 'expired'
  let searchQuery = '';
  let typeFilter = 'all';
  let statusFilter = 'all';

  function ensureNormalizedConsents() {
    const state = MedoraStore.getState();
    const records = state.consentRecords || [];

    records.forEach(c => {
      if (typeof c.hasDocument === 'undefined') {
        c.hasDocument = c.consentStatus === 'Authorized' || c.consentStatus === 'Awaiting Verification' || c.consentStatus === 'Expired';
      }
      if (typeof c.documentPermitted === 'undefined') {
        c.documentPermitted = c.consentStatus !== 'Restricted' && c.consentStatus !== 'Pending Consent' && c.consentStatus !== 'Consent Requested';
      }
      if (!Array.isArray(c.verificationHistory)) {
        if (c.consentStatus === 'Authorized') {
          c.verificationHistory = [{
            time: `${c.recordedDate} 09:00 AM`,
            actor: 'Daniel Mensah (IMG-2026-018)',
            action: 'Signed consent document reviewed and verified.'
          }];
        } else if (c.consentStatus === 'Awaiting Verification') {
          c.verificationHistory = [{
            time: `${c.recordedDate} 09:10 AM`,
            actor: 'Patient Portal (Simulated)',
            action: 'Patient submitted electronic signature; awaiting imaging staff verification.'
          }];
        } else {
          c.verificationHistory = [];
        }
      }
      if (!Array.isArray(c.requestHistory)) {
        c.requestHistory = [];
      }
    });

    state.consentRecords = records;
  }

  function render(container, params = {}) {
    ensureNormalizedConsents();
    if (params.tab === 'access-requests') return ImagingWorkflow.renderAccessRequests(container, params);
    if (params && params.tab) activeTab = params.tab;

    const records = MedoraStore.getState().consentRecords || [];
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    const pendingCount = records.filter(c => c.consentStatus === 'Pending Consent' || c.consentStatus === 'Consent Requested').length;
    const awaitingVerifCount = records.filter(c => c.consentStatus === 'Awaiting Verification').length;
    const authorizedCount = records.filter(c => c.consentStatus === 'Authorized').length;
    const restrictedCount = records.filter(c => c.consentStatus === 'Restricted').length;
    const expiredCount = records.filter(c => c.consentStatus === 'Expired').length;

    let filtered = records.filter(c => {
      if (activeTab === 'pending' && c.consentStatus !== 'Pending Consent' && c.consentStatus !== 'Consent Requested') return false;
      if (activeTab === 'awaiting-verification' && c.consentStatus !== 'Awaiting Verification') return false;
      if (activeTab === 'authorized' && c.consentStatus !== 'Authorized') return false;
      if (activeTab === 'restricted' && c.consentStatus !== 'Restricted') return false;
      if (activeTab === 'expired' && c.consentStatus !== 'Expired') return false;

      if (typeFilter !== 'all' && c.consentType !== typeFilter) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'Pending Consent') {
          if (c.consentStatus !== 'Pending Consent' && c.consentStatus !== 'Consent Requested') return false;
        } else if (c.consentStatus !== statusFilter) {
          return false;
        }
      }

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          (c.id || '').toLowerCase().includes(q) ||
          (c.patientName || '').toLowerCase().includes(q) ||
          (c.patientId || '').toLowerCase().includes(q) ||
          (c.mrn || '').toLowerCase().includes(q) ||
          (c.examination || '').toLowerCase().includes(q) ||
          (c.consentType || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Consent Management</h1>
          <p class="page-subtitle">Review patient procedure consent and verify signed imaging forms. Additional clinical access requests are tracked separately.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" onclick="MedoraRouter.navigate('consent-management?tab=access-requests')">Additional Clinical Access Requests</button>
          <button class="btn btn-secondary" onclick="ImagingWorkflow.requestClinicalAccess()">Request Clinical Access</button>
          <button type="button" class="btn btn-primary" id="btn-top-request-consent">
            ${ic('plus')} Request Consent / Additional Access
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button type="button" class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-cotab="all">
          All Consent Records <span class="tab-count">${records.length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" data-cotab="pending">
          Pending Consent <span class="tab-count">${pendingCount}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'awaiting-verification' ? 'active' : ''}" data-cotab="awaiting-verification">
          Awaiting Verification <span class="tab-count">${awaitingVerifCount}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'authorized' ? 'active' : ''}" data-cotab="authorized">
          Authorized <span class="tab-count">${authorizedCount}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'restricted' ? 'active' : ''}" data-cotab="restricted">
          Restricted <span class="tab-count">${restrictedCount}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'expired' ? 'active' : ''}" data-cotab="expired">
          Expired <span class="tab-count">${expiredCount}</span>
        </button>
      </div>

      <div class="card" style="margin-bottom:18px; padding:14px 18px;">
        <div class="filter-bar" style="margin-bottom:0;">
          <div style="display:flex; align-items:center; gap:10px; flex:1; flex-wrap:wrap;">
            <div class="search-input-wrapper" style="min-width:250px; max-width:340px;">
              <span class="search-icon">${ic('search')}</span>
              <input type="text" class="form-control" id="consent-search-inp" placeholder="Search Consent ID, patient, MRN or exam..." value="${esc(searchQuery)}" style="height:36px;" />
            </div>

            <select class="form-control" id="consent-type-filter" style="width:auto; min-width:205px; height:36px;">
              <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>All Consent Types</option>
              <option value="General Treatment Consent" ${typeFilter === 'General Treatment Consent' ? 'selected' : ''}>General Treatment Consent</option>
              <option value="Imaging Examination Consent" ${typeFilter === 'Imaging Examination Consent' ? 'selected' : ''}>Imaging Examination Consent</option>
              <option value="Contrast Procedure Consent" ${typeFilter === 'Contrast Procedure Consent' ? 'selected' : ''}>Contrast Procedure Consent</option>
              <option value="Patient Data Access Consent" ${typeFilter === 'Patient Data Access Consent' ? 'selected' : ''}>Patient Data Access Consent</option>
            </select>

            <select class="form-control" id="consent-status-filter" style="width:auto; min-width:175px; height:36px;">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="Authorized" ${statusFilter === 'Authorized' ? 'selected' : ''}>Authorized</option>
              <option value="Pending Consent" ${statusFilter === 'Pending Consent' ? 'selected' : ''}>Pending Consent</option>
              <option value="Awaiting Verification" ${statusFilter === 'Awaiting Verification' ? 'selected' : ''}>Awaiting Verification</option>
              <option value="Restricted" ${statusFilter === 'Restricted' ? 'selected' : ''}>Restricted</option>
              <option value="Expired" ${statusFilter === 'Expired' ? 'selected' : ''}>Expired</option>
            </select>
          </div>
          <div class="text-sub">Showing <strong>${filtered.length}</strong> consent record(s)</div>
        </div>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th style="width:11%;">Consent ID</th>
                <th style="width:18%;">Patient Details</th>
                <th style="width:16%;">Imaging Examination</th>
                <th style="width:15%;">Consent Type</th>
                <th style="width:9%;">Recorded Date</th>
                <th style="width:9%;">Valid Until</th>
                <th style="width:11%;">Consent Status</th>
                <th style="width:11%; text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="8" style="text-align:center; padding:36px; color:var(--text-secondary);">
                    No matching consent records found. Adjust your search or filter selection.
                  </td>
                </tr>
              ` : filtered.map(c => renderConsentRow(c)).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    attachListeners(container);
  }

  function renderConsentRow(c) {
    const esc = MedoraComponents.escapeHtml;
    const isRestricted = ['Restricted', 'Revoked', 'Rejected'].includes(c.consentStatus) || MedoraStore.isConsentExpired(c);
    const isExpired = c.consentStatus === 'Expired';
    const statusLabel = c.consentStatus === 'Authorized' && c.verificationHistory && c.verificationHistory.length > 0
      ? 'Authorized & Verified'
      : c.consentStatus;

    return `
      <tr>
        <td class="text-mono semibold" style="font-size:11.5px; white-space:nowrap;">${esc(c.id)}</td>
        <td>
          <div class="avatar-cell">
            ${MedoraComponents.renderAvatar(c.patientName, null, 30)}
            <div style="min-width:0;">
              <div>${MedoraComponents.renderPatientNameLink(c.patientName, c.patientId)}</div>
              <div class="text-sub text-mono" style="font-size:11px;">${esc(c.patientId)} · ${esc(c.mrn)}</div>
            </div>
          </div>
        </td>
        <td>
          ${isRestricted
            ? `<div style="font-size:12px;">${esc(c.examination)}</div><span class="clinical-restricted-mask" style="margin-top:3px;">Sensitive History Masked</span>`
            : `<span>${esc(c.examination)}</span>`
          }
        </td>
        <td>
          <span class="tag-chip" style="white-space:normal;">${esc(c.consentType)}</span>
          ${c.consentCategory ? `<div class="text-sub" style="font-size:10px; margin-top:2px;">${esc(c.consentCategory)}</div>` : ''}
        </td>
        <td style="white-space:nowrap; font-size:12px;">
          <div>${esc(c.recordedDate)}</div>
          ${c.acceptanceDateTime && c.acceptanceDateTime !== '—' ? `<div class="text-sub" style="font-size:10px;">${esc(c.acceptanceDateTime)}</div>` : ''}
        </td>
        <td style="white-space:nowrap; font-size:12px; color:${isExpired ? 'var(--critical)' : 'var(--text-primary)'}; font-weight:${isExpired ? '600' : '400'};">
          ${esc(c.expiryDate || '—')}
        </td>
        <td>
          ${MedoraComponents.renderBadge(statusLabel)}
          ${c.digitalStatus ? `<div class="text-sub" style="font-size:10px; margin-top:2px;">Digital: ${esc(c.digitalStatus)}</div>` : ''}
          ${c.requestState ? `<div class="text-sub" style="font-size:10.5px; margin-top:3px;">${esc(c.requestState)}</div>` : ''}
        </td>
        <td style="text-align:right;">
          <div class="table-actions" style="justify-content:flex-end;">
            ${renderStatusActions(c)}
          </div>
        </td>
      </tr>
    `;
  }

  function renderStatusActions(c) {
    const buttons = [
      `<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.viewConsent('${c.id}')">View Consent</button>`
    ];

    const canOpenDoc = Boolean(c.hasDocument && c.documentPermitted && c.consentStatus !== 'Restricted');

    if (c.consentStatus === 'Authorized') {
      if (canOpenDoc) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.previewSignedDoc('${c.id}')">View Document</button>`);
      }
    } else if (c.consentStatus === 'Pending Consent' || c.consentStatus === 'Consent Requested') {
      buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementPage.openRequestConsentModal('${c.id}')">Request Consent</button>`);
    } else if (c.consentStatus === 'Awaiting Verification') {
      if (canOpenDoc) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.previewSignedDoc('${c.id}')">View Document</button>`);
      }
      buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementPage.openVerifyModal('${c.id}')">Verify Consent</button>`);
    } else if (c.consentStatus === 'Restricted') {
      buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${c.id}')">Request Access</button>`);
    } else if (c.consentStatus === 'Expired') {
      if (canOpenDoc) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.previewSignedDoc('${c.id}')">View Document</button>`);
      }
      buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="ConsentManagementPage.openRequestRenewalModal('${c.id}')">Request Renewal</button>`);
    }

    return buttons.join('');
  }

  function attachListeners(container) {
    container.querySelectorAll('[data-cotab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-cotab');
        render(container);
      };
    });

    const sInp = container.querySelector('#consent-search-inp');
    if (sInp) sInp.oninput = (e) => { searchQuery = e.target.value; render(container); };

    const tFilter = container.querySelector('#consent-type-filter');
    if (tFilter) tFilter.onchange = (e) => { typeFilter = e.target.value; render(container); };

    const stFilter = container.querySelector('#consent-status-filter');
    if (stFilter) stFilter.onchange = (e) => { statusFilter = e.target.value; render(container); };

    const topBtn = container.querySelector('#btn-top-request-consent');
    if (topBtn) topBtn.onclick = () => openRequestModal();
  }

  // 1. View Consent Modal
  function viewConsent(consentId) {
    const c = findConsent(consentId);
    if (!c) return;
    const esc = MedoraComponents.escapeHtml;
    const state = MedoraStore.getState();
    const patient = state.patients.find(item => item.id === c.patientId);
    const linkedOrder = state.imagingOrders.find(item => item.patientId === c.patientId && item.examination === c.examination);
    const isRestricted = ['Restricted', 'Revoked', 'Rejected'].includes(c.consentStatus) || MedoraStore.isConsentExpired(c);
    const verifHist = c.verificationHistory || [];
    const reqHist = c.requestHistory || [];

    MedoraComponents.openModal({
      title: `Consent Details — ${c.id}`,
      size: 'lg',
      bodyHtml: `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12.5px; line-height:1.7; background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:14px; margin-bottom:16px;">
          <div><strong>Patient Name:</strong> ${esc(c.patientName)}</div>
          <div><strong>Patient ID / MRN:</strong> <span class="text-mono">${esc(c.patientId)} · ${esc(c.mrn)}</span></div>
          <div><strong>Universal Medora ID:</strong> ${esc(patient?.universalMedoraId || '—')}</div>
          <div><strong>Encounter:</strong> ${esc(linkedOrder?.encounterId || '—')}</div>
          <div><strong>Authorized Department:</strong> ${esc(c.department || (c.consentCategory === 'Procedure-Specific Imaging Consent' ? 'Radiology & Imaging' : 'See consent scope'))}</div>
          <div><strong>Authorized Data Categories:</strong> ${esc(c.permittedCategories?.join(', ') || '—')}</div>
          <div><strong>Imaging Examination:</strong> ${esc(c.examination)}</div>
          <div><strong>Consent Type:</strong> ${esc(c.consentType)} ${c.consentCategory ? `<span class="tag-chip">${esc(c.consentCategory)}</span>` : ''}</div>
          <div><strong>Consent Reference:</strong> <span class="text-mono">${esc(c.consentReference || c.id)}</span> · <strong>Method:</strong> ${esc(c.consentMethod || 'Signed Form')}</div>
          <div><strong>Consent Status:</strong> ${MedoraComponents.renderBadge(c.digitalStatus || c.consentStatus)}${c.requestState ? ` <span class="tag-chip">${esc(c.requestState)}</span>` : ''}</div>
          <div><strong>Accepted Date/Time:</strong> ${esc(c.acceptanceDateTime || c.recordedDate)} · <strong>Valid Until:</strong> ${esc(c.expiryDate || '—')}</div>
          <div><strong>Signature Status:</strong> ${esc(isRestricted ? 'Restricted' : c.signedBy)}</div>
        </div>

        <div style="margin-bottom:16px;">
          <div class="semibold" style="font-size:13px; margin-bottom:6px;">Consent Scope</div>
          <div style="padding:10px 12px; border:1px solid var(--border-color); border-radius:6px; font-size:12.5px;">
            ${isRestricted
              ? `<span class="clinical-restricted-mask">Restricted Patient Directive: ${'Details restricted'}</span>`
              : esc(c.scope)}
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
          <div>
            <div class="semibold" style="font-size:13px; margin-bottom:6px;">Verification History</div>
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; max-height:160px; overflow-y:auto;">
              ${verifHist.length === 0 ? `<div class="text-sub">No verification actions recorded yet.</div>` :
                verifHist.map(h => `
                  <div style="padding:6px 0; border-bottom:1px solid var(--border-light); font-size:12px;">
                    <div class="semibold">${esc(h.action)}</div>
                    <div class="text-sub">${esc(h.actor)} · ${esc(h.time)}</div>
                  </div>
                `).join('')}
            </div>
          </div>

          <div>
            <div class="semibold" style="font-size:13px; margin-bottom:6px;">Request & Renewal History</div>
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; max-height:160px; overflow-y:auto;">
              ${reqHist.length === 0 ? `<div class="text-sub">No consent/access requests submitted.</div>` :
                reqHist.map(h => `
                  <div style="padding:6px 0; border-bottom:1px solid var(--border-light); font-size:12px;">
                    <div class="semibold">${esc(h.type)}: ${esc(h.reason)}</div>
                    <div class="text-sub">${esc(h.actor)} · ${esc(h.time)}</div>
                  </div>
                `).join('')}
            </div>
          </div>
        </div>

        <div class="form-hint" style="margin-top:12px;">
          Consent Safety Policy: Imaging staff may review and verify signed consent documents, or request patient consent/access, but may never grant or override consent on behalf of a patient.
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  // 2. View Signed Document Modal (blocked if unavailable or restricted)
  function previewSignedDoc(consentId) {
    const c = findConsent(consentId);
    if (!c) return;
    if (!c.hasDocument || !c.documentPermitted || ['Restricted', 'Revoked', 'Rejected'].includes(c.consentStatus) || MedoraStore.isConsentExpired(c)) {
      MedoraComponents.showToast('Document access denied: Consent document is unavailable or restricted by patient directive.', 'error', 4200);
      return;
    }

    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Signed Consent Document — ${c.docName}`,
      size: 'lg',
      bodyHtml: `
        <div class="printable-sheet">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #272A28; padding-bottom:12px; margin-bottom:16px;">
            <div>
              <h3 style="margin:0;">MEDORA PATIENT CONSENT DIRECTIVE</h3>
              <div class="text-sub">St. Jude Medical Center — Radiology & Diagnostic Imaging</div>
            </div>
            ${MedoraComponents.renderBadge(c.consentStatus)}
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:12.5px; line-height:1.7; margin-bottom:16px; background:#FAFBFB; padding:12px; border-radius:6px;">
            <div><strong>Document File:</strong> <span class="text-mono">${esc(c.docName)}</span></div>
            <div><strong>Consent ID:</strong> <span class="text-mono">${esc(c.id)}</span></div>
            <div><strong>Patient Name:</strong> ${esc(c.patientName)}</div>
            <div><strong>Patient ID / MRN:</strong> <span class="text-mono">${esc(c.patientId)} · ${esc(c.mrn)}</span></div>
            <div><strong>Consent Category:</strong> ${esc(c.consentType)}</div>
            <div><strong>Imaging Examination:</strong> ${esc(c.examination)}</div>
            <div><strong>Recorded Date:</strong> ${esc(c.recordedDate)}</div>
            <div><strong>Valid Until:</strong> ${esc(c.expiryDate || '—')}</div>
          </div>
          <div style="font-size:12.5px; line-height:1.65; margin-bottom:18px;">
            <strong>Authorized Scope:</strong><br />
            ${esc(c.scope)}
          </div>
          <div style="border-top:1px solid var(--border-color); padding-top:12px; font-size:12px; display:flex; justify-content:space-between;">
            <span><strong>Signed By:</strong> ${esc(c.signedBy)}</span>
            <span><strong>Status:</strong> ${c.consentStatus === 'Expired' ? 'Historical Signed Document (Expired)' : 'Signed Document On File'}</span>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="window.print()">Print Copy</button>
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close Document</button>
      `
    });
  }

  // 3. Verify Consent Modal (only for Awaiting Verification with an existing signed document)
  function openVerifyModal(consentId) {
    const c = findConsent(consentId);
    if (!c) return;
    if (MedoraStore.isConsentExpired(c) || c.consentStatus !== 'Awaiting Verification' || !c.hasDocument || !c.documentPermitted) {
      MedoraComponents.showToast('Only records in Awaiting Verification with a signed consent document on file can be verified.', 'warning', 4200);
      return;
    }

    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Verify Signed Consent Document — ${c.id}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; font-size:12.5px; margin-bottom:14px; line-height:1.7;">
          <div><strong>Patient:</strong> ${esc(c.patientName)} (<span class="text-mono">${esc(c.mrn)}</span>)</div>
          <div><strong>Examination:</strong> ${esc(c.examination)}</div>
          <div><strong>Consent Type:</strong> ${esc(c.consentType)}</div>
          <div><strong>Signed Document:</strong> <span class="text-mono">${esc(c.docName)}</span></div>
          <div><strong>Patient Signature:</strong> ${esc(c.signedBy)}</div>
        </div>

        <div style="margin-bottom:14px;">
          <label style="display:flex; align-items:flex-start; gap:8px; font-size:12.5px; cursor:pointer; margin-bottom:8px;">
            <input type="checkbox" id="ver-match-id" />
            <span>I confirm the patient identity and MRN on the signed consent document match ${esc(c.patientName)} (${esc(c.mrn)}).</span>
          </label>
          <label style="display:flex; align-items:flex-start; gap:8px; font-size:12.5px; cursor:pointer; margin-bottom:8px;">
            <input type="checkbox" id="ver-match-exam" />
            <span>I confirm the signed document covers ${esc(c.examination)} (${esc(c.consentType)}) and is within its validity period.</span>
          </label>
        </div>

        <div class="form-group" style="margin-bottom:8px;">
          <label class="form-label">Verification Notes (Optional)</label>
          <input type="text" class="form-control" id="ver-notes" placeholder="e.g. Signature & date confirmed against intake document." />
        </div>

        <div class="form-hint">
          Note: Verification confirms an existing patient-signed consent document. Imaging staff verification never creates or grants consent on behalf of a patient.
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="ConsentManagementPage.previewSignedDoc('${c.id}')">Preview Document</button>
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-verify-consent">Confirm Verification</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-verify-consent').onclick = () => {
          const idOk = overlay.querySelector('#ver-match-id').checked;
          const examOk = overlay.querySelector('#ver-match-exam').checked;
          if (!idOk || !examOk) {
            MedoraComponents.showToast('Please confirm both patient identity and examination scope checkboxes.', 'warning');
            return;
          }
          const staff = MedoraStore.getStaffProfile();
          const notes = overlay.querySelector('#ver-notes').value.trim();
          const nowStr = MedoraStore.nowTimeStr();

          c.consentStatus = 'Authorized';
          c.requestState = '';
          c.verificationHistory = c.verificationHistory || [];
          c.verificationHistory.unshift({
            time: nowStr,
            actor: `${staff.name} (${staff.staffId})`,
            action: `Verified signed consent document (${c.docName})${notes ? ': ' + notes : ''}`
          });

          const pat = (MedoraStore.getState().patients || []).find(p => p.id === c.patientId);
          if (pat && MedoraStore.getPatientConsentState(c.patientId).isAuthorized) {
            pat.consentStatus = 'Authorized';
          }

          MedoraStore.addAuditLog({
            category: 'User Activity',
            activity: 'Signed Consent Verified',
            recordId: c.id,
            module: 'Consent Management',
            details: `Verified existing signed ${c.consentType} (${c.docName}) for ${c.patientName}.`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Consent ${c.id} verified and marked Authorized.`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  // 4. Request Consent Modal (Pending Consent)
  function openRequestConsentModal(consentId) {
    const c = findConsent(consentId);
    if (!c) return;
    const esc = MedoraComponents.escapeHtml;

    MedoraComponents.openModal({
      title: `Request Patient Consent — ${c.id}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; font-size:12.5px; margin-bottom:14px;">
          <div><strong>Patient:</strong> ${esc(c.patientName)} (<span class="text-mono">${esc(c.patientId)} · ${esc(c.mrn)}</span>)</div>
          <div><strong>Imaging Examination:</strong> ${esc(c.examination)}</div>
        </div>
        <div class="form-group">
          <label class="form-label">Required Consent Type <span class="required">*</span></label>
          <select class="form-control" id="reqc-type">
            <option value="Imaging Examination Consent" ${c.consentType === 'Imaging Examination Consent' ? 'selected' : ''}>Imaging Examination Consent</option>
            <option value="Contrast Procedure Consent" ${c.consentType === 'Contrast Procedure Consent' ? 'selected' : ''}>Contrast Procedure Consent</option>
            <option value="General Treatment Consent" ${c.consentType === 'General Treatment Consent' ? 'selected' : ''}>General Treatment Consent</option>
            <option value="Patient Data Access Consent" ${c.consentType === 'Patient Data Access Consent' ? 'selected' : ''}>Patient Data Access Consent</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Reason for Request <span class="required">*</span></label>
          <textarea class="form-control" id="reqc-reason" rows="3" placeholder="Specify why patient consent is required prior to the examination..."></textarea>
          <div class="form-hint">Submitting updates request status to Consent Requested (simulated patient/reception notification). It does not authorize consent.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-reqc">Submit Consent Request</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-submit-reqc').onclick = () => {
          const reqType = overlay.querySelector('#reqc-type').value;
          const reason = overlay.querySelector('#reqc-reason').value.trim();
          if (!reason) {
            MedoraComponents.showToast('Please enter a reason for the consent request.', 'warning');
            return;
          }
          const staff = MedoraStore.getStaffProfile();
          const nowStr = MedoraStore.nowTimeStr();
          c.consentType = reqType;
          c.consentStatus = 'Consent Requested';
          c.requestState = 'Awaiting Patient Response';
          c.signedBy = 'Consent Requested — Awaiting Patient Signature';
          c.requestHistory = c.requestHistory || [];
          c.requestHistory.unshift({
            time: nowStr,
            actor: `${staff.name} (${staff.staffId})`,
            type: 'Consent Requested',
            reason
          });

          MedoraStore.addNotification({
            type: 'Patient Message',
            title: `Consent Request Sent (${c.id})`,
            message: `Requested ${reqType} from ${c.patientName} (${c.examination}).`,
            route: 'consent-management'
          });
          MedoraStore.addAuditLog({
            category: 'User Activity',
            activity: 'Consent Request Submitted',
            recordId: c.id,
            module: 'Consent Management',
            details: `Requested ${reqType} for ${c.patientName}: ${reason}`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Consent request sent for ${c.patientName}. Status updated to Consent Requested.`, 'info');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  // 5. Request Access Modal (Restricted)
  function openRequestAccessModal(consentId) {
    const consent = findConsent(consentId);
    ImagingWorkflow.requestClinicalAccess('', consent?.patientId);
  }

  function openRequestRenewalModal(consentId) {
    const c = findConsent(consentId);
    if (!c) return;
    const esc = MedoraComponents.escapeHtml;

    MedoraComponents.openModal({
      title: `Request Consent Renewal — ${c.id}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; font-size:12.5px; margin-bottom:14px; line-height:1.7;">
          <div><strong>Patient:</strong> ${esc(c.patientName)} (<span class="text-mono">${esc(c.mrn)}</span>)</div>
          <div><strong>Imaging Examination:</strong> ${esc(c.examination)}</div>
          <div><strong>Expired Consent Type:</strong> ${esc(c.consentType)}</div>
          <div><strong>Expired On:</strong> <span style="color:var(--critical); font-weight:600;">${esc(c.expiryDate)}</span></div>
        </div>
        <div class="form-group">
          <label class="form-label">Renewal Reason / Examination Context <span class="required">*</span></label>
          <textarea class="form-control" id="reqr-reason" rows="3" placeholder="e.g. Prior mammography consent expired on ${esc(c.expiryDate)}; renewal required prior to scheduled scan."></textarea>
          <div class="form-hint">Requesting renewal notifies the patient/front desk (simulated) and preserves the Expired restriction until renewed.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-reqr">Submit Renewal Request</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-submit-reqr').onclick = () => {
          const reason = overlay.querySelector('#reqr-reason').value.trim();
          if (!reason) {
            MedoraComponents.showToast('Please enter a reason for requesting consent renewal.', 'warning');
            return;
          }
          const staff = MedoraStore.getStaffProfile();
          const nowStr = MedoraStore.nowTimeStr();
          c.requestState = 'Renewal Requested';
          c.requestHistory = c.requestHistory || [];
          c.requestHistory.unshift({
            time: nowStr,
            actor: `${staff.name} (${staff.staffId})`,
            type: 'Renewal Requested',
            reason
          });

          MedoraStore.addNotification({
            type: 'Patient Message',
            title: `Consent Renewal Requested (${c.id})`,
            message: `Renewal requested for ${c.patientName} (${c.consentType}).`,
            route: 'consent-management'
          });
          MedoraStore.addAuditLog({
            category: 'User Activity',
            activity: 'Consent Renewal Requested',
            recordId: c.id,
            module: 'Consent Management',
            details: `Requested renewal of expired ${c.consentType} for ${c.patientName}: ${reason}`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Renewal request submitted for ${c.patientName}. Consent remains Expired until patient re-authorizes.`, 'info', 4200);
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  // 7. Top-Right "+ Request Consent / Additional Access" Modal (selectable Request Type)
  function openRequestModal() {
    const state = MedoraStore.getState();
    const patients = state.patients || [];
    const orders = state.imagingOrders || [];
    const esc = MedoraComponents.escapeHtml;

    MedoraComponents.openModal({
      title: 'Request Consent / Additional Access',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Request Type <span class="required">*</span></label>
          <select class="form-control" id="top-req-kind">
            <option value="Consent Request">Request New Consent</option>
            <option value="Renewal Request">Request Consent Renewal</option>
          </select>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="top-req-pat">
              ${patients.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Consent Category <span class="required">*</span></label>
            <select class="form-control" id="top-req-cat">
              <option value="Imaging Examination Consent">Imaging Examination Consent</option>
              <option value="Contrast Procedure Consent">Contrast Procedure Consent</option>
              <option value="Patient Data Access Consent">Patient Data Access Consent</option>
              <option value="General Treatment Consent">General Treatment Consent</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Imaging Examination <span class="required">*</span></label>
          <input type="text" class="form-control" id="top-req-exam" placeholder="Auto-populated from patient order or enter examination..." />
        </div>
        <div class="form-group">
          <label class="form-label">Reason / Clinical Justification <span class="required">*</span></label>
          <textarea class="form-control" id="top-req-reason" rows="3" placeholder="Specify clinical reason for consent or additional access request..."></textarea>
          <div class="form-hint">Creates a request entry and audit log record (simulated). Does not grant or override patient consent.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-top-submit-req">Submit Request</button>
      `,
      onRender: (overlay) => {
        const patSel = overlay.querySelector('#top-req-pat');
        const examInp = overlay.querySelector('#top-req-exam');
        const syncExam = () => {
          const ord = orders.find(o => o.patientId === patSel.value);
          examInp.value = ord ? ord.examination : 'Diagnostic Imaging Examination';
        };
        patSel.onchange = syncExam;
        syncExam();

        overlay.querySelector('#btn-top-submit-req').onclick = () => {
          const kind = overlay.querySelector('#top-req-kind').value;
          const pid = patSel.value;
          const cat = overlay.querySelector('#top-req-cat').value;
          const exam = examInp.value.trim();
          const reason = overlay.querySelector('#top-req-reason').value.trim();
          if (!exam || !reason) {
            MedoraComponents.showToast('Examination and justification reason are required.', 'warning');
            return;
          }

          const pat = patients.find(p => p.id === pid);
          const staff = MedoraStore.getStaffProfile();
          const nowStr = MedoraStore.nowTimeStr();

          if (kind === 'Additional Access Request' || kind === 'Renewal Request') {
            const targetStatus = kind === 'Additional Access Request' ? 'Restricted' : 'Expired';
            const existing = state.consentRecords.find(r => r.patientId === pid && r.consentStatus === targetStatus);
            if (existing) {
              existing.requestState = kind === 'Additional Access Request' ? 'Additional Access Requested' : 'Renewal Requested';
              existing.requestHistory = existing.requestHistory || [];
              existing.requestHistory.unshift({ time: nowStr, actor: `${staff.name} (${staff.staffId})`, type: kind, reason });
              MedoraStore.addAuditLog({ category: 'User Activity', activity: kind, recordId: existing.id, module: 'Consent Management', details: `${kind} for ${pat.name} (${exam}): ${reason}` });
              MedoraStore.saveState();
              MedoraComponents.closeModal();
              MedoraComponents.showToast(`${kind} recorded on ${existing.id}.`, 'success');
              render(document.getElementById('page-content'));
              return;
            }
          }

          const newId = 'CON-IMG-' + Math.floor(720 + Math.random() * 250);
          state.consentRecords.unshift({
            id: newId,
            patientId: pat.id,
            patientName: pat.name,
            mrn: pat.mrn,
            examination: exam,
            consentType: cat,
            consentStatus: kind === 'Additional Access Request' ? 'Restricted' : (kind === 'Renewal Request' ? 'Expired' : 'Consent Requested'),
            requestState: kind === 'Consent Request' ? 'Awaiting Patient Response' : `${kind} Submitted`,
            recordedDate: MedoraData.today,
            expiryDate: '—',
            signedBy: 'Awaiting Patient Response',
            scope: reason,
            docName: `Pending_${cat.replace(/\s+/g, '_')}_${pat.id}.pdf`,
            hasDocument: false,
            documentPermitted: false,
            verificationHistory: [],
            requestHistory: [{
              time: nowStr,
              actor: `${staff.name} (${staff.staffId})`,
              type: kind,
              reason
            }]
          });

          MedoraStore.addNotification({
            type: 'Patient Message',
            title: `${kind} (${newId})`,
            message: `${kind} submitted for ${pat.name} (${cat}).`,
            route: 'consent-management'
          });
          MedoraStore.addAuditLog({
            category: 'User Activity',
            activity: `${kind} Submitted`,
            recordId: newId,
            module: 'Consent Management',
            details: `${kind} for ${pat.name} (${exam}): ${reason}`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`${kind} (${newId}) submitted.`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  function findConsent(id) {
    return (MedoraStore.getState().consentRecords || []).find(r => r.id === id);
  }

  return {
    render,
    viewConsent,
    previewSignedDoc,
    openVerifyModal,
    openRequestConsentModal,
    openRequestAccessModal,
    openRequestRenewalModal,
    openRequestModal
  };
})();
