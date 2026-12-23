/**
 * MEDORA BILLING PORTAL — REVENUE MANAGEMENT
 * Covers BILL-P1-014, BILL-P1-018, BILL-P1-025, BILL-P1-026, BILL-P1-027, BILL-P1-028.
 * Tabs: Revenue Overview, Department Billing, Multi-Entity Billing, Referral Revenue, Revenue Split, Loyalty Programme.
 */

window.RevenueManagementPage = (function() {
  'use strict';

  let activeTab = 'overview'; // 'overview' | 'departments' | 'multi-entity' | 'referrals' | 'split' | 'loyalty'
  let periodFilter = 'all'; // 'all' | 'daily' | 'monthly' | 'annual' | 'custom'
  let customFrom = '';
  let customTo = '';
  let breakdownBy = 'department'; // 'department' | 'doctor' | 'service' | 'branch' | 'method'
  let deptEncounterFilter = 'all';

  function inPeriod(dateStr) {
    if (!dateStr || periodFilter === 'all') return true;
    const d = dateStr.slice(0, 10);
    if (periodFilter === 'daily') return d === MedoraData.today;
    if (periodFilter === 'monthly') return d.slice(0, 7) === MedoraData.today.slice(0, 7);
    if (periodFilter === 'annual') return d.slice(0, 4) === MedoraData.today.slice(0, 4);
    if (periodFilter === 'custom') {
      if (customFrom && d < customFrom) return false;
      if (customTo && d > customTo) return false;
      return true;
    }
    return true;
  }

  function render(container, params = {}) {
    if (params && params.tab) activeTab = params.tab;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Revenue Management</h1>
          <p class="page-subtitle">Revenue breakdown, department billing, multi-entity consolidation, referral attribution, revenue split agreements, and loyalty.</p>
        </div>
        <div class="page-actions">
          ${activeTab === 'referrals' ? `<button type="button" class="btn btn-primary btn-sm" onclick="RevenueManagementPage.openLinkReferralModal()">${ic('plus')} Link Existing Referral</button>` : ''}
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('overview')">Revenue Overview</button>
        <button class="tab-btn ${activeTab === 'departments' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('departments')">Department Billing</button>
        <button class="tab-btn ${activeTab === 'collections' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('collections')">Department-wise Collections</button>
        <button class="tab-btn ${activeTab === 'multi-entity' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('multi-entity')">Multi-Entity Billing</button>
        <button class="tab-btn ${activeTab === 'referrals' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('referrals')">Referral Revenue</button>
        <button class="tab-btn ${activeTab === 'split' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('split')">Revenue Split</button>
        <button class="tab-btn ${activeTab === 'loyalty' ? 'active' : ''}" onclick="RevenueManagementPage.switchTab('loyalty')">Loyalty Programme</button>
      </div>

      <div id="rev-tab-body">
        ${renderBody(state, fmt, esc, ic)}
      </div>
    `;

    const pSel = container.querySelector('#rev-period');
    if (pSel) pSel.onchange = (e) => { periodFilter = e.target.value; render(container); };
    const bSel = container.querySelector('#rev-breakdown');
    if (bSel) bSel.onchange = (e) => { breakdownBy = e.target.value; render(container); };
    const fInp = container.querySelector('#rev-from');
    if (fInp) fInp.onchange = (e) => { customFrom = e.target.value; render(container); };
    const tInp = container.querySelector('#rev-to');
    if (tInp) tInp.onchange = (e) => { customTo = e.target.value; render(container); };
    const dEnc = container.querySelector('#rev-dept-enc');
    if (dEnc) dEnc.onchange = (e) => { deptEncounterFilter = e.target.value; render(container); };
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`revenue-management?tab=${tab}`);
  }

  function renderBody(state, fmt, esc, ic) {
    if (activeTab === 'collections') {
      const report = BillingWorkspace.operationalReport('department', inPeriod);
      return `<div class="filter-bar"><label>Period <select class="form-control" id="rev-period">${Object.entries({
        all: 'All dates', daily: 'Today', monthly: 'This month', annual: 'This year', custom: 'Custom range'
      }).map(([key, label]) => `<option value="${key}" ${periodFilter === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      ${periodFilter === 'custom' ? `<label>From <input type="date" class="form-control" id="rev-from" value="${esc(customFrom)}"></label>
      <label>To <input type="date" class="form-control" id="rev-to" value="${esc(customTo)}"></label>` : ''}</div>` +
        BillingWorkspace.table(report.headers, report.rows.map(row => row.map(esc)));
    }
    const allInvs = MedoraStore.getFacilityRecords(state.invoices).filter(i => inPeriod(i.date));
    const finalizedInvs = allInvs.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft');
    const draftInvs = allInvs.filter(i => i.status === 'Draft');
    const paidPayments = MedoraStore.getFacilityRecords(state.payments).filter(p => p.status === 'Paid' && inPeriod(p.date));

    if (activeTab === 'overview') {
      const invoicedTotal = MedoraStore.roundMoney(finalizedInvs.reduce((s, i) => s + i.totalAmount, 0));
      const collectedTotal = MedoraStore.roundMoney(paidPayments.reduce((s, p) => s + p.amount, 0));
      const outstandingTotal = MedoraStore.roundMoney(finalizedInvs.reduce((s, i) => s + i.outstandingBalance, 0));
      const draftTotal = MedoraStore.roundMoney(draftInvs.reduce((s, i) => s + i.totalAmount, 0));

      const grouped = {};
      if (breakdownBy === 'method') {
        paidPayments.forEach(p => { grouped[p.method] = (grouped[p.method] || 0) + p.amount; });
      } else if (breakdownBy === 'branch') {
        finalizedInvs.forEach(i => {
          const fac = MedoraData.facilities.find(f => f.id === i.facilityId);
          const key = fac ? `${fac.name} (${fac.branch})` : i.facilityId;
          grouped[key] = (grouped[key] || 0) + i.totalAmount;
        });
      } else if (breakdownBy === 'doctor') {
        finalizedInvs.forEach(i => {
          const enc = state.opdEncounters.find(e => e.id === i.encounterId);
          const adm = state.admissions.find(a => a.id === i.encounterId);
          const doc = enc ? enc.doctor : (adm ? adm.admittingDoctor : 'Facility / Other');
          grouped[doc] = (grouped[doc] || 0) + i.totalAmount;
        });
      } else if (breakdownBy === 'service') {
        finalizedInvs.forEach(i => {
          i.items.forEach(it => { grouped[it.description] = (grouped[it.description] || 0) + it.total; });
        });
      } else {
        finalizedInvs.forEach(i => {
          const key = i.department || 'General';
          grouped[key] = (grouped[key] || 0) + i.totalAmount;
        });
      }

      return `
        <div class="filter-bar">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <select class="form-control" id="rev-period" style="width:auto;">
              <option value="all" ${periodFilter === 'all' ? 'selected' : ''}>All Time</option>
              <option value="daily" ${periodFilter === 'daily' ? 'selected' : ''}>Daily (Today)</option>
              <option value="monthly" ${periodFilter === 'monthly' ? 'selected' : ''}>Monthly (This Month)</option>
              <option value="annual" ${periodFilter === 'annual' ? 'selected' : ''}>Annual (This Year)</option>
              <option value="custom" ${periodFilter === 'custom' ? 'selected' : ''}>Custom Date Range</option>
            </select>
            ${periodFilter === 'custom' ? `
              <input type="date" class="form-control" id="rev-from" value="${esc(customFrom)}" style="width:auto;" />
              <input type="date" class="form-control" id="rev-to" value="${esc(customTo)}" style="width:auto;" />
            ` : ''}
            <select class="form-control" id="rev-breakdown" style="width:auto;">
              <option value="department" ${breakdownBy === 'department' ? 'selected' : ''}>Breakdown by Department</option>
              <option value="doctor" ${breakdownBy === 'doctor' ? 'selected' : ''}>Breakdown by Doctor</option>
              <option value="service" ${breakdownBy === 'service' ? 'selected' : ''}>Breakdown by Service</option>
              <option value="branch" ${breakdownBy === 'branch' ? 'selected' : ''}>Breakdown by Branch</option>
              <option value="method" ${breakdownBy === 'method' ? 'selected' : ''}>Breakdown by Payment Method</option>
            </select>
          </div>
        </div>

        <div class="summary-row-grid">
          <div class="compact-kpi-box"><div class="compact-kpi-label">Finalized Invoiced Amount</div><div class="compact-kpi-value">${fmt(invoicedTotal)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Successful Collected</div><div class="compact-kpi-value">${fmt(collectedTotal)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Outstanding Balance</div><div class="compact-kpi-value">${fmt(outstandingTotal)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Draft Invoice Value</div><div class="compact-kpi-value">${fmt(draftTotal)}</div></div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Revenue Breakdown (${esc(breakdownBy.toUpperCase())})</div></div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Category</th><th class="text-right">Amount</th></tr></thead>
              <tbody>
                ${Object.keys(grouped).length === 0 ? `<tr><td colspan="2" style="text-align:center; padding:18px;">No records for selected period.</td></tr>` : Object.entries(grouped).map(([k, amt]) => `<tr><td><strong>${esc(k)}</strong></td><td class="text-right amount-cell">${fmt(amt)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const isChargeInEncounterFilter = (c, filter) => {
      if (filter === 'all') return true;
      const isIpd = (c.encounterId || '').startsWith('ADM-') || c.department === 'IPD';
      return filter === 'IPD' ? isIpd : !isIpd;
    };

    const isInvoiceInEncounterFilter = (inv, filter) => {
      if (filter === 'all') return true;
      const t = inv.invoiceType || '';
      const isIpd = t.includes('IPD') || t.includes('Discharge') || (inv.encounterId || '').startsWith('ADM-');
      return filter === 'IPD' ? isIpd : !isIpd;
    };

    const mapLineToDept = (item, inv, validDepts) => {
      if (item.chargeId) {
        const chg = state.capturedCharges.find(c => c.id === item.chargeId);
        if (chg && validDepts.includes(chg.department)) return chg.department;
      }
      const desc = (item.description || '').toLowerCase();
      if (desc.includes('ultrasound') || desc.includes('x-ray') || desc.includes('ct ')) return 'Imaging';
      if (desc.includes('lab') || desc.includes('blood')) return 'Laboratory';
      if (desc.includes('medication') || desc.includes('pharmacy')) return 'Pharmacy';
      if (desc.includes('tele')) return 'Telemedicine';
      if (desc.includes('endocrinology')) return 'Endocrinology';
      if (desc.includes('rheumatology')) return 'Rheumatology';
      if (desc.includes('admission') || desc.includes('bed')) return 'IPD';
      if (desc.includes('surgery')) return 'Surgery';
      if (desc.includes('physio')) return 'Physiotherapy';
      if (desc.includes('emergency')) return 'Emergency';
      return validDepts.includes(inv.department) ? inv.department : 'Other Clinical Services';
    };

    if (activeTab === 'departments') {
      // Line-item allocation prevents double counting across departments
      const allTargetDepts = ['OPD', 'IPD', 'Laboratory', 'Imaging', 'Pharmacy', 'Emergency', 'Surgery', 'Physiotherapy', 'Endocrinology', 'Rheumatology', 'Telemedicine', 'Other Clinical Services'];
      const visibleDepts = allTargetDepts.filter(d => {
        if (deptEncounterFilter === 'OPD' && d === 'IPD') return false;
        if (deptEncounterFilter === 'IPD' && d === 'OPD') return false;
        return true;
      });
      const deptStats = {};
      allTargetDepts.forEach(d => { deptStats[d] = { captured: 0, invoiced: 0, collected: 0, outstanding: 0 }; });

      MedoraStore.getFacilityRecords(state.capturedCharges)
        .filter(c => !c.invoiceId && c.status !== 'Cancelled' && isChargeInEncounterFilter(c, deptEncounterFilter))
        .forEach(c => {
          const key = allTargetDepts.includes(c.department) ? c.department : 'Other Clinical Services';
          deptStats[key].captured = MedoraStore.roundMoney(deptStats[key].captured + c.amount);
        });

      finalizedInvs.forEach(inv => {
        if (!isInvoiceInEncounterFilter(inv, deptEncounterFilter)) return;
        const ratio = inv.totalAmount > 0 ? inv.paidAmount / inv.totalAmount : 0;
        inv.items.forEach(it => {
          const d = mapLineToDept(it, inv, allTargetDepts);
          deptStats[d].invoiced = MedoraStore.roundMoney(deptStats[d].invoiced + it.total);
          const col = MedoraStore.roundMoney(it.total * ratio);
          deptStats[d].collected = MedoraStore.roundMoney(deptStats[d].collected + col);
          deptStats[d].outstanding = MedoraStore.roundMoney(deptStats[d].outstanding + MedoraStore.roundMoney(it.total - col));
        });
      });

      return `
        <div class="filter-bar">
          <select class="form-control" id="rev-dept-enc" style="width:auto;">
            <option value="all" ${deptEncounterFilter === 'all' ? 'selected' : ''}>All Encounter Types</option>
            <option value="OPD" ${deptEncounterFilter === 'OPD' ? 'selected' : ''}>OPD Only</option>
            <option value="IPD" ${deptEncounterFilter === 'IPD' ? 'selected' : ''}>IPD Only</option>
          </select>
        </div>
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>Department / Service Line</th><th>Uninvoiced Charges</th><th>Finalized Invoiced</th><th>Collected</th><th>Outstanding</th><th>Actions</th></tr></thead>
          <tbody>
            ${visibleDepts.map(d => {
              const s = deptStats[d];
              return `
                <tr>
                  <td><strong>${esc(d)}</strong></td>
                  <td class="amount-cell">${fmt(s.captured)}</td>
                  <td class="amount-cell">${fmt(s.invoiced)}</td>
                  <td class="amount-cell">${fmt(s.collected)}</td>
                  <td class="amount-cell">${fmt(s.outstanding)}</td>
                  <td><button type="button" class="btn btn-secondary btn-sm" title="View Department Details" onclick="RevenueManagementPage.openDeptDetailModal('${esc(d)}')">${ic('eye')}</button></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table></div>
      `;
    }

    if (activeTab === 'multi-entity') {
      const canGroup = state.staffProfile.permissions.canViewGroupReports;
      const visibleFacilities = MedoraData.facilities.filter(f => canGroup || f.id === state.activeFacilityId);
      return `
        <div class="card">
          <div class="card-header">
            <div class="card-title">Multi-Entity & Group Billing Rollup</div>
            ${canGroup ? `<span class="badge badge-mint">Authorized Group Finance Access</span>` : `<span class="badge badge-warning">Assigned Facility Only</span>`}
          </div>
          <p class="text-sub" style="margin-bottom:14px;">Branch-level, facility-level, and group-level consolidation prevents duplicate revenue counting across entities.</p>
          <table class="table">
            <thead><tr><th>Entity Code</th><th>Facility / Branch</th><th>Group</th><th>Finalized Invoices</th><th>Total Invoiced</th><th>Collected</th><th>Outstanding</th><th>Actions</th></tr></thead>
            <tbody>
              ${visibleFacilities.map(f => {
                const fInvs = state.invoices.filter(i => i.facilityId === f.id && i.status !== 'Cancelled' && i.status !== 'Draft');
                const tot = fInvs.reduce((s, i) => s + i.totalAmount, 0);
                const paid = fInvs.reduce((s, i) => s + i.paidAmount, 0);
                const out = fInvs.reduce((s, i) => s + i.outstandingBalance, 0);
                return `
                  <tr>
                    <td class="text-mono">${esc(f.entityCode)}</td>
                    <td><strong>${esc(f.name)}</strong><br/><span class="text-sub">${esc(f.branch)}</span></td>
                    <td>${esc(f.groupName)}</td>
                    <td>${fInvs.length}</td>
                    <td class="amount-cell">${fmt(tot)}</td>
                    <td class="amount-cell">${fmt(paid)}</td>
                    <td class="amount-cell">${fmt(out)}</td>
                    <td><button type="button" class="btn btn-secondary btn-sm" title="View Entity Details" onclick="RevenueManagementPage.openEntityDetailModal('${esc(f.id)}')">${ic('eye')}</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (activeTab === 'referrals') {
      return `
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>Referral Ref / Token</th><th>Patient</th><th>Referring Professional</th><th>Originating Context</th><th>Linked Service</th><th>Transaction</th><th>Attributed / Pending</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${state.referralAttributions.map(r => `
              <tr>
                <td class="text-mono semibold">${esc(r.referralRef)}<br/><span class="text-sub">${esc(r.token)}</span></td>
                <td>${MedoraComponents.renderPatientNameLink(r.patientName, r.patientId)}</td>
                <td>${esc(r.referringProfessional)}</td>
                <td>${esc(r.originatingFacility)}</td>
                <td>${esc(r.linkedService)}</td>
                <td class="text-mono">${esc(r.linkedTransaction)}</td>
                <td class="amount-cell">${fmt(r.attributedRevenue)}</td>
                <td>${MedoraComponents.renderBadge(r.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" title="View Referral Details" onclick="RevenueManagementPage.openReferralDetailModal('${r.id}')">${ic('eye')}</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="RevenueManagementPage.downloadReferralPdf('${r.id}')">${ic('download')} PDF</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>
      `;
    }

    if (activeTab === 'split') {
      return `
        <div class="table-wrapper"><table class="table">
          <thead><tr><th>Agreement ID</th><th>Partner / Context</th><th>Hospital Share</th><th>Partner Share</th><th>Effective Date</th><th>Version</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${state.revenueSplitAgreements.map(s => `
              <tr>
                <td class="text-mono semibold">${esc(s.id)}</td>
                <td><strong>${esc(s.partnerName)}</strong><br/><span class="text-sub">${esc(s.contextType)}</span></td>
                <td>${esc(s.hospitalShareLabel)}</td>
                <td>${esc(s.partnerShareLabel)}</td>
                <td>${esc(s.effectiveDate)}</td>
                <td class="text-mono">${esc(s.version)}</td>
                <td>${MedoraComponents.renderBadge(s.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" title="View Agreement Details" onclick="RevenueManagementPage.openSplitDetailModal('${s.id}')">${ic('eye')}</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="RevenueManagementPage.openUpdateSplitModal('${s.id}')">Update Terms</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>
      `;
    }

    // Loyalty Programme
    return `
      <div class="table-wrapper"><table class="table">
        <thead><tr><th>Patient</th><th>Universal Medora ID</th><th>Current Points</th><th>Configured Tier</th><th>Applicable Benefits</th><th>Recent Activity</th><th>Actions</th></tr></thead>
        <tbody>
          ${state.patients.filter(p => !p.isEmergencyTemp).map(p => {
            const lastTx = state.loyaltyTransactions.find(t => t.patientId === p.id);
            const isTop = (p.loyaltyTier || '').includes('Tier 3');
            return `
              <tr>
                <td>${MedoraComponents.renderPatientNameLink(p.name, p.id)}</td>
                <td class="text-mono">${esc(p.universalMedoraId)}</td>
                <td><strong>${p.loyaltyPoints || 0} pts</strong></td>
                <td>${esc(p.loyaltyTier)}</td>
                <td>${isTop ? '<span class="badge badge-mint">Priority Booking Eligible</span>' : 'Standard Tier Benefits'}</td>
                <td class="text-sub">${lastTx ? `${lastTx.type}: ${lastTx.points} pts (${lastTx.date})` : 'No recent activity'}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" title="View Loyalty Details" onclick="RevenueManagementPage.openLoyaltyDetailModal('${p.id}')">${ic('eye')}</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="RevenueManagementPage.openRedeemPointsModal('${p.id}')">Redeem</button>
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table></div>
    `;
  }

  function openDeptDetailModal(dept) {
    const state = MedoraStore.getState();
    const allTargetDepts = ['OPD', 'IPD', 'Laboratory', 'Imaging', 'Pharmacy', 'Emergency', 'Surgery', 'Physiotherapy', 'Endocrinology', 'Rheumatology', 'Telemedicine', 'Other Clinical Services'];
    const isChargeInFilter = (c) => {
      if (deptEncounterFilter === 'all') return true;
      const isIpd = (c.encounterId || '').startsWith('ADM-') || c.department === 'IPD';
      return deptEncounterFilter === 'IPD' ? isIpd : !isIpd;
    };
    const isInvInFilter = (inv) => {
      if (deptEncounterFilter === 'all') return true;
      const t = inv.invoiceType || '';
      const isIpd = t.includes('IPD') || t.includes('Discharge') || (inv.encounterId || '').startsWith('ADM-');
      return deptEncounterFilter === 'IPD' ? isIpd : !isIpd;
    };
    const mapLineToDept = (item, inv) => {
      if (item.chargeId) {
        const chg = state.capturedCharges.find(c => c.id === item.chargeId);
        if (chg && allTargetDepts.includes(chg.department)) return chg.department;
      }
      const desc = (item.description || '').toLowerCase();
      if (desc.includes('ultrasound') || desc.includes('x-ray') || desc.includes('ct ')) return 'Imaging';
      if (desc.includes('lab') || desc.includes('blood')) return 'Laboratory';
      if (desc.includes('medication') || desc.includes('pharmacy')) return 'Pharmacy';
      if (desc.includes('tele')) return 'Telemedicine';
      if (desc.includes('endocrinology')) return 'Endocrinology';
      if (desc.includes('rheumatology')) return 'Rheumatology';
      if (desc.includes('admission') || desc.includes('bed')) return 'IPD';
      if (desc.includes('surgery')) return 'Surgery';
      if (desc.includes('physio')) return 'Physiotherapy';
      if (desc.includes('emergency')) return 'Emergency';
      return allTargetDepts.includes(inv.department) ? inv.department : 'Other Clinical Services';
    };

    const charges = MedoraStore.getFacilityRecords(state.capturedCharges).filter(c => {
      const mapped = allTargetDepts.includes(c.department) ? c.department : 'Other Clinical Services';
      return mapped === dept && !c.invoiceId && c.status !== 'Cancelled' && isChargeInFilter(c);
    });

    const lineRows = [];
    MedoraStore.getFacilityRecords(state.invoices).filter(i => i.status !== 'Cancelled' && i.status !== 'Draft' && isInvInFilter(i)).forEach(inv => {
      const ratio = inv.totalAmount > 0 ? inv.paidAmount / inv.totalAmount : 0;
      inv.items.forEach(it => {
        if (mapLineToDept(it, inv) === dept) {
          const col = MedoraStore.roundMoney(it.total * ratio);
          lineRows.push({
            invId: inv.id,
            patientId: inv.patientId,
            patientName: inv.patientName,
            desc: it.description,
            amount: it.total,
            collected: col,
            outstanding: MedoraStore.roundMoney(it.total - col),
            status: inv.status
          });
        }
      });
    });

    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const filterLbl = deptEncounterFilter === 'all' ? 'All Encounter Types' : (deptEncounterFilter === 'OPD' ? 'OPD Only' : 'IPD Only');

    MedoraComponents.openModal({
      title: `Department Financial Details — ${esc(dept)} (${filterLbl})`,
      size: 'lg',
      bodyHtml: `
        <h4 style="font-size:13px; margin-bottom:8px;">Uninvoiced Captured Charges (${charges.length})</h4>
        <table class="table" style="border:1px solid var(--border-light); margin-bottom:14px;">
          <thead><tr><th>Charge ID</th><th>Encounter/Adm</th><th>Description</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>${charges.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:10px;">No uninvoiced charges for this filter.</td></tr>` : charges.map(c => `<tr><td class="text-mono">${esc(c.id)}</td><td class="text-mono">${esc(c.encounterId)}</td><td>${esc(c.description)}</td><td>${esc(c.serviceDate)}</td><td class="amount-cell">${fmt(c.amount)}</td><td>${MedoraComponents.renderBadge(c.status)}</td></tr>`).join('')}</tbody>
        </table>
        <h4 style="font-size:13px; margin-bottom:8px;">Finalized Invoice Line Items (${lineRows.length})</h4>
        <table class="table" style="border:1px solid var(--border-light);">
          <thead><tr><th>Invoice #</th><th>Patient</th><th>Service</th><th>Invoiced</th><th>Collected</th><th>Outstanding</th><th>Status</th></tr></thead>
          <tbody>${lineRows.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:10px;">No finalized invoice items for this filter.</td></tr>` : lineRows.map(r => `<tr><td class="text-mono"><a href="javascript:void(0)" class="hover-link" onclick="MedoraComponents.closeModal(); InvoicesPage.openInvoiceModal('${r.invId}')">${esc(r.invId)}</a></td><td>${MedoraComponents.renderPatientNameLink(r.patientName, r.patientId)}</td><td>${esc(r.desc)}</td><td class="amount-cell">${fmt(r.amount)}</td><td class="amount-cell">${fmt(r.collected)}</td><td class="amount-cell">${fmt(r.outstanding)}</td><td>${MedoraComponents.renderBadge(r.status)}</td></tr>`).join('')}</tbody>
        </table>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openEntityDetailModal(facilityId) {
    const fac = MedoraData.facilities.find(f => f.id === facilityId);
    if (!fac) return;
    const invs = MedoraStore.getState().invoices.filter(i => i.facilityId === facilityId && i.status !== 'Cancelled');
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Entity Details — ${esc(fac.name)}`,
      size: 'lg',
      bodyHtml: `
        <div style="font-size:13px; margin-bottom:12px;"><strong>Entity Code:</strong> <span class="text-mono">${esc(fac.entityCode)}</span> · <strong>Branch:</strong> ${esc(fac.branch)} · <strong>Group:</strong> ${esc(fac.groupName)}</div>
        <table class="table" style="border:1px solid var(--border-light);">
          <thead><tr><th>Invoice #</th><th>Patient</th><th>Type</th><th>Total</th><th>Paid</th><th>Status</th></tr></thead>
          <tbody>${invs.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:12px;">No invoices for this branch.</td></tr>` : invs.map(i => `<tr><td class="text-mono">${esc(i.id)}</td><td>${esc(i.patientName)}</td><td>${esc(i.invoiceType)}</td><td class="amount-cell">${fmt(i.totalAmount)}</td><td class="amount-cell">${fmt(i.paidAmount)}</td><td>${MedoraComponents.renderBadge(i.status)}</td></tr>`).join('')}</tbody>
        </table>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openReferralDetailModal(refId) {
    const r = MedoraStore.getState().referralAttributions.find(x => x.id === refId);
    if (!r) return;
    const pt = MedoraStore.getPatientById(r.patientId) || {};
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Referral Attribution — ${esc(r.referralRef)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Referral Token:</strong> <span class="text-mono">${esc(r.token)}</span></div>
          <div><strong>Patient:</strong> ${esc(r.patientName)} (<span class="text-mono">${esc(pt.universalMedoraId || r.patientId)}</span>)</div>
          <div><strong>Referring Professional:</strong> ${esc(r.referringProfessional)}</div>
          <div><strong>Originating Practice / Facility:</strong> ${esc(r.originatingFacility)}</div>
          <div><strong>Receiving Facility:</strong> ${esc(r.receivingFacility)}</div>
          <div><strong>Linked Service:</strong> ${esc(r.linkedService)}</div>
          <div><strong>Linked Transaction:</strong> <span class="text-mono">${esc(r.linkedTransaction)}</span></div>
          <div><strong>Amount:</strong> <span class="amount-cell">${fmt(r.attributedRevenue)}</span> (${MedoraComponents.renderBadge(r.status)})</div>
          <div><strong>Split Agreement:</strong> <span class="text-mono">${esc(r.splitAgreementId)}</span></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openLinkReferralModal() {
    const state = MedoraStore.getState();
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: 'Link Off-Platform Referral',
      bodyHtml: `
        <form id="form-link-ref">
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Referral Reference <span class="required">*</span></label><input type="text" class="form-control text-mono" id="lr-ref" required /></div>
            <div class="form-group"><label class="form-label">Referrer Token <span class="required">*</span></label><input type="text" class="form-control text-mono" id="lr-tok" required /></div>
          </div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Patient <span class="required">*</span></label><select class="form-control" id="lr-pat">${state.patients.filter(p => !p.isEmergencyTemp).map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label">Linked Invoice <span class="required">*</span></label><select class="form-control" id="lr-inv">${state.invoices.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft').map(i => `<option value="${esc(i.id)}">${esc(i.id)} — ${esc(i.patientName)}</option>`).join('')}</select></div>
          </div>
          <div class="form-group" style="margin-bottom:0;"><label class="form-label">Referring Professional & Origin <span class="required">*</span></label><input type="text" class="form-control" id="lr-doc" placeholder="e.g. Dr. Kofi Mensah — Ridge Clinic" required /></div>
        </form>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-lr">Link Referral</button>`,
      onRender: (overlay) => {
        const patientSelect = overlay.querySelector('#lr-pat');
        const invoiceSelect = overlay.querySelector('#lr-inv');
        const updateInvoices = () => {
          const matching = MedoraStore.getFacilityRecords(state.invoices).filter(i =>
            i.patientId === patientSelect.value && !['Draft', 'Cancelled', 'Credited'].includes(i.status));
          invoiceSelect.innerHTML = matching.length ? matching.map(i => `<option value="${esc(i.id)}">${esc(i.id)}</option>`).join('') :
            '<option value="">No issued invoices for this patient</option>';
          overlay.querySelector('#btn-save-lr').disabled = matching.length === 0;
        };
        patientSelect.onchange = updateInvoices;
        updateInvoices();
        overlay.querySelector('#btn-save-lr').onclick = () => {
          const referralRef = overlay.querySelector('#lr-ref').value.trim();
          const token = overlay.querySelector('#lr-tok').value.trim();
          const patientId = overlay.querySelector('#lr-pat').value;
          const invId = overlay.querySelector('#lr-inv').value;
          const doc = overlay.querySelector('#lr-doc').value.trim();
          if (!referralRef || !token || !doc) { MedoraComponents.showToast('Complete all required fields.', 'warning'); return; }
          if (state.referralAttributions.some(r => r.linkedTransaction === invId || r.referralRef?.toLowerCase() === referralRef.toLowerCase())) {
            MedoraComponents.showToast('Duplicate referral attribution prevented.', 'error');
            return;
          }
          const pt = MedoraStore.getPatientById(patientId);
          const inv = state.invoices.find(i => i.id === invId);
          if (!pt || !inv || inv.patientId !== pt.id || ['Draft', 'Cancelled'].includes(inv.status) || !MedoraStore.getFacilityRecords([inv]).length) {
            return MedoraComponents.showToast('Select an issued invoice belonging to this patient.', 'error');
          }
          state.referralAttributions.unshift({
            id: `REF-ATT-${String(state.referralAttributions.length + 1).padStart(2, '0')}`,
            referralRef, token, patientId, patientName: pt.name,
            referringProfessional: doc, originatingFacility: 'Off-Platform Referral',
            receivingFacility: MedoraStore.getActiveFacility().name, linkedService: inv ? inv.invoiceType : 'Consultation',
            linkedTransaction: invId, attributedRevenue: inv ? inv.totalAmount : 0,
            splitAgreementId: null, status: 'Attributed'
          });
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Referral Linked', relatedRecord: referralRef, description: `Linked ${referralRef} to ${invId}.` });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Referral ${referralRef} linked.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openSplitDetailModal(splitId) {
    const s = MedoraStore.getState().revenueSplitAgreements.find(x => x.id === splitId);
    if (!s) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Revenue Split Agreement — ${esc(s.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Partner:</strong> ${esc(s.partnerName)}</div>
          <div><strong>Affiliation Context:</strong> ${esc(s.contextType)}</div>
          <div><strong>Hospital Share:</strong> ${esc(s.hospitalShareLabel)}</div>
          <div><strong>Partner Share:</strong> ${esc(s.partnerShareLabel)}</div>
          <div><strong>Effective Date:</strong> ${esc(s.effectiveDate)}</div>
          <div><strong>Version:</strong> <span class="text-mono">${esc(s.version)}</span></div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(s.status)}</div>
          <div><strong>Last Confirmed By:</strong> ${esc(s.lastConfirmedBy)}</div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openUpdateSplitModal(splitId) {
    const s = MedoraStore.getState().revenueSplitAgreements.find(x => x.id === splitId);
    if (!s) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Update Agreement Terms — ${esc(s.id)}`,
      bodyHtml: `
        <div class="form-group"><label class="form-label">Current Version</label><input type="text" class="form-control" value="${esc(s.version)} (${esc(s.status)})" readonly /></div>
        <div class="form-group"><label class="form-label">Updated Hospital Share Label</label><input type="text" class="form-control" id="us-hosp" value="${esc(s.hospitalShareLabel)}" /></div>
        <div class="form-group"><label class="form-label">Updated Partner Share Label</label><input type="text" class="form-control" id="us-part" value="${esc(s.partnerShareLabel)}" /></div>
        <div class="form-hint">Saving updated terms creates a new version marked Pending Confirmation until authorized re-confirmation.</div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-us">Create New Version</button>`,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-us').onclick = () => {
          const verNum = parseFloat(s.version.replace('v', '')) + 0.1;
          s.version = 'v' + verNum.toFixed(1);
          s.hospitalShareLabel = overlay.querySelector('#us-hosp').value.trim();
          s.partnerShareLabel = overlay.querySelector('#us-part').value.trim();
          s.status = 'Pending Confirmation';
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Revenue Split Version Created', relatedRecord: s.id, description: `Created ${s.version} pending confirmation.` });
          MedoraStore.notify('split-updated');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Agreement ${s.id} updated to ${s.version} (Pending Confirmation).`, 'warning');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openLoyaltyDetailModal(patientId) {
    const pt = MedoraStore.getPatientById(patientId);
    if (!pt) return;
    const txs = MedoraStore.getState().loyaltyTransactions.filter(t => t.patientId === patientId);
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Loyalty Details — ${esc(pt.name)}`,
      size: 'lg',
      bodyHtml: `
        <div style="font-size:13px; margin-bottom:12px;">
          <strong>Universal Medora ID:</strong> <span class="text-mono">${esc(pt.universalMedoraId)}</span> ·
          <strong>Available Points:</strong> ${pt.loyaltyPoints || 0} pts ·
          <strong>Tier:</strong> ${esc(pt.loyaltyTier)}
        </div>
        <table class="table" style="border:1px solid var(--border-light);">
          <thead><tr><th>Date</th><th>Type</th><th>Points</th><th>Reference</th><th>Notes</th></tr></thead>
          <tbody>${txs.length === 0 ? `<tr><td colspan="5" style="text-align:center; padding:12px;">No loyalty history.</td></tr>` : txs.map(t => `<tr><td>${esc(t.date)}</td><td>${esc(t.type)}</td><td><strong>${t.points}</strong></td><td class="text-mono">${esc(t.ref)}</td><td>${esc(t.note)}</td></tr>`).join('')}</tbody>
        </table>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openRedeemPointsModal(patientId) {
    const pt = MedoraStore.getPatientById(patientId);
    if (!pt) return;
    const state = MedoraStore.getState();
    const invs = state.invoices.filter(i => i.patientId === patientId && i.status !== 'Cancelled' && i.status !== 'Draft' && i.outstandingBalance > 0);
    const cfg = state.billingConfig.loyaltyDemoConfig;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const availPts = pt.loyaltyPoints || 0;
    const hasConfig = !!(cfg && cfg.enabled && cfg.pointsPerGhs > 0);
    const canRedeem = hasConfig && invs.length > 0 && availPts >= (cfg.minRedeemPoints || 1);

    MedoraComponents.openModal({
      title: `Redeem Loyalty Points — ${esc(pt.name)}`,
      size: 'lg',
      bodyHtml: `
        <div class="alert-attention-card" style="border-left-color:var(--warning); background:#FFFDF5; margin-bottom:14px;">
          <div style="font-size:12px;">
            <strong>Demonstration Configuration Notice:</strong> Final conversion rates and redemption limits remain pending client policy confirmation.
            ${hasConfig ? `Demo rate active: <strong>${cfg.pointsPerGhs} pts = ${fmt(1)}</strong> (Max ${cfg.maxRedemptionPercentOfInvoice}% of invoice outstanding balance, min ${cfg.minRedeemPoints} pts).` : 'No active redemption configuration available.'}
          </div>
        </div>

        ${!canRedeem ? `
          <div style="padding:12px 14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; font-size:13px; color:var(--text-secondary);">
            ${!hasConfig ? 'Redemption is disabled because no valid conversion configuration exists.' : (invs.length === 0 ? 'This patient has no eligible open finalized invoices with an outstanding balance.' : `Patient has ${availPts} points (minimum ${cfg.minRedeemPoints} points required).`)}
          </div>
        ` : `
          <form id="form-redeem-pts">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Available Loyalty Points</label>
                <input type="text" class="form-control" value="${availPts} pts" readonly />
              </div>
              <div class="form-group">
                <label class="form-label">Applicable Conversion Rate (Demo)</label>
                <input type="text" class="form-control" value="${cfg.pointsPerGhs} pts = ${fmt(1)} (Max ${cfg.maxRedemptionPercentOfInvoice}%)" readonly />
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Select Eligible Invoice <span class="required">*</span></label>
                <select class="form-control" id="lr-inv" required>
                  ${invs.map(i => `<option value="${esc(i.id)}">${esc(i.id)} — ${esc(i.invoiceType)} (Outstanding: ${fmt(i.outstandingBalance)})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Invoice Outstanding Amount</label>
                <input type="text" class="form-control amount-cell" id="lr-inv-out" value="${fmt(invs[0].outstandingBalance)}" readonly />
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Points to Redeem <span class="required">*</span></label>
                <input type="number" step="10" min="${cfg.minRedeemPoints}" max="${availPts}" class="form-control" id="lr-pts" value="${Math.min(availPts, Math.floor((invs[0].outstandingBalance * cfg.maxRedemptionPercentOfInvoice / 100) * cfg.pointsPerGhs))}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Calculated Redemption Benefit</label>
                <input type="text" class="form-control amount-cell" id="lr-benefit" readonly />
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Remaining Payable Amount</label>
                <input type="text" class="form-control amount-cell" id="lr-rem-pay" readonly />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Remaining Loyalty Points</label>
                <input type="text" class="form-control" id="lr-rem-pts" readonly />
              </div>
            </div>
          </form>
        `}
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        ${canRedeem ? `<button type="button" class="btn btn-primary" id="btn-redeem-pts">Redeem Points</button>` : ''}
      `,
      onRender: (overlay) => {
        if (!canRedeem) return;
        const invSel = overlay.querySelector('#lr-inv');
        const outInp = overlay.querySelector('#lr-inv-out');
        const ptsInp = overlay.querySelector('#lr-pts');
        const benInp = overlay.querySelector('#lr-benefit');
        const remPayInp = overlay.querySelector('#lr-rem-pay');
        const remPtsInp = overlay.querySelector('#lr-rem-pts');

        const recalc = () => {
          const inv = invs.find(i => i.id === invSel.value) || invs[0];
          const pts = Math.max(0, Math.floor(Number(ptsInp.value) || 0));
          const ben = MedoraStore.roundMoney(pts / cfg.pointsPerGhs);
          const remPay = MedoraStore.roundMoney(Math.max(0, inv.outstandingBalance - ben));
          const remPts = Math.max(0, availPts - pts);
          outInp.value = fmt(inv.outstandingBalance);
          benInp.value = fmt(ben);
          remPayInp.value = fmt(remPay);
          remPtsInp.value = `${remPts} pts`;
        };

        invSel.onchange = recalc;
        ptsInp.oninput = recalc;
        recalc();

        overlay.querySelector('#btn-redeem-pts').onclick = () => {
          const inv = invs.find(i => i.id === invSel.value);
          const pts = Math.floor(Number(ptsInp.value) || 0);
          if (!inv) return;
          const ben = MedoraStore.roundMoney(pts / cfg.pointsPerGhs);
          const maxBen = MedoraStore.roundMoney((inv.outstandingBalance * cfg.maxRedemptionPercentOfInvoice) / 100);
          if (pts < cfg.minRedeemPoints || pts > availPts) {
            MedoraComponents.showToast(`Enter points between ${cfg.minRedeemPoints} and ${availPts}.`, 'error');
            return;
          }
          if (ben > maxBen || ben > inv.outstandingBalance) {
            MedoraComponents.showToast(`Redemption benefit (${fmt(ben)}) exceeds maximum allowed on this invoice (${fmt(maxBen)}).`, 'error');
            return;
          }

          MedoraComponents.confirmDialog(
            'Confirm Loyalty Points Redemption',
            `Redeem <strong>${pts} points</strong> (${fmt(ben)}) on invoice <strong>${esc(inv.id)}</strong> for <strong>${esc(pt.name)}</strong>?<br/>Remaining Payable: <strong>${fmt(inv.outstandingBalance - ben)}</strong>`,
            'Confirm Redemption',
            () => {
              const res = MedoraStore.redeemLoyaltyPoints({ patientId: pt.id, invoiceId: inv.id, points: pts });
              if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
              MedoraComponents.showToast(`Redeemed ${pts} pts (${fmt(res.benefit)}) on ${inv.id}.`, 'success');
              MedoraRouter.handleRouteChange();
            }
          );
        };
      }
    });
  }

  function downloadReferralPdf(refId) {
    const r = MedoraStore.getState().referralAttributions.find(x => x.id === refId);
    if (!r) return;
    MedoraExport.exportPDF(r.referralRef, `REFERRAL ATTRIBUTION ${r.referralRef}`, `Token: ${r.token} | Patient: ${r.patientName}`, ['Field', 'Details'], [
      ['Referring Professional', r.referringProfessional],
      ['Originating Facility', r.originatingFacility],
      ['Receiving Facility', r.receivingFacility],
      ['Linked Service', r.linkedService],
      ['Linked Transaction', r.linkedTransaction],
      ['Attributed Revenue', MedoraStore.formatMoney(r.attributedRevenue)],
      ['Split Agreement', r.splitAgreementId]
    ]);
    MedoraComponents.showToast(`Downloaded referral PDF for ${r.referralRef}.`, 'success');
  }

  return {
    render,
    switchTab,
    openDeptDetailModal,
    openEntityDetailModal,
    openReferralDetailModal,
    openLinkReferralModal,
    openSplitDetailModal,
    openUpdateSplitModal,
    openLoyaltyDetailModal,
    openRedeemPointsModal,
    downloadReferralPdf
  };
})();
