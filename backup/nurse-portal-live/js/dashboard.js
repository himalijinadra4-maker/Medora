/**
 * DASHBOARD.JS — MODULE 1: NURSING OVERVIEW
 * Medora Nurse Portal — Reception Portal Monochrome Design System
 */

const Dashboard = {
  queueFilter: "all",
  secondaryFilter: "all",
  queueSearch: "",
  showMoreFilters: false,

  getStatusClass(status) {
    const value = String(status || "")
      .trim()
      .toLowerCase();

    const statusMap = {
      "waiting": "status-pending",
      "pending": "status-pending",
      "vitals pending": "status-pending",
      "ready": "status-ready",
      "ready for consultation": "status-ready",
      "recorded": "status-completed",
      "completed": "status-completed",
      "in consultation": "status-progress",
      "in progress": "status-progress",
      "critical": "status-critical",
      "restricted": "status-restricted",
      "active": "status-ready",
      "admitted": "status-ready",
      "scheduled": "status-pending"
    };

    return statusMap[value] || "status-default";
  },

  _isPatientRestricted(p) {
    return Boolean(p && p.consentRestricted && !(localStorage.getItem("medora_breakglass_patient_" + p.id) || sessionStorage.getItem("medora_breakglass_patient_" + p.id)));
  },

  _maskDiagnosis(p) {
    if (!p) return "Inpatient Care";
    if (this._isPatientRestricted(p)) return "Consent Restricted";
    return p.primaryDiagnosis || "Inpatient Care";
  },

  _parseTimeMinutes(timeStr) {
    const raw = String(timeStr || "").trim().toUpperCase();
    if (!raw) return 9999;
    if (raw.includes("OVERDUE") || raw.includes("STAT") || raw.includes("NOW") || raw.includes("ASAP")) return 0;
    const match = raw.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/);
    if (!match) return 9000;
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const mer = match[3];
    if (mer === "PM" && h < 12) h += 12;
    if (mer === "AM" && h === 12) h = 0;
    return h * 60 + m;
  },

  _priorityRank(priority, isOverdue) {
    if (isOverdue) return 0;
    const p = String(priority || "").toLowerCase();
    if (p.includes("critical") || p.includes("stat") || p.includes("emergency")) return 1;
    if (p.includes("urgent") || p.includes("high")) return 2;
    return 3;
  },

  _buildWorkQueue() {
    const data = DataStore.get();
    const patients = DataStore.getFilteredPatients().filter(p => String(p.status || "").toLowerCase() !== "discharged");
    const ptMap = {};
    patients.forEach(p => { ptMap[p.id] = p; });

    const queue = [];

    // 1. Vitals Due / Abnormal Vitals
    patients.forEach(p => {
      if (p.vitalsPending) {
        const isCrit = p.isEmergency || String(p.status || "").toLowerCase().includes("critical");
        queue.push({
          id: "WQ-VIT-" + p.id,
          category: "vitals",
          time: p.appointmentTime || "Due Now",
          patientId: p.id,
          patientName: p.name,
          mrnBed: `${p.room || "Ward Bed"} · ${p.id}`,
          taskTitle: "Record Vitals",
          detail: p.lastVitals ? `Last BP ${p.lastVitals.bp} (${p.lastVitals.time || "earlier"})` : "Initial bedside vitals required",
          priority: isCrit ? "Urgent" : "High",
          status: "Due Now",
          isOverdue: isCrit,
          actionLabel: "Record Vitals",
          actionOnClick: `Dashboard.launchQueueAction('vitals', '${p.id}')`
        });
      }
    });

    // 2. Medications Due (Scheduled)
    DataStore.getFilteredMedications().filter(m => m.status === "Scheduled").forEach(m => {
      const p = ptMap[m.patientId];
      if (!p) return;
      const isUrgent = Boolean(m.allergyWarning || p.isEmergency);
      queue.push({
        id: "WQ-MED-" + m.id,
        category: "meds",
        time: m.scheduledTime || "Today",
        patientId: m.patientId,
        patientName: m.patientName || p.name,
        mrnBed: `${p.room || "Ward"} · ${m.patientId}`,
        taskTitle: `Review Medication: ${m.medName} (${m.dosage})`,
        detail: `${m.route || "Oral"}${m.allergyWarning ? " · Allergy Alert on File" : ""}`,
        priority: isUrgent ? "Urgent" : "High",
        status: m.status,
        isOverdue: String(m.scheduledTime || "").toLowerCase().includes("overdue") || String(m.scheduledTime || "").toLowerCase().includes("08:"),
        actionLabel: "Review Medication",
        actionOnClick: `Dashboard.launchQueueAction('med', '${m.patientId}', '${m.id}')`
      });
    });

    // 3. Pending / Overdue Nursing Tasks
    DataStore.getFilteredTasks().filter(t => t.status !== "Completed").forEach(t => {
      const p = ptMap[t.patientId] || {};
      const dueStr = t.dueDate || t.dueTime || "Today";
      const overdue = String(t.status || "").toLowerCase().includes("overdue") || String(dueStr).toLowerCase().includes("overdue");
      const titleLower = String(t.title || "").toLowerCase();
      const cat = titleLower.includes("education") ? "education" : "tasks";
      const actLabel = cat === "education" ? "Provide Education" : "Complete Nursing Task";
      queue.push({
        id: "WQ-TSK-" + t.id,
        category: cat,
        time: dueStr,
        patientId: t.patientId,
        patientName: t.patientName || p.name || "Ward Patient",
        mrnBed: `${p.room || "Ward"} · ${t.patientId || ""}`,
        taskTitle: t.title,
        detail: t.category ? `${t.category} · Assigned by ${t.assignedBy || "Care Team"}` : "Assigned nursing workflow",
        priority: t.priority || (overdue ? "Urgent" : "Normal"),
        status: overdue ? "Overdue" : (t.status || "Pending"),
        isOverdue: overdue,
        actionLabel: actLabel,
        actionOnClick: `Dashboard.launchQueueAction('task', '${t.patientId || ""}', '${t.id}')`
      });
    });

    // 4. Lab Collections Pending (Unified SharedLabFlow IPD queue)
    const rawLabs = window.SharedLabFlow && typeof SharedLabFlow.getOrders === "function"
      ? SharedLabFlow.getOrders().filter(o => o.careSetting === "IPD" && (["Ordered", "Pending Collection"].includes(o.orderStatus) || o.sampleStatus === "Recollection Required"))
      : (DataStore.getFilteredLabOrders ? DataStore.getFilteredLabOrders().filter(l => l.status !== "Completed") : []);
    rawLabs.forEach(l => {
      const p = ptMap[l.patientId] || {};
      const st = l.sampleStatus === "Recollection Required" ? "Recollection Required" : (l.orderStatus || l.status || "Pending Collection");
      const isUrg = String(l.priority || l.urgency || "").toLowerCase().includes("stat") || String(l.priority || l.urgency || "").toLowerCase().includes("urgent") || st === "Recollection Required";
      queue.push({
        id: "WQ-LAB-" + l.id,
        category: "labs",
        time: l.orderedAt || l.scheduledTime || "Today",
        patientId: l.patientId,
        patientName: l.patientName || p.name || "Inpatient",
        mrnBed: `${p.room || l.wardOrClinic || "Ward"} · ${l.patientId || ""}`,
        taskTitle: `Collect Sample: ${l.testName || l.panelName || "Lab Order"}`,
        detail: `${l.sampleType || l.specimenType || "Specimen"} · ${st}`,
        priority: isUrg ? "Urgent" : "Normal",
        status: st === "Recollection Required" ? "Overdue / Recollect" : st,
        isOverdue: st === "Recollection Required",
        actionLabel: "Collect Sample",
        actionOnClick: `Dashboard.launchQueueAction('lab', '${l.patientId || ""}', '${l.id}')`
      });
    });

    // 5. Pending Doctor Orders
    const doctorOrders = DataStore.getFilteredDoctorOrders ? DataStore.getFilteredDoctorOrders() : [];
    doctorOrders.filter(o => ["Pending", "New", "Awaiting Acknowledgement", "Pending Verification"].includes(o.status)).forEach(o => {
      const p = ptMap[o.patientId] || {};
      const isUrg = String(o.priority || "").toLowerCase().includes("stat") || String(o.priority || "").toLowerCase().includes("urgent");
      queue.push({
        id: "WQ-ORD-" + o.id,
        category: "orders",
        time: o.orderedTime || o.timestamp || "Today",
        patientId: o.patientId,
        patientName: o.patientName || p.name || "Inpatient",
        mrnBed: `${p.room || "Ward"} · ${o.patientId || ""}`,
        taskTitle: `Review Doctor Order: ${o.orderTitle || o.title || o.orderType || "Clinical Order"}`,
        detail: `${o.doctorName || o.orderedBy || "Attending MD"} · ${o.orderType || "Order"}`,
        priority: o.priority || (isUrg ? "Urgent" : "High"),
        status: o.status || "Pending",
        isOverdue: false,
        actionLabel: "Review Doctor Order",
        actionOnClick: `Dashboard.launchQueueAction('order', '${o.patientId || ""}', '${o.id}')`
      });
    });

    // 6. Initial Nursing Assessments Due for Newly Assigned / Unassessed Patients
    const assessments = data.assessments || [];
    patients.filter(p => !assessments.some(a => a.patientId === p.id)).forEach(p => {
      queue.push({
        id: "WQ-ASM-" + p.id,
        category: "assessment",
        time: p.appointmentTime || "Admission",
        patientId: p.id,
        patientName: p.name,
        mrnBed: `${p.room || "Ward"} · ${p.id}`,
        taskTitle: "Start Admission Nursing Assessment",
        detail: `${this._maskDiagnosis(p)} · Assigned ${p.ward || "Ward"}`,
        priority: p.isEmergency ? "Urgent" : "High",
        status: "Assessment Due",
        isOverdue: false,
        actionLabel: "Start Assessment",
        actionOnClick: `Dashboard.launchQueueAction('assessment', '${p.id}')`
      });
    });

    queue.sort((a, b) => {
      const rDiff = this._priorityRank(a.priority, a.isOverdue) - this._priorityRank(b.priority, b.isOverdue);
      if (rDiff !== 0) return rDiff;
      return this._parseTimeMinutes(a.time) - this._parseTimeMinutes(b.time);
    });

    return { queue, patients, doctorOrders };
  },

  launchQueueAction(kind, patientId, itemId = "") {
    window._medoraReturnToDashboard = true;
    if (kind === "vitals") {
      Navigation.navigateTo("clinical-care", { tab: "vitals", patientId, from: "dashboard" });
      return;
    }
    if (kind === "med") {
      this.recordMedAdminModal(itemId, "Given");
      return;
    }
    if (kind === "lab") {
      Navigation.navigateTo("medication-laboratory", { patientId, orderId: itemId, from: "dashboard" });
      return;
    }
    if (kind === "order") {
      Navigation.navigateTo("patient-detail", { id: patientId, subTab: "orders", from: "dashboard" });
      return;
    }
    if (kind === "assessment") {
      Navigation.navigateTo("patient-detail", { id: patientId, subTab: "assessment", from: "dashboard" });
      return;
    }
    if (kind === "education") {
      Navigation.navigateTo("patient-detail", { id: patientId, subTab: "careplan", from: "dashboard" });
      return;
    }
    if (kind === "task") {
      if (window.TasksModule && typeof window.TasksModule.openTaskExecutionModal === "function") {
        window.TasksModule.openTaskExecutionModal(itemId);
      } else {
        Navigation.navigateTo("tasks-inpatient", { tab: "tasks", patientId, from: "dashboard" });
      }
    }
  },

  setQueueFilter(filter) {
    this.queueFilter = filter;
    if (filter !== "more") {
      this.secondaryFilter = "all";
    }
    Navigation.handleHashChange();
  },

  setSecondaryFilter(sec) {
    this.secondaryFilter = sec;
    this.queueFilter = "more";
    Navigation.handleHashChange();
  },

  togglePatientScope(scope) {
    this.patientScope = scope === "all" ? "all" : "assigned";
    Navigation.handleHashChange();
  },

  toggleMoreFilters() {
    this.showMoreFilters = !this.showMoreFilters;
    Navigation.handleHashChange();
  },

  setQueueSearch(val) {
    this.queueSearch = val;
    Navigation.handleHashChange();
  },

  render(container) {
    if (!container) return;
    const data = DataStore.get();
    const activeHosp = DataStore.getActiveHospital();
    const profile = data.nurseProfile || {};
    const currentShift = profile.currentShift || "Day Shift (07:00 – 15:30)";
    const assignedWard = profile.department || "General Medicine & Ward 2";
    const scope = this.patientScope || "assigned";

    const { queue: rawQueue, patients: allPatients, doctorOrders } = this._buildWorkQueue();
    const assignedPatients = allPatients.filter(p => !p.assignedNurse || String(p.assignedNurse).includes(profile.name || "Sarah") || String(p.ward || "").includes("Ward 2") || String(p.ward || "").includes("Cardiac"));
    const patients = scope === "assigned" ? (assignedPatients.length ? assignedPatients : allPatients) : allPatients;
    const scopedPtIds = new Set(patients.map(p => p.id));
    const queue = scope === "assigned" ? rawQueue.filter(q => !q.patientId || scopedPtIds.has(q.patientId)) : rawQueue;
    const alerts = DataStore.getFilteredCriticalAlerts().filter(a => !a.acknowledged);
    const assessments = data.assessments || [];
    const newPatients = patients.filter(p => p.isNewAssignment || p.status === "Waiting" || !assessments.some(a => a.patientId === p.id));
    const overdueItems = queue.filter(q => q.isOverdue || String(q.priority).toLowerCase().includes("critical") || String(q.priority).toLowerCase().includes("urgent"));
    const medsDueCount = queue.filter(q => q.category === "meds").length;
    const vitalsDueCount = queue.filter(q => q.category === "vitals").length;
    const pendingOrdersCount = doctorOrders.filter(o => ["Pending", "New", "Awaiting Acknowledgement", "Pending Verification"].includes(o.status)).length;

    // Detect incoming handovers needing review/acceptance
    const allHandovers = (window.ShiftHandoverModule && typeof ShiftHandoverModule.getState === "function")
      ? (ShiftHandoverModule.getState().handovers || [])
      : (data.shiftHandovers || []);
    const incomingHandovers = allHandovers.filter(h =>
      ["Submitted / Pending Acceptance", "Awaiting Acceptance", "Clarification Required", "Awaiting Charge Nurse Review"].includes(h.status)
    );

    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    // Apply work queue filters
    const qText = (this.queueSearch || "").trim().toLowerCase();
    const filteredQueue = queue.filter(item => {
      if (this.queueFilter === "urgent" && !(item.isOverdue || String(item.priority).toLowerCase().includes("urgent") || String(item.priority).toLowerCase().includes("critical"))) return false;
      if (this.queueFilter === "meds" && item.category !== "meds") return false;
      if (this.queueFilter === "vitals" && item.category !== "vitals") return false;
      if (this.queueFilter === "more" && this.secondaryFilter !== "all" && item.category !== this.secondaryFilter) return false;
      if (qText) {
        const hay = `${item.patientName} ${item.patientId} ${item.mrnBed} ${item.taskTitle} ${item.detail}`.toLowerCase();
        if (!hay.includes(qText)) return false;
      }
      return true;
    });

    const topBannerAlert = alerts[0] || null;

    let html = `
      ${topBannerAlert ? `
        <div class="dash-v2-alert-bar">
          <div class="dash-v2-alert-left">
            <i data-lucide="alert-triangle"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <strong>CRITICAL CLINICAL ALERT:</strong> ${topBannerAlert.patientName} (${topBannerAlert.patientId}) &mdash; ${topBannerAlert.description}
            </span>
          </div>
          <div class="dash-v2-alert-actions">
            <button type="button" class="dash-v2-btn-red" onclick="Dashboard.acknowledgeAlert('${topBannerAlert.id}')">
              Review &amp; Ack
            </button>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateToUrgent('critical-alerts')">
              Open Alerts Desk
            </button>
          </div>
        </div>
      ` : ''}

      <!-- SHIFT, WARD & HANDOVER CONTEXT HEADER -->
      <div class="dash-v2-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap;">
        <div>
          <h1>Today's Nursing Workspace</h1>
          <p>
            <strong>${currentShift}</strong> &middot; Ward: <strong>${assignedWard}</strong> &middot; Supervisor: <strong>Meera Iyer, Charge Nurse</strong>
            &middot; ${pendingOrdersCount} Orders &middot; ${medsDueCount} Meds Due &middot; ${vitalsDueCount} Vitals Due
          </p>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
          <button type="button" class="consent-filter-btn ${scope === 'assigned' ? 'active' : ''}" onclick="Dashboard.togglePatientScope('assigned')">My Assigned Patients (${assignedPatients.length || allPatients.length})</button>
          <button type="button" class="consent-filter-btn ${scope === 'all' ? 'active' : ''}" onclick="Dashboard.togglePatientScope('all')">All Ward Patients (${allPatients.length})</button>
        </div>
      </div>

      <!-- 4 PRIMARY SUMMARY CARDS (MAX 4) -->
      <div class="dash-v2-kpi-grid" style="grid-template-columns: repeat(4, minmax(0, 1fr));">
        <div class="dash-v2-kpi" onclick="Navigation.navigateTo('patients')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Assigned Patients</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${patients.length}</div>
          <div class="dash-v2-kpi-sub">${assignedWard}</div>
        </div>

        <div class="dash-v2-kpi" onclick="Navigation.navigateTo('patients')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">New Patients</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="user-plus"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${newPatients.length}</div>
          <div class="dash-v2-kpi-sub">Ready for initial assessment</div>
        </div>

        <div class="dash-v2-kpi" onclick="Dashboard.setQueueFilter('all')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Tasks</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="list-checks"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${queue.length}</div>
          <div class="dash-v2-kpi-sub">${vitalsDueCount} vitals &middot; ${medsDueCount} meds due</div>
        </div>

        <div class="dash-v2-kpi" onclick="Dashboard.setQueueFilter('urgent')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Overdue Tasks</span>
            <div class="dash-v2-kpi-icon ${overdueItems.length ? 'critical' : ''}"><i data-lucide="clock-alert"></i></div>
          </div>
          <div class="dash-v2-kpi-val ${overdueItems.length ? 'critical' : ''}">${overdueItems.length}</div>
          <div class="dash-v2-kpi-sub">Urgent &amp; overdue clinical actions</div>
        </div>
      </div>

      ${newPatients.length > 0 ? `
        <!-- NEWLY ASSIGNED PATIENTS -> SUMMARY -> START ASSESSMENT / CARE -->
        <div class="dash-v2-card" style="margin-bottom:16px;">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="user-check"></i>
              <span>Newly Assigned Patients (${newPatients.length})</span>
            </div>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('patients')">View All Patients</button>
          </div>
          <div style="padding:12px 16px; display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">
            ${newPatients.slice(0, 3).map(p => `
              <div style="border:1px solid #E5E7EB; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px; background:#FAFAFA;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <div class="dash-v2-avatar" style="width:28px; height:28px; font-size:10.5px;">${getInitials(p.name)}</div>
                    <div>
                      <div style="font-weight:700; font-size:12.5px; color:#111827;">${p.name}</div>
                      <div style="font-size:11px; color:#6B7280;">Bed ${p.room || 'TBD'} &bull; ${p.id} &bull; ${p.ward || assignedWard}</div>
                    </div>
                  </div>
                  <span class="dash-v2-status-pill pending"><span class="dash-v2-status-dot"></span> New</span>
                </div>
                <div style="font-size:11.5px; color:#4B5563; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${this._maskDiagnosis(p)}
                </div>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-secondary btn-sm" style="flex:1; font-size:11.5px;" onclick="Navigation.navigateTo('patient-detail', { id: '${p.id}' })">
                    Patient Summary
                  </button>
                  <button type="button" class="dash-v2-start-btn" style="flex:1; padding:5px 8px; font-size:11.5px;" onclick="Dashboard.launchQueueAction('assessment', '${p.id}')">
                    Start Assessment
                  </button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ''}

      <!-- 2-COLUMN WORKSPACE (LEFT: TODAY'S PRIORITY WORK QUEUE | RIGHT: ALERTS & HANDOVER / ORDERS) -->
      <div class="dash-v2-main-grid">

        <!-- LEFT CARD: TODAY'S PRIORITY WORK QUEUE -->
        <div class="dash-v2-card">
          <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
            <div class="dash-v2-card-title">
              <i data-lucide="calendar-clock"></i>
              <span>Today's Priority Work Queue (${filteredQueue.length})</span>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'all' ? 'active' : ''}" onclick="Dashboard.setQueueFilter('all')">All (${queue.length})</button>
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'urgent' ? 'active-amber' : ''}" onclick="Dashboard.setQueueFilter('urgent')">Urgent / Overdue (${overdueItems.length})</button>
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'meds' ? 'active' : ''}" onclick="Dashboard.setQueueFilter('meds')">Medications Due (${medsDueCount})</button>
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'vitals' ? 'active' : ''}" onclick="Dashboard.setQueueFilter('vitals')">Vitals Due (${vitalsDueCount})</button>
              <button type="button" class="dash-v2-btn-white" style="font-size:11.5px; padding:4px 10px;" onclick="Dashboard.toggleMoreFilters()">
                More Filters ${this.showMoreFilters ? '▲' : '▼'}
              </button>
            </div>
          </div>

          ${this.showMoreFilters ? `
            <div style="padding:10px 16px; border-bottom:1px solid #E5E7EB; background:#F9FAFB; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'more' && this.secondaryFilter === 'labs' ? 'active' : ''}" onclick="Dashboard.setSecondaryFilter('labs')">Lab Collections</button>
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'more' && this.secondaryFilter === 'orders' ? 'active' : ''}" onclick="Dashboard.setSecondaryFilter('orders')">Doctor Orders (${pendingOrdersCount})</button>
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'more' && this.secondaryFilter === 'tasks' ? 'active' : ''}" onclick="Dashboard.setSecondaryFilter('tasks')">Nursing Tasks</button>
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'more' && this.secondaryFilter === 'assessment' ? 'active' : ''}" onclick="Dashboard.setSecondaryFilter('assessment')">Assessments</button>
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'more' && this.secondaryFilter === 'education' ? 'active' : ''}" onclick="Dashboard.setSecondaryFilter('education')">Education &amp; Care</button>
              </div>
              <input type="text" class="form-control" style="max-width:210px; height:30px; font-size:12px;" placeholder="Filter patient or task..." value="${this.queueSearch || ''}" oninput="Dashboard.setQueueSearch(this.value)">
            </div>
          ` : ''}

          <div class="table-responsive">
            <table class="dash-v2-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Bed / MRN</th>
                  <th>Task</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filteredQueue.length === 0 ? `
                  <tr>
                    <td colspan="7" style="text-align:center; padding:26px 14px; color:#6B7280; font-size:12.5px;">
                      No matching clinical items in this filter. Select <strong>All</strong> to view remaining shift duties.
                    </td>
                  </tr>
                ` : filteredQueue.slice(0, 12).map(item => {
                  const prioLow = String(item.priority || "").toLowerCase();
                  const pillCls = (item.isOverdue || prioLow.includes("critical") || prioLow.includes("urgent")) ? "critical" : (prioLow.includes("high") ? "pending" : "ready");
                  return `
                    <tr>
                      <td style="font-weight:600; color:#374151; white-space:nowrap; font-size:12px;">${item.time}</td>
                      <td>
                        <div class="dash-v2-pt-cell" style="gap:8px;">
                          <div class="dash-v2-avatar" style="width:26px; height:26px; font-size:10px;">${getInitials(item.patientName)}</div>
                          <div class="dash-v2-pt-name" style="font-size:12px;">${item.patientName}</div>
                        </div>
                      </td>
                      <td style="font-size:11.5px; color:#4B5563; white-space:nowrap;">${item.mrnBed}</td>
                      <td style="max-width:210px;">
                        <div style="font-weight:600; color:#111827; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${item.taskTitle}">${item.taskTitle}</div>
                        <div style="font-size:11px; color:#6B7280; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.detail}</div>
                      </td>
                      <td><span class="dash-v2-type-pill">${item.priority}</span></td>
                      <td>
                        <span class="dash-v2-status-pill ${pillCls}">
                          <span class="dash-v2-status-dot"></span> ${item.status}
                        </span>
                      </td>
                      <td style="text-align:right;">
                        <button type="button" class="dash-v2-start-btn" style="padding:5px 10px; font-size:11.5px; white-space:nowrap;" onclick="${item.actionOnClick}">
                          ${item.actionLabel}
                        </button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- RIGHT CARD: IMPORTANT ALERTS & PENDING HANDOVER / ORDERS -->
        <div class="dash-v2-card">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="alert-triangle"></i>
              <span>Important Alerts (${alerts.length})</span>
            </div>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('critical-alerts')">Alerts Desk</button>
          </div>
          <div class="dash-v2-attn-list">
            ${alerts.length === 0 ? `
              <div style="text-align:center; padding:20px 14px; color:#6B7280; font-size:12.5px;">
                All critical alerts have been reviewed &amp; acknowledged.
              </div>
            ` : alerts.slice(0, 3).map(a => `
              <div class="dash-v2-attn-item">
                <div style="min-width:0; flex:1;">
                  <div class="dash-v2-attn-head">
                    <span class="dash-v2-attn-title">CRITICAL: ${a.alertType}</span>
                    <span class="dash-v2-attn-pid">${a.patientId || 'PT'}</span>
                  </div>
                  <div class="dash-v2-attn-patient">${a.patientName}</div>
                  <div class="dash-v2-attn-desc">${a.description || `${a.ward} — Immediate review required.`}</div>
                  <div class="dash-v2-attn-time">${a.timestamp || "Today"}</div>
                </div>
                <button
                  type="button"
                  class="dash-v2-btn-white"
                  style="padding:5px 10px; font-size:11.5px; flex-shrink:0;"
                  onclick="Dashboard.acknowledgeAlert('${a.id}')"
                >
                  Review
                </button>
              </div>
            `).join("")}
          </div>

          <div style="border-top:1px solid #E5E7EB; padding:12px 16px;">
            <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:8px;">Handover &amp; Doctor Orders</div>
            <div style="display:flex; flex-direction:column; gap:8px; font-size:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:#4B5563;">Incoming Handovers Pending</span>
                <button type="button" class="dash-v2-btn-white" style="padding:3px 9px; font-size:11px;" onclick="Navigation.navigateTo('shift-handover')">
                  ${incomingHandovers.length > 0 ? `Review (${incomingHandovers.length})` : 'Open Handover'}
                </button>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:#4B5563;">Pending Doctor Orders</span>
                <button type="button" class="dash-v2-btn-white" style="padding:3px 9px; font-size:11px;" onclick="Dashboard.setSecondaryFilter('orders')">
                  ${pendingOrdersCount} Pending
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- BOTTOM: SHIFT HANDOVER WORKSPACE -->
      <div class="dash-v2-card" style="margin-top:16px;" id="dashboardBottomHandoverCard">
        <div style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; ${incomingHandovers.length > 0 ? 'background:#FFFBEB; border-left:4px solid #D97706;' : ''}">
          <div style="display:flex; align-items:center; gap:10px; font-size:13px; color:${incomingHandovers.length > 0 ? '#92400E' : '#111827'};">
            <i data-lucide="arrow-left-right" style="width:18px; height:18px; flex-shrink:0;"></i>
            <span>
              ${incomingHandovers.length > 0
                ? `<strong>Shift Handover (${incomingHandovers[0].id}):</strong> From <strong>${incomingHandovers[0].outgoingNurseName || incomingHandovers[0].outgoingNurse || "Outgoing RN"}</strong> (${(incomingHandovers[0].patientIds || []).length} patients · Status: ${incomingHandovers[0].status})`
                : `<strong>Shift Handover:</strong> Review incoming handovers, clarify patient notes, or prepare your outgoing handover for ${assignedWard}.`}
            </span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${incomingHandovers.length > 0 ? `
              <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('shift-handover', { tab: 'incoming' })">
                Review &amp; Accept Handover
              </button>
            ` : ''}
            <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('shift-handover')">
              <i data-lucide="arrow-left-right"></i> Shift Handover ${incomingHandovers.length ? `(${incomingHandovers.length} Pending)` : ''}
            </button>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  updateTaskStatus(taskId, newStatus) {
    const data = DataStore.get();
    const task = data.tasks.find(t => t.id === taskId);
    if (task) {
      task.status = newStatus;
      DataStore.save(data);
      DataStore.logActivity("Task Updated", `Task '${task.title}' updated to ${newStatus}`, "task");
      App.showToast("Task Updated", `'${task.title}' is now ${newStatus}.`, "info");
      Navigation.handleHashChange();
    }
  },

  addTaskNotesModal(taskId) {
    if (window.TasksModule && typeof window.TasksModule.openAddTaskNotesModal === "function") {
      TasksModule.openAddTaskNotesModal(taskId);
    }
  },

  openCompleteTaskModal(taskId) {
    if (window.TasksModule && typeof window.TasksModule.openCompleteTaskModal === "function") {
      TasksModule.openCompleteTaskModal(taskId);
    }
  },

  acceptTask(taskId) {
    if (window.TasksModule && typeof window.TasksModule.acceptTask === "function") {
      TasksModule.acceptTask(taskId);
    }
  },

  startTask(taskId) {
    if (window.TasksModule && typeof window.TasksModule.startTask === "function") {
      TasksModule.startTask(taskId);
    }
  },

  recordMedAdminModal(medId, action = 'Given') {
    if (window.ClinicalModule && typeof window.ClinicalModule.openMedAdminModal === "function") {
      ClinicalModule.openMedAdminModal(medId, action);
      return;
    }
    const data = DataStore.get();
    const m = data.medications.find(med => med.id === medId);
    if (!m) return;

    App.openModal(
      `Record Medication Administration`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:var(--page-bg); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${m.patientName}</strong> (${m.patientId})</div>
          <div>Medication: <strong>${m.medName}</strong> &bull; Dose: <strong>${m.dosage}</strong></div>
          <div>Route: <strong>${m.route}</strong> &bull; Scheduled: <strong>${m.scheduledTime}</strong></div>
          ${m.allergyWarning ? `<div style="font-weight:600; color:#171717; margin-top:6px;">⚠️ Allergy Alert: ${m.allergyWarning}</div>` : ''}
        </div>
        <div class="form-group">
          <label>Administration Status: <span style="font-weight:700;">${action.toUpperCase()}</span></label>
        </div>
        <div class="form-group">
          <label for="medNotesInput">Administration Remarks / Reason</label>
          <input type="text" id="medNotesInput" class="form-control" placeholder="${action === 'Given' ? 'e.g., Given with water, patient tolerated well' : 'Specify clinical reason or patient statement'}">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="Dashboard.confirmMedAdmin('${m.id}', '${action}')">Confirm Administration</button>
      `
    );
  },

  confirmMedAdmin(medId, action) {
    const input = document.getElementById("medNotesInput");
    const notes = input ? input.value.trim() : "";
    const data = DataStore.get();
    const m = data.medications.find(med => med.id === medId);
    if (m) {
      m.status = action;
      m.administeredTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      m.notes = notes;
      DataStore.save(data);

      DataStore.logActivity(`Medication ${action}`, `${m.medName} (${m.dosage}) recorded as ${action} for ${m.patientName}. Remarks: ${notes || 'None'}`, "medication");
      App.closeModal();
      App.showToast("Medication Recorded", `${m.medName} recorded as ${action}.`, "info");
      Navigation.handleHashChange();
    }
  },

  acknowledgeAlert(alertId) {
    if (window.TasksModule && typeof window.TasksModule.openAcknowledgeAlertModal === "function") {
      window.TasksModule.openAcknowledgeAlertModal(alertId);
      return;
    }
    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (!a) return;

    App.openModal(
      "Acknowledge Critical Alert",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:#FFF1F2; border:1px solid #FECDD3; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
          <strong>${a.patientName}</strong> (${a.patientId}) &mdash; ${a.alertType}<br>
          <span style="font-size:12px; color:#9F1239;">${a.description}</span>
        </div>
        <div class="form-group">
          <label for="dashAckNoteInput">Bedside Assessment &amp; Action Note <span style="color:#DC2626;">*</span></label>
          <input type="text" id="dashAckNoteInput" class="form-control" placeholder="e.g., Bedside check completed, vitals re-evaluated, MD notified">
        </div>
      </div>
      `,
      `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="Dashboard.confirmAckAlert('${a.id}')">Confirm Acknowledgment</button>
      `
    );
  },

  confirmAckAlert(alertId) {
    const input = document.getElementById("dashAckNoteInput");
    const notes = input ? input.value.trim() : "";
    if (!notes) {
      App.showToast("Note Required", "Enter a brief clinical action or assessment note before acknowledging.", "warning");
      return;
    }
    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (a) {
      a.acknowledged = true;
      const historyItem = {
        id: "HIST-" + Date.now().toString().slice(-4),
        hospital: a.hospital,
        patientId: a.patientId,
        patientName: a.patientName,
        ward: a.ward,
        alertType: a.alertType,
        priority: a.severity || "Critical",
        timestamp: "Today, " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: "Acknowledged",
        handledBy: "Sarah Johnson, RN",
        physician: "On-Duty Attending",
        description: a.description,
        notes
      };
      DataStore.addAlertHistory(historyItem);
      DataStore.save(data);
      DataStore.logActivity("Alert Acknowledged", `Critical alert for ${a.patientName} (${a.alertType}) acknowledged: ${notes}`, "emergency");
      App.closeModal();
      App.showToast("Alert Acknowledged", `Alert for ${a.patientName} has been acknowledged.`, "info");
      Navigation.handleHashChange();
    }
  },

  escalateAlertModal(alertId) {
    if (window.TasksModule && typeof window.TasksModule.escalateAlertModal === "function") {
      window.TasksModule.escalateAlertModal(alertId);
      return;
    }
    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (!a) return;

    App.openModal(
      `Escalate Critical Alert to Attending Physician`,
      `
      <div style="font-size:13.5px; line-height:1.5; color:var(--text-primary, #171717);">
        <p style="margin-bottom:12px;">You are escalating an urgent clinical alert for <strong>${a.patientName}</strong> (${a.ward}).</p>
        <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:14px; color:#171717;">
          <div style="font-weight:600; font-size:13px; margin-bottom:2px;">${a.alertType} &bull; <span style="font-weight:700; text-transform:uppercase;">${a.severity || 'Critical'}</span></div>
          <div style="font-size:12.5px; color:#666666;">${a.description}</div>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Assign Escalation Physician</label>
          <select id="escalateDocSelect" class="form-select" style="width:100%; height:36px; border:1px solid #DDDDDD; border-radius:6px; padding:0 10px;">
            ${data.doctors.map(d => `<option value="${d.name}">${d.name} (${d.spec})</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:8px;">
          <label for="escalateNotes" style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Clinical Urgency Note</label>
          <textarea id="escalateNotes" class="form-control" rows="3" style="width:100%; border:1px solid #DDDDDD; border-radius:6px; padding:8px 10px;" placeholder="Describe symptoms, vital instability, or requested orders..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="Dashboard.confirmEscalate('${a.id}')">Confirm Immediate Escalation</button>
      `
    );
  },

  confirmEscalate(alertId) {
    if (window.TasksModule && typeof window.TasksModule.confirmEscalate === "function") {
      window.TasksModule.confirmEscalate(alertId);
      return;
    }
    const docSelect = document.getElementById("escalateDocSelect");
    const notesInput = document.getElementById("escalateNotes");
    const doc = docSelect ? docSelect.value : "Attending Doctor";
    const notes = notesInput ? notesInput.value.trim() : "Urgent review requested";

    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (a) {
      a.escalated = true;
      a.acknowledged = true;

      const historyItem = {
        id: "HIST-" + Date.now().toString().slice(-4),
        hospital: a.hospital,
        patientId: a.patientId,
        patientName: a.patientName,
        ward: a.ward,
        alertType: a.alertType,
        priority: a.severity || "Critical",
        timestamp: "Today, " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: "Escalated",
        handledBy: "Sarah Johnson, RN",
        physician: doc,
        description: a.description,
        notes: notes
      };
      DataStore.addAlertHistory(historyItem);
      DataStore.save(data);

      DataStore.logActivity("Alert Escalated to Physician", `Critical alert for ${a.patientName} escalated to ${doc}. Note: ${notes}`, "emergency");
      App.closeModal();
      App.showToast("Alert Escalated", `Critical alert escalated to ${doc}. Rapid response notified.`, "info");
      Navigation.handleHashChange();
    }
  }
};

window.Dashboard = Dashboard;
window.getStatusClass = Dashboard.getStatusClass;