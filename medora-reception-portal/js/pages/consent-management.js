/**
 * MEDORA RECEPTION PORTAL — CONSENT MANAGEMENT MODULE (REC-P1-025)
 * Dedicated administrative coordination desk for patient treatment authorizations, electronic signatures, missing consent requests and document verification.
 */

window.MedoraConsentManagementPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let currentTab = 'all'; // 'all', 'pending', 'accepted', 'declined', 'expired', 'revoked'
  let searchQuery = '';
  let consentTypeFilter = 'all';
  let statusFilter = 'all';

  function getCanonicalStatus(c) {
    const raw = (c.consentStatus || c.status || 'Pending Acceptance').trim();
    if (raw === 'Accepted' || raw === 'Verified' || raw === 'Verified Valid') return 'Accepted';
    if (raw === 'Pending Acceptance' || raw === 'Pending Signature' || raw === 'Pending') return 'Pending Acceptance';
    if (raw === 'Declined' || raw === 'Rejected') return 'Declined';
    if (raw === 'Expired') return 'Expired';
    if (raw === 'Revoked') return 'Revoked';
    if (raw === 'Restricted') return 'Restricted';
    if (raw === 'Missing') return 'Pending Acceptance';
    return raw;
  }

  function render(container, tabParam = null, params = {}) {
    if (tabParam) {
      currentTab = tabParam;
    }

    const store = window.MedoraStore;
    const allConsents = store.getConsentRecords ? store.getConsentRecords() : [];

    const pendingCount = allConsents.filter(c => getCanonicalStatus(c) === 'Pending Acceptance').length;
    const acceptedCount = allConsents.filter(c => getCanonicalStatus(c) === 'Accepted').length;
    const declinedCount = allConsents.filter(c => getCanonicalStatus(c) === 'Declined').length;
    const expiredRevokedCount = allConsents.filter(c => ['Expired', 'Revoked'].includes(getCanonicalStatus(c))).length;

    // Filter logic
    let filtered = allConsents.filter(c => {
      const cStatus = getCanonicalStatus(c);

      // Tab filter
      if (currentTab === 'pending' && cStatus !== 'Pending Acceptance') return false;
      if ((currentTab === 'accepted' || currentTab === 'verified') && cStatus !== 'Accepted') return false;
      if (currentTab === 'declined' && cStatus !== 'Declined') return false;
      if ((currentTab === 'expired' || currentTab === 'rejected') && !['Expired', 'Revoked', 'Declined'].includes(cStatus)) return false;

      // Consent Type filter
      if (consentTypeFilter !== 'all' && !(c.consentType || c.type || '').toLowerCase().includes(consentTypeFilter.toLowerCase())) return false;

      // Status filter
      if (statusFilter !== 'all' && cStatus !== statusFilter) return false;

      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = (c.patientName || '').toLowerCase().includes(q);
        const matchesId = (c.patientId || '').toLowerCase().includes(q);
        const matchesMrn = (c.mrn || '').toLowerCase().includes(q);
        const matchesType = (c.consentType || c.type || '').toLowerCase().includes(q);
        const matchesService = (c.consentPurpose || c.relatedService || '').toLowerCase().includes(q);
        const matchesConsentId = (c.requestRef || c.id || '').toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesMrn && !matchesType && !matchesService && !matchesConsentId) return false;
      }
      return true;
    });

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 18px; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size:22px; font-weight:600; color:var(--text-primary); margin:0;">Consent Management</h1>
          <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">
            Send digital consent links to patients via SMS or Email and track consent acceptance status at St. Jude Medical Center.
          </div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-secondary" id="btn-top-upload-consent" title="Optional legacy paper consent upload">
            ${icons.get('paperclip')} Upload Paper Form (Optional)
          </button>
          <button class="btn btn-primary" id="btn-top-send-consent-link">
            ${icons.get('messages')} Send Consent Link
          </button>
        </div>
      </div>

      <!-- Governance Notice -->
      <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; margin-bottom:16px; font-size:12px; color:#333333;">
        <strong>Digital Consent Governance (Prototype Simulation):</strong> Receptionists send consent links directly to the patient's verified SMS or Email. Consent starts as <strong>Pending Acceptance</strong> and cannot be accepted by staff on the patient's behalf. Emergency registration and care are never blocked by pending consent. <em>Actual SMS/email delivery, secure link tokens, and cross-facility consent rules require backend integration and client confirmation.</em>
      </div>

      <!-- Navigation Tabs -->
      <div class="tabs-header" id="consent-management-tabs" style="margin-bottom:18px;">
        <button class="tab-btn ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
          All Consent Requests <span class="tab-count">${allConsents.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pending' ? 'active' : ''}" data-tab="pending">
          Pending Acceptance <span class="tab-count">${pendingCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'accepted' || currentTab === 'verified' ? 'active' : ''}" data-tab="accepted">
          Accepted <span class="tab-count" style="background:var(--mint-bg); color:var(--mint-text);">${acceptedCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'declined' ? 'active' : ''}" data-tab="declined">
          Declined <span class="tab-count">${declinedCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'expired' || currentTab === 'rejected' ? 'active' : ''}" data-tab="expired">
          Expired / Revoked <span class="tab-count">${expiredRevokedCount}</span>
        </button>
      </div>

      <!-- Search & Filters Toolbar -->
      <div class="card" style="margin-bottom:18px; padding:14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:300px; flex-wrap:wrap;">
            <div style="position:relative; width:100%; max-width:320px;">
              <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
                ${icons.get('search')}
              </span>
              <input type="text" class="form-control" id="consent-search-input" 
                     placeholder="Search patient, MRN, ref (CSL-...) or scope..." 
                     value="${searchQuery}" style="padding-left:36px; height:36px;" />
            </div>

            <select class="form-control" id="consent-type-filter" style="width:200px; height:36px;">
              <option value="all" ${consentTypeFilter === 'all' ? 'selected' : ''}>All Consent Types</option>
              <option value="General" ${consentTypeFilter === 'General' ? 'selected' : ''}>General Treatment Consent</option>
              <option value="Procedure" ${consentTypeFilter === 'Procedure' ? 'selected' : ''}>Procedure Consent</option>
              <option value="Teleconsultation" ${consentTypeFilter === 'Teleconsultation' ? 'selected' : ''}>Teleconsultation Consent</option>
              <option value="Data" ${consentTypeFilter === 'Data' ? 'selected' : ''}>Data Access / Coordination</option>
              <option value="Guardian" ${consentTypeFilter === 'Guardian' ? 'selected' : ''}>Guardian Consent</option>
              <option value="Admission" ${consentTypeFilter === 'Admission' ? 'selected' : ''}>Admission Consent</option>
            </select>

            <select class="form-control" id="consent-status-filter" style="width:180px; height:36px;">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="Pending Acceptance" ${statusFilter === 'Pending Acceptance' ? 'selected' : ''}>Pending Acceptance</option>
              <option value="Accepted" ${statusFilter === 'Accepted' ? 'selected' : ''}>Accepted</option>
              <option value="Declined" ${statusFilter === 'Declined' ? 'selected' : ''}>Declined</option>
              <option value="Expired" ${statusFilter === 'Expired' ? 'selected' : ''}>Expired</option>
              <option value="Revoked" ${statusFilter === 'Revoked' ? 'selected' : ''}>Revoked</option>
            </select>
          </div>

          <div style="font-size:12px; color:var(--text-secondary);">
            Showing <strong>${filtered.length}</strong> consent requests
          </div>
        </div>
      </div>

      <!-- Table Area -->
      <div id="consent-table-container">
        ${renderConsentsTable(filtered)}
      </div>
    `;

    attachListeners(container);
  }

  function renderConsentsTable(consents) {
    if (consents.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Matching Consent Records</div>
          <div style="font-size: 12px;">Adjust your filters or click <strong>Send Consent Link</strong> to dispatch a new digital consent request.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Request Ref</th>
                <th>Patient</th>
                <th>Consent Type & Scope</th>
                <th>Delivery Method</th>
                <th>Sent Date & Time</th>
                <th>Acceptance Date & Time</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${consents.map(c => {
                const isRestricted = Boolean(c.privacyRestricted || c.consentRestricted || c.consentStatus === 'Restricted' || c.status === 'Restricted');
                const cStatus = getCanonicalStatus(c);

                let statusBadge = `<span class="badge badge-neutral">${cStatus}</span>`;
                if (isRestricted) {
                  statusBadge = `<span class="badge badge-warning"><span class="badge-dot"></span>Consent Restricted</span>`;
                } else if (cStatus === 'Accepted') {
                  statusBadge = `<span class="badge badge-success"><span class="badge-dot"></span>Accepted</span>`;
                } else if (cStatus === 'Pending Acceptance') {
                  statusBadge = `<span class="badge badge-warning"><span class="badge-dot"></span>Pending Acceptance</span>`;
                } else if (cStatus === 'Declined') {
                  statusBadge = `<span class="badge badge-critical"><span class="badge-dot"></span>Declined</span>`;
                } else if (cStatus === 'Expired') {
                  statusBadge = `<span class="badge badge-critical">Expired</span>`;
                } else if (cStatus === 'Revoked') {
                  statusBadge = `<span class="badge badge-neutral">Revoked</span>`;
                }

                const scopeText = isRestricted
                  ? `<span class="clinical-restricted-mask">${icons.get('lock')} [Restricted Scope]</span>`
                  : `${c.relevantFacility || 'St. Jude Medical Center'} · ${(Array.isArray(c.permittedCategories) && c.permittedCategories.length) ? c.permittedCategories.slice(0, 2).join(', ') + (c.permittedCategories.length > 2 ? ` +${c.permittedCategories.length - 2}` : '') : (c.relatedService || 'Facility Care')}`;

                const canResend = !isRestricted && (cStatus === 'Pending Acceptance' || cStatus === 'Expired');

                return `
                  <tr>
                    <td>
                      <strong class="text-mono">${c.requestRef || c.id}</strong>
                      ${c.resendCount > 0 ? `<div style="font-size:10.5px; color:var(--text-secondary);">Resent ×${c.resendCount}</div>` : ''}
                    </td>
                    <td>
                      <div style="display:flex; align-items:center; gap:8px;">
                        ${components.renderAvatar(c.patientName, 26)}
                        <div>
                          <div style="font-weight:600; color:var(--text-primary);">${components.renderPatientNameLink(c.patientName, c.patientId, c.mrn)}</div>
                          <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${c.mrn || c.patientId}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style="font-weight:600; font-size:12.5px;">${c.consentType || c.type}</div>
                      <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">${scopeText}</div>
                    </td>
                    <td style="font-size:12px;">
                      <span class="badge badge-neutral">${c.deliveryMethod || 'Digital Link'}</span>
                      ${c.recipientContact ? `<div style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">${c.recipientContact}</div>` : ''}
                    </td>
                    <td style="font-size:11.5px; color:var(--text-secondary); white-space:nowrap;">${c.sentAt || c.dateRequested || 'Recorded'}</td>
                    <td style="font-size:11.5px; color:var(--text-primary); white-space:nowrap;">
                      ${c.acceptedAt ? `<strong>${c.acceptedAt}</strong>` : (cStatus === 'Accepted' ? (c.signedDate || 'Accepted') : '<span style="color:var(--text-muted);">—</span>')}
                    </td>
                    <td>${statusBadge}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <div style="display:inline-flex; gap:6px; align-items:center;">
                        <button class="btn btn-secondary btn-sm" onclick="window.MedoraConsentManagementPage.openViewConsentModal('${c.id}')" title="View Consent Details">
                          View
                        </button>
                        ${canResend ? `
                          <button class="btn btn-primary btn-sm" onclick="window.MedoraConsentManagementPage.handleResendConsentLink('${c.id}')" title="Resend Digital Consent Link">
                            Resend Link
                          </button>
                        ` : ''}
                        <button class="btn btn-icon-only" onclick="window.MedoraConsentManagementPage.handlePrintConsent('${c.id}')" title="Print Consent Record">
                          ${icons.get('printer')}
                        </button>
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

  function attachListeners(container) {
    // Tabs
    container.querySelectorAll('#consent-management-tabs .tab-btn').forEach(btn => {
      btn.onclick = (e) => {
        currentTab = e.currentTarget.getAttribute('data-tab');
        render(container);
      };
    });

    // Search input
    const searchInput = container.querySelector('#consent-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        render(container);
        const inp = container.querySelector('#consent-search-input');
        if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
      };
    }

    // Type filter
    const typeSelect = container.querySelector('#consent-type-filter');
    if (typeSelect) {
      typeSelect.onchange = (e) => {
        consentTypeFilter = e.target.value;
        render(container);
      };
    }

    // Status filter
    const statSelect = container.querySelector('#consent-status-filter');
    if (statSelect) {
      statSelect.onchange = (e) => {
        statusFilter = e.target.value;
        render(container);
      };
    }

    // Send Consent Link button
    const sendLinkBtn = container.querySelector('#btn-top-send-consent-link');
    if (sendLinkBtn) {
      sendLinkBtn.onclick = () => openSendConsentLinkModal();
    }

    // Top optional upload button
    const topUploadBtn = container.querySelector('#btn-top-upload-consent');
    if (topUploadBtn) {
      topUploadBtn.onclick = () => {
        openUploadConsentModal();
      };
    }
  }

  function openSendConsentLinkModal(prePatientId = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const initialPatient = patients.find(p => p.id === prePatientId) || patients[0];

    components.showModal({
      title: 'Send Digital Consent Link (Simulated)',
      bodyHtml: `
        <form id="send-consent-link-form" style="display:flex; flex-direction:column; gap:13px;">
          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:6px; padding:10px 12px; font-size:12px; color:#1E40AF;">
            <strong>Patient-Driven Digital Acceptance:</strong> The patient receives a secure link via SMS or Email to review and accept consent directly. Status starts as <strong>Pending Acceptance</strong> — receptionists cannot accept consent on behalf of the patient.
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="dcl-patient" required>
              ${patients.map(p => `
                <option value="${p.id}" data-phone="${p.phone || ''}" data-email="${p.email || ''}" data-temp="${p.isTemporary ? '1' : '0'}" ${initialPatient && initialPatient.id === p.id ? 'selected' : ''}>
                  ${p.name} (${p.hospitalPatientId || p.mrn}) ${p.isTemporary ? '[Temporary Emergency]' : ''}
                </option>
              `).join('')}
            </select>
            <div id="dcl-temp-note" style="display:${initialPatient && initialPatient.isTemporary ? 'block' : 'none'}; font-size:11.5px; color:#B45309; margin-top:4px;">
              Emergency Note: Emergency care is NEVER blocked if this patient cannot complete digital consent right now.
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Consent Type <span class="required">*</span></label>
              <select class="form-control" id="dcl-type" required>
                <option value="General Healthcare Treatment Consent">General Healthcare Treatment Consent</option>
                <option value="Procedure Consent">Procedure Consent</option>
                <option value="Admission & Inpatient Consent">Admission & Inpatient Consent</option>
                <option value="Teleconsultation Consent">Teleconsultation Consent</option>
                <option value="Facility Care Coordination Consent">Facility Care Coordination Consent</option>
                <option value="Guardian Representation Consent">Guardian Representation Consent</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Relevant Facility (Assigned)</label>
              <input type="text" class="form-control" id="dcl-facility" value="St. Jude Medical Center" readonly style="background:#F5F5F5;" />
              <div class="form-hint">Scoped to assigned facility. Cross-facility sharing pending client confirmation.</div>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Consent Purpose <span class="required">*</span></label>
            <input type="text" class="form-control" id="dcl-purpose" required value="Outpatient consultation, treatment authorization and facility care coordination" placeholder="Describe the specific purpose of this consent request..." />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Permitted Information Categories (Consent Scope)</label>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" class="dcl-cat-chk" value="Demographics & Contact" checked /> Demographics & Contact Info
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" class="dcl-cat-chk" value="Appointment & Visit Coordination" checked /> Appointment & Visit Coordination
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" class="dcl-cat-chk" value="Billing & Administrative" checked /> Billing & Administrative Records
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" class="dcl-cat-chk" value="Lab & Imaging Administrative Tracking" /> Lab & Imaging Scheduling
              </label>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Delivery Method <span class="required">*</span></label>
              <select class="form-control" id="dcl-method" required>
                <option value="SMS">SMS (Mobile Text Link)</option>
                <option value="Email">Email (Secure Consent Link)</option>
                <option value="SMS & Email">SMS & Email</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient Verified Contact <span class="required">*</span></label>
              <input type="text" class="form-control" id="dcl-contact" required value="${initialPatient ? (initialPatient.phone || initialPatient.email || '') : ''}" placeholder="Verified phone number or email" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-dispatch-consent-link">
          ${icons.get('messages')} Send Consent Link
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const patSel = document.getElementById('dcl-patient');
    const methodSel = document.getElementById('dcl-method');
    const contactInp = document.getElementById('dcl-contact');
    const tempNote = document.getElementById('dcl-temp-note');

    function syncContact() {
      const opt = patSel.options[patSel.selectedIndex];
      if (!opt) return;
      const phone = opt.getAttribute('data-phone') || '';
      const email = opt.getAttribute('data-email') || '';
      const isTemp = opt.getAttribute('data-temp') === '1';
      if (tempNote) tempNote.style.display = isTemp ? 'block' : 'none';
      if (methodSel.value === 'Email') {
        contactInp.value = (email && email !== 'N/A') ? email : phone;
      } else if (methodSel.value === 'SMS & Email') {
        contactInp.value = [phone, (email && email !== 'N/A') ? email : ''].filter(Boolean).join(' / ');
      } else {
        contactInp.value = phone;
      }
    }

    if (patSel) patSel.onchange = syncContact;
    if (methodSel) methodSel.onchange = syncContact;

    document.getElementById('btn-dispatch-consent-link').onclick = () => {
      const form = document.getElementById('send-consent-link-form');
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const categories = Array.from(document.querySelectorAll('.dcl-cat-chk:checked')).map(cb => cb.value);
      const rec = store.sendDigitalConsentLink({
        patientId: patSel.value,
        consentType: document.getElementById('dcl-type').value,
        consentPurpose: document.getElementById('dcl-purpose').value.trim(),
        permittedCategories: categories,
        deliveryMethod: methodSel.value,
        recipientContact: contactInp.value.trim()
      });

      components.closeModal();
      components.showToast(`Digital Consent Link ${rec.requestRef} sent via ${rec.deliveryMethod} (Status: Pending Acceptance).`, 'success');
      currentTab = 'pending';
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
    };
  }

  function handleResendConsentLink(consentId) {
    const store = window.MedoraStore;
    const res = store.resendDigitalConsentLink(consentId);
    if (!res) return;
    if (res.blocked) {
      components.showToast(res.reason, 'warning');
      return;
    }
    components.showToast(`Consent link ${res.record.requestRef || res.record.id} resent via ${res.record.deliveryMethod || 'SMS'} (Pending Acceptance).`, 'success');
    if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
  }

  function openViewConsentModal(consentId) {
    const store = window.MedoraStore;
    const consents = store.getConsentRecords();
    const c = consents.find(item => item.id === consentId);
    if (!c) return;

    const isRestricted = Boolean(c.privacyRestricted || c.consentRestricted || c.consentStatus === 'Restricted' || c.status === 'Restricted');

    components.showModal({
      title: `Consent Authorization — ${c.id}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:10px; border-bottom:1px solid var(--border-light);">
            <div>
              <div style="font-size:16px; font-weight:700;">${c.consentType || c.type}</div>
              <div style="font-size:12px; color:var(--text-secondary);">
                Related Service: ${isRestricted
                  ? `<span class="clinical-restricted-mask" style="font-weight:600; color:var(--text-muted); background:#F3F4F6; padding:2px 6px; border-radius:4px;">${icons.get('lock')} [Restricted Service Category — Consent Masked]</span>`
                  : `<strong>${c.relatedService || 'General Healthcare Service'}</strong>`
                }
              </div>
            </div>
            <span class="badge ${isRestricted ? 'badge-warning' : (c.consentStatus === 'Verified' || c.status === 'Verified Valid' ? 'badge-mint' : 'badge-warning')}">
              ${isRestricted ? '<span class="badge-dot"></span>Consent Restricted' : (c.consentStatus || c.status)}
            </span>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
            <div>
              <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Patient Name</div>
              <div style="font-size:13.5px; font-weight:600; display:flex; align-items:center; gap:6px;">
                ${c.patientName}
                ${isRestricted ? `<span class="badge badge-warning" style="font-size:10px;"><span class="badge-dot"></span>Consent Protected</span>` : ''}
              </div>
              <div style="font-size:11.5px; color:var(--text-secondary);">${c.mrn || c.patientId}</div>
            </div>
            <div>
              <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Facility & Witness</div>
              <div style="font-size:13px; font-weight:500;">St. Jude Medical Center</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">${c.witness || 'Front Desk Staff'}</div>
            </div>
            <div>
              <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Sent Date & Time / Delivery</div>
              <div style="font-size:12px;">${c.sentAt || c.dateRequested || 'Recorded'} · <strong>${c.deliveryMethod || 'Digital Link'}</strong> (${c.recipientContact || 'On File'})</div>
            </div>
            <div>
              <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Acceptance Date & Time</div>
              <div style="font-size:12px;">${c.acceptedAt || (getCanonicalStatus(c) === 'Accepted' ? c.signedDate : 'Awaiting Patient Action')}</div>
            </div>
          </div>

          <div>
            <div style="font-size:12px; font-weight:600; margin-bottom:4px;">Consent Scope & Permitted Categories</div>
            <div style="padding:8px 12px; border:1px solid var(--border-color); border-radius:6px; background:#fff; font-size:12px;">
              <div><strong>Facility:</strong> ${c.relevantFacility || 'St. Jude Medical Center'}</div>
              <div style="margin-top:4px;"><strong>Categories:</strong> ${isRestricted ? '[Restricted Scope — Consent Masked]' : ((Array.isArray(c.permittedCategories) && c.permittedCategories.length) ? c.permittedCategories.join(', ') : (c.relatedService || 'General Outpatient Treatment'))}</div>
              ${c.simulatedLinkUrl ? `<div style="margin-top:4px; font-family:monospace; font-size:11px; color:var(--text-secondary);">Simulated Link: ${c.simulatedLinkUrl}</div>` : ''}
            </div>
          </div>

          ${isRestricted ? `
            <div style="padding:10px 12px; background:#FEF3C7; color:#92400E; border:1px solid #FCD34D; border-radius:6px; font-size:12px;">
              <strong>Active Consent Restriction:</strong> Sensitive service category and clinical diagnostic parameters are masked in accordance with active patient consent preferences and Ghana Data Protection compliance. Front desk operations proceed normally without exposing restricted clinical records.
            </div>
          ` : `
            <div style="padding:10px 12px; background:var(--mint-bg); color:var(--mint-text); border-radius:6px; font-size:12px;">
              <strong>Confidentiality Notice:</strong> Patient data-sharing permissions and clinical restrictions are managed in compliance with the Ghana Data Protection Act. Reception staff must not approve or waive restrictions on behalf of the patient.
            </div>
          `}
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraConsentManagementPage.handlePrintConsent('${c.id}')">${icons.get('printer')} Print Consent Authorization</button>
      `
    });
  }

  function openUploadConsentModal(consentId = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const consents = store.getConsentRecords();
    const c = consentId ? consents.find(item => item.id === consentId) : null;

    components.showModal({
      title: 'Upload Signed Consent Form',
      bodyHtml: `
        <form id="upload-consent-form" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="uc-patient" required ${c ? 'disabled' : ''}>
              ${patients.map(p => `
                <option value="${p.id}" ${c && (c.patientId === p.id || c.patientName === p.name) ? 'selected' : ''}>
                  ${p.name} (${p.mrn || p.id}) · Phone: ${p.phone}
                </option>
              `).join('')}
            </select>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Consent Type <span class="required">*</span></label>
              <select class="form-control" id="uc-type" required>
                <option value="General Treatment Consent" ${c && (c.consentType || '').includes('General') ? 'selected' : ''}>General Treatment Consent</option>
                <option value="Procedure Consent" ${c && (c.consentType || '').includes('Procedure') ? 'selected' : ''}>Procedure Consent</option>
                <option value="Teleconsultation Consent" ${c && (c.consentType || '').includes('Tele') ? 'selected' : ''}>Teleconsultation Consent</option>
                <option value="Patient Data Sharing Consent" ${c && (c.consentType || '').includes('Sharing') ? 'selected' : ''}>Patient Data Sharing Consent</option>
                <option value="Guardian Consent" ${c && (c.consentType || '').includes('Guardian') ? 'selected' : ''}>Guardian Consent</option>
                <option value="Admission Consent" ${c && (c.consentType || '').includes('Admission') ? 'selected' : ''}>Admission Consent</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Related Appointment or Service</label>
              <input type="text" class="form-control" id="uc-service" 
                     placeholder="e.g. Orthopedic Surgery, Routine Intake, ICU..." 
                     value="${c ? (c.relatedService || '') : 'General Healthcare Intake'}" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Signed Consent Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="uc-date" required value="${new Date().toISOString().split('T')[0]}" />
            </div>

            <div class="form-group">
              <label class="form-label">Guardian Information (If Minor / Incapacitated)</label>
              <input type="text" class="form-control" id="uc-guardian" placeholder="Guardian Name & Relationship (optional)" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Upload Signed Consent Document (PDF / Scan) <span class="required">*</span></label>
            <div style="border: 2px dashed var(--border-color); border-radius: 6px; padding: 16px; text-align: center; background: #FAFBFB; cursor: pointer;" onclick="document.getElementById('uc-file-hidden').click()">
              <input type="file" id="uc-file-hidden" style="display:none;" onchange="document.getElementById('uc-file-name').textContent = this.files[0] ? this.files[0].name : 'Consent_Form_Signed.pdf'" />
              <div style="color:var(--text-secondary); margin-bottom:4px;">${icons.get('documents')}</div>
              <div style="font-weight:600; font-size:12.5px;">Click to Browse or Drop Signed Consent Document</div>
              <div style="font-size:11px; color:var(--text-muted); margin-top:2px;" id="uc-file-name">Selected: Signed_Patient_Consent_Slip.pdf</div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Additional Verification Notes</label>
            <textarea class="form-control" id="uc-notes" rows="2" placeholder="Witnessed by reception desk, verified physical Ghana Card identity match..."></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-consent-form">Save Consent Form</button>
      `
    });

    const saveBtn = document.getElementById('btn-save-consent-form');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const patientId = c ? c.patientId : document.getElementById('uc-patient').value;
        const patient = patients.find(p => p.id === patientId) || (c ? { id: c.patientId, name: c.patientName, mrn: c.mrn } : patients[0]);
        const consentType = document.getElementById('uc-type').value;
        const service = document.getElementById('uc-service').value.trim();
        const signedDate = document.getElementById('uc-date').value;
        const guardianInfo = document.getElementById('uc-guardian').value.trim();
        const notes = document.getElementById('uc-notes').value.trim();

        store.uploadConsentForm({
          patientId: patient.id,
          patientName: patient.name,
          mrn: patient.mrn,
          consentType,
          relatedService: service,
          signedDate,
          guardianInfo,
          notes
        });

        components.closeModal();
        components.showToast(`Consent form uploaded and verified for ${patient.name}.`, 'success');
        currentTab = 'verified';
        const container = document.getElementById('main-content');
        if (container) render(container);
      };
    }
  }

  function openRequestConsentModal(consentId) {
    const store = window.MedoraStore;
    const consents = store.getConsentRecords();
    const c = consents.find(item => item.id === consentId);
    if (!c) return;

    components.showModal({
      title: 'Request Missing Consent Authorization',
      bodyHtml: `
        <form id="request-consent-form" style="display:flex; flex-direction:column; gap:14px;">
          <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
            <div style="font-weight:600; font-size:13.5px;">${c.patientName} (${c.mrn || c.patientId})</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
              Required Consent: <strong>${c.consentType || c.type}</strong>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Required Consent Type <span class="required">*</span></label>
            <input type="text" class="form-control" id="req-c-type" readonly value="${c.consentType || c.type}" />
          </div>

          <div class="form-group">
            <label class="form-label">Request Reason & Clinical Context <span class="required">*</span></label>
            <input type="text" class="form-control" id="req-c-reason" required 
                   placeholder="e.g. Required before scheduled consultation or surgical procedure..." 
                   value="${c.relatedService || 'Mandatory pre-service treatment authorization'}" />
          </div>

          <div class="form-group">
            <label class="form-label">Communication Method <span class="required">*</span></label>
            <select class="form-control" id="req-c-method" required>
              <option value="SMS Notification">SMS Notification to Registered Mobile</option>
              <option value="WhatsApp Clinical Link">WhatsApp Interactive Signature Link</option>
              <option value="Email Authorization Slip">Email Authorization Slip</option>
              <option value="Patient Portal Dispatch">MEDORA Patient Portal Portal Dispatch</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Additional Message to Patient / Guardian</label>
            <textarea class="form-control" id="req-c-message" rows="3">Dear ${c.patientName}, please review and electronically authorize your pending ${c.consentType || c.type} prior to your upcoming healthcare encounter at St. Jude Medical Center.</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-send-consent-req">Send Request &rarr;</button>
      `
    });

    const sendBtn = document.getElementById('btn-send-consent-req');
    if (sendBtn) {
      sendBtn.onclick = () => {
        const consentType = document.getElementById('req-c-type').value;
        const reason = document.getElementById('req-c-reason').value.trim();
        const method = document.getElementById('req-c-method').value;
        const message = document.getElementById('req-c-message').value.trim();

        store.requestMissingConsent(c.patientId, consentType, reason, method, message);

        components.closeModal();
        components.showToast(`Consent authorization request dispatched via ${method} to ${c.patientName}.`, 'success');
        currentTab = 'pending';
        const container = document.getElementById('main-content');
        if (container) render(container);
      };
    }
  }

  function handleVerifyDocument(consentId) {
    const store = window.MedoraStore;
    store.verifyConsentDocument(consentId);
    components.showToast(`Consent authorization ${consentId} verified and cleared.`, 'success');
    const container = document.getElementById('main-content');
    if (container) render(container);
  }

  function handlePrintConsent(consentId) {
    const store = window.MedoraStore;
    const consents = store.getConsentRecords();
    const c = consents.find(item => item.id === consentId);
    if (!c) return;

    const isRestricted = Boolean(c.privacyRestricted || c.consentRestricted || c.consentStatus === 'Restricted' || c.status === 'Restricted');
    store.addAuditLog('Consent Coordination', 'Print Consent Form', `${c.patientName} (${c.id})`, 'Consent authorization form generated for printing');
    components.showToast(`Consent authorization form generated for ${c.patientName}.`, 'success');

    components.printSlip(`
      <div style="font-family:Inter, sans-serif; padding:24px; color:#111;">
        <div style="border-bottom:2px solid #222; padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-end;">
          <div>
            <div style="font-size:20px; font-weight:800; letter-spacing:0.5px;">MEDORA HEALTHCARE ECOSYSTEM</div>
            <div style="font-size:13px; color:#555;">St. Jude Medical Center · Patient Reception & Records Desk</div>
          </div>
          <div style="font-size:12px; font-weight:700; text-transform:uppercase;">Official Consent Record</div>
        </div>

        <div style="background:#F5F5F5; padding:12px; border-radius:6px; margin-bottom:16px;">
          <div style="font-size:15px; font-weight:700;">${c.consentType || c.type}</div>
          <div style="font-size:12px; color:#444;">Consent ID: <strong>${c.id}</strong> · Status: <strong>${isRestricted ? 'Restricted (Consent Protected)' : (c.consentStatus || c.status)}</strong></div>
        </div>

        <table style="width:100%; border-collapse:collapse; margin-bottom:20px; font-size:12.5px;">
          <tr>
            <td style="padding:6px 0; font-weight:600; width:35%;">Patient Name:</td>
            <td style="padding:6px 0;">${c.patientName} ${isRestricted ? '[Consent Protected]' : ''}</td>
          </tr>
          <tr>
            <td style="padding:6px 0; font-weight:600;">Medical Record Number (MRN):</td>
            <td style="padding:6px 0;">${c.mrn || c.patientId}</td>
          </tr>
          <tr>
            <td style="padding:6px 0; font-weight:600;">Related Clinical Service:</td>
            <td style="padding:6px 0;">${isRestricted ? '[Restricted Service Category — Patient Consent Active]' : (c.relatedService || 'General Outpatient Encounter')}</td>
          </tr>
          <tr>
            <td style="padding:6px 0; font-weight:600;">Signed Consent Date:</td>
            <td style="padding:6px 0;">${c.signedDate || 'Verified on File'}</td>
          </tr>
          <tr>
            <td style="padding:6px 0; font-weight:600;">Document Expiry Date:</td>
            <td style="padding:6px 0;">${c.expiryDate || '2027-12-31'}</td>
          </tr>
          <tr>
            <td style="padding:6px 0; font-weight:600;">Witness / Receiving Officer:</td>
            <td style="padding:6px 0;">${c.witness || 'Olivia Carter (REC-014)'}</td>
          </tr>
        </table>

        <div style="border-top:1px dashed #888; padding-top:12px; font-size:11px; color:#666;">
          This electronic consent slip confirms that required patient authorization has been coordinated and verified in accordance with Ghanaian clinical governance standards and institutional privacy policies.
        </div>
      </div>
    `);
  }

  return {
    render,
    openSendConsentLinkModal,
    handleResendConsentLink,
    openViewConsentModal,
    openUploadConsentModal,
    openRequestConsentModal,
    handleVerifyDocument,
    handlePrintConsent
  };
})();
