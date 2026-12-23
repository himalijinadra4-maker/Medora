/**
 * DATA.JS — INTERCONNECTED DEMO DATASTORE (LOCALSTORAGE)
 * Procurement & Supply Chain Officer Portal — Medora Hospital
 * Covers PROCU-P1-001 through PROCU-P1-004 with shared live records.
 */

const STORAGE_KEY = "medora_procurement_portal_data_v2";
const SHARED_TICKETS_KEY = "medora_core_support_tickets_v1";

function daysFromTodayIso(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_PROCUREMENT_DATA = {
  hospitalName: "Medora Hospital",
  facilities: ["Medora Hospital — Central Store", "Pharmacy Cold Storage", "OT Supply Annex", "Emergency Ward Store"],

  accounts: [
    {
      id: "PRC-2041",
      name: "Arjun Mehta",
      role: "Procurement & Supply Chain Officer",
      roleCode: "PROCUREMENT_OFFICER",
      department: "Procurement & Supply Chain",
      email: "arjun.mehta@medora.health",
      phone: "+91 98201 44120",
      password: "Password@123",
      mfaRequired: true,
      mfaChannel: "Registered Mobile & Email",
      status: "Active",
      title: "Senior Procurement & Supply Chain Officer",
      qualifications: "MBA (Supply Chain Management), CPSM",
      joiningDate: "2023-04-12",
      reportingTo: "Director of Operations",
      shift: "Day Shift (09:00 – 17:30)",
      shiftStart: "09:00 AM",
      shiftEnd: "05:30 PM",
      workDays: "Monday – Saturday",
      emergencyContact: "+91 98201 44999",
      address: "14, Green Park Avenue, Metro City",
      canApprovePO: true,
      canApproveHighValue: true,
      canConfigurePreferences: true
    },
    {
      id: "PRC-2048",
      name: "Kavita Nair",
      role: "Procurement & Supply Chain Officer",
      roleCode: "PROCUREMENT_OFFICER",
      department: "Procurement & Supply Chain",
      email: "kavita.nair@medora.health",
      phone: "+91 98201 55210",
      password: "Password@123",
      mfaRequired: false,
      mfaChannel: "Email OTP (Optional)",
      status: "Active",
      title: "Procurement & Supply Chain Officer",
      qualifications: "B.Pharm, Diploma in Hospital Logistics",
      joiningDate: "2024-08-01",
      reportingTo: "Director of Operations",
      shift: "General Shift (08:30 – 17:00)",
      shiftStart: "08:30 AM",
      shiftEnd: "05:00 PM",
      workDays: "Monday – Friday",
      emergencyContact: "+91 98201 55999",
      address: "28, Lakeview Residency, Metro City",
      canApprovePO: false,
      canApproveHighValue: false,
      canConfigurePreferences: false
    },
    {
      id: "NUR-1024",
      name: "Sarah Johnson",
      role: "Registered Nurse",
      roleCode: "NURSE",
      department: "General Medicine & Ward 2",
      email: "s.johnson@medora.health",
      phone: "+91 98201 33001",
      password: "Password@123",
      mfaRequired: false,
      status: "Active"
    }
  ],

  // Configurable Governance & Approval Rules (NO hardcoded thresholds in logic)
  procurementConfig: {
    facilityType: "Private Hospital",
    currencySymbol: "₹",
    standardApprovalLimit: 50000,
    highValueThreshold: 250000,
    tenderReviewRequired: true,
    tenderReviewThreshold: 500000,
    pharmaDoubleReview: true,
    preventSelfApproval: true,
    requireApprovalBeforeSupplierSend: true,
    reapprovalVariancePercent: 10,
    approvalLevels: [
      { id: "LVL-1", name: "Department Approval", minAmount: 0, maxAmount: 50000, approverRole: "Procurement & Supply Chain Officer" },
      { id: "LVL-2", name: "Higher Authority Approval", minAmount: 50001, maxAmount: 250000, approverRole: "Director of Operations" },
      { id: "LVL-3", name: "Executive & Tender Review", minAmount: 250001, maxAmount: 99999999, approverRole: "Tender Committee / Medical Director" }
    ],
    assignedApprovers: {
      level1: "Arjun Mehta (PRC-2041)",
      level2: "Dr. Vikram Deshmukh (Director of Operations)",
      level3: "Medora Tender Committee"
    }
  },

  suppliers: [
    {
      id: "SUP-01",
      name: "Apex Pharma Distributors",
      contactPerson: "Rohan Kulkarni",
      phone: "+91 98111 22040",
      email: "orders@apexpharma.demo",
      address: "Plot 12, Industrial Estate, Metro City",
      category: "Pharmaceuticals",
      paymentTerms: "Net 30 Days"
    },
    {
      id: "SUP-02",
      name: "MedLife Surgical Supplies",
      contactPerson: "Meera Iyer",
      phone: "+91 98111 33490",
      email: "sales@medlifesurgical.demo",
      address: "45, HealthTech Park, Metro City",
      category: "Surgical & Consumables",
      paymentTerms: "Net 15 Days"
    },
    {
      id: "SUP-03",
      name: "BioCold Healthcare Logistics",
      contactPerson: "Siddharth Rao",
      phone: "+91 98111 77812",
      email: "dispatch@biocold.demo",
      address: "Unit 7, Cold Hub Road, Metro City",
      category: "Cold Chain & Vaccines",
      paymentTerms: "Net 30 Days"
    },
    {
      id: "SUP-04",
      name: "CareEquip Medical Systems",
      contactPerson: "Neha Kapoor",
      phone: "+91 98111 66501",
      email: "support@careequip.demo",
      address: "88, Civic Centre, Metro City",
      category: "Medical Equipment",
      paymentTerms: "50% Advance / 50% on Delivery"
    }
  ],

  inventoryItems: [
    { code: "ITM-101", name: "Insulin Glargine 100 IU/mL", category: "Pharmaceuticals", unit: "Vials", currentStock: 18, minQty: 40, unitPrice: 680, location: "Pharmacy Cold Storage", coldChain: true, requiredTempRange: "2°C to 8°C", forecastNote: "Reorder recommended" },
    { code: "ITM-102", name: "IV Cannula 20G", category: "Surgical & Consumables", unit: "Boxes", currentStock: 12, minQty: 30, unitPrice: 450, location: "Medora Hospital — Central Store", coldChain: false, forecastNote: "High inpatient usage" },
    { code: "ITM-103", name: "Amoxicillin + Clavulanate 625mg", category: "Pharmaceuticals", unit: "Strips", currentStock: 95, minQty: 80, unitPrice: 185, location: "Medora Hospital — Central Store", coldChain: false, forecastNote: "Adequate stock" },
    { code: "ITM-104", name: "Nitrile Examination Gloves (Medium)", category: "Surgical & Consumables", unit: "Boxes", currentStock: 24, minQty: 60, unitPrice: 320, location: "OT Supply Annex", coldChain: false, forecastNote: "Reorder recommended" },
    { code: "ITM-105", name: "Sterile Surgical Suture 3-0", category: "Surgical & Consumables", unit: "Packs", currentStock: 42, minQty: 25, unitPrice: 540, location: "OT Supply Annex", coldChain: false, forecastNote: "Adequate stock" },
    { code: "ITM-106", name: "Albumin Human 20% (100mL)", category: "Pharmaceuticals", unit: "Bottles", currentStock: 8, minQty: 20, unitPrice: 2450, location: "Pharmacy Cold Storage", coldChain: true, requiredTempRange: "2°C to 8°C", forecastNote: "Critical low stock" },
    { code: "ITM-107", name: "Multiparameter Patient Monitor", category: "Medical Equipment", unit: "Units", currentStock: 2, minQty: 2, unitPrice: 95000, location: "Emergency Ward Store", coldChain: false, forecastNote: "Capital equipment" },
    { code: "ITM-108", name: "Normal Saline 500mL IV", category: "Pharmaceuticals", unit: "Bottles", currentStock: 140, minQty: 100, unitPrice: 48, location: "Medora Hospital — Central Store", coldChain: false, forecastNote: "Adequate stock" }
  ],

  batches: [
    { itemCode: "ITM-103", itemName: "Amoxicillin + Clavulanate 625mg", batchNo: "AMX-2409A", qty: 30, expiryDate: daysFromTodayIso(-6), location: "Central Store" },
    { itemCode: "ITM-101", itemName: "Insulin Glargine 100 IU/mL", batchNo: "INS-2501B", qty: 10, expiryDate: daysFromTodayIso(18), location: "Pharmacy Cold Storage" },
    { itemCode: "ITM-104", itemName: "Nitrile Examination Gloves (Medium)", batchNo: "GLV-2503C", qty: 24, expiryDate: daysFromTodayIso(44), location: "OT Supply Annex" },
    { itemCode: "ITM-108", itemName: "Normal Saline 500mL IV", batchNo: "NSL-2508D", qty: 60, expiryDate: daysFromTodayIso(76), location: "Central Store" }
  ],

  coldChainAlerts: [
    {
      id: "CC-401",
      itemCode: "ITM-101",
      itemName: "Insulin Glargine 100 IU/mL",
      batchNo: "INS-2501B",
      storageLocation: "Pharmacy Cold Storage — Unit B",
      requiredTempRange: "2°C to 8°C",
      recordedTemp: "10.4°C",
      alertTime: "Today, 08:42 AM",
      status: "Quarantined — Awaiting Review",
      quarantinedQty: 10,
      notes: "Door seal alert triggered during morning shift check. Stock locked from release pending quality review."
    },
    {
      id: "CC-402",
      itemCode: "ITM-106",
      itemName: "Albumin Human 20% (100mL)",
      batchNo: "ALB-2510A",
      storageLocation: "Pharmacy Cold Storage — Unit C",
      requiredTempRange: "2°C to 8°C",
      recordedTemp: "1.1°C",
      alertTime: "Today, 10:15 AM",
      status: "Under Investigation",
      quarantinedQty: 4,
      notes: "Below minimum threshold recorded for 14 minutes. Do not release affected batch automatically."
    }
  ],

  purchaseRequests: [
    {
      id: "PR-2026-101",
      department: "Pharmacy",
      requestedBy: "Dr. Anita Patel",
      requestedById: "DOC-03",
      requestDate: daysFromTodayIso(-2),
      requiredDate: daysFromTodayIso(3),
      deliveryLocation: "Pharmacy Cold Storage",
      priority: "High",
      reason: "Restock insulin and albumin below minimum levels.",
      preferredSupplierId: "SUP-03",
      documents: ["stock_report_dec.pdf"],
      notes: "Please keep cold chain log attached on delivery.",
      status: "Pending Approval",
      items: [
        { code: "ITM-101", name: "Insulin Glargine 100 IU/mL", category: "Pharmaceuticals", currentStock: 18, unit: "Vials", qty: 30, unitPrice: 680, remarks: "Urgent cold chain restock" },
        { code: "ITM-106", name: "Albumin Human 20% (100mL)", category: "Pharmaceuticals", currentStock: 8, unit: "Bottles", qty: 10, unitPrice: 2450, remarks: "ICU reserve" }
      ],
      estimatedAmount: 44900,
      approvalHistory: [
        { date: daysFromTodayIso(-2), actor: "Dr. Anita Patel", action: "Submitted", note: "Submitted for Procurement approval." }
      ]
    },
    {
      id: "PR-2026-102",
      department: "Operation Theatre",
      requestedBy: "Kavita Nair",
      requestedById: "PRC-2048",
      requestDate: daysFromTodayIso(-4),
      requiredDate: daysFromTodayIso(5),
      deliveryLocation: "OT Supply Annex",
      priority: "Medium",
      reason: "Monthly surgical consumables replenishment.",
      preferredSupplierId: "SUP-02",
      documents: ["ot_consumption_nov.pdf"],
      notes: "Standard packing required.",
      status: "Approved",
      items: [
        { code: "ITM-102", name: "IV Cannula 20G", category: "Surgical & Consumables", currentStock: 12, unit: "Boxes", qty: 25, unitPrice: 450, remarks: "" },
        { code: "ITM-104", name: "Nitrile Examination Gloves (Medium)", category: "Surgical & Consumables", currentStock: 24, unit: "Boxes", qty: 50, unitPrice: 320, remarks: "" }
      ],
      orderedQtyMap: { "ITM-102": 0, "ITM-104": 0 },
      estimatedAmount: 27250,
      approvalHistory: [
        { date: daysFromTodayIso(-4), actor: "Kavita Nair", action: "Submitted", note: "Created from OT reorder request." },
        { date: daysFromTodayIso(-3), actor: "Arjun Mehta", action: "Approved", note: "Within standard approval limit." }
      ]
    },
    {
      id: "PR-2026-103",
      department: "Emergency Ward",
      requestedBy: "Dr. Rajesh Mehta",
      requestedById: "DOC-01",
      requestDate: daysFromTodayIso(-1),
      requiredDate: daysFromTodayIso(14),
      deliveryLocation: "Emergency Ward Store",
      priority: "High",
      reason: "Expansion of emergency observation bays.",
      preferredSupplierId: "SUP-04",
      documents: ["er_capex_note.pdf", "vendor_quote_draft.pdf"],
      notes: "Requires tender committee review as value exceeds configured threshold.",
      status: "Pending Tender Review",
      items: [
        { code: "ITM-107", name: "Multiparameter Patient Monitor", category: "Medical Equipment", currentStock: 2, unit: "Units", qty: 6, unitPrice: 95000, remarks: "Include 2-year warranty" }
      ],
      estimatedAmount: 570000,
      approvalHistory: [
        { date: daysFromTodayIso(-1), actor: "Dr. Rajesh Mehta", action: "Submitted", note: "High-value equipment request." },
        { date: daysFromTodayIso(-1), actor: "Arjun Mehta", action: "Sent for Tender Review", note: "Exceeds tender review threshold configured in Procurement Preferences." }
      ]
    },
    {
      id: "PR-2026-104",
      department: "Central Store",
      requestedBy: "Kavita Nair",
      requestedById: "PRC-2048",
      requestDate: daysFromTodayIso(-7),
      requiredDate: daysFromTodayIso(1),
      deliveryLocation: "Medora Hospital — Central Store",
      priority: "Medium",
      reason: "Routine antibiotic and suture stock.",
      preferredSupplierId: "SUP-01",
      documents: [],
      notes: "",
      status: "Converted to PO",
      linkedPoId: "PO-2026-501",
      items: [
        { code: "ITM-103", name: "Amoxicillin + Clavulanate 625mg", category: "Pharmaceuticals", currentStock: 95, unit: "Strips", qty: 100, unitPrice: 185, remarks: "" }
      ],
      orderedQtyMap: { "ITM-103": 100 },
      estimatedAmount: 18500,
      approvalHistory: [
        { date: daysFromTodayIso(-7), actor: "Kavita Nair", action: "Submitted", note: "" },
        { date: daysFromTodayIso(-6), actor: "Arjun Mehta", action: "Approved", note: "Approved." },
        { date: daysFromTodayIso(-5), actor: "Arjun Mehta", action: "Converted to PO", note: "PO-2026-501 created." }
      ]
    },
    {
      id: "PR-2026-105",
      department: "ICU",
      requestedBy: "Dr. Sneha Shah",
      requestedById: "DOC-02",
      requestDate: daysFromTodayIso(-1),
      requiredDate: daysFromTodayIso(4),
      deliveryLocation: "Pharmacy Cold Storage",
      priority: "High",
      reason: "Additional high-value albumin reserve for ICU surgical cases.",
      preferredSupplierId: "SUP-03",
      documents: ["icu_usage_summary.pdf"],
      notes: "",
      status: "Pending Higher Approval",
      items: [
        { code: "ITM-106", name: "Albumin Human 20% (100mL)", category: "Pharmaceuticals", currentStock: 8, unit: "Bottles", qty: 40, unitPrice: 2450, remarks: "Temperature controlled delivery" }
      ],
      estimatedAmount: 98000,
      approvalHistory: [
        { date: daysFromTodayIso(-1), actor: "Dr. Sneha Shah", action: "Submitted", note: "Submitted for higher approval." }
      ]
    }
  ],

  purchaseOrders: [
    {
      id: "PO-2026-501",
      prId: "PR-2026-104",
      supplierId: "SUP-01",
      supplierName: "Apex Pharma Distributors",
      orderDate: daysFromTodayIso(-5),
      expectedDelivery: daysFromTodayIso(2),
      deliveryLocation: "Medora Hospital — Central Store",
      paymentTerms: "Net 30 Days",
      paymentStatus: "Unpaid",
      status: "Partially Received",
      deliveryInstructions: "Deliver to Gate 2 receiving bay.",
      terms: "Goods subject to quality inspection upon receipt.",
      notes: "",
      additionalCharges: 250,
      items: [
        { code: "ITM-103", name: "Amoxicillin + Clavulanate 625mg", unit: "Strips", approvedQty: 100, qty: 100, receivedQty: 60, unitPrice: 185, discount: 0, taxRate: 12 }
      ],
      subtotal: 18500,
      discountTotal: 0,
      taxTotal: 2220,
      grandTotal: 20970,
      documents: ["PO-2026-501.pdf"],
      approvalHistory: [
        { date: daysFromTodayIso(-5), actor: "Arjun Mehta", action: "Approved", note: "PO approved for dispatch." },
        { date: daysFromTodayIso(-4), actor: "Arjun Mehta", action: "Sent to Supplier", note: "Simulated dispatch sent to orders@apexpharma.demo." }
      ],
      timeline: [
        { label: "Draft Created", date: daysFromTodayIso(-5), state: "done" },
        { label: "Approved", date: daysFromTodayIso(-5), state: "done" },
        { label: "Sent to Supplier", date: daysFromTodayIso(-4), state: "done" },
        { label: "Partially Received", date: daysFromTodayIso(-2), state: "active" },
        { label: "Completed", date: "Pending", state: "pending" }
      ]
    },
    {
      id: "PO-2026-502",
      prId: "PR-2026-099",
      supplierId: "SUP-02",
      supplierName: "MedLife Surgical Supplies",
      orderDate: daysFromTodayIso(-3),
      expectedDelivery: daysFromTodayIso(4),
      deliveryLocation: "OT Supply Annex",
      paymentTerms: "Net 15 Days",
      paymentStatus: "Pending Invoice",
      status: "Sent to Supplier",
      deliveryInstructions: "Include batch certificates.",
      terms: "Standard hospital supply terms.",
      notes: "",
      additionalCharges: 0,
      items: [
        { code: "ITM-105", name: "Sterile Surgical Suture 3-0", unit: "Packs", approvedQty: 30, qty: 30, receivedQty: 0, unitPrice: 540, discount: 5, taxRate: 12 }
      ],
      subtotal: 16200,
      discountTotal: 810,
      taxTotal: 1846.8,
      grandTotal: 17236.8,
      documents: [],
      approvalHistory: [
        { date: daysFromTodayIso(-3), actor: "Arjun Mehta", action: "Approved", note: "Verified supplier pricing." },
        { date: daysFromTodayIso(-2), actor: "Arjun Mehta", action: "Sent to Supplier", note: "Simulated dispatch to sales@medlifesurgical.demo." }
      ],
      timeline: [
        { label: "Draft Created", date: daysFromTodayIso(-3), state: "done" },
        { label: "Approved", date: daysFromTodayIso(-3), state: "done" },
        { label: "Sent to Supplier", date: daysFromTodayIso(-2), state: "active" },
        { label: "Goods Received", date: "Pending", state: "pending" },
        { label: "Completed", date: "Pending", state: "pending" }
      ]
    },
    {
      id: "PO-2026-503",
      prId: "PR-2026-097",
      supplierId: "SUP-03",
      supplierName: "BioCold Healthcare Logistics",
      orderDate: daysFromTodayIso(-1),
      expectedDelivery: daysFromTodayIso(3),
      deliveryLocation: "Pharmacy Cold Storage",
      paymentTerms: "Net 30 Days",
      paymentStatus: "Unpaid",
      status: "Pending Approval",
      deliveryInstructions: "Maintain 2°C to 8°C during transit.",
      terms: "Temperature excursion voids acceptance.",
      notes: "Cold chain logger required.",
      additionalCharges: 500,
      items: [
        { code: "ITM-101", name: "Insulin Glargine 100 IU/mL", unit: "Vials", approvedQty: 25, qty: 25, receivedQty: 0, unitPrice: 680, discount: 0, taxRate: 5 }
      ],
      subtotal: 17000,
      discountTotal: 0,
      taxTotal: 850,
      grandTotal: 18350,
      documents: [],
      approvalHistory: [
        { date: daysFromTodayIso(-1), actor: "Kavita Nair", action: "Submitted", note: "Submitted for PO approval." }
      ],
      timeline: [
        { label: "Draft Created", date: daysFromTodayIso(-1), state: "done" },
        { label: "Pending Approval", date: daysFromTodayIso(-1), state: "active" },
        { label: "Approved", date: "Pending", state: "pending" },
        { label: "Sent to Supplier", date: "Pending", state: "pending" },
        { label: "Completed", date: "Pending", state: "pending" }
      ]
    }
  ],

  goodsReceipts: [
    {
      id: "GRN-2026-301",
      poId: "PO-2026-501",
      supplierName: "Apex Pharma Distributors",
      receivedDate: daysFromTodayIso(-2),
      receivedBy: "Arjun Mehta",
      deliveryLocation: "Medora Hospital — Central Store",
      matchingStatus: "Partially Received",
      documents: ["challan_apex_301.pdf"],
      notes: "Remaining 40 strips expected in next delivery.",
      items: [
        {
          code: "ITM-103",
          name: "Amoxicillin + Clavulanate 625mg",
          orderedQty: 100,
          previouslyReceived: 0,
          pendingQty: 40,
          receivedQty: 60,
          acceptedQty: 60,
          rejectedQty: 0,
          damagedQty: 0,
          batchNo: "AMX-2612Z",
          expiryDate: daysFromTodayIso(365),
          storageTemp: "Ambient (22°C)",
          remarks: "Good condition"
        }
      ]
    }
  ],

  tenderReviews: [
    {
      id: "TND-2026-011",
      prId: "PR-2026-103",
      description: "6 Multiparameter Patient Monitors for Emergency Ward",
      estimatedAmount: 570000,
      submittedDate: daysFromTodayIso(-1),
      status: "Pending Review",
      recommendation: "Awaiting committee review of technical specifications and quotes.",
      history: [
        { date: daysFromTodayIso(-1), actor: "Arjun Mehta", note: "Referred for tender review per configured governance threshold." }
      ]
    }
  ],

  notifications: [
    { id: "N-01", title: "Cold Chain Alert — Insulin Glargine", desc: "Unit B recorded 10.4°C (Required: 2°C to 8°C). Stock quarantined.", time: "Today, 08:42 AM", type: "Cold Chain", unread: true, critical: true },
    { id: "N-02", title: "Purchase Request Pending", desc: "PR-2026-101 from Pharmacy is waiting for approval.", time: "Today, 09:10 AM", type: "Approval", unread: true, critical: false },
    { id: "N-03", title: "Partial Delivery Recorded", desc: "GRN-2026-301 matched against PO-2026-501 (60 of 100 strips received).", time: "Yesterday", type: "GRN", unread: true, critical: false }
  ],

  preferences: {
    inApp: true,
    email: true,
    sms: false,
    shiftReminders: true,
    generalAnnouncements: true,
    mandatorySecurityAlerts: true,
    language: "English (US)",
    dateFormat: "DD MMM YYYY",
    timeFormat: "12-hour",
    timezone: "Asia/Kolkata (IST)"
  },

  leaveBalances: {
    annual: { total: 18, used: 4, remaining: 14 },
    sick: { total: 10, used: 1, remaining: 9 },
    casual: { total: 8, used: 2, remaining: 6 }
  },

  leaveRequests: [
    { id: "LV-301", type: "Annual Leave", fromDate: "2026-12-28", toDate: "2026-12-29", days: 2, session: "Full Day", reason: "Year-end family travel.", status: "Pending", appliedAt: "2026-12-18" },
    { id: "LV-284", type: "Casual Leave", fromDate: "2026-11-12", toDate: "2026-11-12", days: 1, session: "Full Day", reason: "Personal work.", status: "Approved", appliedAt: "2026-11-05" }
  ],

  holidays: [
    { date: "2026-12-25", name: "Christmas Day", type: "Public Holiday" },
    { date: "2027-01-01", name: "New Year's Day", type: "Public Holiday" },
    { date: "2027-01-26", name: "Republic Day", type: "National Holiday" },
    { date: "2027-03-04", name: "Holi", type: "Hospital Holiday" }
  ],

  auditLog: [
    { time: "Today, 10:15 AM", action: "Cold Chain Alert", detail: "CC-402 logged for Albumin Human 20% (1.1°C)." },
    { time: "Today, 09:10 AM", action: "Purchase Request Pending", detail: "PR-2026-101 awaiting review." },
    { time: "Yesterday", action: "GRN Recorded", detail: "GRN-2026-301 linked to PO-2026-501 (Partially Received)." }
  ]
};

const DataStore = {
  _cache: null,

  syncRequestsFromBridge() {
    if (!this._cache || !window.MedoraBridge || !Array.isArray(this._cache.purchaseRequests)) return;
    try {
      window.MedoraBridge.list("resourceRequests").forEach(req => {
        if (!req || !req.id) return;
        const ex = this._cache.purchaseRequests.find(x => x && x.id === req.id);
        if (ex) {
          if (req.status && ex.status !== req.status) ex.status = req.status;
        } else {
          this._cache.purchaseRequests.unshift({
            id: req.id,
            department: req.department || "Department",
            requestedBy: req.requestedBy || "Department Lead",
            requestedById: req.requestedById || req.staffId || "",
            itemName: req.itemName || req.title || req.id,
            itemDetails: req.itemDetails || req.description || "",
            quantity: req.quantity || 1,
            reason: req.reason || req.description || "Department stock request",
            priority: req.priority || "Normal",
            status: req.status || "Pending Approval",
            requestedAt: req.createdAt || new Date().toISOString(),
            approvalHistory: Array.isArray(req.approvalHistory) ? req.approvalHistory : [],
            source: "MedoraBridge"
          });
        }
      });
    } catch (_e) {}
  },

  get() {
    if (this._cache) {
      this.syncRequestsFromBridge();
      return this._cache;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this._cache = JSON.parse(raw);
        if (!this._cache.procurementConfig) {
          this._cache.procurementConfig = JSON.parse(JSON.stringify(DEFAULT_PROCUREMENT_DATA.procurementConfig));
        }
        return this._cache;
      }
    } catch (e) {}
    this._cache = JSON.parse(JSON.stringify(DEFAULT_PROCUREMENT_DATA));
    this.save();
    return this._cache;
  },

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._cache || DEFAULT_PROCUREMENT_DATA));
    } catch (e) {}
  },

  getActiveHospital() {
    return "Medora Hospital";
  },

  getConfig() {
    return this.get().procurementConfig || DEFAULT_PROCUREMENT_DATA.procurementConfig;
  },

  formatCurrency(amount) {
    const sym = this.getConfig().currencySymbol || "₹";
    const num = Number(amount || 0);
    return `${sym}${num.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  },

  getAccounts() {
    return this.get().accounts || [];
  },

  findAccountByIdentifier(identifier) {
    const q = String(identifier || "").trim().toLowerCase();
    if (!q) return null;
    return this.getAccounts().find(a =>
      String(a.email || "").toLowerCase() === q ||
      String(a.id || "").toLowerCase() === q ||
      String(a.phone || "").replace(/\s+/g, "") === q.replace(/\s+/g, "")
    ) || null;
  },

  findAccountById(id) {
    return this.getAccounts().find(a => a.id === id) || null;
  },

  getNotifications() {
    return this.get().notifications || [];
  },

  markAllNotificationsRead() {
    (this.get().notifications || []).forEach(n => { n.unread = false; });
    this.save();
  },

  markNotificationRead(id) {
    const n = (this.get().notifications || []).find(item => item.id === id);
    if (n) { n.unread = false; this.save(); }
  },

  addNotification(title, desc, type = "Procurement", critical = false) {
    const d = this.get();
    if (!d.notifications) d.notifications = [];
    d.notifications.unshift({
      id: "N-" + Date.now().toString().slice(-5),
      title,
      desc,
      time: "Just now",
      type,
      unread: true,
      critical
    });
    this.save();
    if (window.App && App.updateNotifBadge) App.updateNotifBadge();
  },

  logActivity(action, detail) {
    const d = this.get();
    if (!d.auditLog) d.auditLog = [];
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    d.auditLog.unshift({ time: `Today, ${timeStr}`, action, detail });
    if (d.auditLog.length > 40) d.auditLog = d.auditLog.slice(0, 40);
    this.save();
  },

  getLowStockItems() {
    return (this.get().inventoryItems || []).filter(it => Number(it.currentStock) < Number(it.minQty));
  },

  getExpiryRemainingDays(expiryDateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expiryDateStr);
    exp.setHours(0, 0, 0, 0);
    return Math.round((exp - today) / 86400000);
  },

  getExpiryBatches(filter = "all") {
    const batches = (this.get().batches || []).map(b => Object.assign({}, b, {
      remainingDays: this.getExpiryRemainingDays(b.expiryDate)
    }));
    if (filter === "expired") return batches.filter(b => b.remainingDays < 0);
    if (filter === "30") return batches.filter(b => b.remainingDays >= 0 && b.remainingDays <= 30);
    if (filter === "60") return batches.filter(b => b.remainingDays >= 31 && b.remainingDays <= 60);
    if (filter === "90") return batches.filter(b => b.remainingDays >= 61 && b.remainingDays <= 90);
    return batches.filter(b => b.remainingDays <= 90);
  },

  getDashboardCounts() {
    const d = this.get();
    const pendingPRs = (d.purchaseRequests || []).filter(r =>
      ["Pending Approval", "Pending Higher Approval", "Changes Requested"].includes(r.status)
    ).length;
    const openPOs = (d.purchaseOrders || []).filter(p =>
      !["Completed", "Cancelled", "Rejected"].includes(p.status)
    ).length;
    const lowStock = this.getLowStockItems().length;
    const expiryAlerts = this.getExpiryBatches("all").length;
    const coldChain = (d.coldChainAlerts || []).filter(c => c.status !== "Resolved").length;
    const pendingTenders = (d.tenderReviews || []).filter(t => t.status === "Pending Review").length;
    return { pendingPRs, openPOs, lowStock, expiryAlerts, coldChain, pendingTenders };
  },

  getSupportTickets() {
    try {
      const raw = localStorage.getItem(SHARED_TICKETS_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) return list;
      }
    } catch (e) {}
    return [
      {
        id: "SUP-401",
        subject: "Two-Step Verification Setup Question",
        category: "Account & Login",
        priority: "Normal",
        status: "Open",
        createdAt: "2026-12-20 14:20",
        messages: [
          { from: "Arjun Mehta", at: "2026-12-20 14:20", text: "Please confirm my registered mobile number for sign-in OTP delivery." },
          { from: "Platform Support", at: "2026-12-20 16:05", text: "Your registered mobile number ending in 4120 is active for OTP delivery." }
        ]
      }
    ];
  },

  saveSupportTickets(tickets) {
    try {
      localStorage.setItem(SHARED_TICKETS_KEY, JSON.stringify(tickets));
    } catch (e) {}
  },

  nextId(prefix, list) {
    const nums = (list || []).map(item => {
      const m = String(item.id || "").match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 0;
    });
    const max = nums.length ? Math.max(...nums) : 100;
    return `${prefix}-${max + 1}`;
  },

  escapeHtml(str) {
    return String(str === undefined || str === null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  initials(name) {
    return String(name || "AM").trim().split(/\s+/).map(p => p[0] || "").join("").slice(0, 2).toUpperCase() || "PR";
  }
};

window.DataStore = DataStore;

/* ---------- PROCU-P1-005 / P1-006 / P1-007 ADDITIONS ---------- */
(function () {
  const _origGet = DataStore.get.bind(DataStore);

  function addDaysIso(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function ensureModuleData(d) {
    if (!d.branches) {
      d.branches = [
        { id: "BR-MAIN", name: "Medora Hospital — Central Store", isOwn: true, type: "Primary Warehouse" },
        { id: "BR-PHARM", name: "Pharmacy Cold Storage", isOwn: true, type: "Cold Chain Unit" },
        { id: "BR-OT", name: "OT Supply Annex", isOwn: true, type: "Department Store" },
        { id: "BR-ER", name: "Emergency Ward Store", isOwn: true, type: "Department Store" },
        { id: "BR-WEST", name: "Sister Branch — West Wing", isOwn: false, type: "Sister Branch (Read-Only)" }
      ];
    }

    // Enrich inventory items with batch, branch, reserved, forecast defaults
    const enrichDefaults = {
      "ITM-101": { batchNo: "INS-2501B", reservedQty: 4, inTransitQty: 0, maxStock: 100, safetyStock: 20, leadTimeDays: 5, avgDailyUsage: 6, moq: 20, packSize: 10, supplierId: "SUP-03", expiryDate: addDaysIso(18), expiryWarningDays: 60, wholesalePrice: 640 },
      "ITM-102": { batchNo: "CAN-2601A", reservedQty: 2, inTransitQty: 0, maxStock: 90, safetyStock: 15, leadTimeDays: 4, avgDailyUsage: 5, moq: 10, packSize: 5, supplierId: "SUP-02", expiryDate: addDaysIso(240), expiryWarningDays: 60, wholesalePrice: 410 },
      "ITM-103": { batchNo: "AMX-2612Z", reservedQty: 10, inTransitQty: 40, maxStock: 220, safetyStock: 35, leadTimeDays: 5, avgDailyUsage: 14, moq: 25, packSize: 10, supplierId: "SUP-01", expiryDate: addDaysIso(365), expiryWarningDays: 60, wholesalePrice: 165 },
      "ITM-104": { batchNo: "GLV-2503C", reservedQty: 4, inTransitQty: 0, maxStock: 180, safetyStock: 30, leadTimeDays: 3, avgDailyUsage: 12, moq: 20, packSize: 10, supplierId: "SUP-02", expiryDate: addDaysIso(44), expiryWarningDays: 60, wholesalePrice: 295 },
      "ITM-105": { batchNo: "SUT-2604B", reservedQty: 5, inTransitQty: 0, maxStock: 80, safetyStock: 12, leadTimeDays: 4, avgDailyUsage: 3, moq: 10, packSize: 5, supplierId: "SUP-02", expiryDate: addDaysIso(420), expiryWarningDays: 90, wholesalePrice: 495 },
      "ITM-106": { batchNo: "ALB-2510A", reservedQty: 2, inTransitQty: 0, maxStock: 50, safetyStock: 10, leadTimeDays: 6, avgDailyUsage: 3, moq: 10, packSize: 5, supplierId: "SUP-03", expiryDate: addDaysIso(120), expiryWarningDays: 60, wholesalePrice: 2280 },
      "ITM-107": { batchNo: "MON-2601X", reservedQty: 0, inTransitQty: 0, maxStock: 6, safetyStock: 1, leadTimeDays: 14, avgDailyUsage: 0.1, moq: 1, packSize: 1, supplierId: "SUP-04", expiryDate: addDaysIso(1095), expiryWarningDays: 90, wholesalePrice: 91000 },
      "ITM-108": { batchNo: "NSL-2508D", reservedQty: 12, inTransitQty: 0, maxStock: 300, safetyStock: 50, leadTimeDays: 3, avgDailyUsage: 20, moq: 50, packSize: 20, supplierId: "SUP-01", expiryDate: addDaysIso(76), expiryWarningDays: 60, wholesalePrice: 42 }
    };

    (d.inventoryItems || []).forEach(it => {
      const def = enrichDefaults[it.code] || {};
      Object.keys(def).forEach(k => { if (it[k] === undefined) it[k] = def[k]; });
      if (!it.branch) it.branch = it.location || "Medora Hospital — Central Store";
      if (!it.isSisterBranch) it.isSisterBranch = false;
      if (!it.priceHistory) it.priceHistory = [{ date: addDaysIso(-30), price: it.unitPrice, by: "Arjun Mehta", scope: "Group Standard" }];
    });

    if (!d.sisterBranchStock) {
      d.sisterBranchStock = [
        { code: "ITM-101", name: "Insulin Glargine 100 IU/mL", category: "Pharmaceuticals", branch: "Sister Branch — West Wing", batchNo: "INS-2603W", currentStock: 45, reservedQty: 5, unit: "Vials", minQty: 20, unitPrice: 680, expiryDate: addDaysIso(180), status: "In Stock", isSisterBranch: true },
        { code: "ITM-102", name: "IV Cannula 20G", category: "Surgical & Consumables", branch: "Sister Branch — West Wing", batchNo: "CAN-2602W", currentStock: 60, reservedQty: 0, unit: "Boxes", minQty: 25, unitPrice: 450, expiryDate: addDaysIso(320), status: "In Stock", isSisterBranch: true },
        { code: "ITM-104", name: "Nitrile Examination Gloves (Medium)", category: "Surgical & Consumables", branch: "Sister Branch — West Wing", batchNo: "GLV-2605W", currentStock: 85, reservedQty: 10, unit: "Boxes", minQty: 40, unitPrice: 320, expiryDate: addDaysIso(290), status: "In Stock", isSisterBranch: true }
      ];
    }

    if (!d.stockRequests) {
      d.stockRequests = [
        {
          id: "SR-2026-201",
          direction: "Incoming",
          requestedBy: "Emergency Ward Lead",
          requestingDept: "Emergency Ward",
          requestingLocation: "Emergency Ward Store",
          sourceLocation: "Medora Hospital — Central Store",
          requestDate: addDaysIso(-1),
          requiredDate: addDaysIso(1),
          priority: "High",
          reason: "Weekend emergency stock top-up.",
          status: "Pending",
          items: [{ code: "ITM-102", name: "IV Cannula 20G", sourceAvailable: 12, destCurrent: 4, requestedQty: 10, approvedQty: 0, unit: "Boxes", remarks: "Urgent" }],
          history: [{ date: addDaysIso(-1), actor: "Emergency Ward Lead", note: "Submitted internal stock request." }]
        },
        {
          id: "SR-2026-202",
          direction: "Outgoing",
          requestedBy: "Arjun Mehta",
          requestingDept: "Procurement & Supply Chain",
          requestingLocation: "Pharmacy Cold Storage",
          sourceLocation: "Sister Branch — West Wing",
          requestDate: addDaysIso(-2),
          requiredDate: addDaysIso(2),
          priority: "High",
          reason: "Transfer spare insulin before new supplier delivery arrives.",
          status: "Approved",
          items: [{ code: "ITM-101", name: "Insulin Glargine 100 IU/mL", sourceAvailable: 45, destCurrent: 18, requestedQty: 20, approvedQty: 20, unit: "Vials", remarks: "Cold chain box required" }],
          history: [
            { date: addDaysIso(-2), actor: "Arjun Mehta", note: "Outgoing request sent to West Wing." },
            { date: addDaysIso(-1), actor: "West Wing Officer", note: "Approved 20 vials for transfer." }
          ]
        }
      ];
    }

    if (!d.stockTransfers) {
      d.stockTransfers = [
        {
          id: "TRF-2026-101",
          stockRequestId: "SR-2026-202",
          sourceLocation: "Sister Branch — West Wing",
          destinationLocation: "Pharmacy Cold Storage",
          dispatchDate: addDaysIso(-1),
          expectedArrival: addDaysIso(0),
          status: "In Transit",
          receivedBy: "",
          documents: ["transfer_note_101.pdf"],
          items: [
            { code: "ITM-101", name: "Insulin Glargine 100 IU/mL", batchNo: "INS-2603W", expiryDate: addDaysIso(180), approvedQty: 20, dispatchedQty: 20, receivedQty: 0, damagedQty: 0, missingQty: 0, unit: "Vials" }
          ],
          history: [
            { date: addDaysIso(-1), actor: "West Wing Officer", note: "Transfer approved & 20 vials reserved." },
            { date: addDaysIso(-1), actor: "West Wing Dispatch", note: "Packed and dispatched in cold-chain box." }
          ],
          appliedOnReceipt: false
        }
      ];
    }

    if (!d.priceChanges) {
      d.priceChanges = [
        { id: "PC-101", itemCode: "ITM-101", itemName: "Insulin Glargine 100 IU/mL", currentPrice: 680, proposedPrice: 695, branches: "All Medora Branches", effectiveDate: addDaysIso(5), updatedBy: "Arjun Mehta", status: "Pending Approval" },
        { id: "PC-102", itemCode: "ITM-104", itemName: "Nitrile Examination Gloves (Medium)", currentPrice: 320, proposedPrice: 310, branches: "All Medora Branches", effectiveDate: addDaysIso(-5), updatedBy: "Arjun Mehta", status: "Applied" }
      ];
    }

    if (!d.stockLedger) {
      d.stockLedger = [
        {
          id: "MOV-1001",
          refKey: "INIT-GRN-301-ITM-103",
          dateTime: addDaysIso(-2) + " 14:10",
          itemCode: "ITM-103",
          itemName: "Amoxicillin + Clavulanate 625mg",
          batchNo: "AMX-2612Z",
          movementType: "Purchase Receipt",
          source: "Apex Pharma Distributors",
          destination: "Medora Hospital — Central Store",
          qtyIn: 60,
          qtyOut: 0,
          closingBalance: 95,
          performedBy: "Arjun Mehta",
          refNo: "GRN-2026-301",
          notes: "Accepted receipt against PO-2026-501"
        },
        {
          id: "MOV-1002",
          refKey: "INIT-TRF-101-OUT",
          dateTime: addDaysIso(-1) + " 11:30",
          itemCode: "ITM-101",
          itemName: "Insulin Glargine 100 IU/mL",
          batchNo: "INS-2603W",
          movementType: "Stock Transfer Out",
          source: "Sister Branch — West Wing",
          destination: "In Transit → Pharmacy Cold Storage",
          qtyIn: 0,
          qtyOut: 20,
          closingBalance: 25,
          performedBy: "West Wing Dispatch",
          refNo: "TRF-2026-101",
          notes: "Dispatched in cold-chain container"
        }
      ];
    }

    if (!d.wholesaleCustomers) {
      d.wholesaleCustomers = [
        {
          id: "WC-501",
          companyName: "MetroCare Community Pharmacy",
          regNo: "REG-MC-88412",
          businessType: "Retail Pharmacy Chain",
          graTin: "C0048291042",
          fdaLicenceNo: "FDA-WS-2025-1104",
          licenceIssue: addDaysIso(-300),
          licenceExpiry: addDaysIso(240),
          contactPerson: "Suresh Menon",
          email: "orders@metrocare.demo",
          phone: "+91 98200 71201",
          registeredAddress: "19, Station Road, Metro City",
          deliveryAddress: "Warehouse 2, Station Road, Metro City",
          status: "Active",
          documents: [{ name: "FDA_Wholesale_Licence.pdf", size: "240 KB", type: "application/pdf", dataUrl: "" }, { name: "GRA_TIN_Certificate.pdf", size: "180 KB", type: "application/pdf", dataUrl: "" }]
        },
        {
          id: "WC-502",
          companyName: "Sunrise Clinic & Dispensary",
          regNo: "REG-SC-44291",
          businessType: "Private Clinic",
          graTin: "C0091827364",
          fdaLicenceNo: "FDA-WS-2024-0982",
          licenceIssue: addDaysIso(-400),
          licenceExpiry: addDaysIso(-12),
          contactPerson: "Dr. Priya Nair",
          email: "supply@sunriseclinic.demo",
          phone: "+91 98200 88219",
          registeredAddress: "7, Park Street, Metro City",
          deliveryAddress: "7, Park Street, Metro City",
          status: "Licence Expired",
          documents: [{ name: "Expired_FDA_Licence.pdf", size: "210 KB", type: "application/pdf", dataUrl: "" }]
        },
        {
          id: "WC-503",
          companyName: "HealthBridge Medicals Ltd",
          regNo: "REG-HB-91022",
          businessType: "Regional Distributor",
          graTin: "C0073819201",
          fdaLicenceNo: "FDA-WS-2026-2240",
          licenceIssue: addDaysIso(-20),
          licenceExpiry: addDaysIso(345),
          contactPerson: "Anil Verma",
          email: "procurement@healthbridge.demo",
          phone: "+91 98200 99310",
          registeredAddress: "102, Commerce Hub, Metro City",
          deliveryAddress: "Dock 4, Commerce Hub, Metro City",
          status: "Pending Verification",
          documents: []
        }
      ];
    }

    if (!d.wholesalePricing) {
      d.wholesalePricing = (d.inventoryItems || []).slice(0, 6).map(it => ({
        code: it.code,
        name: it.name,
        wholesalePrice: it.wholesalePrice || Math.round(it.unitPrice * 0.9),
        moq: it.moq || 10,
        bulkDiscountPct: 5,
        effectiveDate: addDaysIso(-15),
        status: "Active",
        history: [{ date: addDaysIso(-15), price: it.wholesalePrice || Math.round(it.unitPrice * 0.9), by: "Arjun Mehta" }]
      }));
    }

    if (!d.wholesaleOrders) {
      d.wholesaleOrders = [
        {
          id: "WO-2026-701",
          customerId: "WC-501",
          companyName: "MetroCare Community Pharmacy",
          orderDate: addDaysIso(-3),
          deliveryDate: addDaysIso(1),
          dispatchWarehouse: "Medora Hospital — Central Store",
          deliveryAddress: "Warehouse 2, Station Road, Metro City",
          paymentTerms: "Net 30 Days",
          paymentStatus: "Invoiced",
          status: "Dispatched",
          instructions: "Attach FDA wholesale batch sheet.",
          items: [
            { code: "ITM-103", name: "Amoxicillin + Clavulanate 625mg", batchNo: "AMX-2612Z", expiryDate: addDaysIso(365), qty: 30, unitPrice: 165, discount: 5 }
          ],
          subtotal: 4950,
          discountTotal: 247.5,
          taxTotal: 564.3,
          grandTotal: 5266.8,
          stockDeducted: true
        }
      ];
    }

    if (!d.dismissedForecasts) d.dismissedForecasts = [];
    return d;
  }

  DataStore.get = function () {
    const d = _origGet();
    return ensureModuleData(d);
  };

  DataStore.recordStockMovement = function (entry) {
    const d = this.get();
    if (!d.stockLedger) d.stockLedger = [];
    if (entry.refKey && d.stockLedger.some(m => m.refKey === entry.refKey)) {
      return false; // Prevent duplicate stock transaction
    }
    const now = new Date();
    const dateTime = now.toISOString().slice(0, 10) + " " + now.toTimeString().slice(0, 5);
    const id = this.nextId("MOV", d.stockLedger);
    d.stockLedger.unshift({
      id,
      refKey: entry.refKey || "",
      dateTime,
      itemCode: entry.itemCode || "",
      itemName: entry.itemName || "",
      batchNo: entry.batchNo || "—",
      movementType: entry.movementType || "Stock Adjustment",
      source: entry.source || "—",
      destination: entry.destination || "—",
      qtyIn: Number(entry.qtyIn || 0),
      qtyOut: Number(entry.qtyOut || 0),
      closingBalance: Number(entry.closingBalance || 0),
      performedBy: entry.performedBy || (window.Auth && Auth.getCurrentUser()?.name) || "Procurement Officer",
      refNo: entry.refNo || "—",
      notes: entry.notes || ""
    });
    this.save();
    return true;
  };

  DataStore.exportCsv = function (filename, headers, rows) {
    const escCsv = (v) => `"${String(v === undefined || v === null ? "" : v).replace(/"/g, '""')}"`;
    const lines = [headers.map(escCsv).join(",")].concat(rows.map(r => r.map(escCsv).join(",")));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
})();

