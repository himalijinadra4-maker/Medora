/**
 * MEDORA IMAGING PORTAL — BILLING STATUS (READ-ONLY)
 * Strictly read-only billing view in GHS currency matching Reception Portal.
 * No dashboard summary cards, no invoice generation, payment collection, edits, or refunds.
 */

window.BillingStatusPage = (function() {
  'use strict';

  let activeTab = 'all'; // 'all' | 'paid' | 'pending' | 'insurance'

  function render(container, params = {}) {
    if (params && params.tab) activeTab = params.tab;
    const records = MedoraStore.getState().billingRecords || [];
    const esc = MedoraComponents.escapeHtml;

    let filtered = records;
    if (activeTab === 'paid') filtered = records.filter(r => r.paymentStatus === 'Paid');
    else if (activeTab === 'pending') filtered = records.filter(r => r.paymentStatus === 'Pending');
    else if (activeTab === 'insurance') filtered = records.filter(r => r.paymentStatus === 'Insurance' || (r.insuranceStatus || '').toLowerCase().includes('nhis') || (r.insuranceStatus || '').toLowerCase().includes('covered') || (r.insuranceStatus || '').toLowerCase().includes('approved'));

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Billing Coordination</h1>
          <p class="page-subtitle">Read-only imaging charges, payment clearance, and insurance coverage status (managed by Reception & Billing).</p>
        </div>
        <div class="page-actions">
          <span class="tag-chip" style="padding:6px 10px; font-size:11.5px;">Read-Only Access · GHS</span>
        </div>
      </div>

      <div class="tabs-header">
        <button type="button" class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-btab="all">
          All Billing Records <span class="tab-count">${records.length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'paid' ? 'active' : ''}" data-btab="paid">
          Paid <span class="tab-count">${records.filter(r => r.paymentStatus === 'Paid').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" data-btab="pending">
          Pending <span class="tab-count">${records.filter(r => r.paymentStatus === 'Pending').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'insurance' ? 'active' : ''}" data-btab="insurance">
          Insurance <span class="tab-count">${records.filter(r => r.paymentStatus === 'Insurance' || (r.insuranceStatus || '').toLowerCase().includes('nhis') || (r.insuranceStatus || '').toLowerCase().includes('covered') || (r.insuranceStatus || '').toLowerCase().includes('approved')).length}</span>
        </button>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Invoice Number</th>
                <th>Order ID</th>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Imaging Examination</th>
                <th>Imaging Charges</th>
                <th>Paid Amount</th>
                <th>Outstanding Balance</th>
                <th>Payment Status</th>
                <th>Insurance Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="11" style="text-align:center; padding:32px; color:var(--text-secondary);">No billing records match this filter.</td></tr>
              ` : filtered.map(b => {
                const requiresPrice = b.serviceCompletionStatus === 'Requires Pricing Configuration' || b.configuredServicePrice === null;
                const priceDisplay = requiresPrice ? 'Pricing Required' : `GHS ${Number(b.charges || 0).toFixed(2)}`;
                return `
                <tr>
                  <td class="text-mono semibold" style="font-size:11px;">
                    <div>${esc(b.invoiceNumber)}</div>
                    ${b.serviceReference ? `<div class="text-sub" style="font-size:10px;">${esc(b.serviceReference)}</div>` : ''}
                  </td>
                  <td class="text-mono" style="font-size:11px;">
                    <div>${esc(b.orderId)}</div>
                    <span class="tag-chip" style="font-size:10px;">${esc(b.encounterType || 'OPD')}${b.admissionId ? ` · ${esc(b.admissionId)}` : (b.encounterId ? ` · ${esc(b.encounterId)}` : '')}</span>
                  </td>
                  <td>
                    ${MedoraComponents.renderPatientNameLink(b.patientName, b.patientId)}
                    <div class="text-sub text-mono" style="font-size:10px;">${esc(b.universalMedoraId || b.temporaryPatientId || b.patientId)}</div>
                  </td>
                  <td class="text-mono" style="font-size:11px;">${esc(b.mrn)}</td>
                  <td style="max-width:155px;">
                    <div>${esc(b.examination)}</div>
                    <div class="text-sub" style="font-size:10.5px;">${esc(b.serviceCompletionStatus || 'Pending')}</div>
                  </td>
                  <td class="semibold" style="white-space:nowrap;">${priceDisplay}</td>
                  <td style="white-space:nowrap;">GHS ${Number(b.paidAmount || 0).toFixed(2)}</td>
                  <td style="font-weight:600; white-space:nowrap; color:${b.outstandingBalance > 0 ? 'var(--warning-text)' : 'var(--text-secondary)'};">${requiresPrice ? '—' : `GHS ${Number(b.outstandingBalance || 0).toFixed(2)}`}</td>
                  <td>${MedoraComponents.renderBadge(b.paymentStatus)}</td>
                  <td style="max-width:140px;"><span class="tag-chip" style="white-space:normal;">${esc(b.billingIntegrationStatus || b.insuranceStatus)}</span></td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="BillingStatusPage.viewBillingDetails('${b.invoiceNumber}')">View Billing Details</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="BillingStatusPage.viewInvoice('${b.invoiceNumber}')">View Invoice</button>
                    </div>
                  </td>
                </tr>
              `; }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-btab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-btab');
        render(container);
      };
    });
  }

  function viewBillingDetails(invoiceNumber) {
    const b = (MedoraStore.getState().billingRecords || []).find(r => r.invoiceNumber === invoiceNumber);
    if (!b) return;
    const esc = MedoraComponents.escapeHtml;
    const requiresPrice = b.serviceCompletionStatus === 'Requires Pricing Configuration' || b.configuredServicePrice === null;
    MedoraComponents.openModal({
      title: `Billing Details (Read-Only) — ${b.invoiceNumber}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Invoice Number:</strong> <span class="text-mono">${esc(b.invoiceNumber)}</span> · <strong>Service Ref:</strong> <span class="text-mono">${esc(b.serviceReference || '—')}</span></div>
          <div><strong>Imaging Order ID:</strong> <span class="text-mono">${esc(b.orderId)}</span> · <strong>Service Code:</strong> <span class="text-mono">${esc(b.serviceCode || '—')}</span></div>
          <div><strong>Patient:</strong> ${esc(b.patientName)} (<span class="text-mono">${esc(b.mrn)}</span>)</div>
          <div><strong>Universal Medora ID:</strong> <span class="text-mono">${esc(b.universalMedoraId || 'Pending')}</span> · <strong>Local Hospital ID:</strong> <span class="text-mono">${esc(b.localPatientId || b.patientId)}</span></div>
          ${b.temporaryPatientId ? `<div><strong>Temporary Patient ID Reference:</strong> <span class="text-mono">${esc(b.temporaryPatientId)}</span></div>` : ''}
          <div><strong>Encounter Type:</strong> ${esc(b.encounterType || 'OPD')} (${b.encounterType === 'IPD' ? `Admission: ${esc(b.admissionId || '—')}` : `Encounter: ${esc(b.encounterId || '—')}`})</div>
          <div><strong>Imaging Examination:</strong> ${esc(b.examination)}</div>
          <div><strong>Service Completion:</strong> ${esc(b.serviceCompletionStatus || 'Pending')} ${b.serviceCompletionDateTime ? `(${esc(b.serviceCompletionDateTime)})` : ''}</div>
          <hr style="border:none; border-top:1px solid var(--border-light); margin:10px 0;" />
          <div><strong>Configured Service Price:</strong> ${requiresPrice ? '<span class="badge badge-warning">Requires Pricing Configuration</span>' : `GHS ${Number(b.configuredServicePrice || b.charges).toFixed(2)} (Read-Only Facility Catalog)`}</div>
          <div><strong>Calculated Service Amount:</strong> ${requiresPrice ? 'Requires Pricing Configuration' : `GHS ${Number(b.calculatedAmount || b.charges).toFixed(2)} (Qty: ${b.quantity || 1})`}</div>
          <div><strong>Paid Amount:</strong> GHS ${Number(b.paidAmount || 0).toFixed(2)} · <strong>Outstanding Balance:</strong> ${requiresPrice ? '—' : `GHS ${Number(b.outstandingBalance || 0).toFixed(2)}`}</div>
          <div><strong>Payment / Integration Status:</strong> ${MedoraComponents.renderBadge(b.paymentStatus)} · <span class="tag-chip">${esc(b.billingIntegrationStatus || b.insuranceStatus)}</span></div>
          <div><strong>Insurance / Account Coverage:</strong> ${esc(b.insuranceStatus)}</div>
          <div class="form-hint" style="margin-top:12px;">Read-only view: Configured prices, payment collection, final IPD discharge invoices, refunds, and adjustments are managed strictly by Admin &amp; Reception Portals.</div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function viewInvoice(invoiceNumber) {
    const b = (MedoraStore.getState().billingRecords || []).find(r => r.invoiceNumber === invoiceNumber);
    if (!b) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Imaging Invoice Slip (Read-Only) — ${b.invoiceNumber}`,
      size: 'lg',
      bodyHtml: `
        <div class="printable-sheet">
          <div style="display:flex; justify-content:space-between; border-bottom:2px solid #272A28; padding-bottom:12px; margin-bottom:16px;">
            <div>
              <h2 style="margin:0;">MEDORA — ST. JUDE MEDICAL CENTER</h2>
              <div class="text-sub">Radiology & Imaging Billing Statement (Read-Only Copy)</div>
            </div>
            <div style="text-align:right; font-size:12px;">
              <div><strong>Invoice #:</strong> <span class="text-mono">${esc(b.invoiceNumber)}</span></div>
              <div><strong>Date:</strong> ${esc(b.billingDate)}</div>
            </div>
          </div>
          <div style="font-size:12.5px; margin-bottom:16px;">
            <div><strong>Patient:</strong> ${esc(b.patientName)} (${esc(b.mrn)})</div>
            <div><strong>Imaging Order:</strong> ${esc(b.orderId)}</div>
            <div><strong>Insurance / Coverage:</strong> ${esc(b.insuranceStatus)}</div>
          </div>
          <table class="table">
            <thead><tr><th>Service Description</th><th>Charges</th><th>Paid</th><th>Balance</th></tr></thead>
            <tbody>
              <tr>
                <td>${esc(b.examination)}</td>
                <td>GHS ${b.charges.toFixed(2)}</td>
                <td>GHS ${b.paidAmount.toFixed(2)}</td>
                <td>GHS ${b.outstandingBalance.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="window.print()">Print Copy</button>
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  return { render, viewBillingDetails, viewInvoice };
})();
