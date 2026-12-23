/**
 * AUDIT-SERVICE.JS — Centralized Append-Only Audit Logging Service (INS-P1-016)
 * Prototype browser persistence via localStorage (not tamper-proof production storage).
 */
const AuditService = {
  AUDIT_KEY: "medora_ins_audit_log",
  _seeded: false,

  getEvents(filters = {}) {
    let list = [];
    try {
      const raw = localStorage.getItem(this.AUDIT_KEY);
      if (raw) list = JSON.parse(raw);
    } catch (e) {
      list = [];
    }

    if (!Array.isArray(list) || list.length === 0) {
      list = this._buildDemoSeed();
      try {
        localStorage.setItem(this.AUDIT_KEY, JSON.stringify(list));
      } catch (e) { /* storage full */ }
    }

    return list.filter(ev => {
      if (filters.claimId && ev.claimId !== filters.claimId) return false;
      if (filters.module && filters.module !== "All" && ev.module !== filters.module) return false;
      if (filters.category && filters.category !== "All" && ev.category !== filters.category) return false;
      if (filters.outcome && filters.outcome !== "All" && ev.outcome !== filters.outcome) return false;
      if (filters.source && filters.source !== "All" && ev.source !== filters.source) return false;
      if (filters.user && filters.user !== "All" && ev.userId !== filters.user) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = `${ev.auditId} ${ev.employeeName} ${ev.userId} ${ev.claimId || ""} ${ev.entityId || ""} ${ev.transactionReference || ""} ${ev.action} ${ev.remarks || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  },

  logAuditEvent(eventData = {}) {
    try {
      const existing = this.getEvents();
      let user = { employeeId: "SYSTEM", name: "System", role: "System" };
      if (typeof SessionManager !== "undefined") {
        const s = SessionManager.getSession();
        if (s) user = s;
      }

      const now = new Date();
      const isoDate = Utils.getRelativeDateISO(0);
      const id = `AUD-2026-${String(existing.length + 1).padStart(4, "0")}`;

      const entry = {
        auditId: id,
        timestamp: now.toISOString(),
        dateISO: isoDate,
        dateTime: Utils.formatDateTime(now),
        userId: eventData.userId || user.employeeId,
        employeeName: eventData.employeeName || user.name,
        role: eventData.role || user.role,
        module: eventData.module || "Insurance Portal",
        category: eventData.category || eventData.module || "System",
        action: eventData.action || "Action Recorded",
        entityType: eventData.entityType || "Record",
        entityId: eventData.entityId || "",
        claimId: eventData.claimId || "",
        previousState: eventData.previousState || "",
        newState: eventData.newState || "",
        changedFields: eventData.changedFields || [],
        outcome: eventData.outcome || "Success",
        source: eventData.source || "User",
        correlationId: eventData.correlationId || `CORR-${Date.now()}`,
        transactionReference: eventData.transactionReference || "",
        remarks: eventData.remarks || "",
        isDemoSeed: false
      };

      existing.unshift(entry);
      localStorage.setItem(this.AUDIT_KEY, JSON.stringify(existing));
      return { ok: true, auditId: id };
    } catch (e) {
      if (typeof Utils !== "undefined") {
        Utils.showToast("Audit logging failed: unable to persist audit event.", "error");
      }
      return { ok: false, error: e.message };
    }
  },

  _buildDemoSeed() {
    const d = (off) => Utils.getRelativeDateISO(off);
    const fmt = (off, tm) => `${Utils.formatDate(d(off))}, ${tm}`;
    return [
      {
        auditId: "AUD-2026-0006", timestamp: new Date().toISOString(), dateISO: d(0), dateTime: fmt(0, "11:25 AM"),
        userId: "INS-1002", employeeName: "Arjun Mehta", role: "Insurance Officer",
        module: "Refund Processing", category: "Refund Processing", action: "Refund Requested",
        entityType: "RefundRequest", entityId: "RFD-2026-0003", claimId: "CLM-GEN-2026-0011",
        previousState: "None", newState: "Pending Approval", changedFields: ["status", "requestedAmount"],
        outcome: "Success", source: "User", correlationId: "CORR-0011", transactionReference: "PAY-IL-9003",
        remarks: "Demonstration seed: Payment correction request submitted.", isDemoSeed: true
      },
      {
        auditId: "AUD-2026-0005", timestamp: new Date().toISOString(), dateISO: d(0), dateTime: fmt(0, "10:45 AM"),
        userId: "INS-1001", employeeName: "Priya Nair", role: "Insurance Officer",
        module: "Claim Validation", category: "Claim Validation", action: "Validation Passed",
        entityType: "Claim", entityId: "CLM-GEN-2026-0002", claimId: "CLM-GEN-2026-0002",
        previousState: "Awaiting Validation", newState: "Passed", changedFields: ["validationStatus", "readyForSubmission"],
        outcome: "Success", source: "System", correlationId: "CORR-0002", transactionReference: "VAL-2026-0001",
        remarks: "Demonstration seed: Claim passed all mandatory validation checks.", isDemoSeed: true
      },
      {
        auditId: "AUD-2026-0004", timestamp: new Date().toISOString(), dateISO: d(0), dateTime: fmt(0, "09:50 AM"),
        userId: "INS-1002", employeeName: "Arjun Mehta", role: "Insurance Officer",
        module: "Audit Trail", category: "Security and Permission Events", action: "Unauthorized Access Attempt",
        entityType: "AuditRecord", entityId: "SYS-SEC-01", claimId: "",
        previousState: "Restricted", newState: "Denied", changedFields: [],
        outcome: "Denied", source: "System", correlationId: "CORR-SEC-01", transactionReference: "",
        remarks: "Demonstration seed: Restricted admin action denied by prototype role check.", isDemoSeed: true
      },
      {
        auditId: "AUD-2026-0003", timestamp: new Date().toISOString(), dateISO: d(-1), dateTime: fmt(-1, "04:30 PM"),
        userId: "INS-1001", employeeName: "Priya Nair", role: "Insurance Officer",
        module: "Payment Reconciliation", category: "Payment Reconciliation", action: "Reconciliation Completed",
        entityType: "Reconciliation", entityId: "REC-2026-0001", claimId: "CLM-GEN-2026-0009",
        previousState: "Matched", newState: "Reconciled", changedFields: ["reconciliationStatus", "reconciledAmount"],
        outcome: "Success", source: "User", correlationId: "CORR-0009", transactionReference: "PAY-SH-9001",
        remarks: "Demonstration seed: Full payment ₹1,00,000 reconciled.", isDemoSeed: true
      },
      {
        auditId: "AUD-2026-0002", timestamp: new Date().toISOString(), dateISO: d(-1), dateTime: fmt(-1, "03:05 PM"),
        userId: "INS-1001", employeeName: "Priya Nair", role: "Insurance Officer",
        module: "Claim Tracking", category: "Claim Adjudication", action: "Claim Rejected",
        entityType: "Claim", entityId: "CLM-GEN-2026-0006", claimId: "CLM-GEN-2026-0006",
        previousState: "Submitted", newState: "Rejected", changedFields: ["insurerProcessingStatus", "rejectionReason"],
        outcome: "Information", source: "Simulated Insurer", correlationId: "CORR-0006", transactionReference: "REJ-NB-401",
        remarks: "Demonstration seed: REJ-DOC-04 Missing discharge summary.", isDemoSeed: true
      },
      {
        auditId: "AUD-2026-0001", timestamp: new Date().toISOString(), dateISO: d(-1), dateTime: fmt(-1, "09:00 AM"),
        userId: "INS-9999", employeeName: "Unknown", role: "Unauthenticated",
        module: "Authentication", category: "Authentication", action: "Login Failed",
        entityType: "Session", entityId: "INS-9999", claimId: "",
        previousState: "Unauthenticated", newState: "Unauthenticated", changedFields: [],
        outcome: "Failed", source: "User", correlationId: "CORR-AUTH-01", transactionReference: "",
        remarks: "Demonstration seed: Invalid employee credentials attempt.", isDemoSeed: true
      }
    ];
  }
};
