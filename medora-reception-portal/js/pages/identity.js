/**
 * MEDORA RECEPTION PORTAL — PATIENT IDENTITY MANAGEMENT (REC-P1-024)
 * Capabilities:
 * 1. Identity Matching (Phonetic, DOB, Ghana Card NIR hash algorithmic matching)
 * 2. Duplicate Detection (Side-by-side demographic comparison of permitted parameters)
 * 3. Merge Request (Supervisor authorization submission & tracking)
 * 4. Verify Medora Health ID (National MPI digital health directory validation)
 * 5. Verify Ghana Card (NIA biometric / card cryptographic handshake)
 * 6. Identity Status (Verified, Pending Verification, Duplicate Flagged lifecycle indicators)
 */

window.MedoraIdentityPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let activeTab = 'temporary'; // 'temporary' | 'queue' | 'duplicates' | 'merges'
  let queueSearchTerm = '';
  let queueStatusFilter = 'all';
  let duplicateSearchTerm = '';
  let tempSearchTerm = '';

  function render(container, requestedTab = null) {
    if (requestedTab && ['temporary', 'queue', 'duplicates', 'merges'].includes(requestedTab)) {
      activeTab = requestedTab;
    }

    const store = window.MedoraStore;
    const records = (store && store.getFacilityIdentityRecords) ? store.getFacilityIdentityRecords() : [];
    const duplicates = (store && store.getFacilityDuplicateRecords) ? store.getFacilityDuplicateRecords() : [];
    const mergeReqs = (store && store.getFacilityMergeRequests) ? store.getFacilityMergeRequests() : [];
    const facilityPatients = (store && store.getFacilityPatients) ? store.getFacilityPatients() : [];
    const temporaryPatients = facilityPatients.filter(p => p.isTemporary);
    const linkedHistory = records.filter(r => r.verificationStatus === 'Linked & Reconciled' || r.historicalTempId);

    const verifiedCount = records.filter(r => (r.verificationStatus === 'Verified' || r.status === 'Verified')).length;
    const pendingCount = records.filter(r => (r.verificationStatus && r.verificationStatus.includes('Pending')) || (r.status && r.status.includes('Pending'))).length;
    const duplicateCount = duplicates.length;
    const mergeCount = mergeReqs.length;

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Patient Identity Management</h1>
            <p class="page-subtitle">Temporary emergency patient identity reconciliation, Ghana Card verification, MEDORA Health IDs, duplicate detection and merge governance.</p>
          </div>
        </div>

        <!-- 4 Working Tabs Header -->
        <div class="tabs-header">
          <button class="tab-btn ${activeTab === 'temporary' ? 'active' : ''}" data-tab="temporary">
            Temporary Emergency IDs <span class="tab-count">${temporaryPatients.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'queue' ? 'active' : ''}" data-tab="queue">
            Verification Queue <span class="tab-count">${pendingCount}</span>
          </button>
          <button class="tab-btn ${activeTab === 'duplicates' ? 'active' : ''}" data-tab="duplicates">
            Duplicate Detection & Matching <span class="tab-count">${duplicateCount}</span>
          </button>
          <button class="tab-btn ${activeTab === 'merges' ? 'active' : ''}" data-tab="merges">
            Merge Requests <span class="tab-count">${mergeCount}</span>
          </button>
        </div>

        <!-- Tab Content Card -->
        <div class="card" id="identity-tab-content-card">
          ${renderTabContent()}
        </div>
      `;

      attachEvents();
    }

    function renderTabContent() {
      // TAB 0: Temporary Emergency Patient IDs (Update Details OR Link to Existing Medora ID)
      if (activeTab === 'temporary') {
        let temps = temporaryPatients;
        if (tempSearchTerm) {
          const q = tempSearchTerm.toLowerCase();
          temps = temps.filter(p =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.tempPatientId || p.mrn || '').toLowerCase().includes(q) ||
            (p.emergencyReason || '').toLowerCase().includes(q)
          );
        }

        return `
          <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div>
              <h3 style="font-size:15px; font-weight:600; margin:0 0 2px 0;">Temporary Emergency Patient Identity Reconciliation</h3>
              <div style="font-size:12px; color:var(--text-secondary);">
                Locate temporary emergency records (<span class="text-mono">TEMP-YYYY-NNN</span>) and either update verified demographic details or link to an existing Universal Medora ID via side-by-side verification.
              </div>
            </div>

            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <input type="text" class="form-control" id="temp-search-input" placeholder="Search TEMP ID, label, reason..." value="${tempSearchTerm}" style="width:230px; height:34px; font-size:12px;" />
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openEmergencyRegistrationModal()">
                ${icons.get('alertTriangle')} New Emergency Intake
              </button>
            </div>
          </div>

          <div style="padding:10px 14px; background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; margin-bottom:14px; font-size:12px; color:#444444;">
            <strong>Reconciliation Rules:</strong> Records are never automatically merged on name similarity alone. Linking preserves all emergency records, consultations, admissions, clinical documentation, billing, and audit logs, while retaining the Temporary ID as a historical reference. <em>(Final cross-facility reconciliation rules remain configurable pending client confirmation.)</em>
          </div>

          ${temps.length === 0 ? `
            <div style="text-align:center; padding:32px; color:var(--text-secondary);">
              No unlinked temporary emergency patient records pending verification.
            </div>
          ` : `
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Temporary Patient ID</th>
                    <th>Patient Label / Details</th>
                    <th>Arrival Date & Time</th>
                    <th>Emergency Reason</th>
                    <th>Guardian / Contact</th>
                    <th>Status</th>
                    <th style="text-align:right;">Reconciliation Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${temps.map(p => `
                    <tr>
                      <td>
                        <span class="badge badge-critical text-mono" style="font-weight:700;">${p.tempPatientId || p.mrn}</span>
                        <div style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">By: ${p.registeredBy || 'Reception Staff'}</div>
                      </td>
                      <td>
                        <div style="font-weight:600;">${components.renderPatientNameLink(p.name, p.id, p.mrn)}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">
                          ${store.formatPatientAge ? store.formatPatientAge(p) : (p.ageDisplay || 'Unknown Age')} • ${p.gender || 'Unknown'}
                        </div>
                      </td>
                      <td style="font-size:12px; white-space:nowrap;">${p.arrivalDateTime || p.regDate}</td>
                      <td style="font-size:12px; max-width:220px;">${p.emergencyReason || 'Emergency Arrival'}</td>
                      <td style="font-size:12px;">
                        ${(p.guardian && p.guardian.name) ? `<div><strong>${p.guardian.name}</strong> (${p.guardian.relationship || 'Companion'})</div><div style="font-size:11px; color:var(--text-secondary);">${p.guardian.phone || 'No Phone'}</div>` : '<span style="color:var(--text-muted);">Not Available</span>'}
                      </td>
                      <td>
                        <span class="badge badge-warning"><span class="badge-dot"></span>${p.identityStatus || 'Pending Verification'}</span>
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div class="table-actions" style="justify-content:flex-end; gap:6px;">
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openUpdateTemporaryPatientModal('${p.id}')" title="Update verified demographic info when no existing Medora ID is confirmed">
                            Update Patient Details
                          </button>
                          <button class="btn btn-primary btn-sm" onclick="MedoraActions.openLinkTemporaryToMedoraModal('${p.id}')" title="Link to existing Universal Medora ID with side-by-side verification">
                            Link to Medora ID
                          </button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}

          ${linkedHistory.length > 0 ? `
            <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border-light);">
              <h4 style="font-size:13px; font-weight:700; margin:0 0 8px 0; color:var(--text-primary);">Historical Reconciled & Linked Temporary IDs</h4>
              <div class="table-responsive">
                <table class="table">
                  <thead>
                    <tr>
                      <th>Historical Temp ID</th>
                      <th>Linked / Updated Patient</th>
                      <th>Universal Medora ID</th>
                      <th>Reconciled By & Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${linkedHistory.map(h => `
                      <tr>
                        <td class="text-mono" style="font-weight:600;">${h.tempPatientId || h.historicalTempId || h.idNumber}</td>
                        <td style="font-weight:600;">${h.linkedToName || h.patientName} (${h.linkedToMrn || h.mrn})</td>
                        <td class="text-mono">${h.linkedToMedoraId || h.medoraId || h.healthId}</td>
                        <td style="font-size:12px;">${h.verifiedBy || 'Reception'} · ${h.dateVerified || 'Recorded'}</td>
                        <td><span class="badge badge-success">${h.verificationStatus || h.status}</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        `;
      }
      // TAB 1: Verification Queue (Verify Ghana Card, Verify Medora Health ID, Identity Status)
      if (activeTab === 'queue') {
        let queueItems = records;

        if (queueStatusFilter !== 'all') {
          queueItems = queueItems.filter(q => {
            const st = (q.verificationStatus || q.status || '').toLowerCase();
            return queueStatusFilter === 'verified' ? st.includes('verified') : st.includes('pending');
          });
        }

        if (queueSearchTerm) {
          const q = queueSearchTerm.toLowerCase();
          queueItems = queueItems.filter(item =>
            (item.patientName || '').toLowerCase().includes(q) ||
            (item.mrn || '').toLowerCase().includes(q) ||
            (item.healthId || '').toLowerCase().includes(q) ||
            (item.identityRef || item.idNumber || '').toLowerCase().includes(q)
          );
        }

        return `
          <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div>
              <h3 style="font-size:15px; font-weight:600; margin:0 0 2px 0;">Identity Verification Queue</h3>
              <div style="font-size:12px; color:var(--text-secondary);">
                Authenticate Ghana Cards against the National Identification Authority (NIA) and validate MEDORA Health IDs against the National Master Patient Index.
              </div>
            </div>

            <!-- Search & Filters -->
            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
              <input type="text" class="form-control" id="queue-search-input" placeholder="Search patient, MRN, Health ID..." value="${queueSearchTerm}" style="width:240px; height:34px; font-size:12px;" />
              <select class="form-control" id="queue-status-filter" style="width:160px; height:34px; font-size:12px;">
                <option value="all" ${queueStatusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                <option value="pending" ${queueStatusFilter === 'pending' ? 'selected' : ''}>Pending Verification</option>
                <option value="verified" ${queueStatusFilter === 'verified' ? 'selected' : ''}>Verified Only</option>
              </select>
            </div>
          </div>

          ${queueItems.length === 0 ? `
            <div style="text-align:center; padding:36px; color:var(--text-secondary);">
              No identity verification records match the selected filter.
            </div>
          ` : `
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Patient Name</th>
                    <th>MRN</th>
                    <th>MEDORA Health ID</th>
                    <th>National ID (Ghana Card)</th>
                    <th>Verification Method</th>
                    <th>Identity Status</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${queueItems.map(q => {
                    const status = q.verificationStatus || q.status || 'Pending Verification';
                    const isVerified = status === 'Verified';
                    const method = q.verificationMethod || q.idType || 'Ghana Card (Biometric NIR)';
                    const idNum = q.identityRef || q.idNumber || 'GHA-718294012-3';
                    const healthId = q.healthId || 'MID-GH-829410';
                    const mrn = q.mrn || 'MRN-RECORD';
                    const patientId = q.patientId || q.id;

                    return `
                      <tr>
                        <td>
                          <div style="font-weight:600; color:var(--text-primary);">${window.MedoraComponents.renderPatientNameLink(q.patientName, q.patientId, mrn)}</div>
                          <div style="font-size:11px; color:var(--text-secondary);">${q.notes || 'Front desk registration profile'}</div>
                        </td>
                        <td class="text-mono" style="font-size:12px;">${mrn}</td>
                        <td class="text-mono" style="font-size:12px; font-weight:600; color:var(--text-primary);">
                          ${healthId}
                        </td>
                        <td class="text-mono" style="font-size:12px; font-weight:600;">
                          ${idNum}
                        </td>
                        <td style="font-size:12px;">
                          ${method}
                        </td>
                        <td>
                          <span class="badge ${isVerified ? 'badge-success' : 'badge-warning'}">
                            ${isVerified ? '<span class="badge-dot"></span>' : ''}${status}
                          </span>
                        </td>
                        <td style="text-align:right;">
                          <div class="table-actions" style="justify-content:flex-end; gap:6px;">
                            ${!isVerified ? `
                              <button class="btn btn-primary btn-sm" onclick="MedoraActions.openVerifyIdentityModal('${patientId}')" title="Verify Ghana Card NIA Biometrics">
                                ${icons.get('shieldCheck')} Verify Ghana Card
                              </button>
                            ` : ''}
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openVerifyHealthIdModal('${patientId}')" title="Validate Medora Health ID in National MPI">
                              Verify Health ID
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewIdentityDetailsModal('${q.id}')">
                              View Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        `;
      }

      // TAB 2: Duplicate Detection & Identity Matching
      if (activeTab === 'duplicates') {
        let dups = duplicates;

        if (duplicateSearchTerm) {
          const q = duplicateSearchTerm.toLowerCase();
          dups = dups.filter(d =>
            (d.patientName || '').toLowerCase().includes(q) ||
            (d.conflictingName || d.duplicateWith || '').toLowerCase().includes(q) ||
            (d.mrn || '').toLowerCase().includes(q) ||
            (d.conflictingMrn || '').toLowerCase().includes(q) ||
            (d.healthId || '').toLowerCase().includes(q)
          );
        }

        return `
          <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div>
              <h3 style="font-size:15px; font-weight:600; margin:0 0 2px 0;">Duplicate Detection & Identity Matching</h3>
              <div style="font-size:12px; color:var(--text-secondary);">
                Automated matching compares phonetic names, date of birth, phone numbers, and Ghana Card bio-identifiers. Compare records side-by-side prior to submitting a merge request.
              </div>
            </div>

            <!-- Search input -->
            <div>
              <input type="text" class="form-control" id="duplicate-search-input" placeholder="Search flagged duplicates..." value="${duplicateSearchTerm}" style="width:240px; height:34px; font-size:12px;" />
            </div>
          </div>

          ${dups.length === 0 ? `
            <div style="text-align:center; padding:36px; color:var(--text-secondary);">
              No duplicate patient records match the search filter.
            </div>
          ` : `
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Flagged Patient</th>
                    <th>Conflicting Record</th>
                    <th>Identity Match Metric</th>
                    <th>Conflicting Parameters / Criteria</th>
                    <th>Detection Date</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${dups.map(d => {
                    const metric = d.matchMetric || d.riskScore || '96% Match';
                    const isHigh = metric.includes('98%') || metric.includes('High');
                    const riskBadgeClass = isHigh ? 'badge-critical' : 'badge-warning';

                    return `
                      <tr>
                        <td>
                          <div style="font-weight:600; color:var(--text-primary);">${window.MedoraComponents.renderPatientNameLink(d.patientName, d.patientId, d.mrn)}</div>
                          <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${d.mrn} • ${d.healthId}</div>
                        </td>
                        <td>
                          <div style="font-weight:600; color:#111111;">${d.conflictingName || d.duplicateWith}</div>
                          <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${d.conflictingMrn || 'Duplicate Index'}</div>
                        </td>
                        <td>
                          <span class="badge ${riskBadgeClass}" style="font-weight:700;">
                            ${metric}
                          </span>
                        </td>
                        <td style="font-size:12px; max-width:240px;">
                          ${d.conflictingParameters || d.notes || 'Identical phone number & matching Ghana Card hash'}
                        </td>
                        <td style="font-size:12px;">
                          <div>${d.detectionDate || 'Recent'}</div>
                          ${d.status && d.status !== 'Pending Review' ? `<span class="badge ${d.status.includes('Merged') ? 'badge-success' : 'badge-warning'}" style="font-size:10px; margin-top:3px; display:inline-block;">${d.status}</span>` : ''}
                        </td>
                        <td style="text-align:right;">
                          <div class="table-actions" style="justify-content:flex-end; gap:6px;">
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openDuplicateComparisonModal('${d.id}')" title="Side-by-side Demographic Comparison">
                              Compare Records
                            </button>
                            ${d.status === 'Merged & Retired' ? `
                              <button class="btn btn-secondary btn-sm" disabled style="opacity:0.6; cursor:not-allowed;">
                                ${icons.get('check')} Merged
                              </button>
                            ` : `
                              <button class="btn btn-primary btn-sm" onclick="MedoraActions.openRequestMergeModal('${d.id}')" title="Submit Merge Request for Supervisor Authorization">
                                ${d.status === 'Merge Pending Sign-off' ? 'Pending Sign-off' : 'Request Merge'}
                              </button>
                            `}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        `;
      }

      // TAB 3: Merge Requests (Supervisor Authorization Governance)
      if (activeTab === 'merges') {
        const merges = mergeReqs;

        return `
          <div style="margin-bottom:14px;">
            <h3 style="font-size:15px; font-weight:600; margin:0 0 2px 0;">Merge Requests (Supervisor Authorization)</h3>
            <div style="font-size:12px; color:var(--text-secondary);">
              Administrative merge requests submitted by front-desk receptionists require Clinical Records Supervisor authorization before records are permanently unified in the Master Patient Index.
            </div>
          </div>

          ${merges.length === 0 ? `
            <div style="text-align:center; padding:36px; color:var(--text-secondary);">
              No merge requests currently logged for this facility.
            </div>
          ` : `
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Source Duplicate (To Retire)</th>
                    <th>Target Primary Master</th>
                    <th>Submitted By & Date</th>
                    <th>Authorization Status</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${merges.map(m => `
                    <tr>
                      <td class="text-mono" style="font-weight:700;">${m.id}</td>
                      <td>
                        <div style="font-weight:600; color:#111111;">${m.sourceDuplicate}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${m.reason}</div>
                      </td>
                      <td>
                        <div style="font-weight:600; color:#111111;">${m.targetMaster}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">Primary Master Record</div>
                      </td>
                      <td>
                        <div style="font-size:12px; font-weight:500;">${m.submittedBy}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${m.submissionDate}</div>
                      </td>
                      <td>
                        <span class="badge ${m.status && m.status.includes('Authorized') ? 'badge-success' : 'badge-warning'}">
                          ${m.status || 'Pending Supervisor Sign-off'}
                        </span>
                      </td>
                      <td style="text-align:right;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewMergeStatusModal('${m.id}')">
                            View Merge Request Status
                          </button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        `;
      }

      return '';
    }

    function attachEvents() {
      // Tab Switching
      container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      // Temp Search
      const tempSearch = container.querySelector('#temp-search-input');
      if (tempSearch) {
        tempSearch.oninput = (e) => {
          tempSearchTerm = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
          const inp = container.querySelector('#temp-search-input');
          if (inp) { inp.focus(); inp.setSelectionRange(tempSearchTerm.length, tempSearchTerm.length); }
        };
      }

      // Queue Search & Filter
      const queueSearch = container.querySelector('#queue-search-input');
      if (queueSearch) {
        queueSearch.oninput = (e) => {
          queueSearchTerm = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
        };
      }

      const queueFilter = container.querySelector('#queue-status-filter');
      if (queueFilter) {
        queueFilter.onchange = (e) => {
          queueStatusFilter = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
        };
      }

      // Duplicate Search
      const dupSearch = container.querySelector('#duplicate-search-input');
      if (dupSearch) {
        dupSearch.oninput = (e) => {
          duplicateSearchTerm = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
        };
      }
    }

    function attachSubEvents() {
      const tempSearch = container.querySelector('#temp-search-input');
      if (tempSearch) {
        tempSearch.oninput = (e) => {
          tempSearchTerm = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
          const inp = container.querySelector('#temp-search-input');
          if (inp) { inp.focus(); inp.setSelectionRange(tempSearchTerm.length, tempSearchTerm.length); }
        };
      }
      const queueSearch = container.querySelector('#queue-search-input');
      if (queueSearch) {
        queueSearch.oninput = (e) => {
          queueSearchTerm = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
        };
      }
      const queueFilter = container.querySelector('#queue-status-filter');
      if (queueFilter) {
        queueFilter.onchange = (e) => {
          queueStatusFilter = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
        };
      }
      const dupSearch = container.querySelector('#duplicate-search-input');
      if (dupSearch) {
        dupSearch.oninput = (e) => {
          duplicateSearchTerm = e.target.value;
          const card = container.querySelector('#identity-tab-content-card');
          if (card) card.innerHTML = renderTabContent();
          attachSubEvents();
        };
      }
    }

    updateView();
  }

  return { render };
})();
