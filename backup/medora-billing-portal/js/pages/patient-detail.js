/**
 * MEDORA BILLING PORTAL — PATIENT FINANCIAL DETAIL PAGE
 * Matches MEDORA Doctor, Reception & Imaging Patient Detail layout.
 * Displays authorized patient identifiers, visit/admission details, and billing tabs only.
 */

window.PatientDetailPage = (function() {
  'use strict';

  let activeTab = 'overview'; // 'overview' | 'charges' | 'invoices' | 'payments' | 'insurance' | 'refunds' | 'history'
  let admissionContext = '';

  function render(container, params = {}, ledger = false) {
    const patientId = params.patientId || (ledger ? '' : 'P-10419');
    activeTab = params.tab || 'overview';
    const pt = MedoraStore.getPatientById(patientId);
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    if (!pt || !MedoraStore.getFacilityRecords([pt]).length) {
      container.innerHTML = ledger ? '<div class="card"><p>Patient record not found.</p><a class="btn btn-secondary" href="#patient-ledger">Back to Patient Ledger</a></div>' :
        `<div class="card"><p>Patient record not found.</p><button class="btn btn-secondary" onclick="PatientBillingPage.returnToList()">Back to Patient Billing</button></div>`;
      return;
    }

    const sum = MedoraStore.getPatientFinancialSummary(pt.id);
    const state = MedoraStore.getState();
    const selected = MedoraStore.getFacilityRecords(state.admissions).find(a => a.patientId === pt.id && a.id === params.admissionId);
    const sameEncounter = r => r.patientId === pt.id && (!selected || r.encounterId === selected.encounterId);
    const charges = state.capturedCharges.filter(sameEncounter);
    const invoices = state.invoices.filter(sameEncounter);
    const linked = id => invoices.some(i => i.id === id);
    const payments = state.payments.filter(p => sameEncounter(p) || p.patientId === pt.id && linked(p.invoiceId));
    const claims = state.insuranceClaims.filter(c => c.patientId === pt.id && (!selected || c.admissionId === selected.id || linked(c.invoiceId)));
    const refunds = state.refunds.filter(r => r.patientId === pt.id && (!selected || linked(r.invoiceId) || payments.some(p => p.id === r.paymentId)));
    const discounts = state.discounts.filter(d => d.patientId === pt.id && (!selected || linked(d.invoiceId)));
    const opdEncs = state.opdEncounters.filter(e => e.patientId === pt.id);
    const primaryEnc = selected ? null : opdEncs[0] || null;
    const adm = selected || state.admissions.find(a => a.patientId === pt.id) || null;
    const from = ledger ? 'patient-ledger' : params.from === 'discharge' ? 'ipd-discharge?tab=discharge' : params.from === 'running' ?
      'ipd-discharge' + (params.running === '1' ? '?running=1' : '') : '';
    admissionContext = selected ? `&admissionId=${encodeURIComponent(selected.id)}&from=${params.from === 'discharge' ? 'discharge' : 'running'}${params.running === '1' ? '&running=1' : ''}` : '';
    if (selected) {
      const account = BillingWorkspace.admissionSummary(selected);
      Object.assign(sum, { totalCharges: account.gross, uninvoicedCharges: account.unbilled, totalInvoiced: account.invoiced,
        draftInvoicesAmount: invoices.filter(i => i.status === 'Draft').reduce((n, i) => n + i.totalAmount, 0),
        draftReservedCharges: charges.filter(c => invoices.some(i => i.status === 'Draft' && i.id === c.invoiceId)).reduce((n, c) => n + c.amount, 0) });
    }

    container.innerHTML = `
      <div style="margin-bottom:14px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="${from ? `MedoraRouter.navigate('${from}')` : "MedoraRouter.goBack('patient-billing')"}">
          ${ic('chevronLeft')} ${esc(ledger ? 'Back to Patient Ledger' : from ? 'Back to IPD & Discharge' : MedoraRouter.getPreviousRouteLabel('Back to Patient Billing'))}
        </button>
      </div>

      <!-- Patient Financial Header Card -->
      <div class="card" style="margin-bottom:20px; padding:20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:16px;">
            ${MedoraComponents.renderAvatar(pt.name, null, 56)}
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h1 style="font-size:20px; margin:0;">${esc(pt.name)}</h1>
                ${MedoraComponents.renderBadge(pt.patientType)}
              </div>
              <div class="text-sub" style="margin-top:4px;">
                Universal Medora ID: <span class="text-mono semibold">${esc(pt.universalMedoraId || pt.temporaryPatientId || 'Pending Link')}</span> ·
                ${ledger ? `Patient ID: <span class="text-mono semibold">${esc(pt.id)}</span> · ` : ''}Local MRN: <span class="text-mono semibold">${esc(pt.mrn)}</span> ·
                ${pt.dob ? `DOB: ${esc(pt.dob)} (Age ${pt.age}y)` : `Age: ~${pt.age}y (Estimated)`} · ${esc(pt.gender)}
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Contact: <strong>${esc(pt.phone)}</strong> · Assigned Facility: <strong>${esc(pt.facility)}</strong>
              </div>
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            ${ledger ? `<button type="button" class="btn btn-secondary btn-sm" id="ledger-download">${ic('download')} Download Statement</button>
              <button type="button" class="btn btn-secondary btn-sm" id="ledger-print">${ic('printer')} Print Statement</button>` :
              `<button type="button" class="btn btn-secondary btn-sm" onclick="${selected
              ? `InvoicesPage.openGenerateInvoiceModal('${esc(pt.id)}','${esc(selected.encounterId)}','IPD Interim Invoice')`
              : `InvoicesPage.openGenerateInvoiceModal('${esc(pt.id)}')`}">${ic('plus')} Generate Invoice</button>`}
          </div>
        </div>
      </div>

      ${ledger ? '<div id="patient-ledger-detail-body"></div>' : `
      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'overview')">Billing Overview</button>
        <button class="tab-btn ${activeTab === 'charges' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'charges')">Service Charges <span class="tab-count">${charges.length}</span></button>
        <button class="tab-btn ${activeTab === 'invoices' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'invoices')">Invoices <span class="tab-count">${invoices.length}</span></button>
        <button class="tab-btn ${activeTab === 'payments' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'payments')">Payments & Receipts <span class="tab-count">${payments.length}</span></button>
        <button class="tab-btn ${activeTab === 'insurance' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'insurance')">Insurance <span class="tab-count">${claims.length}</span></button>
        <button class="tab-btn ${activeTab === 'refunds' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'refunds')">Refunds & Discounts <span class="tab-count">${refunds.length + discounts.length}</span></button>
        <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="PatientDetailPage.setTab('${pt.id}', 'history')">Financial History</button>
      </div>

      <div id="patient-detail-tab-body">
        ${renderTabBody(pt, sum, charges, invoices, payments, claims, refunds, discounts, primaryEnc, adm, fmt, esc)}
        ${['overview', 'payments'].includes(activeTab) ? renderReceptionPayments(pt.id,
          selected ? [selected.encounterId] : [...new Set(invoices.map(i => i.encounterId))]) : ''}
      </div>`}
    `;
    if (ledger) BillingWorkspace.renderLedgerDetail(container, pt, params);
  }

  function renderReceptionPayments(patientId, encounterIds) {
    const data = encounterIds.flatMap(id => MedoraStore.receptionCollections(patientId, id));
    if (!data.length) return '';
    const esc = MedoraComponents.escapeHtml;
    return '<section class="billing-detail-section"><h4>Previously Collected at Reception</h4>' +
      BillingWorkspace.table(['Encounter', 'Invoice', 'Payment', 'Receipt', 'Collected'], data.map(({ payment, invoice, receipt }) => [
        esc(invoice.encounterId), esc(invoice.id), esc(payment.id), esc(receipt?.id || '—'), MedoraStore.formatMoney(payment.amount)
      ])) + '</section>';
  }

  function setTab(patientId, tab) {
    activeTab = tab;
    MedoraRouter.navigate(`patient-detail?patientId=${encodeURIComponent(patientId)}&tab=${tab}${admissionContext}`);
  }

  function mapChargeStatusLabel(c, invoices) {
    if (c.status === 'Cancelled') return 'Cancelled';
    if (c.invoiceId) {
      const inv = invoices.find(i => i.id === c.invoiceId);
      if (inv && inv.status === 'Paid') return 'Paid';
      return 'Invoiced';
    }
    return 'Pending';
  }

  function renderTabBody(pt, sum, charges, invoices, payments, claims, refunds, discounts, primaryEnc, adm, fmt, esc) {
    if (activeTab === 'overview') {
      return `
        <div class="summary-row-grid patient-detail-summary">
          <div class="compact-kpi-box">
            <div class="compact-kpi-label">Total Service Charges</div>
            <div class="compact-kpi-value">${fmt(sum.totalCharges)}</div>
            <div class="compact-kpi-sub">Unbilled: ${fmt(sum.uninvoicedCharges)} · Draft reserved: ${fmt(sum.draftReservedCharges)}</div>
          </div>
          <div class="compact-kpi-box">
            <div class="compact-kpi-label">Finalized Invoiced</div>
            <div class="compact-kpi-value">${fmt(sum.totalInvoiced)}</div>
            <div class="compact-kpi-sub">Draft Invoices: ${fmt(sum.draftInvoicesAmount)}</div>
          </div>
        </div>

        <div class="patient-overview-grid">
          <!-- Patient & Visit Information -->
          <div class="card">
            <div class="card-header"><div class="card-title">Patient & Visit Information</div></div>
            <div style="font-size:12.5px; line-height:1.75; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;">
              <div><strong>Patient ID:</strong> <span class="text-mono">${esc(pt.id)}</span></div>
              <div><strong>Patient Type:</strong> ${esc(pt.patientType)}</div>
              <div><strong>Registration Date:</strong> ${esc((primaryEnc && primaryEnc.registrationDate) || (adm ? adm.admissionDate.split(' ')[0] : 'Not Available'))}</div>
              <div><strong>Appointment ID:</strong> <span class="text-mono">${esc(primaryEnc && primaryEnc.appointmentId ? primaryEnc.appointmentId : 'Not Applicable')}</span></div>
              <div><strong>Appointment Time:</strong> ${esc(primaryEnc ? `${primaryEnc.date} ${primaryEnc.time}` : 'Not Applicable')}</div>
              <div><strong>Encounter ID:</strong> <span class="text-mono">${esc(primaryEnc ? primaryEnc.id : (adm ? adm.id : 'Not Available'))}</span></div>
              <div><strong>Consulting Doctor:</strong> ${esc(primaryEnc ? primaryEnc.doctor : (adm ? adm.admittingDoctor : 'Not Available'))}</div>
              <div><strong>Department:</strong> ${esc(primaryEnc ? primaryEnc.department : (adm ? adm.department : 'Not Available'))}</div>
              <div><strong>Visit Type:</strong> ${esc(primaryEnc ? primaryEnc.consultationType : (adm ? 'Inpatient Admission' : 'Not Available'))}</div>
              <div><strong>Email:</strong> ${esc(pt.email || 'Not Available')}</div>
            </div>
          </div>

          <!-- Billing & Insurance Profile -->
          <div class="card">
            <div class="card-header"><div class="card-title">Billing & Insurance Profile</div></div>
            <div style="font-size:12.5px; line-height:1.8;">
              <div><strong>Insurance Provider:</strong> ${esc(pt.insuranceProvider || 'Self-Pay')}</div>
              <div><strong>Policy Reference:</strong> <span class="text-mono">${esc(pt.policyNumber || 'Not Applicable')}</span></div>
              <div><strong>Loyalty Points:</strong> ${pt.loyaltyPoints || 0} pts (${esc(pt.loyaltyTier || 'None')})</div>
              <div class="masked-data-notice" style="margin-top:12px;">
                Clinical notes, diagnoses, and restricted medical records are hidden from Billing Staff per MEDORA privacy rules.
              </div>
            </div>
          </div>

          ${adm ? `
            <!-- IPD Admission Information (Only shown for Admitted / IPD patients) -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">Admission Information</div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="PatientBillingPage.openIpdDetailModal('${adm.id}')">IPD Bed & Discharge Bill</button>
              </div>
              <div style="font-size:12.5px; line-height:1.75; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;">
                <div><strong>Admission ID:</strong> <span class="text-mono">${esc(adm.id)}</span></div>
                <div><strong>Admission Date:</strong> ${esc(adm.admissionDate)}</div>
                <div><strong>Assigned Doctor:</strong> ${esc(adm.admittingDoctor)}</div>
                <div><strong>Ward:</strong> ${esc(adm.ward)}</div>
                <div><strong>Room / Bed:</strong> ${esc(adm.room)} · ${esc(adm.bed)}</div>
                <div><strong>Daily Bed Rate:</strong> <span class="amount-cell">${fmt(adm.dailyBedRate)}/day</span></div>
                <div><strong>Admission Status:</strong> ${MedoraComponents.renderBadge(adm.admissionStatus)}</div>
                <div><strong>Discharge Approval:</strong> ${esc(adm.dischargeApproval && adm.dischargeApproval.approved ? `Approved by ${adm.dischargeApproval.approvedBy}` : 'Pending Clinical Decision')}</div>
              </div>
            </div>
          ` : ''}

          <!-- Service Charges Summary -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Service Charges Summary (${charges.length})</div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="PatientDetailPage.setTab('${pt.id}', 'charges')">Open Service Charges</button>
            </div>
            ${charges.length === 0 ? `<div class="text-sub">No service charges recorded.</div>` : charges.slice(0, 4).map(c => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 0; border-bottom:1px solid var(--border-light); font-size:12.5px;">
                <div><strong>${esc(c.category)}</strong> <span class="text-sub">(${esc(c.department)})</span></div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="amount-cell">${fmt(c.amount)}</span>
                  ${MedoraComponents.renderBadge(mapChargeStatusLabel(c, invoices))}
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Recent Invoices -->
          <div class="card">
            <div class="card-header"><div class="card-title">Recent Invoices</div></div>
            ${invoices.length === 0 ? `<div class="text-sub">No invoices yet.</div>` : invoices.slice(0, 4).map(i => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--border-light); font-size:12.5px;">
                <div><a href="javascript:void(0)" class="hover-link text-mono semibold" onclick="InvoicesPage.openInvoiceModal('${i.id}')">${esc(i.id)}</a> · ${esc(i.invoiceType)}</div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="amount-cell">${fmt(i.totalAmount)}</span>
                  ${MedoraComponents.renderBadge(i.status)}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (activeTab === 'charges') {
      return `
        <div class="table-wrapper"><div class="table-responsive"><table class="table">
          <thead><tr><th>Charge Ref</th><th>Service Name</th><th>Department</th><th>Encounter Ref</th><th>Date</th><th>Qty</th><th>Unit Rate</th><th>Total</th><th>Source</th><th>Status</th><th>Linked Invoice</th></tr></thead>
          <tbody>
            ${charges.length === 0 ? `<tr><td colspan="11" style="text-align:center; padding:20px;">No service charges for this patient.</td></tr>` : charges.map(c => `
              <tr>
                <td class="text-mono">${esc(c.id)}</td>
                <td><strong>${esc(c.category)}</strong><br/><span class="text-sub">${esc(c.description)}</span></td>
                <td>${esc(c.department)}</td>
                <td class="text-mono">${esc(c.encounterId)}</td>
                <td>${esc(c.serviceDate)}</td>
                <td>${c.qty}</td>
                <td class="amount-cell">${fmt(c.unitPrice)}</td>
                <td class="amount-cell">${fmt(c.amount)}</td>
                <td>${esc(c.sourcePortal)}</td>
                <td>${MedoraComponents.renderBadge(mapChargeStatusLabel(c, invoices))}</td>
                <td class="text-mono">${c.invoiceId ? `<a href="javascript:void(0)" class="hover-link" onclick="InvoicesPage.openInvoiceModal('${c.invoiceId}')">${esc(c.invoiceId)}</a>` : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table></div></div>
      `;
    }

    if (activeTab === 'invoices') {
      return `
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>Invoice #</th><th>Type</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${invoices.map(i => `<tr><td class="text-mono semibold">${esc(i.id)}</td><td>${esc(i.invoiceType)}</td><td>${esc(i.date)}</td><td class="amount-cell">${fmt(i.totalAmount)}</td><td class="amount-cell">${fmt(i.paidAmount)}</td><td class="amount-cell">${fmt(i.outstandingBalance)}</td><td>${MedoraComponents.renderBadge(i.status)}</td><td><button class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${i.id}')">View</button></td></tr>`).join('')}
          </tbody>
        </table></div>
      `;
    }

    if (activeTab === 'payments') {
      return `
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>Payment ID</th><th>Invoice</th><th>Method</th><th>Amount</th><th>Date</th><th>Source</th><th>Status</th><th>Receipt</th></tr></thead>
          <tbody>
            ${payments.map(p => `<tr><td class="text-mono">${esc(p.id)}</td><td class="text-mono">${esc(p.invoiceId)}</td><td>${esc(p.method)}</td><td class="amount-cell">${fmt(p.amount)}</td><td>${esc(p.date)}</td><td>${esc(p.collectionSource)}</td><td>${MedoraComponents.renderBadge(p.status)}</td><td>${p.receiptId ? `<button class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openReceiptModal('${p.receiptId}')">${esc(p.receiptId)}</button>` : '-'}</td></tr>`).join('')}
          </tbody>
        </table></div>
      `;
    }

    if (activeTab === 'insurance') {
      return `
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>Claim ID</th><th>Provider</th><th>Policy</th><th>Invoice</th><th>Claimed</th><th>Approved</th><th>Status</th></tr></thead>
          <tbody>
            ${claims.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:20px;">No insurance claims for this patient.</td></tr>` : claims.map(c => `<tr><td class="text-mono">${esc(c.id)}</td><td>${esc(c.provider)}</td><td class="text-mono">${esc(c.policyRef)}</td><td class="text-mono">${esc(c.invoiceId)}</td><td class="amount-cell">${fmt(c.claimedAmount)}</td><td class="amount-cell">${fmt(c.approvedAmount)}</td><td>${MedoraComponents.renderBadge(c.status)}</td></tr>`).join('')}
          </tbody>
        </table></div>
      `;
    }

    if (activeTab === 'refunds') {
      return `
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>ID</th><th>Kind</th><th>Invoice</th><th>Amount</th><th>Reason</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            ${refunds.map(r => `<tr><td class="text-mono">${esc(r.id)}</td><td>Refund</td><td class="text-mono">${esc(r.invoiceId)}</td><td class="amount-cell">${fmt(r.requestedAmount)}</td><td>${esc(r.reason)}</td><td>${esc(r.requestDate)}</td><td>${MedoraComponents.renderBadge(r.status)}</td></tr>`).join('')}
            ${discounts.map(d => `<tr><td class="text-mono">${esc(d.id)}</td><td>Discount (${esc(d.discountType)})</td><td class="text-mono">${esc(d.invoiceId)}</td><td class="amount-cell">${fmt(d.calculatedAmount)}</td><td>${esc(d.reason)}</td><td>${esc(d.requestDate)}</td><td>${MedoraComponents.renderBadge(d.status)}</td></tr>`).join('')}
          </tbody>
        </table></div>
      `;
    }

    // Financial History chronological ledger
    const events = [
      ...charges.map(c => ({ date: c.serviceDate, type: 'Service Charge', ref: c.id, desc: `${c.category} (${c.department})`, amt: c.amount, status: mapChargeStatusLabel(c, invoices) })),
      ...invoices.map(i => ({ date: i.date, type: 'Invoice', ref: i.id, desc: i.invoiceType, amt: i.totalAmount, status: i.status })),
      ...payments.map(p => ({ date: p.date, type: 'Payment', ref: p.id, desc: `${p.method} (${p.collectionSource})`, amt: p.amount, status: p.status })),
      ...refunds.map(r => ({ date: r.requestDate, type: 'Refund', ref: r.id, desc: r.reason, amt: r.requestedAmount, status: r.status })),
      ...discounts.map(d => ({ date: d.requestDate, type: 'Discount', ref: d.id, desc: d.discountType, amt: d.calculatedAmount, status: d.status }))
    ];
    return `
      <div class="table-wrapper"><table class="table">
        <thead><tr><th>Date</th><th>Type</th><th>Reference</th><th>Details</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          ${events.map(e => `<tr><td>${esc(e.date)}</td><td><strong>${esc(e.type)}</strong></td><td class="text-mono">${esc(e.ref)}</td><td>${esc(e.desc)}</td><td class="amount-cell">${fmt(e.amt)}</td><td>${MedoraComponents.renderBadge(e.status)}</td></tr>`).join('')}
        </tbody>
      </table></div>
    `;
  }

  return { render, setTab };
})();
