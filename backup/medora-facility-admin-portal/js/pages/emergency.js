/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — EMERGENCY WORKFLOW (HADM-P1-036)
 * Critical Module: High-visibility urgent red alerts, audible alert demo (Web Audio),
 * persistent visual indicator, response team coordination, and strict clinical triage boundary.
 */

window.MedoraEmergencyPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'queue';

  function playAlertTone() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) throw new Error('Web Audio API unavailable');
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
      comp.showToast('Audible emergency alert tone played.', 'warning');
    } catch (e) {
      comp.showToast('Audio playback blocked by browser; persistent visual alert remains active.', 'warning');
    }
  }

  function render(container, subTab) {
    if (subTab && ['queue', 'critical', 'escalations', 'referrals'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();
    const canEdit = store.hasPermission('Emergency Workflow', 'edit');
    const canRegister = store.hasPermission('Emergency Workflow', 'create') || canEdit;

    const criticalActive = state.emergencyQueue.filter(e => e.isCritical && e.responseStatus !== 'Resolved');

    let filtered = state.emergencyQueue;
    if (activeTab === 'critical') filtered = state.emergencyQueue.filter(e => e.isCritical);
    if (activeTab === 'escalations') filtered = state.emergencyQueue.filter(e => e.escalationStatus && e.escalationStatus !== 'None');
    const emergencyReferrals = state.emergencyQueue
      .filter(e => e.referralStatus && e.referralStatus !== 'None')
      .map((e, idx) => ({
        refId: `ERF-2026-${String(idx + 11).padStart(2, '0')}`,
        emgId: e.id,
        patientId: e.patientId,
        originDeptId: e.departmentId,
        receivingFacility: e.receivingFacility || 'Korle-Bu National Trauma Center',
        priority: e.priority,
        coordinationStatus: e.referralStatus,
        referralDateTime: e.arrivalTime,
        emgRecord: e
      }));

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Emergency Workflow</h1>
          <p class="page-subtitle">Coordinate emergency response teams, escalations, and referrals without performing clinical triage.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-test-emergency-audio">
            ${icons.get('volume')} Test Audible Alert
          </button>
          ${canRegister ? `<button type="button" class="btn btn-danger btn-sm" id="btn-register-temp-emg">${icons.get('plus')} Register Emergency Arrival</button>` : ''}
        </div>
      </div>

      ${criticalActive.length ? `
        <div class="emergency-urgent-banner" role="alert">
          <div>
            <div class="emergency-title">
              <span class="emergency-pulse-dot"></span>
              ${icons.get('alertTriangle')}
              ${criticalActive.length} ACTIVE CRITICAL EMERGENCY — PERSISTENT VISUAL ALERT
            </div>
            <div style="font-size:12px; margin-top:4px;">
              Acknowledging an alert records operational awareness only and does not resolve the emergency. Clinical stabilization remains with licensed Emergency Physicians.
            </div>
          </div>
          <span class="badge badge-critical" style="background:#DC2626;color:#fff;font-weight:700;">PRIORITY LEVEL 1</span>
        </div>
      ` : ''}

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'queue' ? 'active' : ''}" data-tab="queue">Emergency Queue (${state.emergencyQueue.length})</button>
        <button class="tab-btn ${activeTab === 'critical' ? 'active' : ''}" data-tab="critical">Critical Patients (${state.emergencyQueue.filter(e => e.isCritical).length})</button>
        <button class="tab-btn ${activeTab === 'escalations' ? 'active' : ''}" data-tab="escalations">Active Escalations</button>
        <button class="tab-btn ${activeTab === 'referrals' ? 'active' : ''}" data-tab="referrals">Emergency Referrals (${emergencyReferrals.length})</button>
      </div>

      ${activeTab === 'referrals' ? `
        <div class="card">
          <div class="card-header">
            <div class="card-title">${icons.get('referrals')}<span>Emergency Referrals</span></div>
            <span class="text-sub">Operational referral logistics only — clinical referral decisions remain with physicians</span>
          </div>
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Referral Ref</th>
                  <th>Patient Identifier</th>
                  <th>Originating Dept</th>
                  <th>Receiving Facility / Dept</th>
                  <th>Priority</th>
                  <th>Coordination Status</th>
                  <th>Referral Date & Time</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${emergencyReferrals.length ? emergencyReferrals.map(ref => {
                  const pat = store.getPatient(ref.patientId);
                  const dept = store.getDepartment(ref.originDeptId);
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${ref.refId}</td>
                      <td>
                        <div style="font-weight:600;">${pat ? pat.name : ref.patientId}</div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${pat ? (pat.mrn || pat.medoraHealthId) : ''}</div>
                      </td>
                      <td>${dept ? dept.name : ref.originDeptId}</td>
                      <td>${ref.receivingFacility}</td>
                      <td><span class="badge ${ref.priority.includes('Critical') ? 'badge-critical' : 'badge-warning'}">${ref.priority}</span></td>
                      <td><span class="badge badge-info">${ref.coordinationStatus}</span></td>
                      <td class="text-mono" style="font-size:12px;">${ref.referralDateTime}</td>
                      <td style="text-align:right;">
                        <button type="button" class="btn btn-secondary btn-sm btn-emg-details" data-id="${ref.emgId}">View Details</button>
                      </td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="8" style="text-align:center; padding:18px; color:var(--text-secondary);">No active emergency referrals.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('emergency')}<span>Emergency Operations Register</span></div>
          <span class="text-sub">Clinical triage & treatment decisions restricted to medical staff</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Ref ID</th>
                <th>Patient Identifier</th>
                <th>Department</th>
                <th>Clinical Priority</th>
                <th>Response Team</th>
                <th>Arrival</th>
                <th>Escalation / Status</th>
                <th style="text-align:right;">Operational Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(emg => {
                const pat = store.getPatient(emg.patientId);
                const dept = store.getDepartment(emg.departmentId);
                const team = emg.assignedTeamId ? state.healthcareTeams.find(t => t.id === emg.assignedTeamId) : null;
                const prioBadge = emg.isCritical ? 'badge-critical' : (emg.priority === 'Awaiting Clinical Triage' ? 'badge-neutral' : 'badge-warning');
                return `
                  <tr class="${emg.isCritical ? 'emergency-row-critical' : ''}">
                    <td class="text-mono" style="font-weight:700; color:${emg.isCritical ? '#991B1B' : 'inherit'};">${emg.id}</td>
                    <td>
                      <div style="font-weight:600;">${pat ? pat.name : emg.patientId}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${pat ? pat.medoraHealthId : ''} ${pat && pat.isTemporaryEmergency ? '• TEMP ID' : (pat && pat.isProvisionalEmergency ? '• PROVISIONAL' : '')}</div>
                    </td>
                    <td>${dept ? dept.name : emg.departmentId}</td>
                    <td>
                      <span class="badge ${prioBadge}" style="${emg.isCritical ? 'background:#DC2626;color:#fff;' : ''}">
                        ${emg.priority}
                      </span>
                    </td>
                    <td>${team ? team.name : '<span style="color:var(--text-secondary);">Coordination Desk (Unassigned)</span>'}</td>
                    <td style="font-size:12px;">${emg.arrivalTime}</td>
                    <td>
                      <div style="font-size:12px; font-weight:600;">${emg.escalationStatus && emg.escalationStatus !== 'None' ? emg.escalationStatus : (emg.operationalUrgency || 'Standard Coordination')}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">
                        ${emg.responseStatus} • ${emg.acknowledged ? 'Acknowledged' : '<strong style="color:#B91C1C;">Unacknowledged</strong>'}
                      </div>
                    </td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm btn-emg-details" data-id="${emg.id}">Details</button>
                      ${canEdit && !emg.acknowledged ? `<button type="button" class="btn btn-danger btn-sm btn-emg-ack" data-id="${emg.id}">Acknowledge</button>` : ''}
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm btn-emg-coord" data-id="${emg.id}">Coordinate</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
      `}
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    document.getElementById('btn-test-emergency-audio')?.addEventListener('click', playAlertTone);

    document.getElementById('btn-register-temp-emg')?.addEventListener('click', () => {
      openRegisterEmergencyModal(store, store.getState());
    });

    container.querySelectorAll('.btn-emg-ack').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const item = s.emergencyQueue.find(e => e.id === id);
          if (item) {
            item.acknowledged = true;
            store.addAuditLog('Emergency Event', 'Emergency & Trauma', 'Acknowledged', `Alert ${id} acknowledged by administrator (emergency remains active).`);
          }
        });
        comp.showToast(`Alert ${id} acknowledged. Emergency remains open until clinical resolution.`, 'info');
      });
    });

    container.querySelectorAll('.btn-emg-details').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const emg = state.emergencyQueue.find(e => e.id === id);
        if (!emg) return;
        const pat = store.getPatient(emg.patientId);
        const dept = store.getDepartment(emg.departmentId);
        const team = state.healthcareTeams.find(t => t.id === emg.assignedTeamId);
        comp.openModal({
          title: `Emergency Operational Details — ${emg.id}`,
          width: '620px',
          bodyHtml: `
            <div style="display:flex; flex-direction:column; gap:16px;">
              <div style="border:1px solid var(--border-light); border-radius:8px; padding:14px;">
                <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin-bottom:10px;">Patient & Emergency Information</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 16px; font-size:12.5px;">
                  <div><div style="color:var(--text-secondary); font-size:11px;">Emergency Reference</div><strong class="text-mono">${emg.id}</strong></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Patient / Temp Identifier</div><strong>${pat ? pat.name : emg.patientId}</strong></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Hospital MRN / Medora ID</div><span class="text-mono">${pat ? (pat.mrn || pat.medoraHealthId) : 'Pending'}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Arrival Date & Time</div><span class="text-mono">${emg.arrivalTime}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Assigned Department</div><span>${dept ? dept.name : emg.departmentId}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Clinical Priority (Clinical Staff)</div><span class="badge ${emg.isCritical ? 'badge-critical' : 'badge-warning'}">${emg.priority}</span></div>
                </div>
              </div>

              <div style="border:1px solid var(--border-light); border-radius:8px; padding:14px;">
                <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin-bottom:10px;">Response Coordination</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 16px; font-size:12.5px;">
                  <div><div style="color:var(--text-secondary); font-size:11px;">Assigned Response Team</div><strong>${team ? team.name : 'Emergency Coordination Desk (Unassigned)'}</strong></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Arrival Mode</div><span>${emg.arrivalMode || 'Not Specified'}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Operational Urgency</div><span>${emg.operationalUrgency || 'Standard Emergency Coordination'}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Escalation Status</div><span>${emg.escalationStatus}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Operational Response Status</div><span>${emg.responseStatus}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Acknowledgement Status</div><span>${emg.acknowledged ? 'Acknowledged' : 'Unacknowledged'}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Referral Coordination</div><span>${emg.referralStatus || 'None'}</span></div>
                  <div><div style="color:var(--text-secondary); font-size:11px;">Identity Verification</div><span>${pat && pat.isTemporaryEmergency ? 'Pending Identification' : (pat && pat.isProvisionalEmergency ? 'Provisional — Reception Completion' : 'Verified / Registered')}</span></div>
                  ${emg.administrativeNotes ? `<div style="grid-column:1 / -1;"><div style="color:var(--text-secondary); font-size:11px;">Administrative Notes</div><span>${emg.administrativeNotes}</span></div>` : ''}
                </div>
              </div>

              ${comp.renderRestrictedNotice('Clinical Access Restriction', 'Clinical triage notes, diagnoses, prescriptions, and vital signs are restricted to licensed Emergency Physicians and Nursing Staff.')}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    container.querySelectorAll('.btn-emg-coord').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const emg = state.emergencyQueue.find(e => e.id === id);
        comp.openModal({
          title: `Coordinate Response — ${emg.id}`,
          bodyHtml: `
            <form id="form-coord-emg">
              <div class="form-group">
                <label class="form-label">Assign / Notify Response Team</label>
                <select class="form-control" id="coord-team">
                  <option value="" ${!emg.assignedTeamId ? 'selected' : ''}>Unassigned — Emergency Coordination Desk</option>
                  ${state.healthcareTeams.filter(t => t.status === 'Active').map(t => `<option value="${t.id}" ${t.id === emg.assignedTeamId ? 'selected' : ''}>${t.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Escalation Action</label>
                <select class="form-control" id="coord-esc">
                  <option value="Escalated to Trauma Lead">Escalate to Trauma Lead</option>
                  <option value="External Trauma Referral Coordinating">Coordinate External Referral</option>
                  <option value="Standard Escalation">Standard Escalation</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Operational Response Status</label>
                <select class="form-control" id="coord-status">
                  <option value="Awaiting Response" ${emg.responseStatus === 'Awaiting Response' ? 'selected' : ''}>Awaiting Response</option>
                  <option value="Active Response" ${emg.responseStatus === 'Active Response' ? 'selected' : ''}>Active Response</option>
                  <option value="Stabilized / Monitoring" ${emg.responseStatus === 'Stabilized / Monitoring' ? 'selected' : ''}>Stabilized / Monitoring</option>
                  <option value="Resolved" ${emg.responseStatus === 'Resolved' ? 'selected' : ''}>Resolved (Clinical Clearance Confirmed)</option>
                </select>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Update Coordination</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('form-coord-emg').addEventListener('submit', (e) => {
              e.preventDefault();
              store.update(s => {
                const target = s.emergencyQueue.find(x => x.id === id);
                if (target) {
                  target.assignedTeamId = document.getElementById('coord-team').value;
                  target.escalationStatus = document.getElementById('coord-esc').value;
                  target.responseStatus = document.getElementById('coord-status').value;
                  target.acknowledged = true;
                  store.addAuditLog('Emergency Event', 'Emergency & Trauma', 'Updated', `Coordinated response for ${id}: ${target.escalationStatus} (${target.responseStatus}).`);
                }
              });
              comp.closeModal();
              comp.showToast(`Emergency ${id} coordination updated.`);
            });
          }
        });
      });
    });
  }

  function openRegisterEmergencyModal(store, state) {
    const today = window.MedoraData.dates.today;
    const nowTime = new Date().toTimeString().slice(0, 5);
    const activeDepts = state.departments.filter(d => d.status === 'Active');
    const defaultDeptId = (activeDepts.find(d => d.id === 'DEPT-03') || activeDepts[0])?.id || '';

    const genUniqueId = (prefix, existingSet) => {
      let id;
      do {
        id = prefix + Math.floor(1000 + Math.random() * 8999);
      } while (existingSet.has(id));
      return id;
    };

    const existingEmgIds = new Set(state.emergencyQueue.map(e => e.id));
    let emgRefId;
    do {
      emgRefId = 'EMG-2026-' + Math.floor(10 + Math.random() * 89);
    } while (existingEmgIds.has(emgRefId));

    const existingMedIds = new Set(state.patients.map(p => p.medoraHealthId));
    const provPatId = genUniqueId('PROV-EMG-', existingMedIds);
    const tempPatId = genUniqueId('TEMP-EMG-', existingMedIds);

    const buildTeamOptions = (deptId) => {
      const branchId = state.ui.activeBranchId || 'st-jude';
      const activeTeams = state.healthcareTeams.filter(t => {
        if (t.status !== 'Active') return false;
        if (t.branchId && t.branchId !== branchId) return false;
        const hasActiveMember = (t.memberIds || []).some(mid => {
          const m = store.getStaff(mid);
          return m && m.status !== 'Suspended';
        });
        return !(t.memberIds && t.memberIds.length) || hasActiveMember;
      });
      const deptMatched = deptId ? activeTeams.filter(t => t.departmentId === deptId) : activeTeams;
      const pool = deptMatched.length ? deptMatched : activeTeams;
      return [{
        value: '',
        label: 'Unassigned — Notify Emergency Coordination Desk',
        meta: 'Desk',
        searchText: 'unassigned emergency coordination desk'
      }].concat(pool.map(t => {
        const d = store.getDepartment(t.departmentId);
        return {
          value: t.id,
          label: `${t.name}${d ? ` (${d.name})` : ''}`,
          meta: t.id,
          searchText: `${t.name} ${t.id} ${d ? d.name : ''}`
        };
      }));
    };

    const firstPatient = state.patients[0] || null;

    comp.openModal({
      title: 'Register Emergency Arrival',
      width: '700px',
      bodyHtml: `
        <form id="form-new-emg" style="max-height:74vh; overflow-y:auto; padding-right:4px;">
          <div class="form-group">
            <label class="form-label">Patient Type <span class="required">*</span></label>
            <select class="form-control" id="emg-pat-type" required>
              <option value="Existing Registered Patient">Existing Registered Patient</option>
              <option value="New Identified Patient">New Identified Patient</option>
              <option value="Unidentified Emergency Patient">Unidentified Emergency Patient</option>
            </select>
          </div>

          <div id="emg-sec-existing" style="padding:12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; margin-bottom:14px;">
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Search Existing Patient (Name, MRN, Medora Health ID, or Phone) <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'emg-existing-pat',
                value: firstPatient ? firstPatient.id : '',
                placeholder: 'Search patient by name, MRN, Medora ID or phone...',
                searchPlaceholder: 'Type Name, MRN, Medora Health ID or Phone...',
                options: state.patients.map(p => ({
                  value: p.id,
                  label: `${p.name} (${p.mrn || p.medoraHealthId})`,
                  meta: p.medoraHealthId,
                  searchText: `${p.name} ${p.mrn || ''} ${p.medoraHealthId || ''} ${p.phone || ''}`
                }))
              })}
            </div>
            <div id="emg-existing-summary" class="split-grid-3" style="font-size:12px; background:#fff; border:1px solid var(--border-light); border-radius:6px; padding:8px 10px;"></div>
          </div>

          <div id="emg-sec-new" style="display:none; padding:12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; margin-bottom:14px;">
            <div class="split-grid-2">
              <div class="form-group">
                <label class="form-label">Patient Full Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="emg-new-name" placeholder="e.g. Samuel Boateng" />
              </div>
              <div class="form-group">
                <label class="form-label">Gender <span class="required">*</span></label>
                <select class="form-control" id="emg-new-gender">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Unspecified">Unspecified</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Date of Birth (if known)</label>
                <input type="date" class="form-control" id="emg-new-dob" />
              </div>
              <div class="form-group">
                <label class="form-label">Estimated Age (if DOB unknown)</label>
                <input type="text" class="form-control" id="emg-new-age" placeholder="e.g. 38 yrs" />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Number (if available)</label>
                <input type="text" class="form-control" id="emg-new-phone" placeholder="e.g. +233 24 000 0000" />
              </div>
              <div class="form-group">
                <label class="form-label">Guardian / Emergency Contact (if available)</label>
                <input type="text" class="form-control" id="emg-new-guardian" placeholder="Name & phone if available" />
              </div>
              <div class="form-group" style="grid-column:1 / -1; margin-bottom:4px;">
                <label class="form-label">Provisional Patient ID</label>
                <input type="text" class="form-control text-mono" id="emg-new-prov-id" value="${provPatId}" readonly />
                <div class="text-sub" style="margin-top:4px;">Reception staff can complete remaining registration &amp; verification details later.</div>
              </div>
            </div>
          </div>

          <div id="emg-sec-unidentified" style="display:none; padding:12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; margin-bottom:14px;">
            <div class="split-grid-2">
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Temporary Patient Label <span class="required">*</span></label>
                <input type="text" class="form-control" id="emg-temp-label" value="Unidentified Patient (Trauma-02)" placeholder="e.g. Unidentified Male (Trauma-02)" />
              </div>
              <div class="form-group">
                <label class="form-label">Gender (if known)</label>
                <select class="form-control" id="emg-temp-gender">
                  <option value="Unspecified">Unspecified</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Estimated Age (if known)</label>
                <input type="text" class="form-control" id="emg-temp-age" placeholder="e.g. ~30-40 yrs" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Temporary Patient ID</label>
                <input type="text" class="form-control text-mono" id="emg-temp-id" value="${tempPatId}" readonly />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Identity Verification Status</label>
                <input type="text" class="form-control" value="Pending Identification" readonly />
              </div>
            </div>
          </div>

          <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin:4px 0 8px;">Emergency Arrival Information</div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Emergency Reference ID</label>
              <input type="text" class="form-control text-mono" id="emg-ref-id" value="${emgRefId}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Arrival Mode <span class="required">*</span></label>
              <select class="form-control" id="emg-arrival-mode" required>
                <option value="Ambulance">Ambulance</option>
                <option value="Self-arrival">Self-arrival</option>
                <option value="Brought by Others">Brought by Others</option>
                <option value="Facility Transfer">Facility Transfer</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Arrival Date</label>
              <input type="date" class="form-control" id="emg-arrival-date" value="${today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Arrival Time</label>
              <input type="time" class="form-control" id="emg-arrival-time" value="${nowTime}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Receiving Department <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'emg-dept',
                value: defaultDeptId,
                placeholder: 'Select receiving department...',
                searchPlaceholder: 'Search department...',
                options: activeDepts.map(d => ({ value: d.id, label: d.name, meta: d.code || d.id, searchText: `${d.name} ${d.code || ''}` }))
              })}
            </div>
            <div class="form-group" id="emg-team-wrap">
              <label class="form-label">Assigned Response Team</label>
              ${comp.renderSearchableSelect({
                id: 'emg-team',
                value: '',
                placeholder: 'Unassigned — Notify Emergency Coordination Desk',
                searchPlaceholder: 'Search response team...',
                options: buildTeamOptions(defaultDeptId)
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Operational Urgency <span class="required">*</span></label>
              <select class="form-control" id="emg-urgency" required>
                <option value="Immediate Response Required">Immediate Response Required</option>
                <option value="Standard Emergency Coordination">Standard Emergency Coordination</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Clinical Priority</label>
              <input type="text" class="form-control" id="emg-clin-prio" value="Awaiting Clinical Triage" readonly />
            </div>
            <div class="form-group" style="grid-column:1 / -1;">
              <label class="form-label">Administrative Notes (Optional)</label>
              <input type="text" class="form-control" id="emg-admin-notes" placeholder="Operational intake notes, ambulance unit, or coordination context..." />
            </div>
          </div>

          <div style="padding:10px 12px; background:var(--surface-muted, #f8fafc); border:1px solid var(--border); border-radius:6px; font-size:11.5px; color:var(--text-secondary); margin-bottom:14px;">
            <strong>Clinical Safety Boundary:</strong> Facility Administrators may activate immediate operational response, notify teams, and escalate coordination, but cannot assign clinical priority levels, perform clinical triage, diagnose patients, or determine treatment. Clinical priority is determined exclusively by authorized Emergency Physicians or Triage Nurses.
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm">Register Emergency Arrival</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        const patTypeEl = document.getElementById('emg-pat-type');
        const secExisting = document.getElementById('emg-sec-existing');
        const secNew = document.getElementById('emg-sec-new');
        const secUnid = document.getElementById('emg-sec-unidentified');
        const summaryEl = document.getElementById('emg-existing-summary');

        const updateExistingSummary = (patId) => {
          const p = store.getPatient(patId);
          if (!p) {
            summaryEl.innerHTML = '<div style="grid-column:1 / -1; color:var(--text-muted);">Select an existing patient to preview details.</div>';
            return;
          }
          summaryEl.innerHTML = `
            <div><div class="text-sub">Patient Name</div><strong>${p.name}</strong></div>
            <div><div class="text-sub">Hospital MRN</div><span class="text-mono">${p.mrn || 'Pending'}</span></div>
            <div><div class="text-sub">Medora Health ID</div><span class="text-mono">${p.medoraHealthId}</span></div>
          `;
        };

        const toggleSections = () => {
          const t = patTypeEl.value;
          secExisting.style.display = t === 'Existing Registered Patient' ? 'block' : 'none';
          secNew.style.display = t === 'New Identified Patient' ? 'block' : 'none';
          secUnid.style.display = t === 'Unidentified Emergency Patient' ? 'block' : 'none';
        };

        const rebindTeamSelect = (deptId) => {
          const wrap = document.getElementById('emg-team-wrap');
          if (!wrap) return;
          const opts = buildTeamOptions(deptId);
          const defaultTeam = opts.length > 1 ? opts[1].value : '';
          wrap.innerHTML = `
            <label class="form-label">Assigned Response Team</label>
            ${comp.renderSearchableSelect({
              id: 'emg-team',
              value: defaultTeam,
              placeholder: 'Unassigned — Notify Emergency Coordination Desk',
              searchPlaceholder: 'Search response team...',
              options: opts
            })}
          `;
          comp.bindSearchableSelects(wrap);
        };

        comp.bindSearchableSelects(overlay, (id, val) => {
          if (id === 'emg-existing-pat') updateExistingSummary(val);
          if (id === 'emg-dept') rebindTeamSelect(val);
        });

        patTypeEl.addEventListener('change', toggleSections);
        toggleSections();
        updateExistingSummary(firstPatient ? firstPatient.id : '');
        rebindTeamSelect(defaultDeptId);

        document.getElementById('form-new-emg').addEventListener('submit', (e) => {
          e.preventDefault();
          const patType = patTypeEl.value;
          const deptId = document.getElementById('emg-dept')?.value || '';
          const teamId = document.getElementById('emg-team')?.value || '';
          const arrivalMode = document.getElementById('emg-arrival-mode').value;
          const arrivalDate = document.getElementById('emg-arrival-date').value || today;
          const arrivalTimeVal = document.getElementById('emg-arrival-time').value || nowTime;
          const urgency = document.getElementById('emg-urgency').value;
          const adminNotes = document.getElementById('emg-admin-notes').value.trim();

          if (!deptId) {
            comp.showToast('Receiving Department is required.', 'error');
            return;
          }

          let targetPatId = '';
          let newPatientObj = null;

          if (patType === 'Existing Registered Patient') {
            targetPatId = document.getElementById('emg-existing-pat')?.value || '';
            if (!targetPatId) {
              comp.showToast('Please select an existing registered patient.', 'error');
              return;
            }
            const activeDup = state.emergencyQueue.find(emg => emg.patientId === targetPatId && emg.responseStatus !== 'Resolved');
            if (activeDup) {
              comp.showToast(`An active emergency encounter (${activeDup.id}) already exists for this patient. Duplicate registration prevented.`, 'error');
              return;
            }
          } else if (patType === 'New Identified Patient') {
            const fullName = document.getElementById('emg-new-name').value.trim();
            const gender = document.getElementById('emg-new-gender').value;
            const dob = document.getElementById('emg-new-dob').value;
            const estAge = document.getElementById('emg-new-age').value.trim();
            const phone = document.getElementById('emg-new-phone').value.trim();
            const guardian = document.getElementById('emg-new-guardian').value.trim();
            if (!fullName) {
              comp.showToast('Patient Full Name is required for a New Identified Patient.', 'error');
              return;
            }
            const matchingExisting = state.patients.find(p => p.name.toLowerCase() === fullName.toLowerCase() && (!phone || p.phone === phone));
            if (matchingExisting) {
              const activeDup = state.emergencyQueue.find(emg => emg.patientId === matchingExisting.id && emg.responseStatus !== 'Resolved');
              if (activeDup) {
                comp.showToast(`An active emergency encounter (${activeDup.id}) already exists for ${matchingExisting.name}.`, 'error');
                return;
              }
            }
            targetPatId = 'PAT-' + Math.floor(2000 + Math.random() * 7000);
            newPatientObj = {
              id: targetPatId,
              medoraHealthId: provPatId,
              mrn: 'SJMC-PROV-' + Math.floor(1000 + Math.random() * 8999),
              name: fullName,
              dob: dob || '',
              age: estAge || (dob ? '' : 'Unknown'),
              gender,
              phone: phone || '',
              noPhone: !phone,
              email: '',
              address: 'Emergency Arrival (Provisional)',
              emergencyContact: guardian || 'Pending Reception Completion',
              insuranceStatus: 'Provisional — Reception Verification Pending',
              tags: ['Emergency Provisional'],
              registrationDate: arrivalDate,
              consentRestricted: false,
              isProvisionalEmergency: true,
              branchId: state.ui.activeBranchId
            };
          } else {
            const tempLabel = document.getElementById('emg-temp-label').value.trim();
            const tempGender = document.getElementById('emg-temp-gender').value;
            const tempAge = document.getElementById('emg-temp-age').value.trim();
            if (!tempLabel) {
              comp.showToast('Temporary Patient Label is required.', 'error');
              return;
            }
            targetPatId = 'PAT-' + Math.floor(2000 + Math.random() * 7000);
            newPatientObj = {
              id: targetPatId,
              medoraHealthId: tempPatId,
              mrn: 'SJMC-EMG-' + Math.floor(1000 + Math.random() * 8999),
              name: tempLabel,
              dob: '',
              age: tempAge || 'Unknown',
              gender: tempGender,
              phone: '',
              noPhone: true,
              email: '',
              address: 'Emergency Arrival',
              emergencyContact: 'Pending Identification',
              insuranceStatus: 'Emergency Unverified',
              tags: ['Emergency Temporary'],
              registrationDate: arrivalDate,
              consentRestricted: false,
              isTemporaryEmergency: true,
              identityVerificationStatus: 'Pending Identification',
              branchId: state.ui.activeBranchId
            };
          }

          const isImmediate = urgency === 'Immediate Response Required';
          const teamObj = teamId ? state.healthcareTeams.find(t => t.id === teamId) : null;

          comp.closeModal();
          store.update(s => {
            if (newPatientObj) s.patients.unshift(newPatientObj);
            s.emergencyQueue.unshift({
              id: emgRefId,
              patientId: targetPatId,
              patientType: patType,
              departmentId: deptId,
              assignedTeamId: teamId,
              priority: 'Awaiting Clinical Triage',
              arrivalDate,
              arrivalTime: `${arrivalDate} ${arrivalTimeVal}`,
              arrivalMode,
              operationalUrgency: urgency,
              escalationStatus: isImmediate ? 'Immediate Operational Response Requested' : 'None',
              responseStatus: 'Awaiting Response',
              acknowledged: false,
              isCritical: false,
              referralStatus: 'None',
              administrativeNotes: adminNotes,
              registeredBy: s.adminProfile.name
            });

            const targetLabel = teamObj ? teamObj.name : 'Emergency Coordination Desk';
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Emergency Alerts',
              title: `${isImmediate ? 'Immediate Response' : 'Emergency Arrival'}: ${emgRefId}`,
              message: `Arrival (${patType}, ${arrivalMode}) queued for ${targetLabel}. Clinical priority: Awaiting Clinical Triage. Reception & clinical teams notified (simulated cross-portal state).`,
              time: `${arrivalDate} ${arrivalTimeVal}`,
              read: false
            });

            store.addAuditLog(
              'Emergency Event',
              'Emergency & Trauma',
              'Created',
              `Registered emergency arrival ${emgRefId} (${patType}, ${arrivalMode}) assigned to ${targetLabel}; Priority: Awaiting Clinical Triage.`
            );
          });

          if (isImmediate) playAlertTone();
          comp.showToast(`Emergency arrival ${emgRefId} registered. ${teamObj ? teamObj.name : 'Emergency Coordination Desk'} notified.`, 'warning');
        });
      }
    });
  }

  return { render };
})();
