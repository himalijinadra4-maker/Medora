/**
 * CORE-P1-002 — CONTEXT ENGINE
 * Priority: Medium | Shared platform service across Medora portals.
 *
 * Manages active working context (Hospital or Independent Practice).
 * - Integrated into the shared navbar (no separate sidebar menu).
 * - Supports multi-context switching with confirmation & audible chime.
 * - Single-hospital users auto-select their hospital with switcher hidden.
 * - Blocks context switching while offline (read-only offline policy).
 * - Maintains session isolation and context switch history.
 * - Clear previous context volatile cache on switch.
 */

(function (global) {
  "use strict";

  const CONTEXT_KEY = "medora_core_active_context_v1";
  const HISTORY_KEY = "medora_core_context_history_v1";

  const DEMO_CONTEXTS = [
    {
      id: "CTX-HOSP-001",
      type: "Hospital",
      name: "Medora Hospital",
      code: "MH-MAIN",
      location: "Main Campus",
      retentionPolicyYears: 7
    },
    {
      id: "CTX-HOSP-002",
      type: "Hospital",
      name: "Medora Heart & Care Center",
      code: "MH-CARD",
      location: "East Wing Annex",
      retentionPolicyYears: 10
    },
    {
      id: "CTX-PRAC-001",
      type: "Independent Practice",
      name: "Deshmukh Health Clinic",
      code: "IND-DHC",
      location: "Independent Practice",
      retentionPolicyYears: 5
    }
  ];

  const ContextEngine = {
    _contexts: DEMO_CONTEXTS,
    _activeContextId: null,
    _singleContextMode: true,
    _volatileCache: {},
    _history: [],
    _listeners: [],
    _initialized: false,

    init(options = {}) {
      if (this._initialized) return this;
      this._initialized = true;

      if (typeof options.singleContextMode === "boolean") {
        this._singleContextMode = options.singleContextMode;
      }

      // Load history
      try {
        const rawHist = localStorage.getItem(HISTORY_KEY);
        if (rawHist) this._history = JSON.parse(rawHist);
      } catch (e) {
        this._history = [];
      }

      // Load saved active context or default to first authorized context
      const savedId = localStorage.getItem(CONTEXT_KEY);
      const match = this._contexts.find(c => c.id === savedId);
      if (match && !this._singleContextMode) {
        this._activeContextId = match.id;
      } else {
        this._activeContextId = this._contexts[0].id;
        this._saveActive();
      }

      // Update header facility text if present
      this.renderNavbarIndicator();
      return this;
    },

    _saveActive() {
      try {
        localStorage.setItem(CONTEXT_KEY, this._activeContextId);
      } catch (e) {}
    },

    _saveHistory() {
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(this._history.slice(0, 50)));
      } catch (e) {}
    },

    isSingleContext() {
      return this._singleContextMode || this._contexts.length <= 1;
    },

    getAvailableContexts() {
      return this._contexts.slice();
    },

    getActiveContext() {
      return this._contexts.find(c => c.id === this._activeContextId) || this._contexts[0];
    },

    getActiveContextId() {
      return this.getActiveContext().id;
    },

    getHistory() {
      return this._history.slice();
    },

    /**
     * Filter any list of records to the active context.
     * Records without a contextId remain visible in global/shared scope.
     */
    filterByContext(records, contextKey = "contextId") {
      if (!Array.isArray(records)) return [];
      const activeId = this.getActiveContextId();
      const activeName = this.getActiveContext().name;
      return records.filter(r => {
        if (!r) return false;
        if (!r[contextKey] && !r.hospital && !r.facility) return true;
        return r[contextKey] === activeId || r.hospital === activeName || r.facility === activeName;
      });
    },

    isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    /**
     * Request a context switch with confirmation modal.
     * Strictly blocked when offline.
     */
    requestSwitch(targetContextId) {
      if (this.isSingleContext()) return;
      if (targetContextId === this._activeContextId) return;

      if (this.isOffline()) {
        if (global.App) {
          App.showToast(
            "Offline — Switch Blocked",
            "Context switching is disabled while offline. Reconnect to switch hospitals or practices.",
            "warning"
          );
        }
        return;
      }

      const target = this._contexts.find(c => c.id === targetContextId);
      const current = this.getActiveContext();
      if (!target) return;

      if (global.App && typeof App.openModal === "function") {
        App.openModal(
          "Confirm Context Switch",
          `
            <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
              <p style="margin-bottom:10px;">You are switching your active working context:</p>
              <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
                <div style="margin-bottom:6px;"><strong>Current:</strong> ${current.name} (${current.type})</div>
                <div><strong>New:</strong> ${target.name} (${target.type})</div>
              </div>
              <p style="margin:0; font-size:12px; color:#6B7280;">
                Previous context data cached in this session will be cleared and all lists will reload for the selected workspace.
              </p>
            </div>
          `,
          `
            <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="CoreContextEngine.confirmSwitch('${target.id}')">Confirm Switch</button>
          `
        );
      }
    },

    confirmSwitch(targetContextId) {
      if (this.isOffline()) {
        if (global.App) {
          App.closeModal();
          App.showToast("Offline — Switch Blocked", "Cannot switch context while offline.", "warning");
        }
        return false;
      }

      const previous = this.getActiveContext();
      const target = this._contexts.find(c => c.id === targetContextId);
      if (!target || target.id === previous.id) {
        if (global.App) App.closeModal();
        return false;
      }

      // 1. Clear previous context volatile session state (data isolation)
      this._volatileCache = {};
      try {
        sessionStorage.removeItem("medora_core_ctx_cache");
      } catch (e) {}

      // 2. Apply new active context
      this._activeContextId = target.id;
      this._saveActive();

      // 3. Record context switch history
      const actor = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Platform User";
      this._history.unshift({
        id: "CSW-" + (1000 + this._history.length + 1),
        timestamp: new Date().toISOString(),
        actor,
        fromContext: previous.name,
        fromType: previous.type,
        toContext: target.name,
        toType: target.type,
        status: "Switched"
      });
      this._saveHistory();

      // 4. Audit log
      if (global.DataStore && typeof DataStore.logActivity === "function") {
        DataStore.logActivity(
          "Context Switched",
          `Switched active context from ${previous.name} to ${target.name} (${target.type}).`,
          "context"
        );
      }

      // 5. Update navbar indicator & play audible notification
      this.renderNavbarIndicator();
      this.playSwitchChime();

      if (global.App) {
        App.closeModal();
        App.showToast(
          "Context Switched",
          `Now working under ${target.name} (${target.type}). Workspace refreshed.`,
          "success"
        );
      }

      // 6. Notify subscribers to refresh active view
      this._notify();
      return true;
    },

    playSwitchChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(660, now);
        gain1.gain.setValueAtTime(0.10, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.14);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(880, now + 0.11);
        gain2.gain.setValueAtTime(0.13, now + 0.11);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.11);
        osc2.stop(now + 0.30);
      } catch (e) {
        // Audio not available in environment
      }
    },

    renderNavbarIndicator() {
      const slot = document.getElementById("contextIndicatorSlot");
      if (!slot) return;
      const active = this.getActiveContext();
      const offline = this.isOffline();

      if (this.isSingleContext()) {
        slot.innerHTML = `
          <div class="header-select-wrapper" title="Active Context: ${active.name} (${active.type})" style="cursor:default; padding-right:12px;">
            <i data-lucide="building-2"></i>
            <span id="activeFacilityNameText" style="font-size:13px; font-weight:600; color:#111827; white-space:nowrap;">${active.name}</span>
          </div>
        `;
      } else {
        slot.innerHTML = `
          <div style="position:relative;" id="contextMenuWrap">
            <button type="button" id="contextSwitchBtn" class="header-select-wrapper" title="Active Working Context (${active.type})"
              style="cursor:${offline ? 'not-allowed' : 'pointer'}; padding:0 10px; height:34px; border:1px solid #E5E7EB; border-radius:7px; background:#FFFFFF; display:inline-flex; align-items:center; gap:7px; font-family:inherit; opacity:${offline ? '0.75' : '1'};"
              onclick="CoreContextEngine.toggleMenu(event)">
              <i data-lucide="${active.type === 'Independent Practice' ? 'briefcase-medical' : 'building-2'}" style="width:14px; height:14px; color:#374151;"></i>
              <span id="activeFacilityNameText" style="font-size:12.5px; font-weight:600; color:#111827; white-space:nowrap;">${active.name}</span>
              <span style="font-size:10px; font-weight:600; color:#6B7280; background:#F3F4F6; padding:1px 6px; border-radius:4px;">${active.type === 'Independent Practice' ? 'Practice' : 'Hospital'}</span>
              <i data-lucide="chevron-down" style="width:13px; height:13px; color:#6B7280;"></i>
            </button>
            <div id="contextDropdownMenu" class="hidden" style="position:absolute; top:calc(100% + 6px); left:0; width:260px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:10px; box-shadow:0 10px 25px rgba(0,0,0,0.12); padding:6px; z-index:760;">
              <div style="padding:6px 8px; font-size:10.5px; font-weight:700; color:#6B7280; text-transform:uppercase; border-bottom:1px solid #F3F4F6; margin-bottom:4px;">
                Switch Active Context ${offline ? '(Disabled Offline)' : ''}
              </div>
              ${this._contexts.map(c => {
                const isActive = c.id === active.id;
                return `
                  <button type="button" onclick="CoreContextEngine.handleSelectClick('${c.id}')"
                    style="width:100%; padding:8px 10px; border:none; border-radius:7px; background:${isActive ? '#F3F4F6' : 'transparent'}; text-align:left; cursor:${offline && !isActive ? 'not-allowed' : 'pointer'}; font-family:inherit; display:flex; align-items:center; justify-content:space-between; gap:8px;"
                    onmouseover="if(!${isActive}) this.style.background='#F9FAFB'"
                    onmouseout="if(!${isActive}) this.style.background='transparent'">
                    <div>
                      <div style="font-size:12.5px; font-weight:${isActive ? '700' : '500'}; color:#111827;">${c.name}</div>
                      <div style="font-size:11px; color:#6B7280;">${c.type} &middot; ${c.location}</div>
                    </div>
                    ${isActive ? '<span style="font-size:10.5px; font-weight:700; color:#111827;">Active</span>' : ''}
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }

      if (global.lucide) lucide.createIcons();
    },

    toggleMenu(e) {
      if (e) e.stopPropagation();
      const menu = document.getElementById("contextDropdownMenu");
      if (!menu) return;
      menu.classList.toggle("hidden");
    },

    handleSelectClick(contextId) {
      const menu = document.getElementById("contextDropdownMenu");
      if (menu) menu.classList.add("hidden");
      this.requestSwitch(contextId);
    },

    subscribe(fn) {
      if (typeof fn === "function") this._listeners.push(fn);
    },

    _notify() {
      const ctx = this.getActiveContext();
      for (const fn of this._listeners) {
        try { fn(ctx); } catch (e) {}
      }
    }
  };

  global.CoreContextEngine = ContextEngine;
})(window);
