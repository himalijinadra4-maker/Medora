/**
 * MEDORA DOCTOR PORTAL — INDEPENDENT PRACTICE BILLING & PAYMENTS MODULE
 * Private practice consultation invoicing, payment recording, balances, and receipts.
 */

window.BillingPaymentsPage = (function() {
  'use strict';

  let currentTab = 'invoices'; // 'invoices', 'pending', 'history'
  let searchTerm = '';

  function formatMoney(n) {
    return `$${Number(n || 0).toFixed(2)}`;
  }

  function render(container, params = {}) {
    if (!MedoraStore.isPrivatePractice()) {
      container.innerHTML = `
        <div class="card" style="padding: 40px 24px; text-align: center; max-width: 620px; margin: 40px auto;">
          <h2 style="margin-bottom: 8px;">Billing &amp; Payments Unavailable in Hospital Mode</h2>
          <p class="text-sub" style="margin-bottom: 18px; line-height: 1.5;">
            Hospital consultation pricing and payment collection at <strong>${MedoraStore.getActiveFacility().name}</strong> are managed by the Facility Admin and Reception Portals. Switch to <strong>Independent Practice</strong> to manage private clinic invoices and payments.
          </p>
          <button class="btn btn-primary" onclick="MedoraRouter.navigate('dashboard')">Return to Dashboard</button>
        </div>
      `;
      return;
    }

    if (params && params.tab) currentTab = params.tab;
    const invoices = MedoraStore.getPrivateInvoices();
    const payments = MedoraStore.getPrivatePayments();

    const totalBilled = invoices.reduce((s, i) => s + Number(i.amount || 0), 0);
    const totalCollected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const outstandingBalance = invoices.reduce((s, i) => s + Number(i.balanceAmount != null ? i.balanceAmount : (i.amount - (i.paidAmount || 0))), 0);
    const pendingInvoices = invoices.filter(i => i.status === 'Pending' || i.status === 'Partially Paid');

    const q = searchTerm.toLowerCase().trim();
    const filterInv = (list) => {
      if (!q) return list;
      return list.filter(i =>
        (i.id || '').toLowerCase().includes(q) ||
        (i.patientName || '').toLowerCase().includes(q) ||
        (i.patientId || '').toLowerCase().includes(q) ||
        (i.consultationType || '').toLowerCase().includes(q)
      );
    };
    const filterPay = (list) => {
      if (!q) return list;
      return list.filter(p =>
        (p.receiptNumber || '').toLowerCase().includes(q) ||
        (p.invoiceId || '').toLowerCase().includes(q) ||
        (p.patientName || '').toLowerCase().includes(q) ||
        (p.method || '').toLowerCase().includes(q)
      );
    };

    const filteredInvoices = filterInv(currentTab === 'pending' ? pendingInvoices : invoices);
    const filteredPayments = filterPay(payments);
    const schedule = MedoraStore.getFacilityFeeSchedule('independent-practice');

    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px; flex-wrap:wrap; gap:12px;">
        <div>
          <h1>Billing &amp; Payments</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Independent Practice Consultation Invoices, Direct Payment Settlement &amp; Receipts · Configured Fees:
            <strong>In-Person ${schedule.inPerson}</strong> · <strong>Teleconsultation ${schedule.teleconsultation}</strong> · <strong>Follow-up ${schedule.followUp}</strong>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          <button class="btn btn-secondary" onclick="MedoraRouter.navigate('settings?section=practice-fees')">
            ${MedoraComponents.getIcon('settings')} Configure Fees
          </button>
          <button class="btn btn-primary" id="btn-generate-invoice">
            ${MedoraComponents.getIcon('plus')} Generate Invoice
          </button>
        </div>
      </div>

      <!-- Summary Stat Cards -->
      <div class="dashboard-stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); margin-bottom: 20px;">
        ${MedoraComponents.renderSummaryCard('billing-payments', 'Total Billed Revenue', formatMoney(totalBilled), `${invoices.length} consultation invoices issued`)}
        ${MedoraComponents.renderSummaryCard('check', 'Collected Payments', formatMoney(totalCollected), `${payments.length} settled transactions`, 'mint-stat')}
        ${MedoraComponents.renderSummaryCard('clock', 'Outstanding Balance', formatMoney(outstandingBalance), `${pendingInvoices.length} unpaid / partial invoices`, outstandingBalance > 0 ? 'alert-stat' : '')}
        ${MedoraComponents.renderSummaryCard('fileText', 'Pending Invoices', pendingInvoices.length, 'Awaiting full settlement')}
      </div>

      <!-- Navigation Tabs -->
      <div class="tab-nav" style="margin-bottom: 18px;">
        <button class="tab-item ${currentTab === 'invoices' ? 'active' : ''}" data-tab="invoices">
          Invoices (${invoices.length})
        </button>
        <button class="tab-item ${currentTab === 'pending' ? 'active' : ''}" data-tab="pending">
          Pending Payments (${pendingInvoices.length})
        </button>
        <button class="tab-item ${currentTab === 'history' ? 'active' : ''}" data-tab="history">
          Payment History (${payments.length})
        </button>
      </div>

      <!-- Filter Bar -->
      <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="position:relative; width:100%; max-width:380px;">
            <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
              ${MedoraComponents.getIcon('search')}
            </span>
            <input type="text" class="form-control" id="billing-search-input"
                   placeholder="Search invoice ID, receipt, patient or payment method..."
                   value="${searchTerm}" style="padding-left:36px; height:36px;" />
          </div>
          <div style="font-size:12px; color:var(--text-secondary);">
            Showing <strong>${currentTab === 'history' ? filteredPayments.length : filteredInvoices.length}</strong> record(s)
          </div>
        </div>
      </div>

      ${currentTab === 'history' ? renderPaymentsTable(filteredPayments) : renderInvoicesTable(filteredInvoices)}
    `;

    attachListeners(container);
  }

  function renderInvoicesTable(invoices) {
    if (invoices.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Invoices Found</div>
          <div style="font-size: 12px;">Use "Generate Invoice" to issue a private practice consultation bill.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Patient</th>
                <th>Consultation</th>
                <th>Date</th>
                <th>Fee Amount</th>
                <th>Paid</th>
                <th>Balance Due</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${invoices.map(inv => {
                const bal = Number(inv.balanceAmount != null ? inv.balanceAmount : (inv.amount - (inv.paidAmount || 0)));
                return `
                  <tr>
                    <td style="font-family:monospace; font-weight:600; font-size:12px;">${inv.id}</td>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(inv.patientName, null, 28)}
                        <div>
                          <div class="semibold hover-link" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${inv.patientId}')">${inv.patientName}</div>
                          <div class="text-sub">${inv.patientId} · ${inv.mrn || ''}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="tag-chip">${inv.consultationType}</span>
                    </td>
                    <td style="font-size:12px;">${inv.consultationDate || inv.issueDate}</td>
                    <td class="semibold">${formatMoney(inv.amount)}</td>
                    <td style="font-size:12.5px;">${formatMoney(inv.paidAmount)}</td>
                    <td class="semibold" style="color:${bal > 0 ? 'var(--warning-text)' : 'var(--text-primary)'};">${formatMoney(bal)}</td>
                    <td>${MedoraComponents.renderBadge(inv.status)}</td>
                    <td style="text-align:right;">
                      <div style="display:flex; justify-content:flex-end; gap:6px;">
                        ${bal > 0 ? `
                          <button class="btn btn-primary btn-sm" onclick="BillingPaymentsPage.openRecordPaymentModal('${inv.id}')">
                            Record Payment
                          </button>
                        ` : ''}
                        ${inv.receiptNumber ? `
                          <button class="btn btn-secondary btn-sm" onclick="BillingPaymentsPage.openReceiptModal('${inv.id}')">
                            ${MedoraComponents.getIcon('printer')} Receipt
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

  function renderPaymentsTable(payments) {
    if (payments.length === 0) {
      return `
        <div class="card" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
          <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Payment Transactions Recorded</div>
          <div style="font-size: 12px;">Collected payments and printed receipts will appear here.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Invoice ID</th>
                <th>Patient</th>
                <th>Consultation Type</th>
                <th>Payment Date</th>
                <th>Method</th>
                <th>Amount Paid</th>
                <th>Recorded By</th>
                <th style="text-align:right;">Receipt</th>
              </tr>
            </thead>
            <tbody>
              ${payments.map(p => `
                <tr>
                  <td style="font-family:monospace; font-weight:600; font-size:12px;">${p.receiptNumber}</td>
                  <td style="font-family:monospace; font-size:12px;">${p.invoiceId}</td>
                  <td>
                    <div class="semibold">${p.patientName}</div>
                    <div class="text-sub">${p.patientId}</div>
                  </td>
                  <td><span class="tag-chip">${p.consultationType || 'Consultation'}</span></td>
                  <td style="font-size:12px;">${p.paymentDate}</td>
                  <td><span class="tag-chip">${p.method}</span></td>
                  <td class="semibold">${formatMoney(p.amount)}</td>
                  <td style="font-size:12px;">${p.recordedBy}</td>
                  <td style="text-align:right;">
                    <button class="btn btn-secondary btn-sm" onclick="BillingPaymentsPage.openReceiptModal('${p.invoiceId}', '${p.id}')">
                      ${MedoraComponents.getIcon('printer')} View Receipt
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openGenerateInvoiceModal(presetPatientId = null, presetAppointmentId = null, presetConsultationId = null, presetType = null) {
    if (!MedoraStore.isPrivatePractice()) return;
    const patients = MedoraStore.getPatients();
    const appointments = MedoraStore.getAppointments();
    const schedule = MedoraStore.getFacilityFeeSchedule('independent-practice');
    const selectedApt = presetAppointmentId ? appointments.find(a => a.id === presetAppointmentId) : null;
    const defaultPatientId = presetPatientId || (selectedApt && selectedApt.patientId) || (patients[0] && patients[0].id) || '';
    const defaultType = presetType || (selectedApt && selectedApt.type) || 'In-Person Consultation';

    const getFeeText = (typeVal) => {
      const t = String(typeVal || '').toLowerCase();
      if (t.includes('tele') || t.includes('video')) return schedule.teleconsultation;
      if (t.includes('follow')) return schedule.followUp;
      return schedule.inPerson;
    };

    MedoraComponents.openModal({
      title: 'Generate Independent Practice Consultation Invoice',
      bodyHtml: `
        <form id="generate-invoice-form" onsubmit="return false;">
          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label">Patient <span class="required">*</span></label>
            <select class="form-control" id="inv-patient-id" ${presetAppointmentId ? 'disabled' : ''} required>
              ${patients.map(p => `<option value="${p.id}" ${p.id === defaultPatientId ? 'selected' : ''}>${p.name} (${p.id} · ${p.mrn || ''})</option>`).join('')}
            </select>
          </div>
          ${presetAppointmentId ? `<div class="form-group" style="margin-bottom:14px;"><label class="form-label">Linked Appointment</label><input type="text" class="form-control" value="${presetAppointmentId} (${selectedApt ? selectedApt.date + ' ' + selectedApt.time : ''})" readonly style="background:#F8FAFC;" /></div>` : ''}
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:14px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Consultation Type <span class="required">*</span></label>
              <select class="form-control" id="inv-consult-type">
                <option value="In-Person Consultation" ${defaultType === 'In-Person Consultation' ? 'selected' : ''}>In-Person Consultation</option>
                <option value="Video Teleconsultation" ${defaultType.includes('Tele') || defaultType.includes('Video') ? 'selected' : ''}>Video Teleconsultation</option>
                <option value="Follow-up Consultation" ${defaultType.includes('Follow') ? 'selected' : ''}>Follow-up Consultation</option>
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Configured Practice Fee</label>
              <input type="text" class="form-control" id="inv-fee-preview" value="${getFeeText(defaultType)}" readonly style="background:#F8FAFC; font-weight:600;" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">Consultation Date</label>
            <input type="date" class="form-control" id="inv-date" value="${(selectedApt && selectedApt.date) || new Date().toISOString().split('T')[0]}" />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Invoice Notes</label>
            <textarea class="form-control" id="inv-notes" rows="2" placeholder="Optional private consultation billing note..."></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-generate-inv">Generate Invoice</button>
      `,
      onRender: (modalEl) => {
        const typeSelect = modalEl.querySelector('#inv-consult-type');
        const feeInput = modalEl.querySelector('#inv-fee-preview');
        typeSelect.onchange = () => { feeInput.value = getFeeText(typeSelect.value); };

        modalEl.querySelector('#btn-confirm-generate-inv').onclick = () => {
          const patientId = presetAppointmentId ? defaultPatientId : modalEl.querySelector('#inv-patient-id').value;
          const res = MedoraStore.generateConsultationInvoice({
            patientId,
            appointmentId: presetAppointmentId,
            consultationId: presetConsultationId,
            consultationType: typeSelect.value,
            consultationDate: modalEl.querySelector('#inv-date').value,
            notes: modalEl.querySelector('#inv-notes').value.trim()
          });
          if (res && res.error) {
            MedoraComponents.showToast(res.error, 'warning');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Invoice ${res.id} generated (${formatMoney(res.amount)} — Pending).`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openRecordPaymentModal(invoiceId) {
    if (!MedoraStore.isPrivatePractice()) return;
    const inv = MedoraStore.getPrivateInvoices().find(i => i.id === invoiceId);
    if (!inv) return;
    const balance = Number(inv.balanceAmount != null ? inv.balanceAmount : (inv.amount - (inv.paidAmount || 0)));
    const ip = MedoraStore.getIndependentPracticeSettings();
    const methods = (ip.paymentSettings && ip.paymentSettings.acceptedMethods) || ['Cash', 'Card', 'Bank Transfer', 'Mobile Money'];

    MedoraComponents.openModal({
      title: `Record Consultation Payment — ${inv.id}`,
      bodyHtml: `
        <div style="background:#F8FAFC; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:14px; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <span>Patient: <strong>${inv.patientName}</strong> (${inv.patientId})</span>
            <span>Total Fee: <strong>${formatMoney(inv.amount)}</strong></span>
          </div>
          <div style="display:flex; justify-content:space-between; color:var(--text-secondary);">
            <span>Already Paid: <strong>${formatMoney(inv.paidAmount)}</strong></span>
            <span>Remaining Balance: <strong style="color:var(--text-primary);">${formatMoney(balance)}</strong></span>
          </div>
        </div>
        <form id="record-payment-form" onsubmit="return false;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:14px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Payment Amount (${inv.currency || 'USD'}) <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" max="${balance.toFixed(2)}" class="form-control" id="pay-amount" value="${balance.toFixed(2)}" required />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Payment Method <span class="required">*</span></label>
              <select class="form-control" id="pay-method">
                ${methods.map(m => `<option value="${m}">${m}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">Payment Date</label>
            <input type="date" class="form-control" id="pay-date" value="${new Date().toISOString().split('T')[0]}" />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Payment Notes / Reference</label>
            <input type="text" class="form-control" id="pay-notes" placeholder="e.g., Paid via Visa ending 4821 or partial deposit" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-record-pay">Save Payment &amp; Issue Receipt</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-record-pay').onclick = () => {
          const amount = modalEl.querySelector('#pay-amount').value;
          const method = modalEl.querySelector('#pay-method').value;
          const paymentDate = modalEl.querySelector('#pay-date').value;
          const notes = modalEl.querySelector('#pay-notes').value.trim();

          const res = MedoraStore.recordConsultationPayment({
            invoiceId: inv.id,
            amount,
            method,
            paymentDate,
            notes
          });
          if (res && res.error) {
            MedoraComponents.showToast(res.error, 'error');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Payment ${formatMoney(res.payment.amount)} recorded (${res.invoice.status}). Receipt: ${res.payment.receiptNumber}`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openReceiptModal(invoiceId, paymentId = null) {
    const inv = MedoraStore.getPrivateInvoices().find(i => i.id === invoiceId);
    if (!inv) return;
    const payments = MedoraStore.getPrivatePayments().filter(p => p.invoiceId === invoiceId);
    const payment = paymentId ? payments.find(p => p.id === paymentId) : payments[0];
    const ip = MedoraStore.getIndependentPracticeSettings();
    const doc = MedoraStore.getDoctorProfile();

    MedoraComponents.openModal({
      title: `Consultation Payment Receipt — ${(payment && payment.receiptNumber) || inv.receiptNumber || inv.id}`,
      bodyHtml: `
        <div style="border:1px solid var(--border-color); border-radius:8px; padding:18px 20px; background:#FFFFFF;">
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-light); padding-bottom:12px; margin-bottom:14px;">
            <div>
              <div style="font-size:15px; font-weight:700; color:var(--text-primary);">${ip.practiceProfile.practiceName}</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">${ip.practiceProfile.clinicAddress} · ${ip.practiceProfile.clinicPhone}</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">Attending Physician: ${doc.name} (${doc.medoraId})</div>
            </div>
            <div style="text-align:right;">
              <div style="font-family:monospace; font-weight:700; font-size:13px;">${(payment && payment.receiptNumber) || inv.receiptNumber}</div>
              <div style="font-size:11px; color:var(--text-secondary);">Date: ${(payment && payment.paymentDate) || inv.paymentDate}</div>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px; margin-bottom:14px;">
            <div>Patient: <strong>${inv.patientName}</strong> (${inv.patientId})</div>
            <div>Invoice Ref: <strong style="font-family:monospace;">${inv.id}</strong></div>
            <div>Service: <strong>${inv.consultationType}</strong></div>
            <div>Payment Method: <strong>${(payment && payment.method) || 'Recorded'}</strong></div>
          </div>
          <div style="background:#F8FAFC; border:1px solid var(--border-light); border-radius:6px; padding:10px 14px; font-size:12.5px; display:flex; justify-content:space-between;">
            <span>Total Fee: <strong>${formatMoney(inv.amount)}</strong> · Paid This Receipt: <strong>${formatMoney(payment ? payment.amount : inv.paidAmount)}</strong></span>
            <span>Balance Due: <strong>${formatMoney(inv.balanceAmount)}</strong> (${inv.status})</span>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button type="button" class="btn btn-primary" onclick="window.print()">${MedoraComponents.getIcon('printer')} Print Receipt</button>
      `
    });
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });
    const searchInput = container.querySelector('#billing-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        render(container);
      };
    }
    const genBtn = container.querySelector('#btn-generate-invoice');
    if (genBtn) genBtn.onclick = () => openGenerateInvoiceModal();
  }

  return {
    render,
    openGenerateInvoiceModal,
    openRecordPaymentModal,
    openReceiptModal
  };
})();
