/**
 * NURSE-LAB-FLOW.JS — Connected Nurse Portal Sample Collection, Barcode & Lab Handover Screens
 * Implements Flow A (IPD / Ward Patients):
 *   Doctor Order -> Lab Collection Tasks -> Pending Collection -> Patient Details ->
 *   Test Details -> Sample Collection (2-ID Verify) -> Barcode / Label ->
 *   Sample Handover (Send to Lab) -> Lab Receiving -> Collection History -> Lab Results
 */

const NurseLabFlow = {
  _search: "",
  _statusFilter: "all",
  _initSubscribed: false,

  _ensureSyncListener() {
    if (this._initSubscribed || !window.SharedLabFlow) return;
    this._initSubscribed = true;
    SharedLabFlow.onChange(() => {
      if (window.Navigation && Navigation.updateSidebarBadges) {
        Navigation.updateSidebarBadges();
      }
      if (window.Navigation && Navigation.currentPage === "medication-laboratory") {
        const body = document.getElementById("medLabTabBody");
        if (body && !document.querySelector(".modal-overlay:not(.hidden)")) {
          this.renderTabBody(body, this._currentTab || "collection-tasks");
          if (window.lucide) lucide.createIcons();
        }
      }
    });
  },

  _getCurrentNurseName() {
    try {
      const prof = window.DataStore && DataStore.getLabStaffProfile ? DataStore.getLabStaffProfile() : null;
      if (prof && prof.name) return prof.name;
      const np = DataStore.get() && DataStore.get().nurseProfile;
      if (np && np.name) return `${np.name}, RN`;
    } catch (e) {}
    return "Sarah Johnson, RN";
  },

  _getIpdOrders() {
    if (!window.SharedLabFlow) return [];
    return SharedLabFlow.getOrders().filter(o => o.careSetting === "IPD");
  },

  getPendingCollectionCount() {
    return this._getIpdOrders().filter(
      o => o.orderStatus === "Ordered" || o.orderStatus === "Pending Collection" || o.sampleStatus === "Recollection Required"
    ).length;
  },

  renderPage(container, params = {}) {
    if (!container) return;
    this._ensureSyncListener();
    const validTabs = ["pending-collection", "sample-handover", "lab-results", "collection-history"];
    let tab = params.tab || "pending-collection";
    if (tab === "laboratory" || tab === "collection-tasks") tab = "pending-collection";
    if (!validTabs.includes(tab)) tab = "pending-collection";
    this._currentTab = tab;

    const ipdOrders = this._getIpdOrders();
    const pendingCount = ipdOrders.filter(o => o.orderStatus === "Ordered" || o.orderStatus === "Pending Collection" || o.sampleStatus === "Recollection Required").length;
    const handoverCount = ipdOrders.filter(o => o.orderStatus === "Collected" || o.orderStatus === "In Transit").length;
    const historyCount = ipdOrders.filter(o => o.collectedAt || o.orderStatus !== "Pending Collection").length;
    const resultsCount = SharedLabFlow.getOrders().filter(o => ["Awaiting Verification", "Verified", "Published"].includes(o.orderStatus)).length;

    const tabs = [
      { id: "pending-collection", label: "Pending Collection", icon: "syringe", badge: pendingCount },
      { id: "sample-handover", label: "Sample Handover", icon: "send", badge: handoverCount },
      { id: "lab-results", label: "Lab Results & Reports", icon: "file-check-2", badge: resultsCount },
      { id: "collection-history", label: "Collection History", icon: "history", badge: historyCount }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Lab Orders &amp; Sample Collection (IPD Flow A)</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Connected to Laboratory Portal queue &bull; Identity verification, barcoded draw, pneumatic handover &amp; published doctor reports.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <button type="button" class="btn btn-sm btn-secondary" onclick="NurseLabFlow.openStandingProtocolModal()">
            <i data-lucide="file-plus-2"></i> Standing Protocol Order
          </button>
          <button type="button" class="btn btn-sm btn-primary" onclick="NurseLabFlow.openRequestDoctorOrderModal()">
            <i data-lucide="stethoscope"></i> Request Doctor Order
          </button>
          <details style="position:relative; display:inline-block;">
            <summary class="btn btn-sm btn-secondary" style="list-style:none; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
              Prototype Demo Controls &#9662;
            </summary>
            <div style="position:absolute; right:0; top:100%; margin-top:4px; min-width:210px; background:#FFFFFF; border:1px solid #D1D5DB; border-radius:8px; box-shadow:0 8px 20px rgba(0,0,0,0.12); z-index:45; padding:6px; display:flex; flex-direction:column; gap:4px;">
              <button type="button" class="btn btn-sm btn-secondary" style="justify-content:flex-start;" onclick="this.closest('details').open=false; NurseLabFlow.openSimulateDoctorOrderModal()"><i data-lucide="plus"></i> Simulate Doctor Order</button>
              <button type="button" class="btn btn-sm btn-secondary" style="justify-content:flex-start;" onclick="this.closest('details').open=false; ClinicalModule.openLabStaffProfileModal()"><i data-lucide="user-check"></i> Lab Staff Profile</button>
              <a href="/lab/" target="_blank" class="btn btn-sm btn-secondary" style="text-decoration:none; justify-content:flex-start;"><i data-lucide="external-link"></i> Open Lab Portal</a>
            </div>
          </details>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, tab, "medication-laboratory")}
      <div id="medLabTabBody"></div>
    `;

    const tabBody = document.getElementById("medLabTabBody");
    if (tabBody) {
      this.renderTabBody(tabBody, tab);
    }
    if (window.lucide) lucide.createIcons();
  },

  renderTabBody(body, tab) {
    if (!body || !window.SharedLabFlow) return;
    this._currentTab = tab;

    if (tab === "lab-results") {
      this._renderLabResultsTab(body);
      return;
    }

    const allIpd = this._getIpdOrders();
    const recollectList = allIpd.filter(o => o.sampleStatus === "Recollection Required" || o.sampleStatus === "Rejected");
    const pendingList = allIpd.filter(o => o.orderStatus === "Ordered" || o.orderStatus === "Pending Collection");
    const readyHandover = allIpd.filter(o => o.orderStatus === "Collected");
    const inTransit = allIpd.filter(o => o.orderStatus === "In Transit");
    const atLabOrDone = allIpd.filter(o => ["Received", "Processing", "Result Entered", "Awaiting Verification", "Verified", "Published"].includes(o.orderStatus));

    let rows = allIpd;
    if (tab === "pending-collection") {
      rows = pendingList;
    } else if (tab === "sample-handover") {
      rows = allIpd.filter(o => o.orderStatus === "Collected" || o.orderStatus === "In Transit");
    } else if (tab === "collection-history") {
      rows = allIpd.filter(o => o.collectedAt || o.orderStatus !== "Pending Collection" || o.recollectCount > 0);
    }

    if (this._statusFilter && this._statusFilter !== "all" && tab === "collection-tasks") {
      if (this._statusFilter === "recollect") {
        rows = rows.filter(o => o.sampleStatus === "Recollection Required" || o.sampleStatus === "Rejected");
      } else {
        rows = rows.filter(o => o.orderStatus === this._statusFilter);
      }
    }

    const q = (this._search || "").trim().toLowerCase();
    if (q) {
      rows = rows.filter(o =>
        `${o.id} ${o.barcode} ${o.patientName} ${o.mrn} ${o.testName} ${o.orderedBy} ${o.wardOrClinic} ${o.orderStatus} ${o.sampleStatus}`
          .toLowerCase()
          .includes(q)
      );
    }

    const bannerHtml = recollectList.length > 0 ? `
      <div style="background:#FEF2F2; border:1px solid #FECACA; border-left:4px solid #DC2626; border-radius:8px; padding:12px 16px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="font-size:12.5px; color:#991B1B;">
          <strong>⚠️ Lab Specimen Rejection / Recollection Required (${recollectList.length}):</strong>
          ${recollectList.map(r => `<code>${SharedLabFlow.esc(r.id)}</code> ${SharedLabFlow.esc(r.patientName)} (${SharedLabFlow.esc(r.rejectionReason || "Recollection Requested")})`).join(" &bull; ")}
        </div>
        <button type="button" class="btn btn-sm btn-primary" style="background:#DC2626; border-color:#DC2626;" onclick="NurseLabFlow.openCollectModal('${SharedLabFlow.esc(recollectList[0].id)}')">
          <i data-lucide="refresh-cw"></i> Recollect ${SharedLabFlow.esc(recollectList[0].id)}
        </button>
      </div>
    ` : "";

    const kpiHtml = tab === "collection-tasks" ? `
      <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px; margin-bottom:14px;">
        <div class="portal-card" style="cursor:pointer;" onclick="Navigation.navigateTo('medication-laboratory', { tab: 'pending-collection' })">
          <div class="portal-card-body" style="padding:14px 16px;">
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:500;">Pending Collection (IPD)</div>
            <div style="font-size:22px; font-weight:700; color:#111827; margin:4px 0 2px;">${pendingList.length}</div>
            <div style="font-size:11px; color:var(--text-muted);">${recollectList.length} recollection required</div>
          </div>
        </div>
        <div class="portal-card" style="cursor:pointer;" onclick="Navigation.navigateTo('medication-laboratory', { tab: 'sample-handover' })">
          <div class="portal-card-body" style="padding:14px 16px;">
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:500;">Collected · Ready Handover</div>
            <div style="font-size:22px; font-weight:700; color:#0369A1; margin:4px 0 2px;">${readyHandover.length}</div>
            <div style="font-size:11px; color:var(--text-muted);">Barcoded &amp; ready to send</div>
          </div>
        </div>
        <div class="portal-card" style="cursor:pointer;" onclick="Navigation.navigateTo('medication-laboratory', { tab: 'sample-handover' })">
          <div class="portal-card-body" style="padding:14px 16px;">
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:500;">In Transit to Laboratory</div>
            <div style="font-size:22px; font-weight:700; color:#5B21B6; margin:4px 0 2px;">${inTransit.length}</div>
            <div style="font-size:11px; color:var(--text-muted);">In Lab Receiving Queue</div>
          </div>
        </div>
        <div class="portal-card" style="cursor:pointer;" onclick="Navigation.navigateTo('medication-laboratory', { tab: 'collection-history' })">
          <div class="portal-card-body" style="padding:14px 16px;">
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:500;">Received / Processing / Done</div>
            <div style="font-size:22px; font-weight:700; color:#15803D; margin:4px 0 2px;">${atLabOrDone.length}</div>
            <div style="font-size:11px; color:var(--text-muted);">Synced with Lab Portal</div>
          </div>
        </div>
      </div>
    ` : "";

    const filterHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:240px;">
          <input type="text" placeholder="Search order ID, barcode, patient, MRN, test..." value="${SharedLabFlow.esc(this._search)}"
            oninput="NurseLabFlow.setSearch(this.value)"
            style="height:34px; padding:0 12px; font-size:12.5px; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; width:100%; max-width:320px; font-family:inherit;">
          ${tab === "collection-tasks" ? `
            <select onchange="NurseLabFlow.setStatusFilter(this.value)" style="height:34px; padding:0 10px; font-size:12.5px; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; font-family:inherit;">
              <option value="all" ${this._statusFilter === "all" ? "selected" : ""}>All IPD Order Statuses (${allIpd.length})</option>
              <option value="recollect" ${this._statusFilter === "recollect" ? "selected" : ""}>Recollection Required (${recollectList.length})</option>
              ${SharedLabFlow.ORDER_STATUSES.map(st => `<option value="${st}" ${this._statusFilter === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          ` : ""}
        </div>
        <div style="font-size:12px; color:var(--text-secondary);">
          Connected Queue: <strong>Nurse (IPD Ward)</strong> &harr; <strong>Laboratory Portal</strong>
        </div>
      </div>
    `;

    const tableTitleMap = {
      "collection-tasks": "Lab Collection Tasks (IPD Ward Queue)",
      "pending-collection": "Pending Sample Collection Queue",
      "sample-handover": "Sample Handover & Lab Dispatch Queue",
      "collection-history": "IPD Sample Collection History & Status"
    };

    const tableHtml = `
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="portal-card-title">
            <i data-lucide="flask-conical"></i> ${tableTitleMap[tab] || "Lab Orders"} (${rows.length})
          </div>
          <span class="secondary-info">Collector Assignment: <strong>IPD &rarr; Nurse</strong> (Handover to Lab Receiving)</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Order &amp; Barcode</th>
                  <th>Patient Details</th>
                  <th>Test &amp; Sample Details</th>
                  <th>Priority</th>
                  <th>Order Status</th>
                  <th>Sample Status</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length === 0 ? `
                  <tr>
                    <td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">
                      No orders in this queue right now. Click <strong>Simulate Doctor Lab Order</strong> above to test a new IPD order.
                    </td>
                  </tr>
                ` : rows.map(o => this._renderOrderRow(o)).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    body.innerHTML = bannerHtml + kpiHtml + filterHtml + tableHtml;
    if (window.lucide) lucide.createIcons();
  },

  _renderOrderRow(o) {
    const id = SharedLabFlow.esc(o.id);
    const isAwaitingAuth = o.authorizationStatus === "Awaiting Doctor Approval";
    const isRecollect = o.sampleStatus === "Recollection Required" || o.sampleStatus === "Rejected";
    const needsCollect = !isAwaitingAuth && (o.orderStatus === "Ordered" || o.orderStatus === "Pending Collection");
    const needsHandover = o.orderStatus === "Collected";
    const isPublished = o.orderStatus === "Published";
    const isStat = o.priority === "STAT";

    let primaryBtn = "";
    if (isAwaitingAuth) {
      primaryBtn = `
        <button type="button" class="btn btn-sm btn-primary" style="background:#D97706; border-color:#D97706;" onclick="NurseLabFlow.doctorApproveOrderAction('${id}')">
          <i data-lucide="check-circle" style="width:13px; height:13px;"></i> Doctor Approve Order
        </button>
      `;
    } else if (needsCollect) {
      primaryBtn = `
        <button type="button" class="btn btn-sm btn-primary" style="${isRecollect ? "background:#DC2626; border-color:#DC2626;" : ""}" onclick="NurseLabFlow.openCollectModal('${id}')">
          <i data-lucide="syringe" style="width:13px; height:13px;"></i> ${isRecollect ? "Recollect" : "Collect Specimen"}
        </button>
      `;
    } else if (needsHandover) {
      primaryBtn = `
        <button type="button" class="btn btn-sm btn-primary" style="background:#0284C7; border-color:#0284C7;" onclick="NurseLabFlow.openHandoverModal('${id}')">
          <i data-lucide="send" style="width:13px; height:13px;"></i> Label &amp; Send
        </button>
      `;
    } else if (isPublished) {
      primaryBtn = `
        <button type="button" class="btn btn-sm btn-primary" onclick="NurseLabFlow.openDoctorReportModal('${id}')">
          <i data-lucide="file-text" style="width:13px; height:13px;"></i> ${o.doctorNotifiedAt ? "View Report" : "Review & Notify MD"}
        </button>
      `;
    } else {
      primaryBtn = `
        <button type="button" class="btn btn-sm btn-secondary" onclick="NurseLabFlow.openTestDetailsModal('${id}')">
          <i data-lucide="activity" style="width:13px; height:13px;"></i> Track Lab Status
        </button>
      `;
    }

    const authType = o.authorizationType || "Existing Doctor Order";
    const authPill = isAwaitingAuth
      ? `<span style="display:inline-block; margin-top:2px; font-size:10px; padding:1px 6px; border-radius:999px; background:#FEF3C7; color:#92400E; font-weight:600;">Awaiting Doctor Approval</span>`
      : `<span style="display:inline-block; margin-top:2px; font-size:10px; padding:1px 6px; border-radius:999px; background:#F3F4F6; color:#374151; font-weight:600;">${SharedLabFlow.esc(authType)}</span>`;

    return `
      <tr style="${isRecollect || o.isCritical ? "background:#FEF2F2;" : (isAwaitingAuth ? "background:#FFFBEB;" : "")}">
        <td>
          <div style="font-weight:700; font-family:monospace; color:#111827;">${id}</div>
          <div style="font-size:11px; font-family:monospace; color:#4B5563;">${SharedLabFlow.esc(o.barcode)}</div>
          <div class="secondary-info" style="font-size:10.5px;">${SharedLabFlow.esc(o.orderedAt)}</div>
        </td>
        <td>
          <a href="javascript:void(0)" onclick="NurseLabFlow.openPatientDetailsModal('${id}')" style="font-weight:600; color:#111827; text-decoration:underline; text-decoration-color:#D1D5DB;">
            ${SharedLabFlow.esc(o.patientName)}
          </a>
          <div class="secondary-info" style="font-size:11px;">${SharedLabFlow.esc(o.mrn)} &bull; DOB ${SharedLabFlow.esc(o.patientDob)}</div>
          <div class="secondary-info" style="font-size:11px;">${SharedLabFlow.esc(o.wardOrClinic)}</div>
        </td>
        <td>
          <a href="javascript:void(0)" onclick="NurseLabFlow.openTestDetailsModal('${id}')" style="font-weight:600; color:#111827; text-decoration:none;">
            ${SharedLabFlow.esc(o.testName)}
          </a>
          <div class="secondary-info" style="font-size:11px;">
            ${SharedLabFlow.esc(o.sampleType)} &bull; ${SharedLabFlow.esc(o.tubeType)}
            ${o.fastingRequired ? `<span style="color:#B91C1C; font-weight:600;">[Fasting]</span>` : ""}
          </div>
          <div class="secondary-info" style="font-size:11px;">Dr: ${SharedLabFlow.esc(o.orderedBy)} &bull; ${authPill}</div>
        </td>
        <td>
          <span class="badge-status" style="${isStat ? "background:#FEE2E2; color:#B91C1C; font-weight:700;" : "background:#F3F4F6; color:#374151;"}">
            ${SharedLabFlow.esc(o.priority)}
          </span>
        </td>
        <td>
          ${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}
          ${o.canisterCode && o.orderStatus === "In Transit" ? `<div class="secondary-info" style="font-size:10.5px; margin-top:2px;">${SharedLabFlow.esc(o.transportMethod)} (${SharedLabFlow.esc(o.canisterCode)})</div>` : ""}
        </td>
        <td>
          ${SharedLabFlow.renderStatusPill(o.sampleStatus, "sample")}
          ${isRecollect && o.rejectionReason ? `<div style="font-size:10.5px; color:#B91C1C; font-weight:600; margin-top:2px;">${SharedLabFlow.esc(o.rejectionReason)}</div>` : ""}
        </td>
        <td class="text-right" style="white-space:nowrap;">
          <div style="display:inline-flex; gap:6px; align-items:center;">
            ${primaryBtn}
            <button type="button" class="btn btn-sm btn-secondary" title="Barcode & Label" onclick="NurseLabFlow.openBarcodeModal('${id}')">
              <i data-lucide="qr-code" style="width:13px; height:13px;"></i> Label
            </button>
            <button type="button" class="btn btn-sm btn-secondary" title="Test Details & Pipeline" onclick="NurseLabFlow.openTestDetailsModal('${id}')">
              <i data-lucide="eye" style="width:13px; height:13px;"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  },

  _renderLabResultsTab(body) {
    const orders = SharedLabFlow.getOrders().filter(o =>
      ["Result Entered", "Awaiting Verification", "Verified", "Published"].includes(o.orderStatus)
    );

    body.innerHTML = `
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title"><i data-lucide="file-check-2"></i> Published Reports &amp; Results Pipeline (${orders.length})</div>
          <span class="secondary-info">Synced live with Laboratory Pathologist Verification</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Order &amp; Barcode</th>
                  <th>Patient (${orders.length})</th>
                  <th>Test Name</th>
                  <th>Entered Result &amp; Flag</th>
                  <th>Order Status</th>
                  <th>Verified By</th>
                  <th class="text-right">Report View</th>
                </tr>
              </thead>
              <tbody>
                ${orders.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">No lab results entered or published yet.</td></tr>
                ` : orders.map(o => `
                  <tr style="${o.isCritical ? "background:#FEF2F2;" : ""}">
                    <td>
                      <div style="font-weight:700; font-family:monospace;">${SharedLabFlow.esc(o.id)}</div>
                      <div class="secondary-info" style="font-size:11px;">${SharedLabFlow.esc(o.careSetting)} &bull; ${SharedLabFlow.esc(o.barcode)}</div>
                    </td>
                    <td>
                      <strong>${SharedLabFlow.esc(o.patientName)}</strong>
                      <div class="secondary-info">${SharedLabFlow.esc(o.mrn)} &bull; ${SharedLabFlow.esc(o.wardOrClinic)}</div>
                    </td>
                    <td>
                      <div style="font-weight:600;">${SharedLabFlow.esc(o.testName)}</div>
                      <div class="secondary-info">Ref: ${SharedLabFlow.esc(o.refRange)}</div>
                    </td>
                    <td>
                      <div style="font-weight:700; color:${o.isCritical ? "#B91C1C" : "#111827"};">${SharedLabFlow.esc(o.resultValue || "Pending")}</div>
                      <div class="secondary-info">${SharedLabFlow.esc(o.resultFlag || "")} ${o.isCritical ? "⚠️ CRITICAL" : ""}</div>
                    </td>
                    <td>${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}</td>
                    <td>
                      <div>${SharedLabFlow.esc(o.verifiedBy || "Awaiting Sign-Off")}</div>
                      <div class="secondary-info">${SharedLabFlow.esc(o.publishedAt || o.verifiedAt || "")}</div>
                    </td>
                    <td class="text-right" style="white-space:nowrap;">
                      ${o.orderStatus === "Published"
                        ? `<button type="button" class="btn btn-sm btn-primary" onclick="NurseLabFlow.openDoctorReportModal('${SharedLabFlow.esc(o.id)}')"><i data-lucide="file-text"></i> Doctor Report View</button>`
                        : `<button type="button" class="btn btn-sm btn-secondary" onclick="NurseLabFlow.openTestDetailsModal('${SharedLabFlow.esc(o.id)}')">Track Status</button>`
                      }
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  setSearch(val) {
    this._search = val;
    const body = document.getElementById("medLabTabBody");
    if (body) this.renderTabBody(body, this._currentTab || "collection-tasks");
  },

  setStatusFilter(val) {
    this._statusFilter = val;
    const body = document.getElementById("medLabTabBody");
    if (body) this.renderTabBody(body, this._currentTab || "collection-tasks");
  },

  // -------------------------------------------------------------------------
  // MODAL 1: PATIENT DETAILS (Identity Verification Context)
  // -------------------------------------------------------------------------
  openPatientDetailsModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    App.openModal(
      `Patient Details — ${o.patientName}`,
      `
        <div style="font-size:13px; line-height:1.6;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:15px; color:#111827;">${SharedLabFlow.esc(o.patientName)}</strong>
              <span style="font-size:11px; padding:2px 8px; border-radius:999px; background:#111827; color:#FFF; font-weight:600;">${SharedLabFlow.esc(o.careSetting)}</span>
            </div>
            <div style="color:#4B5563; font-size:12px; margin-top:4px;">
              Patient ID: <code>${SharedLabFlow.esc(o.patientId)}</code> &bull; MRN: <code>${SharedLabFlow.esc(o.mrn)}</code> &bull; DOB: <strong>${SharedLabFlow.esc(o.patientDob)}</strong> (${o.age}y ${SharedLabFlow.esc(o.gender)})
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px;">
            <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
              <div style="font-size:11px; color:#6B7280;">Ward / Bed Location</div>
              <div style="font-weight:600;">${SharedLabFlow.esc(o.wardOrClinic)}</div>
            </div>
            <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
              <div style="font-size:11px; color:#6B7280;">Ordering Physician</div>
              <div style="font-weight:600;">${SharedLabFlow.esc(o.orderedBy)}</div>
            </div>
            <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
              <div style="font-size:11px; color:#6B7280;">Primary Diagnosis</div>
              <div style="font-weight:600;">${SharedLabFlow.esc(o.diagnosis)}</div>
            </div>
            <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
              <div style="font-size:11px; color:#6B7280;">Recorded Allergies</div>
              <div style="font-weight:600; color:#B91C1C;">${SharedLabFlow.esc(o.allergies)}</div>
            </div>
          </div>
          <div style="padding:10px 12px; border-radius:6px; background:${o.identityVerified ? "#F0FDF4" : "#FFFBEB"}; border:1px solid ${o.identityVerified ? "#BBF7D0" : "#FDE68A"}; font-size:12px;">
            <strong>2-Identifier Status:</strong> ${o.identityVerified ? `Verified (${(o.verifiedIdentifiers || []).join(", ")})` : "Pending verification prior to bedside phlebotomy."}
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="NurseLabFlow.openTestDetailsModal('${SharedLabFlow.esc(o.id)}', true)">Test Details</button>
        ${(o.orderStatus === "Pending Collection" || o.orderStatus === "Ordered")
          ? `<button class="btn btn-primary" onclick="NurseLabFlow.openCollectModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="syringe"></i> Collect Sample</button>`
          : ""}
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // MODAL 2: TEST DETAILS & FULL STATUS TIMELINE
  // -------------------------------------------------------------------------
  openTestDetailsModal(orderId, pushStep = false) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;

    App.openModal(
      `Test Details & Lifecycle — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:14.5px; color:#111827;">${SharedLabFlow.esc(o.testName)}</strong>
              <div style="display:flex; gap:6px;">
                ${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}
                ${SharedLabFlow.renderStatusPill(o.sampleStatus, "sample")}
              </div>
            </div>
            <div style="font-size:12px; color:#4B5563; margin-top:4px;">
              Patient: <strong>${SharedLabFlow.esc(o.patientName)}</strong> (${SharedLabFlow.esc(o.mrn)}) &bull; Barcode: <code>${SharedLabFlow.esc(o.barcode)}</code>
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <div style="font-size:11px; font-weight:700; color:#4B5563; margin-bottom:6px; text-transform:uppercase;">Connected Order Pipeline</div>
            ${SharedLabFlow.renderPipelineBar(o)}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; font-size:12px;">
            <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
              <div style="color:#6B7280; font-size:11px;">Sample Type &amp; Container</div>
              <div style="font-weight:600;">${SharedLabFlow.esc(o.sampleType)}</div>
              <div><code>${SharedLabFlow.esc(o.tubeType)}</code></div>
            </div>
            <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
              <div style="color:#6B7280; font-size:11px;">Prep &amp; Clinical Notes</div>
              <div>Fasting: <strong>${o.fastingRequired ? "Required (NPO 8-12h)" : "Not Required"}</strong></div>
              <div>${SharedLabFlow.esc(o.clinicalNotes || "Standard specimen collection protocol")}</div>
            </div>
          </div>

          ${o.rejectionReason ? `
            <div style="padding:10px 12px; background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; color:#991B1B; font-size:12px; margin-bottom:14px;">
              <strong>Rejection / Recollection Reason:</strong> ${SharedLabFlow.esc(o.rejectionReason)}<br>
              ${SharedLabFlow.esc(o.rejectionNotes)}
            </div>
          ` : ""}

          <div style="font-size:11.5px; font-weight:700; color:#374151; margin-bottom:6px;">Connected Audit Trail:</div>
          <div style="max-height:175px; overflow-y:auto; border:1px solid #E5E7EB; border-radius:6px; padding:8px 12px; background:#FFFFFF;">
            ${(o.timeline || []).map(t => `
              <div style="padding:5px 0; border-bottom:1px dashed #F3F4F6; font-size:11.5px;">
                <span style="color:#6B7280; font-family:monospace;">${SharedLabFlow.esc(t.at)}</span> &bull;
                <strong>${SharedLabFlow.esc(t.actor)}:</strong> ${SharedLabFlow.esc(t.event)}
              </div>
            `).join("")}
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="NurseLabFlow.openBarcodeModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="qr-code"></i> Barcode / Label</button>
        ${(o.orderStatus === "Pending Collection" || o.orderStatus === "Ordered")
          ? `<button class="btn btn-primary" onclick="NurseLabFlow.openCollectModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="syringe"></i> Collect Sample</button>`
          : o.orderStatus === "Collected"
          ? `<button class="btn btn-primary" onclick="NurseLabFlow.openHandoverModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="send"></i> Send Sample to Lab</button>`
          : o.orderStatus === "Published"
          ? `<button class="btn btn-primary" onclick="NurseLabFlow.openDoctorReportModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="file-text"></i> View Final Report</button>`
          : ""
        }
      `,
      { pushStep, onRestore: () => NurseLabFlow.openTestDetailsModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // MODAL 3: SAMPLE COLLECTION (2-ID Verification + Barcode Generation)
  // -------------------------------------------------------------------------
  openCollectModal(orderId, pushStep = false) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const nurseName = this._getCurrentNurseName();

    App.openModal(
      `Sample Collection — ${o.id} (${o.patientName})`,
      `
        <div style="font-size:13px; line-height:1.55;">
          ${o.rejectionReason ? `
            <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:10px 12px; margin-bottom:12px; color:#991B1B; font-size:12px;">
              <strong>Recollection Alert:</strong> Previous sample rejected for <em>${SharedLabFlow.esc(o.rejectionReason)}</em>. A new replacement barcode will be generated.
            </div>
          ` : ""}

          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
            <div style="font-weight:700; color:#111827;">${SharedLabFlow.esc(o.testName)}</div>
            <div style="font-size:12px; color:#4B5563; margin-top:3px;">
              Patient: <strong>${SharedLabFlow.esc(o.patientName)}</strong> &bull; DOB: <strong>${SharedLabFlow.esc(o.patientDob)}</strong> &bull; MRN: <code>${SharedLabFlow.esc(o.mrn)}</code>
            </div>
            <div style="font-size:12px; color:#4B5563; margin-top:2px;">
              Required Specimen: <strong>${SharedLabFlow.esc(o.sampleType)}</strong> &bull; Container: <code>${SharedLabFlow.esc(o.tubeType)}</code>
            </div>
          </div>

          <div style="font-weight:700; color:#111827; margin-bottom:8px;">1. Verify Patient Identity (Mandatory 2 Identifiers)</div>
          <div class="form-group">
            <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
              <input type="checkbox" id="nurseIdCheckName">
              <span>Confirmed Patient Full Name (<strong>${SharedLabFlow.esc(o.patientName)}</strong>) &amp; Wristband MRN (<code>${SharedLabFlow.esc(o.mrn)}</code>)</span>
            </label>
          </div>
          <div class="form-group">
            <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
              <input type="checkbox" id="nurseIdCheckDob">
              <span>Confirmed Date of Birth (<strong>${SharedLabFlow.esc(o.patientDob)}</strong>) verbally with patient</span>
            </label>
          </div>
          ${o.fastingRequired ? `
            <div class="form-group">
              <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="nurseFastingCheck">
                <span>Confirmed strict NPO Fasting requirement met (8-12 hours)</span>
              </label>
            </div>
          ` : ""}

          <div style="font-weight:700; color:#111827; margin:12px 0 8px;">2. Draw Details &amp; Barcode Label</div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label>Collection Site</label>
              <select id="nurseCollectSite" class="form-control">
                <option value="Right median cubital vein">Right median cubital vein</option>
                <option value="Left median cubital vein">Left median cubital vein</option>
                <option value="Right radial artery (ABG)">Right radial artery (ABG)</option>
                <option value="Dorsal hand venous network">Dorsal hand venous network</option>
              </select>
            </div>
            <div class="form-group">
              <label>Volume Collected</label>
              <input type="text" id="nurseCollectVol" class="form-control" value="5.0 mL (Proper fill)">
            </div>
            <div class="form-group">
              <label>Collecting Nurse</label>
              <input type="text" id="nurseCollectStaff" class="form-control" value="${SharedLabFlow.esc(nurseName)}">
            </div>
            <div class="form-group">
              <label>Specimen Barcode</label>
              <input type="text" class="form-control" value="${SharedLabFlow.esc(o.barcode)}" disabled style="background:#F3F4F6; font-family:monospace; font-weight:700;">
            </div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="NurseLabFlow.confirmCollect('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="check-circle"></i> Mark Sample as Collected &amp; Generate Label
        </button>
      `,
      { pushStep }
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmCollect(orderId) {
    const mrnVerified = Boolean(document.getElementById("nurseIdCheckName")?.checked);
    const dobVerified = Boolean(document.getElementById("nurseIdCheckDob")?.checked);
    const fastingEl = document.getElementById("nurseFastingCheck");
    const fastingChecked = fastingEl ? Boolean(fastingEl.checked) : true;
    const site = document.getElementById("nurseCollectSite")?.value || "Right median cubital vein";
    const volume = document.getElementById("nurseCollectVol")?.value.trim() || "5.0 mL";
    const nurseName = document.getElementById("nurseCollectStaff")?.value.trim() || this._getCurrentNurseName();

    const res = SharedLabFlow.nurseVerifyAndCollect(orderId, {
      nurseName,
      dobVerified,
      mrnVerified,
      site,
      volume,
      fastingChecked
    });
    if (!res.ok) {
      App.showToast("Verification Required", res.error, "error");
      return;
    }

    if (window.DataStore && DataStore.logActivity) {
      DataStore.logActivity("Sample Collected", `${res.order.testName} collected for ${res.order.patientName} (${res.order.barcode})`, "laboratory");
    }
    App.closeModal();
    App.showToast("Sample Collected", `${res.order.barcode} collected. Opening barcode label & handover options.`, "success");
    if (window.Navigation && Navigation.updateSidebarBadges) Navigation.updateSidebarBadges();
    const body = document.getElementById("medLabTabBody");
    if (body) this.renderTabBody(body, this._currentTab || "collection-tasks");
    this.openBarcodeModal(orderId);
  },

  // -------------------------------------------------------------------------
  // MODAL 4: BARCODE / LABEL SCREEN (Generate, Scan Verify & Print)
  // -------------------------------------------------------------------------
  openBarcodeModal(orderId, pushStep = false) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const barcodeSvg = SharedLabFlow.renderBarcodeSvg(o.barcode);
    const qrSvg = SharedLabFlow.renderQrSvg(`${o.barcode}|${o.id}|${o.mrn}|${o.testName}`);

    App.openModal(
      `Barcode & Specimen Label — ${o.barcode}`,
      `
        <div id="printableNurseBarcodeCard" style="border:2px solid #111827; border-radius:10px; padding:14px; background:#FFFFFF; max-width:440px; margin:0 auto;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid #E5E7EB; padding-bottom:8px; margin-bottom:10px;">
            <div>
              <div style="font-size:10px; font-weight:700; text-transform:uppercase; color:#6B7280;">${SharedLabFlow.esc(o.facility)} · ${SharedLabFlow.esc(o.careSetting)}</div>
              <div style="font-size:15px; font-weight:700; color:#111827;">${SharedLabFlow.esc(o.patientName)}</div>
              <div style="font-size:11px; font-family:monospace; color:#374151;">${SharedLabFlow.esc(o.mrn)} · DOB ${SharedLabFlow.esc(o.patientDob)}</div>
            </div>
            <span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:700; background:${o.priority === "STAT" ? "#FEE2E2" : "#F3F4F6"}; color:${o.priority === "STAT" ? "#B91C1C" : "#111827"};">${SharedLabFlow.esc(o.priority)}</span>
          </div>
          <div style="font-size:12px; margin-bottom:10px;">
            <div><strong>Order:</strong> <code>${SharedLabFlow.esc(o.id)}</code> &bull; <strong>Ward:</strong> ${SharedLabFlow.esc(o.wardOrClinic)}</div>
            <div><strong>Test:</strong> ${SharedLabFlow.esc(o.testName)}</div>
            <div><strong>Tube:</strong> ${SharedLabFlow.esc(o.tubeType)}</div>
            <div><strong>Collected:</strong> ${SharedLabFlow.esc(o.collectedAt || "Pending")} ${o.collectedBy ? "by " + SharedLabFlow.esc(o.collectedBy) : ""}</div>
          </div>
          <div style="display:flex; gap:10px; align-items:center; border:1px solid #E5E7EB; border-radius:6px; padding:8px; background:#FAFAFA;">
            <div style="flex:1; text-align:center;">
              ${barcodeSvg}
              <div style="font-family:monospace; font-size:12px; font-weight:700; letter-spacing:0.08em; margin-top:4px;">${SharedLabFlow.esc(o.barcode)}</div>
            </div>
            <div style="border-left:1px solid #E5E7EB; padding-left:8px;">
              ${qrSvg}
            </div>
          </div>
        </div>
        <div style="margin-top:12px; text-align:center; font-size:12px; color:#4B5563;">
          Scan barcode at bedside prior to pneumatic dispatch. Status: <strong>${SharedLabFlow.esc(o.orderStatus)}</strong> / <strong>${SharedLabFlow.esc(o.sampleStatus)}</strong>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="window.print()"><i data-lucide="printer"></i> Print Label</button>
        ${o.orderStatus === "Collected"
          ? `<button class="btn btn-primary" onclick="NurseLabFlow.openHandoverModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="send"></i> Send Sample to Laboratory &rarr;</button>`
          : ""
        }
      `,
      { pushStep, onRestore: () => NurseLabFlow.openBarcodeModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // MODAL 5: SAMPLE HANDOVER (Send Sample to Lab Receiving Queue)
  // -------------------------------------------------------------------------
  openHandoverModal(orderId, pushStep = false) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const nurseName = this._getCurrentNurseName();
    const defaultCan = `CAN-${o.id.replace(/[^0-9]/g, "")}`;

    App.openModal(
      `Sample Handover to Laboratory — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:8px; padding:12px 14px; margin-bottom:14px; color:#1E40AF; font-size:12px;">
            <strong>Connected Handover:</strong> Dispatching this specimen immediately moves it to <code>Order Status: In Transit</code> &bull; <code>Sample Status: Sent to Lab</code> and places it directly in the <strong>Laboratory Portal Receiving Queue</strong>.
          </div>

          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; Barcode: <code>${SharedLabFlow.esc(o.barcode)}</code></div>
            <div><strong>Test:</strong> ${SharedLabFlow.esc(o.testName)} &bull; <strong>Sample:</strong> ${SharedLabFlow.esc(o.sampleType)}</div>
            <div><strong>Collected By:</strong> ${SharedLabFlow.esc(o.collectedBy || nurseName)} at ${SharedLabFlow.esc(o.collectedAt || "Now")}</div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label>Transport Method</label>
              <select id="handoverTransport" class="form-control">
                <option value="Pneumatic Tube Station #3">Pneumatic Tube Station #3</option>
                <option value="STAT Biohazard Hand Courier">STAT Biohazard Hand Courier</option>
                <option value="Chilled 2-8°C Wet Ice Carrier">Chilled 2-8°C Wet Ice Carrier</option>
              </select>
            </div>
            <div class="form-group">
              <label>Biohazard Canister / Pod Code</label>
              <input type="text" id="handoverCanister" class="form-control" value="${SharedLabFlow.esc(defaultCan)}">
            </div>
            <div class="form-group">
              <label>Thermal Condition</label>
              <select id="handoverTemp" class="form-control">
                <option value="Ambient (20-25°C)">Ambient (20-25°C)</option>
                <option value="Refrigerated (2-8°C)">Refrigerated (2-8°C)</option>
                <option value="Wet Ice Slurry">Wet Ice Slurry</option>
              </select>
            </div>
            <div class="form-group">
              <label>Handover Nurse</label>
              <input type="text" id="handoverNurse" class="form-control" value="${SharedLabFlow.esc(nurseName)}">
            </div>
          </div>
          <div class="form-group">
            <label>Handover Notes (Optional)</label>
            <input type="text" id="handoverNotes" class="form-control" placeholder="e.g., Barcode scanned prior to dispatch; biohazard seal intact">
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" style="background:#0284C7; border-color:#0284C7;" onclick="NurseLabFlow.confirmHandover('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="send"></i> Send Sample to Laboratory
        </button>
      `,
      { pushStep }
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmHandover(orderId) {
    const transportMethod = document.getElementById("handoverTransport")?.value || "Pneumatic Tube Station #3";
    const canisterCode = document.getElementById("handoverCanister")?.value.trim() || "";
    const tempCondition = document.getElementById("handoverTemp")?.value || "Ambient (20-25°C)";
    const nurseName = document.getElementById("handoverNurse")?.value.trim() || this._getCurrentNurseName();
    const notes = document.getElementById("handoverNotes")?.value.trim() || "";

    const res = SharedLabFlow.nurseHandoverSendToLab(orderId, {
      nurseName,
      transportMethod,
      canisterCode,
      tempCondition,
      notes
    });
    if (!res.ok) {
      App.showToast("Handover Error", res.error, "error");
      return;
    }

    if (window.DataStore && DataStore.logActivity) {
      DataStore.logActivity("Sample Handover to Lab", `${res.order.barcode} dispatched via ${transportMethod}`, "laboratory");
    }
    App.closeModal();
    App.showToast("Sent to Laboratory", `${res.order.barcode} is now In Transit in the Lab Tech Receiving Queue.`, "success");
    if (window.Navigation && Navigation.updateSidebarBadges) Navigation.updateSidebarBadges();
    const body = document.getElementById("medLabTabBody");
    if (body) this.renderTabBody(body, this._currentTab || "collection-tasks");
  },

  // -------------------------------------------------------------------------
  // MODAL 6: DOCTOR PORTAL REPORT PREVIEW (Published Report)
  // -------------------------------------------------------------------------
  openDoctorReportModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    App.openModal(
      `Doctor Portal Diagnostic Report — ${o.id}`,
      `
        <div style="border:1px solid #D1D5DB; border-radius:10px; padding:16px; background:#FFFFFF; font-size:13px; line-height:1.6;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #111827; padding-bottom:10px; margin-bottom:12px;">
            <div>
              <div style="font-size:11px; font-weight:700; color:#6B7280; text-transform:uppercase;">MEDORA DIAGNOSTIC REPORT · CAP / ISO 15189</div>
              <div style="font-size:16px; font-weight:700; color:#111827;">${SharedLabFlow.esc(o.testName)}</div>
              <div style="font-size:12px; color:#4B5563;">Ordering Physician: <strong>${SharedLabFlow.esc(o.orderedBy)}</strong> (${SharedLabFlow.esc(o.careSetting)})</div>
            </div>
            ${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:#F9FAFB; padding:10px 12px; border-radius:6px; margin-bottom:14px; font-size:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)})</div>
            <div><strong>Specimen Barcode:</strong> <code>${SharedLabFlow.esc(o.barcode)}</code></div>
            <div><strong>DOB / Gender:</strong> ${SharedLabFlow.esc(o.patientDob)} / ${SharedLabFlow.esc(o.gender)}</div>
            <div><strong>Published At:</strong> ${SharedLabFlow.esc(o.publishedAt || o.verifiedAt)}</div>
          </div>

          <table class="portal-table" style="margin-bottom:14px;">
            <thead>
              <tr>
                <th>Investigation</th>
                <th>Verified Result</th>
                <th>Reference Interval</th>
                <th>Flag</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>${SharedLabFlow.esc(o.testName)}</strong></td>
                <td style="font-weight:700; font-size:14px; color:${o.isCritical ? "#B91C1C" : "#111827"};">${SharedLabFlow.esc(o.resultValue || "N/A")}</td>
                <td>${SharedLabFlow.esc(o.refRange)}</td>
                <td><span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:700; background:${o.isCritical ? "#FEE2E2" : "#DCFCE7"}; color:${o.isCritical ? "#991B1B" : "#166534"};">${SharedLabFlow.esc(o.resultFlag || "Normal")}</span></td>
              </tr>
            </tbody>
          </table>

          <div style="font-size:12px; color:#374151; border-top:1px solid #E5E7EB; padding-top:8px;">
            <strong>Digitally Signed &amp; Verified By:</strong> ${SharedLabFlow.esc(o.verifiedBy || "Dr. Hannah Sterling, MD, FCAP")}<br>
            <strong>Collected By:</strong> ${SharedLabFlow.esc(o.collectedBy)} &bull; <strong>Analyzed By:</strong> ${SharedLabFlow.esc(o.enteredBy || o.assignedTech)}
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        ${o.orderStatus === "Published" && !o.doctorNotifiedAt
          ? `<button class="btn btn-secondary" style="border-color:#15803D; color:#15803D;" onclick="App.closeModal(); NurseLabFlow.openNotifyDoctorModal('${SharedLabFlow.esc(o.id)}')"><i data-lucide="bell-ring"></i> Review Result &amp; Notify Doctor</button>`
          : ""}
        <button class="btn btn-primary" onclick="window.print()"><i data-lucide="printer"></i> Print Doctor Report</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // MODAL 7: SIMULATE DOCTOR LAB TEST ORDER (Test IPD vs OPD routing live)
  // -------------------------------------------------------------------------
  openSimulateDoctorOrderModal() {
    App.openModal(
      "Doctor Portal — Create Connected Lab Test Order",
      `
        <form id="simDocOrderForm" onsubmit="NurseLabFlow.submitSimulatedDoctorOrder(event)">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#374151;">
            Select <strong>IPD (Flow A)</strong> to create a Nurse Sample Collection Task, or <strong>OPD (Flow B)</strong> to route directly into Lab Technician Pending Collection.
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label>Care Setting (Collection Flow)</label>
              <select id="simOrderSetting" class="form-control">
                <option value="IPD">IPD / Ward Patient (Flow A &rarr; Nurse Collects)</option>
                <option value="OPD">OPD Walk-in Patient (Flow B &rarr; Lab Tech Direct Collect)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Priority</label>
              <select id="simOrderPriority" class="form-control">
                <option value="STAT">STAT</option>
                <option value="Urgent">Urgent</option>
                <option value="Routine">Routine</option>
              </select>
            </div>
            <div class="form-group">
              <label>Patient Name</label>
              <input type="text" id="simOrderPatient" class="form-control" value="Rahul Sharma" required>
            </div>
            <div class="form-group">
              <label>Ward / Clinic Location</label>
              <input type="text" id="simOrderLoc" class="form-control" value="Ward 2 · Bed 204-A">
            </div>
            <div class="form-group">
              <label>Laboratory Test Name</label>
              <input type="text" id="simOrderTest" class="form-control" value="C-Reactive Protein (CRP) Quantitative" required>
            </div>
            <div class="form-group">
              <label>Sample Type &amp; Tube</label>
              <input type="text" id="simOrderSample" class="form-control" value="Serum (Gold Top SST 5mL)" required>
            </div>
          </div>
          <div class="form-group">
            <label>Ordering Physician</label>
            <input type="text" id="simOrderDoc" class="form-control" value="Dr. Sarah Bennett, MD">
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('simDocOrderForm').requestSubmit()">
          <i data-lucide="plus"></i> Create Lab Test Order
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  submitSimulatedDoctorOrder(e) {
    e.preventDefault();
    const careSetting = document.getElementById("simOrderSetting")?.value || "IPD";
    const priority = document.getElementById("simOrderPriority")?.value || "Routine";
    const patientName = document.getElementById("simOrderPatient")?.value.trim() || "Patient";
    const wardOrClinic = document.getElementById("simOrderLoc")?.value.trim() || "";
    const testName = document.getElementById("simOrderTest")?.value.trim() || "CBC";
    const sampleType = document.getElementById("simOrderSample")?.value.trim() || "Serum (SST)";
    const orderedBy = document.getElementById("simOrderDoc")?.value.trim() || "Dr. Sarah Bennett, MD";

    const res = SharedLabFlow.createDoctorOrder({
      patientName,
      careSetting,
      wardOrClinic: careSetting === "OPD" && wardOrClinic.includes("Ward") ? "OPD Phlebotomy Clinic" : wardOrClinic,
      testName,
      sampleType,
      tubeType: sampleType,
      priority,
      orderedBy
    });

    App.closeModal();
    App.showToast(
      "Doctor Lab Order Created",
      careSetting === "IPD"
        ? `${res.order.id} assigned to Nurse Pending Collection.`
        : `${res.order.id} routed directly to Lab Tech Pending Collection Queue (OPD).`,
      "success"
    );
    if (window.Navigation && Navigation.updateSidebarBadges) Navigation.updateSidebarBadges();
    const body = document.getElementById("medLabTabBody");
    if (body) this.renderTabBody(body, this._currentTab || "collection-tasks");
    if (window.PatientsModule && Navigation.currentPage === "patient-detail" && PatientsModule.currentPatientId) {
      PatientsModule.renderDetail(document.getElementById("mainContent"), PatientsModule.currentPatientId);
    }
  },

  // =========================================================================
  // PATIENT RECORD -> LAB ORDERS TAB (AUTHORIZED ORDER? 3-BRANCH WORKFLOW)
  // =========================================================================
  getOrdersForPatient(patient) {
    if (!window.SharedLabFlow || !patient) return [];
    const pName = String(patient.name || "").trim().toLowerCase();
    return SharedLabFlow.getOrders().filter(o =>
      o.patientId === patient.id || String(o.patientName || "").trim().toLowerCase() === pName
    );
  },

  _refreshActiveLabViews(patientId = null) {
    if (window.Navigation && Navigation.updateSidebarBadges) Navigation.updateSidebarBadges();
    const body = document.getElementById("medLabTabBody");
    if (body) this.renderTabBody(body, this._currentTab || "collection-tasks");
    const ptHost = document.getElementById("patientRecordSharedLabHost");
    if (ptHost && window.PatientsModule) {
      const targetPid = patientId || PatientsModule.currentPatientId;
      const p = targetPid && DataStore.getPatientById ? DataStore.getPatientById(targetPid) : null;
      if (p) {
        ptHost.innerHTML = this.renderPatientLabOrdersInner(p);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  renderPatientLabOrdersSection(p) {
    return `<div id="patientRecordSharedLabHost">${this.renderPatientLabOrdersInner(p)}</div>`;
  },

  renderPatientLabOrdersInner(p) {
    const pid = SharedLabFlow.esc(p.id);
    const ptOrders = this.getOrdersForPatient(p);
    const existingAuthorized = ptOrders.filter(o => o.authorizationStatus !== "Awaiting Doctor Approval");
    const awaitingApproval = ptOrders.filter(o => o.authorizationStatus === "Awaiting Doctor Approval");

    return `
      <!-- AUTHORIZED ORDER? 3-BRANCH DECISION BAR -->
      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="portal-card-title">
            <i data-lucide="git-branch"></i>
            <span>Lab Orders Workflow &mdash; Authorized Order? (${SharedLabFlow.esc(p.name)})</span>
          </div>
          <span class="secondary-info">Patient Record &rarr; Lab Orders &rarr; Collect &rarr; Label &amp; Send &rarr; Track &rarr; Notify Doctor</span>
        </div>
        <div class="portal-card-body" style="padding:14px 16px;">
          <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:12px;">
            <!-- Branch 1: Existing Doctor Order -->
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#F9FAFB; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
              <div>
                <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#15803D;">1. Existing Doctor Order</div>
                <div style="font-weight:700; font-size:13.5px; color:#111827; margin-top:2px;">View Order &amp; Collect Specimen</div>
                <div style="font-size:12px; color:#6B7280; margin-top:3px;">${existingAuthorized.length} active authorized order(s) on file for ${SharedLabFlow.esc(p.name)}.</div>
              </div>
              <button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('patientSharedOrdersTable')?.scrollIntoView({ behavior: 'smooth' })">
                <i data-lucide="eye"></i> View Existing Orders (${existingAuthorized.length})
              </button>
            </div>

            <!-- Branch 2: Standing Protocol -->
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#F9FAFB; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
              <div>
                <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#0369A1;">2. Standing Protocol</div>
                <div style="font-weight:700; font-size:13.5px; color:#111827; margin-top:2px;">Start Protocol Order</div>
                <div style="font-size:12px; color:#6B7280; margin-top:3px;">Start an approved hospital nursing protocol (Sepsis, Post-Op, Chest Pain, INR, DKA).</div>
              </div>
              <button type="button" class="btn btn-sm btn-primary" onclick="NurseLabFlow.openStandingProtocolModal('${pid}')">
                <i data-lucide="file-plus-2"></i> Start Protocol Order
              </button>
            </div>

            <!-- Branch 3: No Authorization -->
            <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#F9FAFB; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
              <div>
                <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#B45309;">3. No Approval Yet</div>
                <div style="font-weight:700; font-size:13.5px; color:#111827; margin-top:2px;">Request Doctor Order</div>
                <div style="font-size:12px; color:#6B7280; margin-top:3px;">${awaitingApproval.length} pending doctor approval(s). Request a doctor order &amp; wait for approval.</div>
              </div>
              <button type="button" class="btn btn-sm btn-secondary" onclick="NurseLabFlow.openRequestDoctorOrderModal('${pid}')">
                <i data-lucide="stethoscope"></i> Request Doctor Order
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- CONNECTED PATIENT LAB ORDERS TABLE -->
      <div class="portal-card" id="patientSharedOrdersTable" style="margin-bottom:16px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="portal-card-title"><i data-lucide="flask-conical"></i> Active Lab Orders &amp; Sample Workflow (${ptOrders.length})</div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('medication-laboratory', { tab: 'collection-tasks' })">
            Open All Ward Lab Tasks
          </button>
        </div>
        <div class="portal-card-body p-0">
          ${ptOrders.length === 0 ? `
            <div style="padding:28px; text-align:center; color:#6B7280; font-size:13px;">
              No active lab orders on file for <strong>${SharedLabFlow.esc(p.name)}</strong>. Use <strong>Start Protocol Order</strong> or <strong>Request Doctor Order</strong> above.
            </div>
          ` : `
            <div class="table-responsive">
              <table class="portal-table" style="font-size:12.5px;">
                <thead>
                  <tr>
                    <th>Order &amp; Barcode</th>
                    <th>Authorization Path</th>
                    <th>Test &amp; Sample</th>
                    <th>Order Status</th>
                    <th>Sample Status</th>
                    <th class="text-right">Next Flowchart Step</th>
                  </tr>
                </thead>
                <tbody>
                  ${ptOrders.map(o => {
                    const oid = SharedLabFlow.esc(o.id);
                    const isAwaitingAuth = o.authorizationStatus === "Awaiting Doctor Approval";
                    const needsCollect = !isAwaitingAuth && (o.orderStatus === "Ordered" || o.orderStatus === "Pending Collection");
                    const needsHandover = o.orderStatus === "Collected";
                    const isPublished = o.orderStatus === "Published";
                    let stepBtn = `<button type="button" class="btn btn-sm btn-secondary" onclick="NurseLabFlow.openTestDetailsModal('${oid}')"><i data-lucide="activity"></i> Track Lab Status</button>`;
                    if (isAwaitingAuth) {
                      stepBtn = `<button type="button" class="btn btn-sm btn-primary" style="background:#D97706; border-color:#D97706;" onclick="NurseLabFlow.doctorApproveOrderAction('${oid}')"><i data-lucide="check-circle"></i> Doctor Approves / Places Order</button>`;
                    } else if (needsCollect) {
                      stepBtn = `<button type="button" class="btn btn-sm btn-primary" onclick="NurseLabFlow.openCollectModal('${oid}')"><i data-lucide="syringe"></i> Collect Specimen</button>`;
                    } else if (needsHandover) {
                      stepBtn = `<button type="button" class="btn btn-sm btn-primary" style="background:#0284C7; border-color:#0284C7;" onclick="NurseLabFlow.openHandoverModal('${oid}')"><i data-lucide="send"></i> Label &amp; Send Specimen</button>`;
                    } else if (isPublished) {
                      stepBtn = `<button type="button" class="btn btn-sm btn-primary" onclick="NurseLabFlow.openDoctorReportModal('${oid}')"><i data-lucide="bell-ring"></i> ${o.doctorNotifiedAt ? "Reviewed & Notified ✓" : "Review Result & Notify Doctor"}</button>`;
                    }
                    return `
                      <tr>
                        <td>
                          <div style="font-weight:700; font-family:monospace;">${oid}</div>
                          <div class="secondary-info" style="font-family:monospace; font-size:11px;">${SharedLabFlow.esc(o.barcode)}</div>
                        </td>
                        <td>
                          <div style="font-weight:600;">${SharedLabFlow.esc(o.authorizationType || "Existing Doctor Order")}</div>
                          <div class="secondary-info" style="font-size:11px;">${SharedLabFlow.esc(o.authorizationStatus || "Authorized")}</div>
                        </td>
                        <td>
                          <div style="font-weight:600;">${SharedLabFlow.esc(o.testName)}</div>
                          <div class="secondary-info" style="font-size:11px;">${SharedLabFlow.esc(o.sampleType)}</div>
                        </td>
                        <td>${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}</td>
                        <td>${SharedLabFlow.renderStatusPill(o.sampleStatus, "sample")}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <div style="display:inline-flex; gap:6px; align-items:center;">
                            ${stepBtn}
                            <button type="button" class="btn btn-sm btn-secondary" onclick="NurseLabFlow.openTestDetailsModal('${oid}')">View Order</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------------------
  // MODAL 8: BRANCH 2 — STANDING PROTOCOL -> INITIATE PROTOCOL-BASED ORDER
  // -------------------------------------------------------------------------
  openStandingProtocolModal(patientId = null) {
    const patients = window.DataStore && DataStore.getFilteredPatients ? DataStore.getFilteredPatients() : [];
    const targetPid = patientId || (window.PatientsModule && PatientsModule.currentPatientId) || (patients[0] && patients[0].id) || "PT-1001";
    App.openModal(
      "Standing Protocol — Start Protocol Lab Order",
      `
        <form id="standingProtoForm" onsubmit="NurseLabFlow.submitStandingProtocol(event)">
          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#1E40AF;">
            <strong>Approved Protocol:</strong> Start an approved hospital nursing protocol. The order will immediately be ready for <strong>Collect Sample</strong>.
          </div>
          <div class="form-group">
            <label>Assigned Patient</label>
            <select id="protoPatientSelect" class="form-control">
              ${patients.map(pt => `<option value="${SharedLabFlow.esc(pt.id)}" ${pt.id === targetPid ? "selected" : ""}>${SharedLabFlow.esc(pt.name)} (${SharedLabFlow.esc(pt.id)} · ${SharedLabFlow.esc(pt.room || pt.ward || "")})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Hospital Standing Clinical Protocol</label>
            <select id="protoRuleSelect" class="form-control">
              ${SharedLabFlow.STANDING_PROTOCOLS.map(pr => `<option value="${SharedLabFlow.esc(pr.id)}">${SharedLabFlow.esc(pr.name)} [${SharedLabFlow.esc(pr.priority)}]</option>`).join("")}
            </select>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('standingProtoForm').requestSubmit()">
          <i data-lucide="file-plus-2"></i> Start Protocol Order
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  submitStandingProtocol(e) {
    e.preventDefault();
    const pid = document.getElementById("protoPatientSelect")?.value;
    const protocolId = document.getElementById("protoRuleSelect")?.value;
    const p = window.DataStore && DataStore.getPatientById ? DataStore.getPatientById(pid) : { id: pid, name: "Patient" };
    const res = SharedLabFlow.initiateProtocolOrder(p || { id: pid }, protocolId, this._getCurrentNurseName());
    App.closeModal();
    App.showToast("Protocol Order Started", `${res.order.id} started under Standing Protocol. Ready for Collect Sample.`, "success");
    this._refreshActiveLabViews(pid);
  },

  // -------------------------------------------------------------------------
  // MODAL 9: BRANCH 3 — NO AUTHORIZATION -> REQUEST DOCTOR ORDER
  // -------------------------------------------------------------------------
  openRequestDoctorOrderModal(patientId = null) {
    const patients = window.DataStore && DataStore.getFilteredPatients ? DataStore.getFilteredPatients() : [];
    const targetPid = patientId || (window.PatientsModule && PatientsModule.currentPatientId) || (patients[0] && patients[0].id) || "PT-1001";
    App.openModal(
      "Request Doctor Lab Order",
      `
        <form id="reqDocOrderForm" onsubmit="NurseLabFlow.submitRequestDoctorOrder(event)">
          <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#92400E;">
            <strong>Doctor Approval Needed:</strong> Send a lab order request to the patient's doctor. Sample collection unlocks once the doctor approves and places the order.
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label>Patient</label>
              <select id="reqPatientSelect" class="form-control">
                ${patients.map(pt => `<option value="${SharedLabFlow.esc(pt.id)}" ${pt.id === targetPid ? "selected" : ""}>${SharedLabFlow.esc(pt.name)} (${SharedLabFlow.esc(pt.id)})</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label>Doctor</label>
              <input type="text" id="reqDoctorName" class="form-control" value="Dr. Rajesh Mehta, MD" required>
            </div>
            <div class="form-group">
              <label>Requested Lab Test</label>
              <input type="text" id="reqTestName" class="form-control" value="Serum Magnesium & Phosphate" required>
            </div>
            <div class="form-group">
              <label>Urgency</label>
              <select id="reqPriority" class="form-control">
                <option value="Urgent">Urgent</option>
                <option value="STAT">STAT</option>
                <option value="Routine">Routine</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Sample Type &amp; Container</label>
            <input type="text" id="reqSampleType" class="form-control" value="Serum (Gold Top SST 5mL)" required>
          </div>
          <div class="form-group">
            <label>Clinical Indication / Nursing Observation *</label>
            <textarea id="reqIndication" class="form-control" required>Patient developed muscle cramps and mild tremor during morning vitals round; requesting electrolyte panel authorization.</textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('reqDocOrderForm').requestSubmit()">
          <i data-lucide="send"></i> Send Order Request to Doctor
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  submitRequestDoctorOrder(e) {
    e.preventDefault();
    const pid = document.getElementById("reqPatientSelect")?.value;
    const doctorName = document.getElementById("reqDoctorName")?.value.trim() || "Dr. Rajesh Mehta, MD";
    const testName = document.getElementById("reqTestName")?.value.trim() || "Lab Test";
    const priority = document.getElementById("reqPriority")?.value || "Urgent";
    const sampleType = document.getElementById("reqSampleType")?.value.trim() || "Serum (SST)";
    const clinicalIndication = document.getElementById("reqIndication")?.value.trim() || "";
    const p = window.DataStore && DataStore.getPatientById ? DataStore.getPatientById(pid) : { id: pid, name: "Patient" };

    const res = SharedLabFlow.requestDoctorOrder(p || { id: pid }, {
      testName,
      sampleType,
      tubeType: sampleType,
      priority,
      clinicalIndication,
      nurseName: this._getCurrentNurseName(),
      doctorName
    });
    App.closeModal();
    App.showToast("Doctor Order Requested", `${res.order.id} sent to ${doctorName} for approval.`, "info");
    this._refreshActiveLabViews(pid);
  },

  doctorApproveOrderAction(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const res = SharedLabFlow.doctorApproveOrderRequest(orderId, { doctorName: o.orderedBy || "Dr. Rajesh Mehta, MD" });
    if (res.ok) {
      App.showToast("Doctor Approved Order", `${res.order.id} approved & placed. Ready for Collect Specimen.`, "success");
      this._refreshActiveLabViews(res.order.patientId);
    }
  },

  // -------------------------------------------------------------------------
  // MODAL 10: FINAL FLOWCHART STEP — REVIEW RESULT & NOTIFY DOCTOR
  // -------------------------------------------------------------------------
  openNotifyDoctorModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    App.openModal(
      `Review Result & Notify Doctor — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.6;">
          <div style="background:${o.isCritical ? "#FEF2F2" : "#F9FAFB"}; border:1px solid ${o.isCritical ? "#FECACA" : "#E5E7EB"}; border-radius:8px; padding:12px; margin-bottom:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; <strong>Ordering MD:</strong> ${SharedLabFlow.esc(o.orderedBy)}</div>
            <div><strong>Test:</strong> ${SharedLabFlow.esc(o.testName)} &bull; <strong>Result:</strong> <strong style="color:${o.isCritical ? "#B91C1C" : "#111827"};">${SharedLabFlow.esc(o.resultValue || "Published")}</strong> (${SharedLabFlow.esc(o.resultFlag || "Normal")})</div>
          </div>
          <div class="form-group">
            <label>Physician Notification Channel</label>
            <select id="notifyDocChannel" class="form-control">
              <option value="Direct Physician Call &amp; Closed-Loop Read-Back">Direct Physician Call &amp; Closed-Loop Read-Back</option>
              <option value="Medora Urgent Clinical Message">Medora Urgent Clinical Message</option>
              <option value="In-Person Bedside Round Handover">In-Person Bedside Round Handover</option>
            </select>
          </div>
          <div class="form-group">
            <label>Nursing Review &amp; Handover Note</label>
            <textarea id="notifyDocNote" class="form-control">Reviewed published lab findings (${SharedLabFlow.esc(o.resultValue || "Report available")}) and notified ${SharedLabFlow.esc(o.orderedBy)}.</textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="NurseLabFlow.confirmNotifyDoctor('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="bell-ring"></i> Confirm Result Reviewed &amp; Doctor Notified
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmNotifyDoctor(orderId) {
    const channel = document.getElementById("notifyDocChannel")?.value || "Direct Physician Call";
    const note = document.getElementById("notifyDocNote")?.value.trim() || "";
    const res = SharedLabFlow.nurseNotifyDoctorOfResult(orderId, {
      nurseName: this._getCurrentNurseName(),
      channel,
      note
    });
    if (res.ok) {
      App.closeModal();
      App.showToast("Doctor Notified", `Reviewed result & notified ${res.order.orderedBy} for ${res.order.id}.`, "success");
      this._refreshActiveLabViews(res.order.patientId);
    }
  }
};

window.NurseLabFlow = NurseLabFlow;
