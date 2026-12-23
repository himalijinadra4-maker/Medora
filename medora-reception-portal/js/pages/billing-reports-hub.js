/**
 * MEDORA RECEPTION PORTAL — BILLING & REPORTS HUB
 * Consolidates:
 * - REC-P1-014: Billing Coordination & Cashiering
 * - REC-P1-021: Operational & Administrative Reports
 *
 * Implements all 7 primary internal tabs:
 * 1. Invoices
 * 2. Pending Payments
 * 3. Payment History
 * 4. Care Program Billing
 * 5. Package Billing
 * 6. Subscription Billing
 * 7. Reports
 */

window.MedoraBillingReportsHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  function render(container, activeTab = 'invoices') {
    const store = window.MedoraStore;
    const actions = window.MedoraActions;

    const invoices = store.getFacilityInvoices ? store.getFacilityInvoices() : [];
    const pendingInvoices = invoices.filter(i => (i.outstandingAmount && i.outstandingAmount > 0) || i.status === 'Pending');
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

    let currentTab = tabMapping[activeTab] || 'invoices';

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Billing</h1>
          <p class="page-subtitle">Patient registration fees, consultation invoices, cash & digital settlements and cashiering.</p>
        </div>
        <div class="page-header-actions" id="billing-header-actions">
          ${getHeaderAction(currentTab)}
        </div>
      </div>

      <!-- 6 Primary Billing Tabs -->
      <div class="tabs-header" id="billing-reports-hub-tabs">
        <button class="tab-btn ${currentTab === 'invoices' ? 'active' : ''}" data-tab="invoices">
          Invoices <span class="tab-count">${invoices.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pending' ? 'active' : ''}" data-tab="pending">
          Pending Payments <span class="tab-count">${pendingInvoices.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'history' ? 'active' : ''}" data-tab="history">
          Payment History <span class="tab-count">${paidInvoices.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'care-programs' ? 'active' : ''}" data-tab="care-programs">
          Care Program Billing <span class="tab-count">${careProgramBilling.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'packages' ? 'active' : ''}" data-tab="packages">
          Package Billing <span class="tab-count">${packageBilling.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'subscriptions' ? 'active' : ''}" data-tab="subscriptions">
          Subscription Billing <span class="tab-count">${subscriptionBilling.length}</span>
        </button>
      </div>

      <!-- Hub Content Area -->
      <div class="hub-content" id="billing-reports-tab-content"></div>
    `;

    function getHeaderAction(tab) {
      return `
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary" onclick="window.MedoraActions.openGenerateInvoiceModal('registration')">
            ${icons.get('fileText')} Registration Fee
          </button>
          <button class="btn btn-primary" onclick="window.MedoraActions.openGenerateInvoiceModal('consultation')">
            ${icons.get('plus')} Generate Consultation Invoice
          </button>
        </div>
      `;
    }

    // Attach Tab Switching
    document.querySelectorAll('#billing-reports-hub-tabs .tab-btn').forEach(btn => {
      btn.onclick = (e) => {
        const targetTab = e.currentTarget.getAttribute('data-tab');
        switchTab(targetTab);
      };
    });

    function switchTab(tabKey) {
      currentTab = tabKey;
      document.querySelectorAll('#billing-reports-hub-tabs .tab-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === tabKey);
      });
      const actContainer = document.getElementById('billing-header-actions');
      if (actContainer) actContainer.innerHTML = getHeaderAction(tabKey);
      renderTab();
    }

    function renderTab() {
      const tabContent = document.getElementById('billing-reports-tab-content');
      if (!tabContent) return;

      if (currentTab === 'invoices') {
        renderInvoicesTable(tabContent, invoices);
      } else if (currentTab === 'pending') {
        renderPendingTable(tabContent, pendingInvoices);
      } else if (currentTab === 'history') {
        renderHistoryTable(tabContent, paidInvoices);
      } else if (currentTab === 'care-programs') {
        renderCareProgramBillingTable(tabContent, careProgramBilling);
      } else if (currentTab === 'packages') {
        renderPackageBillingTable(tabContent, packageBilling);
      } else if (currentTab === 'subscriptions') {
        renderSubscriptionBillingTable(tabContent, subscriptionBilling);
      }
    }

    // --- RENDERERS FOR EACH TAB ---

    function renderInvoicesTable(contentEl, items) {
      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title">All Invoices</div>
              <div class="card-subtitle">Registration fees, consultation fees, lab charges and specialized intake invoices.</div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">${items.length} records found</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Date</th>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Billing Type</th>
                  <th>Total (GHS)</th>
                  <th>Paid (GHS)</th>
                  <th>Balance (GHS)</th>
                  <th>Status</th>
                  <th>Payment Method</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(inv => {
                  const invDate = inv.dateIssued || inv.invoiceDate || inv.date || '2026-11-24';
                  const total = parseFloat(inv.totalAmount) || 0;
                  const paid = parseFloat(inv.paidAmount) || 0;
                  const bal = parseFloat(inv.outstandingAmount) || (total - paid);
                  const isPaid = inv.status === 'Paid' || bal <= 0;
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${inv.id}</td>
                      <td>${invDate}</td>
                      <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(inv.patientName, inv.patientId, inv.mrn)}</td>
                      <td class="text-mono">${inv.mrn}</td>
                      <td>${inv.billingType}</td>
                      <td style="font-weight:600;">GHS ${total.toFixed(2)}</td>
                      <td>GHS ${paid.toFixed(2)}</td>
                      <td style="font-weight:600;">GHS ${bal.toFixed(2)}</td>
                      <td>
                        <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'}">${inv.status}</span>
                      </td>
                      <td>${inv.paymentMethod || 'Desk Pending'}</td>
                      <td>
                        <div class="table-actions">
                          ${!isPaid ? `
                            <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.openReceivePaymentModal('${inv.id}')">
                              ${icons.get('check')} Pay
                            </button>
                          ` : ''}
                          <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.printInvoiceSlip('${inv.id}')">
                            ${icons.get('printer')} Invoice
                          </button>
                          ${paid > 0 ? `
                            <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.printReceiptSlip('${inv.id}')">
                              ${icons.get('printer')} Receipt
                            </button>
                          ` : ''}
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

    function renderPendingTable(contentEl, items) {
      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title">Pending & Partial Payments</div>
              <div class="card-subtitle">Invoices awaiting settlement before clinical consultation or discharge.</div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">${items.length} pending settlement</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Date</th>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Billing Type</th>
                  <th>Total Due</th>
                  <th>Outstanding Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No pending invoices. All front-desk accounts are settled.</td></tr>
                ` : items.map(inv => {
                  const invDate = inv.dateIssued || inv.invoiceDate || inv.date || '2026-11-24';
                  const total = parseFloat(inv.totalAmount) || 0;
                  const bal = parseFloat(inv.outstandingAmount) || total;
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${inv.id}</td>
                      <td>${invDate}</td>
                      <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(inv.patientName, inv.patientId, inv.mrn)}</td>
                      <td class="text-mono">${inv.mrn}</td>
                      <td>${inv.billingType}</td>
                      <td>GHS ${total.toFixed(2)}</td>
                      <td style="font-weight:700;">GHS ${bal.toFixed(2)}</td>
                      <td><span class="badge badge-warning">${inv.status}</span></td>
                      <td>
                        <div class="table-actions">
                          <button class="btn btn-primary btn-sm" onclick="window.MedoraActions.openReceivePaymentModal('${inv.id}')">
                            ${icons.get('check')} Receive Payment
                          </button>
                          <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.printInvoiceSlip('${inv.id}')">
                            ${icons.get('printer')} Bill Slip
                          </button>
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

    function renderHistoryTable(contentEl, items) {
      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title">Payment Settlement History</div>
              <div class="card-subtitle">Verified receipts, cleared invoices, settlement methods and cashier references.</div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">${items.length} cleared payments</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Receipt / Inv #</th>
                  <th>Date Settled</th>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Fee Description</th>
                  <th>Amount Paid</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(inv => {
                  const invDate = inv.dateIssued || inv.invoiceDate || inv.date || '2026-11-24';
                  const paid = parseFloat(inv.paidAmount) || parseFloat(inv.totalAmount) || 0;
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${inv.id}</td>
                      <td>${invDate}</td>
                      <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(inv.patientName, inv.patientId, inv.mrn)}</td>
                      <td class="text-mono">${inv.mrn}</td>
                      <td>${inv.billingType}</td>
                      <td style="font-weight:600;">GHS ${paid.toFixed(2)}</td>
                      <td>${inv.paymentMethod || 'Cash'}</td>
                      <td><span class="badge badge-success">Settled</span></td>
                      <td>
                        <div class="table-actions">
                          <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.printReceiptSlip('${inv.id}')">
                            ${icons.get('printer')} Print Receipt
                          </button>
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

    function renderCareProgramBillingTable(contentEl, items) {
      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title">Care Program Billing</div>
              <div class="card-subtitle">Specialized chronic disease tracks, antenatal retainers and program copay plans.</div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">${items.length} enrolled programs</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Billing ID</th>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Program Name</th>
                  <th>Billing Cycle</th>
                  <th>Copay (GHS)</th>
                  <th>Status</th>
                  <th>Next Billing</th>
                  <th>Coordinator</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.length === 0 ? `
                  <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-secondary);">No care program billing records.</td></tr>
                ` : items.map(cp => {
                  const isPaid = cp.status.includes('Paid');
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${cp.id}</td>
                      <td style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(cp.patientName, cp.patientId, cp.mrn)}</td>
                      <td class="text-mono">${cp.mrn}</td>
                      <td>${cp.programName}</td>
                      <td>${cp.cycle}</td>
                      <td style="font-weight:600;">GHS ${cp.amount.toFixed(2)}</td>
                      <td>
                        <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'}">${cp.status}</span>
                      </td>
                      <td>${cp.nextBillingDate}</td>
                      <td>${cp.coordinator}</td>
                      <td>
                        <div class="table-actions">
                          ${!isPaid ? `
                            <button class="btn btn-primary btn-sm" onclick="window.MedoraActions.openCareProgramPaymentModal('${cp.id}')">
                              ${icons.get('check')} Process Copay
                            </button>
                          ` : `
                            <button class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.showToast('Copay already settled for current cycle.', 'info')">
                              ${icons.get('check')} Verified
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
        </div>
      `;
    }

    function renderPackageBillingTable(contentEl, items) {
      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title">Package Billing</div>
              <div class="card-subtitle">Bundled healthcare service packages, surgical recovery plans and wellness packages.</div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">${items.length} active packages</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Package ID</th>
                  <th>Package Name</th>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Included Sessions</th>
                  <th>Total Cost</th>
                  <th>Paid Amount</th>
                  <th>Validity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.length === 0 ? `
                  <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-secondary);">No package billing records.</td></tr>
                ` : items.map(pkg => {
                  const isPaid = (pkg.paidAmount >= pkg.totalCost) || pkg.status.includes('Paid');
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${pkg.id}</td>
                      <td style="font-weight:600;">${pkg.packageName}</td>
                      <td>${window.MedoraComponents.renderPatientNameLink(pkg.patientName, pkg.patientId, pkg.mrn)}</td>
                      <td class="text-mono">${pkg.mrn}</td>
                      <td>${pkg.sessions}</td>
                      <td style="font-weight:600;">GHS ${pkg.totalCost.toFixed(2)}</td>
                      <td>GHS ${(pkg.paidAmount || 0).toFixed(2)}</td>
                      <td>${pkg.validity}</td>
                      <td>
                        <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'}">${pkg.status}</span>
                      </td>
                      <td>
                        <div class="table-actions">
                          ${!isPaid ? `
                            <button class="btn btn-primary btn-sm" onclick="window.MedoraActions.openPackagePaymentModal('${pkg.id}')">
                              ${icons.get('check')} Settle Package
                            </button>
                          ` : `
                            <button class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.showToast('Package fully settled and active.', 'info')">
                              ${icons.get('check')} Active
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
        </div>
      `;
    }

    function renderSubscriptionBillingTable(contentEl, items) {
      contentEl.innerHTML = `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title">Subscription Billing</div>
              <div class="card-subtitle">Recurring healthcare subscription plans, family memberships and priority retainers.</div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">${items.length} subscriptions</div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Plan ID</th>
                  <th>Plan Name</th>
                  <th>Subscriber Tier</th>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Monthly Fee</th>
                  <th>Renewal Date</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.length === 0 ? `
                  <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-secondary);">No subscription billing records.</td></tr>
                ` : items.map(sub => {
                  const isActive = sub.status.includes('Active');
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${sub.id}</td>
                      <td style="font-weight:600;">${sub.planName}</td>
                      <td>${sub.tier}</td>
                      <td>${sub.patientName}</td>
                      <td class="text-mono">${sub.mrn}</td>
                      <td style="font-weight:600;">GHS ${sub.monthlyFee.toFixed(2)}</td>
                      <td>${sub.renewalDate}</td>
                      <td>${sub.paymentMethod}</td>
                      <td>
                        <span class="badge ${isActive ? 'badge-success' : 'badge-warning'}">${sub.status}</span>
                      </td>
                      <td>
                        <div class="table-actions">
                          <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.openSubscriptionPaymentModal('${sub.id}')">
                            ${icons.get('check')} Settle / Renew
                          </button>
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

    // Initial render of the active tab
    renderTab();
  }

  return { render };
})();

// Aliases for unified router and legacy references
window.MedoraBillingHubPage = window.MedoraBillingReportsHubPage;
window.MedoraBillingPage = window.MedoraBillingReportsHubPage;
