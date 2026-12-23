/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — PRIVACY & COMPLIANCE
 * Covers HADM-P1-026 (Consent Management), HADM-P1-032 (Consent Request Workflow),
 * HADM-P1-037 (Exceptional Clinical Access — Critical Module), and HADM-P1-025 (Audit Logs).
 */

window.MedoraPrivacyCompliancePage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'consent';
  let ecaFilter = 'All';
  let auditTypeFilter = 'All';
  let auditSearch = '';
  let timerInterval = null;

  function formatCountdown(expiresAtMs) {
    const diff = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
    const m = String(Math.floor(diff / 60)).padStart(2, '0');
    const s = String(diff % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function render(container, subTab) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    if (subTab && ['consent', 'requests', 'exceptional', 'history', 'audit'].includes(subTab)) {
      activeTab = subTab === 'audit' ? 'history' : subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Consent Management</h1>
          <p class="page-subtitle">Patient consent governance, consent access requests, exceptional clinical access workflow, and consent history.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" id="btn-req-add-access">${icons.get('send')} Request Additional Access</button>
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'consent' ? 'active' : ''}" data-tab="consent">Patient Consent</button>
        <button class="tab-btn ${activeTab === 'requests' ? 'active' : ''}" data-tab="requests">Consent Requests (${state.consentRequests.length})</button>
        <button class="tab-btn ${activeTab === 'exceptional' ? 'active' : ''}" data-tab="exceptional">Exceptional Clinical Access (${state.exceptionalAccessRequests.length})</button>
        <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-tab="history">Consent History</button>
      </div>

      <div id="privacy-tab-content"></div>
    `;

    document.getElementById('btn-req-add-access')?.addEventListener('click', () => openRequestAdditionalAccessModal(store, state));

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    const el = document.getElementById('privacy-tab-content');
    if (activeTab === 'consent') renderConsent(el, store, state);
    if (activeTab === 'requests') renderConsentRequests(el, store, state);
    if (activeTab === 'exceptional') renderExceptionalAccess(el, store, state);
    if (activeTab === 'history') renderConsentHistory(el, store, state);
  }

  function renderConsent(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('compliance')}<span>Patient Consent Metadata</span></div>
          <span class="text-sub">Restricted categories remain masked; consent alone never overrides role boundaries</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Consent ID</th>
                <th>Patient Identifier</th>
                <th>Allowed Categories</th>
                <th>Restricted Categories</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              ${state.consentRecords.map(c => {
                const pat = store.getPatient(c.patientId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${c.id}</td>
                    <td><strong>${pat ? pat.name : c.patientId}</strong> <span class="text-mono" style="font-size:11px;">(${pat ? pat.mrn : ''})</span></td>
                    <td style="font-size:12.5px;">${c.authorizedScope}</td>
                    <td style="font-size:12.5px;">${c.restrictedCategories === 'None' ? 'None' : `<span class="clinical-restricted-mask">${icons.get('lock')} ${c.restrictedCategories}</span>`}</td>
                    <td><span class="badge ${c.status === 'Restricted' ? 'badge-warning' : 'badge-success'}">${c.status}</span></td>
                    <td class="text-mono" style="font-size:12px;">${c.updatedDate}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderConsentRequests(el, store, state) {
    el.innerHTML = `
      <div style="display:flex; justify-content:flex-end; margin-bottom:14px;">
        <button type="button" class="btn btn-primary btn-sm" id="btn-new-consent-req">${icons.get('plus')} Request Clinical / Consent Access</button>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('compliance')}<span>Consent Access Requests</span></div>
          <span class="text-sub">Self-approval is prohibited; submitted requests remain Pending until authorized approval</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr><th>Request ID</th><th>Patient</th><th>Request Type</th><th>Requested Categories</th><th>Reason</th><th>Date</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${state.consentRequests.map(r => {
                const pat = store.getPatient(r.patientId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${r.id}</td>
                    <td><strong>${pat ? pat.name : r.patientId}</strong></td>
                    <td>${r.requestType}</td>
                    <td style="font-size:12px;">${r.categories}</td>
                    <td style="font-size:12px;">${r.reason}</td>
                    <td class="text-mono" style="font-size:12px;">${r.date}</td>
                    <td><span class="badge ${r.status === 'Approved' ? 'badge-success' : (r.status === 'Rejected' ? 'badge-critical' : 'badge-warning')}">${r.status}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-new-consent-req')?.addEventListener('click', () => {
      comp.openModal({
        title: 'Request Clinical / Consent Access',
        bodyHtml: `
          <form id="form-crq">
            <div class="form-group">
              <label class="form-label">Select Patient <span class="required">*</span></label>
              <select class="form-control" id="crq-pat">
                ${state.patients.map(p => `<option value="${p.id}">${p.name} (${p.mrn})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Request Type <span class="required">*</span></label>
              <select class="form-control" id="crq-type">
                <option value="Administrative Billing Audit">Administrative Billing Audit</option>
                <option value="External Referral Coordination">External Referral Coordination</option>
                <option value="Emergency Access Request">Emergency Access Request</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Requested Data Categories <span class="required">*</span></label>
              <input type="text" class="form-control" id="crq-cats" value="Insurance & Billing Summary" required />
            </div>
            <div class="form-group">
              <label class="form-label">Reason / Justification <span class="required">*</span></label>
              <textarea class="form-control" id="crq-reason" rows="2" required></textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Submit Request</button>
            </div>
          </form>
        `,
        onMount: () => {
          document.getElementById('form-crq').addEventListener('submit', (e) => {
            e.preventDefault();
            const newId = 'CRQ-' + Math.floor(300 + Math.random() * 699);
            store.update(s => {
              s.consentRequests.unshift({
                id: newId,
                patientId: document.getElementById('crq-pat').value,
                requestType: document.getElementById('crq-type').value,
                categories: document.getElementById('crq-cats').value.trim(),
                reason: document.getElementById('crq-reason').value.trim(),
                requestedBy: s.adminProfile.name,
                date: window.MedoraData.dates.today,
                status: 'Pending'
              });
              store.addAuditLog('Consent Request', 'Privacy & Compliance', 'Pending', `Submitted consent request ${newId}.`);
            });
            comp.closeModal();
            comp.showToast(`Consent request ${newId} submitted as Pending.`);
          });
        }
      });
    });
  }

  function renderExceptionalAccess(el, store, state) {
    const statuses = ['All', 'Pending Approval', 'Active Temporary Access', 'Expired', 'Revoked', 'Rejected'];
    const filtered = state.exceptionalAccessRequests.filter(r => ecaFilter === 'All' || r.accessStatus === ecaFilter);
    const pendingReqs = state.exceptionalAccessRequests.filter(r => r.accessStatus === 'Pending Approval');

    el.innerHTML = `
      ${comp.renderRestrictedNotice('Exceptional Clinical Access Policy', 'Ordinary Facility Administrators do NOT have permanent clinical access and CANNOT self-approve requests. Access requires external Medical Director / Compliance approval and automatically revokes upon expiry.')}

      <div class="filter-bar" style="margin-top:16px; justify-content:space-between;">
        <div style="display:flex; gap:8px; align-items:center;">
          <select class="form-control" id="eca-status-filter">
            ${statuses.map(st => `<option value="${st}" ${ecaFilter === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-request-eca">${icons.get('plus')} Request Clinical Access</button>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div class="card-title">${icons.get('lock')}<span>Exceptional Clinical Access Requests</span></div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient</th>
                <th>Reason Code & Scope</th>
                <th>Approvals</th>
                <th>Expiry Countdown</th>
                <th>Access Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(r => {
                const pat = store.getPatient(r.patientId);
                const isActive = r.accessStatus === 'Active Temporary Access';
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${r.id}</td>
                    <td><strong>${pat ? pat.name : r.patientId}</strong><div class="text-mono" style="font-size:11px;">${pat ? pat.mrn : ''}</div></td>
                    <td>
                      <div style="font-weight:600; font-size:12px;">${r.reasonCode}</div>
                      <div style="font-size:11.5px; color:var(--text-secondary);">${r.scope}</div>
                    </td>
                    <td style="font-size:11.5px;">
                      <div>MD: ${r.medicalDirectorApproval}</div>
                      <div>Comp: ${r.complianceApproval}</div>
                    </td>
                    <td>
                      ${isActive && r.expiresAtMs ? `<span class="countdown-pill" data-expires="${r.expiresAtMs}">${icons.get('clock')} ${formatCountdown(r.expiresAtMs)}</span>` : '<span class="text-muted" style="font-size:12px;">—</span>'}
                    </td>
                    <td><span class="badge ${isActive ? 'badge-mint' : (r.accessStatus === 'Pending Approval' ? 'badge-warning' : 'badge-neutral')}">${r.accessStatus}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      ${isActive ? `
                        <button type="button" class="btn btn-secondary btn-sm btn-eca-view" data-id="${r.id}">View Scoped Data</button>
                        <button type="button" class="btn btn-outline-danger btn-sm btn-eca-revoke" data-id="${r.id}">Revoke</button>
                      ` : '<span class="text-muted" style="font-size:11.5px;">Protected</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Clearly Labelled External Approver Simulation (NOT Self-Approval) -->
      <div class="card" style="padding:16px; border:1px dashed var(--border-color); background:#FAFAFA;">
        <h4 style="margin-bottom:6px;">Authorized Approver Simulation (Medical Director / Compliance Officer)</h4>
        <p class="text-sub" style="margin-bottom:12px;">For frontend demonstration only: simulates external Medical Director + Compliance approval on Pending requests (self-approval is disabled in the administrator workflow).</p>
        ${pendingReqs.length ? pendingReqs.map(pr => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:#fff; border:1px solid var(--border-light); border-radius:6px; margin-bottom:6px; flex-wrap:wrap; gap:8px;">
            <span style="font-size:12.5px;"><strong>${pr.id}</strong> — ${pr.reasonCode} (${pr.scope})</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-success btn-sm btn-sim-approve" data-id="${pr.id}" data-mins="15">Simulate Approve (15m)</button>
              <button type="button" class="btn btn-secondary btn-sm btn-sim-approve" data-id="${pr.id}" data-mins="1">Simulate Approve (1m Demo)</button>
              <button type="button" class="btn btn-danger btn-sm btn-sim-reject" data-id="${pr.id}">Simulate Reject</button>
            </div>
          </div>
        `).join('') : '<div class="text-muted" style="font-size:12px;">No pending requests awaiting external approval.</div>'}
      </div>
    `;

    // Live 1-second timer update for countdown pills
    timerInterval = setInterval(() => {
      el.querySelectorAll('.countdown-pill').forEach(pill => {
        const exp = Number(pill.getAttribute('data-expires'));
        pill.innerHTML = `${icons.get('clock')} ${formatCountdown(exp)}`;
      });
    }, 1000);

    document.getElementById('eca-status-filter')?.addEventListener('change', (e) => {
      ecaFilter = e.target.value;
      renderExceptionalAccess(el, store, store.getState());
    });

    document.getElementById('btn-request-eca')?.addEventListener('click', () => {
      comp.openModal({
        title: 'Request Exceptional Clinical Access',
        bodyHtml: `
          <form id="form-eca">
            <div class="form-group">
              <label class="form-label">Select Patient <span class="required">*</span></label>
              <select class="form-control" id="eca-pat">
                ${state.patients.map(p => `<option value="${p.id}">${p.name} (${p.mrn})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Authorized Reason Code <span class="required">*</span></label>
              <select class="form-control" id="eca-reason">
                <option value="REG-AUDIT-01 (Regulatory Compliance Audit)">REG-AUDIT-01 (Regulatory Compliance Audit)</option>
                <option value="BILL-DISPUTE-02 (Billing Dispute Verification)">BILL-DISPUTE-02 (Billing Dispute Verification)</option>
                <option value="LEGAL-REQ-03 (Authorized Legal Inquiry)">LEGAL-REQ-03 (Authorized Legal Inquiry)</option>
                <option value="EMG-COORD-04 (Emergency Coordination Policy)">EMG-COORD-04 (Emergency Coordination Policy)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Requested Information Scope <span class="required">*</span></label>
              <input type="text" class="form-control" id="eca-scope" value="Admission & Procedure Metadata (Read-Only)" required />
            </div>
            <div class="form-group">
              <label class="form-label">Justification <span class="required">*</span></label>
              <textarea class="form-control" id="eca-just" rows="2" required></textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Submit for Approval</button>
            </div>
          </form>
        `,
        onMount: () => {
          document.getElementById('form-eca').addEventListener('submit', (e) => {
            e.preventDefault();
            const newId = 'ECA-' + Math.floor(600 + Math.random() * 399);
            const reasonCode = document.getElementById('eca-reason').value;
            const patId = document.getElementById('eca-pat').value;
            store.update(s => {
              s.exceptionalAccessRequests.unshift({
                id: newId, patientId: patId, reasonCode,
                scope: document.getElementById('eca-scope').value.trim(),
                justification: document.getElementById('eca-just').value.trim(),
                requestedBy: s.adminProfile.name,
                requestedDate: `${window.MedoraData.dates.today} ${new Date().toTimeString().slice(0,5)}`,
                medicalDirectorApproval: 'Pending', complianceApproval: 'Pending',
                approvalStatus: 'Pending', approvedDurationMins: 0,
                grantedAtMs: null, expiresAtMs: null,
                accessStatus: 'Pending Approval',
                demoProtectedSummary: `Scoped Read-Only Metadata for ${patId} verified under ${reasonCode}. Full clinical notes & prescriptions remain outside scope.`
              });
              store.addAuditLog('Exceptional Access', 'Privacy & Compliance', 'Requested', `Submitted exceptional access request ${newId} for ${patId}.`, reasonCode);
            });
            comp.closeModal();
            comp.showToast(`Request ${newId} submitted (Pending Medical Director / Compliance approval).`);
          });
        }
      });
    });

    el.querySelectorAll('.btn-sim-approve').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const mins = Number(btn.getAttribute('data-mins') || 15);
        store.update(s => {
          const r = s.exceptionalAccessRequests.find(x => x.id === id);
          if (r) {
            r.medicalDirectorApproval = 'Approved (Medical Director Sim)';
            r.complianceApproval = 'Approved (Compliance Sim)';
            r.approvalStatus = 'Approved';
            r.approvedDurationMins = mins;
            r.grantedAtMs = Date.now();
            r.expiresAtMs = Date.now() + (mins * 60 * 1000);
            r.accessStatus = 'Active Temporary Access';
            store.addAuditLog('Exceptional Access', 'Privacy & Compliance', 'Approved', `External approver granted ${mins}m temporary access for ${id}.`, r.reasonCode);
          }
        });
        comp.showToast(`Temporary access granted for ${mins} minute(s). Countdown active.`);
      });
    });

    el.querySelectorAll('.btn-sim-reject').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const r = s.exceptionalAccessRequests.find(x => x.id === id);
          if (r) {
            r.medicalDirectorApproval = 'Rejected';
            r.approvalStatus = 'Rejected';
            r.accessStatus = 'Rejected';
            store.addAuditLog('Exceptional Access', 'Privacy & Compliance', 'Rejected', `External approver rejected ${id}.`, r.reasonCode);
          }
        });
        comp.showToast(`Request ${id} rejected.`, 'warning');
      });
    });

    el.querySelectorAll('.btn-eca-revoke').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const r = s.exceptionalAccessRequests.find(x => x.id === id);
          if (r) {
            r.accessStatus = 'Revoked';
            r.expiresAtMs = Date.now();
            store.addAuditLog('Exceptional Access', 'Privacy & Compliance', 'Revoked', `Manually revoked temporary access ${id}.`, r.reasonCode);
          }
        });
        comp.showToast(`Access ${id} revoked immediately.`);
      });
    });

    el.querySelectorAll('.btn-eca-view').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const r = store.getState().exceptionalAccessRequests.find(x => x.id === id);
        if (!r || r.accessStatus !== 'Active Temporary Access') {
          comp.showToast('Access has expired or been revoked.', 'error');
          return;
        }
        comp.openModal({
          title: `Scoped Temporary View — ${r.id}`,
          width: '480px',
          bodyHtml: `
            <div style="font-size:13px; display:grid; gap:10px;">
              <div><strong>Approved Scope:</strong> ${r.scope}</div>
              <div><strong>Time Remaining:</strong> <span class="countdown-pill">${formatCountdown(r.expiresAtMs)}</span></div>
              <div style="padding:12px; background:var(--secondary-bg); border-radius:6px; border:1px solid var(--border-color);">
                ${r.demoProtectedSummary}
              </div>
              <div class="text-sub">Read-only scoped view. Clinical editing and permanent access remain disabled.</div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function renderConsentHistory(el, store, state) {
    const consentLogs = state.auditLogs.filter(a => a.eventType.includes('Consent') || a.eventType.includes('Exceptional') || a.department === 'Privacy & Compliance');
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('audit')}<span>Consent & Exceptional Access History (${consentLogs.length})</span></div>
          <span class="text-sub">Read-only history • General facility-wide logs are in Settings → Audit & Activity Trail</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr><th>Timestamp</th><th>Event Type</th><th>Actor</th><th>Outcome</th><th>Detail</th></tr>
            </thead>
            <tbody>
              ${consentLogs.length ? consentLogs.map(a => `
                <tr>
                  <td class="text-mono" style="font-size:11.5px;">${a.timestamp}</td>
                  <td><span class="badge badge-neutral">${a.eventType}</span></td>
                  <td style="font-size:12px;">${a.actor}</td>
                  <td><span class="badge ${a.outcome.includes('Approved') || a.outcome.includes('Active') ? 'badge-success' : 'badge-warning'}">${a.outcome}</span></td>
                  <td style="font-size:12px;">${a.detail}</td>
                </tr>
              `).join('') : `<tr><td colspan="5" style="text-align:center; padding:18px; color:var(--text-secondary);">No consent history events recorded yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAuditLogs(el, store, state) {
    const eventTypes = ['All', ...new Set(state.auditLogs.map(a => a.eventType))];
    const filtered = state.auditLogs.filter(a => {
      const mt = auditTypeFilter === 'All' || a.eventType === auditTypeFilter;
      const mq = !auditSearch || a.actor.toLowerCase().includes(auditSearch.toLowerCase()) || a.detail.toLowerCase().includes(auditSearch.toLowerCase());
      return mt && mq;
    });

    el.innerHTML = `
      ${comp.renderRestrictedNotice('Read-Only Append-Only Demonstration Audit Trail', 'Edit and Delete actions are disabled. Restricted clinical payloads are never stored or displayed. Production tamper-evident audit immutability requires backend enforcement.')}

      <div class="filter-bar" style="margin-top:16px;">
        <div class="search-input-wrap">
          ${icons.get('search')}
          <input type="text" class="form-control" id="aud-search" placeholder="Search actor or event metadata..." value="${auditSearch}" />
        </div>
        <select class="form-control" id="aud-type-filter">
          ${eventTypes.map(t => `<option value="${t}" ${auditTypeFilter === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Timestamp</th>
                <th>Event Type</th>
                <th>Acting User</th>
                <th>Department</th>
                <th>Outcome</th>
                <th>Metadata Detail</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(a => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${a.id}</td>
                  <td class="text-mono" style="font-size:11.5px;">${a.timestamp}</td>
                  <td><span class="badge badge-neutral">${a.eventType}</span></td>
                  <td style="font-size:12px;">${a.actor}</td>
                  <td style="font-size:12px;">${a.department}</td>
                  <td><span class="badge badge-mint">${a.outcome}</span></td>
                  <td style="font-size:12px;">${a.detail}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('aud-search')?.addEventListener('input', (e) => { auditSearch = e.target.value; renderAuditLogs(el, store, store.getState()); });
    document.getElementById('aud-type-filter')?.addEventListener('change', (e) => { auditTypeFilter = e.target.value; renderAuditLogs(el, store, store.getState()); });
  }

  function openRequestAdditionalAccessModal(store, state) {
    const admin = state.adminProfile;
    const branchName = store.getActiveBranchName();
    const categories = [
      'Demographics & Contact Information',
      'Appointment & Visit Coordination',
      'Billing & Administrative Records',
      'Insurance Information',
      'Lab & Imaging Scheduling',
      'Admission & Discharge Administrative Records'
    ];
    const firstPat = state.patients[0];

    const getConsentSummary = (patId) => {
      const rec = state.consentRecords.find(c => c.patientId === patId);
      return rec ? `${rec.consentStatus} (${rec.allowedCategories})` : 'Standard Intake Consent';
    };

    const getVerifiedContact = (patId, method) => {
      const p = store.getPatient(patId);
      if (!p) return '';
      if (method === 'Email') return p.email || '';
      return p.noPhone ? '' : (p.phone || '');
    };

    comp.openModal({
      title: 'Request Additional Access — Digital Consent Link',
      width: '660px',
      bodyHtml: `
        <div style="background:#EFF6FF; border:1px solid #BFDBFE; color:#1E3A8A; border-radius:6px; padding:10px 12px; font-size:12px; line-height:1.45; margin-bottom:14px;">
          <strong>Patient-Driven Digital Acceptance:</strong> The patient receives a secure link via SMS or Email to review and approve or reject the requested access. The Facility Administrator cannot approve consent on behalf of the patient. All access remains subject to role-based permissions.
        </div>
        <form id="form-digital-consent">
          <div class="form-group">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'dc-pat',
              value: firstPat ? firstPat.id : '',
              placeholder: 'Search patient by name, Medora ID, MRN or phone...',
              searchPlaceholder: 'Search patient name, Medora ID, MRN, phone...',
              options: state.patients.map(p => ({ value: p.id, label: `${p.name} (${p.mrn})`, meta: p.medoraHealthId, searchText: `${p.name} ${p.mrn} ${p.medoraHealthId} ${p.phone || ''}` }))
            })}
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Consent Type <span class="required">*</span></label>
              <select class="form-control" id="dc-type">
                <option value="Additional Access Consent">Additional Access Consent</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Relevant Facility</label>
              <input type="text" class="form-control" value="${state.hospitalProfile.name}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Branch</label>
              <input type="text" class="form-control" value="${branchName}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Current Consent Status</label>
              <input type="text" class="form-control" id="dc-cur-status" value="${firstPat ? getConsentSummary(firstPat.id) : ''}" readonly />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Consent Purpose <span class="required">*</span></label>
            <textarea class="form-control" id="dc-purpose" rows="2" placeholder="Enter the administrative purpose for requesting additional patient information." required></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Requested Information Categories (Consent Scope) <span class="required">*</span></label>
            <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; background:#FAFAFA; display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              ${categories.map(cat => `
                <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
                  <input type="checkbox" class="dc-cat-cb" value="${cat}" /> <span>${cat}</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Delivery Method <span class="required">*</span></label>
              <select class="form-control" id="dc-method">
                <option value="SMS">SMS (Mobile Text Link)</option>
                <option value="Email">Email (Secure Consent Link)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Patient Verified Contact <span class="required">*</span></label>
              <input type="text" class="form-control" id="dc-contact" value="${firstPat ? getVerifiedContact(firstPat.id, 'SMS') : ''}" readonly />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Requested By</label>
            <input type="text" class="form-control" value="${admin.name} — ${admin.designation}" readonly />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${icons.get('messages')} Send Consent Link</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        const patHidden = document.getElementById('dc-pat');
        const methodEl = document.getElementById('dc-method');
        const contactEl = document.getElementById('dc-contact');
        const curStatusEl = document.getElementById('dc-cur-status');

        const syncPatInfo = () => {
          const patId = patHidden.value;
          const m = methodEl.value;
          curStatusEl.value = getConsentSummary(patId);
          const contact = getVerifiedContact(patId, m);
          contactEl.value = contact || 'No verified contact on file for selected method';
        };

        comp.bindSearchableSelects(overlay, (id) => {
          if (id === 'dc-pat') syncPatInfo();
        });
        methodEl.addEventListener('change', syncPatInfo);

        document.getElementById('form-digital-consent').addEventListener('submit', (e) => {
          e.preventDefault();
          const patId = patHidden.value;
          const purpose = document.getElementById('dc-purpose').value.trim();
          const selectedCats = Array.from(document.querySelectorAll('.dc-cat-cb:checked')).map(c => c.value);
          const contact = getVerifiedContact(patId, methodEl.value);

          if (!patId || !purpose) { comp.showToast('Patient and consent purpose are required.', 'error'); return; }
          if (!selectedCats.length) { comp.showToast('Select at least one permitted information category.', 'error'); return; }
          if (!contact) { comp.showToast('No verified contact available for the selected delivery method.', 'error'); return; }

          const reqId = 'CRQ-' + Math.floor(300 + Math.random() * 699);
          const pat = store.getPatient(patId);
          comp.closeModal();
          store.update(s => {
            s.consentRequests.unshift({
              id: reqId,
              patientId: patId,
              requestType: document.getElementById('dc-type').value,
              categories: selectedCats.join(', '),
              purpose,
              deliveryMethod: methodEl.value,
              contact,
              requestedBy: `${s.adminProfile.name} (${s.adminProfile.designation})`,
              date: window.MedoraData.dates.today,
              status: 'Pending Acceptance'
            });
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Consent Management',
              title: `Digital Consent Link Sent (Simulated): ${reqId}`,
              message: `Sent ${methodEl.value} consent link to ${pat ? pat.name : patId} (${contact}).`,
              time: window.MedoraData.dates.today,
              read: false
            });
            store.addAuditLog('Digital Consent Request', 'Consent Management', 'Pending Acceptance', `Sent simulated ${methodEl.value} consent link (${reqId}) for ${pat ? pat.mrn : patId}.`);
          });
          comp.showToast(`Simulated digital consent link sent (${reqId}). Status: Pending Acceptance.`);
        });
      }
    });
  }

  return { render };
})();
