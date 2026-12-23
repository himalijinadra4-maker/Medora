/**
 * DASHBOARD.JS — LAB-P1-003 LABORATORY DASHBOARD & LAB-P1-002 LABORATORY PROFILE
 * Medora Laboratory Portal — Simplified 4-Step Guided Flow (Matched 1:1 to Nurse Portal)
 */

const DashboardModule = {
  _queueFilter: "all",

  setQueueFilter(filterKey) {
    this._queueFilter = filterKey || "all";
    Navigation.refresh();
  },

  /**
   * LAB-P1-003: Redesigned Laboratory Overview Dashboard
   */
  renderDashboard(container) {
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    const facilityName = DataStore.getActiveFacility();
    const orders = DataStore.getOrders();
    const samples = DataStore.getSamples();
    const results = DataStore.getResults();
    const criticals = DataStore.getCriticalResults();
    const clinicalAlerts = DataStore.getClinicalAlerts();
    const notifications = DataStore.getNotifications();
    const rpmRequests = DataStore.getRpmRequests();
    const careProgramLabs = DataStore.getCareProgramLabs();
    const consentRequests = (DataStore.get().consentRequests || []).filter(
      c => c.facility === facilityName && c.status === "Pending Patient Approval"
    );

    // Live DataStore Counts (All 13 Required Workload Categories)
    const pendingCollection = orders.filter(
      o => o.status === "New" || o.status === "Sample Pending" || o.status === "Recollection Required"
    );
    const samplesReceivedCount = samples.filter(s => s.status === "Received").length;
    const samplesInProgressCount = samples.filter(s => s.status === "In Testing").length;
    const inProcessingCount = orders.filter(
      o => o.status === "Received" || o.status === "In Progress" || o.status === "Paused"
    ).length;
    const pendingEntryCount = orders.filter(
      o => ["Received", "In Progress", "Completed", "Returned for Correction"].includes(o.status)
    ).length;
    const pendingVerify = results.filter(r => r.status === "Pending Verification");
    const completedCount = orders.filter(o => o.status === "Verified & Published").length;
    const unackCriticals = criticals.filter(c => c.status !== "Acknowledged");
    const unackAlerts = clinicalAlerts.filter(a => !a.acknowledged);
    const totalUnresolvedCrit = unackCriticals.length + unackAlerts.length;
    const unreadNotifsCount = notifications.filter(n => n.unread).length;
    const rpmTriggeredCount = orders.filter(o => o.source === "RPM Triggered").length;
    const carePendingCount = careProgramLabs.filter(c => c.status !== "Verified & Published" && c.status !== "Completed").length;
    const escalatedCritCount = criticals.filter(c => c.status === "Notified · Awaiting Ack" || c.status === "Pending Notification").length;

    const topCritical = unackCriticals[0] || null;
    const topAlert = !topCritical ? (unackAlerts[0] || null) : null;

    // Formatted Date & Shift
    const todayLabel = new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    const shiftLabel = user.workingHours || "Day Shift";

    // Role classification for tailored workflow focus & queue prioritization
    const roleShort = String(user.roleShort || user.role || "").toLowerCase();
    const isPhlebotomy = roleShort.includes("phlebotomy");
    const isPathologist = Boolean(user.canVerifyResults);
    const isMLS = !isPhlebotomy && !isPathologist;

    // Top 4 Role-Specific Primary KPI Cards
    const primaryKpis = isPhlebotomy ? [
      { title: "Pending Collection", count: pendingCollection.length, sub: "Awaiting draw or recollection", icon: "test-tube-2", route: "samples", params: { tab: "pending-collection" } },
      { title: "Samples Received", count: samplesReceivedCount, sub: "Accessioned & ready for verify", icon: "package-check", route: "samples", params: { tab: "receiving" } },
      { title: "Active Orders Today", count: orders.length, sub: "Facility phlebotomy caseload", icon: "clipboard-list", route: "orders-queue", params: { tab: "orders" } },
      { title: "Completed Reports", count: completedCount, sub: "Published diagnostic reports", icon: "check-circle-2", route: "reports-catalogue", params: { tab: "lab-reports" } }
    ] : isPathologist ? [
      { title: "Awaiting Sign-Off", count: pendingVerify.length, sub: "Pathologist verification queue", icon: "shield-check", route: "testing-results", params: { tab: "verification" } },
      { title: "Critical Values Unack.", count: totalUnresolvedCrit, sub: "Immediate callback escalation", icon: "siren", route: "communications", params: { tab: "critical" } },
      { title: "Tests In Processing", count: samplesInProgressCount, sub: "Bench runs in progress", icon: "microscope", route: "testing-results", params: { tab: "processing" } },
      { title: "Verified & Published", count: completedCount, sub: "Finalized reports today", icon: "check-circle-2", route: "reports-catalogue", params: { tab: "lab-reports" } }
    ] : [
      { title: "Bench Queue / Ready", count: inProcessingCount, sub: "Received & active analyzer runs", icon: "microscope", route: "testing-results", params: { tab: "processing" } },
      { title: "Result Entry Due", count: pendingEntryCount, sub: "Drafts, returned & bench completions", icon: "file-edit", route: "testing-results", params: { tab: "entry" } },
      { title: "Pending Sample Draw", count: pendingCollection.length, sub: "Collection & recollection queue", icon: "test-tube-2", route: "samples", params: { tab: "pending-collection" } },
      { title: "Verified & Published", count: completedCount, sub: "Finalized reports today", icon: "check-circle-2", route: "reports-catalogue", params: { tab: "lab-reports" } }
    ];

    // Queue Filter Pills
    const queueFilters = [
      { id: "all", label: "All Orders", fn: o => o.status !== "Verified & Published" && o.status !== "Published" },
      { id: "pending", label: "Pending", fn: o => ["New", "Sample Pending", "Recollection Required", "Collected", "Received", "Pending Verification"].includes(o.status) },
      { id: "in-progress", label: "In Progress", fn: o => ["In Progress", "Paused", "Completed", "Returned for Correction"].includes(o.status) },
      { id: "urgent", label: "Urgent / STAT", fn: o => o.priority === "STAT" || o.priority === "Urgent" },
      { id: "completed", label: "Completed", fn: o => o.status === "Verified & Published" }
    ];
    const activeQFilter = queueFilters.find(f => f.id === this._queueFilter) || queueFilters[0];

    const priorityRank = { STAT: 0, Urgent: 1, Routine: 2 };
    const roleStatusScore = (o) => {
      if (isPhlebotomy) {
        if (o.status === "Recollection Required") return 0;
        if (o.status === "Sample Pending" || o.status === "New") return 1;
        if (o.status === "Collected") return 2;
        return 3;
      }
      if (isMLS) {
        if (o.status === "Returned for Correction") return 0;
        if (o.status === "In Progress" || o.status === "Paused") return 1;
        if (o.status === "Received" || o.status === "Completed") return 2;
        return 3;
      }
      if (o.status === "Pending Verification") return 0;
      if (o.priority === "STAT") return 1;
      return 2;
    };

    const filteredQueueOrders = orders
      .filter(activeQFilter.fn)
      .sort((a, b) => {
        const rs = roleStatusScore(a) - roleStatusScore(b);
        if (rs !== 0) return rs;
        return (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3);
      })
      .slice(0, 7);

    // 6-Row Attention Required Panel (Preserves remaining 6 workload categories cleanly)
    const attentionRows = [
      {
        title: "Critical Results",
        sub: "Panic values awaiting acknowledgement",
        count: unackCriticals.length,
        critical: unackCriticals.length > 0,
        icon: "siren",
        route: "communications",
        params: { tab: "critical" }
      },
      {
        title: "Escalated Critical Results",
        sub: "Waiting for doctor callback / read-back",
        count: escalatedCritCount,
        critical: escalatedCritCount > 0,
        icon: "alert-octagon",
        route: "communications",
        params: { tab: "alerts" }
      },
      {
        title: "RPM Triggered Lab Requests",
        sub: "Home telemetry & device escalations",
        count: rpmTriggeredCount,
        critical: false,
        icon: "activity",
        route: "orders-queue",
        params: { tab: "orders", source: "RPM Triggered" }
      },
      {
        title: "Care Program Pending Tests",
        sub: "Longitudinal chronic-care protocols",
        count: carePendingCount,
        critical: false,
        icon: "heart-pulse",
        route: "patients-care",
        params: { tab: "care-programs" }
      },
      {
        title: "Pending Consent Requests",
        sub: "Awaiting patient data authorization",
        count: consentRequests.length,
        critical: false,
        icon: "shield-alert",
        route: "consent",
        params: {}
      },
      {
        title: "Notifications",
        sub: "Unread operational & clinician updates",
        count: unreadNotifsCount,
        critical: false,
        icon: "bell",
        route: "communications",
        params: { tab: "notifications" }
      }
    ];

    const getInitials = (name) =>
      (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    container.innerHTML = `
      <div class="fade-in">
        <!-- 1. COMPACT CRITICAL ALERT BANNER -->
        ${topCritical || topAlert ? `
          <div class="dash-v2-alert-bar">
            <div class="dash-v2-alert-left">
              <i data-lucide="alert-triangle"></i>
              <span class="dash-v2-alert-count">${totalUnresolvedCrit} Unresolved</span>
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                ${
                  topCritical
                    ? `<strong>${DataStore.escapeHtml(topCritical.patientName)}</strong> (${DataStore.escapeHtml(topCritical.patientId)}) &mdash; ${DataStore.escapeHtml(topCritical.analyte)} ${DataStore.escapeHtml(topCritical.value)} (${DataStore.escapeHtml(topCritical.assignedDepartment || topCritical.orderingDoctor)})`
                    : `<strong>${DataStore.escapeHtml(topAlert.patientName)}</strong> (${DataStore.escapeHtml(topAlert.patientId)}) &mdash; ${DataStore.escapeHtml(topAlert.title)}`
                }
              </span>
            </div>
            <div class="dash-v2-alert-actions">
              <button type="button" class="dash-v2-btn-red" onclick="${
                topCritical
                  ? `SafetyClinicalModule.openAcknowledgeCriticalModal('${DataStore.escapeHtml(topCritical.id)}')`
                  : `SafetyClinicalModule.openAcknowledgeAlertModal('${DataStore.escapeHtml(topAlert.id)}')`
              }">
                Acknowledge
              </button>
              <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('critical-alerts', { tab: 'critical' })">
                Review Alerts
              </button>
            </div>
          </div>
        ` : ""}

        <!-- 2. DASHBOARD HEADER -->
        <div class="dash-v2-header">
          <div class="dash-v2-header-left">
            <h1>Laboratory Overview</h1>
            <div class="dash-v2-header-meta">
              <span><strong>${DataStore.escapeHtml(facilityName)}</strong></span>
              <span class="dash-v2-header-sep">&bull;</span>
              <span>${DataStore.escapeHtml(todayLabel)}</span>
              <span class="dash-v2-header-sep">&bull;</span>
              <span>Shift: <strong>${DataStore.escapeHtml(shiftLabel)}</strong></span>
            </div>
          </div>
          <div class="dash-v2-header-actions">
            <button type="button" class="dash-v2-new-order-btn" onclick="OrdersSamplesModule.openCreateOrderModal()">
              <i data-lucide="plus"></i>
              <span>New Lab Order</span>
            </button>
          </div>
        </div>

        <!-- 3. TOP 4 PRIMARY KPI CARDS -->
        <div class="dash-v2-kpi-grid">
          ${primaryKpis.map(box => `
            <div
              class="dash-v2-kpi"
              onclick="Navigation.navigateTo('${box.route}', ${JSON.stringify(box.params).replace(/"/g, "'")})"
            >
              <div class="dash-v2-kpi-top">
                <span class="dash-v2-kpi-title">${DataStore.escapeHtml(box.title)}</span>
                <div class="dash-v2-kpi-icon"><i data-lucide="${box.icon}"></i></div>
              </div>
              <div class="dash-v2-kpi-val">${box.count}</div>
              <div class="dash-v2-kpi-sub">${DataStore.escapeHtml(box.sub)}</div>
            </div>
          `).join("")}
        </div>

        <!-- 5 & 6. TWO-COLUMN WORKSPACE (68% TODAY'S WORK QUEUE | 32% ATTENTION REQUIRED) -->
        <div class="dash-v2-main-grid">

          <!-- LEFT PANEL: TODAY'S WORK QUEUE -->
          <div class="dash-v2-card">
            <div class="dash-v2-card-head">
              <div class="dash-v2-card-title">
                <i data-lucide="list-checks"></i>
                <span>Today's Work Queue</span>
              </div>
              <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('orders-queue', { tab: 'orders', resetFilters: '1' })">View All</button>
            </div>

            <div class="dash-v2-qfilters">
              ${queueFilters.map(qf => `
                <button
                  type="button"
                  class="dash-v2-qfilter-btn ${qf.id === activeQFilter.id ? "active" : ""}"
                  onclick="DashboardModule.setQueueFilter('${qf.id}')"
                >
                  ${DataStore.escapeHtml(qf.label)}
                </button>
              `).join("")}
            </div>

            <div class="table-responsive">
              <table class="dash-v2-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Patient</th>
                    <th>Test Name</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredQueueOrders.map(o => {
                    const patient = DataStore.getPatientById(o.patientId);
                    const hasRestricted = patient && patient.consentPermissions && Object.values(patient.consentPermissions).some(v => v === false);
                    const isCrit = o.priority === "STAT" || o.status === "Recollection Required";
                    const isReady = o.status === "Verified & Published" || o.status === "Completed";
                    const pillCls = isCrit ? "critical" : (isReady ? "ready" : "pending");
                    const prioCls = String(o.priority || "Routine").toLowerCase();
                    const shortOrder = o.id.replace("ORD-2026-", "ORD-");

                    return `
                      <tr>
                        <td class="font-mono" style="font-weight:700; color:#111827; white-space:nowrap;">${DataStore.escapeHtml(shortOrder)}</td>
                        <td>
                          <div class="dash-v2-pt-cell">
                            <div class="dash-v2-avatar">${DataStore.escapeHtml(getInitials(o.patientName))}</div>
                            <div>
                              <div class="dash-v2-pt-name" style="display:flex; align-items:center; gap:4px;">
                                <span>${DataStore.escapeHtml(o.patientName)}</span>
                                ${hasRestricted ? `<i data-lucide="lock" title="Patient has consent-restricted categories" style="width:11px;height:11px;color:#6B7280;"></i>` : ""}
                              </div>
                              <div class="dash-v2-pt-id">${DataStore.escapeHtml(o.patientId)}</div>
                            </div>
                          </div>
                        </td>
                        <td style="max-width:125px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#374151;" title="${DataStore.escapeHtml(o.testName)}">
                          ${DataStore.escapeHtml(o.testName)}
                        </td>
                        <td>
                          <span class="dash-v2-prio-pill ${prioCls}">${DataStore.escapeHtml(o.priority || "Routine")}</span>
                        </td>
                        <td>
                          <span class="dash-v2-status-pill ${pillCls}">
                            <span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(o.status)}
                          </span>
                        </td>
                        <td style="text-align:right;">
                          ${this._orderDashV2Btn(o, user)}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                  ${filteredQueueOrders.length === 0 ? `
                    <tr><td colspan="6" style="padding:30px; text-align:center; color:#6B7280;">No orders match "${DataStore.escapeHtml(activeQFilter.label)}" in ${DataStore.escapeHtml(facilityName)}.</td></tr>
                  ` : ""}
                </tbody>
              </table>
            </div>
          </div>

          <!-- RIGHT PANEL: ATTENTION REQUIRED -->
          <div class="dash-v2-card">
            <div class="dash-v2-card-head">
              <div class="dash-v2-card-title">
                <i data-lucide="bell-ring"></i>
                <span>Attention Required</span>
              </div>
              <span style="font-size:11px; color:#6B7280;">Live Queues</span>
            </div>
            <div class="dash-v2-attn-rows">
              ${attentionRows.map(row => `
                <button
                  type="button"
                  class="dash-v2-attn-row ${row.critical ? "is-critical" : ""}"
                  onclick="Navigation.navigateTo('${row.route}', ${JSON.stringify(row.params).replace(/"/g, "'")})"
                >
                  <div class="dash-v2-attn-row-left">
                    <div class="dash-v2-attn-row-icon">
                      <i data-lucide="${row.icon}"></i>
                    </div>
                    <div>
                      <div class="dash-v2-attn-row-title">${DataStore.escapeHtml(row.title)}</div>
                      <div class="dash-v2-attn-row-sub">${DataStore.escapeHtml(row.sub)}</div>
                    </div>
                  </div>
                  <div class="dash-v2-attn-row-right">
                    <span class="dash-v2-attn-badge">${row.count}</span>
                    <i data-lucide="chevron-right" class="dash-v2-attn-chevron"></i>
                  </div>
                </button>
              `).join("")}
            </div>
          </div>

        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  _orderDashV2Btn(order, user) {
    const id = DataStore.escapeHtml(order.id);
    const roleShort = String((user && (user.roleShort || user.role)) || "").toLowerCase();
    const isPhlebotomy = roleShort.includes("phlebotomy");
    const canVerify = Boolean(user && user.canVerifyResults);

    switch (order.status) {
      case "New":
        return `<button type="button" class="dash-v2-start-btn" onclick="OrdersSamplesModule.acceptOrder('${id}')">Accept</button>`;
      case "Sample Pending":
        return `<button type="button" class="dash-v2-start-btn" onclick="Navigation.navigateTo('samples', { tab: 'collection', orderId: '${id}' })">Collect</button>`;
      case "Recollection Required":
        return `<button type="button" class="dash-v2-btn-red" style="padding:5px 12px; font-size:11.5px;" onclick="Navigation.navigateTo('samples', { tab: 'collection', orderId: '${id}', recollect: '1' })">Recollect</button>`;
      case "Collected":
        return `<button type="button" class="dash-v2-start-btn" onclick="Navigation.navigateTo('samples', { tab: 'management', status: 'Collected' })">Receive</button>`;
      case "Received":
      case "Paused":
        if (isPhlebotomy) {
          return `<button type="button" class="dash-v2-btn-white" style="padding:5px 11px; font-size:11.5px;" onclick="OrdersSamplesModule.openOrderDetailsModal('${id}')">View</button>`;
        }
        return `<button type="button" class="dash-v2-start-btn" onclick="Navigation.navigateTo('testing-results', { tab: 'processing', orderId: '${id}' })">Process</button>`;
      case "In Progress":
      case "Completed":
      case "Returned for Correction":
        if (isPhlebotomy) {
          return `<button type="button" class="dash-v2-btn-white" style="padding:5px 11px; font-size:11.5px;" onclick="OrdersSamplesModule.openOrderDetailsModal('${id}')">View</button>`;
        }
        return `<button type="button" class="dash-v2-start-btn" onclick="Navigation.navigateTo('testing-results', { tab: 'entry', orderId: '${id}' })">Enter Results</button>`;
      case "Pending Verification":
        if (canVerify) {
          return `<button type="button" class="dash-v2-start-btn" onclick="Navigation.navigateTo('testing-results', { tab: 'verification', orderId: '${id}' })">Verify &amp; Sign</button>`;
        }
        return `<button type="button" class="dash-v2-btn-white" style="padding:5px 11px; font-size:11.5px;" onclick="OrdersSamplesModule.openOrderDetailsModal('${id}')">View</button>`;
      case "Verified & Published":
        return `<button type="button" class="dash-v2-btn-white" style="padding:5px 11px; font-size:11.5px;" onclick="Navigation.navigateTo('reports-catalogue', { tab: 'lab-reports' })">Report</button>`;
      default:
        return `<button type="button" class="dash-v2-btn-white" style="padding:5px 11px; font-size:11.5px;" onclick="OrdersSamplesModule.openOrderDetailsModal('${id}')">View</button>`;
    }
  },

  openNotification(notifId) {
    const all = DataStore.get().notifications || [];
    const found = all.find(n => n.id === notifId);
    if (found) {
      found.unread = false;
      DataStore.save();
      Navigation.updateSidebarBadges();
      Navigation.navigateTo(found.route || "communications/notifications");
    }
  },

  markAllNotificationsRead() {
    const notifs = DataStore.getNotifications();
    notifs.forEach(n => {
      n.unread = false;
    });
    DataStore.save();
    Navigation.updateSidebarBadges();
    App.showToast("Notifications Updated", "All facility notifications marked as read.", "success");
    Navigation.refresh();
  },

  /**
   * LAB-P1-002: Laboratory Profile
   */
  renderProfile(container) {
    const user = window.Auth ? Auth.getCurrentUser() : DataStore.get().staffAccounts[0];
    const activeFacilityName = DataStore.getActiveFacility();
    const facility =
      (DataStore.get().facilities || []).find(f => f.name === activeFacilityName) ||
      (DataStore.get().facilities || [])[0] ||
      {
        name: activeFacilityName,
        code: "MED-CLIA-0001",
        accreditation: "CAP / ISO 15189 Accredited",
        address: "Clinical Laboratory Campus",
        phone: "+1 (555) 210-4400",
        hours: "24/7 STAT · Routine 07:00–19:00"
      };

    const initials = (user.name || "Lab")
      .replace(/^Dr\.\s*/i, "")
      .split(" ")
      .map(p => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const licenseVerified = (user.licenseStatus || "").toLowerCase().includes("verified");

    container.innerHTML = `
      <div class="fade-in">
        <!-- Profile Header Overview Card -->
        <div class="portal-card" style="margin-bottom:18px;">
          <div class="portal-card-body" style="display:flex; align-items:center; justify-content:space-between; gap:18px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
              <div style="position:relative; width:74px; height:74px; border-radius:50%; background:#242424; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:700; overflow:hidden; border:2px solid var(--border-color); flex-shrink:0;">
                ${
                  user.photo
                    ? `<img src="${user.photo}" alt="${DataStore.escapeHtml(user.name)}" style="width:100%; height:100%; object-fit:cover;">`
                    : DataStore.escapeHtml(initials)
                }
              </div>
              <div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <h2 style="margin:0;">${DataStore.escapeHtml(user.name)}${user.credentials ? `, ${DataStore.escapeHtml(user.credentials)}` : ""}</h2>
                  <span class="badge-status ${licenseVerified ? "status-ready" : "status-waiting"}" style="background:${licenseVerified ? "#ECFDF5" : "#FFFBEB"} !important; color:${licenseVerified ? "#065F46" : "#92400E"} !important; border-color:${licenseVerified ? "#059669" : "#D97706"} !important;">
                    <i data-lucide="badge-check" style="width:12px;height:12px;"></i> License: ${DataStore.escapeHtml(user.licenseStatus || "Verified")}
                  </span>
                  <span class="badge-status status-ready" style="background:#171717 !important; color:#FFFFFF !important; border-color:#171717 !important;">
                    <i data-lucide="shield-check" style="width:12px;height:12px;"></i> Medora: ${DataStore.escapeHtml(user.medoraStatus || "Verified Staff")}
                  </span>
                </div>
                <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">
                  ${DataStore.escapeHtml(user.role)} &bull; <span class="mono-code">${DataStore.escapeHtml(user.id)}</span> &bull; License <span class="mono-code">${DataStore.escapeHtml(user.licenseNo)}</span>
                </div>
                <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">
                  Assigned Department: <strong>${DataStore.escapeHtml(user.department)}</strong> &bull; Working Hours: <strong>${DataStore.escapeHtml(user.workingHours)}</strong>
                </div>
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <input type="file" id="profilePictureInput" accept="image/*" class="hidden" onchange="DashboardModule.handleProfilePhotoUpload(event)">
              <button class="btn btn-secondary" onclick="document.getElementById('profilePictureInput').click()">
                <i data-lucide="upload"></i> Upload Profile Picture
              </button>
              ${
                user.photo
                  ? `<button class="btn btn-secondary" onclick="DashboardModule.removeProfilePhoto()"><i data-lucide="trash-2"></i> Remove Photo</button>`
                  : ""
              }
              <button class="btn btn-secondary" onclick="Auth.openChangePasswordModal()">
                <i data-lucide="key-round"></i> Change Password
              </button>
            </div>
          </div>
        </div>

        <!-- 2-Column Profile Editor & Laboratory Facility Info -->
        <div class="settings-layout">
          <div class="settings-col-main">
            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title">
                  <i data-lucide="user-cog"></i>
                  <span>Edit Personal &amp; Contact Information</span>
                </div>
                <span class="secondary-info">Persisted to active LIS profile</span>
              </div>
              <div class="portal-card-body">
                <form id="labProfileEditForm" onsubmit="DashboardModule.handleSaveProfile(event)">
                  <div class="form-row">
                    <div class="form-group">
                      <label for="profName">Full Name</label>
                      <input type="text" id="profName" class="form-control" value="${DataStore.escapeHtml(user.name)}" required>
                    </div>
                    <div class="form-group">
                      <label for="profCredentials">Clinical Credentials</label>
                      <input type="text" id="profCredentials" class="form-control" value="${DataStore.escapeHtml(user.credentials || "")}" placeholder="e.g., MD, FCAP / MLS (ASCP)">
                    </div>
                  </div>

                  <div class="form-row">
                    <div class="form-group">
                      <label for="profEmail">Clinical Email</label>
                      <input type="email" id="profEmail" class="form-control" value="${DataStore.escapeHtml(user.email)}" required>
                    </div>
                    <div class="form-group">
                      <label for="profPhone">Contact Phone</label>
                      <input type="text" id="profPhone" class="form-control" value="${DataStore.escapeHtml(user.phone || "")}" required>
                    </div>
                  </div>

                  <div class="form-row">
                    <div class="form-group">
                      <label for="profDepartment">Assigned Department</label>
                      <input type="text" id="profDepartment" class="form-control" value="${DataStore.escapeHtml(user.department || "")}" required>
                    </div>
                    <div class="form-group">
                      <label for="profHours">Working Hours</label>
                      <input type="text" id="profHours" class="form-control" value="${DataStore.escapeHtml(user.workingHours || "")}" required>
                    </div>
                  </div>

                  <div class="form-row">
                    <div class="form-group">
                      <label for="profLicense">Professional License Number</label>
                      <input type="text" id="profLicense" class="form-control mono-code" value="${DataStore.escapeHtml(user.licenseNo || "")}" required>
                    </div>
                    <div class="form-group">
                      <label for="profRole">Assigned Laboratory Role (Read-Only)</label>
                      <input type="text" id="profRole" class="form-control" value="${DataStore.escapeHtml(user.role)}" disabled style="background:#F5F5F5;">
                    </div>
                  </div>

                  <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:8px;">
                    <button type="button" class="btn btn-secondary" onclick="Navigation.refresh()">Reset Changes</button>
                    <button type="submit" class="btn btn-primary">
                      <i data-lucide="save"></i> Save Profile Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div class="settings-col-side">
            <!-- Laboratory Information Card -->
            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title">
                  <i data-lucide="building-2"></i>
                  <span>Laboratory Information</span>
                </div>
              </div>
              <div class="portal-card-body">
                <div class="shift-details-card">
                  <div class="shift-info-row">
                    <span class="shift-info-label">Facility Name</span>
                    <span class="shift-info-val" style="text-align:right;">${DataStore.escapeHtml(facility.name)}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">CLIA / Facility Code</span>
                    <span class="shift-info-val mono-code">${DataStore.escapeHtml(facility.code)}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">CAP / ISO Accreditation</span>
                    <span class="shift-info-val" style="text-align:right;">${DataStore.escapeHtml(facility.accreditation)}</span>
                  </div>
                  <div class="shift-info-row" style="align-items:flex-start;">
                    <span class="shift-info-label">Address</span>
                    <span class="shift-info-val" style="text-align:right; max-width:65%;">${DataStore.escapeHtml(facility.address)}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">Lab Desk Phone</span>
                    <span class="shift-info-val">${DataStore.escapeHtml(facility.phone)}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">Operating Hours</span>
                    <span class="shift-info-val" style="text-align:right;">${DataStore.escapeHtml(facility.hours)}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Verification & Role Compliance Card -->
            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title">
                  <i data-lucide="shield-check"></i>
                  <span>Verification &amp; Clinical Privileges</span>
                </div>
              </div>
              <div class="portal-card-body">
                <div class="shift-details-card">
                  <div class="shift-info-row">
                    <span class="shift-info-label">License Verification Status</span>
                    <span class="badge-status ${licenseVerified ? "status-ready" : "status-waiting"}">${DataStore.escapeHtml(user.licenseStatus || "Verified")}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">Medora Verification Status</span>
                    <span class="badge-status status-ready">${DataStore.escapeHtml(user.medoraStatus || "Verified")}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">Result Digital Sign-Off</span>
                    <span class="shift-info-val">${user.canVerifyResults ? "Authorized" : "Restricted (Pathologist Only)"}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">Order Cancellation Authority</span>
                    <span class="shift-info-val">${user.canCancelOrders ? "Authorized" : "Restricted (Pathologist Only)"}</span>
                  </div>
                  <div class="shift-info-row">
                    <span class="shift-info-label">Multi-Factor Auth (MFA)</span>
                    <span class="shift-info-val">${user.mfaRequired ? "Enforced" : "Optional"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  handleSaveProfile(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    if (!user) return;

    const newName = (document.getElementById("profName")?.value || "").trim();
    const newCreds = (document.getElementById("profCredentials")?.value || "").trim();
    const newEmail = (document.getElementById("profEmail")?.value || "").trim();
    const newPhone = (document.getElementById("profPhone")?.value || "").trim();
    const newDept = (document.getElementById("profDepartment")?.value || "").trim();
    const newHours = (document.getElementById("profHours")?.value || "").trim();
    const newLicense = (document.getElementById("profLicense")?.value || "").trim();

    if (!newName || !newEmail) {
      App.showToast("Validation Error", "Full Name and Clinical Email are required.", "warning");
      return;
    }

    user.name = newName;
    user.credentials = newCreds;
    user.email = newEmail;
    user.phone = newPhone;
    user.department = newDept;
    user.workingHours = newHours;
    user.licenseNo = newLicense;

    DataStore.save();
    DataStore.logAudit(
      "User Activity",
      "Laboratory Profile Updated",
      `Updated profile details for ${user.name} (${user.id}) — Dept: ${user.department}, Hours: ${user.workingHours}`
    );

    if (window.App) {
      App.updateHeaderProfile();
      App.showToast("Profile Saved", "Your laboratory profile information has been updated.", "success");
    }
    Navigation.refresh();
  },

  handleProfilePhotoUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      App.showToast("Invalid File", "Please select a valid image file (PNG, JPG, WebP).", "warning");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      App.showToast("File Too Large", "Profile picture must be smaller than 2 MB.", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const user = Auth.getCurrentUser();
      if (!user) return;
      user.photo = dataUrl;
      DataStore.save();
      DataStore.logAudit(
        "User Activity",
        "Profile Picture Uploaded",
        `Updated profile photo (${file.name}) for ${user.name} (${user.id})`
      );
      if (window.App) {
        App.updateHeaderProfile();
        App.showToast("Photo Updated", "Your laboratory profile picture has been saved.", "success");
      }
      Navigation.refresh();
    };
    reader.readAsDataURL(file);
  },

  removeProfilePhoto() {
    const user = Auth.getCurrentUser();
    if (!user) return;
    user.photo = "";
    DataStore.save();
    DataStore.logAudit("User Activity", "Profile Picture Removed", `Removed profile photo for ${user.name} (${user.id})`);
    if (window.App) {
      App.updateHeaderProfile();
      App.showToast("Photo Removed", "Profile avatar reset to staff initials.", "info");
    }
    Navigation.refresh();
  },

  // --- Shared formatting helpers ---
  _priorityBadge(priority) {
    if (priority === "STAT") return `<span class="badge-stat">STAT</span>`;
    if (priority === "Urgent") return `<span class="badge-urgent">Urgent</span>`;
    return `<span class="badge-routine">Routine</span>`;
  },

  _statusBadge(status) {
    const s = String(status || "");
    if (s === "Verified & Published" || s === "Completed" || s === "Stored") {
      return `<span class="badge-status status-completed">${DataStore.escapeHtml(s)}</span>`;
    }
    if (s === "Recollection Required" || s === "Rejected" || s === "Cancelled") {
      return `<span class="badge-status status-danger">${DataStore.escapeHtml(s)}</span>`;
    }
    if (s === "In Progress" || s === "In Testing" || s === "Received") {
      return `<span class="badge-status status-in-progress">${DataStore.escapeHtml(s)}</span>`;
    }
    return `<span class="badge-status status-waiting">${DataStore.escapeHtml(s)}</span>`;
  },

  _orderQuickActionBtn(order) {
    const id = DataStore.escapeHtml(order.id);
    switch (order.status) {
      case "New":
        return `<button class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.acceptOrder('${id}')">Accept</button>`;
      case "Sample Pending":
        return `<button class="btn btn-sm btn-primary" onclick="Navigation.navigateTo('samples', { tab: 'collection', orderId: '${id}' })">Collect</button>`;
      case "Recollection Required":
        return `<button class="btn btn-sm btn-critical" onclick="Navigation.navigateTo('samples', { tab: 'collection', orderId: '${id}', recollect: '1' })">Recollect</button>`;
      case "Collected":
      case "Received":
        return `<button class="btn btn-sm btn-primary" onclick="Navigation.navigateTo('testing-results', { tab: 'processing', orderId: '${id}' })">Process</button>`;
      case "In Progress":
        return `<button class="btn btn-sm btn-primary" onclick="Navigation.navigateTo('testing-results', { tab: 'entry', orderId: '${id}' })">Enter Result</button>`;
      case "Pending Verification":
        return `<button class="btn btn-sm btn-primary" onclick="Navigation.navigateTo('testing-results', { tab: 'verification', orderId: '${id}' })">Verify</button>`;
      case "Verified & Published":
        return `<button class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('reports-catalogue', { tab: 'lab-reports' })">Report</button>`;
      default:
        return `<button class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderDetailsModal('${id}')">View</button>`;
    }
  }
};

window.DashboardModule = DashboardModule;
