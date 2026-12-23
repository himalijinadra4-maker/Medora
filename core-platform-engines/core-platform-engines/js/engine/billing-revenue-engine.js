/**
 * CORE-P1-009 — BILLING & REVENUE ENGINE
 * Priority: Medium | Dependency: CORE-4 (Professional Identity & Permissions)
 *
 * Centralized billing calculation, fee, discount, and revenue-sharing logic.
 * - No hardcoded unapproved financial percentages; rules are injected via configureRules().
 * - Precise integer minor-unit arithmetic (cents/pesewas) to avoid float drift.
 * - Duplicate transaction prevention using idempotency key.
 * - Blocks billing transactions when offline.
 * - Internal revenue distribution exposed ONLY to authorized finance callers.
 * - No separate billing portal or sidebar menu.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_billing_tx_v1";

  // Money helper: convert to integer minor units and back
  const toMinor = (amount) => Math.round((Number(amount) || 0) * 100);
  const fromMinor = (minor) => Number((minor / 100).toFixed(2));

  const BillingEngine = {
    _transactions: [],
    _seenKeys: new Set(),
    _initialized: false,

    /**
     * Configurable financial rules. All rates default to 0 until approved policy
     * rules are explicitly loaded via configureRules().
     */
    _rules: {
      configured: false,
      currency: "GHS",
      platformFeeType: "percentage", // "fixed" | "percentage"
      platformFeeValue: 0,
      taxRatePercent: 0,
      allowDiscountStacking: false,
      minPayableMinor: 0,
      revenueShares: {
        hospitalPercent: 0,
        professionalPercent: 0,
        platformPercent: 0
      },
      note: "Unconfigured placeholder. Load approved contractual rates via configureRules()."
    },

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          this._transactions = JSON.parse(raw);
          this._transactions.forEach(t => { if (t.idempotencyKey) this._seenKeys.add(t.idempotencyKey); });
        }
      } catch (e) {
        this._transactions = [];
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._transactions));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    /**
     * Load approved contractual fee/tax/revenue rules from backend config.
     */
    configureRules(rules = {}) {
      this._rules = Object.assign({}, this._rules, rules, { configured: true });
      return this._rules;
    },

    getRules() {
      return JSON.parse(JSON.stringify(this._rules));
    },

    /**
     * Calculate exact billing breakdown using minor-unit integer math.
     */
    calculateBreakdown({ serviceCharges = [], discounts = [], amountPaid = 0, isAuthorizedFinance = false }) {
      const subtotalMinor = serviceCharges.reduce((sum, item) => sum + toMinor(item.amount), 0);

      // Discount rules: enforce stacking policy and minimum payable guard
      const appliedDiscounts = this._rules.allowDiscountStacking ? discounts : discounts.slice(0, 1);
      let discountMinor = 0;
      for (const d of appliedDiscounts) {
        if (d.type === "percentage") {
          discountMinor += Math.round((subtotalMinor * (Number(d.value) || 0)) / 100);
        } else {
          discountMinor += toMinor(d.value);
        }
      }
      const maxDiscount = Math.max(0, subtotalMinor - this._rules.minPayableMinor);
      discountMinor = Math.min(discountMinor, maxDiscount);

      const afterDiscountMinor = Math.max(0, subtotalMinor - discountMinor);

      // Platform fee (fixed or percentage)
      const feeMinor = this._rules.platformFeeType === "fixed"
        ? toMinor(this._rules.platformFeeValue)
        : Math.round((afterDiscountMinor * (Number(this._rules.platformFeeValue) || 0)) / 100);

      // Taxes
      const taxMinor = Math.round(((afterDiscountMinor + feeMinor) * (Number(this._rules.taxRatePercent) || 0)) / 100);

      const finalMinor = Math.max(this._rules.minPayableMinor, afterDiscountMinor + feeMinor + taxMinor);
      const paidMinor = Math.min(finalMinor, toMinor(amountPaid));
      const balanceMinor = Math.max(0, finalMinor - paidMinor);

      const breakdown = {
        currency: this._rules.currency,
        rulesConfigured: this._rules.configured,
        serviceCharges: serviceCharges.map(s => ({ label: s.label, amount: fromMinor(toMinor(s.amount)) })),
        subtotal: fromMinor(subtotalMinor),
        applicableDiscounts: fromMinor(discountMinor),
        applicablePlatformFees: fromMinor(feeMinor),
        applicableTaxes: fromMinor(taxMinor),
        finalPayableAmount: fromMinor(finalMinor),
        amountPaid: fromMinor(paidMinor),
        outstandingBalance: fromMinor(balanceMinor)
      };

      // Revenue distribution ONLY for authorized finance callers
      if (isAuthorizedFinance && this._rules.configured) {
        const rs = this._rules.revenueShares;
        const hospitalMinor = Math.round((finalMinor * (rs.hospitalPercent || 0)) / 100);
        const profMinor = Math.round((finalMinor * (rs.professionalPercent || 0)) / 100);
        const platformMinor = Math.max(0, finalMinor - hospitalMinor - profMinor);
        breakdown.revenueDistribution = {
          hospitalShare: fromMinor(hospitalMinor),
          professionalShare: fromMinor(profMinor),
          platformShare: fromMinor(platformMinor),
          reconciled: (hospitalMinor + profMinor + platformMinor) === finalMinor
        };
      }

      return breakdown;
    },

    /**
     * Record a context-aware billing transaction (blocked offline, duplicate-safe).
     */
    recordTransaction({ idempotencyKey, serviceCharges, discounts, amountPaid = 0, insuranceClaimRef = "", isAuthorizedFinance = false }) {
      this.init();
      if (this._isOffline()) {
        return { ok: false, reason: "offline_blocked", message: "Billing transactions are blocked while offline." };
      }
      if (!idempotencyKey) {
        return { ok: false, reason: "missing_key", message: "Transaction reference / idempotency key is required." };
      }
      if (this._seenKeys.has(idempotencyKey)) {
        return { ok: false, reason: "duplicate_transaction", message: "Duplicate billing transaction prevented." };
      }

      const activeCtx = global.CoreContextEngine
        ? CoreContextEngine.getActiveContext()
        : { id: "CTX-HOSP-001", name: "Medora Hospital", type: "Hospital" };

      const breakdown = this.calculateBreakdown({ serviceCharges, discounts, amountPaid, isAuthorizedFinance: true });
      const tx = {
        transactionRef: "TX-" + (90001 + this._transactions.length),
        idempotencyKey,
        contextId: activeCtx.id,
        accountName: activeCtx.name,
        contextType: activeCtx.type,
        insuranceClaimRef: insuranceClaimRef || null,
        breakdown,
        timestamp: new Date().toISOString()
      };

      this._transactions.unshift(tx);
      this._seenKeys.add(idempotencyKey);
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-009 Billing",
          activityType: "Billing",
          action: "Billing Transaction Recorded",
          recordRef: tx.transactionRef,
          facility: activeCtx.name,
          details: `Final: ${breakdown.currency} ${breakdown.finalPayableAmount} (Paid: ${breakdown.amountPaid}).`
        });
      }

      // Strip revenue distribution from response if caller is not authorized finance
      const safeBreakdown = Object.assign({}, breakdown);
      if (!isAuthorizedFinance) delete safeBreakdown.revenueDistribution;
      return { ok: true, transaction: Object.assign({}, tx, { breakdown: safeBreakdown }) };
    },

    getTransactions(applyContext = true) {
      this.init();
      return applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(this._transactions)
        : this._transactions.slice();
    }
  };

  global.CoreBillingEngine = BillingEngine;
})(window);
