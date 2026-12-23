/**
 * MEDORA DOCTOR PORTAL — CONSENT MANAGEMENT MODULE
 * Comprehensive patient data access authorizations, electronic consents, category permissions, and access request simulation.
 */

window.ConsentManagementPage = (function() {
  'use strict';

  let currentTab = 'all';
  let searchQuery = '';
  let typeFilter = 'all';

  function render(container, params = {}) {
    if (params && params.patientId) {
      renderPatientPermissions(container, params.patientId);
      return;
    }

    const allConsents = MedoraStore.getConsentRecords();
    const accessRequests = MedoraStore.getAdditionalAccessRequests();
    const metrics = MedoraStore.getSummaryMetrics();

    // Filter consents by tab, search, and type
    let filtered = allConsents.filter(c => {
      // Tab filter
      if (currentTab === 'approved' && c.consentStatus !== 'Approved') return false;
      if (currentTab === 'pending' && c.consentStatus !== 'Pending' && c.consentStatus !== 'Pending Review') return false;
      if (currentTab === 'rejected' && !['Rejected', 'Declined', 'Expired', 'Revoked'].includes(c.consentStatus)) return false;
      if (currentTab === 'history' && !['Expired', 'Revoked', 'Rejected', 'Declined'].includes(c.consentStatus)) return false;

      // Type filter
      if (typeFilter !== 'all') {
        const hayType = `${c.consentType || ''} ${c.consentCategoryType || ''}`.toLowerCase();
        if (!hayType.includes(typeFilter.toLowerCase())) return false;
      }

      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = (c.patientName || '').toLowerCase().includes(q);
        const matchesId = (c.patientId || '').toLowerCase().includes(q) || (c.id || '').toLowerCase().includes(q);
        const matchesMrn = (c.mrn || '').toLowerCase().includes(q);
        const matchesMedora = (c.universalMedoraId || c.medoraId || '').toLowerCase().includes(q);
        const matchesType = `${c.consentType || ''} ${c.consentCategoryType || ''}`.toLowerCase().includes(q);
        const matchesFac = `${c.sourceFacilityName || ''} ${c.requestingFacilityName || ''}`.toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesMrn && !matchesMedora && !matchesType && !matchesFac) return false;
      }
      return true;
    });

    container.innerHTML = `
      <!-- Page Header (No top stats cards per specification) -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Consent Management</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Patient Data Sharing Consents, Category-Level Permissions & Institutional Compliance
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          <button class="btn btn-primary" id="btn-new-access-request">
            ${MedoraComponents.getIcon('plus')} Request Additional Access
          </button>
        </div>
      </div>

      <!-- Main Navigation Tabs -->
      <div class="tab-nav" style="margin-bottom: 18px;">
        <button class="tab-item ${currentTab === 'all' ? 'active' : ''}" data-tab="all">
          All Patient Consents (${allConsents.length})
        </button>
        <button class="tab-item ${currentTab === 'approved' ? 'active' : ''}" data-tab="approved">
          Approved (${allConsents.filter(c => c.consentStatus === 'Approved').length})
        </button>
        <button class="tab-item ${currentTab === 'pending' ? 'active' : ''}" data-tab="pending">
          Pending Verification (${allConsents.filter(c => c.consentStatus === 'Pending' || c.consentStatus === 'Pending Review').length})
        </button>
        <button class="tab-item ${currentTab === 'rejected' ? 'active' : ''}" data-tab="rejected">
          Rejected / Restricted (${allConsents.filter(c => ['Rejected', 'Declined', 'Expired', 'Revoked'].includes(c.consentStatus)).length})
        </button>
        <button class="tab-item ${currentTab === 'requests' ? 'active' : ''}" data-tab="requests">
          Access Requests & Simulation (${accessRequests.length})
        </button>
        <button class="tab-item ${currentTab === 'history' ? 'active' : ''}" data-tab="history">
          Consent History & Audit
        </button>
      </div>

      <!-- Filter & Search Toolbar -->
      <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap: 12px; flex: 1; min-width: 280px;">
            <div style="position:relative; width: 100%; max-width: 380px;">
              <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
                ${MedoraComponents.getIcon('search')}
              </span>
              <input type="text" class="form-control" id="consent-search-input" 
                     placeholder="Search patient, MRN, consent ID or scope..." 
                     value="${searchQuery}" style="padding-left: 36px; height: 36px;" />
            </div>
            <select class="form-control" id="consent-type-filter" style="width: 200px; height: 36px;">
              <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>All Consent Scopes</option>
              <option value="General" ${typeFilter === 'General' ? 'selected' : ''}>General Treatment</option>
              <option value="Telehealth" ${typeFilter === 'Telehealth' ? 'selected' : ''}>Telehealth & Monitoring</option>
              <option value="Lab" ${typeFilter === 'Lab' ? 'selected' : ''}>Diagnostic Data Sharing</option>
              <option value="Referral" ${typeFilter === 'Referral' ? 'selected' : ''}>Specialist Referral</option>
              <option value="Cross-Facility" ${typeFilter === 'Cross-Facility' ? 'selected' : ''}>Cross-Facility Consents</option>
            </select>
          </div>
          <div style="font-size: 12px; color: var(--text-secondary);">
            Showing <strong>${currentTab === 'requests' ? accessRequests.length : filtered.length}</strong> records
          </div>
        </div>
      </div>

      <!-- Content Area -->
      ${currentTab === 'requests' ? renderAccessRequestsSection(accessRequests) : (currentTab === 'history' ? renderHistoryAndAuditSection(filtered) : renderConsentsTable(filtered))}
    `;

    attachListeners(container);
  }

  function renderHistoryAndAuditSection(historicalConsents) {
    const auditEvents = (MedoraStore.getAuditLogs ? MedoraStore.getAuditLogs() : [])
      .filter(a => (a.module || '').toLowerCase().includes('consent'))
      .slice(0, 30);

    return `
      ${renderConsentsTable(historicalConsents)}
      <div class="card" style="padding: 0; overflow: hidden; margin-top: 18px;">
        <div style="padding: 14px 18px; border-bottom: 1px solid var(--border-light); background: #FAFBFB; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span style="font-weight:600; font-size:13.5px; color:var(--text-primary);">Consent Access Request &amp; Authorization Audit Log</span>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Immutable trace of submitted access requests, scope declarations, and patient portal responses.</div>
          </div>
          <span class="badge badge-neutral">${auditEvents.length} Events</span>
        </div>
        ${auditEvents.length === 0 ? `
          <div style="padding: 28px 20px; text-align:center; color:var(--text-secondary); font-size:12.5px;">No consent audit events recorded yet in this workspace.</div>
        ` : `
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor / Physician</th>
                  <th>Action</th>
                  <th>Record / Patient</th>
                  <th>Status</th>
                  <th>Audit Details</th>
                </tr>
              </thead>
              <tbody>
                ${auditEvents.map(ev => `
                  <tr>
                    <td style="font-size:12px; white-space:nowrap;">${ev.time || 'Today'}</td>
                    <td style="font-size:12px; font-weight:500;">${ev.user || 'Physician'}</td>
                    <td style="font-size:12px; font-weight:600;">${ev.action}</td>
                    <td style="font-family:monospace; font-size:11.5px;">${ev.record || '—'}</td>
                    <td>${MedoraComponents.renderBadge(ev.status || 'Logged')}</td>
                    <td style="font-size:12px; color:var(--text-secondary);">${ev.details || '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderConsentsTable(consents) {
    if (consents.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">📋</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No matching consent authorizations found</div>
          <div style="font-size: 12px;">Try adjusting your search criteria or filter scope.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Consent Identifier</th>
                <th>Authorization Scope</th>
                <th>Granted Date</th>
                <th>Valid Until</th>
                <th>Consent Method</th>
                <th>Status</th>
                <th>Permitted Categories</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${consents.map(c => {
                const patientLoaded = c.patientId ? MedoraStore.getPatientById(c.patientId) : null;
                const medoraUid = c.universalMedoraId || c.medoraId;
                const catBadges = (Array.isArray(c.approvedDataCategories) && c.approvedDataCategories.length > 0)
                  ? c.approvedDataCategories.map(cat => `<span class="tag-chip" style="font-size:10px;">${cat}</span>`).join('')
                  : `
                      <span class="tag-chip" style="font-size:10px;">Demographics</span>
                      <span class="tag-chip" style="font-size:10px;">Clinical Notes</span>
                      <span class="tag-chip" style="font-size:10px;">Labs & Rx</span>
                    `;
                return `
                <tr>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(c.patientName, null, 30)}
                      <div>
                        <div class="semibold">${c.patientName}</div>
                        <div class="text-sub">${c.patientId || 'Pending Registration'} · <span style="font-family:monospace;">${c.mrn || (c.patientId ? ('MRN-' + c.patientId.replace('P-', '')) : 'MRN Pending')}</span></div>
                        ${medoraUid ? `<div class="text-sub" style="font-size:10.5px; font-family:monospace;">Universal: ${medoraUid}</div>` : ''}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style="font-family:monospace; font-size:12px; font-weight:600; color:var(--text-primary);">${c.id}</span>
                    ${c.consentCategoryType ? `<div style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">${c.consentCategoryType}</div>` : ''}
                  </td>
                  <td>
                    <div style="font-weight:600; font-size:12.5px;">${c.consentType}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${c.scopeDescription || 'Full clinical care & record exchange'}</div>
                    ${(c.sourceFacilityName || c.requestingFacilityName) ? `
                      <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
                        Source: <strong>${c.sourceFacilityName || '—'}</strong> → Requesting: <strong>${c.requestingFacilityName || '—'}</strong>
                      </div>
                    ` : ''}
                  </td>
                  <td style="font-size:12px;">${c.grantedDate || 'Pending Approval'}</td>
                  <td style="font-size:12px;">
                    <span style="${isExpired(c.expiryDate) ? 'color:var(--critical); font-weight:600;' : ''}">${c.expiryDate || 'Pending'}</span>
                    ${c.validityPeriod ? `<div style="font-size:10.5px; color:var(--text-secondary);">${c.validityPeriod}</div>` : ''}
                  </td>
                  <td>
                    <span class="tag-chip" style="font-size:11px; font-weight:600;">${c.consentMethod || 'Digital Consent'}</span>
                    ${c.digitalAcceptedAt ? `<div style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">${c.digitalAcceptedAt}</div>` : ''}
                  </td>
                  <td>${MedoraComponents.renderBadge(c.consentStatus)}</td>
                  <td>
                    <div style="display:flex; gap:4px; flex-wrap:wrap; max-width:240px;">
                      ${catBadges}
                      ${c.includesBilling ? '<span class="tag-chip" style="font-size:10px; background:#FEF3C7; color:#92400E;">Billing</span>' : ''}
                    </div>
                  </td>
                  <td style="text-align:right;">
                    <div style="display:flex; align-items:center; justify-content:flex-end; gap:6px;">
                      ${patientLoaded ? `
                        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consent-management?patientId=${c.patientId}')" title="View individual category permissions">
                          ${MedoraComponents.getIcon('eye')} Permissions
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${c.patientId}')" title="Request additional data category">
                          ${MedoraComponents.getIcon('plus')} Request
                        </button>
                      ` : `
                        <span class="text-sub" style="font-size:11px;">Registration Pending</span>
                      `}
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

  function renderAccessRequestsSection(requests) {
    if (requests.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 32px; margin-bottom: 8px;">📬</div>
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No pending or previous access requests</div>
          <div style="font-size: 12px; margin-bottom: 14px;">Use the button above to request access to restricted categories like Billing or Behavioral Health.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div style="padding: 14px 18px; border-bottom: 1px solid var(--border-light); background: #FAFBFB; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span style="font-weight:600; font-size:13.5px; color:var(--text-primary);">Interactive Additional Access Requests & Simulation Desk</span>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Simulate realistic patient responses directly to verify clinical permission gating.</div>
          </div>
        </div>
        <div class="table-responsive" style="overflow-x: auto;">
          <table class="table" style="width: 100%;">
            <thead>
              <tr>
                <th style="width: 12%;">Request ID</th>
                <th style="width: 16%;">Patient</th>
                <th style="width: 16%;">Category Requested</th>
                <th style="width: 22%;">Clinical Justification</th>
                <th style="width: 11%;">Requested Date</th>
                <th style="width: 9%;">Status</th>
                <th style="text-align:right; width: 14%; min-width: 210px;">Patient Simulation Action</th>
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
                        <div class="text-sub">${req.patientId}${req.universalMedoraId ? ' · <span style="font-family:monospace;">' + req.universalMedoraId + '</span>' : ''}</div>
                        ${(req.sourceFacilityName || req.requestingFacilityName) ? `<div style="font-size:10.5px; color:var(--text-muted);">${req.sourceFacilityName || 'Source'} → ${req.requestingFacilityName || 'Current'}</div>` : ''}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span class="tag-chip" style="font-weight:600;">${req.category}</span>
                    ${req.accessScope ? `<div style="font-size:11px; color:var(--text-secondary); margin-top:3px;">${req.accessScope}${req.specificTaskName ? `: <strong>${req.specificTaskName}</strong>` : ''}</div>` : ''}
                  </td>
                  <td style="font-size:12px; max-width:240px;" class="truncate" title="${req.reason}">${req.reason}</td>
                  <td style="font-size:12px;">${req.requestDate}</td>
                  <td>${MedoraComponents.renderBadge(req.status)}</td>
                  <td style="text-align:right;">
                    ${(req.status === 'Pending' || req.status === 'Pending Review') ? `
                      <div style="display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-mint btn-sm" onclick="ConsentManagementPage.simulatePatientResponse('${req.id}', true)">
                          ${MedoraComponents.getIcon('check')} Patient Approves
                        </button>
                        <button class="btn btn-secondary btn-sm" style="color:var(--critical);" onclick="ConsentManagementPage.simulatePatientResponse('${req.id}', false)">
                          ${MedoraComponents.getIcon('x')} Patient Declines
                        </button>
                      </div>
                    ` : `
                      <span style="font-size:11.5px; color:var(--text-secondary); font-style:italic;">
                        ${req.status === 'Approved' ? 'Access Granted by Patient' : 'Declined by Patient'} (${req.responseDate || 'Today'})
                      </span>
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

  // =========================================================================
  // PATIENT DATA ACCESS PERMISSIONS DETAIL VIEW
  // =========================================================================
  function renderPatientPermissions(container, patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) {
      container.innerHTML = `
        <div class="card" style="padding:40px; text-align:center;">
          <p>Patient record not found.</p>
          <button class="btn btn-primary" onclick="MedoraRouter.navigate('consent-management')">Return to Consents</button>
        </div>
      `;
      return;
    }

    const perms = patient.permissions || {
      demographics: 'Approved',
      clinicalNotes: 'Approved',
      diagnostics: 'Approved',
      prescriptions: 'Approved',
      billing: 'Not Approved',
      psychological: 'Pending'
    };

    container.innerHTML = `
      <!-- Back Navigation Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 20px;">
        <div style="display:flex; align-items:center; gap: 12px;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consent-management')">
            ← Back to Consent Registry
          </button>
          <div>
            <h1>Data Access Permissions</h1>
            <div class="text-sub">Granular Category Permissions for ${patient.name} (${patient.id})</div>
          </div>
        </div>
        <div>
          <button class="btn btn-primary" onclick="ConsentManagementPage.openRequestAccessModal('${patient.id}')">
            ${MedoraComponents.getIcon('plus')} Request Additional Category Access
          </button>
        </div>
      </div>

      <!-- Patient Summary Card -->
      <div class="card" style="margin-bottom: 22px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap: 14px;">
            ${MedoraComponents.renderAvatar(patient.name, null, 48)}
            <div>
              <div style="display:flex; align-items:center; gap: 10px;">
                <h2 style="font-size:17px; margin:0;">${patient.name}</h2>
                <span style="font-family:monospace; font-size:12px; color:var(--text-secondary);">${patient.id} · MRN: ${patient.mrn || ('MRN-' + (patient.id ? patient.id.replace('P-', '') : '10294'))}</span>
                ${patient.flags ? patient.flags.map(f => `<span class="badge ${f === 'High Risk' ? 'badge-critical' : 'badge-neutral'}">${f}</span>`).join('') : ''}
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
                DOB: <strong>${patient.dob || '1962-04-18'}</strong> · Age: <strong>${patient.age || '64'}y</strong> · Gender: <strong>${patient.gender || 'Male'}</strong> · Primary Provider: <strong>Dr. Sarah Bennett</strong>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; text-transform:uppercase; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Overall Consent Status</div>
            ${MedoraComponents.renderBadge(patient.consentStatus || 'Approved')}
            ${(() => {
              const cRec = (MedoraStore.getConsentRecords() || []).find(cr => cr.patientId === patient.id);
              const method = (cRec && cRec.consentMethod) || 'Digital Consent';
              return `<div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">Method: <strong>${method}</strong></div>`;
            })()}
          </div>
        </div>
      </div>

      <!-- Category Access Matrix -->
      <div class="card" style="padding:0; overflow:hidden; margin-bottom: 24px;">
        <div style="padding:14px 18px; border-bottom:1px solid var(--border-light); background:#FAFBFB;">
          <span class="card-title" style="margin:0;">Clinical & Administrative Category Access Matrix</span>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Controls what clinical charts, records, diagnostic studies and billing data this physician workspace can inspect.
          </div>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Data Category</th>
                <th>Access Level</th>
                <th>Scope Description</th>
                <th>Status</th>
                <th>Authorization Basis</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${(() => {
                const cfMeta = MedoraStore.getCrossFacilityOverviewMeta ? MedoraStore.getCrossFacilityOverviewMeta(patient) : null;
                const notesSt = cfMeta && MedoraStore.checkExternalCategoryAccess ? (MedoraStore.checkExternalCategoryAccess(patient, 'clinicalNotes').status || 'Restricted') : 'Approved';
                const labsSt = cfMeta && MedoraStore.checkExternalCategoryAccess ? (MedoraStore.checkExternalCategoryAccess(patient, 'labs').status || 'Restricted') : 'Approved';
                const rxSt = cfMeta && MedoraStore.checkExternalCategoryAccess ? (MedoraStore.checkExternalCategoryAccess(patient, 'medications').status || 'Restricted') : 'Approved';
                return `
                  <tr>
                    <td class="semibold">Demographic & Contact Details</td>
                    <td><span class="tag-chip">Read-Only</span></td>
                    <td style="font-size:12px; color:var(--text-secondary);">Full identity, emergency contacts, primary care affiliation</td>
                    <td><span class="badge badge-mint"><span class="badge-dot"></span>Approved</span></td>
                    <td style="font-size:11.5px; color:var(--text-muted);">${cfMeta ? 'Cross-Facility Registration Consent' : 'Standard Portal Registration'}</td>
                    <td style="text-align:right;"><span style="font-size:11.5px; color:var(--success); font-weight:600;">Authorized</span></td>
                  </tr>
                  <tr>
                    <td class="semibold">Medical History & Clinical Progress Notes</td>
                    <td><span class="tag-chip">${notesSt === 'Approved' ? 'Full Clinical Access' : 'Restricted'}</span></td>
                    <td style="font-size:12px; color:var(--text-secondary);">Encounter history, SOAP progress notes, vital signs, active diagnoses</td>
                    <td>${MedoraComponents.renderBadge(notesSt)}</td>
                    <td style="font-size:11.5px; color:var(--text-muted);">${cfMeta ? 'Cross-Facility Clinical Access' : 'General Medical Consent'}</td>
                    <td style="text-align:right;">
                      ${notesSt === 'Approved'
                        ? `<span style="font-size:11.5px; color:var(--success); font-weight:600;">Authorized</span>`
                        : `<button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${patient.id}', 'Clinical Progress Notes')">${MedoraComponents.getIcon('plus')} Request Access</button>`}
                    </td>
                  </tr>
                  <tr>
                    <td class="semibold">Laboratory & Diagnostic Imaging Reports</td>
                    <td><span class="tag-chip">${labsSt === 'Approved' ? 'Full Clinical Access' : 'Restricted'}</span></td>
                    <td style="font-size:12px; color:var(--text-secondary);">Hematology, blood panels, urinalysis, radiological PACS studies</td>
                    <td>${MedoraComponents.renderBadge(labsSt)}</td>
                    <td style="font-size:11.5px; color:var(--text-muted);">${cfMeta ? 'Cross-Facility Clinical Access' : 'Diagnostic Authorization'}</td>
                    <td style="text-align:right;">
                      ${labsSt === 'Approved'
                        ? `<span style="font-size:11.5px; color:var(--success); font-weight:600;">Authorized</span>`
                        : `<button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${patient.id}', 'Laboratory & Pathology')">${MedoraComponents.getIcon('plus')} Request Access</button>`}
                    </td>
                  </tr>
                  <tr>
                    <td class="semibold">Prescription & Medication Logs</td>
                    <td><span class="tag-chip">${rxSt === 'Approved' ? 'Full Prescribing Access' : 'Restricted'}</span></td>
                    <td style="font-size:12px; color:var(--text-secondary);">Active medications, titration history, pharmacy fulfillment records</td>
                    <td>${MedoraComponents.renderBadge(rxSt)}</td>
                    <td style="font-size:11.5px; color:var(--text-muted);">${cfMeta ? 'Cross-Facility Clinical Access' : 'Prescription Care Consent'}</td>
                    <td style="text-align:right;">
                      ${rxSt === 'Approved'
                        ? `<span style="font-size:11.5px; color:var(--success); font-weight:600;">Authorized</span>`
                        : `<button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${patient.id}', 'Medications & Rx Orders')">${MedoraComponents.getIcon('plus')} Request Access</button>`}
                    </td>
                  </tr>
                `;
              })()}
              <tr style="${perms.billing !== 'Approved' ? 'background: #FFFDF5;' : ''}">
                <td class="semibold">
                  <div style="display:flex; align-items:center; gap:6px;">
                    Billing, Insurance & Claims Records
                    ${perms.billing !== 'Approved' ? '<span style="color:#D97706;" title="Restricted category">⚠️</span>' : ''}
                  </div>
                </td>
                <td><span class="tag-chip">${perms.billing === 'Approved' ? 'Read-Only' : 'Restricted'}</span></td>
                <td style="font-size:12px; color:var(--text-secondary);">Commercial insurance claims, deductible status, copay ledger</td>
                <td>${MedoraComponents.renderBadge(perms.billing || 'Not Approved')}</td>
                <td style="font-size:11.5px; color:var(--text-muted);">${perms.billing === 'Approved' ? 'Special Patient Consent' : 'Requires Explicit Patient Release'}</td>
                <td style="text-align:right;">
                  ${perms.billing === 'Approved' ? `
                    <span style="font-size:11.5px; color:var(--success); font-weight:600;">Authorized</span>
                  ` : `
                    <button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${patient.id}', 'Billing & Insurance')">
                      ${MedoraComponents.getIcon('plus')} Request Access
                    </button>
                  `}
                </td>
              </tr>
              <tr style="${perms.psychological !== 'Approved' ? 'background: #FFFDF5;' : ''}">
                <td class="semibold">
                  <div style="display:flex; align-items:center; gap:6px;">
                    Behavioral Health & Sensitive Psychiatric Notes
                    ${perms.psychological !== 'Approved' ? '<span style="color:#D97706;" title="Restricted category">⚠️</span>' : ''}
                  </div>
                </td>
                <td><span class="tag-chip">${perms.psychological === 'Approved' ? 'Specialist Access' : 'Restricted'}</span></td>
                <td style="font-size:12px; color:var(--text-secondary);">Psychotherapy encounter notes and psychiatric evaluations</td>
                <td>${MedoraComponents.renderBadge(perms.psychological || 'Not Approved')}</td>
                <td style="font-size:11.5px; color:var(--text-muted);">${perms.psychological === 'Approved' ? 'Psych Release Form signed' : '42 CFR Part 2 / Sensitive Protection'}</td>
                <td style="text-align:right;">
                  ${perms.psychological === 'Approved' ? `
                    <span style="font-size:11.5px; color:var(--success); font-weight:600;">Authorized</span>
                  ` : `
                    <button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.openRequestAccessModal('${patient.id}', 'Behavioral Health')">
                      ${MedoraComponents.getIcon('plus')} Request Access
                    </button>
                  `}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Quick Link to Patient's Medical Records to verify compliance -->
      <div class="card" style="display:flex; align-items:center; justify-content:space-between;">
        <div>
          <strong style="font-size:13.5px;">Inspect Patient Medical Records Workspace</strong>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Verify how category permissions restrict or reveal documents in the patient chart.
          </div>
        </div>
        <button class="btn btn-secondary" onclick="MedoraRouter.navigate('patients?patientId=${patient.id}&tab=records')">
          Open Patient Chart (Medical Records) →
        </button>
      </div>
    `;
  }

  function attachListeners(container) {
    // Tab switching
    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });

    // Search query live handler
    const searchInput = container.querySelector('#consent-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }

    // Type filter
    const typeSelect = container.querySelector('#consent-type-filter');
    if (typeSelect) {
      typeSelect.onchange = (e) => {
        typeFilter = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }

    // Header new access request button
    const btnNew = container.querySelector('#btn-new-access-request');
    if (btnNew) {
      btnNew.onclick = () => openRequestAccessModal();
    }
  }

  // =========================================================================
  // REQUEST ADDITIONAL ACCESS MODAL
  // =========================================================================
  function openRequestAccessModal(presetPatientId = null, presetCategory = '') {
    MedoraComponents.openRequestAccessModal({
      patientId: presetPatientId,
      preselectedCategory: presetCategory,
      onSubmitted: () => {
        currentTab = 'requests';
        const mainContainer = document.getElementById('page-content');
        if (mainContainer) render(mainContainer);
      }
    });
  }

  // =========================================================================
  // SIMULATE PATIENT RESPONSE ACTION
  // =========================================================================
  function simulatePatientResponse(requestId, isApproved) {
    MedoraStore.simulateConsentResponse(requestId, isApproved);
    if (isApproved) {
      MedoraComponents.showToast('Patient electronically authorized data category release!', 'success');
    } else {
      MedoraComponents.showToast('Patient declined authorization for this requested category.', 'warning');
    }

    const mainContainer = document.getElementById('page-content');
    if (mainContainer) render(mainContainer);
  }

  function isExpired(dateStr) {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  }

  return {
    render,
    openRequestAccessModal,
    simulatePatientResponse
  };
})();
