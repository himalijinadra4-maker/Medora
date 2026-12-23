/**
 * DATA.JS — Shared DataStore & Authoritative Business Logic
 * Medora Executive – Group Owner (BI Command Centre)
 * Storage Namespace: medora_executive_datastore_v1
 *
 * NOTE: Prototype client-side storage only. Fictional demonstration data;
 * when a live Medora backend/IdP is connected, server-side authorization
 * and live telemetry endpoints replace these local structures.
 */

const DataStore = {
  STORAGE_KEY: "medora_executive_datastore_v1",
  SMALL_COHORT_THRESHOLD: 5,
  _cache: null,

  escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  formatGHS(amount) {
    const num = Number(amount || 0);
    return `GHS ${num.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  },

  formatCompactGHS(amount) {
    const num = Number(amount || 0);
    if (Math.abs(num) >= 1000000) return `GHS ${(num / 1000000).toFixed(2)}M`;
    if (Math.abs(num) >= 1000) return `GHS ${(num / 1000).toFixed(1)}K`;
    return this.formatGHS(num);
  },

  nowIso() {
    return new Date().toISOString();
  },

  formatDateTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
    } catch (e) {
      return String(iso);
    }
  },

  uid(prefix) {
    return `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
  },

  getDefaultData() {
    const now = Date.now();
    const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
    const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

    return {
      meta: {
        portal: "Medora Executive – Group Owner (BI Command Centre)",
        groupName: "Medora Healthcare Group",
        version: "1.0.0-phase1",
        currency: "GHS",
        activeScope: "GROUP",
        activePeriod: "mtd",
        simulatedNotice: "Prototype local storage — fictional demonstration data only."
      },

      accounts: [
        {
          id: "EXEC-001",
          username: "kwesi.mensah",
          name: "Dr. Kwesi Mensah-Bonsu",
          role: "Executive – Group Owner",
          roleShort: "Group Owner",
          tier: 3,
          tierLabel: "Tier 3: Executive – Group Owner",
          email: "k.mensah-bonsu@medora-group.demo",
          avatarInitials: "KM",
          authorizedScopes: ["GROUP", "BR-ACC", "BR-TEM", "BR-KUM", "BR-TAK"],
          defaultRoute: "command-centre",
          allowedPages: ["command-centre", "alerts", "employer-health", "financial-reports", "settings", "help-support", "help"],
          canConfigureAlertRules: true,
          canConfigureEmployerHealth: true,
          canManageEmployerAccess: true,
          employerOrgIds: ["EMP-ORG-01", "EMP-ORG-02", "EMP-ORG-03"],
          mfaRequired: true,
          demoPass: "Medora@Exec1",
          demoOtp: "518294"
        },
        {
          id: "EXEC-002",
          username: "nana.boateng",
          name: "Nana Akua Boateng",
          role: "Regional Branch Director (Coastal South)",
          roleShort: "Branch Director",
          tier: 2,
          tierLabel: "Tier 2: Regional / Facility Director",
          email: "n.boateng@medora-group.demo",
          avatarInitials: "NB",
          authorizedScopes: ["BR-ACC", "BR-TEM"],
          defaultRoute: "command-centre",
          allowedPages: ["command-centre", "alerts", "financial-reports", "settings", "help-support", "help"],
          canConfigureAlertRules: false,
          canConfigureEmployerHealth: false,
          canManageEmployerAccess: false,
          employerOrgIds: [],
          mfaRequired: true,
          demoPass: "Medora@Exec2",
          demoOtp: "640182"
        },
        {
          id: "EMP-HR-001",
          username: "selina.osei",
          name: "Selina Osei-Tutu",
          role: "Employer Health Coordinator",
          roleShort: "Employer Partner",
          tier: 1,
          tierLabel: "Tier 1: Employer Tenant (Apex Mining Corp)",
          email: "s.osei-tutu@apexmining.demo",
          avatarInitials: "SO",
          authorizedScopes: ["EMP-ORG-01"],
          defaultRoute: "employer-health",
          allowedPages: ["employer-health", "settings", "help-support", "help"],
          canConfigureAlertRules: false,
          canConfigureEmployerHealth: true,
          canManageEmployerAccess: false,
          employerOrgIds: ["EMP-ORG-01"],
          mfaRequired: true,
          demoPass: "Medora@Emp1",
          demoOtp: "392041"
        }
      ],

      branches: [
        { id: "BR-ACC", name: "Medora Accra Central", region: "Greater Accra", beds: 240, type: "Flagship Tertiary" },
        { id: "BR-TEM", name: "Medora Tema Annex", region: "Greater Accra", beds: 95, type: "Specialist & Occupational" },
        { id: "BR-KUM", name: "Medora Kumasi Regional", region: "Ashanti", beds: 160, type: "Regional Referral" },
        { id: "BR-TAK", name: "Medora Takoradi Coastal", region: "Western", beds: 75, type: "Industrial & Outpatient" }
      ],

      freshness: {
        standardFeed: {
          label: "Standard BI Indicators",
          cadenceMinutes: 240,
          lastUpdatedIso: minsAgo(42),
          status: "fresh", // fresh | stale | failed
          lastError: ""
        },
        criticalFeed: {
          label: "Critical Operational Indicators",
          cadenceMinutes: 15,
          lastUpdatedIso: minsAgo(4),
          status: "fresh", // fresh | stale | failed
          lastError: ""
        },
        uiStateOverride: "normal" // normal | loading | empty | partial | error
      },

      // Branch-level operational telemetry for the 8 BI domains (Yesterday + Current Period)
      branchTelemetry: {
        "BR-ACC": {
          yesterdayRevenue: 184200,
          yesterdayPatients: 612,
          occupancyPct: 86,
          edWaitMins: 18,
          opdThroughput: 428,
          pharmacyDispensed: 540,
          pharmacyFillRatePct: 96.4,
          pharmacyStockExceptions: 2,
          labOrders: 390,
          labAvgTatMins: 46,
          labBacklog: 14,
          imagingOrders: 118,
          imagingBacklog: 5,
          staffCoveragePct: 94,
          staffShortages: 3,
          supplyAvailabilityPct: 95.2,
          procurementExceptions: 1,
          popHealthEnrolled: 2450,
          popHealthTargetMetPct: 82,
          compliancePending: 2,
          complianceOverdue: 0
        },
        "BR-TEM": {
          yesterdayRevenue: 76500,
          yesterdayPatients: 245,
          occupancyPct: 74,
          edWaitMins: 14,
          opdThroughput: 196,
          pharmacyDispensed: 215,
          pharmacyFillRatePct: 97.8,
          pharmacyStockExceptions: 1,
          labOrders: 164,
          labAvgTatMins: 38,
          labBacklog: 4,
          imagingOrders: 48,
          imagingBacklog: 2,
          staffCoveragePct: 96,
          staffShortages: 1,
          supplyAvailabilityPct: 97.0,
          procurementExceptions: 0,
          popHealthEnrolled: 1180,
          popHealthTargetMetPct: 85,
          compliancePending: 1,
          complianceOverdue: 0
        },
        "BR-KUM": {
          yesterdayRevenue: 121800,
          yesterdayPatients: 418,
          occupancyPct: 91,
          edWaitMins: 27,
          opdThroughput: 304,
          pharmacyDispensed: 382,
          pharmacyFillRatePct: 93.1,
          pharmacyStockExceptions: 4,
          labOrders: 275,
          labAvgTatMins: 58,
          labBacklog: 22,
          imagingOrders: 84,
          imagingBacklog: 9,
          staffCoveragePct: 87,
          staffShortages: 6,
          supplyAvailabilityPct: 89.5,
          procurementExceptions: 3,
          popHealthEnrolled: 1890,
          popHealthTargetMetPct: 76,
          compliancePending: 3,
          complianceOverdue: 1
        },
        "BR-TAK": {
          yesterdayRevenue: 58900,
          yesterdayPatients: 194,
          occupancyPct: 68,
          edWaitMins: 12,
          opdThroughput: 168,
          pharmacyDispensed: 175,
          pharmacyFillRatePct: 95.6,
          pharmacyStockExceptions: 1,
          labOrders: 132,
          labAvgTatMins: 41,
          labBacklog: 6,
          imagingOrders: 39,
          imagingBacklog: 1,
          staffCoveragePct: 92,
          staffShortages: 2,
          supplyAvailabilityPct: 94.1,
          procurementExceptions: 1,
          popHealthEnrolled: 920,
          popHealthTargetMetPct: 79,
          compliancePending: 1,
          complianceOverdue: 0
        }
      },

      complianceActions: [
        { id: "CMP-101", title: "HeFRA Annual Facility Fire & Safety Renewal", branchId: "BR-KUM", owner: "Regional Ops Lead", dueDate: "2026-12-14", status: "Overdue", severity: "High" },
        { id: "CMP-102", title: "Cold-Chain Calibration Certificate Q4 Sign-Off", branchId: "BR-ACC", owner: "Chief Pharmacist", dueDate: "2026-12-18", status: "Pending", severity: "Medium" },
        { id: "CMP-103", title: "Data Protection Commission Employer-Portal DPIA Review", branchId: "BR-ACC", owner: "Privacy Officer", dueDate: "2026-12-22", status: "Pending", severity: "Medium" },
        { id: "CMP-104", title: "Radiation Shielding Dosimetry Audit", branchId: "BR-TEM", owner: "Imaging Lead", dueDate: "2026-12-20", status: "Pending", severity: "Low" },
        { id: "CMP-105", title: "Occupational Health Spirometry QA Log", branchId: "BR-TAK", owner: "Occ Health Nurse", dueDate: "2026-12-28", status: "Pending", severity: "Low" }
      ],

      // EXECU-P1-003: Non-Clinical Operational Alerts with Tiered Visibility
      operationalAlerts: [
        {
          id: "ALT-9001",
          title: "Cold-Chain Pharmacy Vaccine Refrigerator Temp Excursion (+9.4°C)",
          category: "Pharmacy Infrastructure",
          scopeType: "Branch",
          branchId: "BR-KUM",
          department: "Central Pharmacy Store",
          severity: "Urgent",
          status: "Open", // Open | Acknowledged | Escalated | Resolved
          minVisibleTier: 3,
          escalatedToTiers: [3],
          createdAt: minsAgo(18),
          summary: "Primary cold-chain sensor exceeded +8.0°C threshold for 11 minutes; backup unit engaged.",
          policyRuleId: "RULE-01",
          escalationHistory: [
            { timestamp: minsAgo(18), actor: "Telemetry Engine (RULE-01)", action: "Triggered Urgent Alert", fromTier: 1, toTier: 1, note: "Temperature +9.4°C > +8.0°C SLA." },
            { timestamp: minsAgo(11), actor: "Auto-Escalation Policy", action: "Escalated to Tier 3 (Group Owner)", fromTier: 1, toTier: 3, note: "Cold-chain excursion >10 mins auto-routes to Group Owner." }
          ]
        },
        {
          id: "ALT-9002",
          title: "Night-Shift ICU & ED Nursing Roster Gap (6 FTE Shortfall)",
          category: "Workforce Operations",
          scopeType: "Branch",
          branchId: "BR-KUM",
          department: "Nursing & Staffing",
          severity: "High",
          status: "Acknowledged",
          minVisibleTier: 2,
          escalatedToTiers: [2, 3],
          createdAt: hoursAgo(2),
          summary: "Kumasi Regional night shift staffing coverage dropped to 87% against 92% minimum threshold.",
          policyRuleId: "RULE-02",
          escalationHistory: [
            { timestamp: hoursAgo(2), actor: "HR Roster Engine (RULE-02)", action: "Triggered High Alert", fromTier: 2, toTier: 2, note: "Coverage 87% < 92% policy floor." },
            { timestamp: hoursAgo(1.2), actor: "Kumasi Ops Manager", action: "Escalated to Tier 3 (Group Owner)", fromTier: 2, toTier: 3, note: "Requested cross-branch agency float authorization." },
            { timestamp: minsAgo(35), actor: "Dr. Kwesi Mensah-Bonsu", action: "Acknowledged", fromTier: 3, toTier: 3, note: "Float pool approval in progress." }
          ]
        },
        {
          id: "ALT-9003",
          title: "OPD Registration Kiosk #2 Thermal Printer Offline",
          category: "Facility & IT Ops",
          scopeType: "Department/Service",
          branchId: "BR-ACC",
          department: "Outpatient Reception",
          severity: "Medium",
          status: "Open",
          minVisibleTier: 1, // Hidden from Tier 2 & Tier 3 until escalated!
          escalatedToTiers: [],
          createdAt: minsAgo(25),
          summary: "Thermal queue ticket printer offline; patients redirected to Kiosk #1.",
          policyRuleId: "RULE-03",
          escalationHistory: [
            { timestamp: minsAgo(25), actor: "IT Helpdesk Monitor (RULE-03)", action: "Triggered Tier 1 Branch Alert", fromTier: 1, toTier: 1, note: "Scoped to Tier 1 Branch IT Desk only." }
          ]
        },
        {
          id: "ALT-9004",
          title: "NHIS & Private Insurer Batch Claim Settlement Gateway Delay",
          category: "Revenue Cycle Ops",
          scopeType: "Group",
          branchId: "GROUP",
          department: "Group Billing & Claims",
          severity: "High",
          status: "Open",
          minVisibleTier: 3,
          escalatedToTiers: [3],
          createdAt: hoursAgo(1),
          summary: "Automated EDI clearinghouse latency > 45 mins; 142 claims queued for retry.",
          policyRuleId: "RULE-04",
          escalationHistory: [
            { timestamp: hoursAgo(1), actor: "Billing Gateway Monitor (RULE-04)", action: "Triggered Group Alert", fromTier: 3, toTier: 3, note: "Group-level clearinghouse SLA breach." }
          ]
        },
        {
          id: "ALT-9005",
          title: "Main Generator Automatic Transfer Switch Weekly Test Passed",
          category: "Utilities & Power",
          scopeType: "Branch",
          branchId: "BR-TEM",
          department: "Facilities Engineering",
          severity: "Low",
          status: "Resolved",
          minVisibleTier: 2,
          escalatedToTiers: [2],
          createdAt: hoursAgo(5),
          summary: "Scheduled backup power failover completed in 4.2 seconds with zero ward interruption.",
          policyRuleId: "RULE-05",
          escalationHistory: [
            { timestamp: hoursAgo(5), actor: "Facilities Telemetry", action: "Alert Opened", fromTier: 2, toTier: 2, note: "Scheduled test window." },
            { timestamp: hoursAgo(4.5), actor: "Nana Akua Boateng", action: "Resolved", fromTier: 2, toTier: 2, note: "Verified normal power restoration." }
          ]
        }
      ],

      alertRules: [
        {
          id: "RULE-01",
          name: "Cold-Chain Excursion Auto-Escalation",
          trigger: "Pharmacy cold-chain temp > 8.0°C or < 2.0°C for > 10 mins",
          severity: "Urgent",
          scope: "Branch",
          routingDestination: "Tier 1 -> Auto-Escalate Tier 3",
          escalationCondition: "Unresolved > 10 minutes",
          enabled: true,
          isDemoPolicy: true
        },
        {
          id: "RULE-02",
          name: "Shift Staffing Coverage Floor Breach",
          trigger: "Rostered clinical coverage < 90% within 4h of shift start",
          severity: "High",
          scope: "Branch",
          routingDestination: "Tier 2 (Regional Director)",
          escalationCondition: "Manual or unacknowledged > 30 mins -> Tier 3",
          enabled: true,
          isDemoPolicy: true
        },
        {
          id: "RULE-03",
          name: "OPD Hardware / Kiosk Peripheral Fault",
          trigger: "Non-critical kiosk or printer offline > 15 mins",
          severity: "Medium",
          scope: "Department/Service",
          routingDestination: "Tier 1 (Branch IT Desk)",
          escalationCondition: "Multi-kiosk outage > 60 mins -> Tier 2",
          enabled: true,
          isDemoPolicy: true
        },
        {
          id: "RULE-04",
          name: "Group EDI Claims Clearinghouse Latency",
          trigger: "Batch claim settlement queue > 100 claims or latency > 30 mins",
          severity: "High",
          scope: "Group",
          routingDestination: "Tier 3 (Group Owner)",
          escalationCondition: "Immediate Group Owner visibility",
          enabled: true,
          isDemoPolicy: true
        }
      ],

      // EXECU-P1-004: Employer Health Platform (Strict Anonymization + Small-Cohort Suppression)
      employerOrgs: [
        {
          id: "EMP-ORG-01",
          name: "Apex Mining Corp",
          industry: "Extractive & Industrial",
          contractStatus: "Active",
          enrolledEmployees: 420,
          participationRatePct: 88.6,
          fitForDutyPct: 94.2,
          restrictedDutyPct: 4.5,
          pendingClearancePct: 1.3,
          wellnessUptakePct: 76.0,
          // Strictly anonymized aggregate cohorts only (no names, IDs, or individual records)
          cohorts: [
            { cohortName: "Underground Operations", headcount: 185, fitPct: 92.4, hypertensionRiskPct: 14.1, respiratoryClearPct: 95.1, participationPct: 91.2 },
            { cohortName: "Surface Processing Plant", headcount: 142, fitPct: 95.8, hypertensionRiskPct: 11.3, respiratoryClearPct: 97.2, participationPct: 87.3 },
            { cohortName: "Logistics & Heavy Fleet", headcount: 89, fitPct: 95.5, hypertensionRiskPct: 12.4, respiratoryClearPct: 96.6, participationPct: 85.4 },
            { cohortName: "Executive Safety Unit", headcount: 4, fitPct: 100.0, hypertensionRiskPct: 0, respiratoryClearPct: 100.0, participationPct: 100.0 } // < 5 -> SUPPRESSED!
          ],
          trendMonths: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
          trendParticipation: [78, 81, 83, 85, 87, 88.6],
          trendFitForDuty: [91, 92, 92.5, 93.4, 93.8, 94.2],
          newHireConfig: {
            packageName: "Industrial & Mining Pre-Employment Panel",
            requiredPanels: ["Audiometry", "Spirometry", "Chest X-Ray", "Cardiovascular & BP", "Vision & Color"],
            validityDays: 90,
            autoHoldOnAbnormal: true,
            updatedAt: "2026-11-28 10:15 UTC",
            updatedBy: "Dr. Kwesi Mensah-Bonsu"
          },
          periodicConfig: {
            frequency: "Semi-Annual (Every 6 Months)",
            hazardFocus: "Silica Dust, Noise >85dB, Heat Stress",
            reminderLeadDays: 21,
            gracePeriodDays: 14,
            autoEscalateToHrAggregate: true,
            updatedAt: "2026-11-30 14:20 UTC",
            updatedBy: "Selina Osei-Tutu"
          }
        },
        {
          id: "EMP-ORG-02",
          name: "Ghana Ports Authority",
          industry: "Maritime & Port Logistics",
          contractStatus: "Active",
          enrolledEmployees: 310,
          participationRatePct: 82.3,
          fitForDutyPct: 91.8,
          restrictedDutyPct: 6.1,
          pendingClearancePct: 2.1,
          wellnessUptakePct: 71.5,
          cohorts: [
            { cohortName: "Marine Terminal Ops", headcount: 190, fitPct: 91.1, hypertensionRiskPct: 16.3, respiratoryClearPct: 94.7, participationPct: 84.2 },
            { cohortName: "Customs & Gate Control", headcount: 117, fitPct: 93.2, hypertensionRiskPct: 13.7, respiratoryClearPct: 96.6, participationPct: 79.5 },
            { cohortName: "Diving & Hazmat Response", headcount: 3, fitPct: 100.0, hypertensionRiskPct: 0, respiratoryClearPct: 100.0, participationPct: 100.0 } // < 5 -> SUPPRESSED!
          ],
          trendMonths: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
          trendParticipation: [74, 76, 78, 79, 81, 82.3],
          trendFitForDuty: [89, 90, 90.4, 91.0, 91.5, 91.8],
          newHireConfig: {
            packageName: "Maritime & Crane Operator Medical",
            requiredPanels: ["Vision & Depth Perception", "ECG Stress Screen", "Audiometry", "Drug & Alcohol Screen"],
            validityDays: 60,
            autoHoldOnAbnormal: true,
            updatedAt: "2026-11-15 09:00 UTC",
            updatedBy: "Dr. Kwesi Mensah-Bonsu"
          },
          periodicConfig: {
            frequency: "Annual (Every 12 Months)",
            hazardFocus: "Shift Fatigue, Crane Ergonomics, Marine Exposure",
            reminderLeadDays: 30,
            gracePeriodDays: 14,
            autoEscalateToHrAggregate: true,
            updatedAt: "2026-11-15 09:05 UTC",
            updatedBy: "Dr. Kwesi Mensah-Bonsu"
          }
        },
        {
          id: "EMP-ORG-03",
          name: "WestCoast Logistics",
          industry: "Cold-Chain & Freight",
          contractStatus: "Active",
          enrolledEmployees: 145,
          participationRatePct: 79.3,
          fitForDutyPct: 95.1,
          restrictedDutyPct: 3.4,
          pendingClearancePct: 1.5,
          wellnessUptakePct: 68.0,
          cohorts: [
            { cohortName: "Long-Haul Drivers", headcount: 92, fitPct: 94.6, hypertensionRiskPct: 15.2, respiratoryClearPct: 97.8, participationPct: 80.4 },
            { cohortName: "Warehouse & Cold Storage", headcount: 53, fitPct: 96.2, hypertensionRiskPct: 9.4, respiratoryClearPct: 94.3, participationPct: 77.4 }
          ],
          trendMonths: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
          trendParticipation: [70, 72, 74, 76, 78, 79.3],
          trendFitForDuty: [93, 93.5, 94, 94.2, 94.8, 95.1],
          newHireConfig: {
            packageName: "Commercial Driver Fitness Panel",
            requiredPanels: ["Vision & Night Acuity", "Blood Pressure & Glucose", "Sleep Apnea Screen"],
            validityDays: 90,
            autoHoldOnAbnormal: true,
            updatedAt: "2026-10-20 11:30 UTC",
            updatedBy: "Dr. Kwesi Mensah-Bonsu"
          },
          periodicConfig: {
            frequency: "Annual (Every 12 Months)",
            hazardFocus: "Driver Fatigue, Cold-Room Exposure",
            reminderLeadDays: 14,
            gracePeriodDays: 10,
            autoEscalateToHrAggregate: false,
            updatedAt: "2026-10-20 11:35 UTC",
            updatedBy: "Dr. Kwesi Mensah-Bonsu"
          }
        }
      ],

      employerPortalUsers: [
        { id: "EPU-01", employerOrgId: "EMP-ORG-01", displayName: "Selina Osei-Tutu", role: "Employer Health Coordinator", accessScope: "Aggregate Dashboard + Periodic Config", status: "Active", lastLogin: "2026-12-09 07:45 UTC" },
        { id: "EPU-02", employerOrgId: "EMP-ORG-01", displayName: "Kofi Mensah-Armah", role: "Safety & Compliance Viewer", accessScope: "Aggregate Dashboard (Read-Only)", status: "Active", lastLogin: "2026-12-08 16:10 UTC" },
        { id: "EPU-03", employerOrgId: "EMP-ORG-02", displayName: "Abena Darko-Appiah", role: "Port Health Liaison", accessScope: "Aggregate Dashboard + Config", status: "Active", lastLogin: "2026-12-07 11:20 UTC" },
        { id: "EPU-04", employerOrgId: "EMP-ORG-03", displayName: "Yaw Boadu", role: "Fleet Wellness Admin", accessScope: "Aggregate Dashboard (Read-Only)", status: "Suspended", lastLogin: "2026-11-19 09:05 UTC" }
      ],

      // EXECU-P1-005: Group Financial Reports (Reconciled Billed Revenue + Non-Additive Analytical Attribution)
      financialPeriods: {
        yesterday: {
          label: "Yesterday (08 Dec 2026)",
          branches: {
            "BR-ACC": { billedOutpatient: 68200, billedInpatient: 64500, billedDiagnostics: 29800, billedPharmacy: 21700, collectionsReceived: 169400, outstandingReceivables: 14800, subscriptionCareShare: 24200, referralAttributionShare: 31500 },
            "BR-TEM": { billedOutpatient: 31400, billedInpatient: 21200, billedDiagnostics: 13800, billedPharmacy: 10100, collectionsReceived: 71900, outstandingReceivables: 4600, subscriptionCareShare: 14800, referralAttributionShare: 11200 },
            "BR-KUM": { billedOutpatient: 42600, billedInpatient: 44800, billedDiagnostics: 20100, billedPharmacy: 14300, collectionsReceived: 108400, outstandingReceivables: 13400, subscriptionCareShare: 13500, referralAttributionShare: 19400 },
            "BR-TAK": { billedOutpatient: 25100, billedInpatient: 14900, billedDiagnostics: 10600, billedPharmacy: 8300, collectionsReceived: 54700, outstandingReceivables: 4200, subscriptionCareShare: 9600, referralAttributionShare: 8900 }
          }
        },
        mtd: {
          label: "Month-to-Date (01–09 Dec 2026)",
          branches: {
            "BR-ACC": { billedOutpatient: 548000, billedInpatient: 512000, billedDiagnostics: 236000, billedPharmacy: 174000, collectionsReceived: 1352400, outstandingReceivables: 117600, subscriptionCareShare: 194000, referralAttributionShare: 248000 },
            "BR-TEM": { billedOutpatient: 251000, billedInpatient: 169000, billedDiagnostics: 110000, billedPharmacy: 82000, collectionsReceived: 575280, outstandingReceivables: 36720, subscriptionCareShare: 118500, referralAttributionShare: 89600 },
            "BR-KUM": { billedOutpatient: 341000, billedInpatient: 358000, billedDiagnostics: 161000, billedPharmacy: 114000, collectionsReceived: 866860, outstandingReceivables: 107140, subscriptionCareShare: 108000, referralAttributionShare: 155200 },
            "BR-TAK": { billedOutpatient: 201000, billedInpatient: 119000, billedDiagnostics: 85000, billedPharmacy: 66000, collectionsReceived: 437530, outstandingReceivables: 33470, subscriptionCareShare: 76800, referralAttributionShare: 71200 }
          }
        },
        q4: {
          label: "Q4 2026 (Oct – Dec)",
          branches: {
            "BR-ACC": { billedOutpatient: 3820000, billedInpatient: 3590000, billedDiagnostics: 1650000, billedPharmacy: 1210000, collectionsReceived: 9448400, outstandingReceivables: 821600, subscriptionCareShare: 1360000, referralAttributionShare: 1740000 },
            "BR-TEM": { billedOutpatient: 1740000, billedInpatient: 1180000, billedDiagnostics: 765000, billedPharmacy: 570000, collectionsReceived: 3999700, outstandingReceivables: 255300, subscriptionCareShare: 825000, referralAttributionShare: 620000 },
            "BR-KUM": { billedOutpatient: 2380000, billedInpatient: 2490000, billedDiagnostics: 1120000, billedPharmacy: 795000, collectionsReceived: 6038650, outstandingReceivables: 746350, subscriptionCareShare: 750000, referralAttributionShare: 1080000 },
            "BR-TAK": { billedOutpatient: 1390000, billedInpatient: 830000, billedDiagnostics: 590000, billedPharmacy: 460000, collectionsReceived: 3041100, outstandingReceivables: 228900, subscriptionCareShare: 535000, referralAttributionShare: 495000 }
          }
        },
        ytd: {
          label: "Year-to-Date 2026",
          branches: {
            "BR-ACC": { billedOutpatient: 14950000, billedInpatient: 14100000, billedDiagnostics: 6420000, billedPharmacy: 4730000, collectionsReceived: 37185000, outstandingReceivables: 3015000, subscriptionCareShare: 5280000, referralAttributionShare: 6810000 },
            "BR-TEM": { billedOutpatient: 6820000, billedInpatient: 4610000, billedDiagnostics: 2980000, billedPharmacy: 2210000, collectionsReceived: 15622800, outstandingReceivables: 997200, subscriptionCareShare: 3210000, referralAttributionShare: 2410000 },
            "BR-KUM": { billedOutpatient: 9310000, billedInpatient: 9740000, billedDiagnostics: 4380000, billedPharmacy: 3110000, collectionsReceived: 23620600, outstandingReceivables: 2919400, subscriptionCareShare: 2940000, referralAttributionShare: 4220000 },
            "BR-TAK": { billedOutpatient: 5420000, billedInpatient: 3240000, billedDiagnostics: 2310000, billedPharmacy: 1790000, collectionsReceived: 11865600, outstandingReceivables: 894400, subscriptionCareShare: 2080000, referralAttributionShare: 1930000 }
          }
        }
      },

      preferences: {
        language: "English (International)",
        notifications: {
          urgentOperationalAlerts: true, // Mandatory: locked ON
          highSeverityEscalations: true,
          dailyMorningDigest: true,
          complianceDueReminders: true,
          financialReconciliationAlerts: true
        }
      },

      supportContact: {
        deskName: "Medora Enterprise Executive Helpdesk",
        email: "exec-support@medora-group.demo",
        phone: "+233 30 255 0199 (Ext. 4100)",
        hours: "24/7 Critical Ops | 07:00 – 20:00 GMT Standard"
      },

      supportTickets: [],

      auditLog: []
    };
  },

  get() {
    if (this._cache) return this._cache;
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        this._cache = JSON.parse(raw);
        // Migrate existing cached accounts/settings so Settings & Help & Support are always available
        const defaults = this.getDefaultData();
        if (!this._cache.preferences) this._cache.preferences = defaults.preferences;
        if (!this._cache.supportContact) this._cache.supportContact = defaults.supportContact;
        if (!this._cache.supportTickets) this._cache.supportTickets = [];
        (this._cache.accounts || []).forEach(acc => {
          acc.allowedPages = Array.from(new Set([...(acc.allowedPages || []), "settings", "help-support", "help"]));
        });
        return this._cache;
      }
    } catch (e) { /* fall back to default */ }
    this._cache = this.getDefaultData();
    this.save();
    return this._cache;
  },

  save() {
    if (!this._cache) return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._cache));
    } catch (e) { /* ignore storage quota errors */ }
  },

  resetDemoData() {
    this._cache = this.getDefaultData();
    this.save();
    return this._cache;
  },

  logAudit(area, action, detail, actor = "System") {
    const db = this.get();
    db.auditLog = db.auditLog || [];
    db.auditLog.unshift({
      id: this.uid("AUD"),
      timestamp: this.nowIso(),
      area,
      action,
      detail,
      actor
    });
    if (db.auditLog.length > 150) db.auditLog.length = 150;
    this.save();
  },

  // ---------- SCOPE & AUTHORIZATION HELPERS ----------
  getAuthorizedScopes(user) {
    if (!user) return [];
    const db = this.get();
    const scopes = [];
    if ((user.authorizedScopes || []).includes("GROUP")) {
      scopes.push({ id: "GROUP", label: `All Group Facilities (${db.branches.length} Branches)` });
    }
    db.branches.forEach(b => {
      if ((user.authorizedScopes || []).includes(b.id)) {
        scopes.push({ id: b.id, label: b.name });
      }
    });
    if (scopes.length === 0 && (user.employerOrgIds || []).length > 0) {
      user.employerOrgIds.forEach(orgId => {
        const org = db.employerOrgs.find(o => o.id === orgId);
        if (org) scopes.push({ id: org.id, label: `Employer Tenant: ${org.name}` });
      });
    }
    return scopes;
  },

  isScopeAuthorized(user, scopeId) {
    if (!user || !scopeId) return false;
    return (user.authorizedScopes || []).includes(scopeId);
  },

  getActiveScope(user) {
    const db = this.get();
    const candidate = db.meta.activeScope;
    if (user && this.isScopeAuthorized(user, candidate)) return candidate;
    const scopes = this.getAuthorizedScopes(user);
    const fallback = scopes[0] ? scopes[0].id : "";
    db.meta.activeScope = fallback;
    this.save();
    return fallback;
  },

  setActiveScope(user, scopeId) {
    if (!this.isScopeAuthorized(user, scopeId)) {
      return { ok: false, error: `Access denied: scope ${scopeId} is outside your authorized permissions.` };
    }
    const db = this.get();
    db.meta.activeScope = scopeId;
    this.save();
    return { ok: true, scopeId };
  },

  getAuthorizedBranchesForScope(user, scopeId) {
    const db = this.get();
    const authScopes = user ? (user.authorizedScopes || []) : [];
    const effectiveScope = scopeId || this.getActiveScope(user);
    if (effectiveScope === "GROUP") {
      if (!authScopes.includes("GROUP")) return [];
      return db.branches.filter(b => authScopes.includes(b.id));
    }
    if (!authScopes.includes(effectiveScope)) return [];
    return db.branches.filter(b => b.id === effectiveScope);
  },

  // ---------- FRESHNESS & REFRESH ENGINE (EXECU-P1-002) ----------
  refreshFeeds(mode = "all") {
    const db = this.get();
    const now = this.nowIso();
    if (mode === "standard" || mode === "all") {
      db.freshness.standardFeed.lastUpdatedIso = now;
      db.freshness.standardFeed.status = "fresh";
      db.freshness.standardFeed.lastError = "";
    }
    if (mode === "critical" || mode === "all") {
      db.freshness.criticalFeed.lastUpdatedIso = now;
      db.freshness.criticalFeed.status = "fresh";
      db.freshness.criticalFeed.lastError = "";
    }
    db.freshness.uiStateOverride = "normal";
    this.save();
    return db.freshness;
  },

  setFreshnessSimulation(feedType, status, errorMsg = "") {
    const db = this.get();
    const target = feedType === "critical" ? db.freshness.criticalFeed : db.freshness.standardFeed;
    target.status = status;
    target.lastError = errorMsg;
    if (status === "stale") {
      const offsetMins = feedType === "critical" ? 28 : 295;
      target.lastUpdatedIso = new Date(Date.now() - offsetMins * 60 * 1000).toISOString();
    }
    this.save();
  },

  setUiStateOverride(state) {
    const db = this.get();
    db.freshness.uiStateOverride = state;
    this.save();
  },

  // ---------- SCOPED COMMAND CENTRE TELEMETRY ----------
  getScopedTelemetry(user, scopeId) {
    const db = this.get();
    const branches = this.getAuthorizedBranchesForScope(user, scopeId);
    if (branches.length === 0) return null;

    const sumField = (f) => branches.reduce((acc, b) => acc + Number((db.branchTelemetry[b.id] || {})[f] || 0), 0);
    const avgField = (f) => {
      const vals = branches.map(b => Number((db.branchTelemetry[b.id] || {})[f] || 0));
      return vals.length ? Number((vals.reduce((a, c) => a + c, 0) / vals.length).toFixed(1)) : 0;
    };

    return {
      branchCount: branches.length,
      branches: branches.map(b => ({ ...b, ...(db.branchTelemetry[b.id] || {}) })),
      yesterdayRevenue: sumField("yesterdayRevenue"),
      yesterdayPatients: sumField("yesterdayPatients"),
      occupancyPct: avgField("occupancyPct"),
      edWaitMins: avgField("edWaitMins"),
      opdThroughput: sumField("opdThroughput"),
      pharmacyDispensed: sumField("pharmacyDispensed"),
      pharmacyFillRatePct: avgField("pharmacyFillRatePct"),
      pharmacyStockExceptions: sumField("pharmacyStockExceptions"),
      labOrders: sumField("labOrders"),
      labAvgTatMins: avgField("labAvgTatMins"),
      labBacklog: sumField("labBacklog"),
      imagingOrders: sumField("imagingOrders"),
      imagingBacklog: sumField("imagingBacklog"),
      staffCoveragePct: avgField("staffCoveragePct"),
      staffShortages: sumField("staffShortages"),
      supplyAvailabilityPct: avgField("supplyAvailabilityPct"),
      procurementExceptions: sumField("procurementExceptions"),
      popHealthEnrolled: sumField("popHealthEnrolled"),
      popHealthTargetMetPct: avgField("popHealthTargetMetPct"),
      compliancePending: sumField("compliancePending"),
      complianceOverdue: sumField("complianceOverdue")
    };
  },

  // ---------- TIERED OPERATIONAL ALERTS ENGINE (EXECU-P1-003) ----------
  canUserViewAlert(user, alert, scopeFilter = null) {
    if (!user || !alert) return false;
    if (!(user.allowedPages || []).includes("alerts")) return false;
    const tierAllowed = user.tier === alert.minVisibleTier || (alert.escalatedToTiers || []).includes(user.tier);
    if (!tierAllowed) return false;

    const authScopes = user.authorizedScopes || [];
    const hasGroup = authScopes.includes("GROUP");
    if (alert.branchId === "GROUP") {
      if (!hasGroup) return false;
    } else if (!authScopes.includes(alert.branchId)) {
      return false;
    }

    if (scopeFilter && scopeFilter !== "GROUP" && alert.branchId !== scopeFilter) {
      return false;
    }
    return true;
  },

  getVisibleAlerts(user, scopeFilter = null) {
    const db = this.get();
    return (db.operationalAlerts || []).filter(a => this.canUserViewAlert(user, a, scopeFilter));
  },

  getUrgentActiveAlerts(user, scopeFilter = null) {
    return this.getVisibleAlerts(user, scopeFilter).filter(
      a => a.severity === "Urgent" && a.status !== "Resolved"
    );
  },

  acknowledgeAlert(user, alertId, note = "") {
    const db = this.get();
    const alert = db.operationalAlerts.find(a => a.id === alertId);
    if (!alert || !this.canUserViewAlert(user, alert)) {
      return { ok: false, error: "Access denied or alert not visible at your tier/scope." };
    }
    if (alert.status === "Resolved") {
      return { ok: false, error: "Resolved alerts cannot be re-acknowledged." };
    }
    alert.status = "Acknowledged";
    alert.escalationHistory.push({
      timestamp: this.nowIso(),
      actor: `${user.name} (${user.roleShort})`,
      action: "Acknowledged",
      fromTier: user.tier,
      toTier: user.tier,
      note: note || "Acknowledged by authorized recipient."
    });
    this.save();
    this.logAudit("Operational Alerts", "Alert Acknowledged", `${alert.id}: ${alert.title}`, user.name);
    return { ok: true, alert };
  },

  escalateAlert(user, alertId, targetTier = 3, reason = "") {
    const db = this.get();
    const alert = db.operationalAlerts.find(a => a.id === alertId);
    if (!alert) return { ok: false, error: "Alert not found." };
    if (!reason || String(reason).trim().length < 5) {
      return { ok: false, error: "Escalation requires a documented reason (min 5 characters)." };
    }
    const prevTier = alert.minVisibleTier;
    alert.escalatedToTiers = Array.from(new Set([...(alert.escalatedToTiers || []), Number(targetTier)]));
    alert.status = "Escalated";
    alert.escalationHistory.push({
      timestamp: this.nowIso(),
      actor: user ? `${user.name} (${user.roleShort})` : "Policy Escalation Trigger",
      action: `Escalated to Tier ${targetTier}`,
      fromTier: prevTier,
      toTier: Number(targetTier),
      note: String(reason).trim()
    });
    this.save();
    this.logAudit("Operational Alerts", "Alert Escalated", `${alert.id} escalated to Tier ${targetTier}: ${reason}`, user ? user.name : "Policy Engine");
    return { ok: true, alert };
  },

  resolveAlert(user, alertId, resolutionNote = "") {
    const db = this.get();
    const alert = db.operationalAlerts.find(a => a.id === alertId);
    if (!alert || !this.canUserViewAlert(user, alert)) {
      return { ok: false, error: "Access denied or alert not visible at your tier/scope." };
    }
    if (!resolutionNote || String(resolutionNote).trim().length < 5) {
      return { ok: false, error: "Resolution requires a closing note (min 5 characters)." };
    }
    alert.status = "Resolved";
    alert.escalationHistory.push({
      timestamp: this.nowIso(),
      actor: `${user.name} (${user.roleShort})`,
      action: "Resolved",
      fromTier: user.tier,
      toTier: user.tier,
      note: String(resolutionNote).trim()
    });
    this.save();
    this.logAudit("Operational Alerts", "Alert Resolved", `${alert.id}: ${resolutionNote}`, user.name);
    return { ok: true, alert };
  },

  saveAlertRule(user, ruleInput) {
    if (!user || !user.canConfigureAlertRules) {
      return { ok: false, error: "Access denied: Rule configuration requires Executive – Group Owner permissions." };
    }
    const db = this.get();
    const rule = {
      id: ruleInput.id || this.uid("RULE"),
      name: String(ruleInput.name || "").trim(),
      trigger: String(ruleInput.trigger || "").trim(),
      severity: ruleInput.severity || "High",
      scope: ruleInput.scope || "Branch",
      routingDestination: String(ruleInput.routingDestination || "Tier 3 (Group Owner)").trim(),
      escalationCondition: String(ruleInput.escalationCondition || "").trim(),
      enabled: ruleInput.enabled !== false,
      isDemoPolicy: true
    };
    if (!rule.name || !rule.trigger || !rule.escalationCondition) {
      return { ok: false, error: "Rule name, trigger, and escalation condition are required." };
    }
    const idx = db.alertRules.findIndex(r => r.id === rule.id);
    if (idx >= 0) db.alertRules[idx] = rule;
    else db.alertRules.unshift(rule);
    this.save();
    this.logAudit("Alert Rules", idx >= 0 ? "Rule Updated" : "Rule Created", `${rule.id}: ${rule.name}`, user.name);
    return { ok: true, rule };
  },

  // ---------- EMPLOYER HEALTH PLATFORM (EXECU-P1-004) ----------
  getAuthorizedEmployerOrgs(user) {
    if (!user || !(user.allowedPages || []).includes("employer-health")) return [];
    const db = this.get();
    return (db.employerOrgs || []).filter(org => (user.employerOrgIds || []).includes(org.id));
  },

  getEmployerOrgSafely(user, orgId) {
    const allowed = this.getAuthorizedEmployerOrgs(user);
    if (!allowed.length) return null;
    if (orgId) {
      const match = allowed.find(o => o.id === orgId);
      if (!match) return { error: "Access denied: employer organization is outside your tenant boundary." };
      return { org: match };
    }
    return { org: allowed[0] };
  },

  applySmallCohortSuppression(cohort) {
    const count = Number(cohort.headcount || 0);
    if (count < this.SMALL_COHORT_THRESHOLD) {
      return {
        cohortName: cohort.cohortName,
        headcount: count,
        suppressed: true,
        reason: `Insufficient data / suppressed (cohort n=${count} < ${this.SMALL_COHORT_THRESHOLD} privacy threshold)`
      };
    }
    return { ...cohort, suppressed: false };
  },

  saveEmployerAssessmentConfig(user, orgId, kind, configPatch) {
    if (!user || !user.canConfigureEmployerHealth) {
      return { ok: false, error: "Access denied: Assessment configuration permission required." };
    }
    const check = this.getEmployerOrgSafely(user, orgId);
    if (!check || check.error) return { ok: false, error: (check && check.error) || "Unauthorized organization." };
    const org = check.org;
    if (kind === "new-hire") {
      org.newHireConfig = {
        ...org.newHireConfig,
        ...configPatch,
        updatedAt: this.formatDateTime(this.nowIso()),
        updatedBy: user.name
      };
    } else {
      org.periodicConfig = {
        ...org.periodicConfig,
        ...configPatch,
        updatedAt: this.formatDateTime(this.nowIso()),
        updatedBy: user.name
      };
    }
    this.save();
    this.logAudit("Employer Health", `Updated ${kind} Config`, `${org.name} (${org.id})`, user.name);
    return { ok: true, org };
  },

  // ---------- GROUP FINANCIAL REPORTS (EXECU-P1-005) ----------
  getFinancialSummary(user, scopeId, periodKey = "mtd") {
    if (!user || !(user.allowedPages || []).includes("financial-reports")) {
      return { ok: false, error: "Access denied: Financial Reports permission required." };
    }
    const db = this.get();
    const period = db.financialPeriods[periodKey] || db.financialPeriods.mtd;
    const branches = this.getAuthorizedBranchesForScope(user, scopeId);
    if (!branches.length) {
      return { ok: false, error: "No authorized branches in selected scope." };
    }

    const branchRollups = branches.map(b => {
      const f = period.branches[b.id] || {
        billedOutpatient: 0, billedInpatient: 0, billedDiagnostics: 0, billedPharmacy: 0,
        collectionsReceived: 0, outstandingReceivables: 0, subscriptionCareShare: 0, referralAttributionShare: 0
      };
      const totalBilledRevenue = f.billedOutpatient + f.billedInpatient + f.billedDiagnostics + f.billedPharmacy;
      const collectionRatePct = totalBilledRevenue > 0 ? Number(((f.collectionsReceived / totalBilledRevenue) * 100).toFixed(1)) : 0;
      return {
        branchId: b.id,
        branchName: b.name,
        region: b.region,
        ...f,
        totalBilledRevenue,
        collectionRatePct
      };
    });

    const sum = (k) => branchRollups.reduce((acc, r) => acc + r[k], 0);
    const totalBilledRevenue = sum("totalBilledRevenue");
    const collectionsReceived = sum("collectionsReceived");
    const outstandingReceivables = sum("outstandingReceivables");
    const billedOutpatient = sum("billedOutpatient");
    const billedInpatient = sum("billedInpatient");
    const billedDiagnostics = sum("billedDiagnostics");
    const billedPharmacy = sum("billedPharmacy");
    const subscriptionCareShare = sum("subscriptionCareShare");
    const referralAttributionShare = sum("referralAttributionShare");

    const branchSumCheck = branchRollups.reduce((acc, r) => acc + r.totalBilledRevenue, 0);
    const reconciled = branchSumCheck === totalBilledRevenue;

    return {
      ok: true,
      periodKey,
      periodLabel: period.label,
      scopeId,
      branchRollups: branchRollups.map(r => ({
        ...r,
        contributionPct: totalBilledRevenue > 0 ? Number(((r.totalBilledRevenue / totalBilledRevenue) * 100).toFixed(1)) : 0
      })),
      consolidated: {
        totalBilledRevenue,
        collectionsReceived,
        outstandingReceivables,
        collectionRatePct: totalBilledRevenue > 0 ? Number(((collectionsReceived / totalBilledRevenue) * 100).toFixed(1)) : 0,
        billedOutpatient,
        billedInpatient,
        billedDiagnostics,
        billedPharmacy,
        subscriptionCareShare,
        referralAttributionShare,
        reconciled,
        reconciliationDelta: totalBilledRevenue - branchSumCheck
      }
    };
  }
};

window.DataStore = DataStore;
