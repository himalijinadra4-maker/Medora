/**
 * MEDORA RECEPTION PORTAL — PHARMACY COORDINATION (REC-P1-018)
 * Front-desk screen to guide a patient to the pharmacy and check basic prescription/payment status.
 * Capabilities:
 * 1. Guide Patient to Pharmacy (Directional guidance to assigned window/counter + routing slips)
 * 2. View Prescription Status (Status Only - strict restriction: No drug names, dosages, or formulations)
 * 3. View Payment Status (Clearance verification, cashier settlement status, and billing desk integration)
 * Acceptance Criteria: Pharmacy coordination and prescription status are displayed correctly.
 */

window.MedoraPharmacyPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const orders = (store && store.getFacilityPharmacyOrders) ? store.getFacilityPharmacyOrders() : [];

    const totalRequests = orders.length;
    const awaiting = orders.filter(o => (o.processingStatus || '').includes('Awaiting') || (o.processingStatus || '').includes('Processing')).length;
    const ready = orders.filter(o => (o.processingStatus || '').includes('Ready') || (o.pickupStatus || '').includes('Ready') || (o.pickupStatus || '').includes('Awaiting Pickup')).length;
    const pendingPayment = orders.filter(o => (o.paymentStatus || '').includes('Pending')).length;

    let selectedStatus = 'All';
    let selectedPayment = 'All';
    let searchQuery = '';

    function getFilteredOrders() {
      return orders.filter(o => {
        const pStatus = o.processingStatus || '';
        const matchesStatus = selectedStatus === 'All' ||
          (selectedStatus === 'Ready' && pStatus.toLowerCase().includes('ready')) ||
          (selectedStatus === 'Processing' && pStatus.toLowerCase().includes('process')) ||
          (selectedStatus === 'Completed' && (pStatus.toLowerCase().includes('complete') || (o.pickupStatus || '').toLowerCase().includes('collect')));

        const payStatus = o.paymentStatus || '';
        const matchesPayment = selectedPayment === 'All' ||
          (selectedPayment === 'Paid' && payStatus.toLowerCase().includes('paid')) ||
          (selectedPayment === 'Pending' && payStatus.toLowerCase().includes('pending'));

        const pName = o.patientName || '';
        const mrn = o.mrn || '';
        const rx = o.rxRef || '';
        const loc = o.assignedPharmacy || o.pharmacyLocation || '';
        const tok = o.token || '';
        const matchesSearch = !searchQuery ||
          pName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          mrn.toLowerCase().includes(searchQuery.toLowerCase()) ||
          rx.toLowerCase().includes(searchQuery.toLowerCase()) ||
          loc.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tok.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesStatus && matchesPayment && matchesSearch;
      });
    }

    function updateTable() {
      const filtered = getFilteredOrders();
      const tbody = document.getElementById('pharmacy-table-tbody');
      if (tbody) {
        tbody.innerHTML = renderOrderRows(filtered);
      }
    }

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Pharmacy Coordination</h1>
          <p class="page-subtitle">Front-desk screen to guide a patient to the pharmacy and check basic prescription and payment clearance status.</p>
        </div>
        <div class="page-header-actions" style="display:flex; gap:8px;">
          <button class="btn btn-primary" id="btn-quick-guide-patient">
            ${icons.get('arrowRight')} Guide Patient
          </button>
        </div>
      </div>

      <!-- Pharmaceutical Confidentiality Alert -->
      <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:18px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
        ${icons.get('shieldCheck')}
        <span><strong>PHARMACY DISPENSING BOUNDARY:</strong> Prescription dosages, active pharmaceutical ingredients, drug-drug interaction alerts and dispensing authorizations are restricted to licensed pharmacists. Reception staff coordinate payment verification and patient pickup.</span>
      </div>

      <!-- Main Coordination Table Card -->
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div class="card-title">
            ${icons.get('pharmacy')}
            <span>Prescription Status Tracker</span>
          </div>
          <span style="font-size:12px; color:var(--text-secondary);">
            Synchronized with Outpatient & Inpatient Pharmacy Dispatches
          </span>
        </div>

        <div class="filter-bar" style="margin-bottom:14px;">
          <div class="filter-left" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <div class="search-box">
              ${icons.get('search')}
              <input type="text" class="form-control" id="pharmacy-search-input" placeholder="Search by patient, MRN, Rx Ref, or counter..." />
            </div>

            <select class="select-filter" id="pharmacy-status-filter">
              <option value="All">All Prescription Statuses</option>
              <option value="Ready">Ready for Pickup</option>
              <option value="Processing">Awaiting Processing</option>
              <option value="Completed">Completed / Collected</option>
            </select>

            <select class="select-filter" id="pharmacy-payment-filter">
              <option value="All">All Payment Clearances</option>
              <option value="Paid">Paid / Cleared</option>
              <option value="Pending">Pending Payment</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>Prescription Reference</th>
                <th>Assigned Pharmacy Location</th>
                <th>Prescription Processing Status</th>
                <th>Payment Clearance</th>
                <th>Pickup Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="pharmacy-table-tbody">
              ${renderOrderRows(orders)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderOrderRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No pharmacy coordination records found matching criteria.</td></tr>`;
      }

      return records.map(o => {
        const orderId = o.id || o.rxRef;
        const isReady = (o.processingStatus || '').toLowerCase().includes('ready');
        const isCompleted = (o.processingStatus || '').toLowerCase().includes('complete') || (o.pickupStatus || '').toLowerCase().includes('collect');
        const isPaid = (o.paymentStatus || '').toLowerCase().includes('paid');

        let statusBadgeClass = 'badge-warning';
        if (isCompleted) statusBadgeClass = 'badge-neutral';
        else if (isReady) statusBadgeClass = 'badge-success';

        return `
          <tr>
            <td>
              <div style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(o.patientName, o.patientId, o.mrn)}</div>
              <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${o.mrn || 'MRN-ONFILE'}</div>
            </td>
            <td>
              <div class="text-mono" style="font-size:12px; color:var(--text-primary); font-weight:600;">${o.rxRef}</div>
              ${o.token ? `<div class="text-mono" style="font-size:11px; color:var(--primary, #0D9488);">Token: ${o.token}</div>` : ''}
            </td>
            <td style="font-size:12px;">
              <div style="font-weight:500;">${o.assignedPharmacy || o.pharmacyLocation || 'Main Dispensary'}</div>
            </td>
            <td>
              <span class="badge ${statusBadgeClass}">
                <span class="badge-dot"></span>
                ${o.processingStatus}
              </span>
            </td>
            <td>
              <span class="badge ${isPaid ? 'badge-success' : 'badge-critical'}">
                ${o.paymentStatus}
              </span>
            </td>
            <td style="font-size:12px; font-weight:500;">${o.pickupStatus}</td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end; display:flex; gap:6px;">
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.checkPharmacyOrderStatus('${orderId}')" title="View Prescription Status (Status Only)">
                  ${icons.get('clock')} Status
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.viewPharmacyPaymentStatus('${orderId}')" title="View Payment Status">
                  ${icons.get('billing')} Payment
                </button>
                <button class="btn btn-primary btn-sm" onclick="MedoraActions.guidePatientToPharmacy('${orderId}')" title="Guide Patient to Pharmacy">
                  ${icons.get('arrowRight')} Guide Patient
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    const searchInput = document.getElementById('pharmacy-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        updateTable();
      };
    }

    const statusFilter = document.getElementById('pharmacy-status-filter');
    if (statusFilter) {
      statusFilter.onchange = (e) => {
        selectedStatus = e.target.value;
        updateTable();
      };
    }

    const paymentFilter = document.getElementById('pharmacy-payment-filter');
    if (paymentFilter) {
      paymentFilter.onchange = (e) => {
        selectedPayment = e.target.value;
        updateTable();
      };
    }

    const quickGuideBtn = document.getElementById('btn-quick-guide-patient');
    if (quickGuideBtn) {
      quickGuideBtn.onclick = () => {
        const firstOrder = orders[0];
        if (firstOrder) {
          window.MedoraActions.guidePatientToPharmacy(firstOrder.id || firstOrder.rxRef);
        } else {
          components.showToast('No active pharmacy orders to guide.', 'info');
        }
      };
    }
  }

  return { render };
})();
