/**
 * APP.JS — APPLICATION INITIALIZATION, TOAST SYSTEM, GLOBAL SEARCH & MODALS
 * Core Platform Engines — Reuses exact Nurse Portal shell behavior.
 */

const App = {
  init() {
    // 1. Initialize Portal Store & Shared Platform Engines (safe order, no circular init)
    if (window.DataStore) DataStore.init();
    if (window.CoreClinicalService) CoreClinicalService.init();
    if (window.CoreContextEngine) CoreContextEngine.init({ singleContextMode: true });
    if (window.CoreConsentEngine) CoreConsentEngine.init();
    if (window.CoreIdentityEngine) CoreIdentityEngine.init();
    if (window.CoreAuditEngine) CoreAuditEngine.init();
    if (window.CoreDeduplicationEngine) CoreDeduplicationEngine.init();
    if (window.CoreEscalationEngine) CoreEscalationEngine.init();
    if (window.CoreTaskEngine) CoreTaskEngine.init();
    if (window.CoreBillingEngine) CoreBillingEngine.init();
    if (window.CoreOfflineLayer) CoreOfflineLayer.init();
    if (window.CoreReferralEngine) CoreReferralEngine.init();
    if (window.CoreWarehouseEngine) CoreWarehouseEngine.init();
    if (window.CoreSharedServices) CoreSharedServices.init();
    if (window.CoreInventoryForecast) CoreInventoryForecast.init();

    // 2. Initialize Authentication (demo mode)
    if (window.Auth) Auth.init();

    // 3. Setup Top Header controls
    this.bindHeaderControls();
    this.updateHeaderProfile();

    // 4. Setup Global Search (Ctrl+K)
    this.bindGlobalSearch();

    // 5. Setup Modal listeners
    this.bindModalEvents();

    // 6. Refresh active view when sync/offline or context changes
    if (window.CoreSyncEngine) {
      CoreSyncEngine.subscribe(() => {
        if (window.CoreContextEngine) CoreContextEngine.renderNavbarIndicator();
        if (window.Navigation) {
          Navigation.renderPage(Navigation.currentPage, Navigation.currentParams);
        }
      });
    }
    if (window.CoreContextEngine) {
      CoreContextEngine.subscribe(() => {
        if (window.Navigation) {
          Navigation.renderPage(Navigation.currentPage, Navigation.currentParams);
        }
      });
    }
    if (window.CoreEscalationEngine) {
      CoreEscalationEngine.subscribe(() => {
        if (window.Navigation && Navigation.currentPage === "dashboard") {
          const main = document.getElementById("mainContent");
          if (main && window.Dashboard) Dashboard.render(main);
        }
      });
    }

    // 7. Initial Lucide icons render
    if (window.lucide) lucide.createIcons();
  },

  bindHeaderControls() {
    const bannerText = document.getElementById("activeFacilityNameText");
    if (bannerText && window.DataStore) {
      bannerText.textContent = DataStore.getActiveHospital();
    }

    // Notification Bell & Dropdown
    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAllReadBtn = document.getElementById("dropdownMarkAllRead");

    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderHeaderNotifList();
        notifDropdown.classList.toggle("hidden");
      });
    }

    if (markAllReadBtn) {
      markAllReadBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (window.DataStore) DataStore.markAllNotificationsRead();
        if (window.Navigation) Navigation.updateNotificationBadge();
        this.renderHeaderNotifList();
      });
    }

    // Profile Dropdown
    const profilePillBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profilePillBtn && profileDropdown) {
      profilePillBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
      });
    }

    // Online / Offline Status Dropdown (linked to CORE-P1-001 offline read-only mode)
    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    const savedStatus = localStorage.getItem("medora_core_online_status") || "Online";
    this.setOnlineStatus(savedStatus, true);
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderSyncPanelSummary();
        onlineMenu.classList.toggle("hidden");
      });
    }

    // Close popups on outside click
    document.addEventListener("click", () => {
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      if (onlineMenu) onlineMenu.classList.add("hidden");
      const contextMenu = document.getElementById("contextDropdownMenu");
      if (contextMenu) contextMenu.classList.add("hidden");
      const searchDropdown = document.getElementById("searchDropdown");
      if (searchDropdown) searchDropdown.classList.add("hidden");
    });
  },

  setOnlineStatus(status, silent = false) {
    const isOnline = status !== "Offline";
    const label = isOnline ? "Online" : "Offline";
    localStorage.setItem("medora_core_online_status", label);

    const dot = document.getElementById("headerOnlineDot");
    const text = document.getElementById("headerOnlineText");
    const menu = document.getElementById("headerOnlineMenu");
    if (dot) dot.style.background = isOnline ? "#10B981" : "#9CA3AF";
    if (text) text.textContent = label;
    if (menu) menu.classList.add("hidden");

    if (window.CoreSyncEngine) {
      CoreSyncEngine.setOfflineMode(!isOnline, silent ? "init" : "header_toggle");
      if (isOnline && !silent) {
        CoreSyncEngine.syncNow("reconnect");
      }
    }

    if (window.CoreOfflineLayer) {
      CoreOfflineLayer.setOffline(!isOnline);
    }

    if (!silent) {
      this.showToast(
        isOnline ? "Online Mode Active" : "Offline Read-Only Mode",
        isOnline
          ? "Background sync resumed with server-wins priority."
          : "Cached FHIR R4 reads remain available; writes are disabled.",
        isOnline ? "success" : "info"
      );
    }
  },

  updateHeaderProfile() {
    if (!window.DataStore) return;
    const prof = DataStore.getProfile();
    if (!prof) return;

    const nameEl = document.querySelector("#profilePillBtn .name");
    const roleEl = document.querySelector("#profilePillBtn .role");
    const avatarEl = document.querySelector("#profilePillBtn .nurse-avatar-header");
    const pName = document.querySelector(".p-header .p-name");
    const pId = document.querySelector(".p-header .p-id");
    const pDept = document.querySelector(".p-header .p-dept");

    if (nameEl) nameEl.textContent = prof.name;
    if (roleEl) roleEl.innerHTML = `${prof.roleLabel || "Platform Architect"} &bull; ${prof.id}`;
    if (pName) pName.textContent = prof.name;
    if (pId) pId.textContent = `Staff ID: ${prof.id}`;
    if (pDept) pDept.textContent = prof.department;

    if (avatarEl) {
      if (prof.photo) {
        avatarEl.innerHTML = `<img src="${prof.photo}" alt="${DataStore.escapeHtml(prof.name)}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
      } else {
        const initials = (prof.name || "PA").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "PA";
        avatarEl.textContent = initials;
      }
    }
  },

  _notifTab: "all",

  setNotifTab(tab, e) {
    if (e) e.stopPropagation();
    this._notifTab = tab;
    this.renderHeaderNotifList();
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list || !window.DataStore) return;
    const notifs = window.CoreSharedServices
      ? CoreSharedServices.getNotifications(this._notifTab)
      : DataStore.getNotifications();

    const tabsHtml = `
      <div style="display:flex; gap:6px; padding:6px 10px; border-bottom:1px solid #F3F4F6;">
        <button type="button" class="btn btn-sm ${this._notifTab === 'all' ? 'btn-primary' : 'btn-secondary'}" style="font-size:11px; padding:2px 8px;" onclick="App.setNotifTab('all', event)">All</button>
        <button type="button" class="btn btn-sm ${this._notifTab === 'unread' ? 'btn-primary' : 'btn-secondary'}" style="font-size:11px; padding:2px 8px;" onclick="App.setNotifTab('unread', event)">Unread</button>
      </div>
    `;

    if (notifs.length === 0) {
      list.innerHTML = tabsHtml + `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications.</div>`;
      return;
    }

    list.innerHTML = tabsHtml + notifs.map(n => `
      <div class="notif-item ${n.unread ? 'unread' : ''}" onclick="if(window.CoreSharedServices){ CoreSharedServices.markNotificationRead('${n.id}'); App.renderHeaderNotifList(); }" style="cursor:pointer;">
        <div class="notif-dot" style="background:${n.critical ? 'var(--danger)' : 'var(--accent)'}"></div>
        <div class="notif-content">
          <div class="notif-title">${DataStore.escapeHtml(n.title)}</div>
          <div class="notif-desc">${DataStore.escapeHtml(n.desc)}</div>
          <div class="notif-time">${DataStore.escapeHtml(n.time)} &bull; ${DataStore.escapeHtml(n.type)}</div>
        </div>
      </div>
    `).join("");
  },

  bindGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const dropdown = document.getElementById("searchDropdown");
    if (!input || !dropdown) return;

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });

    input.addEventListener("input", (e) => {
      const q = e.target.value.trim();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }

      const hits = window.CoreClinicalService ? CoreClinicalService.searchInternal(q) : [];
      if (hits.length === 0) {
        dropdown.innerHTML = `<div style="padding:14px; text-align:center; color:var(--text-muted); font-size:12px;">No matching internal FHIR resources found.</div>`;
        dropdown.classList.remove("hidden");
        return;
      }

      let html = `<div style="padding:6px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Internal FHIR R4 Index (${hits.length})</div>`;
      html += hits.map(hit => `
        <div class="search-item" onclick="App.showResourceSummary('${hit.resourceType}', '${hit.id}'); document.getElementById('searchDropdown').classList.add('hidden');">
          <i data-lucide="database" style="width:14px; height:14px; color:var(--text-primary);"></i>
          <div>
            <div style="font-weight:600; font-size:12px;">${DataStore.escapeHtml(hit.title)}</div>
            <div class="secondary-info">${DataStore.escapeHtml(hit.subtitle)}</div>
          </div>
        </div>
      `).join("");

      dropdown.innerHTML = html;
      dropdown.classList.remove("hidden");
      if (window.lucide) lucide.createIcons();
    });

    input.addEventListener("click", (e) => {
      e.stopPropagation();
      if (input.value.trim()) dropdown.classList.remove("hidden");
    });
  },

  showResourceSummary(resourceType, id) {
    if (!window.CoreClinicalService) return;
    const res = CoreClinicalService.getResource(resourceType, id);
    if (!res) return;
    this.openModal(
      `${resourceType}/${id} (Internal Read-Only View)`,
      `<pre style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; font-size:11.5px; max-height:360px; overflow:auto; margin:0;">${DataStore.escapeHtml(JSON.stringify(res, null, 2))}</pre>`,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  openIdentityReviewsModal() {
    if (!window.CoreDeduplicationEngine) return;
    const reviews = CoreDeduplicationEngine.getAllReviews();
    const offline = Boolean(window.CoreSyncEngine && CoreSyncEngine.isOffline());
    const zoneBadge = (zone) => {
      if (zone === "Red") return `<span class="dash-v2-status-pill critical"><span class="dash-v2-status-dot"></span> Red — Strong Duplicate</span>`;
      if (zone === "Yellow") return `<span class="dash-v2-status-pill pending"><span class="dash-v2-status-dot"></span> Yellow — Possible Duplicate</span>`;
      return `<span class="dash-v2-status-pill ready"><span class="dash-v2-status-dot"></span> Green — No Duplicate</span>`;
    };
    this.openModal(
      "CORE-P1-005 — Identity Steward Duplicate Reviews",
      `
        <div style="font-size:12px; color:#6B7280; margin-bottom:10px;">
          Reuses existing Identity Steward workflow. Records are <strong>never</strong> automatically merged. ${offline ? 'Offline: read-only mode (merge/review disabled).' : ''}
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; max-height:380px; overflow:auto;">
          ${reviews.map(r => `
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                <strong>${DataStore.escapeHtml(r.id)} &middot; Confidence: ${r.confidenceScore}%</strong>
                ${zoneBadge(r.zone)}
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:12px; background:#F9FAFB; padding:8px 10px; border-radius:6px; margin-bottom:8px;">
                <div><strong>Candidate:</strong> ${DataStore.escapeHtml(r.candidateName)}<br>DOB: ${r.candidateDob} &middot; ${r.candidatePhone}<br>Ghana Card: ${DataStore.escapeHtml(r.candidateGhanaCard)}</div>
                <div><strong>Existing (${r.matchedPatientId}):</strong> ${DataStore.escapeHtml(r.matchedPatientName)}<br>DOB: ${r.matchedDob} &middot; ${r.matchedPhone}<br>Ghana Card: ${DataStore.escapeHtml(r.matchedGhanaCard)}</div>
              </div>
              <div style="font-size:11.5px; color:#4B5563; margin-bottom:8px;">Signals: ${DataStore.escapeHtml((r.reasons || []).join(", "))}</div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <span style="font-size:11.5px; color:#6B7280;">Status: <strong>${DataStore.escapeHtml(r.status)}</strong></span>
                ${r.status === "Pending Identity Steward Review" && !offline ? `
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="App.resolveIdentityReview('${r.id}', 'Marked Distinct — Register Allowed')">Keep Separate</button>
                    <button type="button" class="btn btn-sm btn-primary" onclick="App.resolveIdentityReview('${r.id}', 'Referred for Merge (Human Confirmed)')">Confirm Merge</button>
                  </div>
                ` : ""}
              </div>
            </div>
          `).join("")}
        </div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  resolveIdentityReview(id, outcome) {
    const res = CoreDeduplicationEngine.resolveReview(id, outcome);
    if (!res.ok) {
      this.showToast("Action Blocked", res.message, "warning");
      return;
    }
    this.showToast("Review Updated", `${id}: ${outcome}`, "success");
    this.openIdentityReviewsModal();
    if (window.Navigation && Navigation.currentPage === "dashboard") {
      Dashboard.render(document.getElementById("mainContent"));
    }
  },

  openCriticalAlertsModal() {
    if (!window.CoreEscalationEngine) return;
    const alerts = CoreEscalationEngine.getAlerts(true);
    this.openModal(
      "CORE-P1-007 — Critical Alerts & Escalations",
      `
        <div style="font-size:12px; color:#6B7280; margin-bottom:10px;">
          Closing this window never acknowledges an alert. Acknowledgement and resolution are separate actions. Timers run from original creation time (00/10/20/30 min ladder).
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; max-height:400px; overflow:auto;">
          ${alerts.length === 0 ? `<div style="text-align:center; padding:24px; color:#6B7280;">No alerts in this active context.</div>` : alerts.map(a => `
            <div style="border:1px solid ${!a.acknowledged && !a.resolved ? '#FECACA' : '#E5E7EB'}; background:${!a.acknowledged && !a.resolved ? '#FEF2F2' : '#FFFFFF'}; border-radius:8px; padding:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                <strong>${DataStore.escapeHtml(a.id)} &mdash; ${DataStore.escapeHtml(a.alertType)}</strong>
                <span class="dash-v2-status-pill ${a.resolved ? 'ready' : (a.acknowledged ? 'pending' : 'critical')}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(a.timing.status)}</span>
              </div>
              <div style="font-size:12px; color:#374151; margin-bottom:4px;"><strong>${DataStore.escapeHtml(a.patientName)} (${a.patientId})</strong> &middot; ${DataStore.escapeHtml(a.department)} &middot; Owner: ${DataStore.escapeHtml(a.responsibleProfessional)}</div>
              <div style="font-size:12px; color:#4B5563; margin-bottom:6px;">${DataStore.escapeHtml(a.criticalInfo)}</div>
              <div style="font-size:11.5px; color:#6B7280; margin-bottom:8px;">
                Elapsed: <strong>${a.timing.elapsedMin} min</strong> &middot; Level: <strong>L${a.timing.level}</strong> &middot; Next: <strong>${DataStore.escapeHtml(a.timing.nextCountdownLabel)}</strong>
              </div>
              <div style="font-size:11px; color:#4B5563; background:rgba(255,255,255,0.7); border-radius:6px; padding:6px 8px; margin-bottom:8px;">
                <strong>Timeline:</strong> ${(a.escalationHistory || []).map(h => `${h.label} (${h.target})`).join(" → ")}
              </div>
              <div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
                ${!a.acknowledged && !a.resolved ? `<button type="button" class="btn btn-sm btn-secondary" onclick="App.ackCriticalAlert('${a.id}')">Acknowledge</button>` : ""}
                ${!a.resolved ? `<button type="button" class="btn btn-sm btn-primary" onclick="App.promptResolveAlert('${a.id}')">Mark Resolved</button>` : `<span style="font-size:11px; color:#065F46;">Resolved by ${DataStore.escapeHtml(a.resolvedBy)}</span>`}
              </div>
            </div>
          `).join("")}
        </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close (Does Not Acknowledge)</button>`
    );
  },

  ackCriticalAlert(alertId) {
    const res = CoreEscalationEngine.acknowledgeAlert(alertId);
    if (!res.ok) {
      this.showToast("Notice", res.message, "info");
      return;
    }
    this.showToast("Alert Acknowledged", `${alertId} acknowledged; further escalation stopped.`, "success");
    this.openCriticalAlertsModal();
    if (window.Navigation && Navigation.currentPage === "dashboard") {
      Dashboard.render(document.getElementById("mainContent"));
    }
  },

  promptResolveAlert(alertId) {
    const notes = prompt(`Enter resolution notes for ${alertId}:`);
    if (!notes || !notes.trim()) {
      this.showToast("Notes Required", "Resolution notes are required to mark an alert resolved.", "warning");
      return;
    }
    const res = CoreEscalationEngine.resolveAlert(alertId, notes);
    if (!res.ok) {
      this.showToast("Error", res.message, "warning");
      return;
    }
    this.showToast("Alert Resolved", `${alertId} marked resolved with notes.`, "success");
    this.openCriticalAlertsModal();
    if (window.Navigation && Navigation.currentPage === "dashboard") {
      Dashboard.render(document.getElementById("mainContent"));
    }
  },

  openSharedTasksModal(tab = "team") {
    if (!window.CoreTaskEngine) return;
    const tasks = CoreTaskEngine.getTasks(tab, true);
    const tabs = [
      { id: "my", label: "My Tasks" },
      { id: "team", label: "Team Tasks" },
      { id: "overdue", label: "Overdue" },
      { id: "completed", label: "Completed" }
    ];
    const pillCls = (s) => (s === "Completed" ? "ready" : (["Overdue", "Escalated"].includes(s) ? "critical" : "pending"));
    this.openModal(
      "CORE-P1-008 — Shared Task Queue",
      `
        <div class="portal-tabs" style="margin-bottom:12px;">
          ${tabs.map(t => `<button type="button" class="portal-tab ${tab === t.id ? 'active' : ''}" onclick="App.openSharedTasksModal('${t.id}')">${t.label}</button>`).join("")}
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; max-height:360px; overflow:auto;">
          ${tasks.length === 0 ? `<div style="padding:20px; text-align:center; color:#6B7280; font-size:12px;">No tasks in this view for the active context.</div>` : tasks.map(t => `
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:10px 12px; font-size:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                <strong>${DataStore.escapeHtml(t.id)} &mdash; ${DataStore.escapeHtml(t.name)}</strong>
                <span class="dash-v2-status-pill ${pillCls(t.status)}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(t.status)}</span>
              </div>
              <div style="color:#4B5563; margin-bottom:4px;">
                Patient: ${DataStore.escapeHtml(t.patientName)} (${t.patientId}) &middot; Assigned to: ${DataStore.escapeHtml(t.assignedTo)} &middot; Priority: ${t.priority}
              </div>
              <div style="font-size:11px; color:#6B7280; margin-bottom:6px;">
                Scoped Token: ${t.accessToken && !t.accessToken.revoked ? `Active (${t.accessToken.scope})` : "Inactive / Revoked"}
              </div>
              <div style="display:flex; gap:6px; justify-content:flex-end;">
                ${t.status === "Assigned" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="App.taskAction('${t.id}', 'accept', '${tab}')">Accept</button>` : ""}
                ${["Accepted", "Overdue"].includes(t.status) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="App.taskAction('${t.id}', 'start', '${tab}')">Start</button>` : ""}
                ${!["Completed", "Cancelled"].includes(t.status) ? `<button type="button" class="btn btn-sm btn-primary" onclick="App.taskAction('${t.id}', 'complete', '${tab}')">Complete</button>` : ""}
              </div>
            </div>
          `).join("")}
        </div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  taskAction(id, action, tab) {
    let res = { ok: false };
    if (action === "accept") res = CoreTaskEngine.acceptTask(id);
    else if (action === "start") res = CoreTaskEngine.startTask(id);
    else if (action === "complete") res = CoreTaskEngine.completeTask(id);
    this.showToast(res.queued ? "Queued Offline" : (res.ok ? "Task Updated" : "Action Blocked"), res.message || `${id} updated.`, res.ok ? "success" : "warning");
    this.openSharedTasksModal(tab);
  },

  renderSyncPanelSummary() {
    const el = document.getElementById("headerSyncPanelSummary");
    if (!el || !window.CoreOfflineLayer) return;
    const st = CoreOfflineLayer.getStatus();
    const last = st.lastSyncedAt ? new Date(st.lastSyncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
    el.innerHTML = `
      <div style="font-weight:700; color:#111827; margin-bottom:4px;">Status: ${st.label}</div>
      <div>Last Synced: <strong>${last}</strong></div>
      <div>Pending Updates: <strong>${st.pendingCount}</strong> &middot; Failed: <strong>${st.failedCount}</strong></div>
      <div>Conflicting Records: <strong>${st.conflictCount}</strong></div>
    `;
  },

  openSyncConflictsModal() {
    if (!window.CoreOfflineLayer) return;
    const st = CoreOfflineLayer.getStatus();
    const conflicts = CoreOfflineLayer.getAllConflicts();
    this.openModal(
      "CORE-P1-011 — Offline Sync & Conflict Details",
      `
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
          <strong>Connection:</strong> ${st.label} &middot; <strong>Pending:</strong> ${st.pendingCount} &middot; <strong>Failed:</strong> ${st.failedCount} &middot; <strong>Conflicts:</strong> ${st.conflictCount}<br>
          <span style="color:#6B7280;">Phase 1 offline modules: ${st.phase1Modules.join(", ")}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; max-height:320px; overflow:auto;">
          ${conflicts.length === 0 ? `<div style="text-align:center; padding:18px; color:#6B7280; font-size:12px;">No synchronization conflicts recorded.</div>` : conflicts.map(c => `
            <div style="border:1px solid ${c.status === 'Pending Review' ? '#FECACA' : '#E5E7EB'}; border-radius:8px; padding:10px 12px; font-size:12px;">
              <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                <strong>${DataStore.escapeHtml(c.recordRef)} (${c.id})</strong>
                <span class="dash-v2-status-pill ${c.status === 'Pending Review' ? 'critical' : 'ready'}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(c.status)}</span>
              </div>
              <div style="color:#4B5563; margin-bottom:4px;"><strong>Local:</strong> ${DataStore.escapeHtml(c.localChanges)}</div>
              <div style="color:#4B5563; margin-bottom:4px;"><strong>Server:</strong> ${DataStore.escapeHtml(c.serverChanges)}</div>
              <div style="font-size:11px; color:#6B7280; margin-bottom:6px;">Reason: ${DataStore.escapeHtml(c.reason)} &middot; Updated: ${c.originalUpdateTime.slice(0, 16).replace("T", " ")}</div>
              ${c.status === "Pending Review" ? `
                <div style="display:flex; gap:6px; justify-content:flex-end;">
                  <button type="button" class="btn btn-sm btn-secondary" onclick="CoreOfflineLayer.resolveConflict('${c.id}', 'server'); App.openSyncConflictsModal();">Keep Server Version</button>
                  <button type="button" class="btn btn-sm btn-primary" onclick="CoreOfflineLayer.resolveConflict('${c.id}', 'manual'); App.openSyncConflictsModal();">Mark Reviewed</button>
                </div>
              ` : ""}
            </div>
          `).join("")}
        </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="CoreOfflineLayer.syncNow();">Sync Now</button>
       <button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  openReferralsModal(tab = "all") {
    if (!window.CoreReferralEngine) return;
    const refs = CoreReferralEngine.getReferrals(tab, false);
    const tabs = [
      { id: "all", label: "All Referrals" },
      { id: "incoming", label: "Incoming" },
      { id: "outgoing", label: "Outgoing" },
      { id: "pending", label: "Pending" },
      { id: "completed", label: "Completed" }
    ];
    this.openModal(
      "CORE-P1-013 — Shared Referral Framework",
      `
        <div class="portal-tabs" style="margin-bottom:12px;">
          ${tabs.map(t => `<button type="button" class="portal-tab ${tab === t.id ? 'active' : ''}" onclick="App.openReferralsModal('${t.id}')">${t.label}</button>`).join("")}
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; max-height:360px; overflow:auto;">
          ${refs.length === 0 ? `<div style="padding:20px; text-align:center; color:#6B7280; font-size:12px;">No referrals in this tab.</div>` : refs.map(r => `
            <div style="border:1px solid ${r.priority === 'Emergency' ? '#FECACA' : '#E5E7EB'}; background:${r.priority === 'Emergency' ? '#FEF2F2' : '#FFFFFF'}; border-radius:8px; padding:10px 12px; font-size:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                <strong>${DataStore.escapeHtml(r.id)} &mdash; ${DataStore.escapeHtml(r.patientName)} (${r.patientId})</strong>
                <span class="dash-v2-status-pill ${r.priority === 'Emergency' ? 'critical' : 'pending'}"><span class="dash-v2-status-dot"></span> ${r.priority} &middot; ${r.status}</span>
              </div>
              <div style="color:#4B5563; margin-bottom:4px;">
                <strong>To:</strong> ${DataStore.escapeHtml(r.referredTo)} (${DataStore.escapeHtml(r.destinationType)}) &middot; ${r.referralDate}
              </div>
              <div style="font-size:11.5px; color:#4B5563; margin-bottom:6px;">${DataStore.escapeHtml(r.reason)}</div>
              ${r.priority === "Emergency" && (r.emergencyContacts || []).length > 0 ? `
                <div style="font-size:11px; color:#991B1B; background:rgba(255,255,255,0.75); padding:5px 8px; border-radius:5px; margin-bottom:6px;">
                  <strong>Dual-Contact Log:</strong> ${r.emergencyContacts.map(c => `#${c.attempt} ${c.channel}: ${c.outcome}`).join(" | ")}
                </div>
              ` : ""}
              <div style="display:flex; gap:6px; justify-content:flex-end;">
                <button type="button" class="btn btn-sm btn-secondary" onclick="CoreReferralEngine.printReferralLetter('${r.id}')">Download / Print PDF</button>
              </div>
            </div>
          `).join("")}
        </div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  bindModalEvents() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalCloseBtn");
    if (closeBtn && overlay) closeBtn.addEventListener("click", () => this.closeModal());
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this.closeModal();
      });
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay && !overlay.classList.contains("hidden")) {
        this.closeModal();
      }
    });
  },

  openModal(title, bodyHtml, footerHtml = "") {
    const overlay = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");
    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (footerEl) footerEl.innerHTML = footerHtml;
    if (overlay) overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
  },

  showToast(title, desc, type = "info", duration = 4000) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const iconMap = {
      success: "check-circle",
      danger: "alert-circle",
      warning: "alert-triangle",
      info: "info"
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconMap[type] || 'info'}"></i>
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-desc">${DataStore.escapeHtml(desc)}</div>
      </div>
      <button class="toast-close" title="Dismiss"><i data-lucide="x"></i></button>
    `;

    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();

    const closeBtn = toast.querySelector(".toast-close");
    if (closeBtn) closeBtn.addEventListener("click", () => toast.remove());

    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.2s ease";
        setTimeout(() => toast.remove(), 200);
      }
    }, duration);
  }
};

window.App = App;

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
