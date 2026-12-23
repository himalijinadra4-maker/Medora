/**
 * MEDORA RECEPTION PORTAL — INDEPENDENT BILLING PAGE
 * Dedicated front-desk cashiering, invoice management, and payment intake:
 * 1. Invoices (All front-desk invoices)
 * 2. Pending Payments (Outstanding / partially paid bills)
 * 3. Payment History (Audit trail of cleared transactions & receipts)
 * 4. Care Program Billing (Chronic & maternal care subsidies)
 * 5. Package Billing (Wellness & surgical bundles)
 * 6. Subscription Billing (Periodic health membership plans)
 */

window.MedoraBillingHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let activeTab = 'invoices'; // 'invoices' | 'pending' | 'history' | 'care-programs' | 'packages' | 'subscriptions'
  let searchQuery = '';

  function render(container, initialTab = 'invoices') {
    const store = window.MedoraStore;
    const invoices = store.getFacilityInvoices ? store.getFacilityInvoices() : [];
    const pendingInvoices = invoices.filter(i => i.status === 'Pending' || (i.outstandingAmount && i.outstandingAmount > 0));
    const paidInvoices = invoices.filter(i => i.status === 'Paid' || (i.paidAmount && i.paidAmount >= i.totalAmount));

    const careProgramBilling = store.getFacilityCareProgramBilling ? store.getFacilityCareProgramBilling() : [];
    const packageBilling = store.getFacilityPackageBilling ? store.getFacilityPackageBilling() : [];
    const subscriptionBilling = store.getFacilitySubscriptionBilling ? store.getFacilitySubscriptionBilling() : [];

    const totalCollections = invoices.reduce((sum, i) => sum + (parseFloat(i.paidAmount) || 0), 0);
    const totalOutstanding = invoices.reduce((sum, i) => sum + (parseFloat(i.outstandingAmount) || 0), 0);

    const tabMapping = {
      'invoices': 'invoices',
      'all': 'invoices',
      'billing': 'invoices',
      'pending': 'pending',
      'pending-payments': 'pending',
      'history': 'history',
      'payment-history': 'history',
      'care-programs': 'care-programs',
      'care-program': 'care-programs',
      'packages': 'packages',
      'package-billing': 'packages',
      'subscriptions': 'subscriptions',
      'subscription-billing': 'subscriptions'
    };

    if (initialTab && tabMapping[initialTab]) {
      activeTab = tabMapping[initialTab];
    }

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Billing & Cashiering</h1>
            <p class="page-subtitle">Patient consultation invoices, copays, packages, payment intake and official receipt slips.</p>
          </div>
          <div class="page-header-actions" style="display:flex; gap:8px;">
            <button class="btn btn-secondary" id="btn-generate-reg-fee">
              ${icons.get('fileText')} Registration Fee
            </button>
            <button class="btn btn-primary" id="btn-generate-invoice">
              ${icons.get('plus')} Generate Consultation Invoice
            </button>
          </div>
        </div>

        <!-- 6 Independent Billing Tabs -->
        <div class="tabs-header" id="billing-primary-tabs">
          <button class="tab-btn ${activeTab === 'invoices' ? 'active' : ''}" data-tab="invoices">
            Invoices <span class="tab-count">${invoices.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" data-tab="pending">
            Pending Payments <span class="tab-count">${pendingInvoices.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-tab="history">
            Payment History <span class="tab-count">${paidInvoices.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'care-programs' ? 'active' : ''}" data-tab="care-programs">
            Care Program Billing <span class="tab-count">${careProgramBilling.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'packages' ? 'active' : ''}" data-tab="packages">
            Package Billing <span class="tab-count">${packageBilling.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'subscriptions' ? 'active' : ''}" data-tab="subscriptions">
            Subscription Billing <span class="tab-count">${subscriptionBilling.length}</span>
          </button>
        </div>

        <!-- Content Area -->
        <div class="card" style="margin-top:0;">
          ${renderTabContent()}
        </div>
      `;

      attachEvents();
    }

    function renderTabContent() {
      if (activeTab === 'invoices') return renderInvoicesTable(invoices);
      if (activeTab === 'pending') return renderInvoicesTable(pendingInvoices);
      if (activeTab === 'history') return renderInvoicesTable(paidInvoices);
      if (activeTab === 'care-programs') return renderCareProgramBillingTable(careProgramBilling);
      if (activeTab === 'packages') return renderPackageBillingTable(packageBilling);
      if (activeTab === 'subscriptions') return renderSubscriptionBillingTable(subscriptionBilling);
      return renderInvoicesTable(invoices);
    }

    function renderInvoicesTable(records) {
      if (!records || !records.length) {
        return `<div style="text-align:center; padding:32px; color:#666666;">No invoices found in this view.</div>`;
      }

      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Patient Details</th>
                <th>MRN</th>
                <th>Billing Service</th>
                <th>Total (GHS)</th>
                <th>Paid</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${records.map(i => {
                const total = parseFloat(i.totalAmount || 0).toFixed(2);
                const paid = parseFloat(i.paidAmount || 0).toFixed(2);
                const outstanding = parseFloat(i.outstandingAmount || (total - paid)).toFixed(2);
                const isPaid = i.status === 'Paid' || parseFloat(outstanding) <= 0;

                return `
                  <tr>
                    <td class="text-mono" style="font-weight:700;">${i.id}</td>
                    <td>
                      <div style="font-weight:600; color:#111111;">${window.MedoraComponents.renderPatientNameLink(i.patientName, i.patientId, i.mrn)}</div>
                      <div style="font-size:11px; color:#666666;">${i.date || 'Today'}</div>
                    </td>
                    <td class="text-mono" style="font-size:12px; color:#555555;">${i.mrn || 'MRN-RECORD'}</td>
                    <td>
                      <span class="badge badge-neutral" style="font-size:11px;">${i.billingType || i.type || 'General Consultation'}</span>
                    </td>
                    <td style="font-weight:700; color:#111111;">GHS ${total}</td>
                    <td style="color:#111111;">GHS ${paid}</td>
                    <td style="font-weight:600; color:${parseFloat(outstanding) > 0 ? '#111111' : '#666666'};">
                      GHS ${outstanding}
                    </td>
                    <td>
                      <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'}">
                        ${isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end; display:flex; gap:6px;">
                        ${!isPaid ? `
                          <button class="btn btn-primary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${i.id}')" title="Collect Payment">
                            Collect
                          </button>
                        ` : ''}
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.printInvoiceSlip('${i.id}')" title="Print Fee Invoice">
                          ${icons.get('fileText')} Invoice
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.printReceiptSlip('${i.id}')" title="Print Official Receipt">
                          ${icons.get('printer')} Receipt
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function renderCareProgramBillingTable(records) {
      if (!records || !records.length) {
        return `<div style="text-align:center; padding:32px; color:#666666;">No care program billing records found.</div>`;
      }

      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Billing ID</th>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Care Program</th>
                <th>Benefit Tier</th>
                <th>Program Fee (GHS)</th>
                <th>Subsidized Copay</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${records.map(c => `
                <tr>
                  <td class="text-mono" style="font-weight:700;">${c.id}</td>
                  <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(c.patientName, c.patientId, c.mrn)}</td>
                  <td class="text-mono" style="font-size:12px; color:#555555;">${c.mrn || 'MRN-RECORD'}</td>
                  <td><span class="badge badge-neutral">${c.programName || 'Hypertension & Diabetes'}</span></td>
                  <td>${c.tier || 'Tier 1 — Subsidized'}</td>
                  <td style="font-weight:600;">GHS ${parseFloat(c.amount || 450).toFixed(2)}</td>
                  <td style="font-weight:700; color:#111111;">GHS ${parseFloat(c.copay || 50).toFixed(2)}</td>
                  <td><span class="badge badge-success">${c.status || 'Active'}</span></td>
                  <td style="text-align:right;">
                    <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCareProgramPaymentModal('${c.id}')">
                      Process Payment
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function renderPackageBillingTable(records) {
      if (!records || !records.length) {
        return `<div style="text-align:center; padding:32px; color:#666666;">No package billing records found.</div>`;
      }

      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Package ID</th>
                <th>Patient Name</th>
                <th>Package Name</th>
                <th>Services Included</th>
                <th>Package Price</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${records.map(p => `
                <tr>
                  <td class="text-mono" style="font-weight:700;">${p.id}</td>
                  <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(p.patientName, p.patientId, p.mrn)}</td>
                  <td><span class="badge badge-neutral">${p.packageName}</span></td>
                  <td style="font-size:11.5px; color:#555555;">${p.includedServices || 'Full Labs, Consult & Imaging'}</td>
                  <td style="font-weight:700;">GHS ${parseFloat(p.price || 850).toFixed(2)}</td>
                  <td><span class="badge badge-success">${p.status || 'Active'}</span></td>
                  <td style="text-align:right;">
                    <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Package details: ${p.packageName} verified.', 'info')">
                      Details
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function renderSubscriptionBillingTable(records) {
      if (!records || !records.length) {
        return `<div style="text-align:center; padding:32px; color:#666666;">No subscription billing records found.</div>`;
      }

      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Subscription ID</th>
                <th>Patient Name</th>
                <th>Plan Name</th>
                <th>Billing Cycle</th>
                <th>Renewal Date</th>
                <th>Cycle Amount</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${records.map(s => `
                <tr>
                  <td class="text-mono" style="font-weight:700;">${s.id}</td>
                  <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(s.patientName, s.patientId, s.mrn)}</td>
                  <td><span class="badge badge-neutral">${s.planName || 'Family Wellness Annual'}</span></td>
                  <td>${s.billingCycle || 'Quarterly'}</td>
                  <td>${s.renewalDate || '2026-12-31'}</td>
                  <td style="font-weight:700;">GHS ${parseFloat(s.amount || 600).toFixed(2)}</td>
                  <td><span class="badge badge-success">${s.status || 'Active'}</span></td>
                  <td style="text-align:right;">
                    <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Subscription ${s.id} renewed.', 'success')">
                      Renew
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function attachEvents() {
      document.querySelectorAll('#billing-primary-tabs .tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      const regBtn = document.getElementById('btn-generate-reg-fee');
      if (regBtn) {
        regBtn.onclick = () => window.MedoraActions.openGenerateInvoiceModal('registration');
      }

      const invBtn = document.getElementById('btn-generate-invoice');
      if (invBtn) {
        invBtn.onclick = () => window.MedoraActions.openGenerateInvoiceModal('consultation');
      }
    }

    updateView();
  }

  return { render };
})();

// Also expose as MedoraBillingPage for legacy references
window.MedoraBillingPage = window.MedoraBillingHubPage;
