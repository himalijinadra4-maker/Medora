/**
 * MEDORA BILLING PORTAL — CASH MANAGEMENT (BILL-P1-013)
 * Tabs: Cash Collections, Cash Deposits & Adjustments, End-of-Day Closing, Reconciliation History.
 */

window.CashManagementPage = (function() {
  'use strict';

  let activeTab = 'collections'; // 'collections' | 'deposits' | 'eod' | 'history'
  let businessDate = '';
  let selectedDrawerId = 'DRW-MAIN';
  let showUnreconciled = false;
  let collectionSearch = '';
  let collectionSource = 'all';
  let depAdjFilter = 'all'; // 'all' | 'deposits' | 'adjustments'

  function getCashAmountFromPayment(p) {
    if (p.status !== 'Paid' && !(p.status === 'Voided' && p.voidedAt)) return 0;
    if (p.method === 'Cash') return MedoraStore.roundMoney(p.amount);
    if (p.method === 'Split Payment' && Array.isArray(p.splitDetails)) {
      const cashPart = p.splitDetails.find(s => s.method === 'Cash');
      return cashPart ? MedoraStore.roundMoney(cashPart.amount) : 0;
    }
    return 0;
  }

  function computeDrawerSummary(state, bDate, drawerId = selectedDrawerId) {
    const counters = MedoraStore.getFacilityRecords(MedoraData.counters);
    const inDrawer = record => (record.drawerId || counters.find(c => c.id === record.counterId)?.drawerId) === drawerId;
    const shift = state.cashState.shifts.find(s => s.drawerId === drawerId && s.date === bDate);
    const openingBalance = MedoraStore.roundMoney(shift?.openingBalance ?? 0);

    const cashPayments = MedoraStore.getFacilityRecords(state.payments).filter(p => {
      const amt = getCashAmountFromPayment(p);
      return amt > 0 && inDrawer(p) && (p.date || '').startsWith(bDate);
    });
    const cashCollections = MedoraStore.roundMoney(cashPayments.reduce((s, p) => s + getCashAmountFromPayment(p), 0));
    const cashReversals = MedoraStore.roundMoney(MedoraStore.getFacilityRecords(state.payments).filter(p =>
      p.status === 'Voided' && inDrawer(p) && p.voidedAt?.startsWith(bDate)).reduce((sum, p) => sum + getCashAmountFromPayment(p), 0));
    const digitalTransactions = shift ? state.payments.filter(p => p.shiftId === shift.id && p.status === 'Paid')
      .flatMap(p => (p.splitDetails || [p]).filter(part => part.method !== 'Cash').map((part, index) =>
        ({ id: `${p.id}-${index + 1}`, method: part.method, amount: Number(part.amount), reference: part.transactionRef || p.transactionRef }))) : [];

    const deposits = (state.cashState.deposits || []).filter(d => (d.businessDate || d.date) === bDate && inDrawer(d));
    const cashDeposits = MedoraStore.roundMoney(deposits.reduce((s, d) => s + d.amount, 0));

    const adjustments = (state.cashState.adjustments || []).filter(a => a.date === bDate && inDrawer(a));
    const postedAdjustments = adjustments.filter(a => a.status === 'Recorded');
    const cashInAdj = MedoraStore.roundMoney(postedAdjustments.filter(a => a.amount > 0).reduce((s, a) => s + a.amount, 0));
    const cashOutAdj = MedoraStore.roundMoney(postedAdjustments.filter(a => a.amount < 0).reduce((s, a) => s + Math.abs(a.amount), 0));
    const netAdjustments = MedoraStore.roundMoney(cashInAdj - cashOutAdj);

    const completedCashRefunds = (state.refunds || []).filter(r =>
      (r.status === 'Completed' || r.status === 'Processed') &&
      inDrawer(r) &&
      (r.processedDate || '').startsWith(bDate) &&
      r.refundMethod?.toLowerCase() === 'cash'
    );
    const cashRefunds = MedoraStore.roundMoney(completedCashRefunds.reduce((s, r) => s + r.requestedAmount, 0));

    const cashVendorPayouts = (state.vendorPayments || []).filter(v => v.date === bDate && v.method === 'Cash' && inDrawer(v));
    const vendorCashOut = MedoraStore.roundMoney(cashVendorPayouts.reduce((s, v) => s + v.amount, 0));

    const totalCashIn = MedoraStore.roundMoney(cashCollections + cashInAdj);
    const totalCashOut = MedoraStore.roundMoney(cashDeposits + cashOutAdj + cashRefunds + vendorCashOut + cashReversals);
    const expectedClosing = MedoraStore.roundMoney(openingBalance + totalCashIn - totalCashOut);

    return {
      openingBalance, shift,
      cashPayments,
      cashCollections,
      cashReversals,
      digitalTransactions,
      deposits,
      cashDeposits,
      adjustments,
      netAdjustments,
      cashRefunds,
      vendorCashOut,
      totalCashIn,
      totalCashOut,
      expectedClosing
    };
  }

  function render(container, params = {}) {
    if (params && params.tab) {
      activeTab = params.tab;
      showUnreconciled = params.unreconciled === '1';
    }
    if (!businessDate) businessDate = MedoraData.today;

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const drawers = MedoraStore.getFacilityRecords(state.cashState.drawers);
    if (!drawers.some(d => d.id === selectedDrawerId)) selectedDrawerId = drawers[0]?.id || '';
    const summary = computeDrawerSummary(state, businessDate);
    const previous = (date, drawerId) => state.cashState.reconciliations.filter(r => r.drawerId === drawerId && r.date <= date)
      .sort((a, b) => b.date.localeCompare(a.date) || String(b.closedAt || '').localeCompare(String(a.closedAt || '')))[0];
    const lastRecon = previous(businessDate, selectedDrawerId);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Cash Management</h1>
          <p class="page-subtitle">Cash drawer balance, Reception & Billing cash collections, bank deposits, adjustments, and end-of-day reconciliation.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="CashManagementPage.openDepositModal()">${ic('plus')} Record Deposit</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="CashManagementPage.openAdjustmentModal()">${ic('plus')} Cash Adjustment</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="CashManagementPage.switchTab('eod')">End-of-Day Closing</button>
        </div>
      </div>

      <!-- Compact Business Date & Drawer Selector -->
      <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:6px;">
          <label for="cm-date" style="font-size:12px; font-weight:600; color:var(--text-secondary);">Business Date</label>
          <input type="date" class="form-control" id="cm-date" value="${esc(businessDate)}" style="width:auto; height:32px;" />
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <label for="cm-drawer" style="font-size:12px; font-weight:600; color:var(--text-secondary);">Cash Drawer</label>
          <select class="form-control" id="cm-drawer" style="width:auto; height:32px;">
            ${drawers.map(d => `<option value="${esc(d.id)}" ${selectedDrawerId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="billing-summary-cards">
        <div class="compact-kpi-box"><div class="compact-kpi-label">Opening Cash Balance</div><div class="compact-kpi-value">${fmt(summary.openingBalance)}</div>
          <div class="compact-kpi-sub">${summary.shift ? esc(summary.shift.id + ' · ' + summary.shift.status) : 'No shift opened for this date'}</div></div>
        <div class="compact-kpi-box"><div class="compact-kpi-label">Cash Collections</div><div class="compact-kpi-value">${fmt(summary.cashCollections)}</div></div>
        <div class="compact-kpi-box"><div class="compact-kpi-label">Cash Deposited</div><div class="compact-kpi-value">${fmt(summary.cashDeposits)}</div></div>
        <div class="compact-kpi-box"><div class="compact-kpi-label">Expected Cash Balance</div><div class="compact-kpi-value">${fmt(summary.expectedClosing)}</div></div>
      </div>
      <details class="ipd-detail"><summary>Cash adjustments and previous reconciliation</summary>
        <p class="form-hint">Adjustments ${fmt(summary.netAdjustments)} · Cash refunds ${fmt(summary.cashRefunds)} ·
          Previous counted cash ${lastRecon ? fmt(lastRecon.actualCounted) : '—'} · Previous difference ${lastRecon ? fmt(lastRecon.difference) : '—'}</p>
      </details>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'collections' ? 'active' : ''}" onclick="CashManagementPage.switchTab('collections')">Cash Collections <span class="tab-count">${summary.cashPayments.length}</span></button>
        <button class="tab-btn ${activeTab === 'counters' ? 'active' : ''}" onclick="CashManagementPage.switchTab('counters')">Cashiers &amp; Counters</button>
        <button class="tab-btn ${activeTab === 'deposits' ? 'active' : ''}" onclick="CashManagementPage.switchTab('deposits')">Cash Deposits & Adjustments <span class="tab-count">${summary.deposits.length + summary.adjustments.length}</span></button>
        <button class="tab-btn ${activeTab === 'eod' ? 'active' : ''}" onclick="CashManagementPage.switchTab('eod')">End-of-Day Closing</button>
        <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="CashManagementPage.switchTab('history')">Reconciliation History <span class="tab-count">${MedoraStore.getFacilityRecords(state.cashState.reconciliations).length}</span></button>
      </div>

      ${renderTabFilterBar(ic, esc)}

      <div class="table-wrapper">
        <div class="table-responsive">
          ${renderBody(summary, state, fmt, esc, ic)}
        </div>
      </div>
    `;

    container.querySelector('#cm-date').onchange = (e) => { businessDate = e.target.value || MedoraData.today; render(container); };
    container.querySelector('#cm-drawer').onchange = (e) => { selectedDrawerId = e.target.value; render(container); };

    const cSearch = container.querySelector('#cm-col-search');
    if (cSearch) cSearch.oninput = (e) => { collectionSearch = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    const cSrc = container.querySelector('#cm-col-source');
    if (cSrc) cSrc.onchange = (e) => { collectionSource = e.target.value; render(container); };
    const daFilt = container.querySelector('#cm-da-filter');
    if (daFilt) daFilt.onchange = (e) => { depAdjFilter = e.target.value; render(container); };

    attachEodListeners(container, summary, state, fmt);
  }

  function renderTabFilterBar(ic, esc) {
    if (activeTab === 'collections') {
      return `
        <div class="filter-bar">
          <div class="search-input-wrapper">
            <span class="search-icon">${ic('search')}</span>
            <input type="text" class="form-control" id="cm-col-search" placeholder="Search payment ID, invoice #, or patient..." value="${esc(collectionSearch)}" />
          </div>
          <select class="form-control" id="cm-col-source" style="width:auto; min-width:150px;">
            <option value="all" ${collectionSource === 'all' ? 'selected' : ''}>All Sources</option>
            <option value="Billing" ${collectionSource === 'Billing' ? 'selected' : ''}>Billing</option>
            <option value="Reception" ${collectionSource === 'Reception' ? 'selected' : ''}>Reception</option>
          </select>
        </div>
      `;
    }
    if (activeTab === 'deposits') {
      return `
        <div class="filter-bar">
          <select class="form-control" id="cm-da-filter" style="width:auto; min-width:180px;">
            <option value="all" ${depAdjFilter === 'all' ? 'selected' : ''}>All Deposits & Adjustments</option>
            <option value="deposits" ${depAdjFilter === 'deposits' ? 'selected' : ''}>Deposits Only</option>
            <option value="adjustments" ${depAdjFilter === 'adjustments' ? 'selected' : ''}>Adjustments Only</option>
          </select>
        </div>
      `;
    }
    return '';
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`cash-management?tab=${tab}`);
  }

  function renderBody(summary, state, fmt, esc, ic) {
    if (activeTab === 'counters') {
      const counters = MedoraStore.getFacilityRecords(MedoraData.counters);
      return `<div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="CashManagementPage.openShiftModal()">Open Assigned Shift</button></div>
        <table class="table"><thead><tr><th>Counter</th><th>Department</th><th>Cashier</th><th>Drawer</th><th>Shift</th><th>Opened</th>
        <th>Opening</th><th>Cash</th><th>Digital</th><th>Cash refunds</th><th>Status</th></tr></thead>
        <tbody>${counters.map(counter => {
          const shift = state.cashState.shifts.find(s => s.counterId === counter.id && s.date === businessDate);
          const cashier = state.billingUsers.find(u => u.staffId === counter.staffId);
          const cash = computeDrawerSummary(state, businessDate, counter.drawerId);
          const pays = state.payments.filter(p => p.counterId === counter.id && p.status === 'Paid' && p.date.startsWith(businessDate));
          const digital = pays.reduce((sum, p) => sum + p.amount - getCashAmountFromPayment(p), 0);
          return `<tr>${[counter.name, counter.department, cashier?.name || 'Unassigned', counter.drawerId, shift?.id || '—',
            shift?.openedAt || '—', fmt(cash.openingBalance), fmt(cash.cashCollections), fmt(digital), fmt(cash.cashRefunds),
            shift?.status || 'No shift'].map(value => `<td>${esc(value)}</td>`).join('')}</tr>`;
        }).join('')}</tbody></table>`;
    }
    if (activeTab === 'collections') {
      const q = collectionSearch.toLowerCase().trim();
      const rows = summary.cashPayments.filter(p => {
        if (p.status !== 'Paid') return false;
        if (collectionSource !== 'all' && p.collectionSource !== collectionSource) return false;
        if (q && ![p.id, p.invoiceId, p.patientName].some(value => String(value || '').toLowerCase().includes(q))) return false;
        return true;
      });
      return `
        <table class="table">
          <thead><tr><th>Payment ID</th><th>Invoice #</th><th>Patient</th><th>Collected By</th><th>Service Department</th><th>Counter</th><th>Source</th><th>Date & Time</th><th>Cash Amount</th><th>Actions</th></tr></thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="10" style="text-align:center; padding:24px;">No confirmed cash collections recorded for ${esc(businessDate)}.</td></tr>` : rows.map(p => `
              <tr>
                <td class="text-mono semibold">${esc(p.id)}</td>
                <td class="text-mono">${esc(p.invoiceId)}</td>
                <td>${MedoraComponents.renderPatientNameLink(p.patientName, p.patientId)}</td>
                <td>${esc(p.collectedBy)}</td>
                <td>${esc(p.department || '—')}</td>
                <td>${esc(MedoraData.counters.find(c => c.id === p.counterId)?.name || p.counterId || 'Attribution missing')}</td>
                <td>${esc(p.collectionSource)}</td>
                <td>${esc(p.date)}</td>
                <td class="amount-cell">${fmt(getCashAmountFromPayment(p))}</td>
                <td>
                  <button type="button" class="btn btn-secondary btn-sm" title="View Payment Details" onclick="PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')">${ic('eye')}</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'deposits') {
      const depRows = (depAdjFilter === 'all' || depAdjFilter === 'deposits') ? summary.deposits.map(d => ({
        id: d.id, type: 'Bank Deposit', time: d.time || d.date, cashIn: 0, cashOut: d.amount,
        ref: `${d.bankRef}${d.notes ? ' — ' + d.notes : ''}`, by: d.recordedBy, status: d.status || 'Recorded', kind: 'deposit'
      })) : [];
      const adjRows = (depAdjFilter === 'all' || depAdjFilter === 'adjustments') ? summary.adjustments.map(a => ({
        id: a.id, type: a.type, time: a.time || a.date, cashIn: a.amount > 0 ? a.amount : 0, cashOut: a.amount < 0 ? Math.abs(a.amount) : 0,
        ref: a.reason, by: a.recordedBy, status: a.status || 'Recorded', kind: 'adjustment'
      })) : [];
      const all = [...depRows, ...adjRows];

      return `
        <table class="table">
          <thead><tr><th>Transaction Ref</th><th>Type</th><th>Date & Time</th><th>Cash In</th><th>Cash Out</th><th>Bank Ref / Reason</th><th>Recorded By</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${all.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px;">No deposits or adjustments for ${esc(businessDate)}.</td></tr>` : all.map(r => `
              <tr>
                <td class="text-mono semibold">${esc(r.id)}</td>
                <td>${esc(r.type)}</td>
                <td>${esc(r.time)}</td>
                <td class="amount-cell">${r.cashIn > 0 ? fmt(r.cashIn) : '-'}</td>
                <td class="amount-cell">${r.cashOut > 0 ? fmt(r.cashOut) : '-'}</td>
                <td>${esc(r.ref)}</td>
                <td>${esc(r.by)}</td>
                <td>${MedoraComponents.renderBadge(r.status)}</td>
                <td><button type="button" class="btn btn-secondary btn-sm" title="View Details" onclick="CashManagementPage.openDepAdjDetail('${r.id}', '${r.kind}')">${ic('eye')}</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'eod') {
      const alreadyClosed = state.cashState.reconciliations.find(r => r.date === businessDate && (r.drawerId || 'DRW-MAIN') === selectedDrawerId && r.status !== 'Returned for Correction');
      return `
        <div style="padding:20px; max-width:640px;">
          <h3 style="margin-bottom:14px;">End-of-Day Cash Reconciliation (${esc(businessDate)})</h3>
          ${alreadyClosed ? `
            <div class="alert-attention-card" style="border-left-color:var(--success); background:#F0FDF4; margin-bottom:14px;">
              <div style="font-size:12.5px;">Reconciliation <span class="text-mono">${esc(alreadyClosed.id)}</span> · ${esc(alreadyClosed.status)}</div>
            </div>
          ` : ''}
          <form id="form-eod-closing">
            <div class="form-grid">
              <div class="form-group"><label class="form-label">Opening Cash Balance</label><input type="text" class="form-control amount-cell" value="${fmt(summary.openingBalance)}" readonly /></div>
              <div class="form-group"><label class="form-label">Total Cash In (Collections + Adj)</label><input type="text" class="form-control amount-cell" value="${fmt(summary.totalCashIn)}" readonly /></div>
              <div class="form-group"><label class="form-label">Total Cash Out (Deposits + Adj + Refunds)</label><input type="text" class="form-control amount-cell" value="${fmt(summary.totalCashOut)}" readonly /></div>
              <div class="form-group"><label class="form-label">Expected Closing Balance (Read Only)</label><input type="text" class="form-control amount-cell" value="${fmt(summary.expectedClosing)}" readonly /></div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Actual Counted Cash (Physical Count) <span class="required">*</span></label>
                <input type="number" step="0.01" min="0" class="form-control" id="eod-counted" placeholder="Enter physically counted cash..." ${alreadyClosed ? 'disabled' : ''} required />
              </div>
              <div class="form-group">
                <label class="form-label">Cash Difference & Status</label>
                <div style="display:flex; align-items:center; gap:10px; height:38px;">
                  <strong class="amount-cell" id="eod-diff-val">-</strong>
                  <span id="eod-status-badge">${MedoraComponents.renderBadge('Pending Count')}</span>
                </div>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Variance Reason (Required if difference != 0)</label>
                <input type="text" class="form-control" id="eod-reason" placeholder="Explain shortage or surplus if applicable..." ${alreadyClosed ? 'disabled' : ''} />
              </div>
              <div class="form-group">
                <label class="form-label">Closed By (Read Only)</label>
                <input type="text" class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly />
              </div>
            </div>
            ${summary.digitalTransactions.length ? `<fieldset><legend>Digital Reconciliation</legend>
              <p class="form-hint">Enter the matching reference from the counter’s settlement record for each digital payment.</p>
              ${summary.digitalTransactions.map(tx => `<label class="form-label">${esc(tx.id)} · ${esc(tx.method)} · ${fmt(tx.amount)}
                <input class="form-control" data-digital-match="${esc(tx.id)}" required></label>`).join('')}
            </fieldset>` : ''}
            ${!alreadyClosed ? `<button type="submit" class="btn btn-primary">Submit End-of-Day Closing</button>` : ''}
          </form>
        </div>
      `;
    }

    // Reconciliation History
    const recons = MedoraStore.getFacilityRecords(state.cashState.reconciliations);
    const outstanding = showUnreconciled ? BillingWorkspace.operationalReport('unreconciled', () => true) : null;
    return `
      ${outstanding ? `<h3>Unreconciled Transactions</h3>${BillingWorkspace.table(outstanding.headers.concat('Action'),
        outstanding.rows.map(row => row.map(esc).concat(`<button class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openPaymentDetailModal('${esc(row[1])}')">View Details</button>`)))}
        <h3>Reconciliation History</h3>` : ''}
      <table class="table">
        <thead><tr><th>Closing ID</th><th>Business Date</th><th>Opening</th><th>Expected</th><th>Counted</th><th>Difference</th><th>Closed By</th><th>Closed At</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${recons.length === 0 ? `<tr><td colspan="10" style="text-align:center; padding:24px;">No reconciliation history records found.</td></tr>` : recons.map(r => `
            <tr>
              <td class="text-mono semibold">${esc(r.id)}</td>
              <td>${esc(r.date)}</td>
              <td class="amount-cell">${fmt(r.openingBalance)}</td>
              <td class="amount-cell">${fmt(r.expectedClosing)}</td>
              <td class="amount-cell">${fmt(r.actualCounted)}</td>
              <td class="amount-cell">${fmt(r.difference)}</td>
              <td>${esc(r.closedBy)}</td>
              <td class="text-sub">${esc(r.closedAt || r.date)}</td>
              <td>${MedoraComponents.renderBadge(r.status)}</td>
              <td><button type="button" class="btn btn-secondary btn-sm" title="View Details" onclick="CashManagementPage.openReconDetailModal('${r.id}')">${ic('eye')}</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function attachEodListeners(container, summary, state, fmt) {
    const eodForm = container.querySelector('#form-eod-closing');
    if (!eodForm) return;
    const cntInp = container.querySelector('#eod-counted');
    const diffEl = container.querySelector('#eod-diff-val');
    const stEl = container.querySelector('#eod-status-badge');

    if (cntInp) {
      cntInp.oninput = () => {
        const val = parseFloat(cntInp.value);
        if (Number.isNaN(val)) {
          diffEl.textContent = '-';
          stEl.innerHTML = MedoraComponents.renderBadge('Pending Count');
          return;
        }
        const diff = MedoraStore.roundMoney(val - summary.expectedClosing);
        diffEl.textContent = fmt(diff);
        const label = diff === 0 ? 'Balanced' : (diff < 0 ? 'Cash Shortage' : 'Cash Surplus');
        stEl.innerHTML = MedoraComponents.renderBadge(label);
      };
    }

    eodForm.onsubmit = (e) => {
      e.preventDefault();
      const counter = MedoraStore.getAssignedCounter();
      const shift = MedoraStore.getOpenShift(selectedDrawerId, businessDate);
      if (!shift || counter?.drawerId !== selectedDrawerId) {
        MedoraComponents.showToast('Select an open shift on your assigned drawer.', 'warning');
        return;
      }
      const counted = parseFloat(cntInp.value);
      const reason = container.querySelector('#eod-reason').value.trim();
      const matched = summary.digitalTransactions.map(tx => ({ ...tx,
        settlementReference: eodForm.querySelector(`[data-digital-match="${tx.id}"]`)?.value.trim() }));
      if (matched.some(tx => !tx.reference || tx.reference.toLowerCase() !== tx.settlementReference?.toLowerCase())) {
        MedoraComponents.showToast('Match every digital payment to its settlement reference before submitting.', 'warning');
        return;
      }
      if (Number.isNaN(counted) || counted < 0) {
        MedoraComponents.showToast('Enter a valid physically counted cash amount.', 'error');
        return;
      }
      const diff = MedoraStore.roundMoney(counted - summary.expectedClosing);
      const statusLabel = diff === 0 ? 'Balanced' : (diff < 0 ? 'Cash Shortage' : 'Cash Surplus');
      if (diff !== 0 && !reason) {
        MedoraComponents.showToast('Variance reason is required when cash difference is not zero.', 'warning');
        return;
      }
      MedoraComponents.confirmDialog(
        'Confirm End-of-Day Cash Closing',
        `Submit closing for <strong>${businessDate}</strong>?<br/>Expected: <strong>${fmt(summary.expectedClosing)}</strong> · Counted: <strong>${fmt(counted)}</strong> · Status: <strong>${statusLabel}</strong> (${fmt(diff)})`,
        'Confirm Closing',
        () => {
          const fresh = computeDrawerSummary(state, businessDate);
          if (shift.status !== 'Open Shift' || fresh.expectedClosing !== summary.expectedClosing ||
            JSON.stringify(fresh.digitalTransactions) !== JSON.stringify(summary.digitalTransactions)) {
            MedoraComponents.showToast('Drawer balance changed. Refresh the closing calculation and reconfirm.', 'error');
            render(container);
            return;
          }
          const id = `EOD-2026-${String(state.cashState.reconciliations.length + 1).padStart(2, '0')}`;
          const reconciliation = {
            id,
            drawerId: selectedDrawerId,
            shiftId: shift.id,
            counterId: counter.id,
            facilityId: shift.facilityId,
            date: businessDate,
            openingBalance: summary.openingBalance,
            cashCollections: summary.cashCollections,
            cashDeposits: summary.cashDeposits,
            cashAdjustments: summary.netAdjustments,
            cashRefunds: summary.cashRefunds,
            cashReversals: summary.cashReversals,
            digitalMatches: matched,
            expectedClosing: summary.expectedClosing,
            actualCounted: MedoraStore.roundMoney(counted),
            difference: diff,
            reason: reason || 'Balanced',
            closedBy: MedoraStore.getStaffProfile().name,
            closedAt: MedoraStore.nowTimeStr(),
            status: diff === 0 ? 'Pending Review' : 'Discrepancy Identified'
          };
          state.cashState.reconciliations.unshift(reconciliation);
          shift.status = reconciliation.status;
          MedoraStore.queueCashReview(reconciliation, 'Shift Reconciliation', diff, reason || 'Balanced physical cash');
          MedoraStore.notify('cash-updated');
          MedoraComponents.showToast(`End-of-Day Closing ${id} recorded (${statusLabel}).`, 'success');
          activeTab = 'history';
          render(container);
        }
      );
    };
  }

  function openDepAdjDetail(id, kind) {
    const state = MedoraStore.getState();
    const item = kind === 'deposit'
      ? (state.cashState.deposits || []).find(d => d.id === id)
      : (state.cashState.adjustments || []).find(a => a.id === id);
    if (!item) return;
    const bank = state.billingConfig.bankAccounts.find(a => a.id === item.bankAccountId);
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Cash Transaction — ${esc(item.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Reference:</strong> <span class="text-mono">${esc(item.id)}</span></div>
          <div><strong>Date & Time:</strong> ${esc(item.time || item.date)}</div>
          <div><strong>Amount:</strong> <span class="amount-cell">${fmt(Math.abs(item.amount))}</span></div>
          <div><strong>${kind === 'deposit' ? 'Bank Reference' : 'Reason'}:</strong> ${esc(item.bankRef || item.reason)}</div>
          <div><strong>Recorded By:</strong> ${esc(item.recordedBy)}</div>
          <div><strong>Drawer / Shift:</strong> ${esc(item.drawerId)} / ${esc(item.shiftId || '—')}</div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(item.status)}</div>
          ${bank ? `<div><strong>Destination:</strong> ${esc(bank.bank)} · ${esc(bank.maskedNumber)}</div>` : ''}
          ${item.depositedBy ? `<div><strong>Deposited By:</strong> ${esc(item.depositedBy)}</div>` : ''}
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openReconDetailModal(reconId) {
    const r = MedoraStore.getState().cashState.reconciliations.find(x => x.id === reconId);
    if (!r) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Reconciliation Details — ${esc(r.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Business Date:</strong> ${esc(r.date)}</div>
          <div><strong>Opening Balance:</strong> <span class="amount-cell">${fmt(r.openingBalance)}</span></div>
          <div><strong>Cash Collections:</strong> <span class="amount-cell">+${fmt(r.cashCollections)}</span></div>
          <div><strong>Cash Deposits:</strong> <span class="amount-cell">-${fmt(r.cashDeposits)}</span></div>
          <div><strong>Net Cash Adjustments:</strong> <span class="amount-cell">${fmt(r.cashAdjustments)}</span></div>
          <div><strong>Cash Refunds:</strong> <span class="amount-cell">-${fmt(r.cashRefunds)}</span></div>
          <div><strong>Cash Reversals:</strong> <span class="amount-cell">-${fmt(r.cashReversals)}</span></div>
          <div style="border-top:1px solid var(--border-color); margin-top:6px; padding-top:6px;"><strong>Expected Closing:</strong> <span class="amount-cell">${fmt(r.expectedClosing)}</span></div>
          <div><strong>Actual Counted Cash:</strong> <span class="amount-cell">${fmt(r.actualCounted)}</span></div>
          <div><strong>Cash Difference:</strong> <strong class="amount-cell">${fmt(r.difference)}</strong> (${MedoraComponents.renderBadge(r.status)})</div>
          <div><strong>Variance Reason:</strong> ${esc(r.reason)}</div>
          <div><strong>Closed By:</strong> ${esc(r.closedBy)} (${esc(r.closedAt || r.date)})</div>
          <div><strong>Reviewed By:</strong> ${esc(r.reviewedBy || '—')} ${esc(r.reviewedAt || '')}</div>
          <div><strong>Digital Matches:</strong> ${r.digitalMatches?.length || 0}</div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openDepositModal() {
    const state = MedoraStore.getState();
    const bDate = businessDate || MedoraData.today;
    const drawerId = selectedDrawerId;
    const counter = MedoraStore.getAssignedCounter();
    const shift = MedoraStore.getOpenShift(drawerId, bDate);
    if (counter?.drawerId !== drawerId) {
      MedoraComponents.showToast('Select your assigned cash drawer to record a deposit.', 'error');
      return;
    }
    if (!shift) {
      if (bDate !== MedoraData.today) return MedoraComponents.showToast('A deposit needs an open shift on the selected business date. Select the current business date to open a new shift.', 'info');
      return MedoraComponents.confirmDialog('Open Shift Before Deposit', 'Your assigned drawer needs an open shift before recording a bank deposit.',
        'Open Shift', openShiftModal);
    }
    const facility = MedoraStore.getActiveFacility();
    const accounts = state.billingConfig.bankAccounts.filter(a => a.active && a.facilityId === facility.id);
    const depositors = state.billingUsers.filter(u => u.status === 'Active' && u.facility === facility.name &&
      (u.permissions.includes('Record Payments') || u.permissions.includes('Approve Refunds')));
    const summary = computeDrawerSummary(state, bDate, drawerId);
    const fmt = MedoraStore.formatMoney;
    const esc = MedoraComponents.escapeHtml;

    MedoraComponents.openModal({
      title: 'Record Cash Bank Deposit',
      bodyHtml: `
        <form id="form-cash-dep">
          <div class="form-grid">
            <label>Facility <input class="form-control" value="${esc(facility.name)}" readonly></label>
            <label>Business date <input class="form-control" value="${esc(bDate)}" readonly></label>
            <label>Drawer <input class="form-control" value="${esc(drawerId)}" readonly></label>
            <label>Shift <input class="form-control" value="${esc(shift.id)}" readonly></label>
            <label>Cashier / counter <input class="form-control" value="${esc(MedoraStore.getStaffProfile().name)} / ${esc(counter.name)}" readonly></label>
          </div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Available Cash Balance (Read Only)</label><input type="text" class="form-control amount-cell" value="${fmt(summary.expectedClosing)}" readonly /></div>
            <div class="form-group"><label class="form-label">Deposit Date <span class="required">*</span></label><input type="date" class="form-control" id="cd-date" min="${esc(bDate)}" max="${MedoraData.today}" value="${esc(bDate)}" required /></div>
          </div>
          <div class="form-grid">
            <label>Destination bank account <select class="form-control" id="cd-account" required>
              <option value="">Select account</option>${accounts.map(a => `<option value="${esc(a.id)}">${esc(a.bank)} · ${esc(a.maskedNumber)}</option>`).join('')}
            </select></label>
            <label>Deposited by <select class="form-control" id="cd-depositor" required><option value="">Select staff member</option>
              ${depositors.map(u => `<option value="${esc(u.staffId)}">${esc(u.name)}</option>`).join('')}
            </select></label>
            ${[['bank', 'Bank name'], ['holder', 'Account holder'], ['maskedNumber', 'Masked account number'], ['branch', 'Bank branch']]
              .map(([key, label]) => `<label>${label} <input class="form-control" id="cd-account-${key}" readonly></label>`).join('')}
            <label>Status <input class="form-control" value="Completed — verified deposit slip" readonly></label>
          </div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Deposit Amount <span class="required">*</span></label><input type="number" step="0.01" min="0.01" max="${summary.expectedClosing}" class="form-control" id="cd-amt" required /></div>
            <div class="form-group"><label class="form-label">Bank Reference <span class="required">*</span></label><input type="text" class="form-control text-mono" id="cd-ref" required /></div>
          </div>
          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Recorded By</label><input type="text" class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly /></div>
            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Notes (Optional)</label><input type="text" class="form-control" id="cd-notes" /></div>
          </div>
        </form>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-cd">Save Deposit</button>`,
      onRender: (overlay) => {
        const accountSelect = overlay.querySelector('#cd-account');
        accountSelect.onchange = () => {
          const account = accounts.find(a => a.id === accountSelect.value);
          for (const key of ['bank', 'holder', 'maskedNumber', 'branch']) {
            overlay.querySelector(`#cd-account-${key}`).value = account?.[key] || '';
          }
        };
        overlay.querySelector('#btn-save-cd').onclick = () => {
          if (!overlay.querySelector('form').reportValidity()) return;
          const amt = parseFloat(overlay.querySelector('#cd-amt').value);
          const date = overlay.querySelector('#cd-date').value;
          const bankRef = overlay.querySelector('#cd-ref').value.trim();
          const notes = overlay.querySelector('#cd-notes').value.trim();
          const account = state.billingConfig.bankAccounts.find(a => a.id === accountSelect.value && a.active && a.facilityId === state.activeFacilityId);
          const depositor = depositors.find(u => u.staffId === overlay.querySelector('#cd-depositor').value);
          const available = computeDrawerSummary(state, bDate, drawerId).expectedClosing;
          if (!Number.isFinite(amt) || amt <= 0 || amt > available || !bankRef || !account || !depositor ||
            MedoraStore.getAssignedCounter()?.drawerId !== drawerId || MedoraStore.getOpenShift(drawerId, bDate)?.id !== shift.id || date < bDate || date > MedoraData.today ||
            state.cashState.reconciliations.some(r => r.date === bDate && r.drawerId === drawerId)) {
            MedoraComponents.showToast(`Select an open assigned drawer, verified destination account and depositor. Available cash is ${fmt(available)}.`, 'error');
            return;
          }
          if (state.cashState.deposits.some(d => (d.bankAccountId === account.id || !d.bankAccountId && d.drawerId === drawerId) &&
            d.bankRef.toLowerCase() === bankRef.toLowerCase())) {
            MedoraComponents.showToast(`Duplicate bank deposit reference ${bankRef}.`, 'error');
            return;
          }
          const id = `DEP-2026-${String(state.cashState.deposits.length + 1).padStart(2, '0')}`;
          state.cashState.deposits.unshift({ id, drawerId, businessDate: bDate, date, time: MedoraStore.nowTimeStr(),
            facilityId: facility.id, counterId: counter.id, shiftId: shift.id,
            amount: MedoraStore.roundMoney(amt), bankRef, bankAccountId: account.id,
            depositedBy: depositor.name, depositedById: depositor.staffId, recordedBy: MedoraStore.getStaffProfile().name, status: 'Completed', notes });
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Cash Deposit Recorded', relatedRecord: id, description: `Deposited ${fmt(amt)} (${bankRef}).` });
          MedoraStore.notify('cash-updated');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Deposit ${id} recorded.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openAdjustmentModal() {
    const state = MedoraStore.getState();
    const bDate = businessDate || MedoraData.today;
    const summary = computeDrawerSummary(state, bDate);
    const fmt = MedoraStore.formatMoney;
    const esc = MedoraComponents.escapeHtml;

    MedoraComponents.openModal({
      title: 'Record Cash Adjustment',
      bodyHtml: `
        <form id="form-cash-adj">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Adjustment Direction <span class="required">*</span></label>
              <select class="form-control" id="ca-dir">
                <option value="Cash Out">Cash Out (Reduces Drawer)</option>
                <option value="Cash In">Cash In (Increases Drawer)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Adjustment Type <span class="required">*</span></label>
              <select class="form-control" id="ca-type">
                <option value="Petty Cash Float">Petty Cash Float</option>
                <option value="Drawer Correction">Drawer Correction</option>
                <option value="Change Float Top-up">Change Float Top-up</option>
              </select>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Amount (Positive Value) <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" class="form-control" id="ca-amt" required />
            </div>
            <div class="form-group">
              <label class="form-label">Adjustment Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="ca-date" value="${esc(bDate)}" required />
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Expected Balance After Adjustment</label>
              <input type="text" class="form-control amount-cell" id="ca-after" value="${fmt(summary.expectedClosing)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Recorded By</label>
              <input type="text" class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="ca-reason" placeholder="Audit reason for cash adjustment..." required />
          </div>
        </form>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-ca">Save Adjustment</button>`,
      onRender: (overlay) => {
        const dirSel = overlay.querySelector('#ca-dir');
        const amtInp = overlay.querySelector('#ca-amt');
        const afterInp = overlay.querySelector('#ca-after');
        const updateAfter = () => {
          const val = parseFloat(amtInp.value) || 0;
          const signed = dirSel.value === 'Cash Out' ? -val : val;
          afterInp.value = fmt(MedoraStore.roundMoney(summary.expectedClosing + signed));
        };
        dirSel.onchange = updateAfter;
        amtInp.oninput = updateAfter;

        overlay.querySelector('#btn-save-ca').onclick = () => {
          const dir = dirSel.value;
          const type = overlay.querySelector('#ca-type').value;
          const val = parseFloat(amtInp.value);
          const date = overlay.querySelector('#ca-date').value || bDate;
          const reason = overlay.querySelector('#ca-reason').value.trim();
          if (!overlay.querySelector('form').reportValidity()) return;
          const shift = MedoraStore.getOpenShift(selectedDrawerId, date);
          if (!val || val <= 0 || !reason || !shift || MedoraStore.getAssignedCounter()?.drawerId !== selectedDrawerId) {
            MedoraComponents.showToast('Enter a positive amount and reason.', 'warning');
            return;
          }
          if (dir === 'Cash Out' && val > summary.expectedClosing) {
            MedoraComponents.showToast(`Cash Out cannot exceed available drawer balance (${fmt(summary.expectedClosing)}).`, 'error');
            return;
          }
          const signed = dir === 'Cash Out' ? -MedoraStore.roundMoney(val) : MedoraStore.roundMoney(val);
          const id = `ADJ-2026-${String(state.cashState.adjustments.length + 1).padStart(2, '0')}`;
          const adjustment = { id, drawerId: selectedDrawerId, shiftId: shift.id, facilityId: shift.facilityId, date,
            time: MedoraStore.nowTimeStr(), direction: dir, type, amount: signed, reason, recordedBy: MedoraStore.getStaffProfile().name, status: 'Pending Review' };
          state.cashState.adjustments.unshift(adjustment);
          MedoraStore.queueCashReview(adjustment, 'Cash Adjustment', signed, reason);
          MedoraStore.notify('cash-updated');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Adjustment ${id} submitted for review.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openShiftModal() {
    const counter = MedoraStore.getAssignedCounter();
    if (!counter) return MedoraComponents.showToast('No counter is assigned to this staff account.', 'error');
    const previous = MedoraStore.getState().cashState.reconciliations.find(r => r.drawerId === counter.drawerId &&
      ['Approved / Closed', 'Balanced'].includes(r.status));
    MedoraComponents.openModal({
      title: 'Open Cashier Shift',
      bodyHtml: `<p>${MedoraComponents.escapeHtml(counter.name)} · Last counted cash ${previous ? MedoraStore.formatMoney(previous.actualCounted) : '—'}</p>
        <form id="open-shift-form"><label>Actual opening cash <input class="form-control" name="opening" type="number" step="0.01" min="0" required></label></form>`,
      footerHtml: '<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" form="open-shift-form">Open Shift</button>',
      onRender: overlay => {
        overlay.querySelector('form').onsubmit = event => {
          event.preventDefault();
          const result = MedoraStore.openCashShift(event.currentTarget.elements.opening.value);
          if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
          MedoraComponents.closeModal();
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  return {
    render,
    computeDrawerSummary,
    switchTab,
    openDepAdjDetail,
    openReconDetailModal,
    openDepositModal,
    openAdjustmentModal,
    openShiftModal
  };
})();
