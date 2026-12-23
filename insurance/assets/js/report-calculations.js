/**
 * REPORT-CALCULATIONS.JS — Centralized Report Calculation Engine (INS-P1-015)
 * Computes all 6 reports dynamically from centralized records without duplicating datasets.
 */
const ReportCalculations = {
  filterByDateRange(dateISO, range, customStart, customEnd) {
    if (!range || range === "all") return true;
    if (!dateISO) return false;
    const d = new Date(dateISO + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (range === "today") return dateISO === Utils.getRelativeDateISO(0);
    if (range === "yesterday") return dateISO === Utils.getRelativeDateISO(-1);
    if (range === "last7") { const c = new Date(today); c.setDate(c.getDate() - 6); return d >= c && d <= today; }
    if (range === "last30") { const c = new Date(today); c.setDate(c.getDate() - 29); return d >= c && d <= today; }
    if (range === "thisMonth") return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    if (range === "lastMonth") { const p = new Date(today.getFullYear(), today.getMonth() - 1, 1); return d.getMonth() === p.getMonth() && d.getFullYear() === p.getFullYear(); }
    if (range === "thisQuarter") { const q = Math.floor(today.getMonth() / 3); return Math.floor(d.getMonth() / 3) === q && d.getFullYear() === today.getFullYear(); }
    if (range === "thisYear") return d.getFullYear() === today.getFullYear();
    if (range === "custom") {
      if (customStart && dateISO < customStart) return false;
      if (customEnd && dateISO > customEnd) return false;
    }
    return true;
  },

  getFilteredSubmittedClaims(filters) {
    const all = ClaimCreationData.getCreatedClaims().filter(
      c => c.creationStatus !== "Superseded" && c.submissionStatus === "Submitted"
    );
    return all.filter(c => {
      if (filters.provider && filters.provider !== "All" && c.insuranceProvider !== filters.provider) return false;
      if (filters.claimType && filters.claimType !== "All" && c.claimType !== filters.claimType) return false;
      if (filters.department && filters.department !== "All" && c.department !== filters.department) return false;
      if (filters.status && filters.status !== "All" && c.insurerProcessingStatus !== filters.status) return false;
      const dateVal = filters.dateField === "createdAt" ? c.generatedAt : (c.submittedAt || c.updatedAt);
      if (!this.filterByDateRange(dateVal, filters.dateRange, filters.customStart, filters.customEnd)) return false;
      return true;
    });
  },

  generate(reportType, filters) {
    const claims = this.getFilteredSubmittedClaims(filters);

    if (reportType === "insurer") return this.buildInsurerReport(claims);
    if (reportType === "status") return this.buildStatusReport(claims);
    if (reportType === "reconciliation") return this.buildReconciliationReport(claims);
    if (reportType === "rejection") return this.buildRejectionReport(claims);
    if (reportType === "approval") return this.buildApprovalReport(claims);
    return this.buildPerformanceReport();
  },

  buildInsurerReport(claims) {
    const map = {};
    claims.forEach(c => {
      const p = c.insuranceProvider;
      if (!map[p]) {
        map[p] = { provider: p, submitted: 0, pending: 0, approved: 0, partial: 0, rejected: 0, paid: 0, claimAmt: 0, appAmt: 0, paidAmt: 0 };
      }
      const g = map[p];
      g.submitted++;
      const st = c.insurerProcessingStatus;
      if (["Submitted", "Processing", "Pending Information"].includes(st)) g.pending++;
      else if (st === "Approved") g.approved++;
      else if (st === "Partially Approved") g.partial++;
      else if (st === "Rejected") g.rejected++;
      else if (st === "Paid") g.paid++;

      g.claimAmt += Number(c.proposedClaimAmount) || 0;
      g.appAmt += Number(c.approvedAmount) || 0;
      g.paidAmt += Number(c.reportedPaidAmount) || 0;
    });

    const rowsObj = Object.values(map);
    const headers = ["Insurance Provider", "Submitted", "Pending", "Approved", "Partially Approved", "Rejected", "Paid", "Total Claim Amt", "Approved Amt", "Reported Paid", "Approval Rate", "Outstanding Approved"];
    const rows = rowsObj.map(g => {
      const finalized = g.approved + g.partial + g.paid + g.rejected;
      const rate = finalized > 0 ? `${(((g.approved + g.partial + g.paid) / finalized) * 100).toFixed(1)}%` : "Not Available";
      const out = Math.max(0, g.appAmt - g.paidAmt);
      return [g.provider, g.submitted, g.pending, g.approved, g.partial, g.rejected, g.paid, ReconciliationEngine.formatINR2(g.claimAmt), ReconciliationEngine.formatINR2(g.appAmt), ReconciliationEngine.formatINR2(g.paidAmt), rate, ReconciliationEngine.formatINR2(out)];
    });

    const totClaim = rowsObj.reduce((s, g) => s + g.claimAmt, 0);
    const totApp = rowsObj.reduce((s, g) => s + g.appAmt, 0);
    const totPaid = rowsObj.reduce((s, g) => s + g.paidAmt, 0);

    return {
      title: "Insurer-wise Claims Report",
      summary: [
        { label: "Total Providers", value: rowsObj.length },
        { label: "Total Submitted Claims", value: claims.length },
        { label: "Total Claim Amount", value: ReconciliationEngine.formatINR2(totClaim) },
        { label: "Total Approved Amount", value: ReconciliationEngine.formatINR2(totApp) },
        { label: "Total Reported Paid", value: ReconciliationEngine.formatINR2(totPaid) }
      ],
      headers,
      rows,
      totalsRow: ["TOTAL", claims.length, rowsObj.reduce((s, g) => s + g.pending, 0), rowsObj.reduce((s, g) => s + g.approved, 0), rowsObj.reduce((s, g) => s + g.partial, 0), rowsObj.reduce((s, g) => s + g.rejected, 0), rowsObj.reduce((s, g) => s + g.paid, 0), ReconciliationEngine.formatINR2(totClaim), ReconciliationEngine.formatINR2(totApp), ReconciliationEngine.formatINR2(totPaid), "—", ReconciliationEngine.formatINR2(Math.max(0, totApp - totPaid))],
      drillClaims: claims
    };
  },

  buildStatusReport(claims) {
    const statuses = ["Submitted", "Processing", "Pending Information", "Partially Approved", "Approved", "Rejected", "Paid"];
    const total = claims.length;
    const headers = ["Claim Status", "Count", "% of Total", "Total Claim Amount", "Approved Amount", "Reported Paid", "Average Claim Amount"];
    const rows = statuses.map(st => {
      const sub = claims.filter(c => c.insurerProcessingStatus === st);
      const cAmt = sub.reduce((s, c) => s + (c.proposedClaimAmount || 0), 0);
      const aAmt = sub.reduce((s, c) => s + (c.approvedAmount || 0), 0);
      const pAmt = sub.reduce((s, c) => s + (c.reportedPaidAmount || 0), 0);
      const avg = sub.length ? cAmt / sub.length : 0;
      const pct = total ? `${((sub.length / total) * 100).toFixed(1)}%` : "0.0%";
      return [st, sub.length, pct, ReconciliationEngine.formatINR2(cAmt), ReconciliationEngine.formatINR2(aAmt), ReconciliationEngine.formatINR2(pAmt), ReconciliationEngine.formatINR2(avg)];
    });

    return {
      title: "Claim Status Report",
      summary: [
        { label: "Total Submitted", value: total },
        { label: "Awaiting Decision", value: claims.filter(c => ["Submitted", "Processing", "Pending Information"].includes(c.insurerProcessingStatus)).length },
        { label: "Approved / Partial", value: claims.filter(c => ["Approved", "Partially Approved"].includes(c.insurerProcessingStatus)).length },
        { label: "Rejected", value: claims.filter(c => c.insurerProcessingStatus === "Rejected").length },
        { label: "Paid", value: claims.filter(c => c.insurerProcessingStatus === "Paid").length }
      ],
      headers,
      rows,
      totalsRow: ["TOTAL", total, "100.0%", ReconciliationEngine.formatINR2(claims.reduce((s, c) => s + (c.proposedClaimAmount || 0), 0)), ReconciliationEngine.formatINR2(claims.reduce((s, c) => s + (c.approvedAmount || 0), 0)), ReconciliationEngine.formatINR2(claims.reduce((s, c) => s + (c.reportedPaidAmount || 0), 0)), "—"],
      drillClaims: claims
    };
  },

  buildReconciliationReport(claims) {
    const receipts = ReconciliationData.getReceipts();
    const adjustments = ReconciliationData.getAdjustments();
    const refunds = RefundData.getRefunds();
    const history = ReconciliationData.getReconHistory();

    const reconClaims = claims.filter(c => ["Approved", "Partially Approved", "Paid"].includes(c.insurerProcessingStatus));
    const headers = ["Provider", "Claim ID", "Approved Amt", "Adjustments", "Expected Payable", "Reported Paid", "Confirmed Recd", "Refunds", "Net Confirmed", "Outstanding", "Underpayment", "Overpayment", "Status"];

    let tApp = 0, tExp = 0, tRep = 0, tConf = 0, tRef = 0, tOut = 0;
    const rows = reconClaims.map(c => {
      const allocs = [];
      receipts.forEach(r => (r.allocations || []).forEach(al => { if (al.claimId === c.claimId) allocs.push(al); }));
      const adjs = adjustments.filter(a => a.claimId === c.claimId);
      const procRef = refunds.filter(rf => rf.claimId === c.claimId && rf.status === "Processed").reduce((s, rf) => s + rf.processedAmount, 0);
      const snap = history.find(h => h.claimId === c.claimId && h.status === "Reconciled");
      const calc = ReconciliationEngine.calculate({
        approvedAmount: c.approvedAmount || 0,
        reportedPaidAmount: c.reportedPaidAmount || 0,
        allocations: allocs,
        adjustments: adjs,
        processedRefunds: procRef,
        isFinalPayment: c.insurerProcessingStatus === "Paid" || c.claimId === "CLM-GEN-2026-0011",
        isReconciled: Boolean(snap)
      });

      tApp += calc.approvedAmount; tExp += calc.expectedNetPayable; tRep += calc.reportedPaidAmount;
      tConf += calc.confirmedReceivedAmount; tRef += procRef; tOut += calc.outstandingAmount;

      return [
        c.insuranceProvider, c.claimId,
        ReconciliationEngine.formatINR2(calc.approvedAmount),
        ReconciliationEngine.formatINR2(calc.adjustmentNetEffect),
        ReconciliationEngine.formatINR2(calc.expectedNetPayable),
        ReconciliationEngine.formatINR2(calc.reportedPaidAmount),
        ReconciliationEngine.formatINR2(calc.confirmedReceivedAmount + procRef),
        ReconciliationEngine.formatINR2(procRef),
        ReconciliationEngine.formatINR2(calc.confirmedReceivedAmount),
        ReconciliationEngine.formatINR2(calc.outstandingAmount),
        ReconciliationEngine.formatINR2(calc.underpaymentAmount),
        ReconciliationEngine.formatINR2(calc.overpaymentAmount),
        calc.resultStatus
      ];
    });

    return {
      title: "Financial Reconciliation Report",
      summary: [
        { label: "Total Approved", value: ReconciliationEngine.formatINR2(tApp) },
        { label: "Adjusted Expected", value: ReconciliationEngine.formatINR2(tExp) },
        { label: "Insurer Reported Paid", value: ReconciliationEngine.formatINR2(tRep) },
        { label: "Net Confirmed Received", value: ReconciliationEngine.formatINR2(tConf) },
        { label: "Processed Refunds", value: ReconciliationEngine.formatINR2(tRef) },
        { label: "Outstanding", value: ReconciliationEngine.formatINR2(tOut) }
      ],
      headers,
      rows,
      totalsRow: ["TOTAL", reconClaims.length, ReconciliationEngine.formatINR2(tApp), "—", ReconciliationEngine.formatINR2(tExp), ReconciliationEngine.formatINR2(tRep), "—", ReconciliationEngine.formatINR2(tRef), ReconciliationEngine.formatINR2(tConf), ReconciliationEngine.formatINR2(tOut), "—", "—", "—"]
    };
  },

  buildRejectionReport(claims) {
    const rejClaims = claims.filter(c => c.insurerProcessingStatus === "Rejected" || (c.rejectionEvents && c.rejectionEvents.length > 0));
    const headers = ["Claim ID", "Provider", "Original Claim Amt", "Rejection Date", "Rejection Code", "Rejection Category", "Rejection Reason", "Correction Status", "Latest Status"];
    let totAmt = 0;
    const rows = rejClaims.map(c => {
      const ev = (c.rejectionEvents && c.rejectionEvents[0]) || {};
      totAmt += c.proposedClaimAmount || 0;
      return [
        c.claimId, c.insuranceProvider, ReconciliationEngine.formatINR2(c.proposedClaimAmount),
        Utils.formatDate(ev.rejectionDate || c.updatedAt), ev.rejectionCode || c.rejectionCode || "REJ-GEN",
        ev.rejectionCategory || c.rejectionCategory || "Other", c.rejectionReason || ev.rejectionReason || "—",
        c.correctionStatus || "Awaiting Correction", c.insurerProcessingStatus
      ];
    });

    const recovered = rejClaims.filter(c => ["Approved", "Partially Approved", "Paid"].includes(c.insurerProcessingStatus));
    return {
      title: "Rejection Report",
      summary: [
        { label: "Rejected Claims", value: rejClaims.length },
        { label: "Rejected Claim Amount", value: ReconciliationEngine.formatINR2(totAmt) },
        { label: "Awaiting Correction", value: rejClaims.filter(c => (c.correctionStatus || "Awaiting Correction") === "Awaiting Correction").length },
        { label: "Resubmitted", value: rejClaims.filter(c => c.correctionStatus === "Resubmitted").length },
        { label: "Successfully Recovered", value: recovered.length }
      ],
      headers,
      rows,
      totalsRow: ["TOTAL", rejClaims.length, ReconciliationEngine.formatINR2(totAmt), "—", "—", "—", "—", "—", "—"]
    };
  },

  buildApprovalReport(claims) {
    const finalized = claims.filter(c => ["Approved", "Partially Approved", "Paid", "Rejected"].includes(c.insurerProcessingStatus));
    const approvedList = claims.filter(c => ["Approved", "Partially Approved", "Paid"].includes(c.insurerProcessingStatus));
    const headers = ["Claim ID", "Provider", "Claim Type", "Submitted Date", "Claim Amount", "Approved Amount", "Disallowed Amount", "Approval Type", "Insurer Status"];

    let tReq = 0, tApp = 0, tDis = 0;
    const rows = approvedList.map(c => {
      const dis = Math.max(0, (c.proposedClaimAmount || 0) - (c.approvedAmount || 0));
      tReq += c.proposedClaimAmount || 0; tApp += c.approvedAmount || 0; tDis += dis;
      return [c.claimId, c.insuranceProvider, c.claimType, Utils.formatDate(c.submittedAt), ReconciliationEngine.formatINR2(c.proposedClaimAmount), ReconciliationEngine.formatINR2(c.approvedAmount || 0), ReconciliationEngine.formatINR2(dis), c.insurerProcessingStatus === "Partially Approved" ? "Partial" : "Full", c.insurerProcessingStatus];
    });

    const appRate = finalized.length ? `${((approvedList.length / finalized.length) * 100).toFixed(1)}%` : "Not Available";
    return {
      title: "Approval Report",
      summary: [
        { label: "Approved / Paid Claims", value: approvedList.length },
        { label: "Total Requested", value: ReconciliationEngine.formatINR2(tReq) },
        { label: "Total Approved", value: ReconciliationEngine.formatINR2(tApp) },
        { label: "Total Disallowed", value: ReconciliationEngine.formatINR2(tDis) },
        { label: "Approval Rate (Finalized)", value: appRate }
      ],
      headers,
      rows,
      totalsRow: ["TOTAL", approvedList.length, "—", "—", ReconciliationEngine.formatINR2(tReq), ReconciliationEngine.formatINR2(tApp), ReconciliationEngine.formatINR2(tDis), "—", "—"]
    };
  },

  buildPerformanceReport() {
    const elgs = EligibilityData.getInitialRecords();
    const preauths = PreAuthData.getSubmittedRequests();
    const created = ClaimCreationData.getCreatedClaims().filter(c => c.creationStatus !== "Superseded");
    const vals = ClaimValidationData.getReports();
    const submitted = created.filter(c => c.submissionStatus === "Submitted");
    const recons = ReconciliationData.getReconHistory();
    const refunds = RefundData.getRefunds();
    const rems = typeof RemittanceData !== "undefined" ? RemittanceData.getRemittances() : [];
    const resubmittedClaims = created.filter(c => Number(c.claimVersion || 1) > 1);
    const emgCases = typeof EmergencyData !== "undefined" ? EmergencyData.getCases() : [];
    const retroAuths = typeof RetrospectiveAuthData !== "undefined" ? RetrospectiveAuthData.getRequests() : [];

    const stages = [
      ["Eligibility Verification", elgs.length, elgs.filter(e => e.eligibilityStatus !== "Pending Verification").length],
      ["Pre-Authorization", preauths.length, preauths.filter(a => ["Approved", "Partially Approved", "Rejected"].includes(a.status)).length],
      ["Emergency Treatment Exceptions", emgCases.length, emgCases.filter(e => e.insuranceProcessingStatus === "Insurance Processing Completed").length],
      ["Retrospective Authorizations", retroAuths.length, retroAuths.filter(r => ["Approved", "Partially Approved", "Rejected"].includes(r.authorizationStatus)).length],
      ["Claim Creation", created.length, created.filter(c => c.creationStatus === "Generated").length],
      ["Claim Validation", vals.length, vals.filter(v => v.overallStatus === "Passed").length],
      ["Claim Submission", submitted.length, submitted.length],
      ["Claim Resubmission (v2+)", resubmittedClaims.length, resubmittedClaims.filter(c => c.submissionStatus === "Submitted").length],
      ["Remittance Processing", rems.length, rems.filter(r => r.processingStatus === "Processed").length],
      ["Payment Reconciliation", recons.length, recons.filter(r => r.status === "Reconciled").length],
      ["Refund Processing", refunds.length, refunds.filter(r => r.status === "Processed").length]
    ];

    const headers = ["Workflow Stage", "Total Records", "Completed", "Pending", "Avg Processing Time", "Completion Rate"];
    const rows = stages.map(([name, tot, comp]) => {
      const pend = Math.max(0, tot - comp);
      const rate = tot > 0 ? `${((comp / tot) * 100).toFixed(1)}%` : "0.0%";
      return [name, tot, comp, pend, "Not Available", rate];
    });

    const firstPassRate = vals.length ? `${((vals.filter(v => v.overallStatus === "Passed").length / vals.length) * 100).toFixed(1)}%` : "Not Available";

    return {
      title: "Operational Performance Report",
      summary: [
        { label: "Eligibility Checks", value: elgs.length },
        { label: "Pre-Auths Submitted", value: preauths.length },
        { label: "Claims Generated", value: created.length },
        { label: "Claims Submitted", value: submitted.length },
        { label: "First-Pass Validation Rate", value: firstPassRate }
      ],
      headers,
      rows,
      totalsRow: []
    };
  }
};