/* ---------- PROCU-P1-008 & PROCU-P1-009 ADDITIONS ---------- */
(function () {
  const _prevGet = DataStore.get.bind(DataStore);

  function addDays(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  DataStore.get = function () {
    const d = _prevGet();
    if (!d.verificationRecords) {
      d.verificationRecords = [
        {
          id: "VER-2026-101",
          itemCode: "ITM-101",
          medicineName: "Insulin Glargine 100 IU/mL",
          batchNo: "INS-2501B",
          serialNo: "SN-904812773",
          gtin: "08901234567891",
          manufacturer: "BioNova Therapeutics",
          supplier: "BioCold Healthcare Logistics",
          receivedQty: 20,
          receivedDate: addDays(-1),
          expiryDate: addDays(180),
          grnRef: "GRN-2026-298",
          status: "Pending Verification",
          method: "",
          registryRef: "",
          verifiedBy: "",
          verifiedAt: "",
          notes: "High-risk biologic requires authenticity check before release."
        },
        {
          id: "VER-2026-102",
          itemCode: "ITM-103",
          medicineName: "Amoxicillin + Clavulanate 625mg",
          batchNo: "AMX-2612Z",
          serialNo: "SN-883710221",
          gtin: "08909876543210",
          manufacturer: "MediTrust Labs",
          supplier: "Apex Pharma Distributors",
          receivedQty: 60,
          receivedDate: addDays(-2),
          expiryDate: addDays(365),
          grnRef: "GRN-2026-301",
          status: "Verified",
          method: "GS1 Scan + Registry Check (Demo)",
          registryRef: "REG-SIM-774102",
          verifiedBy: "Arjun Mehta",
          verifiedAt: addDays(-2) + " 14:35",
          notes: "Authenticity confirmed against simulated manufacturer registry."
        },
        {
          id: "VER-2026-103",
          itemCode: "ITM-106",
          medicineName: "Albumin Human 20% (100mL)",
          batchNo: "ALB-2599X",
          serialNo: "SN-001129944",
          gtin: "08905556667771",
          manufacturer: "GlobalBio Pharma",
          supplier: "BioCold Healthcare Logistics",
          receivedQty: 6,
          receivedDate: addDays(-3),
          expiryDate: addDays(220),
          grnRef: "GRN-2026-295",
          status: "Failed Verification",
          method: "Barcode + Scratch-Card PIN (Demo)",
          registryRef: "REG-SIM-FAIL-009",
          verifiedBy: "Arjun Mehta",
          verifiedAt: addDays(-3) + " 16:12",
          notes: "Serial mismatch flagged by simulated registry. Stock quarantined."
        }
      ];
    }

    if (!d.verificationIncidents) {
      d.verificationIncidents = [
        {
          id: "INC-2026-01",
          verId: "VER-2026-103",
          medicineName: "Albumin Human 20% (100mL)",
          batchNo: "ALB-2599X",
          manufacturer: "GlobalBio Pharma",
          supplier: "BioCold Healthcare Logistics",
          affectedQty: 6,
          failureReason: "Serial number not found in manufacturer registry (Suspected Counterfeit — Demo).",
          reportedBy: "Arjun Mehta",
          dateTime: addDays(-3) + " 16:12",
          investigationStatus: "Compliance Review Pending",
          documents: ["batch_photo_ALB2599X.jpg"],
          complianceRemarks: "Affected stock locked from dispensing, transfers, and wholesale distribution."
        }
      ];
    }

    if (!d.verificationHistory) {
      d.verificationHistory = [
        {
          id: "VH-501",
          verId: "VER-2026-102",
          medicineName: "Amoxicillin + Clavulanate 625mg",
          batchNo: "AMX-2612Z",
          method: "GS1 Scan + Registry Check (Demo)",
          result: "Verified",
          verifiedBy: "Arjun Mehta",
          dateTime: addDays(-2) + " 14:35",
          registryRef: "REG-SIM-774102"
        },
        {
          id: "VH-502",
          verId: "VER-2026-103",
          medicineName: "Albumin Human 20% (100mL)",
          batchNo: "ALB-2599X",
          method: "Barcode + Scratch-Card PIN (Demo)",
          result: "Failed Verification",
          verifiedBy: "Arjun Mehta",
          dateTime: addDays(-3) + " 16:12",
          registryRef: "REG-SIM-FAIL-009"
        }
      ];
    }

    if (!d.reportHistory) {
      d.reportHistory = [
        {
          id: "RPT-101",
          title: "Procurement Spend Report",
          dateRange: `${addDays(-30)} to ${addDays(0)}`,
          filters: "All Departments, All Suppliers",
          generatedBy: "Arjun Mehta",
          generatedAt: addDays(-1) + " 17:00"
        }
      ];
    }
    return d;
  };
})();
