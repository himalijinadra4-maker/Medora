/**
 * CORE-P1-018 — SHARED INVENTORY FORECASTING & REPLENISHMENT ENGINE
 * Priority: High | Dependency: CORE-16 (Data Warehouse Management)
 *
 * Centralized forecasting engine shared by Pharmacy, Procurement, Warehouse,
 * Inventory Management, and Group Procurement.
 * No separate sidebar menu inside Core Platform Engines.
 *
 * Formulas:
 *  - Reorder Point = (Average Daily Usage × Supplier Lead Time) + Safety Stock
 *  - Suggested Order Quantity = max(0, Maximum Target Stock − Projected Available Stock)
 *
 * Expiry-aware: excludes expired/unusable batches and flags soon-to-expire stock (FEFO).
 * Offline: returns latest saved forecast with outdated warning timestamp.
 * Never automatically places purchase orders without human review.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_inventory_forecast_v1";

  const DEFAULT_ITEMS = [
    {
      code: "MED-PCM-500",
      name: "Paracetamol 500 mg Tablet",
      category: "Analgesic",
      department: "Pharmacy",
      location: "Main Dispensary",
      contextId: "CTX-HOSP-001",
      supplier: "MedLife Pharma Distributors",
      leadTimeDays: 7,
      avgDeliveryDays: 6.5,
      onTimeRate: "94%",
      pendingPO: 0,
      avgDailyUsage: 50,
      reservedStock: 0,
      safetyStock: 100,
      minStock: 200,
      maxStock: 1000,
      moq: 100,
      packSize: 100,
      unitCost: 0.25,
      expiryWarningDays: 60,
      batches: [
        { batchNo: "B-104", qty: 200, expiresAt: "2027-06-30", usable: true }
      ]
    },
    {
      code: "MED-AMX-500",
      name: "Amoxicillin 500 mg Capsule",
      category: "Antibiotic",
      department: "Pharmacy",
      location: "Central Store",
      contextId: "CTX-HOSP-001",
      supplier: "Apex Healthcare Supplies",
      leadTimeDays: 5,
      avgDeliveryDays: 5.2,
      onTimeRate: "89%",
      pendingPO: 200,
      avgDailyUsage: 30,
      reservedStock: 20,
      safetyStock: 90,
      minStock: 150,
      maxStock: 600,
      moq: 100,
      packSize: 50,
      unitCost: 0.60,
      expiryWarningDays: 45,
      batches: [
        { batchNo: "A-201", qty: 120, expiresAt: "2027-01-15", usable: true }, // expiring soon
        { batchNo: "A-190", qty: 40, expiresAt: "2026-11-01", usable: false }  // expired excluded
      ]
    },
    {
      code: "CON-GLV-M",
      name: "Surgical Gloves (Medium, Box)",
      category: "Consumables",
      department: "Warehouse",
      location: "Main Warehouse",
      contextId: "CTX-HOSP-002",
      supplier: "SafeCare Medicals",
      leadTimeDays: 4,
      avgDeliveryDays: 4.0,
      onTimeRate: "97%",
      pendingPO: 0,
      avgDailyUsage: 10,
      reservedStock: 5,
      safetyStock: 25,
      minStock: 40,
      maxStock: 150,
      moq: 20,
      packSize: 10,
      unitCost: 4.50,
      expiryWarningDays: 90,
      batches: [
        { batchNo: "G-88", qty: 140, expiresAt: "2028-04-01", usable: true }
      ]
    }
  ];

  const InventoryForecastEngine = {
    _state: null,
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._state = raw
          ? JSON.parse(raw)
          : {
              items: JSON.parse(JSON.stringify(DEFAULT_ITEMS)),
              lastCalculatedAt: new Date().toISOString(),
              configHistory: []
            };
      } catch (e) {
        this._state = { items: JSON.parse(JSON.stringify(DEFAULT_ITEMS)), lastCalculatedAt: new Date().toISOString(), configHistory: [] };
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._state));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    /**
     * Compute expiry-aware statistical forecast for one item.
     */
    calculateItemForecast(item, forecastDays = 30) {
      const now = Date.now();
      const warnMs = (item.expiryWarningDays || 60) * 86400000;

      // Sort batches FEFO (earliest expiry first)
      const usableBatches = (item.batches || [])
        .filter(b => b.usable && new Date(b.expiresAt).getTime() > now)
        .sort((a, b) => new Date(a.expiresAt) - new Date(b.expiresAt));

      const availableStock = usableBatches.reduce((sum, b) => sum + Number(b.qty || 0), 0);
      const expiringSoonQty = usableBatches
        .filter(b => new Date(b.expiresAt).getTime() - now <= warnMs)
        .reduce((sum, b) => sum + Number(b.qty || 0), 0);

      const projectedAvailable = Math.max(0, availableStock - (item.reservedStock || 0) + (item.pendingPO || 0));
      const expectedDemand = Math.round((item.avgDailyUsage || 0) * forecastDays);
      const daysRemaining = item.avgDailyUsage > 0 ? Math.floor(availableStock / item.avgDailyUsage) : 999;

      // Exact formula: Reorder Point = (Average Daily Usage × Supplier Lead Time) + Safety Stock
      const reorderPoint = Math.round((item.avgDailyUsage * item.leadTimeDays) + (item.safetyStock || 0));

      // Exact formula: Suggested Order Qty = max(0, Max Target Stock − Projected Available Stock)
      let rawSuggested = Math.max(0, (item.maxStock || 0) - projectedAvailable);
      if (rawSuggested > 0 && item.moq && rawSuggested < item.moq) rawSuggested = item.moq;
      if (rawSuggested > 0 && item.packSize && item.packSize > 1) {
        rawSuggested = Math.ceil(rawSuggested / item.packSize) * item.packSize;
      }

      let status = "Sufficient Stock";
      if (availableStock <= 0) status = "Out of Stock";
      else if (availableStock <= item.minStock * 0.5) status = "Low Stock";
      else if (projectedAvailable <= reorderPoint) status = "Reorder Required";
      else if (expiringSoonQty > 0) status = "Expiring Soon";
      else if (availableStock > item.maxStock) status = "Excess Stock";

      let reason = "Stock covers expected demand and supplier lead time.";
      if (daysRemaining < item.leadTimeDays) {
        reason = `Current stock may run out in ${daysRemaining} days before the ${item.leadTimeDays}-day supplier delivery. Review and request additional stock.`;
      } else if (status === "Expiring Soon") {
        reason = `${expiringSoonQty} units expiring soon. Use earliest-expiring batch first (FEFO) before ordering more.`;
      } else if (status === "Reorder Required") {
        reason = `Projected stock (${projectedAvailable}) is at or below reorder point (${reorderPoint}).`;
      }

      return {
        code: item.code,
        name: item.name,
        category: item.category,
        department: item.department,
        location: item.location,
        supplier: item.supplier,
        leadTimeDays: item.leadTimeDays,
        avgDeliveryDays: item.avgDeliveryDays,
        onTimeRate: item.onTimeRate,
        pendingPO: item.pendingPO,
        availableStock,
        expiringSoonQty,
        avgDailyUsage: item.avgDailyUsage,
        expectedDemand,
        daysRemaining,
        minStock: item.minStock,
        maxStock: item.maxStock,
        safetyStock: item.safetyStock,
        reorderPoint,
        suggestedOrderQty: status === "Expiring Soon" && daysRemaining >= item.leadTimeDays ? 0 : rawSuggested,
        estimatedCost: Number((rawSuggested * (item.unitCost || 0)).toFixed(2)),
        status,
        reason,
        fifoBatchFirst: usableBatches[0] ? usableBatches[0].batchNo : "None"
      };
    },

    getForecast({ forecastDays = 30, applyContext = true } = {}) {
      this.init();
      const offline = this._isOffline();
      const items = applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(this._state.items)
        : this._state.items.slice();

      if (!offline) {
        this._state.lastCalculatedAt = new Date().toISOString();
        this._save();
      }

      return {
        offline,
        outdatedWarning: offline
          ? `Offline: showing last approved forecast from ${this._state.lastCalculatedAt.slice(0, 16).replace("T", " ")}.`
          : null,
        forecastDays,
        method: "Statistical (Phase 1 — AI-ready architecture inactive)",
        lastCalculatedAt: this._state.lastCalculatedAt,
        rows: items.map(item => this.calculateItemForecast(item, forecastDays))
      };
    },

    getReorderSuggestions(forecastDays = 30) {
      const fc = this.getForecast({ forecastDays });
      return fc.rows.filter(r => r.suggestedOrderQty > 0 || r.status === "Expiring Soon" || r.daysRemaining < r.leadTimeDays);
    },

    updateItemLimits(code, updates) {
      this.init();
      if (this._isOffline()) return { ok: false, message: "Online connection required to update stock limits." };
      const item = this._state.items.find(i => i.code === code);
      if (!item) return { ok: false, message: "Item not found." };
      Object.assign(item, updates);
      this._state.configHistory.unshift({
        timestamp: new Date().toISOString(),
        code,
        updates,
        by: (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Inventory Manager"
      });
      this._save();
      return { ok: true, item };
    }
  };

  global.CoreInventoryForecast = InventoryForecastEngine;
})(window);
