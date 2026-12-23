/**
 * CORE-P1-016 — DATA WAREHOUSE MANAGEMENT ENGINE
 * Priority: High | Dependencies: CORE-1 (FHIR) & CORE-6 (Audit)
 *
 * Powers the "Data Management" module with 5 internal tabs:
 *  1. Data Overview (Bronze / Silver / Gold)
 *  2. Data Processing
 *  3. Data Quality
 *  4. Data History
 *  5. Report Connections
 *
 * Warehouse operators never directly edit original clinical records;
 * corrections are routed back to the source portal.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_warehouse_v1";

  const DEFAULT_DATA = {
    lastSuccessfulSync: "2026-12-21T09:15:00Z",
    layers: [
      {
        id: "bronze",
        label: "Collected Data (Bronze)",
        description: "Original information received from approved Medora portals.",
        sourcePortal: "Doctor, Nurse, Laboratory, Pharmacy",
        lastReceived: "2026-12-21 09:15",
        recordsReceived: 1420,
        status: "Completed"
      },
      {
        id: "silver",
        label: "Verified Data (Silver)",
        description: "Validated, standardized formats with duplicate & missing-field checks.",
        sourcePortal: "Collected Data (Bronze)",
        lastReceived: "2026-12-21 09:18",
        recordsReceived: 1396,
        status: "Completed"
      },
      {
        id: "gold",
        label: "Reporting Data (Gold)",
        description: "Approved reporting datasets for BI, finance, operations & population health.",
        sourcePortal: "Verified Data (Silver)",
        lastReceived: "2026-12-21 09:22",
        recordsReceived: 1390,
        status: "Completed"
      }
    ],
    processes: [
      {
        id: "PRC-301",
        sourcePortal: "Nurse Portal",
        destinationLayer: "Collected Data (Bronze)",
        startedAt: "2026-12-21 09:10",
        completedAt: "2026-12-21 09:12",
        recordsProcessed: 412,
        failedRecords: 0,
        status: "Completed",
        progress: 100,
        errorNote: ""
      },
      {
        id: "PRC-302",
        sourcePortal: "Laboratory Portal",
        destinationLayer: "Verified Data (Silver)",
        startedAt: "2026-12-21 09:14",
        completedAt: "2026-12-21 09:17",
        recordsProcessed: 268,
        failedRecords: 4,
        status: "Partially Completed",
        progress: 98,
        errorNote: "4 records missing unit codes; routed to Data Quality."
      },
      {
        id: "PRC-303",
        sourcePortal: "Billing & Revenue Engine",
        destinationLayer: "Reporting Data (Gold)",
        startedAt: "2026-12-21 09:20",
        completedAt: "—",
        recordsProcessed: 0,
        failedRecords: 12,
        status: "Failed",
        progress: 25,
        errorNote: "Schema version mismatch waiting for source portal update."
      }
    ],
    qualityIssues: [
      {
        id: "DQ-401",
        source: "Laboratory Portal",
        issueType: "Missing information",
        detectedDate: "2026-12-21",
        affectedRecords: 4,
        assignedTeam: "Laboratory Admin",
        status: "Open",
        note: "Correction routed to Laboratory Portal (read-only in warehouse)."
      },
      {
        id: "DQ-402",
        source: "Patient Registration",
        issueType: "Duplicate records",
        detectedDate: "2026-12-21",
        affectedRecords: 2,
        assignedTeam: "Identity Steward",
        status: "Assigned for Review",
        note: "Linked to CORE-P1-005 duplicate review queue."
      },
      {
        id: "DQ-403",
        source: "Pharmacy Portal",
        issueType: "Invalid formats",
        detectedDate: "2026-12-20",
        affectedRecords: 1,
        assignedTeam: "Pharmacy Team",
        status: "Resolved",
        note: "Source portal updated dosage unit formatting."
      }
    ],
    history: [
      { id: "WH-901", timestamp: "2026-12-21 09:22", source: "Verified Data (Silver)", layer: "Gold", action: "Reporting refresh completed", status: "Completed", operator: "Pipeline Service" },
      { id: "WH-902", timestamp: "2026-12-21 09:17", source: "Laboratory Portal", layer: "Silver", action: "Validation flagged 4 records", status: "Partially Completed", operator: "Quality Validator" },
      { id: "WH-903", timestamp: "2026-12-21 09:12", source: "Nurse Portal", layer: "Bronze", action: "Batch collection finished", status: "Completed", operator: "Pipeline Service" },
      { id: "WH-904", timestamp: "2026-12-20 18:00", source: "Executive BI", layer: "Gold", action: "Scheduled delivery completed", status: "Completed", operator: "Scheduler" }
    ],
    reportConnections: [
      { destination: "Executive BI Dashboard", dataSource: "Reporting Data (Gold)", lastUpdate: "2026-12-21 09:22", nextUpdate: "2026-12-21 10:00", status: "Connected" },
      { destination: "Medical Director Reports", dataSource: "Reporting Data (Gold)", lastUpdate: "2026-12-21 09:22", nextUpdate: "2026-12-21 10:00", status: "Connected" },
      { destination: "Financial Reports", dataSource: "Reporting Data (Gold)", lastUpdate: "2026-12-20 23:55", nextUpdate: "Pending retry", status: "Delayed" },
      { destination: "Laboratory Reports", dataSource: "Verified Data (Silver)", lastUpdate: "2026-12-21 09:17", nextUpdate: "2026-12-21 10:15", status: "Connected" },
      { destination: "Pharmacy Reports", dataSource: "Verified Data (Silver)", lastUpdate: "2026-12-21 09:15", nextUpdate: "2026-12-21 10:15", status: "Connected" },
      { destination: "HR Reports", dataSource: "Reporting Data (Gold)", lastUpdate: "2026-12-21 08:00", nextUpdate: "2026-12-22 08:00", status: "Connected" },
      { destination: "Population Health Reports", dataSource: "Reporting Data (Gold)", lastUpdate: "2026-12-21 06:00", nextUpdate: "2026-12-22 06:00", status: "Connected" },
      { destination: "Regulatory Reports", dataSource: "Reporting Data (Gold)", lastUpdate: "2026-12-21 07:00", nextUpdate: "2026-12-22 07:00", status: "Connected" },
      { destination: "Anonymized AI Pipeline", dataSource: "Silver → CORE-P1-012 Anonymizer", lastUpdate: "Phase 1 Idle", nextUpdate: "Awaiting CORE-16", status: "Unavailable" }
    ]
  };

  const WarehouseEngine = {
    _data: null,
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._data = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_DATA));
      } catch (e) {
        this._data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    getOverview() {
      this.init();
      return {
        offline: this._isOffline(),
        lastSuccessfulSync: this._data.lastSuccessfulSync,
        layers: this._data.layers.slice()
      };
    },

    getProcesses() {
      this.init();
      return this._data.processes.slice();
    },

    retryProcess(processId) {
      this.init();
      if (this._isOffline()) {
        return { ok: false, message: "Cannot retry processing while offline." };
      }
      const p = this._data.processes.find(x => x.id === processId);
      if (!p) return { ok: false, message: "Process not found." };
      p.status = "Completed";
      p.failedRecords = 0;
      p.progress = 100;
      p.completedAt = new Date().toISOString().slice(0, 16).replace("T", " ");
      p.errorNote = "";
      this._data.history.unshift({
        id: "WH-" + (901 + this._data.history.length),
        timestamp: p.completedAt,
        source: p.sourcePortal,
        layer: p.destinationLayer.includes("Gold") ? "Gold" : (p.destinationLayer.includes("Silver") ? "Silver" : "Bronze"),
        action: `Retried process ${p.id} successfully`,
        status: "Completed",
        operator: (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized Operator"
      });
      this._save();
      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-016 Data Warehouse",
          activityType: "Data Processing",
          action: "Failed Process Retried",
          recordRef: p.id,
          details: `Retried ${p.sourcePortal} → ${p.destinationLayer}.`
        });
      }
      return { ok: true, process: p };
    },

    getQualityIssues() {
      this.init();
      return this._data.qualityIssues.slice();
    },

    updateIssueStatus(issueId, status) {
      this.init();
      if (this._isOffline()) return { ok: false, message: "Online connection required." };
      const issue = this._data.qualityIssues.find(q => q.id === issueId);
      if (!issue) return { ok: false, message: "Issue not found." };
      issue.status = status;
      this._save();
      return { ok: true, issue };
    },

    getHistory(filters = {}) {
      this.init();
      const q = String(filters.search || "").trim().toLowerCase();
      return this._data.history.filter(h => {
        if (q && !`${h.id} ${h.source} ${h.action} ${h.operator}`.toLowerCase().includes(q)) return false;
        if (filters.layer && filters.layer !== "all" && h.layer !== filters.layer) return false;
        if (filters.status && filters.status !== "all" && h.status !== filters.status) return false;
        return true;
      });
    },

    getReportConnections() {
      this.init();
      const offline = this._isOffline();
      return this._data.reportConnections.map(r => Object.assign({}, r, {
        effectiveStatus: offline ? "Unavailable" : r.status
      }));
    }
  };

  global.CoreWarehouseEngine = WarehouseEngine;
})(window);
