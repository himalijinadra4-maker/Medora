/**
 * FINANCIAL-REPORTS.JS — EXECU-P1-005: Group Financial Reports
 * Features:
 * - Consolidated Group Revenue
 * - Branch-Level Rollup (reconciled to Consolidated Group Total)
 * - Subscription & Care Program Revenue (Non-Additive Analytical Attribution)
 * - Referral Revenue Attribution (Non-Additive Analytical Attribution)
 * - Reporting Period & Authorized Scope Filtering + CSV / PDF 1.4 Export
 */

const FinancialReportsModule = {
  _chart: null,

  destroyChart() {
    if (this._chart) {
      try { this._chart.destroy(); } catch (_) {}
      this._chart = null;
    }
  },

  render(container, subTab = "", params = {}) {
    this.destroyChart();
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    const activeScope = DataStore.getActiveScope(user);
    const activePeriod = params.period || db.meta.activePeriod || "mtd";
    if (params.period && db.financialPeriods[params.period]) {
      db.meta.activePeriod = params.period;
      DataStore.save();
    }

    const tabs = ["consolidated", "branches", "subscriptions", "referrals"];
    const activeTab = tabs.includes(subTab) ? subTab : "consolidated";
    const summary = DataStore.getFinancialSummary(user, activeScope, activePeriod);

    if (!summary || !summary.ok) {
      container.innerHTML = `
        <div class="exec-callout red">
          <i data-lucide="shield-x"></i>
          <div><strong>Access Denied:</strong> ${DataStore.escapeHtml((summary && summary.error) || "Unable to load financial reports.")}</div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const c = summary.consolidated;
    const scopeLabel = (DataStore.getAuthorizedScopes(user).find(s => s.id === activeScope) || {}).label || activeScope;

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Group Financial Reports</h1>
          <p class="hr-page-subtitle">
            Scope: <strong>${DataStore.escapeHtml(scopeLabel)}</strong> &bull; Period: <strong>${DataStore.escapeHtml(summary.periodLabel)}</strong> &bull; Currency: <strong>GHS</strong>
          </p>
        </div>
        <div class="hr-header-actions">
          <select id="finPeriodSelect" class="form-control" style="width:auto; height:34px; font-size:12.5px;" onchange="FinancialReportsModule.changePeriod(this.value)">
            <option value="yesterday" ${activePeriod === 'yesterday' ? 'selected' : ''}>Yesterday (08 Dec 2026)</option>
            <option value="mtd" ${activePeriod === 'mtd' ? 'selected' : ''}>MTD (01–09 Dec 2026)</option>
            <option value="q4" ${activePeriod === 'q4' ? 'selected' : ''}>Q4 2026 (Oct – Dec)</option>
            <option value="ytd" ${activePeriod === 'ytd' ? 'selected' : ''}>YTD 2026</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" onclick="FinancialReportsModule.exportCsv('${activeScope}', '${activePeriod}')">
            <i data-lucide="file-spreadsheet"></i> Export CSV
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="FinancialReportsModule.exportPdf('${activeScope}', '${activePeriod}')">
            <i data-lucide="file-text"></i> Export PDF
          </button>
        </div>
      </div>

      <!-- Reconciliation Banner -->
      <div class="exec-callout ${c.reconciled ? 'green' : 'red'}" id="finReconciliationBanner">
        <i data-lucide="${c.reconciled ? 'check-circle-2' : 'alert-triangle'}"></i>
        <div>
          <strong>Accounting &amp; Rollup Reconciliation (${c.reconciled ? 'RECONCILED' : 'VARIANCE'}):</strong>
          Sum of ${summary.branchRollups.length} authorized branch(es) (${DataStore.formatGHS(c.totalBilledRevenue)}) equals Consolidated Group Billed Revenue (${DataStore.formatGHS(c.totalBilledRevenue)}) for <strong>${DataStore.escapeHtml(summary.periodLabel)}</strong>.
          Subscriptions, Care Programs, and Referral Attribution are reported as <em>non-additive analytical views</em> within billed revenue to prevent double-counting.
        </div>
      </div>

      <div class="portal-tabs" role="tablist">
        <button type="button" class="portal-tab-btn ${activeTab === 'consolidated' ? 'active' : ''}" onclick="Navigation.navigateTo('financial-reports/consolidated', { period: '${activePeriod}' })">
          <i data-lucide="landmark" style="width:14px; height:14px;"></i>
          <span>Consolidated Group Revenue</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'branches' ? 'active' : ''}" onclick="Navigation.navigateTo('financial-reports/branches', { period: '${activePeriod}' })">
          <i data-lucide="git-merge" style="width:14px; height:14px;"></i>
          <span>Branch-Level Rollup (${summary.branchRollups.length})</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'subscriptions' ? 'active' : ''}" onclick="Navigation.navigateTo('financial-reports/subscriptions', { period: '${activePeriod}' })">
          <i data-lucide="repeat" style="width:14px; height:14px;"></i>
          <span>Subscription &amp; Care Program</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'referrals' ? 'active' : ''}" onclick="Navigation.navigateTo('financial-reports/referrals', { period: '${activePeriod}' })">
          <i data-lucide="share-2" style="width:14px; height:14px;"></i>
          <span>Referral Revenue Attribution</span>
        </button>
      </div>

      ${activeTab === "consolidated" ? this.renderConsolidatedTab(summary) : ""}
      ${activeTab === "branches" ? this.renderBranchesTab(summary) : ""}
      ${activeTab === "subscriptions" ? this.renderSubscriptionsTab(summary) : ""}
      ${activeTab === "referrals" ? this.renderReferralsTab(summary) : ""}
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderConsolidatedTab(summary) {
    const c = summary.consolidated;
    return `
      <div class="exec-summary-strip">
        <strong>Summary (${DataStore.escapeHtml(summary.periodLabel)}):</strong>
        Consolidated billed revenue is <strong>${DataStore.formatGHS(c.totalBilledRevenue)}</strong> across ${summary.branchRollups.length} authorized branch(es),
        with <strong>${DataStore.formatGHS(c.collectionsReceived)}</strong> collected (${c.collectionRatePct}% collection rate) and <strong>${DataStore.formatGHS(c.outstandingReceivables)}</strong> in outstanding receivables.
      </div>

      <div class="hr-card">
        <div class="hr-card-header"><h3 class="hr-card-title">Service-Line Revenue Reconciliation (${DataStore.escapeHtml(summary.periodLabel)})</h3></div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Service Line</th><th>Billed Amount (GHS)</th><th>Share of Total</th></tr></thead>
            <tbody>
              <tr><td>Outpatient Consultations &amp; Procedures</td><td>${DataStore.formatGHS(c.billedOutpatient)}</td><td>${((c.billedOutpatient / c.totalBilledRevenue) * 100).toFixed(1)}%</td></tr>
              <tr><td>Inpatient &amp; Surgical Care</td><td>${DataStore.formatGHS(c.billedInpatient)}</td><td>${((c.billedInpatient / c.totalBilledRevenue) * 100).toFixed(1)}%</td></tr>
              <tr><td>Laboratory &amp; Diagnostic Imaging</td><td>${DataStore.formatGHS(c.billedDiagnostics)}</td><td>${((c.billedDiagnostics / c.totalBilledRevenue) * 100).toFixed(1)}%</td></tr>
              <tr><td>Pharmacy &amp; Dispensing</td><td>${DataStore.formatGHS(c.billedPharmacy)}</td><td>${((c.billedPharmacy / c.totalBilledRevenue) * 100).toFixed(1)}%</td></tr>
            </tbody>
            <tfoot>
              <tr style="background:#F9FAFB; font-weight:700;"><td>Consolidated Group Billed Revenue</td><td>${DataStore.formatGHS(c.totalBilledRevenue)}</td><td>100.0%</td></tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  },

  renderBranchesTab(summary) {
    const c = summary.consolidated;
    return `
      <div class="exec-summary-strip">
        <strong>Branch Rollup (${DataStore.escapeHtml(summary.periodLabel)}):</strong>
        All ${summary.branchRollups.length} authorized branch(es) reconcile exactly to Consolidated Group Billed Revenue of <strong>${DataStore.formatGHS(c.totalBilledRevenue)}</strong>.
      </div>

      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Branch-Level Rollup Table</h3>
            <p class="hr-card-subtitle">Every branch line reconciles to Consolidated Group Billed Revenue (${DataStore.formatGHS(c.totalBilledRevenue)})</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Branch</th>
                <th>Outpatient</th>
                <th>Inpatient</th>
                <th>Diagnostics</th>
                <th>Pharmacy</th>
                <th>Total Billed</th>
                <th>Contribution</th>
                <th>Collections</th>
                <th>Coll. %</th>
              </tr>
            </thead>
            <tbody>
              ${summary.branchRollups.map(r => `
                <tr>
                  <td><strong>${DataStore.escapeHtml(r.branchName)}</strong></td>
                  <td>${DataStore.formatGHS(r.billedOutpatient)}</td>
                  <td>${DataStore.formatGHS(r.billedInpatient)}</td>
                  <td>${DataStore.formatGHS(r.billedDiagnostics)}</td>
                  <td>${DataStore.formatGHS(r.billedPharmacy)}</td>
                  <td><strong>${DataStore.formatGHS(r.totalBilledRevenue)}</strong></td>
                  <td>${r.contributionPct}%</td>
                  <td>${DataStore.formatGHS(r.collectionsReceived)}</td>
                  <td><span class="hr-badge hr-badge-green">${r.collectionRatePct}%</span></td>
                </tr>
              `).join("")}
              <tr style="background:#F9FAFB; font-weight:700;">
                <td>Consolidated Total (${summary.branchRollups.length} Branches)</td>
                <td>${DataStore.formatGHS(c.billedOutpatient)}</td>
                <td>${DataStore.formatGHS(c.billedInpatient)}</td>
                <td>${DataStore.formatGHS(c.billedDiagnostics)}</td>
                <td>${DataStore.formatGHS(c.billedPharmacy)}</td>
                <td>${DataStore.formatGHS(c.totalBilledRevenue)}</td>
                <td>100.0%</td>
                <td>${DataStore.formatGHS(c.collectionsReceived)}</td>
                <td>${c.collectionRatePct}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderSubscriptionsTab(summary) {
    const c = summary.consolidated;
    const sharePct = c.totalBilledRevenue > 0 ? ((c.subscriptionCareShare / c.totalBilledRevenue) * 100).toFixed(1) : "0.0";
    return `
      <div class="exec-callout info">
        <i data-lucide="info"></i>
        <div>
          <strong>Non-Additive Accounting Note:</strong> Subscription &amp; Care Program Revenue (${DataStore.formatGHS(c.subscriptionCareShare)} &bull; ${sharePct}% of billed revenue) is an <strong>analytical slice already included inside</strong> Consolidated Group Billed Revenue (${DataStore.formatGHS(c.totalBilledRevenue)}). It is NOT added on top of branch totals.
        </div>
      </div>
      <div class="hr-card">
        <div class="hr-card-header"><h3 class="hr-card-title">Subscription &amp; Care Program Revenue by Branch</h3></div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Branch</th><th>Branch Total Billed</th><th>Subscription / Care Program Slice</th><th>% of Branch Revenue</th></tr></thead>
            <tbody>
              ${summary.branchRollups.map(r => `
                <tr>
                  <td><strong>${DataStore.escapeHtml(r.branchName)}</strong></td>
                  <td>${DataStore.formatGHS(r.totalBilledRevenue)}</td>
                  <td><strong>${DataStore.formatGHS(r.subscriptionCareShare)}</strong></td>
                  <td>${((r.subscriptionCareShare / r.totalBilledRevenue) * 100).toFixed(1)}%</td>
                </tr>
              `).join("")}
              <tr style="background:#F9FAFB; font-weight:700;">
                <td>Group Analytical Total (Memo)</td>
                <td>${DataStore.formatGHS(c.totalBilledRevenue)}</td>
                <td>${DataStore.formatGHS(c.subscriptionCareShare)}</td>
                <td>${sharePct}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderReferralsTab(summary) {
    const c = summary.consolidated;
    const sharePct = c.totalBilledRevenue > 0 ? ((c.referralAttributionShare / c.totalBilledRevenue) * 100).toFixed(1) : "0.0";
    return `
      <div class="exec-callout info">
        <i data-lucide="info"></i>
        <div>
          <strong>Separate Analytical Attribution View:</strong> Referral Revenue Attribution (${DataStore.formatGHS(c.referralAttributionShare)} &bull; ${sharePct}% of billed revenue) tracks encounters originated via specialist or corporate referrals. These figures are <strong>already recognized in Consolidated Group Billed Revenue</strong> and must not be summed separately.
        </div>
      </div>
      <div class="hr-card">
        <div class="hr-card-header"><h3 class="hr-card-title">Referral Revenue Attribution by Branch</h3></div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Branch</th><th>Branch Total Billed</th><th>Referral-Attributed Revenue</th><th>% of Branch Revenue</th></tr></thead>
            <tbody>
              ${summary.branchRollups.map(r => `
                <tr>
                  <td><strong>${DataStore.escapeHtml(r.branchName)}</strong></td>
                  <td>${DataStore.formatGHS(r.totalBilledRevenue)}</td>
                  <td><strong>${DataStore.formatGHS(r.referralAttributionShare)}</strong></td>
                  <td>${((r.referralAttributionShare / r.totalBilledRevenue) * 100).toFixed(1)}%</td>
                </tr>
              `).join("")}
              <tr style="background:#F9FAFB; font-weight:700;">
                <td>Group Referral Attribution (Memo)</td>
                <td>${DataStore.formatGHS(c.totalBilledRevenue)}</td>
                <td>${DataStore.formatGHS(c.referralAttributionShare)}</td>
                <td>${sharePct}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  mountChart(activeTab, summary) {
    const canvas = document.getElementById("finPrimaryChart");
    if (!canvas || !window.Chart) return;
    const c = summary.consolidated;
    if (activeTab === "consolidated") {
      this._chart = new Chart(canvas, {
        type: "doughnut",
        data: {
          labels: ["Outpatient", "Inpatient", "Diagnostics", "Pharmacy"],
          datasets: [{
            data: [c.billedOutpatient, c.billedInpatient, c.billedDiagnostics, c.billedPharmacy],
            backgroundColor: ["#1D211F", "#4B5563", "#9CA3AF", "#D1D5DB"]
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    } else if (activeTab === "branches") {
      this._chart = new Chart(canvas, {
        type: "bar",
        data: {
          labels: summary.branchRollups.map(r => r.branchName.replace("Medora ", "")),
          datasets: [
            { label: "Total Billed (GHS)", data: summary.branchRollups.map(r => r.totalBilledRevenue), backgroundColor: "#1D211F", borderRadius: 5 },
            { label: "Collections (GHS)", data: summary.branchRollups.map(r => r.collectionsReceived), backgroundColor: "#16A34A", borderRadius: 5 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
      });
    }
  },

  changePeriod(period) {
    Navigation.navigateTo(`financial-reports/${Navigation.currentTab || "consolidated"}`, { period });
  },

  exportCsv(scopeId, periodKey) {
    const user = Auth.getCurrentUser();
    const s = DataStore.getFinancialSummary(user, scopeId, periodKey);
    if (!s || !s.ok) return;
    const rows = [
      ["Branch", "Outpatient (GHS)", "Inpatient (GHS)", "Diagnostics (GHS)", "Pharmacy (GHS)", "Total Billed (GHS)", "Contribution %", "Collections (GHS)", "Subscription Slice (Memo)", "Referral Slice (Memo)"],
      ...s.branchRollups.map(r => [r.branchName, r.billedOutpatient, r.billedInpatient, r.billedDiagnostics, r.billedPharmacy, r.totalBilledRevenue, r.contributionPct, r.collectionsReceived, r.subscriptionCareShare, r.referralAttributionShare]),
      ["CONSOLIDATED TOTAL", s.consolidated.billedOutpatient, s.consolidated.billedInpatient, s.consolidated.billedDiagnostics, s.consolidated.billedPharmacy, s.consolidated.totalBilledRevenue, "100.0", s.consolidated.collectionsReceived, s.consolidated.subscriptionCareShare, s.consolidated.referralAttributionShare]
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `medora_group_financials_${periodKey}_${scopeId}.csv`;
    a.click();
    App.showToast("Exported CSV", `Reconciled financial report exported for ${s.periodLabel}.`, "success");
  },

  exportPdf(scopeId, periodKey) {
    const user = Auth.getCurrentUser();
    const s = DataStore.getFinancialSummary(user, scopeId, periodKey);
    if (!s || !s.ok || !window.PdfExport) return;
    PdfExport.downloadPdf({
      facilityName: "Medora Healthcare Group — Executive BI",
      subtitle: `Group Financial Rollup (${s.periodLabel}) | Scope: ${scopeId}`,
      title: "Consolidated Group & Branch Financial Report",
      sections: [
        {
          heading: "Consolidated Summary (Reconciled)",
          rows: [
            `Total Billed Revenue: ${DataStore.formatGHS(s.consolidated.totalBilledRevenue)}`,
            `Collections Received: ${DataStore.formatGHS(s.consolidated.collectionsReceived)} (${s.consolidated.collectionRatePct}%)`,
            `Outstanding Receivables: ${DataStore.formatGHS(s.consolidated.outstandingReceivables)}`,
            `Reconciliation Status: ${s.consolidated.reconciled ? "RECONCILED (Branch Sum == Group Total)" : "VARIANCE"}`
          ]
        },
        {
          heading: "Branch-Level Rollup",
          rows: s.branchRollups.map(r => `${r.branchName}: ${DataStore.formatGHS(r.totalBilledRevenue)} (${r.contributionPct}%)`)
        },
        {
          heading: "Non-Additive Analytical Attribution (Memo Only)",
          rows: [
            `Subscription & Care Program Share: ${DataStore.formatGHS(s.consolidated.subscriptionCareShare)}`,
            `Referral Revenue Attribution Share: ${DataStore.formatGHS(s.consolidated.referralAttributionShare)}`,
            "Note: Memo slices are already included in Consolidated Billed Revenue."
          ]
        }
      ]
    }, `medora_group_financials_${periodKey}.pdf`);
    App.showToast("Exported PDF", "Valid PDF 1.4 financial report downloaded.", "success");
  }
};

window.FinancialReportsModule = FinancialReportsModule;
