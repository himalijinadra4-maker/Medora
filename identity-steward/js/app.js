/**
 * APP.JS — Identity Steward Portal Shell, Dashboard, Verification & Duplicate Detection (IDS-P1-002 to IDS-P1-004)
 */

window.App = (() => {
  const PROTECTED_PAGES = new Set([
    "dashboard",
    "duplicates",
    "merge-requests",
    "verification",
    "affiliations",
    "alerts",
    "audit-log",
    "access-requests",
    "settings",
    "help",
    "change-password"
  ]);

  const dashboardState = {
    activeTab: "duplicates",
    search: "",
    status: "All",
    priority: "All",
    date: ""
  };

  const verificationFilterState = {
    search: "",
    status: "All",
    priority: "All"
  };

  const duplicateFilterState = {
    activeTab: "Pending Review", // Pending Review | Confirmed Duplicate | Merge Requests | Merge History | Recovery Requests | Not a Duplicate
    search: "",
    scoreLevel: "All",
    status: "All",
    date: "",
    scanNotice: ""
  };

  const affiliationFilterState = {
    activeTab: "Pending Requests", // Pending Requests | Active Affiliations | Facility Transfers | History
    search: "",
    department: "All",
    status: "All",
    date: "",
    notice: ""
  };

  const auditFilterState = {
    mainTab: "Audit Log", // Reports | Audit Log
    activeTab: "All Activities", // All Activities | Verification History | Duplicate & Merge History | Recovery History | Identity Changes | Affiliation History
    search: "",
    activityType: "All",
    performedBy: "All",
    dateFrom: "",
    dateTo: "",
    result: "All",
    page: 1
  };

  const reportState = {
    reportType: "Duplicate Report", // Duplicate Report | Merge Report | Verification Report | Identity Quality Report
    datePreset: "Last 30 Days",
    dateFrom: "",
    dateTo: "",
    status: "All",
    search: "",
    page: 1,
    generated: false,
    generatedAt: "",
    notice: ""
  };

  const accessFilterState = {
    activeTab: "My Requests", // My Requests | Pending Approval | Active Access | History
    search: "",
    status: "All",
    date: "",
    notice: "",
    noticeType: "success"
  };

  const settingsState = {
    activeTab: "profile", // profile | notifications | language | password
    notice: "",
    noticeType: "success"
  };

  const helpState = {
    activeTab: "guide", // guide | faq | tickets | contact
    guideSearch: "",
    faqSearch: "",
    ticketSearch: "",
    ticketStatus: "All",
    ticketPriority: "All",
    notice: "",
    noticeType: "success"
  };

  const alertFilterState = {
    search: "",
    severity: "All",
    status: "All"
  };

  let accessTimerId = null;

  let activeVerifyState = null;
  let activeMergeState = null;
  let activeRecoveryState = null;
  let verificationReturnRoute = null;

  function bindShellEvents() {
    const sidebar = document.getElementById("sidebar");
    const toggleBtns = [
      document.getElementById("sidebarToggleBtn"),
      document.getElementById("sidebarBottomCollapseBtn"),
      document.getElementById("headerSidebarToggle")
    ];

    toggleBtns.forEach((btn) => {
      if (btn && sidebar) {
        btn.addEventListener("click", () => {
          sidebar.classList.toggle("collapsed");
        });
      }
    });

    const profilePill = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");

    if (profilePill && profileDropdown) {
      profilePill.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
      });

      document.addEventListener("click", (e) => {
        if (!profileDropdown.contains(e.target) && !profilePill.contains(e.target)) {
          profileDropdown.classList.add("hidden");
        }
      });
    }

    ["dropdownProfileLink", "dropdownSettingsLink", "dropdownChangePasswordLink"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && profileDropdown) {
        el.addEventListener("click", () => {
          profileDropdown.classList.add("hidden");
        });
      }
    });

    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAllBtn = document.getElementById("dropdownMarkAllRead");
    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        syncHeaderNotifications();
        notifDropdown.classList.toggle("hidden");
      });
      document.addEventListener("click", (e) => {
        if (!notifDropdown.contains(e.target) && !notifBtn.contains(e.target)) {
          notifDropdown.classList.add("hidden");
        }
      });
    }
    if (markAllBtn) {
      markAllBtn.addEventListener("click", () => {
        const badge = document.getElementById("headerNotifBadge");
        if (badge) badge.textContent = "0";
        if (notifDropdown) notifDropdown.classList.add("hidden");
      });
    }

    // Online / Offline Status Dropdown (Nurse Portal parity)
    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onlineMenu.classList.toggle("hidden");
      });
      document.addEventListener("click", (e) => {
        if (!onlineMenu.contains(e.target) && !onlineBtn.contains(e.target)) {
          onlineMenu.classList.add("hidden");
        }
      });
    }

    // Global Search & Ctrl+K shortcut (Nurse Portal parity)
    const globalSearch = document.getElementById("globalSearchInput");
    const searchDropdown = document.getElementById("searchDropdown");
    if (globalSearch && searchDropdown) {
      globalSearch.addEventListener("input", (e) => {
        const q = e.target.value.trim().toLowerCase();
        if (!q || !window.IdentityData) {
          searchDropdown.classList.add("hidden");
          searchDropdown.innerHTML = "";
          return;
        }
        const pMatches = IdentityData.patients
          .filter((p) => `${p.id} ${p.fullName}`.toLowerCase().includes(q))
          .slice(0, 4)
          .map((p) => ({
            label: `${p.fullName} (${p.id})`,
            sub: `Patient • ${p.identityStatus}`,
            hash: `#verification/${p.id}`
          }));
        const proMatches = IdentityData.professionals
          .filter((pr) => `${pr.id} ${pr.fullName}`.toLowerCase().includes(q))
          .slice(0, 3)
          .map((pr) => ({
            label: `${pr.fullName} (${pr.id})`,
            sub: `${pr.designation} • ${pr.department}`,
            hash: "#affiliations"
          }));
        const results = [...pMatches, ...proMatches];
        searchDropdown.innerHTML = results.length
          ? results
              .map(
                (r) => `
              <div class="search-dropdown-item" onclick="window.location.hash='${r.hash}'; document.getElementById('searchDropdown').classList.add('hidden'); document.getElementById('globalSearchInput').value='';" style="padding:8px 12px; cursor:pointer; border-bottom:1px solid var(--border-subtle);">
                <div style="font-size:12.5px; font-weight:600; color:var(--text-primary);">${r.label}</div>
                <div style="font-size:11px; color:var(--text-secondary);">${r.sub}</div>
              </div>
            `
              )
              .join("")
          : `<div style="padding:10px 12px; font-size:12px; color:var(--text-secondary);">No matching records found.</div>`;
        searchDropdown.classList.remove("hidden");
      });

      document.addEventListener("click", (e) => {
        if (!searchDropdown.contains(e.target) && e.target !== globalSearch) {
          searchDropdown.classList.add("hidden");
        }
      });

      document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          globalSearch.focus();
        }
      });
    }

    const logoutBtn = document.getElementById("headerLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        if (profileDropdown) profileDropdown.classList.add("hidden");
        Auth.requestLogout();
      });
    }

    const modalCloseBtn = document.getElementById("modalCloseBtn");
    const modalOverlay = document.getElementById("modalOverlay");
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
    if (modalOverlay) {
      modalOverlay.addEventListener("click", (e) => {
        if (e.target === modalOverlay) closeModal();
      });
    }

    window.addEventListener("hashchange", () => {
      const page = window.location.hash.replace(/^#/, "") || "dashboard";
      navigate(page);
    });
  }

  function applyLanguageTranslations() {
    if (!window.IdentityData) return;
    const navMap = {
      "dashboard": "nav.dashboard",
      "duplicates": "nav.duplicates",
      "verification": "nav.verification",
      "affiliations": "nav.affiliations",
      "alerts": "nav.alerts",
      "audit-log": "nav.audit",
      "access-requests": "nav.access",
      "settings": "nav.settings",
      "help": "nav.help"
    };
    document.querySelectorAll(".sidebar-nav .nav-item").forEach((item) => {
      const page = item.getAttribute("data-page");
      const labelEl = item.querySelector(".nav-label");
      if (page && labelEl && navMap[page]) {
        labelEl.textContent = IdentityData.t(navMap[page]);
      }
    });
  }

  function syncUserHeader(user) {
    const profile = window.IdentityData ? IdentityData.getUserSettings().profile : user;
    if (!profile) return;
    const fullName = profile.fullName || profile.name || "Alex Morgan";
    const initials = fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "AM";

    const initialsEl = document.getElementById("headerUserInitials");
    const nameEl = document.getElementById("headerUserName");
    const roleEl = document.getElementById("headerUserRole");
    const ddNameEl = document.getElementById("dropdownUserName");
    const ddIdEl = document.getElementById("dropdownUserId");
    const ddDeptEl = document.getElementById("dropdownUserDept");

    if (initialsEl) {
      if (profile.photo) {
        initialsEl.innerHTML = `<img src="${profile.photo}" alt="Avatar" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;">`;
      } else {
        initialsEl.textContent = initials;
      }
    }
    if (nameEl) nameEl.textContent = fullName;
    if (roleEl) roleEl.textContent = `${profile.role} • ${profile.employeeId}`;
    if (ddNameEl) ddNameEl.textContent = fullName;
    if (ddIdEl) ddIdEl.textContent = `Employee ID: ${profile.employeeId}`;
    if (ddDeptEl) ddDeptEl.textContent = profile.department;
    applyLanguageTranslations();
    syncHeaderNotifications();
  }

  function syncHeaderNotifications() {
    if (!window.IdentityData) return;
    const alerts = IdentityData.identityAlerts.filter((a) => a.status === "Pending" || a.status === "In Review");
    const badge = document.getElementById("headerNotifBadge");
    const list = document.getElementById("headerNotifList");
    if (badge) badge.textContent = String(alerts.length);
    if (list) {
      list.innerHTML = alerts.length
        ? alerts
            .slice(0, 5)
            .map(
              (a) => `
            <div class="notif-dropdown-item" onclick="window.location.hash='#alerts'; document.getElementById('headerNotifDropdown').classList.add('hidden');">
              <div style="font-size:12px; font-weight:600; color:var(--text-primary);">${a.alertType}</div>
              <div style="font-size:11px; color:var(--text-secondary);">${a.patientRef} &bull; ${a.date}</div>
            </div>
          `
            )
            .join("")
        : `<div style="padding:14px; font-size:12px; color:var(--text-secondary); text-align:center;">No active identity alerts.</div>`;
    }
  }

  function updateSidebarActive(page) {
    document.querySelectorAll(".sidebar-nav .nav-item").forEach((item) => {
      item.classList.toggle("active", item.getAttribute("data-page") === page);
    });
  }

  function navigate(rawPage) {
    const clean = (rawPage || "dashboard").replace(/^#/, "");
    const parts = clean.split("/");
    const page = parts[0] || "dashboard";
    const subId = parts[1] || null;

    if (!Auth.isAuthenticated()) {
      if (page === "forgot-password") {
        Auth.showAuthView("forgot");
      } else {
        if (window.location.hash !== "#login") {
          window.location.hash = "#login";
        }
        Auth.showAuthView("login");
      }
      return;
    }

    const targetPage = PROTECTED_PAGES.has(page) ? page : "dashboard";
    updateSidebarActive(targetPage === "merge-requests" ? "duplicates" : targetPage);

    if (targetPage === "dashboard") {
      verificationReturnRoute = null;
      renderDashboard();
    } else if (targetPage === "duplicates") {
      verificationReturnRoute = null;
      if (subId === "merge" && parts[2]) {
        renderMergeWorkspace(parts[2]);
      } else if (subId === "audit" && parts[2]) {
        renderMergeAuditDetail(parts[2]);
      } else if (subId === "recover-request" && parts[2]) {
        renderRecoveryRequestForm(parts[2]);
      } else if (subId === "recovery" && parts[2]) {
        renderRecoveryWorkspace(parts[2]);
      } else if (subId) {
        renderCompareRecords(subId);
      } else {
        renderDuplicatePatientsPage();
      }
    } else if (targetPage === "merge-requests") {
      verificationReturnRoute = null;
      duplicateFilterState.activeTab = "Merge Requests";
      window.location.hash = "#duplicates";
    } else if (targetPage === "verification") {
      if (subId) {
        renderVerificationDetails(subId);
      } else {
        verificationReturnRoute = null;
        renderVerificationQueuePage();
      }
    } else if (targetPage === "affiliations") {
      verificationReturnRoute = null;
      if (subId === "review" && parts[2]) {
        renderAffiliationReview(parts[2]);
      } else if (subId === "active" && parts[2]) {
        renderActiveAffiliationDetail(parts[2]);
      } else if (subId === "transfer" && parts[2]) {
        renderTransferFacilityPage(parts[2]);
      } else if (subId === "transfer-review" && parts[2]) {
        renderTransferReviewPage(parts[2]);
      } else {
        renderAffiliationsPage();
      }
    } else if (targetPage === "alerts") {
      verificationReturnRoute = null;
      renderReadOnlyModulePage(targetPage);
    } else if (targetPage === "audit-log") {
      verificationReturnRoute = null;
      if (subId) {
        renderAuditLogDetail(subId);
      } else {
        renderAuditLogPage();
      }
    } else if (targetPage === "access-requests") {
      verificationReturnRoute = null;
      stopAccessCountdown();
      if (subId === "new") {
        renderRequestAccessForm();
      } else if (subId === "review" && parts[2]) {
        renderAccessApprovalReview(parts[2]);
      } else if (subId === "view" && parts[2]) {
        renderRestrictedRecordView(parts[2]);
      } else if (subId === "detail" && parts[2]) {
        renderAccessHistoryDetail(parts[2]);
      } else {
        renderAccessRequestsPage();
      }
    } else if (targetPage === "settings") {
      if (subId && ["profile", "notifications", "language", "password"].includes(subId)) {
        settingsState.activeTab = subId;
      }
      renderSettings();
    } else if (targetPage === "help") {
      if (subId === "new-ticket") {
        renderNewTicketForm();
      } else if (subId === "ticket" && parts[2]) {
        renderTicketDetail(parts[2]);
      } else {
        renderHelp();
      }
    } else if (targetPage === "change-password") {
      settingsState.activeTab = "password";
      updateSidebarActive("settings");
      renderSettings();
    }
  }

  // =========================================================================
  // STATUS & PRIORITY BADGES
  // =========================================================================
  function statusBadge(status) {
    const map = {
      "Pending": "status-pending",
      "Pending Review": "status-pending",
      "Pending Merge": "status-pending",
      "In Review": "status-in-review",
      "Resolved": "status-resolved",
      "Completed": "status-verified",
      "Confirmed Duplicate": "status-mismatch",
      "Not a Duplicate": "status-resolved",
      "Pending Verification": "status-pending-verification",
      "Verified": "status-verified",
      "Information Mismatch": "status-mismatch",
      "More Information Required": "status-more-info",
      "Active": "status-verified",
      "Merged": "severity-low",
      "Reversed": "status-more-info",
      "Pending Approval": "status-pending-verification",
      "Approved": "status-more-info",
      "Rejected": "status-mismatch",
      "In Recovery": "status-in-review",
      "Recovered": "status-verified",
      "Recovery Failed": "status-mismatch",
      "Transfer Pending": "status-pending-verification",
      "Transfer Scheduled": "status-more-info",
      "Transferred": "status-verified",
      "Inactive": "severity-low",
      "Expired": "severity-low",
      "Revoked": "status-mismatch",
      "Cancelled": "severity-low",
      "Open": "status-more-info",
      "In Progress": "status-pending-verification",
      "Awaiting Your Response": "status-pending-verification",
      "Closed": "severity-low"
    };
    const cls = map[status] || "status-pending";
    return `<span class="status-pill ${cls}">${status}</span>`;
  }

  function priorityBadge(level) {
    const map = {
      "High": "severity-high",
      "Medium": "severity-medium",
      "Low": "severity-low"
    };
    const cls = map[level] || "severity-low";
    return `<span class="status-pill ${cls}">${level}</span>`;
  }

  function matchScoreBadge(score, level, colorClass) {
    return `<span class="status-pill ${colorClass}">${score}% &bull; ${level}</span>`;
  }

  function nidResultBadge(result) {
    if (result === "Verified") return `<span class="status-pill status-verified">Verified</span>`;
    if (result === "Information Mismatch") return `<span class="status-pill status-mismatch">Information Mismatch</span>`;
    if (result === "Invalid ID") return `<span class="status-pill status-mismatch">Invalid ID</span>`;
    if (result === "Verification Unavailable") return `<span class="status-pill status-pending-verification">Verification Unavailable</span>`;
    return `<span class="status-pill severity-low">Not Verified Yet</span>`;
  }

  function getCategoryDate(item, category) {
    if (category === "duplicates") return item.detectedDate;
    if (category === "alerts") return item.date;
    return item.requestDate || item.requestedDate;
  }

  function filterRecords(records, category) {
    const q = dashboardState.search.trim().toLowerCase();
    return records.filter((item) => {
      const itemStatus = category === "verification" ? item.identityStatus : item.status;
      if (dashboardState.status !== "All" && itemStatus !== dashboardState.status) {
        return false;
      }
      const itemPriority =
        category === "alerts"
          ? item.severity
          : category === "duplicates"
          ? item.score >= 90
            ? "High"
            : item.score >= 70
            ? "Medium"
            : "Low"
          : item.priority;
      if (dashboardState.priority !== "All" && itemPriority !== dashboardState.priority) {
        return false;
      }
      if (dashboardState.date && getCategoryDate(item, category) !== dashboardState.date) {
        return false;
      }
      if (q) {
        if (category === "duplicates") {
          const pA = IdentityData.getPatientById(item.patientAId);
          const pB = IdentityData.getPatientById(item.patientBId);
          const hay = `${item.pairId} ${item.matchReason} ${pA?.id} ${pA?.fullName} ${pB?.id} ${pB?.fullName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        } else {
          const hay = JSON.stringify(item).toLowerCase();
          if (!hay.includes(q)) return false;
        }
      }
      return true;
    });
  }

  function renderEmptyState(title, message) {
    return `
      <div class="empty-state-box">
        <i data-lucide="inbox"></i>
        <h4>${title}</h4>
        <p>${message}</p>
      </div>
    `;
  }

  function getRecordsByCategory(category) {
    if (category === "duplicates") {
      return IdentityData.duplicateCandidates.filter((c) => c.status === "Pending Review");
    }
    if (category === "merge-requests") {
      return IdentityData.mergeRequests.filter((r) => r.status === "Pending Merge");
    }
    if (category === "recovery-requests") {
      return IdentityData.recoveryRequests.filter((r) => r.status === "Pending Approval" || r.status === "Approved" || r.status === "In Recovery");
    }
    if (category === "access-requests") {
      IdentityData.expireElapsedAccess();
      return IdentityData.accessRequests.filter((r) => r.status === "Pending Approval");
    }
    if (category === "verification") return IdentityData.getVerificationQueue();
    if (category === "affiliations") return IdentityData.affiliationRequests;
    if (category === "alerts") return IdentityData.identityAlerts;
    return [];
  }

  function renderCategoryTable(category, records, returnPage) {
    if (!records.length) {
      return renderEmptyState(
        "No matching records found",
        "There are no pending identity items matching your current filters."
      );
    }

    if (category === "duplicates") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Patient Name</th>
                <th>Possible Duplicate</th>
                <th>Match Score</th>
                <th>Match Reason</th>
                <th>Detected Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map((c) => {
                  const pA = IdentityData.getPatientById(c.patientAId);
                  const pB = IdentityData.getPatientById(c.patientBId);
                  return `
                    <tr>
                      <td class="font-mono">${pA ? pA.id : c.patientAId}</td>
                      <td><strong>${pA ? pA.fullName : c.patientAId}</strong></td>
                      <td>${pB ? `${pB.id} • ${pB.fullName}` : c.patientBId}</td>
                      <td>${matchScoreBadge(c.score, c.matchLevel, c.matchColorClass)}</td>
                      <td>${c.matchReason}</td>
                      <td class="font-mono">${c.detectedDate}</td>
                      <td>${statusBadge(c.status)}</td>
                      <td>
                        <button type="button" class="btn btn-primary btn-sm" onclick="App.openCompareRecords('${c.pairId}')">
                          Compare Records
                        </button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (category === "merge-requests") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient Name</th>
                <th>Patient Record IDs</th>
                <th>Match Score</th>
                <th>Identity Status</th>
                <th>Requested By</th>
                <th>Request Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map((r) => {
                  const pA = IdentityData.getPatientById(r.patientAId);
                  const pB = IdentityData.getPatientById(r.patientBId);
                  const cand = IdentityData.getDuplicateCandidateById(r.pairId);
                  const bothVerified = pA?.identityStatus === "Verified" && pB?.identityStatus === "Verified";
                  return `
                    <tr>
                      <td class="font-mono">${r.id}</td>
                      <td><strong>${pA ? pA.fullName : r.patientAId}</strong></td>
                      <td class="font-mono">${r.patientAId} / ${r.patientBId}</td>
                      <td>${cand ? matchScoreBadge(cand.score, cand.matchLevel, cand.matchColorClass) : "—"}</td>
                      <td>${statusBadge(bothVerified ? "Verified" : "Pending Verification")}</td>
                      <td>${r.requestedBy}</td>
                      <td class="font-mono">${r.requestDate}</td>
                      <td>${statusBadge(r.status)}</td>
                      <td>
                        <button type="button" class="btn btn-primary btn-sm" onclick="App.openMergeWorkspace('${r.id}')">
                          Review &amp; Merge
                        </button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (category === "verification") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Patient Name</th>
                <th>Verification Reason</th>
                <th>Requested Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map(
                  (r) => `
                <tr>
                  <td class="font-mono">${r.id}</td>
                  <td><strong>${r.fullName}</strong></td>
                  <td>${r.verificationReason}</td>
                  <td class="font-mono">${r.requestedDate}</td>
                  <td>${priorityBadge(r.priority)}</td>
                  <td>${statusBadge(r.identityStatus)}</td>
                  <td>
                    <button type="button" class="btn btn-primary btn-sm" onclick="App.openVerificationDetail('${r.id}')">
                      Verify Identity
                    </button>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (category === "affiliations") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Professional Name</th>
                <th>Professional ID</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Requested Facility</th>
                <th>Request Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map(
                  (r) => `
                <tr>
                  <td class="font-mono">${r.id}</td>
                  <td><strong>${r.professionalName}</strong></td>
                  <td class="font-mono">${r.professionalId}</td>
                  <td>${r.designation}</td>
                  <td>${r.department}</td>
                  <td>${r.requestedFacility}</td>
                  <td class="font-mono">${r.requestDate}</td>
                  <td>${statusBadge(r.status)}</td>
                  <td>
                    <button type="button" class="btn btn-primary btn-sm" onclick="App.openAffiliationReview('${r.id}')">
                      Review
                    </button>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (category === "recovery-requests") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Merge Reference ID</th>
                <th>Patient Name</th>
                <th>Recovery Reason</th>
                <th>Requested By</th>
                <th>Requested Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map((r) => {
                  const actionLabel =
                    r.status === "Pending Approval"
                      ? "Authorize / Review"
                      : r.status === "Approved"
                      ? "Split &amp; Recover"
                      : "View Details";
                  return `
                    <tr>
                      <td class="font-mono">${r.id}</td>
                      <td class="font-mono">${r.mergeRefId}</td>
                      <td><strong>${r.patientName}</strong></td>
                      <td>${r.recoveryReason}</td>
                      <td>${r.requestedBy}</td>
                      <td class="font-mono">${r.requestedDate}</td>
                      <td>${statusBadge(r.status)}</td>
                      <td>
                        <button type="button" class="btn btn-primary btn-sm" onclick="App.openRecoveryWorkspace('${r.id}')">
                          ${actionLabel}
                        </button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (category === "access-requests") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Requested By</th>
                <th>Restricted Record</th>
                <th>Access Reason</th>
                <th>Requested Duration</th>
                <th>Request Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map(
                  (r) => `
                <tr>
                  <td class="font-mono">${r.id}</td>
                  <td>${r.requestedBy}</td>
                  <td>${r.restrictedRecord}</td>
                  <td>${r.accessReason}</td>
                  <td class="font-mono">${r.requestedDurationMin} min</td>
                  <td class="font-mono">${r.requestedDate}</td>
                  <td>${statusBadge(r.status)}</td>
                  <td>
                    <button type="button" class="btn btn-primary btn-sm" onclick="App.openAccessApprovalReview('${r.id}')">
                      Review
                    </button>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (category === "alerts") {
      return `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Alert</th>
                <th>Severity</th>
                <th>Patient Reference</th>
                <th>Date</th>
                <th>Status</th>
                <th>View Details</th>
              </tr>
            </thead>
            <tbody>
              ${records
                .map(
                  (r) => `
                <tr>
                  <td><strong>${r.alertType}</strong></td>
                  <td>${priorityBadge(r.severity)}</td>
                  <td>${r.patientRef}</td>
                  <td class="font-mono">${r.date}</td>
                  <td>${statusBadge(r.status)}</td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="App.openRecordDetail('alerts', '${r.id}', '${returnPage}')">
                      View Details
                    </button>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    return "";
  }

  // =========================================================================
  // 1. IDENTITY DASHBOARD
  // =========================================================================
  function renderDashboard() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const counts = IdentityData.getCounts();
    const activeTab = dashboardState.activeTab;
    const tabRecords = filterRecords(getRecordsByCategory(activeTab), activeTab);
    const alertRecords = filterRecords(IdentityData.identityAlerts, "alerts");

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom: 0;">
          <div>
            <h1>Identity Dashboard</h1>
            <p>Review pending patient identity tasks, alerts, and recent identity activity.</p>
          </div>
        </div>

        <section class="kpi-grid-5" aria-label="Identity Summary">
          <button type="button" class="kpi-card ${activeTab === "duplicates" ? "active" : ""}" onclick="App.selectDashboardKpi('duplicates')">
            <div class="kpi-card-top">
              <span class="kpi-card-label">Duplicate Patients</span>
              <span class="kpi-card-icon"><i data-lucide="users"></i></span>
            </div>
            <div class="kpi-card-value">${counts.duplicates}</div>
            <div class="kpi-card-sub">Pending review</div>
          </button>

          <button type="button" class="kpi-card ${activeTab === "merge-requests" ? "active" : ""}" onclick="App.selectDashboardKpi('merge-requests')">
            <div class="kpi-card-top">
              <span class="kpi-card-label">Pending Merge Requests</span>
              <span class="kpi-card-icon"><i data-lucide="git-merge"></i></span>
            </div>
            <div class="kpi-card-value">${counts.merges}</div>
            <div class="kpi-card-sub">Awaiting decision</div>
          </button>

          <button type="button" class="kpi-card" onclick="window.location.hash='#verification'">
            <div class="kpi-card-top">
              <span class="kpi-card-label">Pending Identity Verification</span>
              <span class="kpi-card-icon"><i data-lucide="user-check"></i></span>
            </div>
            <div class="kpi-card-value">${counts.verifications}</div>
            <div class="kpi-card-sub">Open verification queue</div>
          </button>

          <button type="button" class="kpi-card" onclick="window.location.hash='#affiliations'">
            <div class="kpi-card-top">
              <span class="kpi-card-label">Pending Affiliation Requests</span>
              <span class="kpi-card-icon"><i data-lucide="building"></i></span>
            </div>
            <div class="kpi-card-value">${counts.affiliations}</div>
            <div class="kpi-card-sub">Open affiliations</div>
          </button>

          <button type="button" class="kpi-card" onclick="App.scrollToAlerts()">
            <div class="kpi-card-top">
              <span class="kpi-card-label">Identity Alerts</span>
              <span class="kpi-card-icon"><i data-lucide="alert-triangle"></i></span>
            </div>
            <div class="kpi-card-value">${counts.alerts}</div>
            <div class="kpi-card-sub">Active alerts</div>
          </button>
        </section>

        <section id="pendingTasksSection" class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="clipboard-list"></i>
              <span>Pending Identity Tasks</span>
            </div>
          </div>

          <div class="portal-tabs" role="tablist">
            <button type="button" class="portal-tab-btn ${activeTab === "duplicates" ? "active" : ""}" onclick="App.selectDashboardKpi('duplicates')">
              Duplicate Patients <span class="tab-count-pill">${counts.duplicates}</span>
            </button>
            <button type="button" class="portal-tab-btn ${activeTab === "merge-requests" ? "active" : ""}" onclick="App.selectDashboardKpi('merge-requests')">
              Merge Requests <span class="tab-count-pill">${counts.merges}</span>
            </button>
            <button type="button" class="portal-tab-btn ${activeTab === "verification" ? "active" : ""}" onclick="App.selectDashboardKpi('verification')">
              Identity Verification <span class="tab-count-pill">${counts.verifications}</span>
            </button>
            <button type="button" class="portal-tab-btn ${activeTab === "affiliations" ? "active" : ""}" onclick="App.selectDashboardKpi('affiliations')">
              Affiliation Requests <span class="tab-count-pill">${counts.affiliations}</span>
            </button>
            <button type="button" class="portal-tab-btn ${activeTab === "recovery-requests" ? "active" : ""}" onclick="App.selectDashboardKpi('recovery-requests')">
              Recovery Requests <span class="tab-count-pill">${IdentityData.recoveryRequests.filter((r) => r.status === "Pending Approval" || r.status === "Approved").length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${activeTab === "access-requests" ? "active" : ""}" onclick="App.selectDashboardKpi('access-requests')">
              Access Requests <span class="tab-count-pill">${IdentityData.accessRequests.filter((r) => r.status === "Pending Approval").length}</span>
            </button>
          </div>

          <div class="filter-toolbar">
            <div class="filter-search-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="dashSearchInput" class="form-control" placeholder="Search by patient name, ID, or reason..." value="${escapeAttr(dashboardState.search)}">
            </div>

            <select id="dashStatusFilter" class="filter-select" aria-label="Filter by status">
              <option value="All" ${dashboardState.status === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Pending Review" ${dashboardState.status === "Pending Review" ? "selected" : ""}>Pending Review</option>
              <option value="Pending" ${dashboardState.status === "Pending" ? "selected" : ""}>Pending</option>
              <option value="In Review" ${dashboardState.status === "In Review" ? "selected" : ""}>In Review</option>
              <option value="Resolved" ${dashboardState.status === "Resolved" ? "selected" : ""}>Resolved</option>
              <option value="Pending Verification" ${dashboardState.status === "Pending Verification" ? "selected" : ""}>Pending Verification</option>
              <option value="Information Mismatch" ${dashboardState.status === "Information Mismatch" ? "selected" : ""}>Information Mismatch</option>
              <option value="More Information Required" ${dashboardState.status === "More Information Required" ? "selected" : ""}>More Information Required</option>
            </select>

            <select id="dashPriorityFilter" class="filter-select" aria-label="Filter by priority">
              <option value="All" ${dashboardState.priority === "All" ? "selected" : ""}>All Priorities</option>
              <option value="High" ${dashboardState.priority === "High" ? "selected" : ""}>High</option>
              <option value="Medium" ${dashboardState.priority === "Medium" ? "selected" : ""}>Medium</option>
              <option value="Low" ${dashboardState.priority === "Low" ? "selected" : ""}>Low</option>
            </select>

            <input type="date" id="dashDateFilter" class="filter-date" aria-label="Filter by date" value="${escapeAttr(dashboardState.date)}">

            <button type="button" id="dashClearFiltersBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
          </div>

          <div class="portal-card-body p-0">
            ${renderCategoryTable(activeTab, tabRecords, "dashboard")}
          </div>
        </section>

        <section id="identityAlertsSection" class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="alert-triangle"></i>
              <span>Identity Alerts</span>
            </div>
            <span class="badge">${counts.alerts} Active</span>
          </div>
          <div class="portal-card-body p-0">
            ${renderCategoryTable("alerts", alertRecords, "dashboard")}
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="history"></i>
              <span>Recent Identity Activities</span>
            </div>
            <a href="#audit-log" class="btn btn-secondary btn-sm">View All Activities</a>
          </div>
          <div class="portal-card-body p-0">
            <ul class="activity-list">
              ${IdentityData.recentActivities
                .slice(0, 8)
                .map(
                  (act) => `
                <li class="activity-item">
                  <div class="activity-main">
                    <span class="activity-dot"></span>
                    <div>
                      <div class="activity-text">${act.action}</div>
                      <div class="activity-meta">${act.category} &bull; ${act.actor}</div>
                    </div>
                  </div>
                  <span class="activity-time">${act.timestamp}</span>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>
        </section>
      </div>
    `;

    bindDashboardFilters();
    if (window.lucide) lucide.createIcons();
  }


  function bindDashboardFilters() {
    const searchEl = document.getElementById("dashSearchInput");
    const statusEl = document.getElementById("dashStatusFilter");
    const priorityEl = document.getElementById("dashPriorityFilter");
    const dateEl = document.getElementById("dashDateFilter");
    const clearBtn = document.getElementById("dashClearFiltersBtn");

    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        dashboardState.search = e.target.value;
        const pos = e.target.selectionStart;
        renderDashboard();
        const nextInput = document.getElementById("dashSearchInput");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    if (statusEl) {
      statusEl.addEventListener("change", (e) => {
        dashboardState.status = e.target.value;
        renderDashboard();
      });
    }

    if (priorityEl) {
      priorityEl.addEventListener("change", (e) => {
        dashboardState.priority = e.target.value;
        renderDashboard();
      });
    }

    if (dateEl) {
      dateEl.addEventListener("change", (e) => {
        dashboardState.date = e.target.value;
        renderDashboard();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        dashboardState.search = "";
        dashboardState.status = "All";
        dashboardState.priority = "All";
        dashboardState.date = "";
        renderDashboard();
      });
    }
  }

  function selectDashboardKpi(tabName) {
    dashboardState.activeTab = tabName;
    renderDashboard();
    const section = document.getElementById("pendingTasksSection");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToAlerts() {
    const el = document.getElementById("identityAlertsSection");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // =========================================================================
  // 2. DUPLICATE PATIENTS & COMPARE RECORDS (IDS-P1-004)
  // =========================================================================
  function renderDuplicatePatientsPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const allCandidates = IdentityData.duplicateCandidates;
    const pendingCount = allCandidates.filter((c) => c.status === "Pending Review").length;
    const confirmedCount = allCandidates.filter((c) => c.status === "Confirmed Duplicate").length;
    const mergeReqCount = IdentityData.mergeRequests.filter((r) => r.status === "Pending Merge").length;
    const mergeHistCount = IdentityData.mergeHistory.length;
    const recoveryReqCount = IdentityData.recoveryRequests.filter((r) => r.status === "Pending Approval" || r.status === "Approved").length;
    const notDupCount = allCandidates.filter((c) => c.status === "Not a Duplicate").length;

    const q = duplicateFilterState.search.trim().toLowerCase();
    const tab = duplicateFilterState.activeTab;

    let bodyHtml = "";
    if (tab === "Merge Requests") {
      const filteredReqs = IdentityData.mergeRequests.filter((r) => {
        if (duplicateFilterState.status !== "All" && r.status !== duplicateFilterState.status) return false;
        if (duplicateFilterState.date && r.requestDate !== duplicateFilterState.date) return false;
        if (q) {
          const pA = IdentityData.getPatientById(r.patientAId);
          const pB = IdentityData.getPatientById(r.patientBId);
          const hay = `${r.id} ${r.requestedBy} ${pA?.id} ${pA?.fullName} ${pB?.id} ${pB?.fullName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      bodyHtml = filteredReqs.length
        ? renderCategoryTable("merge-requests", filteredReqs, "duplicates")
        : renderEmptyState("No merge requests found", "Confirmed duplicates can be sent to Merge Requests when ready.");
    } else if (tab === "Merge History") {
      const filteredHist = IdentityData.mergeHistory.filter((h) => {
        if (duplicateFilterState.status !== "All" && h.status !== duplicateFilterState.status) return false;
        if (duplicateFilterState.date && !h.dateTime.startsWith(duplicateFilterState.date)) return false;
        if (q) {
          const hay = `${h.mergeRefId} ${h.masterId} ${h.mergedId} ${h.patientName} ${h.mergeReason}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      bodyHtml = filteredHist.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Merge Reference ID</th>
                  <th>Patient Name</th>
                  <th>Master Patient ID</th>
                  <th>Merged Patient ID</th>
                  <th>Merged By</th>
                  <th>Merge Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredHist
                  .map((h) => {
                    const canRecover = h.status === "Completed" && !h.reversed && !IdentityData.hasActiveRecoveryForMerge(h.mergeRefId);
                    return `
                      <tr>
                        <td class="font-mono">${h.mergeRefId}</td>
                        <td><strong>${h.patientName}</strong></td>
                        <td class="font-mono"><strong>${h.masterId}</strong></td>
                        <td class="font-mono">${h.mergedId}</td>
                        <td>${h.mergedBy}</td>
                        <td class="font-mono">${h.dateTime}</td>
                        <td>${statusBadge(h.status)}</td>
                        <td>
                          <div class="table-actions-inline">
                            <button type="button" class="btn btn-secondary btn-sm" onclick="App.openMergeAuditDetail('${h.mergeRefId}')">
                              View Details
                            </button>
                            ${
                              canRecover
                                ? `<button type="button" class="btn btn-primary btn-sm" onclick="App.openRecoveryRequestForm('${h.mergeRefId}')">Request Recovery</button>`
                                : ""
                            }
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState("No merge history yet", "Completed patient record merges will appear here with a full audit trail.");
    } else if (tab === "Recovery Requests") {
      const filteredRec = IdentityData.recoveryRequests.filter((r) => {
        if (duplicateFilterState.status !== "All" && r.status !== duplicateFilterState.status) return false;
        if (duplicateFilterState.date && r.requestedDate !== duplicateFilterState.date) return false;
        if (q) {
          const hay = `${r.id} ${r.mergeRefId} ${r.patientName} ${r.recoveryReason} ${r.requestedBy}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      bodyHtml = filteredRec.length
        ? renderCategoryTable("recovery-requests", filteredRec, "duplicates")
        : renderEmptyState("No recovery requests found", "Submit a recovery request from Merge History if an incorrect merge needs to be reversed.");
    } else {
      const filtered = allCandidates.filter((c) => {
        if (c.status !== tab) return false;
        if (duplicateFilterState.status !== "All" && c.status !== duplicateFilterState.status) return false;
        if (duplicateFilterState.scoreLevel !== "All" && c.matchLevel !== duplicateFilterState.scoreLevel) return false;
        if (duplicateFilterState.date && c.detectedDate !== duplicateFilterState.date) return false;
        if (q) {
          const pA = IdentityData.getPatientById(c.patientAId);
          const pB = IdentityData.getPatientById(c.patientBId);
          const hay = `${c.pairId} ${c.matchReason} ${pA?.id} ${pA?.fullName} ${pB?.id} ${pB?.fullName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        bodyHtml = renderEmptyState(
          "No duplicate candidates found",
          "No records match your current tab or filters. Click Detect Duplicates to scan patient records."
        );
      } else if (tab === "Confirmed Duplicate") {
        bodyHtml = `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Possible Duplicate</th>
                  <th>Match Score</th>
                  <th>Match Reason</th>
                  <th>Detected Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map((c) => {
                    const pA = IdentityData.getPatientById(c.patientAId);
                    const pB = IdentityData.getPatientById(c.patientBId);
                    return `
                      <tr>
                        <td class="font-mono">${pA ? pA.id : c.patientAId}</td>
                        <td><strong>${pA ? pA.fullName : c.patientAId}</strong></td>
                        <td>${pB ? `${pB.id} • ${pB.fullName}` : c.patientBId}</td>
                        <td>${matchScoreBadge(c.score, c.matchLevel, c.matchColorClass)}</td>
                        <td>${c.matchReason}</td>
                        <td class="font-mono">${c.detectedDate}</td>
                        <td>${statusBadge(c.status)}</td>
                        <td>
                          <div class="table-actions-inline">
                            <button type="button" class="btn btn-secondary btn-sm" onclick="App.openCompareRecords('${c.pairId}')">
                              Compare Records
                            </button>
                            <button type="button" class="btn btn-primary btn-sm" onclick="App.sendConfirmedToMergeQueue('${c.pairId}')">
                              Merge Request
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `;
      } else {
        bodyHtml = renderCategoryTable("duplicates", filtered, "duplicates");
      }
    }

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Duplicate Patients</h1>
            <p>Detect potential duplicates, compare records, manage merge requests, and review merge history.</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" id="detectDuplicatesBtn" class="btn btn-primary btn-sm" onclick="App.runDuplicateDetection()">
              <i data-lucide="scan-search"></i>
              <span>Detect Duplicates</span>
            </button>
            <a href="#dashboard" class="btn btn-secondary btn-sm">
              <i data-lucide="arrow-left"></i>
              <span>Back to Dashboard</span>
            </a>
          </div>
        </div>

        ${
          duplicateFilterState.scanNotice
            ? `
          <div class="alert-box success" style="margin-bottom:0;">
            <i data-lucide="check-circle-2"></i>
            <span>${duplicateFilterState.scanNotice}</span>
          </div>
        `
            : ""
        }

        <section class="portal-card">
          <div class="portal-tabs" role="tablist">
            <button type="button" class="portal-tab-btn ${tab === "Pending Review" ? "active" : ""}" onclick="App.setDuplicateTab('Pending Review')">
              Pending Review <span class="tab-count-pill">${pendingCount}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Confirmed Duplicate" ? "active" : ""}" onclick="App.setDuplicateTab('Confirmed Duplicate')">
              Confirmed Duplicates <span class="tab-count-pill">${confirmedCount}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Merge Requests" ? "active" : ""}" onclick="App.setDuplicateTab('Merge Requests')">
              Merge Requests <span class="tab-count-pill">${mergeReqCount}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Merge History" ? "active" : ""}" onclick="App.setDuplicateTab('Merge History')">
              Merge History <span class="tab-count-pill">${mergeHistCount}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Recovery Requests" ? "active" : ""}" onclick="App.setDuplicateTab('Recovery Requests')">
              Recovery Requests <span class="tab-count-pill">${recoveryReqCount}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Not a Duplicate" ? "active" : ""}" onclick="App.setDuplicateTab('Not a Duplicate')">
              Not a Duplicate <span class="tab-count-pill">${notDupCount}</span>
            </button>
          </div>

          <div class="filter-toolbar">
            <div class="filter-search-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="dupSearchInput" class="form-control" placeholder="Search by patient name, ID, or request..." value="${escapeAttr(duplicateFilterState.search)}">
            </div>

            <select id="dupScoreFilter" class="filter-select" aria-label="Filter by match score" ${tab === "Merge Requests" || tab === "Merge History" || tab === "Recovery Requests" ? "style='display:none'" : ""}>
              <option value="All" ${duplicateFilterState.scoreLevel === "All" ? "selected" : ""}>All Match Scores</option>
              <option value="High Match" ${duplicateFilterState.scoreLevel === "High Match" ? "selected" : ""}>High Match (90-100%)</option>
              <option value="Possible Match" ${duplicateFilterState.scoreLevel === "Possible Match" ? "selected" : ""}>Possible Match (70-89%)</option>
              <option value="Low Match" ${duplicateFilterState.scoreLevel === "Low Match" ? "selected" : ""}>Low Match (&lt;70%)</option>
            </select>

            <select id="dupStatusFilter" class="filter-select" aria-label="Filter by status">
              <option value="All" ${duplicateFilterState.status === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Pending Review" ${duplicateFilterState.status === "Pending Review" ? "selected" : ""}>Pending Review</option>
              <option value="Confirmed Duplicate" ${duplicateFilterState.status === "Confirmed Duplicate" ? "selected" : ""}>Confirmed Duplicate</option>
              <option value="Pending Merge" ${duplicateFilterState.status === "Pending Merge" ? "selected" : ""}>Pending Merge</option>
              <option value="Completed" ${duplicateFilterState.status === "Completed" ? "selected" : ""}>Completed</option>
              <option value="Reversed" ${duplicateFilterState.status === "Reversed" ? "selected" : ""}>Reversed</option>
              <option value="Pending Approval" ${duplicateFilterState.status === "Pending Approval" ? "selected" : ""}>Pending Approval</option>
              <option value="Approved" ${duplicateFilterState.status === "Approved" ? "selected" : ""}>Approved</option>
              <option value="Rejected" ${duplicateFilterState.status === "Rejected" ? "selected" : ""}>Rejected</option>
              <option value="In Recovery" ${duplicateFilterState.status === "In Recovery" ? "selected" : ""}>In Recovery</option>
              <option value="Recovered" ${duplicateFilterState.status === "Recovered" ? "selected" : ""}>Recovered</option>
              <option value="Recovery Failed" ${duplicateFilterState.status === "Recovery Failed" ? "selected" : ""}>Recovery Failed</option>
              <option value="Not a Duplicate" ${duplicateFilterState.status === "Not a Duplicate" ? "selected" : ""}>Not a Duplicate</option>
            </select>

            <input type="date" id="dupDateFilter" class="filter-date" aria-label="Filter by date" value="${escapeAttr(duplicateFilterState.date)}">

            <button type="button" id="dupClearFiltersBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
          </div>

          <div class="portal-card-body p-0">
            ${bodyHtml}
          </div>
        </section>
      </div>
    `;

    bindDuplicateFilters();
    if (window.lucide) lucide.createIcons();
  }


  function bindDuplicateFilters() {
    const searchEl = document.getElementById("dupSearchInput");
    const scoreEl = document.getElementById("dupScoreFilter");
    const statusEl = document.getElementById("dupStatusFilter");
    const dateEl = document.getElementById("dupDateFilter");
    const clearBtn = document.getElementById("dupClearFiltersBtn");

    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        duplicateFilterState.search = e.target.value;
        const pos = e.target.selectionStart;
        renderDuplicatePatientsPage();
        const nextInput = document.getElementById("dupSearchInput");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    if (scoreEl) {
      scoreEl.addEventListener("change", (e) => {
        duplicateFilterState.scoreLevel = e.target.value;
        renderDuplicatePatientsPage();
      });
    }

    if (statusEl) {
      statusEl.addEventListener("change", (e) => {
        duplicateFilterState.status = e.target.value;
        renderDuplicatePatientsPage();
      });
    }

    if (dateEl) {
      dateEl.addEventListener("change", (e) => {
        duplicateFilterState.date = e.target.value;
        renderDuplicatePatientsPage();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        duplicateFilterState.search = "";
        duplicateFilterState.scoreLevel = "All";
        duplicateFilterState.status = "All";
        duplicateFilterState.date = "";
        duplicateFilterState.scanNotice = "";
        renderDuplicatePatientsPage();
      });
    }
  }

  function setDuplicateTab(tab) {
    duplicateFilterState.activeTab = tab;
    duplicateFilterState.scanNotice = "";
    renderDuplicatePatientsPage();
  }

  function runDuplicateDetection() {
    const count = IdentityData.detectDuplicates();
    duplicateFilterState.activeTab = "Pending Review";
    duplicateFilterState.scanNotice =
      count > 0
        ? `Duplicate detection completed: ${count} new potential duplicate pair(s) added to Pending Review.`
        : "Duplicate detection completed: No new potential duplicate pairs were found.";
    renderDuplicatePatientsPage();
  }

  function openCompareRecords(pairId) {
    window.location.hash = `#duplicates/${pairId}`;
  }

  function renderCompareRecords(pairId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const candidate = IdentityData.getDuplicateCandidateById(pairId);
    if (!candidate) {
      main.innerHTML = renderEmptyState("Duplicate pair not found", "Return to Duplicate Patients to select a pair.");
      return;
    }

    const pA = IdentityData.getPatientById(candidate.patientAId);
    const pB = IdentityData.getPatientById(candidate.patientBId);
    if (!pA || !pB) {
      main.innerHTML = renderEmptyState("Patient records unavailable", "One or more linked patient records could not be found.");
      return;
    }

    const rows = [
      { label: "Patient ID", a: pA.id, b: pB.id, cmp: "conflict", isMono: true },
      { label: "Full Name", a: pA.fullName, b: pB.fullName, cmp: compareText(pA.fullName, pB.fullName) },
      { label: "Date of Birth", a: pA.dob, b: pB.dob, cmp: compareText(pA.dob, pB.dob), isMono: true },
      { label: "Gender", a: pA.gender, b: pB.gender, cmp: compareText(pA.gender, pB.gender) },
      { label: "Mobile Number", a: pA.mobile, b: pB.mobile, cmp: comparePhone(pA.mobile, pB.mobile) },
      { label: "Email Address", a: pA.email, b: pB.email, cmp: compareText(pA.email, pB.email) },
      { label: "National ID", a: pA.nationalIdMasked, b: pB.nationalIdMasked, cmp: compareText(pA.nationalIdRaw, pB.nationalIdRaw), isMono: true },
      { label: "Residential Address", a: pA.address, b: pB.address, cmp: compareAddress(pA.address, pB.address) },
      { label: "Registration Date", a: pA.registrationDate, b: pB.registrationDate, cmp: compareText(pA.registrationDate, pB.registrationDate), isMono: true },
      { label: "Identity Status", a: statusBadge(pA.identityStatus), b: statusBadge(pB.identityStatus), cmp: pA.identityStatus === "Verified" && pB.identityStatus === "Verified" ? "match" : "missing", isHtml: true }
    ];

    const mergeCheck = IdentityData.canMergePatients(pA.id, pB.id);

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Compare Records</h1>
            <p>Side-by-side comparison of potential duplicate patient records for human review.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.location.hash='#duplicates'">
            <i data-lucide="arrow-left"></i>
            <span>Back to Duplicate Patients</span>
          </button>
        </div>

        <div class="notice-disclaimer">
          <i data-lucide="info"></i>
          <span>Match score is a simulated matching recommendation, not proof that two patients are the same person. Human review is required.</span>
        </div>

        <!-- Match Summary -->
        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="git-compare"></i>
              <span>Detection Summary</span>
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
              ${matchScoreBadge(candidate.score, candidate.matchLevel, candidate.matchColorClass)}
              ${statusBadge(candidate.status)}
            </div>
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item">
                <div class="info-kv-label">Overall Match Score</div>
                <div class="info-kv-value">${candidate.score}% (${candidate.matchLevel})</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Matching Fields</div>
                <div class="info-kv-value">${candidate.matchingFields.length ? candidate.matchingFields.join(", ") : "None"}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Conflicting Fields</div>
                <div class="info-kv-value">${candidate.conflictingFields.length ? candidate.conflictingFields.join(", ") : "None"}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Missing Information</div>
                <div class="info-kv-value">${candidate.missingFields.length ? candidate.missingFields.join(", ") : "None"}</div>
              </div>
            </div>
            <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Reason for Duplicate Detection:</strong> ${candidate.matchReason}
            </div>
          </div>
        </section>

        <!-- Side-by-Side Comparison Table -->
        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="columns-2"></i>
              <span>Side-by-Side Patient Comparison</span>
            </div>
            <div class="cmp-legend">
              <span class="cmp-legend-item"><span class="cmp-cell-badge" style="background:#16A34A; margin:0;"></span> Matching</span>
              <span class="cmp-legend-item"><span class="cmp-cell-badge" style="background:#EA580C; margin:0;"></span> Missing</span>
              <span class="cmp-legend-item"><span class="cmp-cell-badge" style="background:#DC2626; margin:0;"></span> Conflicting</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Patient Information</th>
                    <th>Patient Record A (${pA.id})</th>
                    <th>Patient Record B (${pB.id})</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows
                    .map((r) => {
                      const rowCls =
                        r.cmp === "match"
                          ? "cmp-row-match"
                          : r.cmp === "missing"
                          ? "cmp-row-missing"
                          : "cmp-row-conflict";
                      const valA = r.isHtml ? r.a : r.a || "<em>Missing</em>";
                      const valB = r.isHtml ? r.b : r.b || "<em>Missing</em>";
                      return `
                        <tr class="${rowCls}">
                          <td><span class="cmp-cell-badge"></span><strong>${r.label}</strong></td>
                          <td class="${r.isMono ? "font-mono" : ""}">${valA}</td>
                          <td class="${r.isMono ? "font-mono" : ""}">${valB}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- Verification & Merge Restriction -->
        <div class="guard-banner ${mergeCheck.allowed ? "ok" : ""}" style="margin-top:0;">
          <i data-lucide="${mergeCheck.allowed ? "shield-check" : "shield-alert"}"></i>
          <span>
            ${
              mergeCheck.allowed
                ? "Both patient records have Verified identity status. Eligible for future merge workflow."
                : "Both patient identities must be verified before any future merge operation. Confirming a duplicate does not verify identity or merge records."
            }
          </span>
        </div>

        <!-- Human Review & Decision -->
        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="clipboard-check"></i>
              <span>Human Review &amp; Decision</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div id="dupDecisionError" class="alert-box error hidden">
              <i data-lucide="alert-circle"></i>
              <span id="dupDecisionErrorText"></span>
            </div>

            <div class="form-group" style="margin-bottom:14px;">
              <label for="dupReviewNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">
                Review Notes / Reason (Required for Confirm Duplicate or Not a Duplicate)
              </label>
              <textarea id="dupReviewNotes" class="form-control" style="height:82px; padding:10px 12px; resize:vertical;" placeholder="Enter your review notes or reason...">${escapeAttr(candidate.reviewNotes || "")}</textarea>
            </div>

            <div class="auth-actions-row" style="flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" onclick="App.handleDuplicateDecision('${candidate.pairId}', 'Confirm Duplicate')">
                Confirm Duplicate
              </button>
              <button type="button" class="btn btn-secondary" onclick="App.handleDuplicateDecision('${candidate.pairId}', 'Not a Duplicate')">
                Not a Duplicate
              </button>
              <button type="button" class="btn btn-secondary" onclick="App.verifyFromComparison('${candidate.pairId}', '${pA.id}', '${pB.id}')">
                Verify Identity
              </button>
              <button type="button" class="btn btn-secondary" onclick="App.handleDuplicateDecision('${candidate.pairId}', 'Review Later')">
                Review Later
              </button>
            </div>
          </div>
        </section>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }


  function compareText(a, b) {
    const na = String(a || "").trim().replace(/\s+/g, " ").toLowerCase();
    const nb = String(b || "").trim().replace(/\s+/g, " ").toLowerCase();
    if (!na || !nb) return "missing";
    return na === nb ? "match" : "conflict";
  }

  function comparePhone(a, b) {
    const pa = String(a || "").replace(/\D/g, "");
    const pb = String(b || "").replace(/\D/g, "");
    if (!pa || !pb) return "missing";
    return pa === pb ? "match" : "conflict";
  }

  function compareAddress(a, b) {
    const na = String(a || "").trim().toLowerCase();
    const nb = String(b || "").trim().toLowerCase();
    if (!na || !nb) return "missing";
    if (na === nb || na.includes(nb.split(",")[0]) || nb.includes(na.split(",")[0])) return "match";
    return "conflict";
  }

  function handleDuplicateDecision(pairId, decision) {
    const notesEl = document.getElementById("dupReviewNotes");
    const notes = notesEl ? notesEl.value.trim() : "";
    const errBox = document.getElementById("dupDecisionError");
    const errText = document.getElementById("dupDecisionErrorText");

    if (errBox) errBox.classList.add("hidden");

    if ((decision === "Confirm Duplicate" || decision === "Not a Duplicate") && !notes) {
      if (errBox && errText) {
        errText.textContent =
          decision === "Confirm Duplicate"
            ? "Please enter review notes before confirming this duplicate."
            : "Please enter a reason before marking as Not a Duplicate.";
        errBox.classList.remove("hidden");
      }
      return;
    }

    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.saveDuplicateDecision(pairId, decision, notes, actor);

    if (decision === "Confirm Duplicate") {
      duplicateFilterState.activeTab = "Confirmed Duplicate";
    } else if (decision === "Not a Duplicate") {
      duplicateFilterState.activeTab = "Not a Duplicate";
    } else {
      duplicateFilterState.activeTab = "Pending Review";
    }

    duplicateFilterState.scanNotice = `Decision saved: ${decision}.`;
    window.location.hash = "#duplicates";
  }

  function verifyFromComparison(pairId, idA, idB) {
    const pA = IdentityData.getPatientById(idA);
    const pB = IdentityData.getPatientById(idB);
    openModal(
      "Select Patient to Verify",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <p style="margin-bottom:12px;">Choose which patient record to open in Patient Identity Verification:</p>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button type="button" class="btn btn-secondary" style="justify-content:space-between;" onclick="App.goToVerifyFromCompare('${pairId}', '${idA}')">
            <span><strong>Record A:</strong> ${pA.id} &bull; ${pA.fullName}</span>
            <span>${pA.identityStatus}</span>
          </button>
          <button type="button" class="btn btn-secondary" style="justify-content:space-between;" onclick="App.goToVerifyFromCompare('${pairId}', '${idB}')">
            <span><strong>Record B:</strong> ${pB.id} &bull; ${pB.fullName}</span>
            <span>${pB.identityStatus}</span>
          </button>
        </div>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>`
    );
  }

  function goToVerifyFromCompare(pairId, patientId) {
    closeModal();
    verificationReturnRoute = `#duplicates/${pairId}`;
    window.location.hash = `#verification/${patientId}`;
  }

  // =========================================================================
  // 2B. IDENTITY MERGE WORKSPACE & AUDIT TRAIL (IDS-P1-005)
  // =========================================================================
  function sendConfirmedToMergeQueue(pairId) {
    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    const res = IdentityData.createMergeRequestFromPair(pairId, actor);
    if (!res.ok) {
      duplicateFilterState.scanNotice = res.message;
      renderDuplicatePatientsPage();
      return;
    }
    duplicateFilterState.activeTab = "Merge Requests";
    duplicateFilterState.scanNotice = res.alreadyExists
      ? `Merge request ${res.request.id} already exists for this pair.`
      : `Merge request ${res.request.id} added to Merge Requests.`;
    renderDuplicatePatientsPage();
  }

  function openMergeWorkspace(requestId) {
    activeMergeState = null;
    window.location.hash = `#duplicates/merge/${requestId}`;
  }

  function openMergeAuditDetail(mergeRefId) {
    window.location.hash = `#duplicates/audit/${mergeRefId}`;
  }

  function renderMergeWorkspace(requestId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const req = IdentityData.getMergeRequestById(requestId);
    if (!req) {
      main.innerHTML = renderEmptyState("Merge request not found", "Return to Duplicate Patients to select a merge request.");
      return;
    }

    const pA = IdentityData.getPatientById(req.patientAId);
    const pB = IdentityData.getPatientById(req.patientBId);
    if (!pA || !pB) {
      main.innerHTML = renderEmptyState("Patient records unavailable", "One or both patient records could not be found.");
      return;
    }

    if (!activeMergeState || activeMergeState.requestId !== requestId) {
      activeMergeState = {
        requestId,
        step: 1, // 1: Compare Records | 2: Select Master & Conflicts | 3: Preview & Confirm
        masterId: null, // Steward must explicitly choose
        resolutions: {
          fullName: compareText(pA.fullName, pB.fullName) === "match" ? pA.fullName : "",
          mobile: comparePhone(pA.mobile, pB.mobile) === "match" ? pA.mobile : "",
          email: compareText(pA.email, pB.email) === "match" ? pA.email : "",
          address: compareAddress(pA.address, pB.address) === "match" ? pA.address : ""
        },
        mergeReason: req.reason || "",
        confirmed: false,
        mfaCode: "",
        processing: false
      };
    }

    const elig = IdentityData.checkMergeEligibility(req);
    const step = activeMergeState.step;

    const stepperHtml = `
      <div class="merge-stepper" aria-label="Merge Progress">
        <div class="merge-step-item ${step === 1 ? "active" : step > 1 ? "done" : ""}">
          <span class="merge-step-num">1</span>
          <span>Compare Records</span>
        </div>
        <div class="merge-step-sep"></div>
        <div class="merge-step-item ${step === 2 ? "active" : step > 2 ? "done" : ""}">
          <span class="merge-step-num">2</span>
          <span>Select Master Record</span>
        </div>
        <div class="merge-step-sep"></div>
        <div class="merge-step-item ${step === 3 ? "active" : ""}">
          <span class="merge-step-num">3</span>
          <span>Preview &amp; Confirm</span>
        </div>
      </div>
    `;

    let stepBodyHtml = "";

    if (step === 1) {
      const rows = [
        { label: "Patient ID", a: pA.id, b: pB.id, cmp: "conflict", isMono: true },
        { label: "Full Name", a: pA.fullName, b: pB.fullName, cmp: compareText(pA.fullName, pB.fullName) },
        { label: "Date of Birth", a: pA.dob, b: pB.dob, cmp: compareText(pA.dob, pB.dob), isMono: true },
        { label: "Gender", a: pA.gender, b: pB.gender, cmp: compareText(pA.gender, pB.gender) },
        { label: "Mobile Number", a: pA.mobile, b: pB.mobile, cmp: comparePhone(pA.mobile, pB.mobile) },
        { label: "Email Address", a: pA.email, b: pB.email, cmp: compareText(pA.email, pB.email) },
        { label: "Residential Address", a: pA.address, b: pB.address, cmp: compareAddress(pA.address, pB.address) },
        { label: "Masked National ID", a: pA.nationalIdMasked, b: pB.nationalIdMasked, cmp: compareText(pA.nationalIdRaw, pB.nationalIdRaw), isMono: true },
        { label: "Registration Date", a: pA.registrationDate, b: pB.registrationDate, cmp: compareText(pA.registrationDate, pB.registrationDate), isMono: true },
        { label: "Identity Status", a: statusBadge(pA.identityStatus), b: statusBadge(pB.identityStatus), cmp: pA.identityStatus === "Verified" && pB.identityStatus === "Verified" ? "match" : "missing", isHtml: true }
      ];

      stepBodyHtml = `
        <div class="guard-banner ${elig.eligible ? "ok" : ""}" style="margin-top:0;">
          <i data-lucide="${elig.eligible ? "shield-check" : "shield-alert"}"></i>
          <div style="flex:1; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <span>${elig.eligible ? "Merge eligibility satisfied: duplicate confirmed and both patient identities are Verified." : elig.message}</span>
            ${
              !elig.eligible && (elig.reasonType === "unverified" || elig.reasonType === "critical_conflict")
                ? `<button type="button" class="btn btn-primary btn-sm" onclick="App.verifyFromMerge('${req.id}', '${pA.id}', '${pB.id}')">Verify Identity</button>`
                : ""
            }
          </div>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="columns-2"></i>
              <span>Step 1: Compare Records (${pA.id} &amp; ${pB.id})</span>
            </div>
            <div class="cmp-legend">
              <span class="cmp-legend-item"><span class="cmp-cell-badge" style="background:#16A34A; margin:0;"></span> Matching</span>
              <span class="cmp-legend-item"><span class="cmp-cell-badge" style="background:#EA580C; margin:0;"></span> Missing</span>
              <span class="cmp-legend-item"><span class="cmp-cell-badge" style="background:#DC2626; margin:0;"></span> Conflicting</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Patient Information</th>
                    <th>Record A (${pA.id})</th>
                    <th>Record B (${pB.id})</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows
                    .map((r) => {
                      const rowCls = r.cmp === "match" ? "cmp-row-match" : r.cmp === "missing" ? "cmp-row-missing" : "cmp-row-conflict";
                      const valA = r.isHtml ? r.a : r.a || "<em>Missing</em>";
                      const valB = r.isHtml ? r.b : r.b || "<em>Missing</em>";
                      return `
                        <tr class="${rowCls}">
                          <td><span class="cmp-cell-badge"></span><strong>${r.label}</strong></td>
                          <td class="${r.isMono ? "font-mono" : ""}">${valA}</td>
                          <td class="${r.isMono ? "font-mono" : ""}">${valB}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
          <div class="portal-card-footer">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.cancelMergeWorkspace()">Cancel</button>
            <button type="button" class="btn btn-primary btn-sm" ${elig.eligible ? "" : "disabled"} onclick="App.setMergeStep(2)">
              Continue to Select Master Record
            </button>
          </div>
        </section>
      `;
    } else if (step === 2) {
      const compA = IdentityData.getProfileCompleteness(pA);
      const compB = IdentityData.getProfileCompleteness(pB);
      const recommendedId = pA.registrationDate <= pB.registrationDate ? pA.id : pB.id;

      const conflictFields = [
        { key: "fullName", label: "Full Name", a: pA.fullName, b: pB.fullName },
        { key: "mobile", label: "Mobile Number", a: pA.mobile, b: pB.mobile },
        { key: "email", label: "Email Address", a: pA.email, b: pB.email },
        { key: "address", label: "Address", a: pA.address, b: pB.address }
      ];

      stepBodyHtml = `
        <div id="mergeStep2Error" class="alert-box error hidden" style="margin-bottom:0;">
          <i data-lucide="alert-circle"></i>
          <span id="mergeStep2ErrorText"></span>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="check-square"></i>
              <span>Step 2A: Select Master Record (Active Record After Merge)</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="master-select-grid">
              ${[
                { label: "Record A — Keep This Record", p: pA, comp: compA },
                { label: "Record B — Keep This Record", p: pB, comp: compB }
              ]
                .map(
                  (item) => `
                <div class="master-card ${activeMergeState.masterId === item.p.id ? "selected" : ""}" onclick="App.selectMasterRecord('${item.p.id}')">
                  <div class="master-card-head">
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:600; font-size:13px;">
                      <input type="radio" name="masterRecordChoice" value="${item.p.id}" ${activeMergeState.masterId === item.p.id ? "checked" : ""}>
                      <span>${item.label}</span>
                    </label>
                    ${item.p.id === recommendedId ? `<span class="badge">Recommended</span>` : ""}
                  </div>
                  <div class="master-metrics">
                    <div>Patient ID: <strong class="font-mono">${item.p.id}</strong></div>
                    <div>Registration Date: <strong class="font-mono">${item.p.registrationDate}</strong></div>
                    <div>Identity Status: <strong>${item.p.identityStatus}</strong></div>
                    <div>Completeness: <strong>${item.comp}%</strong></div>
                    <div>Appointments: <strong>${item.p.linkedRecords.appointments}</strong></div>
                    <div>Medical Records: <strong>${item.p.linkedRecords.medicalHistory}</strong></div>
                    <div>Other Linked: <strong>${IdentityData.getOtherLinkedCount(item.p)}</strong></div>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="sliders-horizontal"></i>
              <span>Step 2B: Resolve Information Conflicts</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Record A (${pA.id})</th>
                    <th>Record B (${pB.id})</th>
                    <th>Keep Value</th>
                  </tr>
                </thead>
                <tbody>
                  ${conflictFields
                    .map((f) => {
                      const val = activeMergeState.resolutions[f.key];
                      const same = compareText(f.a, f.b) === "match";
                      return `
                        <tr>
                          <td><strong>${f.label}</strong></td>
                          <td>${f.a || "<em>Missing</em>"}</td>
                          <td>${f.b || "<em>Missing</em>"}</td>
                          <td>
                            ${
                              same
                                ? `<span class="status-pill status-verified">Matched: ${f.a || "—"}</span>`
                                : `
                              <select class="filter-select" onchange="App.setConflictResolution('${f.key}', this.value)">
                                <option value="">Select value to keep...</option>
                                ${f.a ? `<option value="${escapeAttr(f.a)}" ${val === f.a ? "selected" : ""}>Record A: ${f.a}</option>` : ""}
                                ${f.b ? `<option value="${escapeAttr(f.b)}" ${val === f.b ? "selected" : ""}>Record B: ${f.b}</option>` : ""}
                              </select>
                            `
                            }
                          </td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
          <div class="portal-card-footer">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.setMergeStep(1)">Back</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.proceedToMergePreview()">Preview Merge</button>
          </div>
        </section>
      `;
    } else if (step === 3) {
      const master = activeMergeState.masterId === pA.id ? pA : pB;
      const secondary = activeMergeState.masterId === pA.id ? pB : pA;
      const res = activeMergeState.resolutions;

      const linkCategories = [
        { key: "appointments", label: "Appointments" },
        { key: "medicalHistory", label: "Medical history" },
        { key: "prescriptions", label: "Prescriptions" },
        { key: "labReports", label: "Laboratory reports" },
        { key: "admissions", label: "Admissions and discharge records" },
        { key: "billing", label: "Billing records" },
        { key: "insurance", label: "Insurance records" },
        { key: "consents", label: "Consent records" },
        { key: "documents", label: "Documents" },
        { key: "affiliations", label: "Affiliation records" }
      ];

      const totalLinked = IdentityData.getTotalLinkedCount(master) + IdentityData.getTotalLinkedCount(secondary);

      stepBodyHtml = `
        <div id="mergeStep3Error" class="alert-box error hidden" style="margin-bottom:0;">
          <i data-lucide="alert-circle"></i>
          <span id="mergeStep3ErrorText"></span>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="user-check"></i>
              <span>Step 3A: Final Patient Profile Preview</span>
            </div>
            ${statusBadge(master.identityStatus)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item">
                <div class="info-kv-label">Master Patient ID</div>
                <div class="info-kv-value font-mono">${master.id} (Active)</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Secondary Patient ID</div>
                <div class="info-kv-value font-mono">${secondary.id} (Will be Marked Merged)</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Final Full Name</div>
                <div class="info-kv-value">${res.fullName || master.fullName}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Mobile Number</div>
                <div class="info-kv-value">${res.mobile || master.mobile}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Email Address</div>
                <div class="info-kv-value">${res.email || master.email || "—"}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Residential Address</div>
                <div class="info-kv-value">${res.address || master.address}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="layers"></i>
              <span>Step 3B: Records to Be Linked (${totalLinked} Total)</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Record Category</th>
                    <th>Master (${master.id}) Before</th>
                    <th>Secondary (${secondary.id}) Before</th>
                    <th>Master After Merge</th>
                  </tr>
                </thead>
                <tbody>
                  ${linkCategories
                    .map((cat) => {
                      const mCount = master.linkedRecords[cat.key] || 0;
                      const sCount = secondary.linkedRecords[cat.key] || 0;
                      return `
                        <tr>
                          <td><strong>${cat.label}</strong></td>
                          <td class="font-mono">${mCount}</td>
                          <td class="font-mono">${sCount}</td>
                          <td class="font-mono"><strong>${mCount + sCount}</strong></td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="shield-check"></i>
              <span>Step 3C: Merge Confirmation &amp; Fresh MFA Verification</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="form-group" style="margin-bottom:14px;">
              <label for="mergeReasonInput" style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Merge Reason (Required)</label>
              <textarea id="mergeReasonInput" class="form-control" style="height:72px; padding:10px 12px; resize:vertical;" placeholder="Enter reason for merging these records...">${escapeAttr(activeMergeState.mergeReason)}</textarea>
            </div>

            <div class="form-group" style="margin-bottom:14px; max-width:300px;">
              <label for="mergeMfaInput" style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Fresh 6-Digit MFA Verification Code (Demo: <code>482910</code>)</label>
              <input type="text" id="mergeMfaInput" maxlength="6" inputmode="numeric" class="form-control font-mono" placeholder="Enter 6-digit MFA code" value="${escapeAttr(activeMergeState.mfaCode)}">
            </div>

            <label class="checkbox-label" style="margin-bottom:16px;">
              <input type="checkbox" id="mergeConfirmCheckbox" ${activeMergeState.confirmed ? "checked" : ""}>
              <span>I have reviewed both patient identities and confirmed that they belong to the same patient.</span>
            </label>

            <div class="auth-actions-row">
              <button type="button" class="btn btn-secondary" onclick="App.setMergeStep(2)">Back</button>
              <button type="button" class="btn btn-secondary" onclick="App.cancelMergeWorkspace()">Cancel</button>
              <button type="button" id="confirmMergeBtn" class="btn btn-primary" ${activeMergeState.processing ? "disabled" : ""} onclick="App.confirmAndExecuteMerge()">
                ${activeMergeState.processing ? "Processing..." : "Confirm Merge"}
              </button>
            </div>
          </div>
        </section>
      `;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Identity Merge Workspace</h1>
            <p>Request ${req.id} &bull; Follow the steps below to safely merge confirmed duplicate identities.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.cancelMergeWorkspace()">
            <i data-lucide="arrow-left"></i>
            <span>Back to Merge Requests</span>
          </button>
        </div>

        ${stepperHtml}
        ${stepBodyHtml}
      </div>
    `;

    if (step === 3) {
      const reasonEl = document.getElementById("mergeReasonInput");
      const mfaEl = document.getElementById("mergeMfaInput");
      const cbEl = document.getElementById("mergeConfirmCheckbox");
      if (reasonEl) reasonEl.addEventListener("input", (e) => (activeMergeState.mergeReason = e.target.value));
      if (mfaEl) mfaEl.addEventListener("input", (e) => (activeMergeState.mfaCode = e.target.value.replace(/\D/g, "").slice(0, 6)));
      if (cbEl) cbEl.addEventListener("change", (e) => (activeMergeState.confirmed = e.target.checked));
    }

    if (window.lucide) lucide.createIcons();
  }


  function verifyFromMerge(requestId, idA, idB) {
    const pA = IdentityData.getPatientById(idA);
    const pB = IdentityData.getPatientById(idB);
    openModal(
      "Select Patient to Verify",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <p style="margin-bottom:12px;">Choose which patient record to verify:</p>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button type="button" class="btn btn-secondary" style="justify-content:space-between;" onclick="App.goToVerifyFromMerge('${requestId}', '${idA}')">
            <span><strong>Record A:</strong> ${pA.id} &bull; ${pA.fullName}</span>
            <span>${pA.identityStatus}</span>
          </button>
          <button type="button" class="btn btn-secondary" style="justify-content:space-between;" onclick="App.goToVerifyFromMerge('${requestId}', '${idB}')">
            <span><strong>Record B:</strong> ${pB.id} &bull; ${pB.fullName}</span>
            <span>${pB.identityStatus}</span>
          </button>
        </div>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>`
    );
  }

  function goToVerifyFromMerge(requestId, patientId) {
    closeModal();
    verificationReturnRoute = `#duplicates/merge/${requestId}`;
    window.location.hash = `#verification/${patientId}`;
  }

  function setMergeStep(stepNum) {
    if (!activeMergeState) return;
    activeMergeState.step = stepNum;
    renderMergeWorkspace(activeMergeState.requestId);
  }

  function selectMasterRecord(patientId) {
    if (!activeMergeState) return;
    activeMergeState.masterId = patientId;
    renderMergeWorkspace(activeMergeState.requestId);
  }

  function setConflictResolution(fieldKey, value) {
    if (!activeMergeState) return;
    activeMergeState.resolutions[fieldKey] = value;
  }

  function proceedToMergePreview() {
    if (!activeMergeState) return;
    const errBox = document.getElementById("mergeStep2Error");
    const errText = document.getElementById("mergeStep2ErrorText");
    const showErr = (msg) => {
      if (errBox && errText) {
        errText.textContent = msg;
        errBox.classList.remove("hidden");
      }
    };
    if (!activeMergeState.masterId) {
      showErr("Please select which patient record will remain as the Master Record.");
      return;
    }
    const req = IdentityData.getMergeRequestById(activeMergeState.requestId);
    const pA = IdentityData.getPatientById(req.patientAId);
    const pB = IdentityData.getPatientById(req.patientBId);

    const fields = ["fullName", "mobile", "email", "address"];
    for (const key of fields) {
      const aVal = pA[key];
      const bVal = pB[key];
      const same = compareText(aVal, bVal) === "match";
      if (!same && (aVal || bVal) && !activeMergeState.resolutions[key]) {
        showErr("Please select a value to keep for all conflicting fields.");
        return;
      }
    }

    activeMergeState.step = 3;
    renderMergeWorkspace(activeMergeState.requestId);
  }

  function cancelMergeWorkspace() {
    activeMergeState = null;
    duplicateFilterState.activeTab = "Merge Requests";
    window.location.hash = "#duplicates";
  }

  function confirmAndExecuteMerge() {
    if (!activeMergeState || activeMergeState.processing) return;
    const errBox = document.getElementById("mergeStep3Error");
    const errText = document.getElementById("mergeStep3ErrorText");
    const showErr = (msg) => {
      if (errBox && errText) {
        errText.textContent = msg;
        errBox.classList.remove("hidden");
      }
    };
    if (errBox) errBox.classList.add("hidden");

    const reason = (activeMergeState.mergeReason || "").trim();
    if (!reason) {
      showErr("Please enter a merge reason.");
      return;
    }
    if (activeMergeState.mfaCode !== "482910") {
      showErr("Please enter a valid 6-digit MFA verification code (Demo: 482910).");
      return;
    }
    if (!activeMergeState.confirmed) {
      showErr("Please check the confirmation box to proceed.");
      return;
    }

    activeMergeState.processing = true;
    const btn = document.getElementById("confirmMergeBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Processing...";
    }

    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    const result = IdentityData.executeMerge(activeMergeState.requestId, {
      masterId: activeMergeState.masterId,
      resolutions: activeMergeState.resolutions,
      mergeReason: reason,
      mergedBy: actor,
      confirmationText: "I have reviewed both patient identities and confirmed that they belong to the same patient."
    });

    if (!result.ok) {
      activeMergeState.processing = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Confirm Merge";
      }
      showErr(result.message);
      return;
    }

    activeMergeState = null;
    duplicateFilterState.activeTab = "Merge History";
    duplicateFilterState.scanNotice = "Patient records merged successfully.";
    window.location.hash = "#duplicates";
  }

  function renderMergeAuditDetail(mergeRefId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const entry = IdentityData.getMergeHistoryById(mergeRefId);
    if (!entry) {
      main.innerHTML = renderEmptyState("Audit entry not found", "Return to Merge History to view completed merges.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Merge Audit Details</h1>
            <p>Read-only audit trail for ${entry.mergeRefId}. Audit entries cannot be edited or deleted.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setDuplicateTab('Merge History'); window.location.hash='#duplicates';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Merge History</span>
          </button>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-check-2"></i>
              <span>${entry.mergeRefId} &bull; ${entry.patientName}</span>
            </div>
            ${statusBadge(entry.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item">
                <div class="info-kv-label">Master Patient ID</div>
                <div class="info-kv-value font-mono">${entry.masterId}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Merged Patient ID</div>
                <div class="info-kv-value font-mono">${entry.mergedId}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Merged By</div>
                <div class="info-kv-value">${entry.mergedBy}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Date and Time</div>
                <div class="info-kv-value font-mono">${entry.dateTime}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Duplicate Review</div>
                <div class="info-kv-value">${entry.duplicateReviewDecision}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Verification Statuses</div>
                <div class="info-kv-value">${entry.verificationRefs.recordAStatus} / ${entry.verificationRefs.recordBStatus}</div>
              </div>
            </div>
            <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Merge Reason:</strong> ${entry.mergeReason}<br>
              <strong style="color:var(--text-primary);">Confirmation:</strong> ${entry.confirmationText} (Fresh MFA Verified)
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="history"></i>
              <span>Previous &amp; Updated Demographic Values</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Master Before</th>
                    <th>Secondary Snapshot</th>
                    <th>Final Master Value</th>
                  </tr>
                </thead>
                <tbody>
                  ${["fullName", "mobile", "email", "address"]
                    .map(
                      (k) => `
                    <tr>
                      <td><strong>${k}</strong></td>
                      <td>${entry.previousValues[k] || "—"}</td>
                      <td>${entry.snapshots.secondaryBefore[k] || "—"}</td>
                      <td><strong>${entry.updatedValues[k] || "—"}</strong></td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }

  // =========================================================================
  // 2C. IDENTITY SPLIT & RECOVERY (IDS-P1-006)
  // =========================================================================
  function openRecoveryRequestForm(mergeRefId) {
    window.location.hash = `#duplicates/recover-request/${mergeRefId}`;
  }

  function renderRecoveryRequestForm(mergeRefId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const mergeEntry = IdentityData.getMergeHistoryById(mergeRefId);
    if (!mergeEntry) {
      main.innerHTML = renderEmptyState("Merge record not found", "Return to Merge History to select a completed merge.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Request Identity Recovery</h1>
            <p>Submit a recovery request to reverse an incorrect merge. Authorization is required before recovery.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setDuplicateTab('Merge History'); window.location.hash='#duplicates';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Merge History</span>
          </button>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-text"></i>
              <span>Original Merge Details</span>
            </div>
            ${statusBadge(mergeEntry.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item">
                <div class="info-kv-label">Merge Reference ID</div>
                <div class="info-kv-value font-mono">${mergeEntry.mergeRefId}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Master Patient ID</div>
                <div class="info-kv-value font-mono">${mergeEntry.masterId}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Merged Patient ID</div>
                <div class="info-kv-value font-mono">${mergeEntry.mergedId}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Patient Name</div>
                <div class="info-kv-value">${mergeEntry.patientName}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Original Merge Date</div>
                <div class="info-kv-value font-mono">${mergeEntry.dateTime}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Original Merge Reason</div>
                <div class="info-kv-value">${mergeEntry.mergeReason}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="rotate-ccw"></i>
              <span>Recovery Request Form</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div id="recoveryReqError" class="alert-box error hidden">
              <i data-lucide="alert-circle"></i>
              <span id="recoveryReqErrorText"></span>
            </div>

            <form id="recoveryRequestForm" class="login-form" novalidate>
              <div class="form-group">
                <label for="recoveryReasonSelect">Recovery Reason (Required)</label>
                <select id="recoveryReasonSelect" class="form-control">
                  <option value="">Select a recovery reason...</option>
                  <option value="Incorrect Patient Match">Incorrect Patient Match</option>
                  <option value="Incorrect Identity Information">Incorrect Identity Information</option>
                  <option value="Records Belong to Different Patients">Records Belong to Different Patients</option>
                  <option value="Incorrect Master Record Selection">Incorrect Master Record Selection</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div class="form-group">
                <label for="recoverySupportingNotes">Supporting Notes</label>
                <textarea id="recoverySupportingNotes" class="form-control" style="height:80px; padding:10px 12px; resize:vertical;" placeholder="Explain why this merge should be reversed..."></textarea>
              </div>

              <div class="form-group">
                <label for="recoveryDocRef">Supporting Document Reference (Optional)</label>
                <input type="text" id="recoveryDocRef" class="form-control" placeholder="e.g. DOC-2026-4490">
              </div>

              <div class="auth-actions-row">
                <button type="submit" class="btn btn-primary">Submit Request</button>
                <button type="button" class="btn btn-secondary" onclick="App.setDuplicateTab('Merge History'); window.location.hash='#duplicates';">Cancel</button>
              </div>
            </form>
          </div>
        </section>
      </div>
    `;

    document.getElementById("recoveryRequestForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const reason = document.getElementById("recoveryReasonSelect").value;
      const notes = document.getElementById("recoverySupportingNotes").value.trim();
      const docRef = document.getElementById("recoveryDocRef").value.trim();
      const errBox = document.getElementById("recoveryReqError");
      const errText = document.getElementById("recoveryReqErrorText");
      errBox.classList.add("hidden");

      const user = Auth.getSessionUser();
      const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
      const res = IdentityData.createRecoveryRequest(
        mergeRefId,
        { recoveryReason: reason, supportingNotes: notes, supportingDocRef: docRef },
        actor
      );

      if (!res.ok) {
        errText.textContent = res.message;
        errBox.classList.remove("hidden");
        return;
      }

      duplicateFilterState.activeTab = "Recovery Requests";
      duplicateFilterState.scanNotice = `Recovery request ${res.request.id} submitted and awaiting authorization.`;
      window.location.hash = "#duplicates";
    });

    if (window.lucide) lucide.createIcons();
  }

  function openRecoveryWorkspace(requestId) {
    activeRecoveryState = null;
    window.location.hash = `#duplicates/recovery/${requestId}`;
  }

  function renderRecoveryWorkspace(requestId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const req = IdentityData.getRecoveryRequestById(requestId);
    if (!req) {
      main.innerHTML = renderEmptyState("Recovery request not found", "Return to Recovery Requests to select a request.");
      return;
    }

    const mergeEntry = IdentityData.getMergeHistoryById(req.mergeRefId);

    // 1. Authorization Review View (Pending Approval)
    if (req.status === "Pending Approval") {
      const user = Auth.getSessionUser();
      const currentActor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
      const isSameRequester = currentActor === req.requestedBy;

      main.innerHTML = `
        <div class="verification-layout">
          <div class="page-header-bar" style="margin-bottom:0;">
            <div>
              <h1>Recovery Authorization Review</h1>
              <p>Authorized review is required before splitting merged patient records.</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.setDuplicateTab('Recovery Requests'); window.location.hash='#duplicates';">
              <i data-lucide="arrow-left"></i>
              <span>Back to Recovery Requests</span>
            </button>
          </div>

          <section class="portal-card placeholder-panel">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="shield-check"></i>
                <span>Request ${req.id} &bull; ${req.patientName}</span>
              </div>
              ${statusBadge(req.status)}
            </div>
            <div class="portal-card-body">
              <div class="info-kv-grid" style="margin-top:0;">
                <div class="info-kv-item">
                  <div class="info-kv-label">Merge Reference ID</div>
                  <div class="info-kv-value font-mono">${req.mergeRefId}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Master / Merged IDs</div>
                  <div class="info-kv-value font-mono">${req.masterId} / ${req.mergedId}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Requested By</div>
                  <div class="info-kv-value">${req.requestedBy}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Requested Date</div>
                  <div class="info-kv-value font-mono">${req.requestedDate}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Recovery Reason</div>
                  <div class="info-kv-value">${req.recoveryReason}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Document Reference</div>
                  <div class="info-kv-value">${req.supportingDocRef || "—"}</div>
                </div>
              </div>
              ${
                req.supportingNotes
                  ? `<div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);"><strong style="color:var(--text-primary);">Supporting Notes:</strong> ${req.supportingNotes}</div>`
                  : ""
              }

              ${
                isSameRequester
                  ? `<div class="guard-banner" style="margin-top:14px;"><i data-lucide="shield-alert"></i><span>You submitted this recovery request. Another authorized reviewer must approve or reject it.</span></div>`
                  : ""
              }

              <div id="recAuthError" class="alert-box error hidden" style="margin-top:14px;">
                <i data-lucide="alert-circle"></i>
                <span id="recAuthErrorText"></span>
              </div>

              <div class="form-group" style="margin-top:14px;">
                <label for="recAuthNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Approval / Rejection Notes (Required)</label>
                <textarea id="recAuthNotes" class="form-control" style="height:76px; padding:10px 12px; resize:vertical;" placeholder="Enter authorization decision notes..."></textarea>
              </div>

              <div class="auth-actions-row">
                <button type="button" class="btn btn-primary" ${isSameRequester ? "disabled" : ""} onclick="App.submitRecoveryAuthorization('${req.id}', 'Approve')">Approve Recovery</button>
                <button type="button" class="btn btn-secondary" ${isSameRequester ? "disabled" : ""} onclick="App.submitRecoveryAuthorization('${req.id}', 'Reject')">Reject Request</button>
              </div>
            </div>
          </section>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    // 2. Read-only Audit View (Recovered / Rejected / Recovery Failed)
    if (req.status === "Recovered" || req.status === "Rejected" || req.status === "Recovery Failed") {
      const audit = req.auditTrail;
      main.innerHTML = `
        <div class="verification-layout">
          <div class="page-header-bar" style="margin-bottom:0;">
            <div>
              <h1>Recovery Audit Details</h1>
              <p>Read-only recovery record for ${req.id}. Historical recovery entries cannot be edited or deleted.</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.setDuplicateTab('Recovery Requests'); window.location.hash='#duplicates';">
              <i data-lucide="arrow-left"></i>
              <span>Back to Recovery Requests</span>
            </button>
          </div>

          <section class="portal-card placeholder-panel">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="file-check-2"></i>
                <span>${req.id} &bull; ${req.patientName}</span>
              </div>
              ${statusBadge(req.status)}
            </div>
            <div class="portal-card-body">
              <div class="info-kv-grid" style="margin-top:0;">
                <div class="info-kv-item">
                  <div class="info-kv-label">Original Merge ID</div>
                  <div class="info-kv-value font-mono">${req.mergeRefId}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Patient IDs</div>
                  <div class="info-kv-value font-mono">${req.masterId} &amp; ${req.mergedId}</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Requested By</div>
                  <div class="info-kv-value">${req.requestedBy} (${req.requestedDate})</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Reviewed By</div>
                  <div class="info-kv-value">${req.approvedBy || "—"} (${req.approvalDate || "—"})</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Recovered By</div>
                  <div class="info-kv-value">${req.recoveredBy || "—"} (${req.recoveryDate || "—"})</div>
                </div>
                <div class="info-kv-item">
                  <div class="info-kv-label">Recovery Reason</div>
                  <div class="info-kv-value">${req.recoveryReason}</div>
                </div>
              </div>
              <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
                <strong style="color:var(--text-primary);">Authorization Notes:</strong> ${req.approvalNotes || "—"}<br>
                ${audit ? `<strong style="color:var(--text-primary);">Identity Statuses After Recovery:</strong> ${req.masterId} (${audit.identityStatusChanges[req.masterId]}), ${req.mergedId} (${audit.identityStatusChanges[req.mergedId]})` : ""}
              </div>
            </div>
          </section>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    // 3. Approved -> 3-Step Split Record Workspace
    if (!mergeEntry || !mergeEntry.snapshots) {
      main.innerHTML = renderEmptyState(
        "Recovery blocked",
        "The original merge history is incomplete and record ownership cannot be established safely."
      );
      return;
    }

    const mBefore = mergeEntry.snapshots.masterBefore;
    const sBefore = mergeEntry.snapshots.secondaryBefore;
    const currentMerged = IdentityData.getPatientById(req.masterId);
    const postRecords = mergeEntry.postMergeRecords || [];

    if (!activeRecoveryState || activeRecoveryState.requestId !== requestId) {
      const initialAssignments = {};
      postRecords.forEach((pr) => {
        initialAssignments[pr.id] = pr.assignedTo || "";
      });
      activeRecoveryState = {
        requestId,
        step: 1,
        postMergeAssignments: initialAssignments,
        confirmed: false,
        mfaCode: ""
      };
    }

    const step = activeRecoveryState.step;
    const stepperHtml = `
      <div class="merge-stepper" aria-label="Recovery Progress">
        <div class="merge-step-item ${step === 1 ? "active" : step > 1 ? "done" : ""}">
          <span class="merge-step-num">1</span>
          <span>Review Original Records</span>
        </div>
        <div class="merge-step-sep"></div>
        <div class="merge-step-item ${step === 2 ? "active" : step > 2 ? "done" : ""}">
          <span class="merge-step-num">2</span>
          <span>Restore Linked Records</span>
        </div>
        <div class="merge-step-sep"></div>
        <div class="merge-step-item ${step === 3 ? "active" : ""}">
          <span class="merge-step-num">3</span>
          <span>Preview &amp; Confirm</span>
        </div>
      </div>
    `;

    let bodyHtml = "";
    if (step === 1) {
      const fields = [
        { label: "Patient ID", m: mBefore.id, s: sBefore.id, c: currentMerged?.id || "—" },
        { label: "Full Name", m: mBefore.fullName, s: sBefore.fullName, c: currentMerged?.fullName || "—" },
        { label: "Date of Birth", m: mBefore.dob, s: sBefore.dob, c: currentMerged?.dob || "—" },
        { label: "Gender", m: mBefore.gender, s: sBefore.gender, c: currentMerged?.gender || "—" },
        { label: "Mobile Number", m: mBefore.mobile, s: sBefore.mobile, c: currentMerged?.mobile || "—" },
        { label: "Email Address", m: mBefore.email, s: sBefore.email, c: currentMerged?.email || "—" },
        { label: "Residential Address", m: mBefore.address, s: sBefore.address, c: currentMerged?.address || "—" },
        { label: "Masked National ID", m: mBefore.nationalIdMasked, s: sBefore.nationalIdMasked, c: currentMerged?.nationalIdMasked || "—" },
        { label: "Original Identity Status", m: mBefore.identityStatus, s: sBefore.identityStatus, c: currentMerged?.identityStatus || "—" },
        { label: "Original Registration Date", m: mBefore.registrationDate, s: sBefore.registrationDate, c: currentMerged?.registrationDate || "—" }
      ];

      bodyHtml = `
        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="columns-2"></i>
              <span>Step 1: Original Identities vs. Current Merged Record</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Patient Information</th>
                    <th>Original Master (${mBefore.id})</th>
                    <th>Original Secondary (${sBefore.id})</th>
                    <th>Current Merged Record</th>
                  </tr>
                </thead>
                <tbody>
                  ${fields
                    .map((f) => {
                      const changed = f.c !== f.m;
                      return `
                        <tr class="${changed ? "cmp-row-missing" : ""}">
                          <td><strong>${f.label}</strong></td>
                          <td>${f.m || "—"}</td>
                          <td>${f.s || "—"}</td>
                          <td>${f.c || "—"}${changed ? ' <span class="badge">Changed</span>' : ""}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
          <div class="portal-card-footer">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.setDuplicateTab('Recovery Requests'); window.location.hash='#duplicates';">Cancel</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.setRecoveryStep(2)">Continue to Restore Linked Records</button>
          </div>
        </section>
      `;
    } else if (step === 2) {
      const linkCategories = [
        { key: "appointments", label: "Appointments" },
        { key: "medicalHistory", label: "Medical Records" },
        { key: "prescriptions", label: "Prescriptions" },
        { key: "labReports", label: "Laboratory Reports" },
        { key: "admissions", label: "Admissions" },
        { key: "billing", label: "Billing Records" },
        { key: "insurance", label: "Insurance Records" },
        { key: "consents", label: "Consent Records" },
        { key: "documents", label: "Documents" },
        { key: "affiliations", label: "Affiliation Records" }
      ];

      bodyHtml = `
        <div id="recStep2Error" class="alert-box error hidden" style="margin-bottom:0;">
          <i data-lucide="alert-circle"></i>
          <span id="recStep2ErrorText"></span>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="layers"></i>
              <span>Step 2A: Proposed Restoration of Original Linked Records</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Record Category</th>
                    <th>Current Merged Count</th>
                    <th>Restore to ${mBefore.id}</th>
                    <th>Restore to ${sBefore.id}</th>
                  </tr>
                </thead>
                <tbody>
                  ${linkCategories
                    .map((cat) => {
                      const cur = currentMerged?.linkedRecords?.[cat.key] || 0;
                      const mCount = mergeEntry.linkedBefore.master[cat.key] || 0;
                      const sCount = mergeEntry.linkedBefore.secondary[cat.key] || 0;
                      return `
                        <tr>
                          <td><strong>${cat.label}</strong></td>
                          <td class="font-mono">${cur}</td>
                          <td class="font-mono">${mCount}</td>
                          <td class="font-mono">${sCount}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="alert-triangle"></i>
              <span>Step 2B: Records Created or Modified After Merge (${postRecords.length})</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            ${
              postRecords.length
                ? `
              <div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Record ID</th>
                      <th>Description</th>
                      <th>Created Date</th>
                      <th>Assign Ownership (Required)</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${postRecords
                      .map((pr) => {
                        const val = activeRecoveryState.postMergeAssignments[pr.id] || "";
                        return `
                          <tr class="${!val ? "cmp-row-missing" : ""}">
                            <td class="font-mono">${pr.id}</td>
                            <td><strong>${pr.label}</strong></td>
                            <td class="font-mono">${pr.createdDate}</td>
                            <td>
                              <select class="filter-select" onchange="App.setPostMergeAssignment('${pr.id}', this.value)">
                                <option value="">Select owner...</option>
                                <option value="master" ${val === "master" ? "selected" : ""}>Assign to ${mBefore.id} (${mBefore.fullName})</option>
                                <option value="secondary" ${val === "secondary" ? "selected" : ""}>Assign to ${sBefore.id} (${sBefore.fullName})</option>
                              </select>
                            </td>
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
                : renderEmptyState("No post-merge records", "No new records were created after the merge.")
            }
          </div>
          <div class="portal-card-footer">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.setRecoveryStep(1)">Back</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.proceedToRecoveryPreview()">Preview Recovery</button>
          </div>
        </section>
      `;
    } else if (step === 3) {
      const totalBeforeMaster = Object.values(mergeEntry.linkedBefore.master).reduce((a, b) => a + b, 0);
      const totalBeforeSec = Object.values(mergeEntry.linkedBefore.secondary).reduce((a, b) => a + b, 0);
      const totalRestored = totalBeforeMaster + totalBeforeSec + postRecords.length;

      bodyHtml = `
        <div id="recStep3Error" class="alert-box error hidden" style="margin-bottom:0;">
          <i data-lucide="alert-circle"></i>
          <span id="recStep3ErrorText"></span>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="user-check"></i>
              <span>Step 3A: Recovery Preview</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item">
                <div class="info-kv-label">Recovery Reference ID</div>
                <div class="info-kv-value font-mono">${req.id}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Restored Patient IDs</div>
                <div class="info-kv-value font-mono">${mBefore.id} &amp; ${sBefore.id}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Total Records Being Restored</div>
                <div class="info-kv-value font-mono">${totalRestored}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Post-Recovery Identity Status</div>
                <div class="info-kv-value">Pending Verification (Both Records)</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Authorized By</div>
                <div class="info-kv-value">${req.approvedBy}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Recovery Reason</div>
                <div class="info-kv-value">${req.recoveryReason}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="shield-check"></i>
              <span>Step 3B: Confirm Recovery &amp; Fresh MFA Verification</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="form-group" style="margin-bottom:14px; max-width:300px;">
              <label for="recMfaInput" style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Fresh 6-Digit MFA Verification Code (Demo: <code>482910</code>)</label>
              <input type="text" id="recMfaInput" maxlength="6" inputmode="numeric" class="form-control font-mono" placeholder="Enter 6-digit MFA code" value="${escapeAttr(activeRecoveryState.mfaCode)}">
            </div>

            <label class="checkbox-label" style="margin-bottom:16px;">
              <input type="checkbox" id="recConfirmCheckbox" ${activeRecoveryState.confirmed ? "checked" : ""}>
              <span>I have reviewed both patient records and confirmed that this recovery is correct.</span>
            </label>

            <div class="auth-actions-row">
              <button type="button" class="btn btn-secondary" onclick="App.setRecoveryStep(2)">Back</button>
              <button type="button" class="btn btn-secondary" onclick="App.setDuplicateTab('Recovery Requests'); window.location.hash='#duplicates';">Cancel</button>
              <button type="button" id="confirmRecoveryBtn" class="btn btn-primary" onclick="App.confirmAndExecuteRecovery()">Confirm Recovery</button>
            </div>
          </div>
        </section>
      `;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Split &amp; Recover Patient Identities</h1>
            <p>Request ${req.id} &bull; Reversing merge ${req.mergeRefId} (${req.masterId} / ${req.mergedId}).</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setDuplicateTab('Recovery Requests'); window.location.hash='#duplicates';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Recovery Requests</span>
          </button>
        </div>

        ${stepperHtml}
        ${bodyHtml}
      </div>
    `;

    if (step === 3) {
      const mfaEl = document.getElementById("recMfaInput");
      const cbEl = document.getElementById("recConfirmCheckbox");
      if (mfaEl) mfaEl.addEventListener("input", (e) => (activeRecoveryState.mfaCode = e.target.value.replace(/\D/g, "").slice(0, 6)));
      if (cbEl) cbEl.addEventListener("change", (e) => (activeRecoveryState.confirmed = e.target.checked));
    }

    if (window.lucide) lucide.createIcons();
  }

  function submitRecoveryAuthorization(requestId, decision) {
    const notesEl = document.getElementById("recAuthNotes");
    const notes = notesEl ? notesEl.value.trim() : "";
    const errBox = document.getElementById("recAuthError");
    const errText = document.getElementById("recAuthErrorText");
    if (errBox) errBox.classList.add("hidden");

    const user = Auth.getSessionUser();
    const approver = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    const res = IdentityData.reviewRecoveryRequest(requestId, decision, notes, approver);
    if (!res.ok) {
      if (errBox && errText) {
        errText.textContent = res.message;
        errBox.classList.remove("hidden");
      }
      return;
    }

    if (decision === "Approve") {
      renderRecoveryWorkspace(requestId);
    } else {
      duplicateFilterState.activeTab = "Recovery Requests";
      duplicateFilterState.scanNotice = `Recovery request ${requestId} has been rejected.`;
      window.location.hash = "#duplicates";
    }
  }

  function setRecoveryStep(stepNum) {
    if (!activeRecoveryState) return;
    activeRecoveryState.step = stepNum;
    renderRecoveryWorkspace(activeRecoveryState.requestId);
  }

  function setPostMergeAssignment(recordId, target) {
    if (!activeRecoveryState) return;
    activeRecoveryState.postMergeAssignments[recordId] = target;
    renderRecoveryWorkspace(activeRecoveryState.requestId);
  }

  function proceedToRecoveryPreview() {
    if (!activeRecoveryState) return;
    const req = IdentityData.getRecoveryRequestById(activeRecoveryState.requestId);
    const mergeEntry = IdentityData.getMergeHistoryById(req.mergeRefId);
    const postRecords = mergeEntry?.postMergeRecords || [];
    const errBox = document.getElementById("recStep2Error");
    const errText = document.getElementById("recStep2ErrorText");

    for (const pr of postRecords) {
      const val = activeRecoveryState.postMergeAssignments[pr.id];
      if (val !== "master" && val !== "secondary") {
        if (errBox && errText) {
          errText.textContent = `Please assign ownership for post-merge record ${pr.id} before continuing.`;
          errBox.classList.remove("hidden");
        }
        return;
      }
    }

    activeRecoveryState.step = 3;
    renderRecoveryWorkspace(activeRecoveryState.requestId);
  }

  function confirmAndExecuteRecovery() {
    if (!activeRecoveryState) return;
    const errBox = document.getElementById("recStep3Error");
    const errText = document.getElementById("recStep3ErrorText");
    const showErr = (msg) => {
      if (errBox && errText) {
        errText.textContent = msg;
        errBox.classList.remove("hidden");
      }
    };
    if (errBox) errBox.classList.add("hidden");

    if (activeRecoveryState.mfaCode !== "482910") {
      showErr("Please enter a valid 6-digit MFA verification code (Demo: 482910).");
      return;
    }
    if (!activeRecoveryState.confirmed) {
      showErr("Please check the confirmation box before completing recovery.");
      return;
    }

    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    const res = IdentityData.executeRecovery(activeRecoveryState.requestId, {
      postMergeAssignments: activeRecoveryState.postMergeAssignments,
      recoveredBy: actor,
      confirmationText: "I have reviewed both patient records and confirmed that this recovery is correct."
    });

    if (!res.ok) {
      showErr(res.message);
      return;
    }

    activeRecoveryState = null;
    duplicateFilterState.activeTab = "Recovery Requests";
    duplicateFilterState.scanNotice = "Patient identities restored successfully.";
    window.location.hash = "#duplicates";
  }

  // =========================================================================
  // 3. PATIENT IDENTITY VERIFICATION QUEUE & SEARCH (IDS-P1-003)
  // =========================================================================
  function renderVerificationQueuePage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const q = verificationFilterState.search.trim().toLowerCase();
    const queue = IdentityData.getVerificationQueue().filter((p) => {
      if (verificationFilterState.status !== "All" && p.identityStatus !== verificationFilterState.status) {
        return false;
      }
      if (verificationFilterState.priority !== "All" && p.priority !== verificationFilterState.priority) {
        return false;
      }
      if (q) {
        const hay = `${p.id} ${p.fullName} ${p.mobile} ${p.nationalIdRaw} ${p.nationalIdMasked}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const searchMatches = q
      ? IdentityData.patients.filter((p) => {
          const hay = `${p.id} ${p.fullName} ${p.mobile} ${p.nationalIdRaw} ${p.nationalIdMasked}`.toLowerCase();
          return hay.includes(q);
        })
      : [];

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Patient Identity Verification</h1>
            <p>Search registered patients or select a pending request to verify identity details.</p>
          </div>
          <a href="#dashboard" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Dashboard</span>
          </a>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="user-check"></i>
              <span>Identity Verification Queue (${queue.length})</span>
            </div>
          </div>

          <div class="filter-toolbar">
            <div class="filter-search-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="verSearchInput" class="form-control" placeholder="Search by Patient Name, Patient ID, Mobile, or National ID..." value="${escapeAttr(verificationFilterState.search)}">
            </div>

            <select id="verStatusFilter" class="filter-select" aria-label="Filter by identity status">
              <option value="All" ${verificationFilterState.status === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Pending Verification" ${verificationFilterState.status === "Pending Verification" ? "selected" : ""}>Pending Verification</option>
              <option value="Verified" ${verificationFilterState.status === "Verified" ? "selected" : ""}>Verified</option>
              <option value="Information Mismatch" ${verificationFilterState.status === "Information Mismatch" ? "selected" : ""}>Information Mismatch</option>
              <option value="More Information Required" ${verificationFilterState.status === "More Information Required" ? "selected" : ""}>More Information Required</option>
            </select>

            <select id="verPriorityFilter" class="filter-select" aria-label="Filter by priority">
              <option value="All" ${verificationFilterState.priority === "All" ? "selected" : ""}>All Priorities</option>
              <option value="High" ${verificationFilterState.priority === "High" ? "selected" : ""}>High</option>
              <option value="Medium" ${verificationFilterState.priority === "Medium" ? "selected" : ""}>Medium</option>
              <option value="Low" ${verificationFilterState.priority === "Low" ? "selected" : ""}>Low</option>
            </select>

            <button type="button" id="verClearFiltersBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
          </div>

          <div class="portal-card-body p-0">
            ${
              queue.length
                ? `
              <div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Patient ID</th>
                      <th>Patient Name</th>
                      <th>Date of Birth</th>
                      <th>Verification Reason</th>
                      <th>Requested By</th>
                      <th>Request Date</th>
                      <th>Priority</th>
                      <th>Identity Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${queue
                      .map(
                        (p) => `
                      <tr>
                        <td class="font-mono">${p.id}</td>
                        <td><strong>${p.fullName}</strong></td>
                        <td class="font-mono">${p.dob}</td>
                        <td>${p.verificationReason}</td>
                        <td>${p.requestedBy}</td>
                        <td class="font-mono">${p.requestedDate}</td>
                        <td>${priorityBadge(p.priority)}</td>
                        <td>${statusBadge(p.identityStatus)}</td>
                        <td>
                          <button type="button" class="btn btn-primary btn-sm" onclick="App.openVerificationDetail('${p.id}')">
                            Verify Identity
                          </button>
                        </td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
                : renderEmptyState(
                    "No verification tasks found",
                    "There are no patients in the verification queue matching your filters."
                  )
            }
          </div>
        </section>

        ${
          q
            ? `
          <section class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="search"></i>
                <span>Patient Search Results (${searchMatches.length})</span>
              </div>
              <span class="badge">Masked National ID</span>
            </div>
            <div class="portal-card-body p-0">
              ${
                searchMatches.length
                  ? `
                <div class="data-table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Patient ID</th>
                        <th>Patient Name</th>
                        <th>Date of Birth</th>
                        <th>Mobile Number</th>
                        <th>National ID</th>
                        <th>Identity Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${searchMatches
                        .map(
                          (p) => `
                        <tr>
                          <td class="font-mono">${p.id}</td>
                          <td><strong>${p.fullName}</strong></td>
                          <td class="font-mono">${p.dob}</td>
                          <td>${p.mobile}</td>
                          <td class="font-mono">${p.nationalIdMasked}</td>
                          <td>${statusBadge(p.identityStatus)}</td>
                          <td>
                            <button type="button" class="btn btn-primary btn-sm" onclick="App.openVerificationDetail('${p.id}')">
                              Verify Identity
                            </button>
                          </td>
                        </tr>
                      `
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
                  : renderEmptyState(
                      "No registered patients matched",
                      "Try searching by another Patient ID, Name, Mobile Number, or National ID."
                    )
              }
            </div>
          </section>
        `
            : ""
        }
      </div>
    `;

    bindVerificationFilters();
    if (window.lucide) lucide.createIcons();
  }


  function bindVerificationFilters() {
    const searchEl = document.getElementById("verSearchInput");
    const statusEl = document.getElementById("verStatusFilter");
    const priorityEl = document.getElementById("verPriorityFilter");
    const clearBtn = document.getElementById("verClearFiltersBtn");

    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        verificationFilterState.search = e.target.value;
        const pos = e.target.selectionStart;
        renderVerificationQueuePage();
        const nextInput = document.getElementById("verSearchInput");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    if (statusEl) {
      statusEl.addEventListener("change", (e) => {
        verificationFilterState.status = e.target.value;
        renderVerificationQueuePage();
      });
    }

    if (priorityEl) {
      priorityEl.addEventListener("change", (e) => {
        verificationFilterState.priority = e.target.value;
        renderVerificationQueuePage();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        verificationFilterState.search = "";
        verificationFilterState.status = "All";
        verificationFilterState.priority = "All";
        renderVerificationQueuePage();
      });
    }
  }

  function openVerificationDetail(patientId) {
    window.location.hash = `#verification/${patientId}`;
  }

  function renderVerificationDetails(patientId) {
    const patient = IdentityData.getPatientById(patientId);
    const main = document.getElementById("mainContent");
    if (!main) return;

    if (!patient) {
      main.innerHTML = renderEmptyState("Patient record not found", "Return to the verification queue to select a patient.");
      return;
    }

    if (!activeVerifyState || activeVerifyState.patientId !== patientId) {
      activeVerifyState = {
        patientId,
        checks: {
          fullName: compareText(patient.fullName, patient.supportingInfo.fullName) === "match" ? "Matches" : "Does Not Match",
          dob: compareText(patient.dob, patient.supportingInfo.dob) === "match" ? "Matches" : "Does Not Match",
          mobile: comparePhone(patient.mobile, patient.supportingInfo.mobile) === "match" ? "Matches" : "Does Not Match",
          address: compareAddress(patient.address, patient.supportingInfo.address) === "match" ? "Matches" : "Does Not Match"
        },
        nidChecked: false,
        nidResult: null,
        decision: "",
        notes: ""
      };
    }

    const compareRows = [
      { key: "fullName", label: "Full Name", registered: patient.fullName, supporting: patient.supportingInfo.fullName },
      { key: "dob", label: "Date of Birth", registered: patient.dob, supporting: patient.supportingInfo.dob },
      { key: "mobile", label: "Mobile Number", registered: patient.mobile, supporting: patient.supportingInfo.mobile },
      { key: "address", label: "Residential Address", registered: patient.address, supporting: patient.supportingInfo.address }
    ];

    const backTarget = verificationReturnRoute || "#verification";
    const backLabel = verificationReturnRoute ? "Back to Comparison" : "Back to Verification Queue";

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Verify Patient Identity</h1>
            <p>Review registered details, verify National ID, and record your verification decision.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.location.hash='${backTarget}'">
            <i data-lucide="arrow-left"></i>
            <span>${backLabel}</span>
          </button>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="user"></i>
              <span>Registered Patient Information</span>
            </div>
            ${statusBadge(patient.identityStatus)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item">
                <div class="info-kv-label">Patient ID</div>
                <div class="info-kv-value font-mono">${patient.id}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Full Name</div>
                <div class="info-kv-value">${patient.fullName}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Date of Birth</div>
                <div class="info-kv-value font-mono">${patient.dob}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Gender</div>
                <div class="info-kv-value">${patient.gender}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Mobile Number</div>
                <div class="info-kv-value">${patient.mobile}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Email Address</div>
                <div class="info-kv-value">${patient.email || "—"}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Residential Address</div>
                <div class="info-kv-value">${patient.address}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">National ID (Masked)</div>
                <div class="info-kv-value font-mono">${patient.nationalIdMasked}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-check"></i>
              <span>Compare Registered vs. Supporting Information</span>
            </div>
            <span class="badge">Read-Only Patient Record</span>
          </div>
          <div class="portal-card-body p-0">
            <div class="data-table-wrap">
              <table class="verify-compare-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Registered Information</th>
                    <th>Supporting Document Information</th>
                    <th>Verification Check</th>
                  </tr>
                </thead>
                <tbody>
                  ${compareRows
                    .map((row) => {
                      const val = activeVerifyState.checks[row.key];
                      const isMismatch = val === "Does Not Match" || compareText(row.registered, row.supporting) === "conflict";
                      return `
                        <tr class="${isMismatch ? "row-mismatch" : ""}">
                          <td><strong>${row.label}</strong></td>
                          <td>${row.registered}</td>
                          <td>${row.supporting}</td>
                          <td>
                            <div class="verify-radio-group">
                              ${["Matches", "Does Not Match", "Unable to Verify"]
                                .map(
                                  (opt) => `
                                <label class="verify-radio-pill">
                                  <input type="radio" name="check_${row.key}" value="${opt}" ${val === opt ? "checked" : ""} onchange="App.setFieldCheck('${row.key}', '${opt}')">
                                  <span>${opt}</span>
                                </label>
                              `
                                )
                                .join("")}
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="shield-check"></i>
              <span>National ID Verification (Simulated)</span>
            </div>
            ${nidResultBadge(activeVerifyState.nidResult)}
          </div>
          <div class="portal-card-body">
            <div class="nid-box">
              <div class="info-kv-item">
                <div class="info-kv-label">National ID Type</div>
                <div class="info-kv-value">${patient.nationalIdType}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Masked National ID Number</div>
                <div class="info-kv-value font-mono">${patient.nationalIdMasked}</div>
              </div>
              <div class="info-kv-item">
                <div class="info-kv-label">Supporting Document Reference</div>
                <div class="info-kv-value">${patient.supportingDocRef}</div>
              </div>
              <div style="display:flex; flex-direction:column; gap:8px;">
                <select id="simNidOutcomeSelect" class="filter-select" aria-label="Simulated verification outcome">
                  <option value="${patient.simulatedNidResult}" selected>Default (${patient.simulatedNidResult})</option>
                  <option value="Verified">Simulate: Verified</option>
                  <option value="Information Mismatch">Simulate: Information Mismatch</option>
                  <option value="Invalid ID">Simulate: Invalid ID</option>
                  <option value="Verification Unavailable">Simulate: Verification Unavailable</option>
                </select>
                <button type="button" id="verifyNidBtn" class="btn btn-primary btn-sm" onclick="App.runNationalIdCheck()">
                  <i data-lucide="check-circle"></i>
                  <span>Verify National ID</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="clipboard-check"></i>
              <span>Identity Verification Decision</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div id="verifyDecisionError" class="alert-box error hidden">
              <i data-lucide="alert-circle"></i>
              <span id="verifyDecisionErrorText"></span>
            </div>

            <div class="decision-grid">
              ${[
                { value: "Verified", label: "Verify Identity" },
                { value: "Information Mismatch", label: "Mark as Mismatch" },
                { value: "More Information Required", label: "Request More Information" }
              ]
                .map(
                  (opt) => `
                <label class="decision-option ${activeVerifyState.decision === opt.value ? "selected" : ""}">
                  <input type="radio" name="verifyDecision" value="${opt.value}" ${activeVerifyState.decision === opt.value ? "checked" : ""} onchange="App.setVerifyDecision('${opt.value}')">
                  <span>${opt.label}</span>
                </label>
              `
                )
                .join("")}
            </div>

            <div class="form-group" style="margin-bottom:14px;">
              <label for="verifyNotesInput" style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">
                Verification Notes ${activeVerifyState.decision === "Information Mismatch" || activeVerifyState.decision === "More Information Required" ? "(Required)" : "(Optional)"}
              </label>
              <textarea id="verifyNotesInput" class="form-control" style="height:82px; padding:10px 12px; resize:vertical;" placeholder="Enter verification notes or reason for mismatch / missing information...">${escapeAttr(activeVerifyState.notes)}</textarea>
            </div>

            <div class="auth-actions-row">
              <button type="button" class="btn btn-primary" onclick="App.submitVerificationDecision()">Save Decision</button>
              <button type="button" class="btn btn-secondary" onclick="window.location.hash='${backTarget}'">Cancel</button>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="history"></i>
              <span>Verification History</span>
            </div>
            <span class="badge">Read-Only</span>
          </div>
          <div class="portal-card-body p-0">
            ${
              patient.verificationHistory.length
                ? `
              <div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Date and Time</th>
                      <th>Verified By</th>
                      <th>Previous Status</th>
                      <th>Updated Status</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${patient.verificationHistory
                      .map(
                        (h) => `
                      <tr>
                        <td class="font-mono">${h.dateTime}</td>
                        <td>${h.verifiedBy}</td>
                        <td>${statusBadge(h.previousStatus)}</td>
                        <td>${statusBadge(h.updatedStatus)}</td>
                        <td>${h.notes}</td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
                : renderEmptyState("No verification history", "No previous verification decisions have been recorded for this patient.")
            }
          </div>
        </section>
      </div>
    `;

    const notesEl = document.getElementById("verifyNotesInput");
    if (notesEl) {
      notesEl.addEventListener("input", (e) => {
        activeVerifyState.notes = e.target.value;
      });
    }

    if (window.lucide) lucide.createIcons();
  }


  function setFieldCheck(key, value) {
    if (!activeVerifyState) return;
    activeVerifyState.checks[key] = value;
    renderVerificationDetails(activeVerifyState.patientId);
  }

  function runNationalIdCheck() {
    if (!activeVerifyState) return;
    const select = document.getElementById("simNidOutcomeSelect");
    activeVerifyState.nidChecked = true;
    activeVerifyState.nidResult = select ? select.value : "Verified";
    renderVerificationDetails(activeVerifyState.patientId);
  }

  function setVerifyDecision(decision) {
    if (!activeVerifyState) return;
    activeVerifyState.decision = decision;
    renderVerificationDetails(activeVerifyState.patientId);
  }

  function submitVerificationDecision() {
    if (!activeVerifyState) return;
    const errBox = document.getElementById("verifyDecisionError");
    const errText = document.getElementById("verifyDecisionErrorText");
    const showErr = (msg) => {
      if (errBox && errText) {
        errText.textContent = msg;
        errBox.classList.remove("hidden");
      }
    };

    if (errBox) errBox.classList.add("hidden");

    const decision = activeVerifyState.decision;
    const notes = (activeVerifyState.notes || "").trim();

    if (!decision) {
      showErr("Please select a verification decision.");
      return;
    }

    if (decision === "Verified") {
      const allFieldsMatch = Object.values(activeVerifyState.checks).every((v) => v === "Matches");
      if (!allFieldsMatch) {
        showErr("All patient identity fields must be marked as Matches before verifying identity.");
        return;
      }
      if (!activeVerifyState.nidChecked || activeVerifyState.nidResult !== "Verified") {
        showErr("National ID verification must be completed with a Verified result before verifying identity.");
        return;
      }
    }

    if ((decision === "Information Mismatch" || decision === "More Information Required") && !notes) {
      showErr("Please enter verification notes explaining the mismatch or required information.");
      return;
    }

    const patient = IdentityData.getPatientById(activeVerifyState.patientId);
    openModal(
      "Confirm Verification Decision",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <p>Save verification decision for <strong>${patient.fullName}</strong> (<span class="font-mono">${patient.id}</span>)?</p>
        <p style="margin-top:8px;">Updated Identity Status: <strong>${decision}</strong></p>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="App.confirmSaveVerification()">Confirm &amp; Save</button>
      `
    );
  }

  function confirmSaveVerification() {
    if (!activeVerifyState) return;
    const user = Auth.getSessionUser();
    const verifiedBy = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.recordVerificationDecision(
      activeVerifyState.patientId,
      activeVerifyState.decision,
      verifiedBy,
      activeVerifyState.notes.trim()
    );
    activeVerifyState = null;
    closeModal();
    const dest = verificationReturnRoute || "#verification";
    verificationReturnRoute = null;
    window.location.hash = dest;
  }

  // =========================================================================
  // 3B. PROFESSIONAL AFFILIATION MANAGEMENT (IDS-P1-007)
  // =========================================================================
  function setAffiliationTab(tabName) {
    affiliationFilterState.activeTab = tabName;
    affiliationFilterState.notice = "";
    renderAffiliationsPage();
  }

  function openAffiliationReview(reqId) {
    window.location.hash = `#affiliations/review/${reqId}`;
  }

  function openActiveAffiliationDetail(affId) {
    window.location.hash = `#affiliations/active/${affId}`;
  }

  function openTransferFacility(affId) {
    window.location.hash = `#affiliations/transfer/${affId}`;
  }

  function openTransferReview(transferId) {
    window.location.hash = `#affiliations/transfer-review/${transferId}`;
  }

  function renderAffiliationsPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const pendingReqs = IdentityData.affiliationRequests.filter(
      (r) => r.status === "Pending Review" || r.status === "More Information Required"
    );
    const activeAffs = IdentityData.activeAffiliations;
    const transfers = IdentityData.transferRequests;
    const historyList = IdentityData.affiliationHistory;

    const tab = affiliationFilterState.activeTab;
    const q = affiliationFilterState.search.trim().toLowerCase();

    let bodyHtml = "";
    if (tab === "Pending Requests") {
      const filtered = pendingReqs.filter((r) => {
        if (affiliationFilterState.department !== "All" && r.department !== affiliationFilterState.department) return false;
        if (affiliationFilterState.status !== "All" && r.status !== affiliationFilterState.status) return false;
        if (affiliationFilterState.date && r.requestDate !== affiliationFilterState.date) return false;
        if (q && !`${r.id} ${r.professionalName} ${r.professionalId} ${r.designation}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? renderCategoryTable("affiliations", filtered, "affiliations")
        : renderEmptyState("No pending affiliation requests", "No professional affiliation requests match your current filters.");
    } else if (tab === "Active Affiliations") {
      const filtered = activeAffs.filter((a) => {
        if (affiliationFilterState.department !== "All" && a.department !== affiliationFilterState.department) return false;
        if (affiliationFilterState.status !== "All" && a.status !== affiliationFilterState.status) return false;
        if (q && !`${a.professionalId} ${a.professionalName} ${a.designation} ${a.facility}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Professional ID</th>
                  <th>Professional Name</th>
                  <th>Designation</th>
                  <th>Department</th>
                  <th>Facility</th>
                  <th>Affiliation Type</th>
                  <th>Effective Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (a) => `
                  <tr>
                    <td class="font-mono">${a.professionalId}</td>
                    <td><strong>${a.professionalName}</strong></td>
                    <td>${a.designation}</td>
                    <td>${a.department}</td>
                    <td>${a.facility}</td>
                    <td>${a.affiliationType}</td>
                    <td class="font-mono">${a.effectiveDate}</td>
                    <td>${statusBadge(a.status)}</td>
                    <td>
                      <div class="table-actions-inline">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="App.openActiveAffiliationDetail('${a.id}')">View Details</button>
                        <button type="button" class="btn btn-primary btn-sm" onclick="App.openTransferFacility('${a.id}')">Transfer Facility</button>
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState("No active affiliations found", "No active professional affiliations match your filters.");
    } else if (tab === "Facility Transfers") {
      const filtered = transfers.filter((t) => {
        if (affiliationFilterState.status !== "All" && t.status !== affiliationFilterState.status) return false;
        if (affiliationFilterState.date && t.requestedDate !== affiliationFilterState.date) return false;
        if (q && !`${t.id} ${t.professionalName} ${t.professionalId} ${t.destinationFacility}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Transfer ID</th>
                  <th>Professional Name</th>
                  <th>Current Facility</th>
                  <th>Destination Facility</th>
                  <th>Effective Date</th>
                  <th>Requested Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (t) => `
                  <tr>
                    <td class="font-mono">${t.id}</td>
                    <td><strong>${t.professionalName}</strong></td>
                    <td>${t.currentFacility}</td>
                    <td>${t.destinationFacility}</td>
                    <td class="font-mono">${t.effectiveDate}</td>
                    <td class="font-mono">${t.requestedDate}</td>
                    <td>${statusBadge(t.status)}</td>
                    <td>
                      <button type="button" class="btn btn-primary btn-sm" onclick="App.openTransferReview('${t.id}')">Review</button>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState(
            "No facility transfer requests",
            IdentityData.approvedFacilities.length <= 1
              ? "Only Medora Hospital is currently configured. Additional approved facilities are required for inter-facility transfers."
              : "No transfer requests match your current filters."
          );
    } else {
      const filtered = historyList.filter((h) => {
        if (affiliationFilterState.date && !h.dateTime.startsWith(affiliationFilterState.date)) return false;
        if (q && !`${h.activityId} ${h.professionalName} ${h.professionalId} ${h.action} ${h.reason}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Activity ID</th>
                  <th>Professional Name</th>
                  <th>Professional ID</th>
                  <th>Previous Facility</th>
                  <th>Updated Facility</th>
                  <th>Previous Status</th>
                  <th>Updated Status</th>
                  <th>Action</th>
                  <th>Performed By</th>
                  <th>Date and Time</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (h) => `
                  <tr>
                    <td class="font-mono">${h.activityId}</td>
                    <td><strong>${h.professionalName}</strong></td>
                    <td class="font-mono">${h.professionalId}</td>
                    <td>${h.previousFacility}</td>
                    <td>${h.updatedFacility}</td>
                    <td>${statusBadge(h.previousStatus)}</td>
                    <td>${statusBadge(h.updatedStatus)}</td>
                    <td>${h.action}</td>
                    <td>${h.performedBy}</td>
                    <td class="font-mono">${h.dateTime}</td>
                    <td>${h.reason}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState("No affiliation history", "No affiliation audit records match your filters.");
    }

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Professional Affiliations</h1>
            <p>Review, approve, reject, and manage healthcare professional affiliations with approved facilities.</p>
          </div>
          <a href="#dashboard" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Dashboard</span>
          </a>
        </div>

        ${
          affiliationFilterState.notice
            ? `<div class="alert-box success" style="margin-bottom:0;"><i data-lucide="check-circle-2"></i><span>${affiliationFilterState.notice}</span></div>`
            : ""
        }

        <section class="portal-card">
          <div class="portal-tabs" role="tablist">
            <button type="button" class="portal-tab-btn ${tab === "Pending Requests" ? "active" : ""}" onclick="App.setAffiliationTab('Pending Requests')">
              Pending Requests <span class="tab-count-pill">${pendingReqs.length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Active Affiliations" ? "active" : ""}" onclick="App.setAffiliationTab('Active Affiliations')">
              Active Affiliations <span class="tab-count-pill">${activeAffs.length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Facility Transfers" ? "active" : ""}" onclick="App.setAffiliationTab('Facility Transfers')">
              Facility Transfers <span class="tab-count-pill">${transfers.filter((t) => t.status === "Transfer Pending").length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "History" ? "active" : ""}" onclick="App.setAffiliationTab('History')">
              History <span class="tab-count-pill">${historyList.length}</span>
            </button>
          </div>

          <div class="filter-toolbar">
            <div class="filter-search-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="affSearchInput" class="form-control" placeholder="Search by professional name or ID..." value="${escapeAttr(affiliationFilterState.search)}">
            </div>

            <select id="affDeptFilter" class="filter-select" aria-label="Filter by department" ${tab === "History" || tab === "Facility Transfers" ? "style='display:none'" : ""}>
              <option value="All" ${affiliationFilterState.department === "All" ? "selected" : ""}>All Departments</option>
              <option value="Cardiology" ${affiliationFilterState.department === "Cardiology" ? "selected" : ""}>Cardiology</option>
              <option value="General Medicine" ${affiliationFilterState.department === "General Medicine" ? "selected" : ""}>General Medicine</option>
              <option value="Laboratory & Pathology" ${affiliationFilterState.department === "Laboratory & Pathology" ? "selected" : ""}>Laboratory &amp; Pathology</option>
              <option value="Pharmacy" ${affiliationFilterState.department === "Pharmacy" ? "selected" : ""}>Pharmacy</option>
            </select>

            <select id="affStatusFilter" class="filter-select" aria-label="Filter by status" ${tab === "History" ? "style='display:none'" : ""}>
              <option value="All" ${affiliationFilterState.status === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Pending Review" ${affiliationFilterState.status === "Pending Review" ? "selected" : ""}>Pending Review</option>
              <option value="Active" ${affiliationFilterState.status === "Active" ? "selected" : ""}>Active</option>
              <option value="Rejected" ${affiliationFilterState.status === "Rejected" ? "selected" : ""}>Rejected</option>
              <option value="More Information Required" ${affiliationFilterState.status === "More Information Required" ? "selected" : ""}>More Information Required</option>
              <option value="Transfer Pending" ${affiliationFilterState.status === "Transfer Pending" ? "selected" : ""}>Transfer Pending</option>
              <option value="Transfer Scheduled" ${affiliationFilterState.status === "Transfer Scheduled" ? "selected" : ""}>Transfer Scheduled</option>
              <option value="Transferred" ${affiliationFilterState.status === "Transferred" ? "selected" : ""}>Transferred</option>
              <option value="Inactive" ${affiliationFilterState.status === "Inactive" ? "selected" : ""}>Inactive</option>
            </select>

            <input type="date" id="affDateFilter" class="filter-date" aria-label="Filter by date" value="${escapeAttr(affiliationFilterState.date)}">

            <button type="button" id="affClearFiltersBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
          </div>

          <div class="portal-card-body p-0">
            ${bodyHtml}
          </div>
        </section>
      </div>
    `;

    const sEl = document.getElementById("affSearchInput");
    const dEl = document.getElementById("affDeptFilter");
    const stEl = document.getElementById("affStatusFilter");
    const dtEl = document.getElementById("affDateFilter");
    const clrEl = document.getElementById("affClearFiltersBtn");

    if (sEl) {
      sEl.addEventListener("input", (e) => {
        affiliationFilterState.search = e.target.value;
        const pos = e.target.selectionStart;
        renderAffiliationsPage();
        const next = document.getElementById("affSearchInput");
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }
    if (dEl) dEl.addEventListener("change", (e) => { affiliationFilterState.department = e.target.value; renderAffiliationsPage(); });
    if (stEl) stEl.addEventListener("change", (e) => { affiliationFilterState.status = e.target.value; renderAffiliationsPage(); });
    if (dtEl) dtEl.addEventListener("change", (e) => { affiliationFilterState.date = e.target.value; renderAffiliationsPage(); });
    if (clrEl) {
      clrEl.addEventListener("click", () => {
        affiliationFilterState.search = "";
        affiliationFilterState.department = "All";
        affiliationFilterState.status = "All";
        affiliationFilterState.date = "";
        affiliationFilterState.notice = "";
        renderAffiliationsPage();
      });
    }

    if (window.lucide) lucide.createIcons();
  }

  function renderAffiliationReview(reqId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const req = IdentityData.getAffiliationRequestById(reqId);
    const prof = req ? IdentityData.getProfessionalById(req.professionalId) : null;
    if (!req || !prof) {
      main.innerHTML = renderEmptyState("Affiliation request not found", "Return to Affiliations to select a request.");
      return;
    }

    const canApprove = prof.identityVerificationStatus === "Verified";

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Review Professional Affiliation</h1>
            <p>Request ${req.id} &bull; Approving an affiliation does not grant clinical privileges or system access.</p>
          </div>
          <a href="#affiliations" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Affiliations</span>
          </a>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="user-check"></i>
              <span>Professional Information (Read-Only)</span>
            </div>
            ${statusBadge(prof.identityVerificationStatus)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Professional ID</div><div class="info-kv-value font-mono">${prof.id}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Full Name</div><div class="info-kv-value">${prof.fullName}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Designation</div><div class="info-kv-value">${prof.designation}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Department</div><div class="info-kv-value">${prof.department}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Registration Number</div><div class="info-kv-value font-mono">${prof.regNumber}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Registration Authority</div><div class="info-kv-value">${prof.regAuthority}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Registration Expiry</div><div class="info-kv-value font-mono">${prof.regExpiry}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Professional Status</div><div class="info-kv-value">${prof.professionalStatus}</div></div>
            </div>
          </div>
        </section>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="building"></i>
              <span>Affiliation Information</span>
            </div>
            ${statusBadge(req.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Current Facility</div><div class="info-kv-value">${req.currentFacility}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Requested Facility</div><div class="info-kv-value">${req.requestedFacility}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Requested Department</div><div class="info-kv-value">${req.requestedDepartment}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Affiliation Type</div><div class="info-kv-value">${req.affiliationType}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Requested Start Date</div><div class="info-kv-value font-mono">${req.requestedStartDate}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Requested By</div><div class="info-kv-value">${req.requestedBy}</div></div>
            </div>
            <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Request Reason:</strong> ${req.requestReason}
            </div>
            <div style="margin-top:14px;">
              <strong style="font-size:12px; color:var(--text-primary); display:block; margin-bottom:8px;">Supporting Documents (Sample Preview)</strong>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${req.supportingDocuments
                  .map(
                    (doc) => `
                  <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border:1px solid var(--border-color); border-radius:var(--radius-sm); background:var(--bg-surface-secondary); font-size:12px;">
                    <span><strong>${doc.name}</strong> (${doc.ref}) &mdash; ${doc.summary}</span>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </section>

        ${
          !canApprove
            ? `<div class="guard-banner" style="margin-top:0;"><i data-lucide="shield-alert"></i><span>Professional identity verification is pending. Verify identity before approving this affiliation.</span></div>`
            : ""
        }

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="clipboard-check"></i>
              <span>Steward Decision</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div id="affActionError" class="alert-box error hidden"><i data-lucide="alert-circle"></i><span id="affActionErrorText"></span></div>
            <div class="auth-actions-row" style="margin-top:0; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" ${canApprove ? "" : "disabled"} onclick="App.promptApproveAffiliation('${req.id}')">Approve</button>
              <button type="button" class="btn btn-secondary" onclick="App.promptRejectAffiliation('${req.id}')">Reject</button>
              <button type="button" class="btn btn-secondary" onclick="App.promptMoreInfoAffiliation('${req.id}')">Request More Information</button>
            </div>
          </div>
        </section>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }

  function promptApproveAffiliation(reqId) {
    const req = IdentityData.getAffiliationRequestById(reqId);
    const prof = IdentityData.getProfessionalById(req.professionalId);
    openModal(
      "Confirm Affiliation Approval",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <p>Approve affiliation for <strong>${prof.fullName}</strong> (${prof.id}) at <strong>${req.requestedFacility}</strong> (${req.requestedDepartment})?</p>
        <p style="margin-top:6px;">Registration: <strong class="font-mono">${prof.regNumber}</strong> (Valid through ${prof.regExpiry})</p>
        <div class="form-group" style="margin-top:12px;">
          <label for="affEffectiveDate" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Effective Date</label>
          <input type="date" id="affEffectiveDate" class="form-control" value="${req.requestedStartDate}">
        </div>
        <div class="form-group" style="margin-top:10px;">
          <label for="affApproveNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Review Notes (Optional)</label>
          <input type="text" id="affApproveNotes" class="form-control" placeholder="Approval notes...">
        </div>
        <p style="margin-top:10px; font-size:11.5px; color:var(--text-muted);">Note: Approving affiliation does not grant clinical privileges or system access.</p>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="App.confirmApproveAffiliation('${reqId}')">Confirm Approval</button>
      `
    );
  }

  function confirmApproveAffiliation(reqId) {
    const dateEl = document.getElementById("affEffectiveDate");
    const notesEl = document.getElementById("affApproveNotes");
    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    const res = IdentityData.approveAffiliation(reqId, dateEl?.value, notesEl?.value.trim(), actor);
    closeModal();
    if (!res.ok) {
      const errBox = document.getElementById("affActionError");
      const errText = document.getElementById("affActionErrorText");
      if (errBox && errText) {
        errText.textContent = res.message;
        errBox.classList.remove("hidden");
      }
      return;
    }
    affiliationFilterState.activeTab = "Active Affiliations";
    affiliationFilterState.notice = "Affiliation approved and moved to Active Affiliations.";
    window.location.hash = "#affiliations";
  }

  function promptRejectAffiliation(reqId) {
    openModal(
      "Reject Affiliation Request",
      `
      <div style="font-size:13px; color:var(--text-secondary);">
        <div class="form-group" style="margin-bottom:12px;">
          <label for="affRejectReason" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Rejection Reason (Required)</label>
          <select id="affRejectReason" class="form-control">
            <option value="">Select reason...</option>
            <option value="Identity Not Verified">Identity Not Verified</option>
            <option value="Missing Documents">Missing Documents</option>
            <option value="Invalid Registration">Invalid Registration</option>
            <option value="Duplicate Affiliation">Duplicate Affiliation</option>
            <option value="Incorrect Information">Incorrect Information</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div class="form-group">
          <label for="affRejectNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Additional Notes</label>
          <textarea id="affRejectNotes" class="form-control" style="height:72px; padding:8px 10px;" placeholder="Enter additional details..."></textarea>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="App.confirmRejectAffiliation('${reqId}')">Confirm Rejection</button>
      `
    );
  }

  function confirmRejectAffiliation(reqId) {
    const reason = document.getElementById("affRejectReason")?.value || "";
    const notes = document.getElementById("affRejectNotes")?.value.trim() || "";
    if (!reason) return;
    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.rejectAffiliation(reqId, reason, notes, actor);
    closeModal();
    affiliationFilterState.activeTab = "History";
    affiliationFilterState.notice = "Affiliation request rejected and recorded in History.";
    window.location.hash = "#affiliations";
  }

  function promptMoreInfoAffiliation(reqId) {
    openModal(
      "Request More Information",
      `
      <div style="font-size:13px; color:var(--text-secondary);">
        <div class="form-group" style="margin-bottom:12px;">
          <label for="affMoreInfoReq" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Required Information (Required)</label>
          <input type="text" id="affMoreInfoReq" class="form-control" placeholder="e.g. Updated government photo ID">
        </div>
        <div class="form-group">
          <label for="affMoreInfoNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Notes</label>
          <textarea id="affMoreInfoNotes" class="form-control" style="height:72px; padding:8px 10px;" placeholder="Enter instructions for the submitter..."></textarea>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="App.confirmMoreInfoAffiliation('${reqId}')">Send Request</button>
      `
    );
  }

  function confirmMoreInfoAffiliation(reqId) {
    const reqInfo = document.getElementById("affMoreInfoReq")?.value.trim() || "";
    const notes = document.getElementById("affMoreInfoNotes")?.value.trim() || "";
    if (!reqInfo) return;
    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.requestMoreAffiliationInfo(reqId, reqInfo, notes, actor);
    closeModal();
    affiliationFilterState.activeTab = "Pending Requests";
    affiliationFilterState.notice = "More information requested (simulated notification recorded).";
    window.location.hash = "#affiliations";
  }

  function renderActiveAffiliationDetail(affId) {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const aff = IdentityData.getActiveAffiliationById(affId);
    const prof = aff ? IdentityData.getProfessionalById(aff.professionalId) : null;
    if (!aff || !prof) {
      main.innerHTML = renderEmptyState("Affiliation not found", "Return to Active Affiliations.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Active Affiliation Details</h1>
            <p>${aff.professionalName} (${aff.professionalId}) &bull; ${aff.facility}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setAffiliationTab('Active Affiliations'); window.location.hash='#affiliations';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Active Affiliations</span>
          </button>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="building"></i><span>Affiliation Summary</span></div>
            ${statusBadge(aff.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Professional ID</div><div class="info-kv-value font-mono">${aff.professionalId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Professional Name</div><div class="info-kv-value">${aff.professionalName}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Designation</div><div class="info-kv-value">${aff.designation}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Department</div><div class="info-kv-value">${aff.department}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Facility</div><div class="info-kv-value">${aff.facility}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Effective Date</div><div class="info-kv-value font-mono">${aff.effectiveDate}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Registration No.</div><div class="info-kv-value font-mono">${prof.regNumber}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Identity Status</div><div class="info-kv-value">${prof.identityVerificationStatus}</div></div>
            </div>
          </div>
        </section>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function renderTransferFacilityPage(affId) {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const aff = IdentityData.getActiveAffiliationById(affId);
    if (!aff) {
      main.innerHTML = renderEmptyState("Affiliation not found", "Return to Active Affiliations.");
      return;
    }

    const otherFacilities = IdentityData.approvedFacilities.filter((f) => f !== aff.facility);

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Transfer Facility</h1>
            <p>Request an inter-facility affiliation transfer for ${aff.professionalName}.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setAffiliationTab('Active Affiliations'); window.location.hash='#affiliations';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Active Affiliations</span>
          </button>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="building"></i><span>Current Affiliation</span></div>
            ${statusBadge(aff.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Professional Name</div><div class="info-kv-value">${aff.professionalName}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Professional ID</div><div class="info-kv-value font-mono">${aff.professionalId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Current Facility</div><div class="info-kv-value">${aff.facility}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Current Department</div><div class="info-kv-value">${aff.department}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Designation</div><div class="info-kv-value">${aff.designation}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Affiliation Date</div><div class="info-kv-value font-mono">${aff.effectiveDate}</div></div>
            </div>
          </div>
        </section>

        ${
          otherFacilities.length === 0
            ? `
          <div class="guard-banner" style="margin-top:0;">
            <i data-lucide="info"></i>
            <span>No destination facility is available. Only one approved facility (<strong>${IdentityData.approvedFacilities[0]}</strong>) is currently configured in Medora.</span>
          </div>
        `
            : `
          <section class="portal-card placeholder-panel">
            <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="arrow-right-left"></i><span>Transfer Details</span></div></div>
            <div class="portal-card-body">
              <div id="trfFormError" class="alert-box error hidden"><i data-lucide="alert-circle"></i><span id="trfFormErrorText"></span></div>
              <form id="transferFacilityForm" class="login-form">
                <div class="form-group">
                  <label for="trfDestFacility">Destination Facility</label>
                  <select id="trfDestFacility" class="form-control">
                    <option value="">Select destination facility...</option>
                    ${otherFacilities.map((f) => `<option value="${f}">${f}</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label for="trfDestDept">Destination Department</label>
                  <input type="text" id="trfDestDept" class="form-control" value="${escapeAttr(aff.department)}">
                </div>
                <div class="form-group">
                  <label for="trfEffectiveDate">Transfer Effective Date</label>
                  <input type="date" id="trfEffectiveDate" class="form-control" value="2026-12-28">
                </div>
                <div class="form-group">
                  <label for="trfReason">Transfer Reason</label>
                  <input type="text" id="trfReason" class="form-control" placeholder="Enter reason for facility transfer">
                </div>
                <div class="form-group">
                  <label for="trfNotes">Supporting Notes</label>
                  <textarea id="trfNotes" class="form-control" style="height:72px; padding:8px 10px;"></textarea>
                </div>
                <div class="auth-actions-row">
                  <button type="submit" class="btn btn-primary">Submit Transfer Request</button>
                  <button type="button" class="btn btn-secondary" onclick="App.setAffiliationTab('Active Affiliations'); window.location.hash='#affiliations';">Cancel</button>
                </div>
              </form>
            </div>
          </section>
        `
        }
      </div>
    `;

    const form = document.getElementById("transferFacilityForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const user = Auth.getSessionUser();
        const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
        const res = IdentityData.submitFacilityTransfer(
          affId,
          {
            destinationFacility: document.getElementById("trfDestFacility").value,
            destinationDepartment: document.getElementById("trfDestDept").value.trim(),
            effectiveDate: document.getElementById("trfEffectiveDate").value,
            reason: document.getElementById("trfReason").value.trim(),
            notes: document.getElementById("trfNotes").value.trim()
          },
          actor
        );
        if (!res.ok) {
          document.getElementById("trfFormErrorText").textContent = res.message;
          document.getElementById("trfFormError").classList.remove("hidden");
          return;
        }
        affiliationFilterState.activeTab = "Facility Transfers";
        affiliationFilterState.notice = "Facility transfer request submitted.";
        window.location.hash = "#affiliations";
      });
    }

    if (window.lucide) lucide.createIcons();
  }

  function renderTransferReviewPage(transferId) {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const trf = IdentityData.getTransferRequestById(transferId);
    if (!trf) {
      main.innerHTML = renderEmptyState("Transfer request not found", "Return to Facility Transfers.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Review Facility Transfer</h1>
            <p>Transfer ${trf.id} &bull; ${trf.professionalName}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setAffiliationTab('Facility Transfers'); window.location.hash='#affiliations';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Facility Transfers</span>
          </button>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="arrow-right-left"></i><span>Transfer Preview</span></div>
            ${statusBadge(trf.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Existing Affiliation</div><div class="info-kv-value">${trf.currentFacility} (${trf.currentDepartment})</div></div>
              <div class="info-kv-item"><div class="info-kv-label">New Affiliation</div><div class="info-kv-value">${trf.destinationFacility} (${trf.destinationDepartment})</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Effective Date</div><div class="info-kv-value font-mono">${trf.effectiveDate}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Transfer Reason</div><div class="info-kv-value">${trf.reason}</div></div>
            </div>
            <div id="trfReviewError" class="alert-box error hidden" style="margin-top:14px;"><i data-lucide="alert-circle"></i><span id="trfReviewErrorText"></span></div>
            <div class="form-group" style="margin-top:14px; max-width:300px;">
              <label for="trfMfaInput" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Fresh 6-Digit MFA Code (Demo: <code>482910</code>)</label>
              <input type="text" id="trfMfaInput" maxlength="6" class="form-control font-mono" placeholder="Enter 6-digit MFA code">
            </div>
            <div class="auth-actions-row">
              <button type="button" class="btn btn-primary" onclick="App.confirmTransferDecision('${trf.id}', 'Approve')">Approve Transfer</button>
              <button type="button" class="btn btn-secondary" onclick="App.confirmTransferDecision('${trf.id}', 'Reject')">Reject Transfer</button>
            </div>
          </div>
        </section>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function confirmTransferDecision(transferId, decision) {
    const mfa = document.getElementById("trfMfaInput")?.value.trim() || "";
    if (decision === "Approve" && mfa !== "482910") {
      document.getElementById("trfReviewErrorText").textContent = "Please enter a valid 6-digit MFA code (Demo: 482910).";
      document.getElementById("trfReviewError").classList.remove("hidden");
      return;
    }
    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.reviewTransferRequest(transferId, decision, "", actor);
    affiliationFilterState.activeTab = decision === "Approve" ? "Active Affiliations" : "History";
    affiliationFilterState.notice = `Transfer request ${decision === "Approve" ? "approved" : "rejected"}.`;
    window.location.hash = "#affiliations";
  }

  // =========================================================================
  // 3C. IDENTITY AUDIT LOG (IDS-P1-008) — READ-ONLY & APPEND-ONLY
  // =========================================================================
  function setAuditTab(tabName) {
    auditFilterState.activeTab = tabName;
    auditFilterState.page = 1;
    renderAuditLogPage();
  }

  function setAuditPage(pageNum) {
    auditFilterState.page = pageNum;
    renderAuditLogPage();
  }

  function openAuditDetail(activityId) {
    window.location.hash = `#audit-log/${activityId}`;
  }

  function renderAuditLogPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const allLogs = IdentityData.getAuditLog();
    const tab = auditFilterState.activeTab;
    const q = auditFilterState.search.trim().toLowerCase();

    const uniqueTypes = Array.from(new Set(allLogs.map((e) => e.activityType))).sort();
    const uniqueOperators = Array.from(new Set(allLogs.map((e) => e.performedBy))).sort();

    const filtered = allLogs.filter((e) => {
      if (tab === "Identity Changes") {
        if (!e.changes || !e.changes.length) return false;
      } else if (tab !== "All Activities" && e.category !== tab) {
        return false;
      }

      if (auditFilterState.activityType !== "All" && e.activityType !== auditFilterState.activityType) return false;
      if (auditFilterState.performedBy !== "All" && e.performedBy !== auditFilterState.performedBy) return false;
      if (auditFilterState.result !== "All" && e.result !== auditFilterState.result) return false;

      const entryDate = e.dateTime.slice(0, 10);
      if (auditFilterState.dateFrom && entryDate < auditFilterState.dateFrom) return false;
      if (auditFilterState.dateTo && entryDate > auditFilterState.dateTo) return false;

      if (q) {
        const hay = `${e.activityId} ${e.targetId} ${e.targetName} ${e.activityType} ${e.performedBy} ${e.requestRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (auditFilterState.page > totalPages) auditFilterState.page = totalPages;
    const startIdx = (auditFilterState.page - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);

    const tabs = [
      { key: "All Activities", count: allLogs.length },
      { key: "Verification History", count: allLogs.filter((e) => e.category === "Verification History").length },
      { key: "Duplicate & Merge History", count: allLogs.filter((e) => e.category === "Duplicate & Merge History").length },
      { key: "Recovery History", count: allLogs.filter((e) => e.category === "Recovery History").length },
      { key: "Identity Changes", count: allLogs.filter((e) => e.changes && e.changes.length > 0).length },
      { key: "Affiliation History", count: allLogs.filter((e) => e.category === "Affiliation History").length }
    ];

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Reports &amp; Audit</h1>
            <p>Generate read-only identity reports and review the immutable Identity Audit Log.</p>
          </div>
          <a href="#dashboard" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Dashboard</span>
          </a>
        </div>

        <div class="portal-tabs no-print" role="tablist" style="border:1px solid var(--border-color); border-radius:var(--border-radius); padding:6px 14px 0;">
          <button type="button" class="portal-tab-btn ${auditFilterState.mainTab === "Reports" ? "active" : ""}" onclick="App.setReportsAuditMainTab('Reports')">
            Reports
          </button>
          <button type="button" class="portal-tab-btn ${auditFilterState.mainTab === "Audit Log" ? "active" : ""}" onclick="App.setReportsAuditMainTab('Audit Log')">
            Audit Log <span class="tab-count-pill">${allLogs.length}</span>
          </button>
        </div>

        ${
          auditFilterState.mainTab === "Reports"
            ? renderIdentityReportsSection()
            : `
        <section class="portal-card">
          <div class="portal-tabs" role="tablist">
            ${tabs
              .map(
                (t) => `
              <button type="button" class="portal-tab-btn ${tab === t.key ? "active" : ""}" onclick="App.setAuditTab('${t.key}')">
                ${t.key} <span class="tab-count-pill">${t.count}</span>
              </button>
            `
              )
              .join("")}
          </div>

          <div class="filter-toolbar">
            <div class="filter-search-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="auditSearchInput" class="form-control" placeholder="Search by Patient ID, Professional ID, Activity ID, or Name..." value="${escapeAttr(auditFilterState.search)}">
            </div>

            <select id="auditTypeFilter" class="filter-select" aria-label="Filter by activity type">
              <option value="All" ${auditFilterState.activityType === "All" ? "selected" : ""}>All Activity Types</option>
              ${uniqueTypes.map((t) => `<option value="${escapeAttr(t)}" ${auditFilterState.activityType === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>

            <select id="auditActorFilter" class="filter-select" aria-label="Filter by operator">
              <option value="All" ${auditFilterState.performedBy === "All" ? "selected" : ""}>All Operators</option>
              ${uniqueOperators.map((op) => `<option value="${escapeAttr(op)}" ${auditFilterState.performedBy === op ? "selected" : ""}>${op}</option>`).join("")}
            </select>

            <input type="date" id="auditDateFrom" class="filter-date" aria-label="From date" title="From date" value="${escapeAttr(auditFilterState.dateFrom)}">
            <input type="date" id="auditDateTo" class="filter-date" aria-label="To date" title="To date" value="${escapeAttr(auditFilterState.dateTo)}">

            <select id="auditResultFilter" class="filter-select" aria-label="Filter by result">
              <option value="All" ${auditFilterState.result === "All" ? "selected" : ""}>All Results</option>
              <option value="Successful" ${auditFilterState.result === "Successful" ? "selected" : ""}>Successful</option>
              <option value="Failed" ${auditFilterState.result === "Failed" ? "selected" : ""}>Failed</option>
            </select>

            <button type="button" id="auditClearFiltersBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
          </div>

          <div class="portal-card-body p-0">
            ${
              pageRows.length
                ? `
              <div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Activity ID</th>
                      <th>Date &amp; Time</th>
                      <th>Activity</th>
                      <th>Patient / Professional ID</th>
                      <th>Name</th>
                      <th>Performed By</th>
                      <th>Previous Status</th>
                      <th>Updated Status</th>
                      <th>Result</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pageRows
                      .map(
                        (e) => `
                      <tr>
                        <td class="font-mono">${e.activityId}</td>
                        <td class="font-mono">${e.dateTime}</td>
                        <td><strong>${e.activityType}</strong></td>
                        <td class="font-mono">${e.targetId}</td>
                        <td>${e.targetName}</td>
                        <td>${e.performedBy}</td>
                        <td>${e.previousStatus !== "—" ? statusBadge(e.previousStatus) : "—"}</td>
                        <td>${e.updatedStatus !== "—" ? statusBadge(e.updatedStatus) : "—"}</td>
                        <td><span class="status-pill ${e.result === "Successful" ? "status-verified" : "status-mismatch"}">${e.result}</span></td>
                        <td>
                          <button type="button" class="btn btn-secondary btn-sm" onclick="App.openAuditDetail('${e.activityId}')">
                            View Details
                          </button>
                        </td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
                : renderEmptyState("No matching audit records", "No identity activities match your current search or filters.")
            }
          </div>

          <div class="portal-card-footer">
            <span style="font-size:12px; color:var(--text-secondary);">
              Showing ${filtered.length ? startIdx + 1 : 0}&ndash;${Math.min(startIdx + pageSize, filtered.length)} of ${filtered.length} record(s)
            </span>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" class="btn btn-secondary btn-sm" ${auditFilterState.page <= 1 ? "disabled" : ""} onclick="App.setAuditPage(${auditFilterState.page - 1})">Previous</button>
              <span style="font-size:12px; color:var(--text-secondary);">Page ${auditFilterState.page} of ${totalPages}</span>
              <button type="button" class="btn btn-secondary btn-sm" ${auditFilterState.page >= totalPages ? "disabled" : ""} onclick="App.setAuditPage(${auditFilterState.page + 1})">Next</button>
            </div>
          </div>
        </section>
        `
        }
      </div>
    `;

    const sEl = document.getElementById("auditSearchInput");
    const tEl = document.getElementById("auditTypeFilter");
    const aEl = document.getElementById("auditActorFilter");
    const dfEl = document.getElementById("auditDateFrom");
    const dtEl = document.getElementById("auditDateTo");
    const rEl = document.getElementById("auditResultFilter");
    const clrEl = document.getElementById("auditClearFiltersBtn");

    if (sEl) {
      sEl.addEventListener("input", (e) => {
        auditFilterState.search = e.target.value;
        auditFilterState.page = 1;
        const pos = e.target.selectionStart;
        renderAuditLogPage();
        const next = document.getElementById("auditSearchInput");
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }
    if (tEl) tEl.addEventListener("change", (e) => { auditFilterState.activityType = e.target.value; auditFilterState.page = 1; renderAuditLogPage(); });
    if (aEl) aEl.addEventListener("change", (e) => { auditFilterState.performedBy = e.target.value; auditFilterState.page = 1; renderAuditLogPage(); });
    if (dfEl) dfEl.addEventListener("change", (e) => { auditFilterState.dateFrom = e.target.value; auditFilterState.page = 1; renderAuditLogPage(); });
    if (dtEl) dtEl.addEventListener("change", (e) => { auditFilterState.dateTo = e.target.value; auditFilterState.page = 1; renderAuditLogPage(); });
    if (rEl) rEl.addEventListener("change", (e) => { auditFilterState.result = e.target.value; auditFilterState.page = 1; renderAuditLogPage(); });
    if (clrEl) {
      clrEl.addEventListener("click", () => {
        auditFilterState.search = "";
        auditFilterState.activityType = "All";
        auditFilterState.performedBy = "All";
        auditFilterState.dateFrom = "";
        auditFilterState.dateTo = "";
        auditFilterState.result = "All";
        auditFilterState.page = 1;
        renderAuditLogPage();
      });
    }

    const repSearchEl = document.getElementById("repSearchInput");
    if (repSearchEl) {
      repSearchEl.addEventListener("input", (e) => {
        reportState.search = e.target.value;
        reportState.page = 1;
        const pos = e.target.selectionStart;
        renderAuditLogPage();
        const next = document.getElementById("repSearchInput");
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    if (window.lucide) lucide.createIcons();
  }

  // =========================================================================
  // 3D. IDENTITY REPORTS (IDS-P1-009) — STRICTLY READ-ONLY
  // =========================================================================
  function setReportsAuditMainTab(tabName) {
    auditFilterState.mainTab = tabName;
    renderAuditLogPage();
  }

  function getReportStatusOptions(reportType) {
    if (reportType === "Duplicate Report") {
      return ["Pending Review", "Confirmed Duplicate", "Not a Duplicate", "Merged"];
    }
    if (reportType === "Merge Report") {
      return ["Pending", "Completed", "Failed", "Reversed"];
    }
    if (reportType === "Verification Report") {
      return ["Pending Verification", "Verified", "Information Mismatch", "More Information Required"];
    }
    return ["Pending Verification", "Verified", "Information Mismatch", "More Information Required"];
  }

  function buildReportData(reportType) {
    const q = reportState.search.trim().toLowerCase();
    const df = reportState.dateFrom;
    const dt = reportState.dateTo;
    const st = reportState.status;

    let columns = [];
    let rows = [];

    if (reportType === "Duplicate Report") {
      columns = ["Patient ID", "Patient Name", "Matching Patient ID", "Match Score", "Match Reason", "Detected Date", "Reviewed By", "Review Date", "Status"];
      rows = IdentityData.duplicateCandidates.map((c) => {
        const pA = IdentityData.getPatientById(c.patientAId);
        const pB = IdentityData.getPatientById(c.patientBId);
        const isMerged = pA?.recordStatus === "Merged" || pB?.recordStatus === "Merged";
        const effectiveStatus = isMerged ? "Merged" : c.status;
        return {
          date: c.detectedDate,
          status: effectiveStatus,
          cells: [
            c.patientAId,
            pA ? pA.fullName : c.patientAId,
            c.patientBId,
            `${c.score}% (${c.matchLevel})`,
            c.matchReason,
            c.detectedDate,
            c.reviewedBy || "—",
            c.reviewedDate || "—",
            effectiveStatus
          ]
        };
      });
    } else if (reportType === "Merge Report") {
      columns = ["Merge Reference ID", "Patient Name", "Master Patient ID", "Merged Patient ID", "Linked Records", "Merged By", "Merge Date", "Merge Reason", "Status"];
      const histRows = IdentityData.mergeHistory.map((m) => {
        const linkedCount = m.linkedAfter ? Object.values(m.linkedAfter).reduce((a, b) => a + b, 0) : 0;
        const rec = IdentityData.recoveryRequests.find((r) => r.mergeRefId === m.mergeRefId);
        const reasonWithRec = rec ? `${m.mergeReason} (Recovery: ${rec.id} - ${rec.status})` : m.mergeReason;
        return {
          date: m.dateTime.slice(0, 10),
          status: m.status,
          cells: [m.mergeRefId, m.patientName, m.masterId, m.mergedId, String(linkedCount), m.mergedBy, m.dateTime, reasonWithRec, m.status]
        };
      });
      const pendingRows = IdentityData.mergeRequests
        .filter((r) => r.status === "Pending Merge")
        .map((r) => {
          const pA = IdentityData.getPatientById(r.patientAId);
          const pB = IdentityData.getPatientById(r.patientBId);
          const linkedCount = IdentityData.getTotalLinkedCount(pA) + IdentityData.getTotalLinkedCount(pB);
          return {
            date: r.requestDate,
            status: "Pending",
            cells: [r.id, pA ? pA.fullName : r.patientAId, r.patientAId, r.patientBId, String(linkedCount), r.requestedBy, r.requestDate, r.reason, "Pending"]
          };
        });
      rows = [...histRows, ...pendingRows];
    } else if (reportType === "Verification Report") {
      columns = ["Patient ID", "Patient Name", "Verification Type", "Verification Date", "Verified By", "National ID Status", "Identity Status", "Remarks"];
      rows = IdentityData.patients.map((p) => {
        const lastHist = p.verificationHistory && p.verificationHistory[0];
        return {
          date: p.lastVerifiedDate ? p.lastVerifiedDate.slice(0, 10) : p.requestedDate,
          status: p.identityStatus,
          cells: [
            p.id,
            p.fullName,
            `${p.nationalIdType} (${p.nationalIdMasked})`,
            p.lastVerifiedDate || p.requestedDate,
            p.lastVerifiedBy || (lastHist ? lastHist.verifiedBy : "—"),
            p.simulatedNidResult,
            p.identityStatus,
            lastHist ? lastHist.notes : p.verificationReason
          ]
        };
      });
    } else {
      columns = ["Patient ID", "Patient Name", "Identity Issue", "Missing / Conflicting Field", "Priority", "Last Updated", "Identity Status", "Profile Completeness"];
      IdentityData.patients.forEach((p) => {
        const comp = IdentityData.getProfileCompleteness(p);
        const missing = [];
        if (!p.email) missing.push("Email Address");
        if (!p.nationalIdRaw) missing.push("National ID");
        if (!p.mobile) missing.push("Mobile Number");
        if (!p.address) missing.push("Residential Address");

        const issues = [];
        if (missing.length) issues.push({ issue: "Missing / Incomplete Information", field: missing.join(", "), priority: "Medium" });
        if (p.identityStatus !== "Verified") issues.push({ issue: "Unverified / Pending Identity", field: p.verificationReason || "Identity Status", priority: p.priority || "High" });
        if (p.supportingInfo && p.dob !== p.supportingInfo.dob) issues.push({ issue: "Conflicting Demographic Information", field: "Date of Birth", priority: "High" });

        const dupMatch = IdentityData.duplicateCandidates.find((c) => c.status !== "Not a Duplicate" && (c.patientAId === p.id || c.patientBId === p.id));
        if (dupMatch) issues.push({ issue: "Potential Duplicate Record", field: dupMatch.matchReason, priority: "High" });

        if (issues.length) {
          issues.forEach((iss) => {
            rows.push({
              date: p.lastVerifiedDate ? p.lastVerifiedDate.slice(0, 10) : p.registrationDate,
              status: p.identityStatus,
              cells: [p.id, p.fullName, iss.issue, iss.field, iss.priority, p.lastVerifiedDate || p.registrationDate, p.identityStatus, `${comp}%`]
            });
          });
        }
      });
    }

    const filtered = rows.filter((r) => {
      if (st !== "All" && r.status !== st) return false;
      if (df && r.date < df) return false;
      if (dt && r.date > dt) return false;
      if (q && !r.cells.join(" ").toLowerCase().includes(q)) return false;
      return true;
    });

    return { columns, rows: filtered };
  }

  function renderIdentityReportsSection() {
    const statusOpts = getReportStatusOptions(reportState.reportType);
    const { columns, rows } = reportState.generated ? buildReportData(reportState.reportType) : { columns: [], rows: [] };
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (reportState.page > totalPages) reportState.page = totalPages;
    const startIdx = (reportState.page - 1) * pageSize;
    const pageRows = rows.slice(startIdx, startIdx + pageSize);
    const user = Auth.getSessionUser();
    const dateRangeLabel =
      reportState.dateFrom || reportState.dateTo
        ? `${reportState.dateFrom || "Start"} to ${reportState.dateTo || "Present"}`
        : reportState.datePreset;

    return `
      ${
        reportState.notice
          ? `<div class="alert-box success no-print" style="margin-bottom:0;"><i data-lucide="info"></i><span>${reportState.notice}</span></div>`
          : ""
      }

      <section class="portal-card">
        <div class="filter-toolbar">
          <select id="repTypeSelect" class="filter-select" aria-label="Report Type" onchange="App.onReportTypeChange(this.value)">
            <option value="Duplicate Report" ${reportState.reportType === "Duplicate Report" ? "selected" : ""}>Duplicate Report</option>
            <option value="Merge Report" ${reportState.reportType === "Merge Report" ? "selected" : ""}>Merge Report</option>
            <option value="Verification Report" ${reportState.reportType === "Verification Report" ? "selected" : ""}>Verification Report</option>
            <option value="Identity Quality Report" ${reportState.reportType === "Identity Quality Report" ? "selected" : ""}>Identity Quality Report</option>
          </select>

          <select id="repPresetSelect" class="filter-select" aria-label="Quick Date Range" onchange="App.onReportPresetChange(this.value)">
            <option value="Today" ${reportState.datePreset === "Today" ? "selected" : ""}>Today</option>
            <option value="Last 7 Days" ${reportState.datePreset === "Last 7 Days" ? "selected" : ""}>Last 7 Days</option>
            <option value="Last 30 Days" ${reportState.datePreset === "Last 30 Days" ? "selected" : ""}>Last 30 Days</option>
            <option value="This Month" ${reportState.datePreset === "This Month" ? "selected" : ""}>This Month</option>
            <option value="Custom Date Range" ${reportState.datePreset === "Custom Date Range" ? "selected" : ""}>Custom Date Range</option>
          </select>

          <input type="date" id="repDateFrom" class="filter-date" aria-label="From Date" value="${escapeAttr(reportState.dateFrom)}" onchange="App.setReportDate('from', this.value)">
          <input type="date" id="repDateTo" class="filter-date" aria-label="To Date" value="${escapeAttr(reportState.dateTo)}" onchange="App.setReportDate('to', this.value)">

          <select id="repStatusFilter" class="filter-select" aria-label="Status Filter" onchange="App.setReportStatus(this.value)">
            <option value="All" ${reportState.status === "All" ? "selected" : ""}>All Statuses</option>
            ${statusOpts.map((s) => `<option value="${s}" ${reportState.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>

          <div class="filter-search-wrap">
            <i data-lucide="search"></i>
            <input type="text" id="repSearchInput" class="form-control" placeholder="Search report records..." value="${escapeAttr(reportState.search)}">
          </div>

          <button type="button" class="btn btn-primary btn-sm" onclick="App.generateIdentityReport()">Generate Report</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.clearReportFilters()">Clear Filters</button>
        </div>

        ${
          reportState.generated
            ? `
          <div class="report-print-header">
            <div class="report-print-brand">
              <div class="medora-logo-mark">m</div>
              <div>
                <div style="font-size:14px; font-weight:700; color:var(--text-primary);">Medora Hospital &mdash; ${reportState.reportType}</div>
                <div style="font-size:11.5px; color:var(--text-secondary);">Date Range: ${dateRangeLabel} &bull; Total Matching Records: <strong>${rows.length}</strong></div>
              </div>
            </div>
            <div class="report-meta-right">
              <div>Generated By: <strong>${user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)"}</strong></div>
              <div>Generated At: <span class="font-mono">${reportState.generatedAt}</span></div>
            </div>
          </div>

          <div class="filter-toolbar no-print" style="justify-content:flex-end; background:#FFFFFF;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.exportReportPdfNotice()">Download PDF</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.exportReportExcel()">Download Excel</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.printIdentityReport()">Print Report</button>
          </div>

          <div class="portal-card-body p-0">
            ${
              pageRows.length
                ? `
              <div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>${columns.map((c) => `<th>${c}</th>`).join("")}</tr>
                  </thead>
                  <tbody>
                    ${pageRows
                      .map(
                        (r) => `
                      <tr>${r.cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
                : renderEmptyState("No matching records found", "No records match the selected report filters.")
            }
          </div>

          <div class="portal-card-footer">
            <span style="font-size:12px; color:var(--text-secondary);">
              Showing ${rows.length ? startIdx + 1 : 0}&ndash;${Math.min(startIdx + pageSize, rows.length)} of ${rows.length} record(s)
            </span>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" class="btn btn-secondary btn-sm" ${reportState.page <= 1 ? "disabled" : ""} onclick="App.setReportPage(${reportState.page - 1})">Previous</button>
              <span style="font-size:12px; color:var(--text-secondary);">Page ${reportState.page} of ${totalPages}</span>
              <button type="button" class="btn btn-secondary btn-sm" ${reportState.page >= totalPages ? "disabled" : ""} onclick="App.setReportPage(${reportState.page + 1})">Next</button>
            </div>
          </div>
        `
            : renderEmptyState("Select a report type and click Generate Report", "All reports are generated directly from existing identity management records.")
        }
      </section>
    `;
  }

  function onReportTypeChange(val) {
    reportState.reportType = val;
    reportState.status = "All";
    reportState.page = 1;
    reportState.notice = "";
    renderAuditLogPage();
  }

  function onReportPresetChange(val) {
    reportState.datePreset = val;
    const today = "2026-12-15";
    if (val === "Today") {
      reportState.dateFrom = today;
      reportState.dateTo = today;
    } else if (val === "Last 7 Days") {
      reportState.dateFrom = "2026-12-08";
      reportState.dateTo = today;
    } else if (val === "Last 30 Days") {
      reportState.dateFrom = "2026-11-15";
      reportState.dateTo = today;
    } else if (val === "This Month") {
      reportState.dateFrom = "2026-12-01";
      reportState.dateTo = today;
    }
    reportState.page = 1;
    renderAuditLogPage();
  }

  function setReportDate(which, val) {
    reportState.datePreset = "Custom Date Range";
    if (which === "from") reportState.dateFrom = val;
    else reportState.dateTo = val;
    reportState.page = 1;
    renderAuditLogPage();
  }

  function setReportStatus(val) {
    reportState.status = val;
    reportState.page = 1;
    renderAuditLogPage();
  }

  function setReportPage(p) {
    reportState.page = p;
    renderAuditLogPage();
  }

  function clearReportFilters() {
    reportState.datePreset = "Last 30 Days";
    reportState.dateFrom = "";
    reportState.dateTo = "";
    reportState.status = "All";
    reportState.search = "";
    reportState.page = 1;
    reportState.notice = "";
    renderAuditLogPage();
  }

  function generateIdentityReport() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    reportState.generated = true;
    reportState.generatedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    reportState.page = 1;
    reportState.notice = "";

    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.appendAuditEntry({
      category: "Identity Changes",
      activityType: "Report Generated",
      targetId: "RPT",
      targetName: reportState.reportType,
      performedBy: actor,
      result: "Successful",
      reason: `Generated ${reportState.reportType} (Status: ${reportState.status})`
    });

    renderAuditLogPage();
  }

  function exportReportExcel() {
    const { columns, rows } = buildReportData(reportState.reportType);
    const escXml = (v) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const headerCells = columns.map((c) => `<Cell><Data ss:Type="String">${escXml(c)}</Data></Cell>`).join("");
    const dataRows = rows
      .map(
        (r) =>
          `<Row>${r.cells.map((cell) => `<Cell><Data ss:Type="String">${escXml(cell)}</Data></Cell>`).join("")}</Row>`
      )
      .join("");

    const xml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Report">
    <Table>
      <Row>${headerCells}</Row>
      ${dataRows}
    </Table>
  </Worksheet>
</Workbook>`;

    const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportState.reportType.toLowerCase().replace(/\s+/g, "-")}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.appendAuditEntry({
      category: "Identity Changes",
      activityType: "Report Exported (Excel)",
      targetId: "RPT",
      targetName: reportState.reportType,
      performedBy: actor,
      result: "Successful",
      reason: `Exported ${rows.length} row(s) to Excel`
    });
  }

  function exportReportPdfNotice() {
    reportState.notice = "Direct PDF binary download requires a PDF library not installed in this prototype. Use Print Report and select 'Save as PDF'.";
    renderAuditLogPage();
  }

  function printIdentityReport() {
    const user = Auth.getSessionUser();
    const actor = user ? `${user.name} (${user.employeeId})` : "Alex Morgan (IDS-2048)";
    IdentityData.appendAuditEntry({
      category: "Identity Changes",
      activityType: "Report Printed",
      targetId: "RPT",
      targetName: reportState.reportType,
      performedBy: actor,
      result: "Successful",
      reason: `Printed ${reportState.reportType}`
    });
    window.print();
  }

  function renderAuditLogDetail(activityId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const entry = IdentityData.getAuditEntryById(activityId);
    if (!entry) {
      main.innerHTML = renderEmptyState("Audit record not found", "Return to Audit Log to select an activity.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Audit Activity Details</h1>
            <p>Read-only audit record ${entry.activityId}. Audit entries are immutable and cannot be edited or deleted.</p>
          </div>
          <a href="#audit-log" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Audit Log</span>
          </a>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-clock"></i>
              <span>${entry.activityId} &bull; ${entry.activityType}</span>
            </div>
            <span class="status-pill ${entry.result === "Successful" ? "status-verified" : "status-mismatch"}">${entry.result}</span>
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Activity ID</div><div class="info-kv-value font-mono">${entry.activityId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Activity Type</div><div class="info-kv-value">${entry.activityType}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Date and Time</div><div class="info-kv-value font-mono">${entry.dateTime}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Performed By</div><div class="info-kv-value">${entry.performedBy}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Operator ID</div><div class="info-kv-value font-mono">${entry.operatorId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Operator Role</div><div class="info-kv-value">${entry.operatorRole}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Patient / Professional ID</div><div class="info-kv-value font-mono">${entry.targetId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Related Request Ref</div><div class="info-kv-value font-mono">${entry.requestRef}</div></div>
            </div>

            <div style="margin-top:14px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Reason / Notes:</strong> ${entry.reason}
              ${
                entry.authorizationDetails
                  ? `<br><strong style="color:var(--text-primary);">Authorization Details:</strong> ${entry.authorizationDetails}`
                  : ""
              }
            </div>
          </div>
        </section>

        ${
          entry.changes && entry.changes.length
            ? `
          <section class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="git-compare"></i>
                <span>Before and After Changes</span>
              </div>
            </div>
            <div class="portal-card-body p-0">
              <div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Previous Value</th>
                      <th>Updated Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${entry.changes
                      .map(
                        (c) => `
                      <tr>
                        <td><strong>${c.field}</strong></td>
                        <td>${c.previous || "—"}</td>
                        <td><strong>${c.updated || "—"}</strong></td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        `
            : ""
        }

        ${
          entry.linkedRecordSummary
            ? `
          <section class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="layers"></i>
                <span>Linked Record Counts Summary</span>
              </div>
            </div>
            <div class="portal-card-body">
              <pre class="font-mono" style="font-size:12px; color:var(--text-secondary); white-space:pre-wrap;">${JSON.stringify(entry.linkedRecordSummary, null, 2)}</pre>
            </div>
          </section>
        `
            : ""
        }
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }

  // =========================================================================
  // 3E. EXCEPTIONAL IDENTITY ACCESS (IDS-P1-010)
  // =========================================================================
  function stopAccessCountdown() {
    if (accessTimerId) {
      clearInterval(accessTimerId);
      accessTimerId = null;
    }
  }

  function formatRemainingMs(ms) {
    if (ms <= 0) return "00:00";
    const totalSec = Math.ceil(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function setAccessTab(tabName) {
    accessFilterState.activeTab = tabName;
    accessFilterState.notice = "";
    renderAccessRequestsPage();
  }

  function toggleDemoApproverMode() {
    IdentityData.setDemoApproverMode(!IdentityData.isDemoApproverMode());
    accessFilterState.notice = "";
    renderAccessRequestsPage();
  }

  function openRequestAccessForm() {
    window.location.hash = "#access-requests/new";
  }

  function openAccessApprovalReview(reqId) {
    window.location.hash = `#access-requests/review/${reqId}`;
  }

  function openRestrictedRecordView(reqId) {
    window.location.hash = `#access-requests/view/${reqId}`;
  }

  function openAccessHistoryDetail(reqId) {
    window.location.hash = `#access-requests/detail/${reqId}`;
  }

  function renderAccessRequestsPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    IdentityData.expireElapsedAccess();
    const op = IdentityData.getActiveOperator();
    const allReqs = IdentityData.accessRequests;

    const myReqs = allReqs.filter((r) => r.requesterId === op.id);
    const pendingReqs = allReqs.filter((r) => r.status === "Pending Approval");
    const activeReqs = allReqs.filter((r) => r.status === "Active" && (op.isApprover || r.requesterId === op.id));
    const historyReqs = allReqs.filter((r) => ["Expired", "Revoked", "Rejected", "Cancelled"].includes(r.status));

    const tab = accessFilterState.activeTab;
    const q = accessFilterState.search.trim().toLowerCase();

    let bodyHtml = "";
    if (tab === "My Requests") {
      const filtered = myReqs.filter((r) => {
        if (accessFilterState.status !== "All" && r.status !== accessFilterState.status) return false;
        if (q && !`${r.id} ${r.targetId} ${r.targetName} ${r.accessReason}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Patient / Professional ID</th>
                  <th>Access Reason</th>
                  <th>Requested Duration</th>
                  <th>Requested Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (r) => `
                  <tr>
                    <td class="font-mono">${r.id}</td>
                    <td class="font-mono"><strong>${r.targetId}</strong> &bull; ${r.targetName}</td>
                    <td>${r.accessReason}</td>
                    <td class="font-mono">${r.requestedDurationMin} min</td>
                    <td class="font-mono">${r.requestedDate}</td>
                    <td>${statusBadge(r.status)}</td>
                    <td>
                      <div class="table-actions-inline">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="App.openAccessHistoryDetail('${r.id}')">View Details</button>
                        ${r.status === "Pending Approval" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.cancelAccessReq('${r.id}')">Cancel Request</button>` : ""}
                        ${r.status === "Active" ? `<button type="button" class="btn btn-primary btn-sm" onclick="App.openRestrictedRecordView('${r.id}')">Open Record</button>` : ""}
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState("No access requests", "You have not submitted any temporary access requests matching your filters.");
    } else if (tab === "Pending Approval") {
      if (!op.isApprover) {
        bodyHtml = renderEmptyState(
          "Privacy & Compliance Approver Required",
          "Switch to the simulated Privacy & Compliance Approver account above to review pending access requests."
        );
      } else {
        const filtered = pendingReqs.filter((r) => {
          if (q && !`${r.id} ${r.requestedBy} ${r.targetId} ${r.accessReason}`.toLowerCase().includes(q)) return false;
          return true;
        });
        bodyHtml = filtered.length
          ? `
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Requested By</th>
                    <th>User Role</th>
                    <th>Requested Record</th>
                    <th>Access Reason</th>
                    <th>Requested Duration</th>
                    <th>Request Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (r) => `
                    <tr>
                      <td class="font-mono">${r.id}</td>
                      <td>${r.requestedBy}</td>
                      <td>${r.requesterRole}</td>
                      <td>${r.restrictedRecord}</td>
                      <td>${r.accessReason}</td>
                      <td class="font-mono">${r.requestedDurationMin} min</td>
                      <td class="font-mono">${r.requestedDate}</td>
                      <td>
                        <button type="button" class="btn btn-primary btn-sm" onclick="App.openAccessApprovalReview('${r.id}')">Review</button>
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `
          : renderEmptyState("No pending approvals", "There are no temporary access requests awaiting approval.");
      }
    } else if (tab === "Active Access") {
      const filtered = activeReqs.filter((r) => {
        if (q && !`${r.accessId} ${r.requestedBy} ${r.targetId} ${r.restrictedRecord}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Access ID</th>
                  <th>Authorized User</th>
                  <th>Restricted Record</th>
                  <th>Approved Information</th>
                  <th>Approved By</th>
                  <th>Start Time</th>
                  <th>Expiry Time</th>
                  <th>Time Remaining</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map((r) => {
                    const rem = formatRemainingMs((r.expiresAtMs || 0) - Date.now());
                    return `
                      <tr>
                        <td class="font-mono">${r.accessId}</td>
                        <td>${r.requestedBy}</td>
                        <td>${r.restrictedRecord}</td>
                        <td>${r.approvedInfo.join(", ")}</td>
                        <td>${r.approvedBy}</td>
                        <td class="font-mono">${r.startTime}</td>
                        <td class="font-mono">${r.expiryTime}</td>
                        <td class="font-mono"><strong class="access-countdown" data-expires-ms="${r.expiresAtMs}">${rem}</strong></td>
                        <td>${statusBadge(r.status)}</td>
                        <td>
                          <div class="table-actions-inline">
                            ${r.requesterId === op.id ? `<button type="button" class="btn btn-primary btn-sm" onclick="App.openRestrictedRecordView('${r.id}')">Open Record</button>` : ""}
                            ${r.requesterId === op.id ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.endAccessEarly('${r.id}')">End My Access</button>` : ""}
                            ${op.isApprover ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.promptRevokeAccess('${r.id}')">Revoke Access</button>` : ""}
                            <button type="button" class="btn btn-secondary btn-sm" onclick="App.openAccessHistoryDetail('${r.id}')">View Details</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState("No active temporary access", "Approved temporary access permissions will appear here with a live countdown.");
    } else {
      const filtered = historyReqs.filter((r) => {
        if (accessFilterState.status !== "All" && r.status !== accessFilterState.status) return false;
        if (accessFilterState.date && r.requestedDate !== accessFilterState.date) return false;
        if (q && !`${r.id} ${r.accessId || ""} ${r.requestedBy} ${r.targetId} ${r.accessReason}`.toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = filtered.length
        ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Access Reference ID</th>
                  <th>Requested By</th>
                  <th>Patient / Professional ID</th>
                  <th>Access Reason</th>
                  <th>Approved By</th>
                  <th>Approved Information</th>
                  <th>Access Start</th>
                  <th>Access Expiry</th>
                  <th>Actual End Time</th>
                  <th>Final Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (r) => `
                  <tr>
                    <td class="font-mono">${r.accessId || r.id}</td>
                    <td>${r.requestedBy}</td>
                    <td class="font-mono">${r.targetId}</td>
                    <td>${r.accessReason}</td>
                    <td>${r.approvedBy || "—"}</td>
                    <td>${r.approvedInfo.length ? r.approvedInfo.join(", ") : "—"}</td>
                    <td class="font-mono">${r.startTime || "—"}</td>
                    <td class="font-mono">${r.expiryTime || "—"}</td>
                    <td class="font-mono">${r.actualEndTime || "—"}</td>
                    <td>${statusBadge(r.status)}</td>
                    <td>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="App.openAccessHistoryDetail('${r.id}')">View Details</button>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : renderEmptyState("No access history", "Completed, expired, revoked, or rejected access requests will appear here.");
    }

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom:0; flex-wrap:wrap; gap:10px;">
          <div>
            <h1>Exceptional Identity Access</h1>
            <p>Request and manage time-limited, authorized access to restricted identity records.</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.toggleDemoApproverMode()">
              <i data-lucide="shield"></i>
              <span>Active Role: ${op.isApprover ? "Compliance Approver (CMP-1009)" : "Identity Steward (IDS-2048)"} &bull; Switch</span>
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.openRequestAccessForm()">
              <i data-lucide="plus"></i>
              <span>Request Access</span>
            </button>
            <a href="#dashboard" class="btn btn-secondary btn-sm">
              <i data-lucide="arrow-left"></i>
              <span>Back to Dashboard</span>
            </a>
          </div>
        </div>

        ${
          accessFilterState.notice
            ? `<div class="alert-box ${accessFilterState.noticeType === "error" ? "error" : "success"}" style="margin-bottom:0;"><i data-lucide="info"></i><span>${accessFilterState.notice}</span></div>`
            : ""
        }

        <section class="portal-card">
          <div class="portal-tabs" role="tablist">
            <button type="button" class="portal-tab-btn ${tab === "My Requests" ? "active" : ""}" onclick="App.setAccessTab('My Requests')">
              My Requests <span class="tab-count-pill">${myReqs.length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Pending Approval" ? "active" : ""}" onclick="App.setAccessTab('Pending Approval')">
              Pending Approval <span class="tab-count-pill">${pendingReqs.length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "Active Access" ? "active" : ""}" onclick="App.setAccessTab('Active Access')">
              Active Access <span class="tab-count-pill">${activeReqs.length}</span>
            </button>
            <button type="button" class="portal-tab-btn ${tab === "History" ? "active" : ""}" onclick="App.setAccessTab('History')">
              History <span class="tab-count-pill">${historyReqs.length}</span>
            </button>
          </div>

          <div class="filter-toolbar">
            <div class="filter-search-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="accSearchInput" class="form-control" placeholder="Search by Request ID, Record ID, or Reason..." value="${escapeAttr(accessFilterState.search)}">
            </div>

            <select id="accStatusFilter" class="filter-select" aria-label="Filter by status" ${tab === "Pending Approval" || tab === "Active Access" ? "style='display:none'" : ""}>
              <option value="All" ${accessFilterState.status === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Pending Approval" ${accessFilterState.status === "Pending Approval" ? "selected" : ""}>Pending Approval</option>
              <option value="Active" ${accessFilterState.status === "Active" ? "selected" : ""}>Active</option>
              <option value="Rejected" ${accessFilterState.status === "Rejected" ? "selected" : ""}>Rejected</option>
              <option value="Expired" ${accessFilterState.status === "Expired" ? "selected" : ""}>Expired</option>
              <option value="Revoked" ${accessFilterState.status === "Revoked" ? "selected" : ""}>Revoked</option>
              <option value="Cancelled" ${accessFilterState.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
            </select>

            <input type="date" id="accDateFilter" class="filter-date" aria-label="Filter by date" value="${escapeAttr(accessFilterState.date)}" ${tab !== "History" ? "style='display:none'" : ""}>

            <button type="button" id="accClearFiltersBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
          </div>

          <div class="portal-card-body p-0">
            ${bodyHtml}
          </div>
        </section>
      </div>
    `;

    const sEl = document.getElementById("accSearchInput");
    const stEl = document.getElementById("accStatusFilter");
    const dtEl = document.getElementById("accDateFilter");
    const clrEl = document.getElementById("accClearFiltersBtn");

    if (sEl) {
      sEl.addEventListener("input", (e) => {
        accessFilterState.search = e.target.value;
        const pos = e.target.selectionStart;
        renderAccessRequestsPage();
        const next = document.getElementById("accSearchInput");
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }
    if (stEl) stEl.addEventListener("change", (e) => { accessFilterState.status = e.target.value; renderAccessRequestsPage(); });
    if (dtEl) dtEl.addEventListener("change", (e) => { accessFilterState.date = e.target.value; renderAccessRequestsPage(); });
    if (clrEl) {
      clrEl.addEventListener("click", () => {
        accessFilterState.search = "";
        accessFilterState.status = "All";
        accessFilterState.date = "";
        accessFilterState.notice = "";
        renderAccessRequestsPage();
      });
    }

    if (tab === "Active Access" && activeReqs.length > 0) {
      accessTimerId = setInterval(() => {
        const expiredNow = IdentityData.expireElapsedAccess();
        if (expiredNow) {
          stopAccessCountdown();
          accessFilterState.noticeType = "error";
          accessFilterState.notice = "Your temporary access has expired. Submit a new request if additional access is required.";
          renderAccessRequestsPage();
          return;
        }
        document.querySelectorAll(".access-countdown").forEach((el) => {
          const exp = Number(el.getAttribute("data-expires-ms"));
          el.textContent = formatRemainingMs(exp - Date.now());
        });
      }, 1000);
    }

    if (window.lucide) lucide.createIcons();
  }

  function renderRequestAccessForm() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const allTargets = [
      ...IdentityData.patients.map((p) => ({ id: p.id, name: p.fullName, kind: "Patient" })),
      ...IdentityData.professionals.map((pr) => ({ id: pr.id, name: pr.fullName, kind: "Professional" }))
    ];

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Request Temporary Access</h1>
            <p>Policy Limit: Maximum ${IdentityData.ACCESS_POLICY.maxDurationMinutes} minutes. Minimum necessary information only.</p>
          </div>
          <a href="#access-requests" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Access Requests</span>
          </a>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="key-round"></i><span>Access Request Form</span></div>
          </div>
          <div class="portal-card-body">
            <div id="reqAccError" class="alert-box error hidden"><i data-lucide="alert-circle"></i><span id="reqAccErrorText"></span></div>
            <form id="requestAccessForm" class="login-form">
              <div class="form-group">
                <label for="accTargetSelect">Search Patient or Professional</label>
                <select id="accTargetSelect" class="form-control">
                  <option value="">Select Patient or Professional...</option>
                  ${allTargets.map((t) => `<option value="${t.id}" data-name="${escapeAttr(t.name)}">${t.id} &bull; ${t.name} (${t.kind})</option>`).join("")}
                </select>
              </div>

              <div class="form-group">
                <label for="accTargetIdReadonly">Patient / Professional ID</label>
                <input type="text" id="accTargetIdReadonly" class="form-control font-mono" readonly placeholder="Auto-filled on selection">
              </div>

              <div class="form-group">
                <label for="accRestrictedRecord">Restricted Record</label>
                <input type="text" id="accRestrictedRecord" class="form-control" readonly placeholder="Restricted Identity Profile">
              </div>

              <div class="form-group">
                <label for="accReasonSelect">Reason for Access (Required)</label>
                <select id="accReasonSelect" class="form-control">
                  <option value="">Select reason...</option>
                  <option value="Identity Verification">Identity Verification</option>
                  <option value="Duplicate Record Investigation">Duplicate Record Investigation</option>
                  <option value="Identity Merge Review">Identity Merge Review</option>
                  <option value="Identity Recovery">Identity Recovery</option>
                  <option value="Compliance Investigation">Compliance Investigation</option>
                  <option value="Other Authorized Reason">Other Authorized Reason</option>
                </select>
              </div>

              <div class="form-group">
                <label style="display:block; margin-bottom:6px;">Required Information (Minimum Necessary Scope)</label>
                <div style="display:flex; flex-wrap:wrap; gap:10px;">
                  ${IdentityData.ACCESS_POLICY.allowedScopes
                    .map(
                      (sc) => `
                    <label class="verify-radio-pill">
                      <input type="checkbox" name="accScope" value="${sc}">
                      <span>${sc}</span>
                    </label>
                  `
                    )
                    .join("")}
                </div>
              </div>

              <div class="form-group">
                <label for="accDurationSelect">Requested Access Duration (Policy Max: ${IdentityData.ACCESS_POLICY.maxDurationMinutes} min)</label>
                <select id="accDurationSelect" class="form-control">
                  <option value="15">15 Minutes</option>
                  <option value="30" selected>30 Minutes</option>
                  <option value="60">1 Hour</option>
                  <option value="custom">Custom Duration</option>
                </select>
                <input type="number" id="accCustomMinutes" class="form-control hidden" style="margin-top:8px;" placeholder="Enter custom minutes (max ${IdentityData.ACCESS_POLICY.maxDurationMinutes})" min="1">
              </div>

              <div class="form-group">
                <label for="accNotesInput">Supporting Notes</label>
                <textarea id="accNotesInput" class="form-control" style="height:72px; padding:8px 10px;" placeholder="Explain why this temporary access is needed..."></textarea>
              </div>

              <div class="auth-actions-row">
                <button type="submit" class="btn btn-primary">Submit Request</button>
                <a href="#access-requests" class="btn btn-secondary">Cancel</a>
              </div>
            </form>
          </div>
        </section>
      </div>
    `;

    const targetSel = document.getElementById("accTargetSelect");
    const idField = document.getElementById("accTargetIdReadonly");
    const recField = document.getElementById("accRestrictedRecord");
    const durSel = document.getElementById("accDurationSelect");
    const customInput = document.getElementById("accCustomMinutes");

    targetSel.addEventListener("change", () => {
      const id = targetSel.value;
      idField.value = id;
      recField.value = id ? `Restricted Identity Profile (${id})` : "";
    });

    durSel.addEventListener("change", () => {
      customInput.classList.toggle("hidden", durSel.value !== "custom");
    });

    document.getElementById("requestAccessForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const selOpt = targetSel.options[targetSel.selectedIndex];
      const targetName = selOpt ? selOpt.getAttribute("data-name") : "";
      const scopes = Array.from(document.querySelectorAll("input[name='accScope']:checked")).map((c) => c.value);
      const durMin = durSel.value === "custom" ? customInput.value : durSel.value;

      const res = IdentityData.submitAccessRequest({
        targetId: targetSel.value,
        targetName,
        restrictedRecord: recField.value,
        accessReason: document.getElementById("accReasonSelect").value,
        requestedInfo: scopes,
        requestedDurationMin: durMin,
        supportingNotes: document.getElementById("accNotesInput").value.trim()
      });

      if (!res.ok) {
        document.getElementById("reqAccErrorText").textContent = res.message;
        document.getElementById("reqAccError").classList.remove("hidden");
        return;
      }

      accessFilterState.activeTab = "My Requests";
      accessFilterState.noticeType = "success";
      accessFilterState.notice = `Access request ${res.request.id} submitted and awaiting Privacy & Compliance approval.`;
      window.location.hash = "#access-requests";
    });

    if (window.lucide) lucide.createIcons();
  }

  function renderAccessApprovalReview(reqId) {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const req = IdentityData.getAccessRequestById(reqId);
    const op = IdentityData.getActiveOperator();
    if (!req) {
      main.innerHTML = renderEmptyState("Request not found", "Return to Access Requests.");
      return;
    }

    const isSelf = req.requesterId === op.id;

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Review Temporary Access Request</h1>
            <p>Request ${req.id} &bull; ${IdentityData.ACCESS_POLICY.name}</p>
          </div>
          <a href="#access-requests" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Access Requests</span>
          </a>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="shield-check"></i><span>Request Summary</span></div>
            ${statusBadge(req.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Requester</div><div class="info-kv-value">${req.requestedBy}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">User Role</div><div class="info-kv-value">${req.requesterRole}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Restricted Record</div><div class="info-kv-value">${req.restrictedRecord}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Access Justification</div><div class="info-kv-value">${req.accessReason}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Requested Duration</div><div class="info-kv-value font-mono">${req.requestedDurationMin} min (Max: ${IdentityData.ACCESS_POLICY.maxDurationMinutes} min)</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Policy</div><div class="info-kv-value">${IdentityData.ACCESS_POLICY.name}</div></div>
            </div>
            <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Supporting Notes:</strong> ${req.supportingNotes || "—"}
            </div>
          </div>
        </section>

        ${
          !op.isApprover || isSelf
            ? `<div class="guard-banner" style="margin-top:0;"><i data-lucide="shield-alert"></i><span>${isSelf ? "Self-approval is prohibited. Switch to the Privacy & Compliance Approver role on Access Requests to review this request." : "Only an authorized Privacy & Compliance Approver can approve or reject this request."}</span></div>`
            : `
          <section class="portal-card placeholder-panel">
            <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="clipboard-check"></i><span>Authorization Decision</span></div></div>
            <div class="portal-card-body">
              <div id="accRevError" class="alert-box error hidden"><i data-lucide="alert-circle"></i><span id="accRevErrorText"></span></div>

              <div class="form-group" style="margin-bottom:12px;">
                <label style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Approved Information Scope (May Reduce Scope)</label>
                <div style="display:flex; flex-wrap:wrap; gap:10px;">
                  ${req.requestedInfo
                    .map(
                      (sc) => `
                    <label class="verify-radio-pill">
                      <input type="checkbox" name="accAppScope" value="${sc}" checked>
                      <span>${sc}</span>
                    </label>
                  `
                    )
                    .join("")}
                </div>
              </div>

              <div class="form-group" style="margin-bottom:12px; max-width:260px;">
                <label for="accAppDuration" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Approved Duration (Minutes)</label>
                <input type="number" id="accAppDuration" class="form-control font-mono" value="${req.requestedDurationMin}" min="1" max="${IdentityData.ACCESS_POLICY.maxDurationMinutes}">
              </div>

              <div class="form-group" style="margin-bottom:12px;">
                <label for="accAppNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Approval / Rejection Notes (Required)</label>
                <textarea id="accAppNotes" class="form-control" style="height:72px; padding:8px 10px;" placeholder="Enter authorization notes..."></textarea>
              </div>

              <div class="form-group" style="margin-bottom:14px; max-width:280px;">
                <label for="accAppMfa" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Fresh 6-Digit MFA Code for Approval (Demo: <code>482910</code>)</label>
                <input type="text" id="accAppMfa" maxlength="6" class="form-control font-mono" placeholder="Enter 6-digit MFA code">
              </div>

              <div class="auth-actions-row">
                <button type="button" class="btn btn-primary" onclick="App.confirmApproveAccess('${req.id}')">Approve Access</button>
                <button type="button" class="btn btn-secondary" onclick="App.promptRejectAccess('${req.id}')">Reject Access</button>
              </div>
            </div>
          </section>
        `
        }
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function confirmApproveAccess(reqId) {
    const mfa = document.getElementById("accAppMfa")?.value.trim() || "";
    const errBox = document.getElementById("accRevError");
    const errText = document.getElementById("accRevErrorText");
    if (errBox) errBox.classList.add("hidden");

    if (mfa !== "482910") {
      errText.textContent = "Please enter a valid 6-digit MFA code (Demo: 482910).";
      errBox.classList.remove("hidden");
      return;
    }

    const scopes = Array.from(document.querySelectorAll("input[name='accAppScope']:checked")).map((c) => c.value);
    const dur = document.getElementById("accAppDuration")?.value;
    const notes = document.getElementById("accAppNotes")?.value.trim();

    const res = IdentityData.approveAccessRequest(reqId, { durationMin: dur, approvedInfo: scopes, notes });
    if (!res.ok) {
      errText.textContent = res.message;
      errBox.classList.remove("hidden");
      return;
    }

    accessFilterState.activeTab = "Active Access";
    accessFilterState.noticeType = "success";
    accessFilterState.notice = `Temporary access granted (${res.request.accessId}) for ${res.request.approvedDurationMin} minutes.`;
    window.location.hash = "#access-requests";
  }

  function promptRejectAccess(reqId) {
    openModal(
      "Reject Access Request",
      `
      <div style="font-size:13px; color:var(--text-secondary);">
        <div class="form-group" style="margin-bottom:12px;">
          <label for="accRejReason" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Rejection Reason (Required)</label>
          <select id="accRejReason" class="form-control">
            <option value="">Select reason...</option>
            <option value="Insufficient Justification">Insufficient Justification</option>
            <option value="Access Not Required">Access Not Required</option>
            <option value="Policy Restriction">Policy Restriction</option>
            <option value="Requested Duration Exceeds Policy">Requested Duration Exceeds Policy</option>
            <option value="Unauthorized Request">Unauthorized Request</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div class="form-group">
          <label for="accRejNotes" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Notes</label>
          <textarea id="accRejNotes" class="form-control" style="height:72px; padding:8px 10px;"></textarea>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="App.confirmRejectAccess('${reqId}')">Confirm Rejection</button>
      `
    );
  }

  function confirmRejectAccess(reqId) {
    const reason = document.getElementById("accRejReason")?.value || "";
    const notes = document.getElementById("accRejNotes")?.value.trim() || "";
    if (!reason) return;
    IdentityData.rejectAccessRequest(reqId, reason, notes);
    closeModal();
    accessFilterState.activeTab = "History";
    accessFilterState.noticeType = "success";
    accessFilterState.notice = `Access request ${reqId} rejected.`;
    window.location.hash = "#access-requests";
  }

  function cancelAccessReq(reqId) {
    IdentityData.cancelAccessRequest(reqId);
    accessFilterState.noticeType = "success";
    accessFilterState.notice = `Access request ${reqId} cancelled.`;
    renderAccessRequestsPage();
  }

  function endAccessEarly(reqId) {
    IdentityData.endMyAccess(reqId);
    stopAccessCountdown();
    accessFilterState.activeTab = "History";
    accessFilterState.noticeType = "success";
    accessFilterState.notice = "Temporary access ended.";
    window.location.hash = "#access-requests";
  }

  function promptRevokeAccess(reqId) {
    openModal(
      "Revoke Active Access",
      `
      <div style="font-size:13px; color:var(--text-secondary);">
        <p style="margin-bottom:10px;">Immediately terminate active temporary access for <strong>${reqId}</strong>?</p>
        <div class="form-group">
          <label for="accRevokeReason" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Revocation Reason (Required)</label>
          <input type="text" id="accRevokeReason" class="form-control" placeholder="Enter reason for revoking access">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="App.confirmRevokeAccess('${reqId}')">Confirm Revoke</button>
      `
    );
  }

  function confirmRevokeAccess(reqId) {
    const reason = document.getElementById("accRevokeReason")?.value.trim() || "";
    if (!reason) return;
    IdentityData.revokeAccess(reqId, reason);
    closeModal();
    accessFilterState.activeTab = "History";
    accessFilterState.noticeType = "success";
    accessFilterState.notice = `Access ${reqId} has been revoked.`;
    window.location.hash = "#access-requests";
  }

  function renderRestrictedRecordView(reqId) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const check = IdentityData.validateAccessForView(reqId);
    if (!check.allowed) {
      accessFilterState.activeTab = check.expired ? "History" : "My Requests";
      accessFilterState.noticeType = "error";
      accessFilterState.notice = check.message;
      window.location.hash = "#access-requests";
      return;
    }

    const req = check.request;
    const op = IdentityData.getActiveOperator();
    IdentityData.appendAuditEntry({
      category: "Identity Changes",
      activityType: "Restricted Record Viewed",
      targetId: req.targetId,
      targetName: req.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      result: "Successful",
      requestRef: req.id,
      reason: `Viewed approved scope: ${req.approvedInfo.join(", ")}`
    });

    const p = IdentityData.getPatientById(req.targetId) || IdentityData.getProfessionalById(req.targetId);
    const scope = req.approvedInfo;
    const remMs = (req.expiresAtMs || 0) - Date.now();
    const remMin = Math.max(1, Math.ceil(remMs / 60000));

    main.innerHTML = `
      <div class="verification-layout">
        <div class="guard-banner" style="margin-top:0; justify-content:space-between; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px;">
            <i data-lucide="clock"></i>
            <span>
              Temporary access granted. Access expires in <strong id="restrictedViewCountdown">${formatRemainingMs(remMs)}</strong> (${remMin} minute(s)). Read-only view.
            </span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.endAccessEarly('${req.id}')">End Access</button>
        </div>

        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Restricted Identity Record (${req.targetId})</h1>
            <p>Showing only approved scope: ${scope.join(", ")}. Editing, merging, and exporting are disabled.</p>
          </div>
          <a href="#access-requests" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Access Requests</span>
          </a>
        </div>

        <section class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="lock"></i><span>Approved Information Scope</span></div>
            <span class="badge">Read-Only</span>
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Record ID</div><div class="info-kv-value font-mono">${req.targetId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Full Name</div><div class="info-kv-value">${req.targetName}</div></div>
              ${scope.includes("Demographics") && p ? `<div class="info-kv-item"><div class="info-kv-label">Date of Birth / Gender</div><div class="info-kv-value">${p.dob || "—"} &bull; ${p.gender || p.designation || "—"}</div></div>` : ""}
              ${scope.includes("Contact Info") && p ? `<div class="info-kv-item"><div class="info-kv-label">Contact Info</div><div class="info-kv-value">${p.mobile || "—"} &bull; ${p.email || "—"}</div></div>` : ""}
              ${scope.includes("National ID (Masked)") && p ? `<div class="info-kv-item"><div class="info-kv-label">Masked National ID</div><div class="info-kv-value font-mono">${p.nationalIdMasked || p.regNumber || "—"}</div></div>` : ""}
            </div>
            ${
              scope.includes("Verification History") && p && p.verificationHistory
                ? `<div style="margin-top:14px;"><strong style="font-size:12px;">Verification History:</strong><p style="font-size:12px; color:var(--text-secondary); margin-top:4px;">${p.verificationHistory.length ? p.verificationHistory[0].notes : "No prior verification notes."}</p></div>`
                : ""
            }
          </div>
        </section>
      </div>
    `;

    accessTimerId = setInterval(() => {
      const rem = (req.expiresAtMs || 0) - Date.now();
      if (rem <= 0) {
        stopAccessCountdown();
        IdentityData.expireElapsedAccess();
        accessFilterState.activeTab = "History";
        accessFilterState.noticeType = "error";
        accessFilterState.notice = "Your temporary access has expired. Submit a new request if additional access is required.";
        window.location.hash = "#access-requests";
        return;
      }
      const el = document.getElementById("restrictedViewCountdown");
      if (el) el.textContent = formatRemainingMs(rem);
    }, 1000);

    if (window.lucide) lucide.createIcons();
  }

  function renderAccessHistoryDetail(reqId) {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const req = IdentityData.getAccessRequestById(reqId);
    if (!req) {
      main.innerHTML = renderEmptyState("Access record not found", "Return to Access Requests.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Access Request Details</h1>
            <p>Read-only record for ${req.id}.</p>
          </div>
          <a href="#access-requests" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Access Requests</span>
          </a>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="key-round"></i><span>${req.id} &bull; ${req.targetId}</span></div>
            ${statusBadge(req.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Requested By</div><div class="info-kv-value">${req.requestedBy}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Access Reason</div><div class="info-kv-value">${req.accessReason}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Approved By</div><div class="info-kv-value">${req.approvedBy || "—"}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Approved Scope</div><div class="info-kv-value">${req.approvedInfo.length ? req.approvedInfo.join(", ") : req.requestedInfo.join(", ")}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Start / Expiry</div><div class="info-kv-value font-mono">${req.startTime || "—"} / ${req.expiryTime || "—"}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Actual End Time</div><div class="info-kv-value font-mono">${req.actualEndTime || "—"}</div></div>
            </div>
            <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Notes / Reason:</strong> ${req.approvalNotes || req.revocationReason || req.rejectionReason || req.supportingNotes || "—"}
            </div>
          </div>
        </section>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  // =========================================================================
  // 4. IDENTITY ALERTS (ACTIONABLE) & RECORD DETAILS
  // =========================================================================
  function getAlertActionMeta(alert) {
    const refId = String(alert.patientRef || "").split("•")[0].trim();
    if (alert.pairKey) {
      return { label: "Compare Records", hash: `#duplicates/DUP-${alert.pairKey}` };
    }
    if (alert.alertType && alert.alertType.toLowerCase().includes("professional")) {
      return { label: "Open Affiliations", hash: "#affiliations" };
    }
    if (alert.alertType && alert.alertType.toLowerCase().includes("blocked")) {
      return { label: "View Audit Log", hash: "#audit-log" };
    }
    if (refId && refId.startsWith("PT-")) {
      return { label: "Verify Identity", hash: `#verification/${refId}` };
    }
    return { label: "Open Dashboard", hash: "#dashboard" };
  }

  function updateAlertStatus(alertId, newStatus, returnPage = "alerts") {
    const alert = IdentityData.identityAlerts.find((a) => a.id === alertId);
    if (!alert) return;
    const prev = alert.status;
    alert.status = newStatus;
    const op = IdentityData.getActiveOperator();
    IdentityData.appendAuditEntry({
      category: "Identity Changes",
      activityType: newStatus === "Resolved" ? "Alert Resolved" : "Alert Marked In Review",
      targetId: alert.id,
      targetName: alert.patientRef,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: prev,
      updatedStatus: newStatus,
      result: "Successful",
      reason: `${alert.alertType} updated to ${newStatus}.`
    });
    syncHeaderNotifications();
    if (returnPage === "detail") {
      openRecordDetail("alerts", alertId, "alerts");
    } else {
      renderReadOnlyModulePage("alerts");
    }
  }

  function renderReadOnlyModulePage(page) {
    const main = document.getElementById("mainContent");
    if (!main) return;

    if (page === "alerts") {
      const q = alertFilterState.search.trim().toLowerCase();
      const filtered = IdentityData.identityAlerts.filter((a) => {
        if (alertFilterState.severity !== "All" && a.severity !== alertFilterState.severity) return false;
        if (alertFilterState.status !== "All" && a.status !== alertFilterState.status) return false;
        if (q && !`${a.id} ${a.alertType} ${a.patientRef} ${a.summary}`.toLowerCase().includes(q)) return false;
        return true;
      });

      main.innerHTML = `
        <div class="dashboard-stack">
          <div class="page-header-bar" style="margin-bottom:0;">
            <div>
              <h1>Identity Alerts</h1>
              <p>Review active identity alerts, open the related task, or mark alerts resolved.</p>
            </div>
            <a href="#dashboard" class="btn btn-secondary btn-sm">
              <i data-lucide="arrow-left"></i>
              <span>Back to Dashboard</span>
            </a>
          </div>

          <section class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="alert-triangle"></i>
                <span>Identity Alerts (${filtered.length})</span>
              </div>
            </div>

            <div class="filter-toolbar">
              <div class="filter-search-wrap">
                <i data-lucide="search"></i>
                <input type="text" id="alertSearchInput" class="form-control" placeholder="Search by alert, patient ID, or name..." value="${escapeAttr(alertFilterState.search)}">
              </div>

              <select id="alertSeverityFilter" class="filter-select" aria-label="Filter by severity">
                <option value="All" ${alertFilterState.severity === "All" ? "selected" : ""}>All Severities</option>
                <option value="High" ${alertFilterState.severity === "High" ? "selected" : ""}>High</option>
                <option value="Medium" ${alertFilterState.severity === "Medium" ? "selected" : ""}>Medium</option>
                <option value="Low" ${alertFilterState.severity === "Low" ? "selected" : ""}>Low</option>
              </select>

              <select id="alertStatusFilter" class="filter-select" aria-label="Filter by status">
                <option value="All" ${alertFilterState.status === "All" ? "selected" : ""}>All Statuses</option>
                <option value="Pending" ${alertFilterState.status === "Pending" ? "selected" : ""}>Pending</option>
                <option value="In Review" ${alertFilterState.status === "In Review" ? "selected" : ""}>In Review</option>
                <option value="Resolved" ${alertFilterState.status === "Resolved" ? "selected" : ""}>Resolved</option>
              </select>

              <button type="button" id="alertClearBtn" class="btn btn-secondary btn-sm">Clear Filters</button>
            </div>

            <div class="portal-card-body p-0">
              ${
                filtered.length
                  ? `
                <div class="data-table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Alert</th>
                        <th>Severity</th>
                        <th>Patient / Staff Reference</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filtered
                        .map((r) => {
                          const act = getAlertActionMeta(r);
                          return `
                          <tr>
                            <td><strong>${r.alertType}</strong></td>
                            <td>${priorityBadge(r.severity)}</td>
                            <td>${r.patientRef}</td>
                            <td class="font-mono">${r.date}</td>
                            <td>${statusBadge(r.status)}</td>
                            <td>
                              <div class="table-actions-inline">
                                <button type="button" class="btn btn-secondary btn-sm" onclick="App.openRecordDetail('alerts', '${r.id}', 'alerts')">View Details</button>
                                <button type="button" class="btn btn-primary btn-sm" onclick="window.location.hash='${act.hash}'">${act.label}</button>
                              </div>
                            </td>
                          </tr>
                        `;
                        })
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
                  : renderEmptyState("No matching alerts", "No identity alerts match your current filters.")
              }
            </div>
          </section>
        </div>
      `;

      const sEl = document.getElementById("alertSearchInput");
      const sevEl = document.getElementById("alertSeverityFilter");
      const stEl = document.getElementById("alertStatusFilter");
      const clrEl = document.getElementById("alertClearBtn");
      if (sEl) {
        sEl.addEventListener("input", (e) => {
          alertFilterState.search = e.target.value;
          const pos = e.target.selectionStart;
          renderReadOnlyModulePage("alerts");
          const next = document.getElementById("alertSearchInput");
          if (next) { next.focus(); next.setSelectionRange(pos, pos); }
        });
      }
      if (sevEl) sevEl.addEventListener("change", (e) => { alertFilterState.severity = e.target.value; renderReadOnlyModulePage("alerts"); });
      if (stEl) stEl.addEventListener("change", (e) => { alertFilterState.status = e.target.value; renderReadOnlyModulePage("alerts"); });
      if (clrEl) clrEl.addEventListener("click", () => { alertFilterState.search = ""; alertFilterState.severity = "All"; alertFilterState.status = "All"; renderReadOnlyModulePage("alerts"); });

      if (window.lucide) lucide.createIcons();
      return;
    }

    const meta = {
      "merge-requests": {
        title: "Merge Requests",
        subtitle: "Pending patient record merge requests."
      },
      affiliations: {
        title: "Affiliation Requests",
        subtitle: "Professional facility affiliation requests."
      }
    }[page];

    const records = getRecordsByCategory(page);

    main.innerHTML = `
      <div class="page-header-bar">
        <div>
          <h1>${meta.title}</h1>
          <p>${meta.subtitle}</p>
        </div>
        <a href="#dashboard" class="btn btn-secondary btn-sm">
          <i data-lucide="arrow-left"></i>
          <span>Back to Dashboard</span>
        </a>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="list"></i>
            <span>${meta.title} (${records.length})</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          ${renderCategoryTable(page, records, page)}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }


  function openRecordDetail(category, id, returnPage = "dashboard") {
    const records = getRecordsByCategory(category);
    const item = records.find((r) => r.id === id);
    if (!item) return;

    const main = document.getElementById("mainContent");
    if (!main) return;

    const categoryTitles = {
      "merge-requests": "Merge Request Details",
      affiliations: "Affiliation Request Details",
      alerts: "Identity Alert Details"
    };

    const fields = buildDetailFields(category, item);

    let guardHtml = "";
    if (category === "merge-requests" && item.details) {
      const guard = IdentityData.canMergePatients(item.details.primaryId, item.details.secondaryId);
      guardHtml = `
        <div class="guard-banner ${guard.allowed ? "ok" : ""}">
          <i data-lucide="${guard.allowed ? "shield-check" : "shield-alert"}"></i>
          <span>${guard.allowed ? "Both patient identities are verified. Ready for future merge workflow." : guard.message}</span>
        </div>
      `;
    }

    let alertActionsHtml = "";
    if (category === "alerts") {
      const act = getAlertActionMeta(item);
      alertActionsHtml = `
        <div class="auth-actions-row" style="margin-top:16px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="window.location.hash='${act.hash}'">${act.label}</button>
          ${item.status === "Pending" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.updateAlertStatus('${item.id}', 'In Review', 'detail')">Mark In Review</button>` : ""}
          ${item.status !== "Resolved" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.updateAlertStatus('${item.id}', 'Resolved', 'detail')">Resolve Alert</button>` : ""}
        </div>
      `;
    }

    main.innerHTML = `
      <div class="page-header-bar">
        <div>
          <h1>${categoryTitles[category] || "Record Details"}</h1>
          <p>${category === "alerts" ? "Review alert details and take action in the related module." : "Summary for review."}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('${returnPage}')">
          <i data-lucide="arrow-left"></i>
          <span>Back to ${returnPage === "dashboard" ? "Dashboard" : "List"}</span>
        </button>
      </div>

      <div class="portal-card placeholder-panel">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="file-text"></i>
            <span>${item.id}${item.patientName ? " • " + item.patientName : ""}</span>
          </div>
          ${statusBadge(item.status)}
        </div>
        <div class="portal-card-body">
          <div class="info-kv-grid">
            ${fields
              .map(
                (f) => `
              <div class="info-kv-item">
                <div class="info-kv-label">${f.label}</div>
                <div class="info-kv-value">${f.value}</div>
              </div>
            `
              )
              .join("")}
          </div>

          ${
            item.details && item.details.notes
              ? `<div style="margin-top:16px; padding:12px 14px; background:var(--bg-surface-secondary); border:1px solid var(--border-color); border-radius:var(--border-radius); font-size:12.5px; color:var(--text-secondary);">
                  <strong style="color:var(--text-primary);">Summary Notes:</strong> ${item.details.notes}
                </div>`
              : ""
          }
          ${
            item.summary
              ? `<div style="margin-top:16px; padding:12px 14px; background:var(--bg-surface-secondary); border:1px solid var(--border-color); border-radius:var(--border-radius); font-size:12.5px; color:var(--text-secondary);">
                  <strong style="color:var(--text-primary);">Alert Details:</strong> ${item.summary}
                </div>`
              : ""
          }
          ${guardHtml}
          ${alertActionsHtml}
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }


  function buildDetailFields(category, item) {
    if (category === "merge-requests") {
      return [
        { label: "Request ID", value: item.id },
        { label: "Patient Name", value: item.patientName },
        { label: "Matching Record", value: item.matchingRecord },
        { label: "Requested By", value: item.requestedBy },
        { label: "Request Date", value: item.requestDate },
        { label: "Priority", value: item.priority },
        { label: "Primary ID", value: item.details?.primaryId || "—" },
        { label: "Secondary ID", value: item.details?.secondaryId || "—" }
      ];
    }
    if (category === "affiliations") {
      return [
        { label: "Request ID", value: item.id },
        { label: "Patient Name", value: item.patientName },
        { label: "Requested Affiliation", value: item.requestedAffiliation },
        { label: "Requested By", value: item.requestedBy },
        { label: "Request Date", value: item.requestDate },
        { label: "Current Affiliation", value: item.details?.currentAffiliation || "—" }
      ];
    }
    return [
      { label: "Alert ID", value: item.id },
      { label: "Alert Type", value: item.alertType },
      { label: "Severity", value: item.severity },
      { label: "Patient Reference", value: item.patientRef },
      { label: "Date", value: item.date },
      { label: "Status", value: item.status }
    ];
  }

  // =========================================================================
  // 5. SETTINGS & HELP PLACEHOLDERS (IDS-P1-011)
  // =========================================================================
  function setSettingsTab(tabName) {
    settingsState.activeTab = tabName;
    settingsState.notice = "";
    renderSettings();
  }

  function renderSettings() {
  setTimeout(() => {
    try {
      const container = document.getElementById("mainContent") || document.getElementById("contentArea");
      if (!container || !window.MedoraSettingsV2) return;
      let host = container.querySelector("#medoraHrSettingsV2Mount");
      if (!host) {
        host = document.createElement("div");
        host.id = "medoraHrSettingsV2Mount";
        host.style.marginTop = "18px";
        container.appendChild(host);
        const prof = (window.IdentityData && IdentityData.currentUser) || {};
        window.MedoraSettingsV2.render(host, {
          name: prof.name || "Identity Steward",
          accountId: prof.employeeId || prof.id || "",
          employeeId: prof.employeeId || prof.id || "",
          role: prof.role || "Identity Steward",
          department: prof.department || "Identity Governance",
          email: prof.email || ""
        }, { portal: "identity-steward" });
      }
    } catch (_e) {}
  }, 0);
    const main = document.getElementById("mainContent");
    if (!main) return;

    const settings = IdentityData.getUserSettings();
    const prof = settings.profile;
    const notif = settings.notifications;
    const tab = settingsState.activeTab;

    const initials = prof.fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "AM";

    let rightPanelHtml = "";

    if (tab === "profile") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">${IdentityData.t("settings.profile")}</h2>
            <p class="settings-v2-panel-sub">Identity Steward credentials, institutional contact details, and account status</p>
          </div>
          <div style="display:flex; gap:8px;">
            ${prof.photo ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.removeSettingsPhoto()">Remove Photo</button>` : ""}
            <button type="button" class="settings-v2-save-btn" onclick="document.getElementById('settingsProfileForm').requestSubmit()">
              ${IdentityData.t("btn.save")}
            </button>
          </div>
        </div>

        <form id="settingsProfileForm" novalidate>
          <div class="settings-v2-form-grid">
            <div class="settings-v2-field">
              <label for="setProfFullName">Full Name *</label>
              <input type="text" id="setProfFullName" value="${escapeAttr(prof.fullName)}">
            </div>
            <div class="settings-v2-field">
              <label for="setProfEmpId">Employee ID (Read-only)</label>
              <input type="text" id="setProfEmpId" value="${escapeAttr(prof.employeeId)}" readonly>
            </div>

            <div class="settings-v2-field">
              <label for="setProfEmail">Email Address *</label>
              <input type="email" id="setProfEmail" value="${escapeAttr(prof.email)}">
            </div>
            <div class="settings-v2-field">
              <label for="setProfMobile">Mobile Number *</label>
              <input type="text" id="setProfMobile" value="${escapeAttr(prof.mobile)}">
            </div>

            <div class="settings-v2-field">
              <label for="setProfHospital">Hospital Name (Read-only)</label>
              <input type="text" id="setProfHospital" value="${escapeAttr(prof.hospitalName)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label for="setProfDept">Department (Read-only)</label>
              <input type="text" id="setProfDept" value="${escapeAttr(prof.department)}" readonly>
            </div>

            <div class="settings-v2-field">
              <label for="setProfRole">Role (Read-only)</label>
              <input type="text" id="setProfRole" value="${escapeAttr(prof.role)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label for="setProfStatus">Account Status (Read-only)</label>
              <input type="text" id="setProfStatus" value="${escapeAttr(prof.accountStatus)}" readonly>
            </div>
          </div>

          <div class="auth-actions-row" style="margin-top:18px;">
            <button type="submit" class="btn btn-primary btn-sm">${IdentityData.t("btn.save")}</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.renderSettings()">${IdentityData.t("btn.cancel")}</button>
          </div>
        </form>
      `;
    } else if (tab === "notifications") {
      const toggles = [
        { id: "notifDup", key: "duplicateAlerts", label: "Duplicate Patient Alerts" },
        { id: "notifMerge", key: "mergeUpdates", label: "Merge Request Updates" },
        { id: "notifVer", key: "verificationUpdates", label: "Identity Verification Updates" },
        { id: "notifRec", key: "recoveryUpdates", label: "Recovery Request Updates" },
        { id: "notifAff", key: "affiliationUpdates", label: "Professional Affiliation Updates" },
        { id: "notifAcc", key: "accessUpdates", label: "Access Request Updates" },
        { id: "notifGen", key: "generalNotifications", label: "General Notifications" }
      ];

      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">${IdentityData.t("settings.notifications")}</h2>
            <p class="settings-v2-panel-sub">Configure personal identity alerts and simulated delivery channels</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="document.getElementById('settingsNotifForm').requestSubmit()">
            Save Preferences
          </button>
        </div>

        <form id="settingsNotifForm">
          <div style="margin-bottom:18px;">
            <strong style="font-size:12.5px; display:block; margin-bottom:10px;">Identity Notification Categories</strong>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${toggles
                .map(
                  (t) => `
                <label class="checkbox-label" style="justify-content:space-between; padding:9px 12px; border:1px solid var(--border-color); border-radius:var(--radius-sm);">
                  <span>${t.label}</span>
                  <input type="checkbox" id="${t.id}" ${notif[t.key] ? "checked" : ""}>
                </label>
              `
                )
                .join("")}
              <label class="checkbox-label" style="justify-content:space-between; padding:9px 12px; border:1px solid var(--border-color); border-radius:var(--radius-sm); background:var(--bg-surface-secondary);">
                <span>Critical Identity, Security &amp; Compliance Alerts (Mandatory)</span>
                <input type="checkbox" checked disabled>
              </label>
            </div>
          </div>

          <div style="margin-bottom:18px;">
            <strong style="font-size:12.5px; display:block; margin-bottom:10px;">Notification Channels (Simulated)</strong>
            <div style="display:flex; flex-wrap:wrap; gap:12px;">
              <label class="verify-radio-pill"><input type="checkbox" id="chanInApp" ${notif.inApp ? "checked" : ""}><span>In-App Notifications</span></label>
              <label class="verify-radio-pill"><input type="checkbox" id="chanEmail" ${notif.email ? "checked" : ""}><span>Email Notifications</span></label>
              <label class="verify-radio-pill"><input type="checkbox" id="chanSms" ${notif.sms ? "checked" : ""}><span>SMS Notifications</span></label>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-sm">Save Preferences</button>
        </form>
      `;
    } else if (tab === "language") {
      const langs = ["English", "Spanish", "French", "German", "Hindi", "Italian"];
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">${IdentityData.t("settings.language")}</h2>
            <p class="settings-v2-panel-sub">Select your preferred portal interface language</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="document.getElementById('settingsLangForm').requestSubmit()">
            ${IdentityData.t("btn.save")}
          </button>
        </div>

        <form id="settingsLangForm" style="max-width:360px;">
          <div class="settings-v2-field">
            <label for="setLangSelect">Portal Language</label>
            <select id="setLangSelect">
              ${langs.map((l) => `<option value="${l}" ${settings.language === l ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="auth-actions-row" style="margin-top:16px;">
            <button type="submit" class="btn btn-primary btn-sm">${IdentityData.t("btn.save")}</button>
          </div>
        </form>
      `;
    } else {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">${IdentityData.t("settings.password")}</h2>
            <p class="settings-v2-panel-sub">Update your account password with mandatory two-step MFA verification</p>
          </div>
        </div>
        <div id="settingsChangePasswordHost"></div>
      `;
    }

    const navItems = [
      { id: "profile", label: IdentityData.t("settings.profile"), icon: "user" },
      { id: "notifications", label: IdentityData.t("settings.notifications"), icon: "bell" },
      { id: "language", label: IdentityData.t("settings.language"), icon: "globe" },
      { id: "password", label: IdentityData.t("settings.password"), icon: "lock" }
    ];

    main.innerHTML = `
      <div class="page-header-bar" style="margin-bottom:16px;">
        <div>
          <h1>${IdentityData.t("settings.title")}</h1>
          <p>${IdentityData.t("settings.subtitle")}</p>
        </div>
      </div>

      ${
        settingsState.notice
          ? `<div class="alert-box ${settingsState.noticeType === "error" ? "error" : "success"}" style="margin-bottom:16px;"><i data-lucide="info"></i><span>${settingsState.notice}</span></div>`
          : ""
      }

      <!-- TOP PROFILE SUMMARY BANNER CARD (MATCHING MEDORA PORTALS) -->
      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">
            ${prof.photo ? `<img src="${prof.photo}" alt="${escapeAttr(prof.fullName)}">` : initials}
          </div>
          <div>
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${prof.fullName}</span>
              <span class="settings-v2-badge-green">&bull; ${prof.accountStatus}</span>
              <span class="settings-v2-badge-role">${prof.role}</span>
            </div>
            <div class="settings-v2-meta">
              ${prof.role} &middot; Employee ID: <strong>${prof.employeeId}</strong> &middot; ${prof.email}
            </div>
            <div class="settings-v2-meta" style="margin-top:2px;">
              Assigned Hospital / Facility: <strong>${prof.hospitalName}</strong> &middot; Department of <strong>${prof.department}</strong>
            </div>
          </div>
        </div>
        <div>
          <input type="file" id="setProfilePhotoInput" accept="image/*" style="display:none;" onchange="App.handleSettingsPhotoUpload(this)">
          <button type="button" class="settings-v2-upload-btn" onclick="document.getElementById('setProfilePhotoInput').click()">
            Change Profile Photo
          </button>
        </div>
      </div>

      <!-- TWO-COLUMN PREFERENCES WORKSPACE (MATCHING MEDORA PORTALS) -->
      <div class="settings-v2-grid">
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">PERSONAL &amp; ACCOUNT PREFERENCES</div>
          ${navItems
            .map(
              (item) => `
            <button type="button" class="settings-v2-nav-item ${tab === item.id ? "active" : ""}" onclick="App.setSettingsTab('${item.id}')">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${item.label}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `
            )
            .join("")}
          <div class="settings-v2-nav-divider"></div>
          <button type="button" class="settings-v2-logout" onclick="Auth.requestLogout()">
            <i data-lucide="log-out"></i>
            <span>Logout</span>
          </button>
        </aside>

        <section class="settings-v2-panel">
          ${rightPanelHtml}
        </section>
      </div>
    `;

    if (tab === "profile") {
      document.getElementById("settingsProfileForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const fullName = document.getElementById("setProfFullName").value.trim();
        const mobile = document.getElementById("setProfMobile").value.trim();
        const email = document.getElementById("setProfEmail").value.trim();

        if (!fullName || !mobile || !email || !email.includes("@")) {
          settingsState.noticeType = "error";
          settingsState.notice = "Please enter a valid Full Name, Mobile Number, and Email Address.";
          renderSettings();
          return;
        }

        // Contact detail changes require simulated verification before becoming effective
        if (email !== prof.email || mobile !== prof.mobile) {
          openModal(
            "Verify Contact Information Change",
            `
            <div style="font-size:13px; color:var(--text-secondary);">
              <p style="margin-bottom:10px;">Changing registered contact details requires 6-digit verification (Demo: <code>482910</code>).</p>
              <input type="text" id="contactVerifyOtp" maxlength="6" class="form-control font-mono" placeholder="Enter 6-digit code">
            </div>
            `,
            `
              <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
              <button type="button" class="btn btn-primary" onclick="App.confirmProfileContactSave('${escapeAttr(fullName)}', '${escapeAttr(mobile)}', '${escapeAttr(email)}')">Verify &amp; Save</button>
            `
          );
          return;
        }

        IdentityData.saveProfileSettings({ fullName, mobile, email });
        syncUserHeader();
        settingsState.noticeType = "success";
        settingsState.notice = "Profile settings saved successfully.";
        renderSettings();
      });
    } else if (tab === "notifications") {
      document.getElementById("settingsNotifForm").addEventListener("submit", (e) => {
        e.preventDefault();
        IdentityData.saveNotificationPrefs({
          duplicateAlerts: document.getElementById("notifDup").checked,
          mergeUpdates: document.getElementById("notifMerge").checked,
          verificationUpdates: document.getElementById("notifVer").checked,
          recoveryUpdates: document.getElementById("notifRec").checked,
          affiliationUpdates: document.getElementById("notifAff").checked,
          accessUpdates: document.getElementById("notifAcc").checked,
          generalNotifications: document.getElementById("notifGen").checked,
          inApp: document.getElementById("chanInApp").checked,
          email: document.getElementById("chanEmail").checked,
          sms: document.getElementById("chanSms").checked
        });
        settingsState.noticeType = "success";
        settingsState.notice = "Notification preferences saved.";
        renderSettings();
      });
    } else if (tab === "language") {
      document.getElementById("settingsLangForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const lang = document.getElementById("setLangSelect").value;
        IdentityData.saveLanguagePref(lang);
        applyLanguageTranslations();
        settingsState.noticeType = "success";
        settingsState.notice = `Language updated to ${lang}.`;
        renderSettings();
      });
    } else if (tab === "password") {
      const mount = document.getElementById("settingsChangePasswordHost");
      if (mount) {
        Auth.renderChangePasswordPage(mount);
      }
    }

    if (window.lucide) lucide.createIcons();
  }

  function handleSettingsPhotoUpload(input) {
    if (!input || !input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      IdentityData.updateProfilePhoto(e.target.result);
      syncUserHeader();
      settingsState.noticeType = "success";
      settingsState.notice = "Profile photo updated.";
      renderSettings();
    };
    reader.readAsDataURL(input.files[0]);
  }

  function removeSettingsPhoto() {
    IdentityData.updateProfilePhoto(null);
    syncUserHeader();
    settingsState.noticeType = "success";
    settingsState.notice = "Profile photo removed.";
    renderSettings();
  }

  function confirmProfileContactSave(fullName, mobile, email) {
    const code = document.getElementById("contactVerifyOtp")?.value.trim() || "";
    if (code !== "482910") return;
    closeModal();
    IdentityData.saveProfileSettings({ fullName, mobile, email });
    syncUserHeader();
    settingsState.noticeType = "success";
    settingsState.notice = "Profile and verified contact details saved.";
    renderSettings();
  }


  function setHelpTab(tabName) {
    helpState.activeTab = tabName;
    helpState.notice = "";
    renderHelp();
  }

  function renderHelp() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    const tab = helpState.activeTab;
    const myTickets = IdentityData.getMySupportTickets();
    let tabBody = "";

    if (tab === "guide") {
      const q = helpState.guideSearch.trim().toLowerCase();
      const guides = IdentityData.USER_GUIDES.filter(
        (g) => !q || `${g.title} ${g.what} ${g.how} ${g.restrictions}`.toLowerCase().includes(q)
      );
      tabBody = `
        <div class="filter-toolbar">
          <div class="filter-search-wrap">
            <i data-lucide="search"></i>
            <input type="text" id="helpGuideSearch" class="form-control" placeholder="Search user guides..." value="${escapeAttr(helpState.guideSearch)}">
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.clearHelpSearch('guide')">Clear</button>
        </div>
        <div class="portal-card-body">
          ${
            guides.length
              ? `<div style="display:flex; flex-direction:column; gap:10px;">
                  ${guides
                    .map(
                      (g) => `
                    <details style="border:1px solid var(--border-color); border-radius:var(--border-radius); padding:10px 14px; background:#FFFFFF;">
                      <summary style="cursor:pointer; font-weight:600; font-size:13px; color:var(--text-primary);">${g.title}</summary>
                      <div style="margin-top:10px; font-size:12.5px; color:var(--text-secondary); line-height:1.6;">
                        <div><strong style="color:var(--text-primary);">What it does:</strong> ${g.what}</div>
                        <div><strong style="color:var(--text-primary);">How to use:</strong> ${g.how}</div>
                        <div><strong style="color:var(--text-primary);">Restrictions:</strong> ${g.restrictions}</div>
                        <div style="margin-top:6px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                          <span><strong style="color:var(--text-primary);">Where to find:</strong> ${g.where}</span>
                          <a href="${g.route}" class="btn btn-secondary btn-sm">Open Module</a>
                        </div>
                      </div>
                    </details>
                  `
                    )
                    .join("")}
                </div>`
              : renderEmptyState("No matching guides", "Try searching with another module name or keyword.")
          }
        </div>
      `;
    } else if (tab === "faq") {
      const q = helpState.faqSearch.trim().toLowerCase();
      const faqs = IdentityData.FAQS.filter((f) => !q || `${f.q} ${f.a}`.toLowerCase().includes(q));
      tabBody = `
        <div class="filter-toolbar">
          <div class="filter-search-wrap">
            <i data-lucide="search"></i>
            <input type="text" id="helpFaqSearch" class="form-control" placeholder="Search frequently asked questions..." value="${escapeAttr(helpState.faqSearch)}">
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.clearHelpSearch('faq')">Clear</button>
        </div>
        <div class="portal-card-body">
          ${
            faqs.length
              ? `<div style="display:flex; flex-direction:column; gap:10px;">
                  ${faqs
                    .map(
                      (f) => `
                    <details style="border:1px solid var(--border-color); border-radius:var(--border-radius); padding:10px 14px; background:#FFFFFF;">
                      <summary style="cursor:pointer; font-weight:600; font-size:13px; color:var(--text-primary);">${f.q}</summary>
                      <p style="margin-top:8px; font-size:12.5px; color:var(--text-secondary); line-height:1.6;">${f.a}</p>
                    </details>
                  `
                    )
                    .join("")}
                </div>`
              : renderEmptyState("No matching FAQs", "Try searching with another keyword.")
          }
        </div>
      `;
    } else if (tab === "tickets") {
      const q = helpState.ticketSearch.trim().toLowerCase();
      const filtered = myTickets.filter((t) => {
        if (helpState.ticketStatus !== "All" && t.status !== helpState.ticketStatus) return false;
        if (helpState.ticketPriority !== "All" && t.priority !== helpState.ticketPriority) return false;
        if (q && !`${t.id} ${t.subject} ${t.relatedModule} ${t.category}`.toLowerCase().includes(q)) return false;
        return true;
      });

      tabBody = `
        <div class="filter-toolbar">
          <div class="filter-search-wrap">
            <i data-lucide="search"></i>
            <input type="text" id="helpTicketSearch" class="form-control" placeholder="Search by Ticket ID, Subject, or Module..." value="${escapeAttr(helpState.ticketSearch)}">
          </div>
          <select id="helpTicketStatus" class="filter-select" aria-label="Filter by status">
            <option value="All" ${helpState.ticketStatus === "All" ? "selected" : ""}>All Statuses</option>
            <option value="Open" ${helpState.ticketStatus === "Open" ? "selected" : ""}>Open</option>
            <option value="In Progress" ${helpState.ticketStatus === "In Progress" ? "selected" : ""}>In Progress</option>
            <option value="Awaiting Your Response" ${helpState.ticketStatus === "Awaiting Your Response" ? "selected" : ""}>Awaiting Your Response</option>
            <option value="Resolved" ${helpState.ticketStatus === "Resolved" ? "selected" : ""}>Resolved</option>
            <option value="Closed" ${helpState.ticketStatus === "Closed" ? "selected" : ""}>Closed</option>
          </select>
          <select id="helpTicketPriority" class="filter-select" aria-label="Filter by priority">
            <option value="All" ${helpState.ticketPriority === "All" ? "selected" : ""}>All Priorities</option>
            <option value="Low" ${helpState.ticketPriority === "Low" ? "selected" : ""}>Low</option>
            <option value="Medium" ${helpState.ticketPriority === "Medium" ? "selected" : ""}>Medium</option>
            <option value="High" ${helpState.ticketPriority === "High" ? "selected" : ""}>High</option>
            <option value="Urgent" ${helpState.ticketPriority === "Urgent" ? "selected" : ""}>Urgent</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.clearHelpSearch('tickets')">Clear Filters</button>
          <a href="#help/new-ticket" class="btn btn-primary btn-sm">Raise Ticket</a>
        </div>
        <div class="portal-card-body p-0">
          ${
            filtered.length
              ? `
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Subject</th>
                    <th>Related Module</th>
                    <th>Priority</th>
                    <th>Submitted Date</th>
                    <th>Last Updated</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (t) => `
                    <tr>
                      <td class="font-mono">${t.id}</td>
                      <td><strong>${t.subject}</strong></td>
                      <td>${t.relatedModule}</td>
                      <td>${priorityBadge(t.priority === "Urgent" ? "High" : t.priority)}</td>
                      <td class="font-mono">${t.submittedDate}</td>
                      <td class="font-mono">${t.lastUpdated}</td>
                      <td>${statusBadge(t.status)}</td>
                      <td>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="App.openSupportTicketDetail('${t.id}')">View Details</button>
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `
              : renderEmptyState("No support tickets found", "Click Raise Ticket to submit a new support request.")
          }
        </div>
      `;
    } else {
      const c = IdentityData.SUPPORT_CONTACTS;
      tabBody = `
        <div class="portal-card-body">
          <div class="info-kv-grid" style="margin-top:0; margin-bottom:16px;">
            <div class="info-kv-item"><div class="info-kv-label">Support Email</div><div class="info-kv-value">${c.email}</div></div>
            <div class="info-kv-item"><div class="info-kv-label">Support Phone</div><div class="info-kv-value font-mono">${c.phone}</div></div>
            <div class="info-kv-item"><div class="info-kv-label">Support Hours</div><div class="info-kv-value">${c.hours}</div></div>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
            ${c.teams
              .map(
                (tm) => `
              <div style="padding:10px 12px; border:1px solid var(--border-color); border-radius:var(--radius-sm); background:var(--bg-surface-secondary); font-size:12.5px;">
                <strong>${tm.name}:</strong> ${tm.desc}
              </div>
            `
              )
              .join("")}
          </div>
          <a href="#help/new-ticket" class="btn btn-primary btn-sm">Raise Ticket</a>
        </div>
      `;
    }

    main.innerHTML = `
      <div class="dashboard-stack">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Help &amp; Support</h1>
            <p>Browse user guides, FAQs, or raise and track support tickets.</p>
          </div>
          <a href="#dashboard" class="btn btn-secondary btn-sm">
            <i data-lucide="arrow-left"></i>
            <span>Back to Dashboard</span>
          </a>
        </div>

        ${
          helpState.notice
            ? `<div class="alert-box ${helpState.noticeType === "error" ? "error" : "success"}" style="margin-bottom:0;"><i data-lucide="info"></i><span>${helpState.notice}</span></div>`
            : ""
        }

        <section class="portal-card">
          <div class="portal-tabs" role="tablist">
            <button type="button" class="portal-tab-btn ${tab === "guide" ? "active" : ""}" onclick="App.setHelpTab('guide')">User Guide</button>
            <button type="button" class="portal-tab-btn ${tab === "faq" ? "active" : ""}" onclick="App.setHelpTab('faq')">FAQ</button>
            <button type="button" class="portal-tab-btn ${tab === "tickets" ? "active" : ""}" onclick="App.setHelpTab('tickets')">Support Tickets <span class="tab-count-pill">${myTickets.length}</span></button>
            <button type="button" class="portal-tab-btn ${tab === "contact" ? "active" : ""}" onclick="App.setHelpTab('contact')">Contact Support</button>
          </div>
          ${tabBody}
        </section>
      </div>
    `;

    const gEl = document.getElementById("helpGuideSearch");
    const fEl = document.getElementById("helpFaqSearch");
    const tsEl = document.getElementById("helpTicketSearch");
    const stEl = document.getElementById("helpTicketStatus");
    const prEl = document.getElementById("helpTicketPriority");

    if (gEl) gEl.addEventListener("input", (e) => { helpState.guideSearch = e.target.value; renderHelp(); document.getElementById("helpGuideSearch")?.focus(); });
    if (fEl) fEl.addEventListener("input", (e) => { helpState.faqSearch = e.target.value; renderHelp(); document.getElementById("helpFaqSearch")?.focus(); });
    if (tsEl) tsEl.addEventListener("input", (e) => { helpState.ticketSearch = e.target.value; renderHelp(); document.getElementById("helpTicketSearch")?.focus(); });
    if (stEl) stEl.addEventListener("change", (e) => { helpState.ticketStatus = e.target.value; renderHelp(); });
    if (prEl) prEl.addEventListener("change", (e) => { helpState.ticketPriority = e.target.value; renderHelp(); });

    if (window.lucide) lucide.createIcons();
  }

  function clearHelpSearch(which) {
    if (which === "guide") helpState.guideSearch = "";
    else if (which === "faq") helpState.faqSearch = "";
    else {
      helpState.ticketSearch = "";
      helpState.ticketStatus = "All";
      helpState.ticketPriority = "All";
    }
    renderHelp();
  }

  function openSupportTicketDetail(ticketId) {
    window.location.hash = `#help/ticket/${ticketId}`;
  }

  function renderNewTicketForm() {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const prof = IdentityData.getUserSettings().profile;

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Raise Support Ticket</h1>
            <p>Do not include sensitive patient details, passwords, OTPs, or identity documents.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setHelpTab('tickets'); window.location.hash='#help';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Support Tickets</span>
          </button>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="life-buoy"></i><span>New Support Ticket</span></div></div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0; margin-bottom:16px;">
              <div class="info-kv-item"><div class="info-kv-label">Requester</div><div class="info-kv-value">${prof.fullName}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Employee ID</div><div class="info-kv-value font-mono">${prof.employeeId}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Role</div><div class="info-kv-value">${prof.role}</div></div>
            </div>

            <div id="tktFormError" class="alert-box error hidden"><i data-lucide="alert-circle"></i><span id="tktFormErrorText"></span></div>
            <form id="raiseTicketForm" class="login-form">
              <div class="form-group">
                <label for="tktSubject">Subject (Required)</label>
                <input type="text" id="tktSubject" class="form-control" placeholder="Brief summary of the issue">
              </div>
              <div class="form-group">
                <label for="tktModule">Related Module</label>
                <select id="tktModule" class="form-control">
                  <option value="Identity Dashboard">Identity Dashboard</option>
                  <option value="Patient Identity Verification">Patient Identity Verification</option>
                  <option value="Duplicate Detection">Duplicate Detection</option>
                  <option value="Identity Merge">Identity Merge</option>
                  <option value="Identity Split & Recovery">Identity Split &amp; Recovery</option>
                  <option value="Professional Affiliations">Professional Affiliations</option>
                  <option value="Reports & Audit">Reports &amp; Audit</option>
                  <option value="Access Requests">Access Requests</option>
                  <option value="Settings">Settings</option>
                </select>
              </div>
              <div class="form-group">
                <label for="tktCategory">Issue Category (Required)</label>
                <select id="tktCategory" class="form-control">
                  <option value="">Select category...</option>
                  <option value="Login & Password">Login &amp; Password</option>
                  <option value="Identity Verification">Identity Verification</option>
                  <option value="Duplicate Records">Duplicate Records</option>
                  <option value="Merge & Recovery">Merge &amp; Recovery</option>
                  <option value="Professional Affiliations">Professional Affiliations</option>
                  <option value="Access Requests">Access Requests</option>
                  <option value="Reports">Reports</option>
                  <option value="Technical Issue">Technical Issue</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="form-group">
                <label for="tktPriority">Priority</label>
                <select id="tktPriority" class="form-control">
                  <option value="Low">Low</option>
                  <option value="Medium" selected>Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div class="form-group">
                <label for="tktDescription">Description (Required)</label>
                <textarea id="tktDescription" class="form-control" style="height:82px; padding:8px 10px;" placeholder="Describe your question or issue without sensitive patient data..."></textarea>
              </div>
              <div class="form-group">
                <label for="tktAttachment">Attachment Reference (Optional)</label>
                <input type="text" id="tktAttachment" class="form-control" placeholder="e.g. screenshot-ref.png">
              </div>
              <div class="auth-actions-row">
                <button type="submit" class="btn btn-primary">Submit Ticket</button>
                <button type="button" class="btn btn-secondary" onclick="App.setHelpTab('tickets'); window.location.hash='#help';">Cancel</button>
              </div>
            </form>
          </div>
        </section>
      </div>
    `;

    document.getElementById("raiseTicketForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const res = IdentityData.createSupportTicket({
        subject: document.getElementById("tktSubject").value,
        relatedModule: document.getElementById("tktModule").value,
        category: document.getElementById("tktCategory").value,
        priority: document.getElementById("tktPriority").value,
        description: document.getElementById("tktDescription").value,
        attachmentRef: document.getElementById("tktAttachment").value.trim()
      });
      if (!res.ok) {
        document.getElementById("tktFormErrorText").textContent = res.message;
        document.getElementById("tktFormError").classList.remove("hidden");
        return;
      }
      helpState.activeTab = "tickets";
      helpState.noticeType = "success";
      helpState.notice = `Support ticket ${res.ticket.id} submitted.`;
      window.location.hash = "#help";
    });

    if (window.lucide) lucide.createIcons();
  }

  function renderTicketDetail(ticketId) {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const t = IdentityData.getSupportTicketById(ticketId);
    if (!t) {
      main.innerHTML = renderEmptyState("Ticket not found", "Return to Support Tickets.");
      return;
    }

    main.innerHTML = `
      <div class="verification-layout">
        <div class="page-header-bar" style="margin-bottom:0;">
          <div>
            <h1>Support Ticket ${t.id}</h1>
            <p>${t.subject}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.setHelpTab('tickets'); window.location.hash='#help';">
            <i data-lucide="arrow-left"></i>
            <span>Back to Tickets</span>
          </button>
        </div>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="life-buoy"></i><span>Ticket Information</span></div>
            ${statusBadge(t.status)}
          </div>
          <div class="portal-card-body">
            <div class="info-kv-grid" style="margin-top:0;">
              <div class="info-kv-item"><div class="info-kv-label">Ticket ID</div><div class="info-kv-value font-mono">${t.id}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Related Module</div><div class="info-kv-value">${t.relatedModule}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Priority</div><div class="info-kv-value">${t.priority}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Assigned Team</div><div class="info-kv-value">${t.assignedTeam}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Submitted Date</div><div class="info-kv-value font-mono">${t.submittedDate}</div></div>
              <div class="info-kv-item"><div class="info-kv-label">Attachment Ref</div><div class="info-kv-value">${t.attachmentRef}</div></div>
            </div>
            <div style="margin-top:12px; font-size:12.5px; color:var(--text-secondary);">
              <strong style="color:var(--text-primary);">Description:</strong> ${t.description}
            </div>
          </div>
        </section>

        <section class="portal-card placeholder-panel">
          <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="message-square"></i><span>Conversation History</span></div></div>
          <div class="portal-card-body">
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
              ${t.conversation
                .map(
                  (c) => `
                <div style="padding:10px 12px; border:1px solid var(--border-color); border-radius:var(--radius-sm); background:var(--bg-surface-secondary);">
                  <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-secondary); margin-bottom:4px;">
                    <strong>${c.sender}</strong>
                    <span class="font-mono">${c.time}</span>
                  </div>
                  <div style="font-size:12.5px; color:var(--text-primary);">${c.message}</div>
                </div>
              `
                )
                .join("")}
            </div>

            <div id="tktReplyError" class="alert-box error hidden"><i data-lucide="alert-circle"></i><span id="tktReplyErrorText"></span></div>
            <div class="form-group" style="margin-bottom:12px;">
              <label for="tktReplyInput" style="display:block; font-size:12px; font-weight:500; margin-bottom:4px;">Reply to Support Team</label>
              <textarea id="tktReplyInput" class="form-control" style="height:72px; padding:8px 10px;" placeholder="Enter additional details or reply..."></textarea>
            </div>
            <div class="auth-actions-row" style="flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" onclick="App.sendTicketReply('${t.id}')">Send Reply</button>
              ${t.status !== "Resolved" && t.status !== "Closed" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.changeTicketStatus('${t.id}', 'Resolved')">Confirm Resolution</button>` : ""}
              ${t.status === "Resolved" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.changeTicketStatus('${t.id}', 'Closed')">Close Ticket</button>` : ""}
              ${t.status === "Resolved" || t.status === "Closed" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.changeTicketStatus('${t.id}', 'Open')">Reopen Ticket</button>` : ""}
            </div>
          </div>
        </section>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function sendTicketReply(ticketId) {
    const msg = document.getElementById("tktReplyInput")?.value || "";
    const res = IdentityData.replySupportTicket(ticketId, msg);
    if (!res.ok) {
      document.getElementById("tktReplyErrorText").textContent = res.message;
      document.getElementById("tktReplyError").classList.remove("hidden");
      return;
    }
    renderTicketDetail(ticketId);
  }

  function changeTicketStatus(ticketId, newStatus) {
    IdentityData.updateSupportTicketStatus(ticketId, newStatus);
    renderTicketDetail(ticketId);
  }


  function escapeAttr(str) {
    return String(str || "").replace(/"/g, "&quot;");
  }

  function openModal(title, bodyHtml, footerHtml = "") {
    const overlay = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");
    if (!overlay || !titleEl || !bodyEl || !footerEl) return;

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml;
    overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  }


  function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
  }

  function setOnlineStatus(status) {
    const dot = document.getElementById("headerOnlineDot");
    const text = document.getElementById("headerOnlineText");
    const menu = document.getElementById("headerOnlineMenu");
    if (text) text.textContent = status;
    if (dot) dot.style.background = status === "Online" ? "#10B981" : "#9CA3AF";
    if (menu) menu.classList.add("hidden");
  }

  function init() {
    bindShellEvents();
    Auth.init();
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    navigate,
    syncUserHeader,
    selectDashboardKpi,
    scrollToAlerts,
    setDuplicateTab,
    runDuplicateDetection,
    openCompareRecords,
    handleDuplicateDecision,
    verifyFromComparison,
    goToVerifyFromCompare,
    sendConfirmedToMergeQueue,
    openMergeWorkspace,
    openMergeAuditDetail,
    verifyFromMerge,
    goToVerifyFromMerge,
    setMergeStep,
    selectMasterRecord,
    setConflictResolution,
    proceedToMergePreview,
    cancelMergeWorkspace,
    confirmAndExecuteMerge,
    openRecoveryRequestForm,
    openRecoveryWorkspace,
    submitRecoveryAuthorization,
    setRecoveryStep,
    setPostMergeAssignment,
    proceedToRecoveryPreview,
    confirmAndExecuteRecovery,
    openRecordDetail,
    updateAlertStatus,
    openVerificationDetail,
    setFieldCheck,
    runNationalIdCheck,
    setVerifyDecision,
    submitVerificationDecision,
    confirmSaveVerification,
    setAffiliationTab,
    openAffiliationReview,
    openActiveAffiliationDetail,
    openTransferFacility,
    openTransferReview,
    promptApproveAffiliation,
    confirmApproveAffiliation,
    promptRejectAffiliation,
    confirmRejectAffiliation,
    promptMoreInfoAffiliation,
    confirmMoreInfoAffiliation,
    confirmTransferDecision,
    setAuditTab,
    setAuditPage,
    openAuditDetail,
    setReportsAuditMainTab,
    onReportTypeChange,
    onReportPresetChange,
    setReportDate,
    setReportStatus,
    setReportPage,
    clearReportFilters,
    generateIdentityReport,
    exportReportExcel,
    exportReportPdfNotice,
    printIdentityReport,
    setAccessTab,
    toggleDemoApproverMode,
    openRequestAccessForm,
    openAccessApprovalReview,
    openRestrictedRecordView,
    openAccessHistoryDetail,
    confirmApproveAccess,
    promptRejectAccess,
    confirmRejectAccess,
    cancelAccessReq,
    endAccessEarly,
    promptRevokeAccess,
    confirmRevokeAccess,
    setSettingsTab,
    renderSettings,
    handleSettingsPhotoUpload,
    removeSettingsPhoto,
    confirmProfileContactSave,
    setHelpTab,
    clearHelpSearch,
    openSupportTicketDetail,
    sendTicketReply,
    changeTicketStatus,
    openModal,
    closeModal,
    setOnlineStatus
  };
})();
