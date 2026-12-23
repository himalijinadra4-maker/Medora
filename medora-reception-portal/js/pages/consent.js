/**
 * MEDORA RECEPTION PORTAL — CONSENT MANAGEMENT
 * Summary cards: Verified Consent, Pending Consent, Missing Documents, Attention Required.
 * Table with Patient, Consent Type, Consent Status, Dates, Reference, Actions.
 * Upload Consent Form modal, Request Missing Consent, Print Consent Form.
 */

window.MedoraConsentPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const consents = store.getFacilityConsentRecords();

    const verified = consents.filter(c => c.status.includes('Verified')).length;
    const pending = consents.filter(c => c.status.includes('Pending')).length;
    const missing = consents.filter(c => c.status.includes('Missing') || c.status.includes('Attention') || c.status.includes('Expired')).length;

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Consent Management</h1>
          <p class="page-subtitle">Track general treatment consent, telehealth authorization and missing patient documentation.</p>
        </div>
        <div class="page-header-actions" style="display:flex; gap:8px;">
          <button class="btn btn-secondary" id="btn-upload-consent">
            ${icons.get('paperclip')} Upload Paper Form
          </button>
          <button class="btn btn-primary" id="btn-send-consent-link-hub">
            ${icons.get('messages')} Send Consent Link
          </button>
        </div>
      </div>

      <!-- Table Card -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            ${icons.get('consent')}
            <span>Institutional Patient Consent Register</span>
          </div>
          <span style="font-size:12px; color:var(--text-secondary);">
            Respects active consent privacy restrictions across all portals
          </span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Consent Type</th>
                <th>Consent Status</th>
                <th>Date Requested</th>
                <th>Date Received</th>
                <th>Document Reference</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${renderConsentRows(consents)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderConsentRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No consent records found.</td></tr>`;
      }

      return records.map(c => {
        const isRestricted = Boolean(c.privacyRestricted || c.consentRestricted || c.status === 'Restricted' || c.consentStatus === 'Restricted');
        const isVerified = (c.status || '').includes('Verified');
        const isMissing = (c.status || '').includes('Missing');

        let statusBadge = `<span class="badge badge-warning">${c.status || 'Pending'}</span>`;
        if (isRestricted) {
          statusBadge = `<span class="badge badge-warning"><span class="badge-dot"></span>Consent Restricted</span>`;
        } else if (isVerified) {
          statusBadge = `<span class="badge badge-success"><span class="badge-dot"></span>Verified</span>`;
        } else if (isMissing) {
          statusBadge = `<span class="badge badge-critical"><span class="badge-dot"></span>Missing Form</span>`;
        }

        return `
          <tr>
            <td style="font-weight:600;">
              ${components.renderPatientNameLink(c.patientName || 'Patient Record', c.patientId, c.mrn)}
              ${isRestricted ? `<span class="badge badge-warning" style="font-size:10px; margin-left:6px;"><span class="badge-dot"></span>Consent Protected</span>` : ''}
            </td>
            <td>${c.consentType || c.type || 'General Medical Consent'}</td>
            <td>${statusBadge}</td>
            <td style="font-size:12px;">${c.dateRequested || c.signedDate || '2026-11-20'}</td>
            <td style="font-size:12px;">${c.dateReceived || (c.status && c.status.includes('Pending') ? 'Pending' : (c.signedDate || '2026-11-20'))}</td>
            <td class="text-mono" style="font-size:11.5px; color:#555555;">
              ${isRestricted ? '[Restricted Document Reference]' : (c.documentRef || c.docRef || (c.status && c.status.includes('Pending') ? 'Awaiting Signature' : 'DOC-CNS.pdf'))}
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end;">
                ${isMissing ? `
                  <button class="btn btn-primary btn-sm" onclick="MedoraActions.openRequestMissingConsentModal('${c.id}')">
                    Request Form
                  </button>
                ` : `
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openUploadConsentModal('${c.id}')">
                    Update Form
                  </button>
                `}
                <button class="btn btn-icon-only" onclick="MedoraActions.printConsentForm('${c.id}')" title="Print Consent Form">
                  ${icons.get('printer')}
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    const uploadBtn = document.getElementById('btn-upload-consent');
    if (uploadBtn) {
      uploadBtn.onclick = () => window.MedoraActions.openUploadConsentModal();
    }
    const sendLinkBtn = document.getElementById('btn-send-consent-link-hub');
    if (sendLinkBtn && window.MedoraConsentManagementPage && window.MedoraConsentManagementPage.openSendConsentLinkModal) {
      sendLinkBtn.onclick = () => window.MedoraConsentManagementPage.openSendConsentLinkModal();
    }
  }

  return { render };
})();
