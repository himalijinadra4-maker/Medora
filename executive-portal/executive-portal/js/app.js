/**
 * APP.JS — Global Application Shell, Scope Selector, Omnibox Search,
 * Urgent Alert Banner, Notifications, Profile Menu, Modal, Drawer & Toasts.
 * Medora Executive – Group Owner (BI Command Centre)
 */

const App = {
  init() {
    this.bindHeaderControls();
    this.bindGlobalSearch();
    this.bindModalEvents();
    if (window.Auth) Auth.init();
    if (window.lucide) lucide.createIcons();
  },

  syncRoleAndScopeUI(user) {
    if (!user) return;
    const scopeSelect = document.getElementById("scopeSelect");
    const scopes = DataStore.getAuthorizedScopes(user);
    const activeScope = DataStore.getActiveScope(user);
    if (scopeSelect) {
      scopeSelect.innerHTML = scopes.map(s =>
        `<option value="${DataStore.escapeHtml(s.id)}" ${s.id === activeScope ? "selected" : ""}>${DataStore.escapeHtml(s.label)}</option>`
      ).join("");
      scopeSelect.disabled = scopes.length <= 1;
    }

    const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setText("headerTierLabel", user.tierLabel);
    setText("headerUserAvatar", user.avatarInitials || "EX");
    setText("headerUserName", user.name);
    setText("headerUserRole", user.role);
    setText("dropdownUserName", user.name);
    setText("dropdownUserId", `Account ID: ${user.id}`);
    setText("dropdownUserScope", `Authorized Scopes: ${scopes.map(s => s.id).join(", ")}`);
  },

  bindHeaderControls() {
    const scopeSelect = document.getElementById("scopeSelect");
    if (scopeSelect) {
      scopeSelect.addEventListener("change", (e) => {
        const user = Auth.getCurrentUser();
        const res = DataStore.setActiveScope(user, e.target.value);
        if (!res.ok) {
          this.showToast("Scope Access Denied", res.error, "error");
          scopeSelect.value = DataStore.getActiveScope(user);
          return;
        }
        this.showToast("Scope Updated", `Active view scoped to ${e.target.options[e.target.selectedIndex].text}.`, "info");
        Navigation.handleHashChange();
      });
    }

    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const openAlertsBtn = document.getElementById("headerOpenAlertsBtn");
    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderHeaderNotifList();
        notifDropdown.classList.toggle("hidden");
      });
    }
    if (openAlertsBtn) {
      openAlertsBtn.addEventListener("click", () => {
        if (notifDropdown) notifDropdown.classList.add("hidden");
        Navigation.navigateTo("alerts");
      });
    }

    const profileBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profileBtn && profileDropdown) {
      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
      });
    }

    const changePwdBtn = document.getElementById("headerChangePwdBtn");
    if (changePwdBtn) {
      changePwdBtn.addEventListener("click", () => {
        if (profileDropdown) profileDropdown.classList.add("hidden");
        Auth.openChangePasswordModal();
      });
    }

    const simExpiryBtn = document.getElementById("headerSimExpiryBtn");
    if (simExpiryBtn) {
      simExpiryBtn.addEventListener("click", () => {
        if (profileDropdown) profileDropdown.classList.add("hidden");
        Auth.expireSession("Session expired (simulated). Please sign in again.");
      });
    }

    const logoutBtn = document.getElementById("headerLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        if (profileDropdown) profileDropdown.classList.add("hidden");
        Auth.logout();
      });
    }

    document.addEventListener("click", () => {
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      const sd = document.getElementById("searchDropdown");
      if (sd) sd.classList.add("hidden");
    });
  },

  renderUrgentBanner() {
    const pill = document.getElementById("headerUrgentPill");
    const txt = document.getElementById("headerUrgentText");
    if (!pill || !window.Auth || !Auth.isAuthenticated()) return;
    const user = Auth.getCurrentUser();
    const scope = DataStore.getActiveScope(user);
    const urgent = DataStore.getUrgentActiveAlerts(user, scope);
    if (!urgent.length) {
      pill.classList.add("hidden");
      this._topUrgentAlertId = null;
      return;
    }
    const top = urgent[0];
    this._topUrgentAlertId = top.id;
    pill.classList.remove("hidden");
    if (txt) {
      txt.textContent = `URGENT: ${top.id} (${top.branchId === 'GROUP' ? 'Group' : top.branchId}) • ${urgent.length}`;
    }
    if (window.lucide) lucide.createIcons();
  },

  openFirstUrgentAlert() {
    if (this._topUrgentAlertId) {
      Navigation.navigateTo("alerts", { alertId: this._topUrgentAlertId });
    }
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list) return;
    const user = Auth.getCurrentUser();
    const scope = DataStore.getActiveScope(user);
    const alerts = DataStore.getVisibleAlerts(user, scope).slice(0, 6);
    if (!alerts.length) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:#6B7280; font-size:12px;">No authorized operational alerts in current scope.</div>`;
      return;
    }
    list.innerHTML = alerts.map(a => `
      <div class="notif-item ${a.status !== 'Resolved' ? 'unread' : ''}" style="cursor:pointer;" onclick="Navigation.navigateTo('alerts', { alertId: '${a.id}' }); document.getElementById('headerNotifDropdown').classList.add('hidden');">
        <div class="notif-dot" style="background:${a.severity === 'Urgent' ? '#DC2626' : (a.severity === 'High' ? '#D97706' : '#303030')}"></div>
        <div class="notif-content">
          <div class="notif-title">${DataStore.escapeHtml(a.severity)}: ${DataStore.escapeHtml(a.title)}</div>
          <div class="notif-desc">${DataStore.escapeHtml(a.summary)}</div>
          <div class="notif-time">${DataStore.escapeHtml(a.branchId)} &bull; ${DataStore.escapeHtml(a.status)} &bull; ${DataStore.formatDateTime(a.createdAt)}</div>
        </div>
      </div>
    `).join("");
  },

  bindGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const dropdown = document.getElementById("searchDropdown");
    if (!input || !dropdown) return;

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.focus();
      } else if (e.key === "Escape") {
        dropdown.classList.add("hidden");
      }
    });

    input.addEventListener("click", (e) => e.stopPropagation());
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const user = Auth.getCurrentUser();
      if (!user) return;
      const scope = DataStore.getActiveScope(user);
      const hits = [];

      if ((user.allowedPages || []).includes("command-centre")) {
        const domains = [
          { tab: "revenue", label: "BI Domain: Revenue" },
          { tab: "clinical", label: "BI Domain: Clinical Operations" },
          { tab: "pharmacy", label: "BI Domain: Pharmacy Operations" },
          { tab: "lab-imaging", label: "BI Domain: Laboratory & Imaging Operations" },
          { tab: "workforce", label: "BI Domain: Workforce" },
          { tab: "supply-chain", label: "BI Domain: Supply Chain" },
          { tab: "population-health", label: "BI Domain: Population Health" },
          { tab: "compliance", label: "BI Domain: Compliance" }
        ];
        domains.filter(d => d.label.toLowerCase().includes(q)).forEach(d => {
          hits.push({ title: d.label, sub: "Executive Command Centre", route: `command-centre/${d.tab}` });
        });
      }

      if ((user.allowedPages || []).includes("alerts")) {
        DataStore.getVisibleAlerts(user, scope)
          .filter(a => a.title.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.department.toLowerCase().includes(q))
          .forEach(a => {
            hits.push({ title: `${a.id}: ${a.title}`, sub: `${a.severity} • ${a.status} • ${a.branchId}`, route: `alerts?alertId=${a.id}` });
          });
      }

      if ((user.allowedPages || []).includes("employer-health")) {
        DataStore.getAuthorizedEmployerOrgs(user)
          .filter(o => o.name.toLowerCase().includes(q))
          .forEach(o => {
            hits.push({ title: `Employer: ${o.name}`, sub: `${o.industry} • Anonymized Aggregate`, route: `employer-health?orgId=${o.id}` });
          });
      }

      if (!hits.length) {
        dropdown.innerHTML = `<div style="padding:12px; font-size:12px; color:#6B7280;">No authorized matches for "${DataStore.escapeHtml(q)}".</div>`;
      } else {
        dropdown.innerHTML = hits.slice(0, 8).map(h => `
          <div class="search-result-item" onclick="Navigation.navigateTo('${DataStore.escapeHtml(h.route)}'); document.getElementById('searchDropdown').classList.add('hidden');">
            <div class="search-result-title">${DataStore.escapeHtml(h.title)}</div>
            <div class="search-result-sub">${DataStore.escapeHtml(h.sub)}</div>
          </div>
        `).join("");
      }
      dropdown.classList.remove("hidden");
    });
  },

  bindModalEvents() {
    const closeBtn = document.getElementById("modalCloseBtn");
    const overlay = document.getElementById("modalOverlay");
    if (closeBtn) closeBtn.addEventListener("click", () => this.closeModal());
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this.closeModal();
      });
    }
  },

  openModal(title, bodyHtml, footerHtml = "") {
    const ov = document.getElementById("modalOverlay");
    const t = document.getElementById("modalTitle");
    const b = document.getElementById("modalBody");
    const f = document.getElementById("modalFooter");
    if (t) t.textContent = title;
    if (b) b.innerHTML = bodyHtml;
    if (f) f.innerHTML = footerHtml;
    if (ov) ov.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeModal() {
    const ov = document.getElementById("modalOverlay");
    if (ov) ov.classList.add("hidden");
  },

  openDrawer(eyebrow, title, bodyHtml, footerHtml = "") {
    const ov = document.getElementById("execDrawerOverlay");
    const eb = document.getElementById("execDrawerEyebrow");
    const t = document.getElementById("execDrawerTitle");
    const b = document.getElementById("execDrawerBody");
    const f = document.getElementById("execDrawerFooter");
    if (eb) eb.textContent = eyebrow;
    if (t) t.textContent = title;
    if (b) b.innerHTML = bodyHtml;
    if (f) f.innerHTML = footerHtml;
    if (ov) ov.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeDrawer() {
    const ov = document.getElementById("execDrawerOverlay");
    if (ov) ov.classList.add("hidden");
  },

  showToast(title, message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-message">${DataStore.escapeHtml(message)}</div>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 220);
    }, 3600);
  }
};

document.addEventListener("DOMContentLoaded", () => App.init());
window.App = App;
