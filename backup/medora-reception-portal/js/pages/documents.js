/**
 * MEDORA RECEPTION PORTAL — DOCUMENT MANAGEMENT
 * Administrative documents repository: Referral letters, Identity proofs,
 * Insurance cards, Consent forms, and Registration slips.
 * Strictly prevents exposure of clinical notes, lab tests, or diagnostic imaging.
 */

window.MedoraDocumentsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const docs = store.getFacilityDocuments();

    const totalDocs = docs.length;
    const consents = docs.filter(d => d.type === 'Consent Form').length;
    const referrals = docs.filter(d => d.type === 'Referral Letter').length;

    let selectedCategory = 'All';
    let searchQuery = '';

    function getFilteredDocs() {
      return docs.filter(d => {
        const matchesCategory = selectedCategory === 'All' || d.type === selectedCategory;
        const matchesSearch = !searchQuery || 
          d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.patientName.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      });
    }

    function updateTable() {
      const filtered = getFilteredDocs();
      const tbody = document.getElementById('docs-table-tbody');
      if (tbody) {
        tbody.innerHTML = renderDocRows(filtered);
      }
    }

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Administrative Documents</h1>
          <p class="page-subtitle">Centralized archive for patient identification scans, referral letters, insurance cards and registration slips.</p>
        </div>
        <div class="page-header-actions" style="display:flex; gap:8px;">
          <a href="#patients?tab=scanning" class="btn btn-secondary">
            ${icons.get('scanning')} Legacy Record Scanning
          </a>
          <button class="btn btn-secondary" id="btn-print-reg-form">
            ${icons.get('printer')} Print Registration Forms
          </button>
          <button class="btn btn-primary" id="btn-upload-admin-doc">
            ${icons.get('paperclip')} Upload Document
          </button>
        </div>
      </div>

      <!-- Confidentiality Mask Notice -->
      <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:18px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
        ${icons.get('shieldCheck')}
        <span><strong>ADMINISTRATIVE DOCUMENT ARCHIVE:</strong> Only non-clinical administrative proofs (Identity, Insurance, Registration, and Consent) are stored here. Diagnostic imaging and confidential doctor progress notes are strictly sequestered in the Clinical EHR.</span>
      </div>

      <!-- Main Documents Table -->
      <div class="card">
        <div class="filter-bar">
          <div class="filter-left">
            <div class="search-box">
              ${icons.get('search')}
              <input type="text" class="form-control" id="doc-search-input" placeholder="Search by document name or patient..." />
            </div>

            <select class="select-filter" id="doc-category-filter">
              <option value="All">All Categories</option>
              <option value="Registration Form">Registration Form</option>
              <option value="Referral Letter">Referral Letter</option>
              <option value="Identity Proof">Identity Proof</option>
              <option value="Insurance Card">Insurance Card</option>
              <option value="Consent Form">Consent Form</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Document Name</th>
                <th>Patient</th>
                <th>Document Type</th>
                <th>Uploaded By</th>
                <th>Upload Date</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="docs-table-tbody">
              ${renderDocRows(docs)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderDocRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No administrative documents found matching criteria.</td></tr>`;
      }

      return records.map(d => {
        const patient = store.getState().patients.find(p => p.id === d.patientId);
        const consent = (store.getState().consentRecords || []).find(c => c.patientId === d.patientId);
        const isConsentRestricted = (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
                                    (consent && (consent.status === 'Restricted' || consent.privacyRestricted));
        const isRestrictedCategory = isConsentRestricted && (d.type === 'Referral Letter' || d.consentRestricted);

        return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              ${icons.get('fileText')}
              <span style="font-weight:600; color:var(--text-primary);">
                ${isRestrictedCategory ? `<span class="clinical-restricted-mask">${icons.get('lock')} [Restricted Document — Consent Masked]</span>` : d.name}
              </span>
            </div>
          </td>
          <td>
            <div style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(d.patientName, d.patientId, d.mrn)}</div>
            <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${d.patientId}</div>
          </td>
          <td>
            <span class="badge ${isRestrictedCategory ? 'badge-warning' : 'badge-neutral'}">
              ${isRestrictedCategory ? `<span class="badge-dot"></span>${d.type} (Restricted)` : d.type}
            </span>
          </td>
          <td style="font-size:12px; color:var(--text-secondary);">${d.uploadedBy}</td>
          <td style="font-size:12px;">${d.uploadDate}</td>
          <td>
            <span class="badge ${isRestrictedCategory ? 'badge-warning' : 'badge-success'}">${isRestrictedCategory ? 'Masked' : d.status}</span>
          </td>
          <td style="text-align:right;">
            <div class="table-actions" style="justify-content:flex-end;">
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDocumentModal('${d.id}')">
                ${icons.get('eye')} Preview
              </button>
              <button class="btn btn-icon-only" onclick="MedoraActions.downloadDocumentAction('${d.id}')" title="Download Document">
                ${icons.get('download')}
              </button>
              <button class="btn btn-icon-only" onclick="MedoraActions.printDocumentAction('${d.id}')" title="Print Document">
                ${icons.get('printer')}
              </button>
            </div>
          </td>
        </tr>
      `;
      }).join('');
    }

    const searchInput = document.getElementById('doc-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        updateTable();
      };
    }

    const catFilter = document.getElementById('doc-category-filter');
    if (catFilter) {
      catFilter.onchange = (e) => {
        selectedCategory = e.target.value;
        updateTable();
      };
    }

    const printRegBtn = document.getElementById('btn-print-reg-form');
    if (printRegBtn) {
      printRegBtn.onclick = () => window.MedoraActions.openPrintRegistrationFormModal();
    }

    const uploadBtn = document.getElementById('btn-upload-admin-doc');
    if (uploadBtn) {
      uploadBtn.onclick = () => window.MedoraActions.openUploadDocModal();
    }
  }

  return { render };
})();
