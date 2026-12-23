/**
 * MEDORA-UI-INIT.JS — Safe Lucide Icon Auto-Refresh & Cross-Tab Event Adapter
 * Ensures dynamically rendered <i data-lucide="..."> elements render after route,
 * modal, dropdown, table, and settings tab changes without duplicate init loops.
 */
(function (global) {
  "use strict";

  let timer = null;
  function refreshLucide() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      try {
        if (global.lucide && typeof global.lucide.createIcons === "function") {
          global.lucide.createIcons();
        }
      } catch (_err) {}
    }, 60);
  }

  function start() {
    refreshLucide();
    global.addEventListener("hashchange", refreshLucide);

    if (typeof global.MutationObserver === "function" && global.document && global.document.body) {
      const obs = new global.MutationObserver(function (mutations) {
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.nodeType === 1 && (
              (node.hasAttribute && node.hasAttribute("data-lucide")) ||
              (node.querySelector && node.querySelector("i[data-lucide]"))
            )) {
              refreshLucide();
              return;
            }
          }
        }
      });
      obs.observe(global.document.body, { childList: true, subtree: true });
    }

    if (global.MedoraBridge && typeof global.MedoraBridge.subscribe === "function") {
      global.MedoraBridge.subscribe(function (payload) {
        try {
          applyHospitalConfig();
          refreshBridgeNotifList();
          global.document.dispatchEvent(new CustomEvent("medora:bridge-update", { detail: payload }));
        } catch (_err) {}
      });
    }
    applyHospitalConfig();
    refreshBridgeNotifList();
  }

  function applyHospitalConfig() {
    if (!global.MedoraBridge || typeof global.MedoraBridge.findById !== "function") return;
    const cfg = global.MedoraBridge.findById("hospitalConfig", "MEDORA-HOSPITAL-CONFIG");
    if (!cfg || !cfg.name) return;
    global.document.querySelectorAll(".hospital-badge span, [data-hospital-name], #hospitalNameLabel").forEach(function (el) {
      if (el && el.textContent && el.textContent.trim().length > 0 && el.id !== "headerOnlineText") {
        el.textContent = cfg.name;
      }
    });
  }

  function _normPortal(p) {
    const s = String(p || "").toLowerCase().trim();
    if (s === "hr-payroll" || s === "hr-payroll-portal") return "hr-payroll";
    if (s === "nurse-portal" || s === "nurse-portal-live") return "nurse-portal";
    return s;
  }

  function _getActiveIdentity() {
    const rawPortal = (global.location && global.location.pathname || "").split("/").filter(Boolean).slice(-2, -1)[0] || "";
    const portalFolder = _normPortal(rawPortal);
    let acctId = "";
    let linkedStaffId = null;
    // Read Nurse session context ONLY inside Nurse portals (never leak across portals!)
    if (portalFolder === "nurse-portal") {
      try {
        const nctx = JSON.parse(global.sessionStorage.getItem("medora_nurse_auth_context") || "null");
        if (nctx) { acctId = nctx.accountId || ""; linkedStaffId = nctx.linkedStaffId || null; }
      } catch (_e) {}
    }
    if (!acctId && global.Auth && typeof global.Auth.getCurrentUser === "function") {
      try { const u = global.Auth.getCurrentUser(); if (u) acctId = u.id || u.employeeId || ""; } catch (_e) {}
    }
    if (!acctId && global.MedoraStore && typeof global.MedoraStore.getProfile === "function") {
      try { const u = global.MedoraStore.getProfile(); if (u) acctId = u.id || u.employeeId || ""; } catch (_e) {}
    }
    if (!acctId && global.DataStore && typeof global.DataStore.get === "function") {
      try { const p = (global.DataStore.get() || {}).profile; if (p) acctId = p.employeeId || p.id || ""; } catch (_e) {}
    }
    if (!linkedStaffId && acctId && global.MedoraIdentity && typeof global.MedoraIdentity.getLinkedStaffId === "function") {
      linkedStaffId = global.MedoraIdentity.getLinkedStaffId(rawPortal, acctId);
    }
    // Scope read history strictly per authenticated employee (never share between different employees on the same portal)
    const ownerScope = linkedStaffId || acctId || "unlinked";
    return { portalFolder, linkedStaffId, readKey: `medora_read_notifs_${portalFolder}_${ownerScope}` };
  }

  function _getReadSet(readKey) {
    try { return new Set(JSON.parse(global.localStorage.getItem(readKey) || "[]")); } catch (_e) { return new Set(); }
  }

  function refreshBridgeNotifList() {
    if (!global.MedoraBridge || typeof global.MedoraBridge.list !== "function") return;
    const listEl = global.document.getElementById("headerNotifList") || global.document.getElementById("notifList");
    if (!listEl) return;
    const { portalFolder, linkedStaffId, readKey } = _getActiveIdentity();
    const readSet = _getReadSet(readKey);
    const unread = global.MedoraBridge.list("notifications").filter(function (n) {
      if (!n || !n.unread || readSet.has(n.id)) return false;
      if (n.staffId && (!linkedStaffId || n.staffId !== linkedStaffId)) return false;
      const np = _normPortal(n.targetPortal);
      if (np && np !== "all" && np !== "employee" && portalFolder && np !== portalFolder) return false;
      return true;
    }).slice(0, 5);
    listEl.querySelectorAll("[data-bridge-notif='1']").forEach(function (el) { el.remove(); });
    unread.forEach(function (n) {
      const div = global.document.createElement("div");
      div.setAttribute("data-bridge-notif", "1");
      div.className = "notif-item unread";
      div.style.cursor = "pointer";
      div.innerHTML = "<div class=\"notif-item-title\">" + String(n.title || "Update").replace(/[<>&]/g, "") + "</div><div class=\"notif-item-time\">" + String(n.sourcePortal || "Medora") + "</div>";
      div.addEventListener("click", function () {
        const rs = _getReadSet(readKey);
        rs.add(n.id);
        try { global.localStorage.setItem(readKey, JSON.stringify([...rs])); } catch (_e) {}
        div.remove();
      });
      listEl.prepend(div);
    });
  }

  if (global.document && global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  global.MedoraUI = { refreshLucide };
})(window);
