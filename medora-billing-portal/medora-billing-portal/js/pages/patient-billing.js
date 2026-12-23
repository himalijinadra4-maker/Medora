/**
 * MEDORA BILLING PORTAL — PATIENT BILLING WORKSPACE
 * Covers BILL-P1-003 (Patient Billing), BILL-P1-004 (Automatic Charge Capture),
 * BILL-P1-017 (Patient Financial History), OPD Billing, IPD Billing,
 * Automatic Bed & Room Charge Calculation, and Consolidated Final Discharge Billing.
 */

window.PatientBillingPage = (function() {
  'use strict';

  let activeTab = 'opd'; // 'opd' | 'ipd' | 'capture' | 'history'
  let searchQuery = '';
  let deptFilter = 'all';
  let statusFilter = 'all';
  let captureToday = false;
  let typeFilter = 'all';

  function patientMatchesQuery(pt, q, extraIds = []) {
    if (!q) return true;
    const state = MedoraStore.getState();
    const pInvs = state.invoices.filter(i => i.patientId === pt.id).map(i => i.id);
    const pEncs = state.opdEncounters.filter(e => e.patientId === pt.id);
    const pAdms = state.admissions.filter(a => a.patientId === pt.id).map(a => a.id);
    const fields = [
      pt.name,
      pt.id,
      pt.universalMedoraId,
      pt.temporaryPatientId,
      pt.localPatientId,
      pt.mrn,
      pt.phone,
      ...pInvs,
      ...pEncs.map(e => e.id),
      ...pEncs.map(e => e.appointmentId),
      ...pAdms,
      ...extraIds
    ];
    return fields.some(f => f && String(f).toLowerCase().includes(q));
  }

  function render(container, params = {}) {
    if (params.tab === 'ipd') return MedoraRouter.navigate('ipd-discharge');
    if (params && params.tab && ['opd', 'ipd', 'capture', 'history'].includes(params.tab)) {
      activeTab = params.tab;
      captureToday = params.date === 'today';
      statusFilter = 'all';
      deptFilter = 'all';
    }

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const opdEncounters = MedoraStore.getFacilityRecords(state.opdEncounters);
    const admissions = MedoraStore.getFacilityRecords(state.admissions);
    const charges = MedoraStore.getFacilityRecords(state.capturedCharges).filter(c =>
      !captureToday || c.serviceDate?.slice(0, 10) === MedoraData.today && c.status !== 'Cancelled');
    const patients = MedoraStore.getFacilityRecords(state.patients);

    const departments = [...new Set(charges.map(c => c.department).filter(Boolean))];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Patient Billing</h1>
          <p class="page-subtitle">Outpatient (OPD) encounters, inpatient (IPD) bed & service accounts, automatic charge capture, and patient financial history.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="PatientBillingPage.openChargeCaptureModal()">
            ${ic('plus')} Add Billable Charge
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="InvoicesPage.openGenerateInvoiceModal()">
            ${ic('invoices')} Generate Invoice
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button type="button" class="tab-btn ${activeTab === 'opd' ? 'active' : ''}" onclick="PatientBillingPage.switchTab('opd')">
          OPD Billing <span class="tab-count">${opdEncounters.length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'capture' ? 'active' : ''}" onclick="PatientBillingPage.switchTab('capture')">
          Charge Management <span class="tab-count">${charges.length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="PatientBillingPage.switchTab('history')">
          Patient Financial History <span class="tab-count">${patients.length}</span>
        </button>
      </div>

      <div class="filter-bar">
        <div class="search-input-wrapper">
          <span class="search-icon">${ic('search')}</span>
          <input type="text" class="form-control" id="pb-search" placeholder="Search name, ID, MRN, phone, appt, invoice, encounter..." value="${esc(searchQuery)}" />
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <select class="form-control" id="pb-dept" style="width:auto; min-width:140px;">
            <option value="all">All Departments</option>
            ${departments.map(d => `<option value="${esc(d)}" ${deptFilter === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
          </select>
          <select class="form-control" id="pb-status" style="width:auto; min-width:140px;">
            <option value="all">All Statuses</option>
            <option value="Paid" ${statusFilter === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Partially Paid" ${statusFilter === 'Partially Paid' ? 'selected' : ''}>Partially Paid</option>
            <option value="Unpaid" ${statusFilter === 'Unpaid' ? 'selected' : ''}>Unpaid</option>
            <option value="Pending" ${statusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
          </select>
          ${activeTab === 'history' ? `
            <select class="form-control" id="pb-type" style="width:auto; min-width:120px;">
              <option value="all">All Types</option>
              <option value="OPD" ${typeFilter === 'OPD' ? 'selected' : ''}>OPD</option>
              <option value="IPD" ${typeFilter === 'IPD' ? 'selected' : ''}>IPD</option>
              <option value="Emergency" ${typeFilter === 'Emergency' ? 'selected' : ''}>Emergency</option>
            </select>
          ` : ''}
        </div>
      </div>

      <div class="table-wrapper">
        <div class="table-responsive">
          ${renderTabTable(opdEncounters, admissions, charges, patients, fmt, esc)}
        </div>
      </div>
    `;

    const sInp = container.querySelector('#pb-search');
    if (sInp) {
      sInp.oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
      if (params && params.focus === 'search') {
        setTimeout(() => sInp.focus(), 50);
      }
    }
    const dSel = container.querySelector('#pb-dept');
    if (dSel) dSel.onchange = (e) => { deptFilter = e.target.value; render(container); };
    const stSel = container.querySelector('#pb-status');
    if (stSel) stSel.onchange = (e) => { statusFilter = e.target.value; render(container); };
    const tSel = container.querySelector('#pb-type');
    if (tSel) tSel.onchange = (e) => { typeFilter = e.target.value; render(container); };
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`patient-billing?tab=${tab}`);
  }

  function returnToList() {
    MedoraRouter.navigate(`patient-billing?tab=${activeTab}`);
  }

  function renderTabTable(opdEncounters, admissions, charges, patients, fmt, esc) {
    const q = searchQuery.toLowerCase().trim();
    const state = MedoraStore.getState();

    if (activeTab === 'opd') {
      const rows = opdEncounters.filter(enc => {
        const pt = MedoraStore.getPatientById(enc.patientId) || {};
        if (deptFilter !== 'all' && enc.department !== deptFilter) return false;
        return patientMatchesQuery(pt, q, [enc.id, enc.appointmentId]);
      });

      return `
        <table class="table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Medora ID / MRN</th>
              <th>Encounter</th>
              <th>Doctor & Visit</th>
              <th>Consult / Add'l</th>
              <th>Invoice</th>
              <th>Status</th>
              <th>Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--text-secondary);">No OPD encounters match the current filters.</td></tr>` : rows.map(enc => {
              const pt = MedoraStore.getPatientById(enc.patientId) || {};
              const encCharges = state.capturedCharges.filter(c => c.encounterId === enc.id);
              const addlCharges = encCharges.filter(c => c.category !== 'Consultation Fee' && c.category !== 'Follow-up Consultation' && c.category !== 'Telemedicine Billing').reduce((s, c) => s + c.amount, 0);
              const inv = state.invoices.find(i => i.encounterId === enc.id && i.status !== 'Cancelled' && !(i.invoiceType || '').includes('Subscription'));
              const payStatus = inv ? inv.status : 'Not Invoiced';
              if (statusFilter !== 'all' && !payStatus.toLowerCase().includes(statusFilter.toLowerCase())) return '';
              const outstanding = inv ? inv.outstandingBalance : encCharges.filter(c => c.status !== 'Pending Service').reduce((s, c) => s + c.amount, 0);
              const receipt = inv ? state.receipts.find(r => r.invoiceId === inv.id) : null;

              return `
                <tr>
                  <td>${MedoraComponents.renderPatientNameLink(enc.patientName, enc.patientId)}</td>
                  <td class="text-mono" style="font-size:11px;">${esc(pt.universalMedoraId || pt.id)}<br/><span class="text-sub">${esc(pt.mrn || '')}</span></td>
                  <td class="text-mono semibold">${esc(enc.id)}<br/><span class="text-sub">${esc(enc.date)}</span></td>
                  <td>${esc(enc.doctor)}<br/><span class="text-sub">${esc(enc.consultationType)} · ${esc(enc.department)}</span></td>
                  <td class="amount-cell">${fmt(enc.consultationFee)}<br/><span class="text-sub">+${fmt(addlCharges)}</span></td>
                  <td>${inv ? `<span class="text-mono semibold">${esc(inv.id)}</span>` : MedoraComponents.renderBadge('Pending Invoice')}</td>
                  <td>${MedoraComponents.renderBadge(payStatus)}</td>
                  <td class="amount-cell">${fmt(outstanding)}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(enc.patientId)}')">View Details</button>
                      ${!inv ? `<button type="button" class="btn btn-primary btn-sm" onclick="InvoicesPage.openGenerateInvoiceModal('${enc.patientId}', '${enc.id}', 'OPD Invoice')">Generate Invoice</button>` : ''}
                      ${inv ? `<button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${inv.id}')">View Invoice</button>` : ''}
                      ${inv && inv.outstandingBalance > 0 && inv.status !== 'Draft' ? `<button type="button" class="btn btn-primary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal('${inv.id}')">Record Payment</button>` : ''}
                      ${receipt ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openReceiptModal('${receipt.id}')">Receipt</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'ipd') {
      const rows = admissions.filter(adm => {
        const pt = MedoraStore.getPatientById(adm.patientId) || {};
        return patientMatchesQuery(pt, q, [adm.id]);
      });

      return `
        <table class="table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Medora ID / MRN</th>
              <th>Admission</th>
              <th>Ward / Bed & Rate</th>
              <th>Accumulated</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--text-secondary);">No inpatient admissions match the filter.</td></tr>` : rows.map(adm => {
              const pt = MedoraStore.getPatientById(adm.patientId) || {};
              const bedTotal = adm.bedOccupancyHistory.reduce((s, b) => s + b.amount, 0);
              const svcTotal = state.capturedCharges.filter(c => c.encounterId === adm.encounterId).reduce((s, c) => s + c.amount, 0);
              const totalAccumulated = MedoraStore.roundMoney(bedTotal + svcTotal);
              const invs = state.invoices.filter(i => i.encounterId === adm.encounterId && i.status !== 'Cancelled' && i.status !== 'Draft');
              const paid = MedoraStore.roundMoney(invs.reduce((s, i) => s + i.paidAmount, 0));
              const balance = MedoraStore.roundMoney(Math.max(0, totalAccumulated - paid));
              const finalInv = adm.finalInvoiceId ? state.invoices.find(i => i.id === adm.finalInvoiceId) : null;

              return `
                <tr>
                  <td>${MedoraComponents.renderPatientNameLink(adm.patientName, adm.patientId)}</td>
                  <td class="text-mono" style="font-size:11px;">${esc(pt.universalMedoraId || pt.temporaryPatientId || pt.id)}<br/><span class="text-sub">${esc(pt.mrn || '')}</span></td>
                  <td class="text-mono semibold">${esc(adm.id)}<br/><span class="text-sub" style="font-family:inherit; font-weight:400;">${esc(adm.admittingDoctor)}</span></td>
                  <td>${esc(adm.ward)}<br/><span class="text-sub">${esc(adm.room)} · ${esc(adm.bed)} (${fmt(adm.dailyBedRate)}/day)</span></td>
                  <td class="amount-cell">${fmt(totalAccumulated)}</td>
                  <td class="amount-cell">${fmt(paid)}</td>
                  <td class="amount-cell">${fmt(balance)}</td>
                  <td>${MedoraComponents.renderBadge(adm.dischargeApproval && adm.dischargeApproval.approved ? 'Discharge Approved' : adm.admissionStatus)}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(adm.patientId)}')">View Details</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="PatientBillingPage.openIpdDetailModal('${adm.id}')">IPD Bill</button>
                      ${adm.dischargeApproval && adm.dischargeApproval.approved && !finalInv ? `<button type="button" class="btn btn-primary btn-sm" onclick="PatientBillingPage.openIpdDetailModal('${adm.id}')">Review Discharge Bill</button>` : ''}
                      ${finalInv ? `<button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${finalInv.id}')">Final Invoice</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'capture') {
      const rows = charges.filter(c => {
        const pt = MedoraStore.getPatientById(c.patientId) || {};
        if (deptFilter !== 'all' && c.department !== deptFilter) return false;
        if (statusFilter !== 'all' && !c.status.toLowerCase().includes(statusFilter.toLowerCase())) return false;
        return patientMatchesQuery(pt, q, [c.id, c.sourceRef, c.description, c.encounterId]);
      });

      return `
        <table class="table">
          <thead>
            <tr>
              <th>Charge Ref</th>
              <th>Patient</th>
              <th>Source Portal & Event</th>
              <th>Service Ref</th>
              <th>Category / Description</th>
              <th>Dept</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
              <th>Linked Invoice</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="11" style="text-align:center; padding:24px; color:var(--text-secondary);">No captured charges match filters.</td></tr>` : rows.map(c => {
              const pt = MedoraStore.getPatientById(c.patientId) || {};
              return `
                <tr>
                  <td class="text-mono semibold">${esc(c.id)}</td>
                  <td>${MedoraComponents.renderPatientNameLink(pt.name || c.patientId, c.patientId)}</td>
                  <td><strong>${esc(c.sourcePortal)}</strong><br/><span class="text-sub">${esc(c.sourceEvent)}</span></td>
                  <td class="text-mono">${esc(c.sourceRef)}</td>
                  <td><strong>${esc(c.category)}</strong><br/><span class="text-sub">${esc(c.description)}</span></td>
                  <td>${esc(c.department)}</td>
                  <td class="amount-cell">${fmt(c.amount)}</td>
                  <td>${esc(c.serviceDate)}</td>
                  <td>${MedoraComponents.renderBadge(c.status)}</td>
                  <td class="text-mono">${c.invoiceId ? `<a href="javascript:void(0)" class="hover-link" onclick="InvoicesPage.openInvoiceModal('${c.invoiceId}')">${esc(c.invoiceId)}</a>` : '-'}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(c.patientId)}')">View Details</button>
                      ${c.status === 'Pending Service' && c.sourceEvent?.endsWith('Ordered') ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PatientBillingPage.finalizePendingCharge('${c.id}')">Review Order for Billing</button>` : ''}
                      ${(c.status === 'Ready for Billing' || c.status === 'Captured') && !c.invoiceId ? `<button type="button" class="btn btn-primary btn-sm" onclick="InvoicesPage.openGenerateInvoiceModal('${c.patientId}', '${c.encounterId}')">Invoice</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    // Patient Financial History Tab
    const rows = patients.filter(p => {
      if (typeFilter !== 'all' && p.patientType !== typeFilter) return false;
      return patientMatchesQuery(p, q);
    });

    return `
      <table class="table">
        <thead>
          <tr>
            <th>Patient Name</th>
            <th>Universal Medora ID</th>
            <th>Local MRN</th>
            <th>Type</th>
            <th>Total Charges</th>
            <th>Finalized Invoiced</th>
            <th>Paid Amount</th>
            <th>Outstanding</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(p => {
            const sum = MedoraStore.getPatientFinancialSummary(p.id);
            const bStatus = sum.outstandingBalance > 0 ? 'Outstanding' : (sum.totalPaid > 0 ? 'Settled / Paid' : 'Unbilled Charges');
            if (statusFilter !== 'all' && !bStatus.toLowerCase().includes(statusFilter.toLowerCase())) return '';
            return `
              <tr>
                <td>${MedoraComponents.renderPatientNameLink(p.name, p.id)}</td>
                <td class="text-mono">${esc(p.universalMedoraId || p.temporaryPatientId || 'Pending Link')}</td>
                <td class="text-mono">${esc(p.mrn)}</td>
                <td>${MedoraComponents.renderBadge(p.patientType)}</td>
                <td class="amount-cell">${fmt(sum.totalCharges)}</td>
                <td class="amount-cell">${fmt(sum.totalInvoiced)}</td>
                <td class="amount-cell">${fmt(sum.totalPaid)}</td>
                <td class="amount-cell">${fmt(sum.outstandingBalance)}</td>
                <td>${MedoraComponents.renderBadge(bStatus)}</td>
                <td>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(p.id)}')">View Details</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function finalizePendingCharge(chargeId) {
    const c = MedoraStore.getState().capturedCharges.find(ch => ch.id === chargeId);
    if (!c || c.facilityId !== MedoraStore.getState().activeFacilityId || c.status !== 'Pending Service' || c.invoiceId ||
      !c.sourceEvent?.endsWith('Ordered') || !MedoraStore.getStaffProfile().permissions.canGenerateInvoice) return;
    c.status = 'Ready for Billing';
    MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Order Charge Reviewed for Billing', relatedRecord: c.id,
      description: `Reviewed the captured order reference ${c.sourceRef} for financial processing.` });
    MedoraStore.notify('charges-updated');
    MedoraComponents.showToast(`Charge ${c.id} marked Ready for Billing.`, 'success');
    MedoraRouter.handleRouteChange();
  }

  function openIpdDetailModal(admissionId) {
    BillingWorkspace.openAdmission(admissionId);
  }

  function openChargeCaptureModal(prePatientId = '', preEncounterId = '', onSavedCallback = null) {
    const state = MedoraStore.getState();
    const staff = MedoraStore.getStaffProfile();
    if (!staff.permissions || !staff.permissions.canGenerateInvoice) {
      MedoraComponents.showToast('You do not have permission to capture manual charges.', 'error');
      return;
    }

    const pricing = state.facilityServicePricing[state.activeFacilityId] || state.facilityServicePricing['st-jude'] || [];
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const patients = MedoraStore.getFacilityRecords(state.patients);
    const initialPid = prePatientId || (patients[0] ? patients[0].id : '');

    function getPatientEncountersAndAdmissions(pid) {
      const encs = MedoraStore.getFacilityRecords(state.opdEncounters).filter(e => e.patientId === pid).map(e => ({
        id: e.id,
        label: `${e.id} — OPD (${e.department} · ${e.date})`,
        date: e.date
      }));
      const adms = MedoraStore.getFacilityRecords(state.admissions).filter(a => a.patientId === pid).map(a => ({
        id: a.encounterId,
        label: `${a.encounterId} — ${a.encounterType} · ${a.id} (${a.ward} · ${a.admissionStatus})`,
        date: (a.admissionDate || '').split(' ')[0] || MedoraData.today
      }));
      return [...encs, ...adms];
    }

    function buildEncOptions(pid, selectedEncId = '') {
      const list = getPatientEncountersAndAdmissions(pid);
      if (list.length === 0) {
        return `<option value="">No encounters or admissions for this patient</option>`;
      }
      return list.map(item => `<option value="${esc(item.id)}" data-date="${esc(item.date)}" ${item.id === selectedEncId ? 'selected' : ''}>${esc(item.label)}</option>`).join('');
    }

    const initialSvc = pricing[0] || { category: '', description: '', department: '', price: 0 };

    MedoraComponents.openModal({
      title: 'Capture Configured Facility Service Charge',
      size: 'lg',
      bodyHtml: `
        <form id="form-capture-charge">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Patient <span class="required">*</span></label>
              <select class="form-control" id="cc-patient" required>
                ${patients.map(p => `<option value="${esc(p.id)}" ${p.id === initialPid ? 'selected' : ''}>${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Encounter / Admission ID <span class="required">*</span></label>
              <select class="form-control text-mono" id="cc-enc" required>
                ${buildEncOptions(initialPid, preEncounterId)}
              </select>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Configured Facility Service <span class="required">*</span></label>
              <select class="form-control" id="cc-svc" required>
                ${pricing.map((s, idx) => `<option value="${idx}">${esc(s.category)} — ${esc(s.description)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Department (Auto-Populated)</label>
              <input type="text" class="form-control" id="cc-dept" value="${esc(initialSvc.department)}" readonly />
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Service Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="cc-date" value="${MedoraData.today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Quantity <span class="required">*</span></label>
              <input type="number" class="form-control" id="cc-qty" min="1" step="1" value="1" required />
            </div>
            <div class="form-group">
              <label class="form-label">Unit Rate (Read-Only)</label>
              <input type="text" class="form-control amount-cell" id="cc-rate" value="${fmt(initialSvc.price)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Total Amount (Qty × Unit Rate)</label>
              <input type="text" class="form-control amount-cell" id="cc-total" value="${fmt(initialSvc.price)}" readonly />
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Source Service Reference <span class="required">*</span></label>
              <select class="form-control text-mono" id="cc-ref" required></select>
              <div id="cc-dup-warning" class="form-error-msg" style="display:none;"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Reason for Manual Addition <span class="required">*</span></label>
              <input type="text" class="form-control" id="cc-reason" placeholder="Audit reason for manual charge addition..." required />
            </div>
          </div>

          <div class="form-hint">
            New manual charges are saved with <strong>Pending</strong> status and become available in Generate Invoice.
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-cc">Capture Charge</button>
      `,
      onRender: (overlay) => {
        const patSel = overlay.querySelector('#cc-patient');
        const encSel = overlay.querySelector('#cc-enc');
        const svcSel = overlay.querySelector('#cc-svc');
        const deptInp = overlay.querySelector('#cc-dept');
        const dateInp = overlay.querySelector('#cc-date');
        const qtyInp = overlay.querySelector('#cc-qty');
        const rateInp = overlay.querySelector('#cc-rate');
        const totInp = overlay.querySelector('#cc-total');
        const refInp = overlay.querySelector('#cc-ref');
        const dupWarn = overlay.querySelector('#cc-dup-warning');
        const serviceOrders = MedoraStore.getFacilityRecords(MedoraData.serviceOrders);
        const eligibleOrders = () => serviceOrders.filter(order => order.patientId === patSel.value &&
          order.encounterId === encSel.value && order.serviceCode === pricing[Number(svcSel.value)]?.code &&
          !state.capturedCharges.some(c => c.sourceRef === order.id));
        const syncOrders = () => {
          refInp.innerHTML = '<option value="">Select an eligible source event</option>' + eligibleOrders().map(order =>
            `<option value="${esc(order.id)}">${esc(order.id)} · ${esc(order.source)}</option>`).join('');
        };
        refInp.onchange = () => {
          const order = eligibleOrders().find(o => o.id === refInp.value);
          if (order) {
            dateInp.value = order.date;
            qtyInp.value = order.quantity;
            syncServiceFields();
          }
        };

        const syncServiceFields = () => {
          const svc = pricing[parseInt(svcSel.value, 10)];
          const q = parseInt(qtyInp.value, 10);
          const validQty = !Number.isNaN(q) && q > 0 ? q : 0;
          deptInp.value = svc ? svc.department : '';
          rateInp.value = fmt(svc ? svc.price : 0);
          totInp.value = fmt(svc ? svc.price * validQty : 0);
        };

        const syncEncounterDate = () => {
          const opt = encSel.options[encSel.selectedIndex];
          if (opt && opt.dataset && opt.dataset.date) {
            dateInp.value = opt.dataset.date;
          }
        };

        syncEncounterDate();
        syncServiceFields();
        syncOrders();

        patSel.onchange = () => {
          encSel.innerHTML = buildEncOptions(patSel.value, '');
          syncEncounterDate();
          syncOrders();
          dupWarn.style.display = 'none';
        };

        encSel.onchange = () => {
          syncEncounterDate();
          syncOrders();
          dupWarn.style.display = 'none';
        };

        svcSel.onchange = () => {
          syncServiceFields();
          syncOrders();
        };

        qtyInp.oninput = syncServiceFields;

        overlay.querySelector('#btn-save-cc').onclick = () => {
          const patientId = patSel.value;
          const encounterId = encSel.value;
          const svc = pricing[parseInt(svcSel.value, 10)];
          const qty = Number(qtyInp.value);
          const serviceDate = dateInp.value;
          const sourceRef = refInp.value.trim();
          const reason = overlay.querySelector('#cc-reason').value.trim();
          const order = eligibleOrders().find(o => o.id === sourceRef);

          const encounter = MedoraStore.patientEncounters(patientId).find(e => e.id === encounterId && e.patientId === patientId && e.facilityId === state.activeFacilityId);
          if (!MedoraStore.getStaffProfile().permissions.canGenerateInvoice || !encounter) {
            MedoraComponents.showToast('Select a patient and valid encounter or admission.', 'warning');
            return;
          }
          if (!svc || !Number.isSafeInteger(qty) || qty <= 0) {
            MedoraComponents.showToast('Quantity must be a positive whole number.', 'warning');
            return;
          }
          if (!order || serviceDate !== order.date || qty !== order.quantity || !reason) {
            MedoraComponents.showToast('Service date, source reference, and reason are required.', 'warning');
            return;
          }

          const existing = state.capturedCharges.find(c =>
            c.sourceRef?.toLowerCase() === sourceRef.toLowerCase()
          );
          if (existing) {
            dupWarn.style.display = 'block';
            dupWarn.innerHTML = `Duplicate charge blocked: matches existing charge <a href="javascript:void(0)" class="hover-link text-mono" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(existing.patientId)}&tab=charges')">${esc(existing.id)}</a> (${esc(existing.status)}).`;
            MedoraComponents.showToast(`Duplicate charge prevented (${existing.id}).`, 'error');
            return;
          }

          const result = MedoraStore.captureServiceOrder(order.id, reason);
          if (!result.ok || result.duplicate) return MedoraComponents.showToast(result.error || 'This service is already captured.', 'error');
          const id = result.charge.id;
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Charge ${id} captured with Pending status.`, 'success');
          if (typeof onSavedCallback === 'function') {
            onSavedCallback(id);
          } else {
            MedoraRouter.handleRouteChange();
          }
        };
      }
    });
  }

  return {
    render,
    switchTab,
    returnToList,
    finalizePendingCharge,
    openIpdDetailModal,
    openChargeCaptureModal
  };
})();
