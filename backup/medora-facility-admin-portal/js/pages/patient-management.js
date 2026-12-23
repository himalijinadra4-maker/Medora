/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — PATIENT MANAGEMENT
 * Covers HADM-P1-007 (Patient Management), HADM-P1-017 (Medical Records Completeness),
 * and HADM-P1-031 (Patient Identity Management & Duplicate Merge).
 */

window.MedoraPatientManagementPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'all';
  let selectedPatientId = null;
  let selectedDupId = null;
  let searchQuery = '';
  let insuranceFilter = 'All';

  // Completeness filters
  let recSearch = '';
  let recStatusFilter = 'All';
  let recReqFilter = 'All';

  function render(container, subTab) {
    if (subTab && ['all', 'register', 'identity', 'records'].includes(subTab)) {
      activeTab = subTab;
      selectedPatientId = null;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    if (selectedPatientId) {
      renderPatientAdminProfile(container, store, state, selectedPatientId);
      return;
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Patient Management</h1>
          <p class="page-subtitle">Administrative patient registry, intake registration, duplicate identity verification, and record completeness.</p>
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all">All Patients (${state.patients.length})</button>
        <button class="tab-btn ${activeTab === 'register' ? 'active' : ''}" data-tab="register">Register Patient</button>
        <button class="tab-btn ${activeTab === 'identity' ? 'active' : ''}" data-tab="identity">Patient Identity (${state.duplicateCandidates.length})</button>
        <button class="tab-btn ${activeTab === 'records' ? 'active' : ''}" data-tab="records">Medical Records (Completeness)</button>
      </div>

      <div id="patient-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        selectedDupId = null;
        render(container);
      });
    });

    const el = document.getElementById('patient-tab-content');
    if (activeTab === 'all') renderAllPatients(el, store, state);
    if (activeTab === 'register') renderRegisterPatient(el, store, state);
    if (activeTab === 'identity') renderIdentityManagement(el, store, state);
    if (activeTab === 'records') renderMedicalRecords(el, store, state);
  }

  // =========================================================================
  // 1. ALL PATIENTS
  // =========================================================================
  function renderAllPatients(el, store, state) {
    const filtered = state.patients.filter(p => {
      const q = searchQuery.toLowerCase();
      const matchQ = !q || p.name.toLowerCase().includes(q) || (p.medoraHealthId || '').toLowerCase().includes(q) || (p.mrn || '').toLowerCase().includes(q) || (p.phone || '').toLowerCase().includes(q);
      const ins = (p.insuranceStatus || '').toLowerCase();
      const matchIns = insuranceFilter === 'All' ||
        (insuranceFilter === 'Insured' && ins.includes('insured')) ||
        (insuranceFilter === 'Self-Pay' && ins.includes('self-pay')) ||
        (insuranceFilter === 'Unverified' && ins.includes('unverified'));
      return matchQ && matchIns;
    });

    el.innerHTML = `
      <div class="filter-bar">
        <div class="search-input-wrap" style="min-width:340px; max-width:360px; flex:0 0 340px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="pat-search" placeholder="Search patient name, ID, MRN or phone..." value="${searchQuery}" />
        </div>
        <select class="form-control" id="pat-ins-filter" style="max-width:210px;">
          <option value="All" ${insuranceFilter === 'All' ? 'selected' : ''}>All Insurance Statuses</option>
          <option value="Insured" ${insuranceFilter === 'Insured' ? 'selected' : ''}>Insured</option>
          <option value="Self-Pay" ${insuranceFilter === 'Self-Pay' ? 'selected' : ''}>Self-Pay</option>
          <option value="Unverified" ${insuranceFilter === 'Unverified' ? 'selected' : ''}>Unverified</option>
        </select>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>Medora Health ID</th>
                <th>Hospital MRN</th>
                <th>Age / Gender</th>
                <th>Contact</th>
                <th>Insurance</th>
                <th>Tags</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(p => `
                <tr>
                  <td>
                    <div style="font-weight:600;">${p.name}</div>
                    ${p.consentRestricted ? '<span class="badge badge-warning" style="font-size:10px;">Consent Restricted</span>' : ''}
                  </td>
                  <td class="text-mono" style="font-size:12px;">${p.medoraHealthId}</td>
                  <td class="text-mono" style="font-size:12px;">${p.mrn}</td>
                  <td>${p.age || '-'} / ${p.gender}</td>
                  <td style="font-size:12px;">${p.noPhone ? '<span class="badge badge-neutral">No-Phone</span>' : (p.phone || '-')}</td>
                  <td style="font-size:12px;">${p.insuranceStatus}</td>
                  <td>${(p.tags || []).map(t => `<span class="badge badge-neutral" style="margin-right:3px;">${t}</span>`).join('')}</td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-secondary btn-sm btn-view-pat" data-id="${p.id}">View Details</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('pat-search')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderAllPatients(el, store, store.getState());
      const sEl = document.getElementById('pat-search');
      if (sEl) { sEl.focus(); sEl.setSelectionRange(sEl.value.length, sEl.value.length); }
    });
    document.getElementById('pat-ins-filter')?.addEventListener('change', (e) => { insuranceFilter = e.target.value; renderAllPatients(el, store, store.getState()); });
    el.querySelectorAll('.btn-view-pat').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedPatientId = btn.getAttribute('data-id');
        render(document.getElementById('module-view'));
      });
    });
  }

  function renderPatientAdminProfile(container, store, state, patId) {
    const p = store.getPatient(patId);
    if (!p) { selectedPatientId = null; render(container); return; }
    const appts = state.appointments.filter(a => a.patientId === p.id);
    const adms = state.admissions.filter(a => a.patientId === p.id);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-back-pats" style="margin-bottom:8px;">${icons.get('chevronLeft')} Back to All Patients</button>
          <h1 class="page-title">${p.name}</h1>
          <p class="page-subtitle">Medora Health ID: <span class="text-mono">${p.medoraHealthId}</span> • Hospital MRN: <span class="text-mono">${p.mrn}</span></p>
        </div>
      </div>

      ${comp.renderRestrictedNotice('Administrative Scope Only', 'Diagnoses, clinical notes, prescriptions, laboratory results, and imaging results are masked and restricted to authorized clinical staff.')}

      <div class="split-grid-2" style="margin-top:16px;">
        <div class="card" style="padding:18px;">
          <h3 style="margin-bottom:12px;">Demographics, Contact & Verification</h3>
          <div style="display:grid; gap:8px; font-size:13px;">
            <div><strong>DOB / Age:</strong> ${p.dob || 'N/A'} (${p.age} yrs)</div>
            <div><strong>Gender:</strong> ${p.gender}</div>
            <div><strong>Phone:</strong> ${p.noPhone ? 'No-Phone Workflow' : (p.phone || 'N/A')}</div>
            <div><strong>Email:</strong> ${p.email || 'Not Provided'}</div>
            <div><strong>Address:</strong> ${p.address}</div>
            <div><strong>Emergency Contact:</strong> ${p.emergencyContact || 'Not Provided'}</div>
            <div><strong>Insurance:</strong> ${p.insuranceStatus}</div>
            <div><strong>Identity Verification:</strong> ${p.isTemporaryEmergency ? '<span class="badge badge-critical">Temporary Emergency Identity</span>' : `<span class="badge badge-success">${p.identityStatus || 'Verified'}</span>`}</div>
            <div><strong>Registration Date:</strong> <span class="text-mono">${p.registrationDate}</span></div>
            <div><strong>Patient Tags:</strong> ${(p.tags || []).map(t => `<span class="badge badge-neutral">${t}</span>`).join(' ') || 'None'}</div>
          </div>
        </div>

        <div class="card" style="padding:18px;">
          <h3 style="margin-bottom:12px;">Permitted Appointments & Admissions</h3>
          <div style="font-size:12.5px; margin-bottom:10px;">
            <strong>Appointments (${appts.length}):</strong>
            ${appts.length ? appts.map(a => `<div style="margin-top:4px;">• ${a.id} — ${a.date} ${a.time} (${a.status})</div>`).join('') : '<div class="text-muted">None</div>'}
          </div>
          <div style="font-size:12.5px;">
            <strong>Admissions (${adms.length}):</strong>
            ${adms.length ? adms.map(a => `<div style="margin-top:4px;">• ${a.id} — ${a.ward} / ${a.bedId} (${a.status})</div>`).join('') : '<div class="text-muted">None</div>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-back-pats').addEventListener('click', () => {
      selectedPatientId = null;
      render(container);
    });
  }

  // =========================================================================
  // 2. REGISTER PATIENT (Reception-Consistent Workflow)
  // =========================================================================
  function renderRegisterPatient(el, store, state) {
    if (!store.hasPermission('Patient Administration', 'create')) {
      el.innerHTML = comp.renderRestrictedNotice('Permission Required', 'Your active role does not allow registering new patients.');
      return;
    }

    el.innerHTML = `
      <div class="card" style="padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div>
            <h3 style="margin:0;">Patient Registration</h3>
            <p class="text-sub" style="margin-top:3px;">Aligned with MEDORA Reception Portal intake workflow. Supports Standard, Existing Medora ID, No-Phone, and Temporary Emergency registration.</p>
          </div>
          <div style="min-width:260px;">
            <label class="form-label" style="margin-bottom:3px;">Registration Mode</label>
            <select class="form-control" id="rp-mode">
              <option value="standard">Standard Patient Registration</option>
              <option value="existing">Existing Medora Patient Registration</option>
              <option value="nophone">No-Phone Registration</option>
              <option value="emergency">Anonymous / Temporary Emergency</option>
            </select>
          </div>
        </div>

        <form id="form-register-patient" novalidate>
          <!-- Section 1: Patient Identity -->
          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em; margin:10px 0 8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
            1. Patient Identity
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Existing Medora Health ID / Lookup</label>
              <div style="display:flex; gap:6px;">
                <input type="text" class="form-control text-mono" id="rp-mhr" placeholder="e.g. MHR-2026-1001 (leave blank if new)" />
                <button type="button" class="btn btn-secondary btn-sm" id="btn-rp-lookup">Lookup</button>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Patient Photo Upload</label>
              <input type="file" class="form-control" id="rp-photo" accept="image/*" />
            </div>
            <div class="form-group">
              <label class="form-label">Full Name <span class="required" id="rp-name-req">*</span></label>
              <input type="text" class="form-control" id="rp-name" placeholder="Patient full legal name" required />
            </div>
            <div class="form-group">
              <label class="form-label">Gender <span class="required">*</span></label>
              <select class="form-control" id="rp-gender" required>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
                <option value="Unknown">Unknown (Emergency)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Date of Birth</label>
              <input type="date" class="form-control" id="rp-dob" />
            </div>
            <div class="form-group">
              <label class="form-label">Age (if DOB unknown)</label>
              <input type="number" class="form-control" id="rp-age" min="0" max="120" placeholder="Years" />
            </div>
          </div>

          <!-- Section 2: Contact & Emergency Contact -->
          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em; margin:12px 0 8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
            2. Contact & Emergency Contact
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input type="text" class="form-control" id="rp-phone" placeholder="+233 24 000 0000" />
              <label style="display:flex; align-items:center; gap:6px; font-size:12px; margin-top:5px;">
                <input type="checkbox" id="rp-nophone" /> No-Phone Registration
              </label>
            </div>
            <div class="form-group">
              <label class="form-label">Email Address (Optional)</label>
              <input type="email" class="form-control" id="rp-email" placeholder="patient@example.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Residential Address</label>
              <input type="text" class="form-control" id="rp-address" placeholder="Street / Neighborhood / City" />
            </div>
            <div class="form-group">
              <label class="form-label">Emergency Contact (Name, Relationship & Phone)</label>
              <input type="text" class="form-control" id="rp-emg-contact" placeholder="e.g. Ama Mensah (Spouse) - +233 24 555 0190" />
            </div>
          </div>

          <!-- Conditional Guardian Section -->
          <div id="rp-guardian-wrap" style="display:none; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; padding:12px; margin-bottom:12px;">
            <div style="font-size:12px; font-weight:600; margin-bottom:8px;">Guardian Information (Minor / Dependent)</div>
            <div class="split-grid-3">
              <div class="form-group">
                <label class="form-label">Guardian Name</label>
                <input type="text" class="form-control" id="rp-guard-name" />
              </div>
              <div class="form-group">
                <label class="form-label">Relationship</label>
                <input type="text" class="form-control" id="rp-guard-rel" placeholder="Parent / Legal Guardian" />
              </div>
              <div class="form-group">
                <label class="form-label">Guardian Phone</label>
                <input type="text" class="form-control" id="rp-guard-phone" />
              </div>
            </div>
          </div>

          <!-- Section 3: Identification & Insurance -->
          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em; margin:12px 0 8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
            3. Identification Documents & Insurance Coverage
          </div>
          <div class="split-grid-3">
            <div class="form-group">
              <label class="form-label">ID Document Type</label>
              <select class="form-control" id="rp-id-type">
                <option value="Ghana Card">Ghana Card (Future-Ready Verification)</option>
                <option value="Passport">Passport</option>
                <option value="Voter ID">Voter ID</option>
                <option value="Driver License">Driver's License</option>
                <option value="None">None Provided</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">ID Number</label>
              <input type="text" class="form-control text-mono" id="rp-id-num" placeholder="GHA-..." />
            </div>
            <div class="form-group">
              <label class="form-label">Coverage Type</label>
              <select class="form-control" id="rp-cov-type">
                <option value="Self-Pay">Self-Pay</option>
                <option value="Insured">Insured</option>
                <option value="Unverified">Unverified</option>
              </select>
            </div>
          </div>

          <div id="rp-ins-details" style="display:none; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; padding:12px; margin-bottom:12px;">
            <div class="split-grid-3">
              <div class="form-group">
                <label class="form-label">Insurance Provider</label>
                <select class="form-control" id="rp-ins-provider">
                  ${(state.masterData['Insurance Providers'] || []).map(i => `<option value="${i.name}">${i.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Policy / Membership Number</label>
                <input type="text" class="form-control text-mono" id="rp-ins-policy" placeholder="POL-..." />
              </div>
              <div class="form-group">
                <label class="form-label">Insurance Card Upload</label>
                <input type="file" class="form-control" id="rp-ins-card" accept="image/*,.pdf" />
              </div>
            </div>
            <div class="text-sub">Uploaded insurance documents remain <strong>Pending Verification</strong> until verified by billing/insurance desk.</div>
          </div>

          <!-- Section 4: Consent & Tags -->
          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em; margin:12px 0 8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
            4. Consent & Administrative Tags
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Consent Status</label>
              <select class="form-control" id="rp-consent">
                <option value="Pending Capture">Pending Capture</option>
                <option value="Signed General Consent">Signed General Consent</option>
                <option value="Emergency Implied Consent">Emergency Implied Consent</option>
                <option value="Restricted / Opt-Out">Restricted / Opt-Out</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Patient Tags (comma-separated)</label>
              <input type="text" class="form-control" id="rp-tags" placeholder="e.g. Outpatient, Priority, VIP" />
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
            <button type="submit" class="btn btn-primary">Complete Registration</button>
          </div>
        </form>
      </div>
    `;

    const modeEl = document.getElementById('rp-mode');
    const dobEl = document.getElementById('rp-dob');
    const ageEl = document.getElementById('rp-age');
    const covEl = document.getElementById('rp-cov-type');
    const noPhoneCb = document.getElementById('rp-nophone');

    const checkGuardian = () => {
      let age = Number(ageEl.value || 0);
      if (dobEl.value) {
        age = new Date().getFullYear() - new Date(dobEl.value).getFullYear();
        ageEl.value = age;
      }
      document.getElementById('rp-guardian-wrap').style.display = (age > 0 && age < 18) ? 'block' : 'none';
    };
    dobEl.addEventListener('change', checkGuardian);
    ageEl.addEventListener('input', checkGuardian);

    covEl.addEventListener('change', () => {
      document.getElementById('rp-ins-details').style.display = covEl.value === 'Insured' ? 'block' : 'none';
    });

    noPhoneCb.addEventListener('change', () => {
      const ph = document.getElementById('rp-phone');
      ph.disabled = noPhoneCb.checked;
      if (noPhoneCb.checked) ph.value = '';
    });

    modeEl.addEventListener('change', () => {
      const m = modeEl.value;
      noPhoneCb.checked = m === 'nophone';
      document.getElementById('rp-phone').disabled = m === 'nophone';
      if (m === 'emergency') {
        document.getElementById('rp-name').value = document.getElementById('rp-name').value || 'Unidentified Emergency Patient';
        document.getElementById('rp-consent').value = 'Emergency Implied Consent';
      }
    });

    document.getElementById('btn-rp-lookup').addEventListener('click', () => {
      const mhr = document.getElementById('rp-mhr').value.trim();
      if (!mhr) { comp.showToast('Enter a Medora Health ID to look up.', 'warning'); return; }
      const existing = state.patients.find(p => p.medoraHealthId.toLowerCase() === mhr.toLowerCase());
      if (!existing) {
        comp.showToast(`No patient found with Medora Health ID ${mhr}.`, 'warning');
        return;
      }
      document.getElementById('rp-name').value = existing.name;
      document.getElementById('rp-dob').value = existing.dob || '';
      document.getElementById('rp-age').value = existing.age || '';
      document.getElementById('rp-gender').value = existing.gender || 'Female';
      document.getElementById('rp-phone').value = existing.phone || '';
      document.getElementById('rp-address').value = existing.address || '';
      document.getElementById('rp-emg-contact').value = existing.emergencyContact || '';
      comp.showToast(`Retrieved existing Medora patient record for ${existing.name}.`, 'info');
    });

    document.getElementById('form-register-patient').addEventListener('submit', (e) => {
      e.preventDefault();
      const mode = modeEl.value;
      const isTemp = mode === 'emergency';
      const name = document.getElementById('rp-name').value.trim() || (isTemp ? 'Unidentified Emergency Patient' : '');
      const mhrInput = document.getElementById('rp-mhr').value.trim();
      const dob = dobEl.value;
      const ageVal = ageEl.value;
      const gender = document.getElementById('rp-gender').value;
      const noPhone = noPhoneCb.checked;
      const phone = noPhone ? '' : document.getElementById('rp-phone').value.trim();
      const email = document.getElementById('rp-email').value.trim();
      const emgContact = document.getElementById('rp-emg-contact').value.trim();

      if (!isTemp && !name) {
        comp.showToast('Full Name is required.', 'error');
        return;
      }
      if (!isTemp && !noPhone && !phone) {
        comp.showToast('Phone Number is required unless No-Phone Registration is selected.', 'error');
        return;
      }

      if (mhrInput && state.patients.some(p => p.medoraHealthId.toLowerCase() === mhrInput.toLowerCase())) {
        comp.showToast(`Existing Medora Health ID ${mhrInput} already registered in this facility (duplicate prevented).`, 'warning');
        return;
      }

      // Check potential duplicate by name + phone or name + dob
      const potentialDup = !isTemp && state.patients.find(p =>
        (p.name.toLowerCase() === name.toLowerCase() && ((phone && p.phone === phone) || (dob && p.dob === dob)))
      );

      const age = ageVal || (dob ? Math.max(0, new Date().getFullYear() - new Date(dob).getFullYear()) : 'Unknown');
      const newId = 'PAT-' + Math.floor(1100 + Math.random() * 8800);
      const mhr = mhrInput || (isTemp ? 'TEMP-EMG-' + Math.floor(1000 + Math.random() * 8999) : 'MHR-2026-' + Math.floor(5000 + Math.random() * 4999));
      const mrn = 'SJMC-' + Math.floor(100000 + Math.random() * 899999);
      const covType = document.getElementById('rp-cov-type').value;
      const insStatus = covType === 'Insured'
        ? `Insured — ${document.getElementById('rp-ins-provider').value} (Pending Verification)`
        : covType;
      const customTags = document.getElementById('rp-tags').value.split(',').map(t => t.trim()).filter(Boolean);
      const tags = Array.from(new Set([...(isTemp ? ['Emergency Temporary'] : []), ...(noPhone ? ['No-Phone'] : []), ...customTags]));
      if (!tags.length) tags.push('New Intake');
      const consentVal = document.getElementById('rp-consent').value;

      store.update(s => {
        s.patients.unshift({
          id: newId, medoraHealthId: mhr, mrn, name, dob, age, gender, phone, noPhone, email,
          address: document.getElementById('rp-address').value.trim() || 'Not Provided',
          emergencyContact: emgContact || (isTemp ? 'Pending Next-of-Kin' : ''),
          insuranceStatus: insStatus,
          idDocType: document.getElementById('rp-id-type').value,
          idDocNumber: document.getElementById('rp-id-num').value.trim(),
          identityStatus: isTemp ? 'Temporary Emergency' : 'Registered',
          tags,
          registrationDate: window.MedoraData.dates.today,
          consentRestricted: consentVal === 'Restricted / Opt-Out',
          isTemporaryEmergency: isTemp,
          branchId: s.ui.activeBranchId
        });
        s.medicalRecordCompleteness.unshift({
          id: 'REC-C' + Math.floor(10 + Math.random() * 89),
          patientId: newId,
          recordStatus: isTemp ? 'Emergency Temporary' : (consentVal === 'Restricted / Opt-Out' ? 'Consent Restricted' : 'Incomplete'),
          documentAvailability: 'Intake Registered — Consent ' + consentVal,
          requestStatus: consentVal === 'Signed General Consent' ? 'Complete' : 'Pending Signature',
          missingCount: consentVal === 'Signed General Consent' ? 0 : 1
        });
        if (potentialDup) {
          s.duplicateCandidates.unshift({
            id: 'DUP-' + Math.floor(100 + Math.random() * 899),
            primaryPatientId: potentialDup.id,
            confidenceScore: 88,
            status: 'Pending Review',
            matchingFields: ['Full Name', ...(phone ? ['Phone'] : []), ...(dob ? ['DOB'] : [])],
            conflictingFields: ['Hospital MRN'],
            duplicateRecord: {
              name, dob: dob || 'N/A', gender, phone: phone || 'N/A',
              medoraHealthId: mhr, mrn, address: document.getElementById('rp-address').value.trim() || 'Not Provided'
            }
          });
        }
        store.addAuditLog('Patient Registration', 'Patient Management', 'Created', `Registered ${name} (${mhr} / ${mrn}).`);
      });

      comp.openModal({
        title: 'Registration Complete — Printable Slip',
        width: '480px',
        bodyHtml: `
          <div class="printable-slip" style="padding:12px; border:1px solid var(--border-color); border-radius:6px;">
            <div style="text-align:center; font-weight:700; font-size:15px;">${state.hospitalProfile.name}</div>
            <div style="text-align:center; font-size:11.5px; color:var(--text-secondary); margin-bottom:10px;">Patient Registration Slip</div>
            <div class="slip-row"><span class="slip-label">Patient Name</span><span class="slip-val">${name}</span></div>
            <div class="slip-row"><span class="slip-label">Medora Health ID</span><span class="slip-val text-mono">${mhr}</span></div>
            <div class="slip-row"><span class="slip-label">Hospital MRN</span><span class="slip-val text-mono">${mrn}</span></div>
            <div class="slip-row"><span class="slip-label">Insurance</span><span class="slip-val">${insStatus}</span></div>
            <div class="slip-row"><span class="slip-label">Registration Date</span><span class="slip-val">${window.MedoraData.dates.today}</span></div>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">${icons.get('printer')} Print Slip</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-slip-done">Done</button>
        `,
        onMount: () => {
          document.getElementById('btn-slip-done').addEventListener('click', () => {
            comp.closeModal();
            activeTab = 'all';
            render(document.getElementById('module-view'));
          });
        }
      });
    });
  }

  // =========================================================================
  // 3. PATIENT IDENTITY & DUPLICATE MERGE
  // =========================================================================
  function renderIdentityManagement(el, store, state) {
    if (selectedDupId) {
      const dup = state.duplicateCandidates.find(d => d.id === selectedDupId);
      const primary = dup ? store.getPatient(dup.primaryPatientId) : null;
      if (!dup || !primary) { selectedDupId = null; renderIdentityManagement(el, store, state); return; }

      el.innerHTML = `
        <div style="margin-bottom:14px;">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-back-dups">${icons.get('chevronLeft')} Back to Duplicate Queue</button>
        </div>
        <div class="card" style="padding:18px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <div>
              <h3 style="margin:0;">Side-by-Side Identity Verification (${dup.id})</h3>
              <div class="text-sub">Demonstration Confidence Score: <strong>${dup.confidenceScore}%</strong> • Status: <span class="badge badge-warning">${dup.status}</span></div>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-dup-not">Not a Duplicate</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-dup-verify">Request Verification</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-dup-merge">Confirm Merge</button>
            </div>
          </div>

          <div class="duplicate-compare-grid">
            <div class="card" style="padding:14px;">
              <h4 style="margin-bottom:10px;">Existing Patient Record</h4>
              <div style="display:grid; gap:6px; font-size:12.5px;">
                <div class="compare-field-conflict"><strong>Name:</strong> ${primary.name}</div>
                <div class="compare-field-match"><strong>DOB:</strong> ${primary.dob || 'N/A'}</div>
                <div class="compare-field-match"><strong>Gender:</strong> ${primary.gender}</div>
                <div class="compare-field-match"><strong>Phone:</strong> ${primary.phone || 'N/A'}</div>
                <div class="compare-field-conflict"><strong>Medora ID / MRN:</strong> ${primary.medoraHealthId} / ${primary.mrn}</div>
                <div><strong>Address:</strong> ${primary.address}</div>
                <div><strong>Reg. Date:</strong> ${primary.registrationDate}</div>
              </div>
            </div>
            <div class="card" style="padding:14px;">
              <h4 style="margin-bottom:10px;">Potential Duplicate Record</h4>
              <div style="display:grid; gap:6px; font-size:12.5px;">
                <div class="compare-field-conflict"><strong>Name:</strong> ${dup.duplicateRecord.name}</div>
                <div class="compare-field-match"><strong>DOB:</strong> ${dup.duplicateRecord.dob}</div>
                <div class="compare-field-match"><strong>Gender:</strong> ${dup.duplicateRecord.gender}</div>
                <div class="compare-field-match"><strong>Phone:</strong> ${dup.duplicateRecord.phone}</div>
                <div class="compare-field-conflict"><strong>Medora ID / MRN:</strong> ${dup.duplicateRecord.medoraHealthId} / ${dup.duplicateRecord.mrn}</div>
                <div><strong>Address:</strong> ${dup.duplicateRecord.address}</div>
              </div>
            </div>
          </div>
          <div style="margin-top:12px; font-size:12px; color:var(--text-secondary);">
            <strong>Matching Fields:</strong> ${dup.matchingFields.join(', ')} • <strong>Conflicting Fields:</strong> ${dup.conflictingFields.join(', ')}
          </div>
        </div>
      `;

      document.getElementById('btn-back-dups').addEventListener('click', () => { selectedDupId = null; renderIdentityManagement(el, store, state); });
      document.getElementById('btn-dup-not').addEventListener('click', () => {
        store.update(s => {
          const item = s.duplicateCandidates.find(x => x.id === dup.id);
          if (item) item.status = 'Marked Not a Duplicate';
          store.addAuditLog('Identity Verification', 'Patient Identity', 'Resolved', `Marked ${dup.id} as not a duplicate.`);
        });
        selectedDupId = null;
        comp.showToast('Marked as not a duplicate.');
      });
      document.getElementById('btn-dup-verify').addEventListener('click', () => {
        store.update(s => {
          const item = s.duplicateCandidates.find(x => x.id === dup.id);
          if (item) item.status = 'Verification Requested';
          store.addAuditLog('Identity Verification', 'Patient Identity', 'Requested', `Requested identity verification for ${dup.id}.`);
        });
        comp.showToast('Identity verification requested.');
      });
      document.getElementById('btn-dup-merge').addEventListener('click', () => {
        comp.openModal({
          title: 'Confirm Authorized Record Merge',
          width: '480px',
          bodyHtml: `
            <p style="font-size:12.5px; margin-bottom:10px;">
              Merging <strong>${dup.duplicateRecord.mrn}</strong> into primary record <strong>${primary.name} (${primary.mrn})</strong>.
              Historical identifiers, invoices, appointments, and consent records will be preserved.
            </p>
            <div class="form-group">
              <label class="form-label">Merge Reason <span class="required">*</span></label>
              <input type="text" class="form-control" id="merge-reason" placeholder="e.g. Verified same patient via national ID" required />
            </div>
            <label style="display:flex; align-items:center; gap:6px; font-size:12px; margin-top:8px;">
              <input type="checkbox" id="merge-auth-cb" /> I confirm identity verification has been completed.
            </label>
          `,
          footerHtml: `
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-exec-merge">Confirm Merge</button>
          `,
          onMount: () => {
            document.getElementById('btn-exec-merge').addEventListener('click', () => {
              const reason = document.getElementById('merge-reason').value.trim();
              const checked = document.getElementById('merge-auth-cb').checked;
              if (!reason || !checked) {
                comp.showToast('Provide a merge reason and confirm identity verification.', 'error');
                return;
              }
              store.update(s => {
                const item = s.duplicateCandidates.find(x => x.id === dup.id);
                if (item) item.status = 'Merged (Historical Refs Preserved)';
                s.recordMergeHistory.unshift({
                  primaryPatientId: primary.mrn,
                  mergedPatientId: dup.duplicateRecord.mrn,
                  mergeDate: window.MedoraData.dates.today,
                  authorizedUser: s.adminProfile.name,
                  mergeReason: reason,
                  outcome: 'Merged — Historical IDs Preserved'
                });
                store.addAuditLog('Patient Merge', 'Patient Identity', 'Merged', `Merged ${dup.duplicateRecord.mrn} into ${primary.mrn}. Reason: ${reason}`);
              });
              selectedDupId = null;
              comp.closeModal();
              comp.showToast('Records merged and recorded in Merge History.');
            });
          }
        });
      });
      return;
    }

    el.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div class="card-title">${icons.get('identity')}<span>Duplicate Patient Detection Queue</span></div>
          <span class="text-sub">Manual verification required — automatic merges are disabled</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Primary Patient</th>
                <th>Potential Duplicate</th>
                <th>Confidence (Demo)</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.duplicateCandidates.map(d => {
                const p = store.getPatient(d.primaryPatientId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${d.id}</td>
                    <td><strong>${p ? p.name : d.primaryPatientId}</strong><div class="text-mono" style="font-size:11px;">${p ? p.mrn : ''}</div></td>
                    <td><strong>${d.duplicateRecord.name}</strong><div class="text-mono" style="font-size:11px;">${d.duplicateRecord.mrn}</div></td>
                    <td><span class="badge badge-neutral">${d.confidenceScore}%</span></td>
                    <td><span class="badge ${d.status.includes('Merged') ? 'badge-success' : 'badge-warning'}">${d.status}</span></td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm btn-review-dup" data-id="${d.id}">Review Side-by-Side</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${state.recordMergeHistory.length ? `
        <div class="card">
          <div class="card-header"><div class="card-title">${icons.get('audit')}<span>Record Merge History</span></div></div>
          <div class="table-wrapper">
            <table class="table">
              <thead><tr><th>Primary ID</th><th>Merged ID</th><th>Merge Date</th><th>Authorized User</th><th>Reason</th><th>Outcome</th></tr></thead>
              <tbody>
                ${state.recordMergeHistory.map(m => `
                  <tr>
                    <td class="text-mono">${m.primaryPatientId}</td>
                    <td class="text-mono">${m.mergedPatientId}</td>
                    <td class="text-mono">${m.mergeDate}</td>
                    <td>${m.authorizedUser}</td>
                    <td>${m.mergeReason}</td>
                    <td><span class="badge badge-success">${m.outcome}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;

    el.querySelectorAll('.btn-review-dup').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedDupId = btn.getAttribute('data-id');
        renderIdentityManagement(el, store, store.getState());
      });
    });
  }

  // =========================================================================
  // 4. MEDICAL RECORDS (COMPLETENESS) — Simplified (No Summary Cards)
  // =========================================================================
  function renderMedicalRecords(el, store, state) {
    const filtered = state.medicalRecordCompleteness.filter(r => {
      const p = store.getPatient(r.patientId);
      const q = recSearch.toLowerCase();
      if (q && !(p && (p.name.toLowerCase().includes(q) || p.medoraHealthId.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q)))) return false;
      if (recStatusFilter !== 'All' && r.recordStatus !== recStatusFilter) return false;
      if (recReqFilter !== 'All' && r.requestStatus !== recReqFilter) return false;
      return true;
    });

    el.innerHTML = `
      <div class="filter-bar" style="gap:12px; flex-wrap:wrap; align-items:center; margin-bottom:14px;">
        <div class="search-input-wrap" style="flex:0 1 300px; min-width:260px; max-width:320px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="rec-search" placeholder="Search patient name, MRN or Medora ID" value="${recSearch}" />
        </div>
        <select class="form-control" id="rec-status-filter" style="max-width:190px;">
          <option value="All">All Record Statuses</option>
          <option value="Complete" ${recStatusFilter === 'Complete' ? 'selected' : ''}>Complete</option>
          <option value="Incomplete" ${recStatusFilter === 'Incomplete' ? 'selected' : ''}>Incomplete</option>
          <option value="Consent Restricted" ${recStatusFilter === 'Consent Restricted' ? 'selected' : ''}>Consent Restricted</option>
          <option value="Emergency Temporary" ${recStatusFilter === 'Emergency Temporary' ? 'selected' : ''}>Emergency Temporary</option>
        </select>
        <select class="form-control" id="rec-req-filter" style="max-width:190px;">
          <option value="All">All Request Statuses</option>
          <option value="Complete" ${recReqFilter === 'Complete' ? 'selected' : ''}>Complete</option>
          <option value="Pending Signature" ${recReqFilter === 'Pending Signature' ? 'selected' : ''}>Pending Signature</option>
          <option value="Document Requested" ${recReqFilter === 'Document Requested' ? 'selected' : ''}>Document Requested</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-rec-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('fileText')}<span>Operational Record Completeness (${filtered.length})</span></div>
          <span class="text-sub">Clinical notes, diagnoses, prescriptions, and test results are NOT exposed</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Identifier</th>
                <th>Record Status</th>
                <th>Document Availability (Metadata)</th>
                <th>Request Status</th>
                <th>Missing Docs</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(r => {
                const p = store.getPatient(r.patientId);
                return `
                  <tr>
                    <td><strong>${p ? p.name : r.patientId}</strong> <span class="text-mono" style="font-size:11px;">(${p ? p.mrn : ''})</span></td>
                    <td><span class="badge ${r.recordStatus === 'Complete' ? 'badge-success' : (r.recordStatus === 'Consent Restricted' ? 'badge-neutral' : 'badge-warning')}">${r.recordStatus}</span></td>
                    <td style="font-size:12.5px;">${r.documentAvailability}</td>
                    <td style="font-size:12.5px;">${r.requestStatus}</td>
                    <td>${r.missingCount}</td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-xs btn-rec-details" data-id="${r.id}">View Details</button>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="6" style="text-align:center; padding:18px; color:var(--text-muted);">No matching patient completeness records.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('rec-search')?.addEventListener('input', (e) => {
      recSearch = e.target.value;
      renderMedicalRecords(el, store, store.getState());
      const sEl = document.getElementById('rec-search');
      if (sEl) { sEl.focus(); sEl.setSelectionRange(sEl.value.length, sEl.value.length); }
    });
    document.getElementById('rec-status-filter')?.addEventListener('change', (e) => { recStatusFilter = e.target.value; renderMedicalRecords(el, store, store.getState()); });
    document.getElementById('rec-req-filter')?.addEventListener('change', (e) => { recReqFilter = e.target.value; renderMedicalRecords(el, store, store.getState()); });
    document.getElementById('btn-rec-clear')?.addEventListener('click', () => {
      recSearch = ''; recStatusFilter = 'All'; recReqFilter = 'All';
      renderMedicalRecords(el, store, store.getState());
    });

    el.querySelectorAll('.btn-rec-details').forEach(btn => {
      btn.addEventListener('click', () => {
        const rec = state.medicalRecordCompleteness.find(x => x.id === btn.getAttribute('data-id'));
        if (!rec) return;
        const p = store.getPatient(rec.patientId);
        const isComplete = rec.recordStatus === 'Complete' || Number(rec.missingCount || 0) === 0;
        const isRestricted = rec.recordStatus === 'Consent Restricted';
        const isEmergency = rec.recordStatus === 'Emergency Temporary' || (p && p.isTemporaryEmergency);

        const checklist = [
          { name: 'Signed General Consent Form', available: isComplete || (rec.documentAvailability || '').includes('Consent Signed'), status: isComplete ? 'Verified' : 'Missing' },
          { name: 'Government Photo ID Copy', available: !isEmergency && (isComplete || (p && p.idDocNumber)), status: isEmergency ? 'Pending Identity Verification' : (isComplete ? 'Verified' : 'Missing') },
          ...(p && (p.insuranceStatus || '').includes('Insured') ? [{ name: 'Insurance Membership Card', available: isComplete, status: isComplete ? 'Verified' : 'Pending Verification' }] : [])
        ];
        const missingDocs = checklist.filter(d => !d.available).map(d => d.name);
        const alreadyRequested = rec.requestedDoc || '';

        const fieldCell = (lbl, val) => `
          <div>
            <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:3px;">${lbl}</div>
            <div style="font-size:13px; color:var(--text-primary); font-weight:500;">${val}</div>
          </div>
        `;

        comp.openModal({
          title: `Record Completeness — ${p ? p.name : rec.patientId}`,
          width: '620px',
          bodyHtml: `
            <div style="padding:6px; display:grid; gap:18px;">
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
                  Patient Information
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
                  ${fieldCell('Patient Name', p ? p.name : rec.patientId)}
                  ${fieldCell('Hospital MRN', `<span class="text-mono">${p ? p.mrn : 'Not recorded'}</span>`)}
                  ${fieldCell('Record Status', `<span class="badge ${isComplete ? 'badge-success' : (isRestricted ? 'badge-neutral' : 'badge-warning')}">${rec.recordStatus}</span>`)}
                  ${fieldCell('Last Updated', `<span class="text-mono">${rec.lastUpdated || window.MedoraData.dates.today}</span>`)}
                </div>
              </div>

              ${isRestricted ? comp.renderRestrictedNotice('Consent Restrictions Preserved', 'Restricted clinical records are never treated as missing administrative documents. Use Consent Management for additional access requests.') : ''}
              ${isEmergency ? `<div style="padding:10px 12px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; font-size:12.5px; color:var(--warning-text);"><strong>Temporary Emergency Identity:</strong> Emergency care is never blocked by incomplete documentation. Connect identity reconciliation under <a href="#/patient-management/identity" onclick="window.MedoraComponents.closeModal()" style="color:inherit; text-decoration:underline;">Patient Identity</a>.</div>` : ''}

              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
                  Document Checklist
                </div>
                <div class="table-wrapper">
                  <table class="table">
                    <thead><tr><th>Document Name</th><th>Availability Status</th><th>Verification Status</th></tr></thead>
                    <tbody>
                      ${checklist.map(d => `
                        <tr>
                          <td><strong>${d.name}</strong></td>
                          <td><span class="badge ${d.available ? 'badge-success' : 'badge-warning'}">${d.available ? 'Available' : 'Missing'}</span></td>
                          <td style="font-size:12px;">${d.status}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
                  Request Information
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:12px;">
                  ${fieldCell('Missing Documents Count', rec.missingCount)}
                  ${fieldCell('Request Status', `<span class="badge ${rec.requestStatus === 'Complete' ? 'badge-success' : 'badge-warning'}">${rec.requestStatus}</span>`)}
                  ${alreadyRequested ? fieldCell('Requested Document', alreadyRequested) : ''}
                  ${rec.requestDate ? fieldCell('Request Date', `<span class="text-mono">${rec.requestDate}</span>`) : ''}
                </div>
                ${isComplete || !missingDocs.length ? `
                  <div style="font-size:12.5px; color:var(--mint-text); background:var(--mint-bg); border:1px solid var(--mint-border); padding:8px 12px; border-radius:6px;">
                    All required administrative documents are available.
                  </div>
                ` : `
                  <div style="display:flex; gap:8px; align-items:flex-end; flex-wrap:wrap;">
                    <div style="flex:1; min-width:240px;">
                      <label class="form-label">Request Missing Administrative Document</label>
                      <select class="form-control" id="req-missing-doc">
                        ${missingDocs.map(doc => `<option value="${doc}" ${alreadyRequested === doc ? 'disabled' : ''}>${doc}${alreadyRequested === doc ? ' (Pending Request)' : ''}</option>`).join('')}
                      </select>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" id="btn-send-doc-req">Send Request</button>
                  </div>
                `}
              </div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`,
          onMount: () => {
            document.getElementById('btn-send-doc-req')?.addEventListener('click', () => {
              const docName = document.getElementById('req-missing-doc').value;
              if (alreadyRequested && alreadyRequested === docName && rec.requestStatus === 'Document Requested') {
                comp.showToast(`A pending request for ${docName} already exists.`, 'warning');
                return;
              }
              comp.closeModal();
              store.update(s => {
                const target = s.medicalRecordCompleteness.find(x => x.id === rec.id);
                if (target) {
                  target.requestStatus = 'Document Requested';
                  target.requestedDoc = docName;
                  target.requestDate = window.MedoraData.dates.today;
                  target.lastUpdated = window.MedoraData.dates.today;
                }
                s.notifications.unshift({
                  id: 'NTF-' + Math.floor(100 + Math.random() * 899),
                  category: 'Document Request',
                  title: `Missing Document Requested: ${p ? p.name : rec.patientId}`,
                  message: `Requested ${docName} via Reception / Patient Communication workflow.`,
                  time: window.MedoraData.dates.today,
                  read: false
                });
                store.addAuditLog('Record Completeness', 'Patient Management', 'Requested', `Requested missing administrative document (${docName}) for ${p ? p.mrn : rec.patientId}.`);
              });
              comp.showToast(`Requested ${docName}.`);
            });
          }
        });
      });
    });
  }

  return { render };
})();
