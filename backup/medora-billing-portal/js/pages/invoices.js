/**
 * MEDORA BILLING PORTAL — INVOICE MANAGEMENT (BILL-P1-005)
 * Tabs: All Invoices, Draft, Unpaid, Partially Paid, Paid, Cancelled, Credit & Debit Notes.
 */

window.InvoicesPage = (function() {
  'use strict';

  let activeTab = 'all';
  let searchQuery = '';
  let deptFilter = 'all';
  let typeFilter = 'all';
  let statusFilter = 'all';

  function render(container, params = {}) {
    if (params.tab) {
      searchQuery = '';
      const legacy = { draft: 'Draft', unpaid: 'Unpaid', partial: 'Partially Paid', cancelled: 'Cancelled' };
      statusFilter = params.status || legacy[params.tab] || 'all';
      activeTab = ['unpaid', 'partial', 'outstanding'].includes(params.tab) || params.outstanding === '1' ? 'outstanding' :
        ['paid', 'notes'].includes(params.tab) ? params.tab : 'all';
    }
    if (params && params.invoiceId) {
      setTimeout(() => openInvoiceModal(params.invoiceId), 50);
    }

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();
    const allInvoices = MedoraStore.getFacilityRecords(state.invoices);
    const outstanding = i => ['Unpaid', 'Partially Paid'].includes(i.status) && i.outstandingBalance > 0;
    const insurancePending = i => state.insuranceClaims.some(c => c.invoiceId === i.id && ['Pending', 'Prepared', 'Pre-authorization'].includes(c.status));

    const counts = {
      all: allInvoices.length,
      paid: allInvoices.filter(i => i.status === 'Paid').length,
      notes: allInvoices.filter(i => i.invoiceType === 'Credit Note' || i.invoiceType === 'Debit Note').length
    };

    const filtered = allInvoices.filter(inv => {
      if (activeTab === 'outstanding' && !outstanding(inv)) return false;
      if (statusFilter === 'Insurance Pending' && !insurancePending(inv)) return false;
      if (statusFilter === 'Finalized' && ['Draft', 'Cancelled'].includes(inv.status)) return false;
      if (!['all', 'Insurance Pending', 'Finalized'].includes(statusFilter) && inv.status !== statusFilter) return false;
      if (activeTab === 'paid' && inv.status !== 'Paid') return false;
      if (activeTab === 'notes' && inv.invoiceType !== 'Credit Note' && inv.invoiceType !== 'Debit Note') return false;
      if (deptFilter !== 'all' && inv.department !== deptFilter) return false;
      if (typeFilter !== 'all' && inv.invoiceType !== typeFilter) return false;
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const pt = MedoraStore.getPatientById(inv.patientId) || {};
        const admission = state.admissions.find(a => a.encounterId === inv.encounterId);
        const hit = [inv.id, inv.patientName, inv.patientId, pt.mrn, pt.universalMedoraId, inv.encounterId, inv.admissionId, admission?.id]
          .some(v => v && String(v).toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    const depts = [...new Set(allInvoices.map(i => i.department).filter(Boolean))];
    const types = [...new Set(allInvoices.map(i => i.invoiceType).filter(Boolean))];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Invoices</h1>
          <p class="page-subtitle">Generate, edit, preview, print, download, and manage OPD, IPD, Discharge, Care Program, Subscription, and Credit/Debit Note invoices.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openCreditDebitNoteModal()">
            ${ic('fileText')} Credit / Debit Note
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="InvoicesPage.openGenerateInvoiceModal()">
            ${ic('plus')} Generate Invoice
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" onclick="InvoicesPage.switchTab('all')">All Invoices <span class="tab-count">${counts.all}</span></button>
        <button class="tab-btn ${activeTab === 'outstanding' ? 'active' : ''}" onclick="InvoicesPage.switchTab('outstanding')">Outstanding <span class="tab-count">${allInvoices.filter(outstanding).length}</span></button>
        <button class="tab-btn ${activeTab === 'paid' ? 'active' : ''}" onclick="InvoicesPage.switchTab('paid')">Paid <span class="tab-count">${counts.paid}</span></button>
        <button class="tab-btn ${activeTab === 'notes' ? 'active' : ''}" onclick="InvoicesPage.switchTab('notes')">Credit & Debit Notes <span class="tab-count">${counts.notes}</span></button>
      </div>

      <div class="filter-bar">
        <div class="search-input-wrapper">
          <span class="search-icon">${ic('search')}</span>
          <input type="text" class="form-control" id="inv-search" placeholder="Search invoice #, patient name, ID, MRN, encounter or admission ID..." value="${esc(searchQuery)}" />
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <select class="form-control" id="inv-status" aria-label="Invoice status" style="width:auto;">
            <option value="all">All Statuses</option>
            ${['Draft', 'Finalized', 'Unpaid', 'Partially Paid', 'Paid', 'Insurance Pending', 'Cancelled', 'Credited'].map(s =>
              `<option ${s === statusFilter ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="form-control" id="inv-dept" style="width:auto; min-width:140px;">
            <option value="all">All Departments</option>
            ${depts.map(d => `<option value="${esc(d)}" ${deptFilter === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
          </select>
          <select class="form-control" id="inv-type" style="width:auto; min-width:150px;">
            <option value="all">All Invoice Types</option>
            ${types.map(t => `<option value="${esc(t)}" ${typeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Patient</th>
                <th>Encounter / Adm ID</th>
                <th>Invoice Type</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Paid Amount</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="10" style="text-align:center; padding:24px; color:var(--text-secondary);">No invoices match the selected filters.</td></tr>` : filtered.map(inv => {
                const rcp = state.receipts.find(r => r.invoiceId === inv.id);
                const isNote = inv.invoiceType === 'Credit Note' || inv.invoiceType === 'Debit Note';
                return `
                  <tr>
                    <td class="text-mono semibold"><a href="javascript:void(0)" class="hover-link" onclick="InvoicesPage.openInvoiceModal('${inv.id}')">${esc(inv.id)}</a></td>
                    <td>${MedoraComponents.renderPatientNameLink(inv.patientName, inv.patientId)}</td>
                    <td class="text-mono">${esc(inv.encounterId || '-')}</td>
                    <td>${esc(inv.invoiceType)}</td>
                    <td>${esc(inv.date)}</td>
                    <td class="amount-cell">${fmt(inv.totalAmount)}</td>
                    <td class="amount-cell">${fmt(inv.paidAmount)}</td>
                    <td class="amount-cell">${fmt(inv.outstandingBalance)}</td>
                    <td>${MedoraComponents.renderBadge(inv.status)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${inv.id}')">View Details</button>
                        ${inv.status === 'Draft' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openEditDraftModal('${inv.id}')">Edit</button>` : ''}
                        ${inv.status === 'Draft' ? `<button type="button" class="btn btn-primary btn-sm" onclick="InvoicesPage.finalizeDraftInvoice('${inv.id}')">Finalize</button>` : ''}
                        ${(inv.status === 'Unpaid' || inv.status === 'Partially Paid') && !isNote && inv.outstandingBalance > 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal('${inv.id}')">Record Payment</button>` : ''}
                        ${inv.status === 'Paid' && rcp ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openReceiptModal('${rcp.id}')">View Receipt</button>` : ''}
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

    container.querySelector('#inv-search').oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    container.querySelector('#inv-status').onchange = event => { statusFilter = event.target.value; render(container); };
    container.querySelector('#inv-dept').onchange = (e) => { deptFilter = e.target.value; render(container); };
    container.querySelector('#inv-type').onchange = (e) => { typeFilter = e.target.value; render(container); };
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`invoices?tab=${tab}`);
  }

  function finalizeDraftInvoice(invoiceId) {
    const inv = MedoraStore.getState().invoices.find(i => i.id === invoiceId);
    if (!inv || inv.status !== 'Draft') return;
    const result = MedoraStore.updateDraftInvoice(inv.id, { encounterId: inv.encounterId, invoiceType: inv.invoiceType,
      chargeIds: inv.items.map(item => item.chargeId).filter(Boolean), notes: inv.notes, discountAmount: inv.discountAmount, status: 'Unpaid' });
    if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
    MedoraComponents.showToast(`Invoice ${inv.id} finalized.`, 'success');
    MedoraRouter.handleRouteChange();
  }

  function openEditDraftModal(invoiceId) {
    const inv = MedoraStore.getState().invoices.find(i => i.id === invoiceId);
    if (!inv || inv.status !== 'Draft') return;
    openGenerateInvoiceModal(inv.patientId, inv.encounterId, inv.invoiceType, inv);
  }

  function openGenerateInvoiceModal(prePatientId = '', preEncounterId = '', preType = 'OPD Invoice', editDraftInv = null) {
    const state = MedoraStore.getState();
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const ic = MedoraComponents.getIcon;
    const patients = MedoraStore.getFacilityRecords(state.patients);
    const selectedPid = editDraftInv ? editDraftInv.patientId : (prePatientId || (patients[1] || patients[0])?.id || '');
    if (!selectedPid) return MedoraComponents.showToast('No patient records are available for this facility.', 'info');
    const isEditing = !!editDraftInv;

    function getFilteredEncounters(pid, invType) {
      const encs = MedoraStore.getFacilityRecords(state.opdEncounters).filter(e => e.patientId === pid);
      const adms = MedoraStore.getFacilityRecords(state.admissions).filter(a => a.patientId === pid);
      if (invType === 'OPD Invoice') {
        return encs.map(e => ({ id: e.id, label: `${e.id} — OPD (${e.department} · ${e.date})`, doctor: e.doctor, dept: e.department }));
      }
      if (invType === 'IPD Interim Invoice' || invType === 'Final Discharge Invoice') {
        return adms.map(a => ({ id: a.encounterId, label: `${a.encounterId} — ${a.encounterType} · ${a.id} (${a.ward} · ${a.admissionStatus})`, doctor: a.admittingDoctor, dept: a.department }));
      }
      return [
        ...encs.map(e => ({ id: e.id, label: `${e.id} — OPD (${e.department})`, doctor: e.doctor, dept: e.department })),
        ...adms.map(a => ({ id: a.encounterId, label: `${a.encounterId} — ${a.encounterType} · ${a.id} (${a.ward})`, doctor: a.admittingDoctor, dept: a.department }))
      ];
    }

    function buildEncSelectHtml(pid, invType, preEnc) {
      const list = getFilteredEncounters(pid, invType);
      if (list.length === 0) return `<option value="">No matching encounters/admissions</option>`;
      return list.map(e => `<option value="${esc(e.id)}" data-doc="${esc(e.doctor)}" data-dept="${esc(e.dept)}" ${e.id === preEnc ? 'selected' : ''}>${esc(e.label)}</option>`).join('');
    }

    function getEligibleCharges(pid, encId) {
      return state.capturedCharges.filter(c => {
        if (c.patientId !== pid) return false;
        if (encId && c.encounterId !== encId) return false;
        if (c.status === 'Cancelled' || c.status === 'Pending Service') return false;
        if (c.invoiceId && (!isEditing || c.invoiceId !== editDraftInv.id)) return false;
        return true;
      });
    }

    function buildChargesTableHtml(pid, encId) {
      const list = getEligibleCharges(pid, encId);
      if (list.length === 0) {
        return `<div style="padding:12px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; font-size:12px; color:var(--text-secondary);">No eligible uninvoiced charges for this selection. Use "+ Add Charge" if a billable service is missing.</div>`;
      }
      return `
        <div class="table-responsive" style="max-height:190px; overflow-y:auto; border:1px solid var(--border-light); border-radius:6px;">
          <table class="table">
            <thead><tr><th style="width:30px;"></th><th>Service</th><th>Dept</th><th>Qty</th><th class="text-right">Unit Rate</th><th class="text-right">Total</th></tr></thead>
            <tbody>
              ${list.map(c => `
                <tr>
                  <td><input type="checkbox" class="gen-inv-chg" value="${esc(c.id)}" data-amt="${c.amount}" checked /></td>
                  <td><strong>${esc(c.category)}</strong><br/><span class="text-sub">${esc(c.description)}</span></td>
                  <td>${esc(c.department)}</td>
                  <td>${c.qty}</td>
                  <td class="text-right amount-cell">${fmt(c.unitPrice)}</td>
                  <td class="text-right amount-cell">${fmt(c.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    MedoraComponents.openModal({
      title: isEditing ? `Edit Draft Invoice — ${esc(editDraftInv.id)}` : 'Generate Invoice',
      size: 'lg',
      bodyHtml: `
        <div id="gi-edit-step">
          <form id="form-gen-invoice">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Patient <span class="required">*</span></label>
                <select class="form-control" id="gi-patient" ${isEditing ? 'disabled' : ''} required>
                  ${patients.map(p => `<option value="${esc(p.id)}" ${p.id === selectedPid ? 'selected' : ''}>${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Invoice Type <span class="required">*</span></label>
                <select class="form-control" id="gi-type" required>
                  <option value="OPD Invoice" ${preType === 'OPD Invoice' ? 'selected' : ''}>OPD Invoice</option>
                  <option value="IPD Interim Invoice" ${preType === 'IPD Interim Invoice' ? 'selected' : ''}>IPD Interim Invoice</option>
                  <option value="Care Program Invoice" ${preType === 'Care Program Invoice' ? 'selected' : ''}>Care Program Invoice</option>
                  <option value="Subscription Invoice" ${preType === 'Subscription Invoice' ? 'selected' : ''}>Subscription Invoice</option>
                </select>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Encounter / Admission <span class="required">*</span></label>
                <select class="form-control text-mono" id="gi-enc" required>
                  ${buildEncSelectHtml(selectedPid, preType, editDraftInv ? editDraftInv.encounterId : preEncounterId)}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Initial Status</label>
                <select class="form-control" id="gi-status">
                  <option value="Unpaid" ${!isEditing ? 'selected' : ''}>Finalized (Unpaid)</option>
                  <option value="Draft" ${isEditing ? 'selected' : ''}>Save as Draft</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label class="form-label" style="margin:0;">Eligible Uninvoiced Service Charges</label>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-gi-add-charge">${ic('plus')} Add Charge</button>
              </div>
              <div id="gi-charges-list">${buildChargesTableHtml(selectedPid, editDraftInv ? editDraftInv.encounterId : preEncounterId)}</div>
              <div id="gi-reception-payments"></div>
            </div>

            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:12px;">
              <div class="form-grid" style="align-items:center;">
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label">Billing Notes</label>
                  <input type="text" class="form-control" id="gi-notes" value="${esc(editDraftInv ? editDraftInv.notes : '')}" placeholder="Optional billing notes..." />
                  ${!isEditing && state.billingConfig.loyaltyDemoConfig?.enabled ? '<label for="gi-loyalty" class="form-label">Loyalty Points (Demo Configuration)</label><input type="number" id="gi-loyalty" class="form-control" min="0" step="1"><span id="gi-loyalty-feedback" class="form-hint"></span>' : ''}
                </div>
                <div style="font-size:12.5px; line-height:1.7;">
                  <div style="display:flex; justify-content:space-between;"><span>Subtotal:</span><strong class="amount-cell" id="gi-sub">GHS 0.00</strong></div>
                  <div style="display:flex; justify-content:space-between;"><span>Applicable Discount:</span><span class="amount-cell" id="gi-disc">${fmt(editDraftInv ? editDraftInv.discountAmount : 0)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>Configured Tax (${state.billingConfig.taxEnabled ? state.billingConfig.taxRatePercent + '%' : 'Not Applicable'}):</span><span class="amount-cell" id="gi-tax">GHS 0.00</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-color); margin-top:4px; padding-top:4px; font-size:13.5px;"><strong>Grand Total:</strong><strong class="amount-cell" id="gi-grand">GHS 0.00</strong></div>
                </div>
              </div>
            </div>
          </form>
        </div>

        <div id="gi-preview-step" style="display:none;"></div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-secondary" id="btn-gi-back" style="display:none;">Back to Edit</button>
        <button type="button" class="btn btn-secondary" id="btn-gi-preview">${ic('eye')} Preview Invoice</button>
        <button type="button" class="btn btn-primary" id="btn-submit-gi">${isEditing ? 'Save Invoice' : 'Generate Invoice'}</button>
      `,
      onRender: (overlay) => {
        const pSel = overlay.querySelector('#gi-patient');
        const tSel = overlay.querySelector('#gi-type');
        const eSel = overlay.querySelector('#gi-enc');
        const cList = overlay.querySelector('#gi-charges-list');
        const editStep = overlay.querySelector('#gi-edit-step');
        const prevStep = overlay.querySelector('#gi-preview-step');
        const btnPrev = overlay.querySelector('#btn-gi-preview');
        const btnBack = overlay.querySelector('#btn-gi-back');
        const pointsInput = overlay.querySelector('#gi-loyalty');

        const recalcSummary = () => {
          const checked = [...overlay.querySelectorAll('.gen-inv-chg:checked')];
          let sub = checked.reduce((s, cb) => s + (parseFloat(cb.dataset.amt) || 0), 0);
          if (sub === 0 && isEditing && editDraftInv.items.length > 0 && checked.length === 0) {
            sub = editDraftInv.subtotal;
          }
          const baseDiscount = editDraftInv ? editDraftInv.discountAmount : 0;
          const requestedPoints = Number(pointsInput?.value || 0);
          const loyalty = requestedPoints ? MedoraStore.previewLoyalty(pSel.value, requestedPoints, sub - baseDiscount) : null;
          const collected = MedoraStore.receptionCollections(pSel.value, eSel.value);
          overlay.querySelector('#gi-reception-payments').innerHTML = collected.length ? '<h4>Previously Collected at Reception</h4>' +
            BillingWorkspace.table(['Invoice', 'Payment', 'Receipt', 'Amount'], collected.map(({ payment, invoice, receipt }) =>
              [esc(invoice.id), esc(payment.id), esc(receipt?.id || '—'), fmt(payment.amount)])) : '';
          const savingDraft = overlay.querySelector('#gi-status').value === 'Draft';
          const disc = MedoraStore.roundMoney(baseDiscount + (!savingDraft && loyalty?.ok ? loyalty.benefit : 0));
          if (pointsInput) overlay.querySelector('#gi-loyalty-feedback').textContent =
            requestedPoints && savingDraft ? 'Issue the invoice to redeem points.' : loyalty ?
              (loyalty.ok ? `${fmt(loyalty.benefit)} loyalty benefit` : loyalty.error) :
              `${MedoraStore.getPatientById(pSel.value)?.loyaltyPoints || 0} points available`;
          const taxRate = state.billingConfig.taxEnabled ? (state.billingConfig.taxRatePercent || 0) : 0;
          const tax = MedoraStore.roundMoney(((sub - disc) * taxRate) / 100);
          const grand = MedoraStore.roundMoney(Math.max(0, sub - disc + tax));
          overlay.querySelector('#gi-sub').textContent = fmt(sub);
          overlay.querySelector('#gi-disc').textContent = fmt(disc);
          overlay.querySelector('#gi-tax').textContent = fmt(tax);
          overlay.querySelector('#gi-grand').textContent = fmt(grand);
          return { sub, disc, tax, grand, loyalty };
        };

        const bindCheckboxes = () => {
          overlay.querySelectorAll('.gen-inv-chg').forEach(cb => { cb.onchange = recalcSummary; });
          recalcSummary();
        };

        const refreshEncountersAndCharges = () => {
          eSel.innerHTML = buildEncSelectHtml(pSel.value, tSel.value, '');
          cList.innerHTML = buildChargesTableHtml(pSel.value, eSel.value);
          bindCheckboxes();
        };

        pSel.onchange = refreshEncountersAndCharges;
        if (pointsInput) pointsInput.oninput = recalcSummary;
        overlay.querySelector('#gi-status').onchange = recalcSummary;
        tSel.onchange = refreshEncountersAndCharges;
        eSel.onchange = () => {
          cList.innerHTML = buildChargesTableHtml(pSel.value, eSel.value);
          bindCheckboxes();
        };

        bindCheckboxes();

        overlay.querySelector('#btn-gi-add-charge').onclick = () => {
          PatientBillingPage.openChargeCaptureModal(pSel.value, eSel.value, () => {
            openGenerateInvoiceModal(pSel.value, eSel.value, tSel.value, editDraftInv);
          });
        };

        btnPrev.onclick = () => {
          const pt = MedoraStore.getPatientById(pSel.value) || {};
          const fac = MedoraStore.getActiveFacility();
          const checkedIds = [...overlay.querySelectorAll('.gen-inv-chg:checked')].map(cb => cb.value);
          const selCharges = state.capturedCharges.filter(c => checkedIds.includes(c.id));
          if (selCharges.length === 0 && !(isEditing && editDraftInv.items.length > 0)) {
            MedoraComponents.showToast('Select at least one charge to preview.', 'warning');
            return;
          }
          const items = selCharges.length > 0
            ? selCharges.map(c => ({ description: c.description, qty: c.qty, unitPrice: c.unitPrice, total: c.amount }))
            : editDraftInv.items;
          const { sub, disc, tax, grand } = recalcSummary();
          const eOpt = eSel.options[eSel.selectedIndex];
          const docName = (eOpt && eOpt.dataset && eOpt.dataset.doc) || 'Not Applicable';
          const deptName = (eOpt && eOpt.dataset && eOpt.dataset.dept) || (selCharges[0] ? selCharges[0].department : 'Billing');
          const statusVal = overlay.querySelector('#gi-status').value;
          const notesVal = overlay.querySelector('#gi-notes').value.trim();
          const admission = tSel.value === 'IPD Interim Invoice' && state.admissions.find(a => a.encounterId === eSel.value);
          const running = admission && BillingWorkspace.admissionSummary(admission);

          prevStep.innerHTML = `
            <div class="invoice-doc-sheet">
              <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:12px; margin-bottom:12px;">
                <div>
                  <strong>MEDORA — ${esc(fac.name)}</strong><br/>
                  <span class="text-sub">${esc(fac.address)} · ${esc(fac.phone)}</span>
                </div>
                <div style="text-align:right;">
                  <strong class="text-mono">${isEditing ? esc(editDraftInv.id) : 'PROVISIONAL PREVIEW'}</strong><br/>
                  <span class="text-sub">${esc(tSel.value)} · ${MedoraData.today}</span><br/>
                  ${MedoraComponents.renderBadge(statusVal)}
                </div>
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12px; margin-bottom:12px;">
                <div>
                  <strong>${esc(pt.name)}</strong> (${esc(pt.id)})<br/>
                  MRN: <span class="text-mono">${esc(pt.mrn)}</span> · Medora ID: <span class="text-mono">${esc(pt.universalMedoraId || 'Pending')}</span>
                </div>
                <div style="text-align:right;">
                  Encounter/Adm: <strong class="text-mono">${esc(eSel.value || '-')}</strong><br/>
                  Dept: ${esc(deptName)} · Doctor: ${esc(docName)}
                </div>
              </div>
              ${running ? `<section class="billing-detail-section">
                <h4>Admission ${esc(admission.id)}</h4>
                <p>Previous invoices ${esc(running.invoices.map(i => i.id).join(', ') || 'None')} · Previously received ${fmt(running.paid)}</p>
                <p>Available advance ${fmt(running.available)} · Payable on this invoice before advance application ${fmt(grand)}</p>
              </section>` : ''}
              <table class="table" style="border:1px solid var(--border-light); margin-bottom:12px;">
                <thead><tr><th>Service</th><th>Qty</th><th class="text-right">Unit Price</th><th class="text-right">Total</th></tr></thead>
                <tbody>
                  ${items.map(it => `<tr><td>${esc(it.description)}</td><td>${it.qty}</td><td class="text-right amount-cell">${fmt(it.unitPrice)}</td><td class="text-right amount-cell">${fmt(it.total)}</td></tr>`).join('')}
                </tbody>
              </table>
              <div style="display:flex; justify-content:flex-end; font-size:12.5px;">
                <div style="width:240px;">
                  <div style="display:flex; justify-content:space-between;"><span>Subtotal:</span><span class="amount-cell">${fmt(sub)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>Discount:</span><span class="amount-cell">-${fmt(disc)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>Tax:</span><span class="amount-cell">${fmt(tax)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-color); margin-top:4px; padding-top:4px; font-weight:700;"><span>Grand Total:</span><span class="amount-cell">${fmt(grand)}</span></div>
                </div>
              </div>
              ${notesVal ? `<div class="form-hint" style="margin-top:8px;">Notes: ${esc(notesVal)}</div>` : ''}
            </div>
          `;
          editStep.style.display = 'none';
          prevStep.style.display = 'block';
          btnPrev.style.display = 'none';
          btnBack.style.display = 'inline-flex';
        };

        btnBack.onclick = () => {
          prevStep.style.display = 'none';
          editStep.style.display = 'block';
          btnBack.style.display = 'none';
          btnPrev.style.display = 'inline-flex';
        };

        overlay.querySelector('#btn-submit-gi').onclick = () => {
          const patientId = pSel.value;
          const invoiceType = tSel.value;
          const encounterId = eSel.value;
          const status = overlay.querySelector('#gi-status').value;
          const notes = overlay.querySelector('#gi-notes').value.trim();
          const chargeIds = [...overlay.querySelectorAll('.gen-inv-chg:checked')].map(cb => cb.value);

          if (!patientId || !encounterId) {
            MedoraComponents.showToast('Select a valid patient and encounter/admission.', 'warning');
            return;
          }

          const res = isEditing
            ? MedoraStore.updateDraftInvoice(editDraftInv.id, { encounterId, invoiceType, chargeIds, notes, status, discountAmount: editDraftInv.discountAmount })
            : MedoraStore.generateInvoice({ patientId, encounterId, invoiceType, chargeIds, notes, status, loyaltyPoints: pointsInput?.value || 0 });

          if (!res.ok) {
            MedoraComponents.showToast(res.error, 'error');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Invoice ${res.invoice.id} ${isEditing ? 'updated' : 'generated'} (${res.invoice.status}).`, 'success');
          openInvoiceModal(res.invoice.id);
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openInvoiceModal(invoiceId) {
    const state = MedoraStore.getState();
    const inv = state.invoices.find(i => i.id === invoiceId);
    if (!inv) return;
    const pt = MedoraStore.getPatientById(inv.patientId) || {};
    const enc = state.opdEncounters.find(e => e.id === inv.encounterId);
    const adm = state.admissions.find(a => a.id === inv.encounterId);
    const consultingDoc = enc ? enc.doctor : (adm ? adm.admittingDoctor : 'Not Applicable');
    const fac = MedoraStore.getActiveFacility();
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const historyLogs = state.auditLogs.filter(l => l.relatedRecord === inv.id || (l.description && l.description.includes(inv.id)));
    const linkedReceipts = state.receipts.filter(r => r.invoiceId === inv.id);

    MedoraComponents.openModal({
      title: `Invoice Details — ${esc(inv.id)}`,
      size: 'lg',
      bodyHtml: `
        <div class="invoice-doc-sheet" id="printable-invoice-sheet">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid var(--border-color); padding-bottom:16px; margin-bottom:16px;">
            <div>
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                <span style="width:28px; height:28px; background:#272A28; color:#FFF; border-radius:6px; display:inline-flex; align-items:center; justify-content:center;">${ic('brand')}</span>
                <strong style="font-size:16px;">MEDORA — ${esc(fac.name)}</strong>
              </div>
              <div class="text-sub">${esc(fac.address)} · ${esc(fac.phone)}</div>
            </div>
            <div style="text-align:right;">
              <div class="text-mono" style="font-size:16px; font-weight:700;">${esc(inv.id)}</div>
              <div class="text-sub">${esc(inv.invoiceType)} · Date: ${esc(inv.date)}</div>
              <div style="margin-top:4px;">${MedoraComponents.renderBadge(inv.status)}</div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px; font-size:12.5px;">
            <div>
              <div class="text-sub">Billed To</div>
              <strong>${esc(inv.patientName)}</strong> (${esc(inv.patientId)})<br/>
              Universal Medora ID: <span class="text-mono">${esc(pt.universalMedoraId || pt.temporaryPatientId || 'N/A')}</span><br/>
              Local MRN: <span class="text-mono">${esc(pt.mrn || 'N/A')}</span>
            </div>
            <div style="text-align:right;">
              <div class="text-sub">Encounter / Admission</div>
              <strong class="text-mono">${esc(inv.encounterId)}</strong><br/>
              Department: ${esc(inv.department)} · Doctor: ${esc(consultingDoc)}<br/>
              Created By: ${esc(inv.createdBy)}
            </div>
          </div>

          <table class="table" style="border:1px solid var(--border-light); margin-bottom:16px;">
            <thead><tr><th>Service Description</th><th>Qty</th><th class="text-right">Unit Price</th><th class="text-right">Line Total</th></tr></thead>
            <tbody>
              ${inv.items.map(it => `
                <tr>
                  <td>${esc(it.description)}</td>
                  <td>${it.qty}</td>
                  <td class="text-right amount-cell">${fmt(it.unitPrice)}</td>
                  <td class="text-right amount-cell">${fmt(it.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div style="display:flex; justify-content:flex-end;">
            <div style="width:260px; font-size:12.5px;">
              <div style="display:flex; justify-content:space-between; padding:4px 0;"><span>Subtotal:</span><span class="amount-cell">${fmt(inv.subtotal)}</span></div>
              <div style="display:flex; justify-content:space-between; padding:4px 0;"><span>Discount:</span><span class="amount-cell">-${fmt(inv.discountAmount)}</span></div>
              ${inv.loyaltyRedemption ? `<div class="text-sub">Loyalty · ${esc(inv.loyaltyRedemption.points)} points · ${fmt(inv.loyaltyRedemption.benefit)} benefit</div>` : ''}
              <div style="display:flex; justify-content:space-between; padding:4px 0;"><span>Tax:</span><span class="amount-cell">${fmt(inv.taxAmount)}</span></div>
              <div style="display:flex; justify-content:space-between; padding:6px 0; border-top:1px solid var(--border-color); font-weight:700; font-size:14px;"><span>Total:</span><span class="amount-cell">${fmt(inv.totalAmount)}</span></div>
              <div style="display:flex; justify-content:space-between; padding:4px 0; color:var(--success-text);"><span>Paid:</span><span class="amount-cell">${fmt(inv.paidAmount)}</span></div>
              <div style="display:flex; justify-content:space-between; padding:4px 0; font-weight:700;"><span>Outstanding Balance:</span><span class="amount-cell">${fmt(inv.outstandingBalance)}</span></div>
            </div>
          </div>
          ${inv.notes ? `<div class="form-hint" style="margin-top:12px;">Notes: ${esc(inv.notes)}</div>` : ''}
        </div>

        ${linkedReceipts.length > 0 ? `
          <div style="margin-top:14px; font-size:12px;">
            <strong>Linked Payment Receipts:</strong>
            ${linkedReceipts.map(r => `<button type="button" class="btn btn-secondary btn-sm" style="margin-left:6px;" onclick="MedoraComponents.closeModal(); PaymentsReceiptsPage.openReceiptModal('${r.id}')">${esc(r.id)} (${fmt(r.amount)})</button>`).join('')}
          </div>
        ` : ''}

        <div style="margin-top:16px; border-top:1px solid var(--border-light); padding-top:12px;">
          <strong style="font-size:12.5px;">Invoice History (${historyLogs.length})</strong>
          <div style="max-height:110px; overflow-y:auto; margin-top:6px; font-size:11.5px; color:var(--text-secondary);">
            ${historyLogs.length === 0 ? '<div>Invoice created in demonstration dataset.</div>' : historyLogs.map(h => `
              <div style="padding:3px 0; border-bottom:1px solid var(--border-light);">
                <span class="text-mono">${esc(h.timestamp)}</span> · <strong>${esc(h.action)}</strong> by ${esc(h.user)} — ${esc(h.description)}
              </div>
            `).join('')}
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" id="btn-inv-pdf">${ic('download')} Download PDF</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">${ic('printer')} Print</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-inv-email">${ic('mail')} Email (Simulated)</button>
        ${inv.status === 'Draft' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); InvoicesPage.openEditDraftModal('${inv.id}')">Edit Draft</button>` : ''}
        ${inv.status !== 'Cancelled' && inv.paidAmount === 0 ? `<button type="button" class="btn btn-outline-danger btn-sm" id="btn-inv-cancel">Cancel Invoice</button>` : ''}
        ${(inv.status === 'Unpaid' || inv.status === 'Partially Paid') && inv.outstandingBalance > 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); PaymentsReceiptsPage.openRecordPaymentModal('${inv.id}')">Record Payment</button>` : ''}
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-inv-pdf').onclick = () => {
          MedoraExport.exportPDF(
            inv.id,
            `INVOICE ${inv.id}`,
            `Patient: ${inv.patientName} | Encounter: ${inv.encounterId} | Status: ${inv.status}`,
            ['Description', 'Qty', 'Unit Price', 'Total'],
            inv.items.map(it => [it.description, it.qty, fmt(it.unitPrice), fmt(it.total)])
          );
          MedoraComponents.showToast(`Downloaded ${inv.id}.pdf`, 'success');
        };
        overlay.querySelector('#btn-inv-email').onclick = () => {
          MedoraComponents.showToast(`Simulated email dispatch for ${inv.id} to ${pt.email || 'patient email'} (Demo).`, 'info');
        };
        const cancelBtn = overlay.querySelector('#btn-inv-cancel');
        if (cancelBtn) {
          cancelBtn.onclick = () => {
            MedoraComponents.openModal({
              title: `Cancel Invoice ${esc(inv.id)}`,
              bodyHtml: `
                <p style="font-size:13px; margin-bottom:12px;">Cancelling an invoice requires a documented reason, logs an audit entry, and releases linked unbilled charges.</p>
                <div class="form-group">
                  <label class="form-label">Cancellation Reason <span class="required">*</span></label>
                  <textarea class="form-control" id="cancel-inv-reason" rows="3" required placeholder="Specify reason for cancellation..."></textarea>
                </div>
              `,
              footerHtml: `
                <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Back</button>
                <button type="button" class="btn btn-danger" id="btn-confirm-cancel-inv">Request Cancellation</button>
              `,
              onRender: (cOverlay) => {
                cOverlay.querySelector('#btn-confirm-cancel-inv').onclick = () => {
                  const reason = cOverlay.querySelector('#cancel-inv-reason').value.trim();
                  const res = MedoraStore.requestInvoiceCancellation(inv.id, reason);
                  if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
                  MedoraComponents.closeModal();
                  MedoraComponents.showToast(`Cancellation requested for ${inv.id}.`, 'success');
                  MedoraRouter.handleRouteChange();
                };
              }
            });
          };
        }
      }
    });
  }

  function openCreditDebitNoteModal() {
    const state = MedoraStore.getState();
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const eligibleInvs = state.invoices.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft' && i.invoiceType !== 'Credit Note' && i.invoiceType !== 'Debit Note');

    MedoraComponents.openModal({
      title: 'Issue Credit / Debit Note',
      size: 'lg',
      bodyHtml: `
        <form id="form-cd-note">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Note Type <span class="required">*</span></label>
              <select class="form-control" id="cdn-type">
                <option value="Credit Note">Credit Note (Reduces Invoice)</option>
                <option value="Debit Note">Debit Note (Increases Charge)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Reference Invoice <span class="required">*</span></label>
              <select class="form-control" id="cdn-inv">
                ${eligibleInvs.map(i => `<option value="${esc(i.id)}">${esc(i.id)} — ${esc(i.patientName)} (${fmt(i.totalAmount)})</option>`).join('')}
              </select>
            </div>
          </div>

          <div id="cdn-summary-box" style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;"></div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Adjustment Amount <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" class="form-control" id="cdn-amt" value="25.00" required />
            </div>
            <div class="form-group">
              <label class="form-label">Reason <span class="required">*</span></label>
              <input type="text" class="form-control" id="cdn-reason" placeholder="e.g. Overcharge correction or additional supply" required />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-cdn">Issue Note</button>
      `,
      onRender: (overlay) => {
        const typeSel = overlay.querySelector('#cdn-type');
        const invSel = overlay.querySelector('#cdn-inv');
        const amtInp = overlay.querySelector('#cdn-amt');
        const sumBox = overlay.querySelector('#cdn-summary-box');

        const updateSummary = () => {
          const inv = state.invoices.find(i => i.id === invSel.value);
          if (!inv) return;
          const adj = parseFloat(amtInp.value) || 0;
          const isCredit = typeSel.value === 'Credit Note';
          const revTotal = MedoraStore.roundMoney(isCredit ? Math.max(0, inv.totalAmount - adj) : inv.totalAmount + adj);
          const revBal = MedoraStore.roundMoney(isCredit ? Math.max(0, inv.outstandingBalance - adj) : inv.outstandingBalance + adj);
          sumBox.innerHTML = `
            <div><strong>Patient:</strong> ${esc(inv.patientName)}</div>
            <div><strong>Original Total:</strong> <span class="amount-cell">${fmt(inv.totalAmount)}</span></div>
            <div><strong>Previously Paid:</strong> <span class="amount-cell">${fmt(inv.paidAmount)}</span></div>
            <div><strong>Current Balance:</strong> <span class="amount-cell">${fmt(inv.outstandingBalance)}</span></div>
            <div><strong>Revised Invoice Total:</strong> <strong class="amount-cell">${fmt(revTotal)}</strong></div>
            <div><strong>Revised Balance:</strong> <strong class="amount-cell">${fmt(revBal)}</strong></div>
          `;
        };

        typeSel.onchange = updateSummary;
        invSel.onchange = updateSummary;
        amtInp.oninput = updateSummary;
        updateSummary();

        overlay.querySelector('#btn-save-cdn').onclick = () => {
          const res = MedoraStore.issueCreditDebitNote({
            noteType: typeSel.value,
            refInvoiceId: invSel.value,
            amount: parseFloat(amtInp.value),
            reason: overlay.querySelector('#cdn-reason').value.trim()
          });
          if (!res.ok) {
            MedoraComponents.showToast(res.error, 'error');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`${typeSel.value} ${res.invoice.id} issued.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  return {
    render,
    switchTab,
    finalizeDraftInvoice,
    openEditDraftModal,
    openGenerateInvoiceModal,
    openInvoiceModal,
    openCreditDebitNoteModal
  };
})();
