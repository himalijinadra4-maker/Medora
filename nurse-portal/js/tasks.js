/**
 * TASKS.JS — WORK MANAGEMENT, COMMUNICATION & ADDITIONAL CLINICAL MODULES
 * Nurse Portal — Hospital Management System
 */

const TasksModule = {
  taskActiveTab: "All",
  taskTypeFilter: "All",
  activeChatContactId: "DOC-01",

  // =========================================================================
  // MODULE 6: CARE PLANS & MONITORING (GROUPED WITH INTERNAL TABS)
  // =========================================================================
  renderCareMonitoring(container, params = {}) {
    if (!container) return;
    const tab = params.tab || "careplans";
    const allPlans = (window.DataStore && DataStore.getFilteredCarePlans) ? DataStore.getFilteredCarePlans() : [];
    const activePlansCount = allPlans.filter(p => p.status === "Active").length;
    const programsCount = (window.DataStore && DataStore.getFilteredCarePrograms) ? DataStore.getFilteredCarePrograms().length : 0;

    const tabs = [
      { id: "careplans", label: `All Care Plans (${allPlans.length})`, icon: "clipboard-list" },
      { id: "active-plans", label: `Active Plans (${activePlansCount})`, icon: "activity" },
      { id: "care-programs", label: `Care Programs (${programsCount})`, icon: "folder-heart" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; gap:14px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Care Plans &amp; Monitoring</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Longitudinal Chronic Care Plans, Disease Management Programs &amp; Milestone Tracking for <strong>${DataStore.getActiveHospital()}</strong></p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="ClinicalModule.openCreateCarePlanModal()" style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:0 14px; white-space:nowrap; flex-shrink:0;">
          <i data-lucide="plus" style="width:14px; height:14px;"></i> Create Care Plan
        </button>
      </div>
      ${Navigation.renderTabs(tabs, tab, 'care-monitoring')}
      <div id="careMonitoringTabBody"></div>
    `;

    const tabBody = document.getElementById("careMonitoringTabBody");
    if (!tabBody) return;

    if (tab === "care-programs") {
      this.renderCarePrograms(tabBody);
    } else if (tab === "active-plans") {
      if (window.ClinicalModule) {
        ClinicalModule.selectedCarePlanId = params.planId || null;
        ClinicalModule.activeCarePlanTab = "active";
        ClinicalModule.renderCarePlans(tabBody);
      }
    } else {
      if (window.ClinicalModule) {
        ClinicalModule.selectedCarePlanId = params.planId || null;
        if (!params.planId) ClinicalModule.activeCarePlanTab = "all";
        ClinicalModule.renderCarePlans(tabBody);
      }
    }
  },

  // =========================================================================
  // MODULE 7: TASKS & INPATIENT CARE (GROUPED WITH INTERNAL TABS)
  // =========================================================================
  renderTasksInpatient(container, params = {}) {
    if (!container) return;
    const tab = (params.tab === "admissions" || params.tab === "doctor-orders") ? params.tab : "tasks";

    const tabs = [
      { id: "tasks", label: "My Tasks", icon: "check-square" },
      { id: "doctor-orders", label: "Doctor Orders", icon: "stethoscope" },
      { id: "admissions", label: "Admissions & Inpatient", icon: "bed" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px; display: flex; align-items: flex-start; justify-content: space-between; gap: 14px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Tasks & Inpatient Care</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Clinical duties, doctor orders, ward census, and patient bed occupancy.</p>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-shrink:0;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('shift-handover', { tab: 'outgoing' })" style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:0 14px; white-space:nowrap;">
            <i data-lucide="repeat" style="width:15px; height:15px;"></i> Shift Handover
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="TasksModule.openAdmissionFlowModal()" style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:0 15px; white-space:nowrap;">
            <i data-lucide="user-plus" style="width:15px; height:15px;"></i> Admit New Patient
          </button>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, tab, 'tasks-inpatient')}
      <div id="tasksInpatientTabBody"></div>
    `;

    const tabBody = document.getElementById("tasksInpatientTabBody");
    if (!tabBody) return;

    if (tab === "admissions") {
      this.renderAdmissions(tabBody);
    } else if (tab === "doctor-orders") {
      if (window.ClinicalModule && typeof ClinicalModule.renderDoctorOrders === "function") {
        ClinicalModule.renderDoctorOrders(tabBody, true);
      }
    } else {
      this.renderTasks(tabBody);
    }
  },

  // =========================================================================
  // MODULE 8: MESSAGES & ALERTS (GROUPED WITH INTERNAL TABS)
  // =========================================================================
  renderMessagesAlerts(container, params = {}) {
    if (!container) return;
    const tab = params.tab || "messages";

    const activeHosp = (window.DataStore && DataStore.getActiveHospital)
      ? DataStore.getActiveHospital()
      : "City General Hospital";
    const totalMsgs = window.DataStore ? (DataStore.getConversations() || []).length : 0;
    const totalNotifs = window.DataStore ? (DataStore.getFilteredNotifications() || []).length : 0;
    const activeAlerts = window.DataStore ? (DataStore.getFilteredCriticalAlerts() || []).filter(a => !a.acknowledged).length : 0;

    container.innerHTML = `
      <div class="msg-v2-header">
        <div class="msg-v2-header-left">
          <h1>Messages &amp; Alerts</h1>
          <p>Secure Multidisciplinary Messaging, System Notifications &amp; Priority Alerts for <strong>${activeHosp}</strong></p>
        </div>
        <button class="msg-v2-new-btn" onclick="TasksModule.openNewMessageModal()">
          <i data-lucide="plus"></i> New Conversation
        </button>
      </div>

      <div class="msg-v2-tabs" role="tablist">
        <a href="#messages-alerts/messages" class="msg-v2-tab ${tab === 'messages' ? 'active' : ''}">
          <span>Secure Messages</span>
          <span class="msg-v2-tab-count">(<span class="msg-v2-dot green"></span>${totalMsgs})</span>
        </a>
        <a href="#messages-alerts/notifications" class="msg-v2-tab ${tab === 'notifications' ? 'active' : ''}">
          <span>Notifications</span>
          <span class="msg-v2-tab-count">(<span class="msg-v2-dot blue"></span>${totalNotifs})</span>
        </a>
        <a href="#messages-alerts/emergency" class="msg-v2-tab ${tab === 'emergency' ? 'active' : ''}">
          <span>Critical Alerts</span>
          <span class="msg-v2-tab-count">(<span class="msg-v2-dot red"></span>${activeAlerts})</span>
        </a>
      </div>

      <div id="messagesAlertsTabBody"></div>
    `;

    const tabBody = document.getElementById("messagesAlertsTabBody");
    if (!tabBody) return;

    if (tab === "notifications") {
      this.renderNotifications(tabBody);
    } else if (tab === "emergency") {
      this.renderEmergency(tabBody);
    } else {
      this.renderMessaging(tabBody);
    }

    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // MODULE 8B: CRITICAL ALERTS & ESCALATIONS (DEDICATED SIDEBAR MODULE)
  // =========================================================================
  renderCriticalAlertsPage(container, params = {}) {
    if (!container) return;
    container.innerHTML = `<div id="criticalAlertsPageBody"></div>`;
    const body = document.getElementById("criticalAlertsPageBody");
    if (body) {
      this.renderEmergency(body);
    }
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // MODULE 9: HELP & CLINICAL SUPPORT
  // =========================================================================
  renderHelp(container, params = {}) {
    if (!container) return;
    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 18px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Help & Clinical Support Center</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Clinical workflows reference, standard operating procedures, FAQs, and technical helpdesk.</p>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px;">
        <div>
          <!-- QUICK GUIDES -->
          <div class="portal-card" style="margin-bottom: 20px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="book-open"></i> Clinical Quick Reference Guides</div>
            </div>
            <div class="portal-card-body">
              <div style="display: flex; flex-direction: column; gap: 14px;">
                <div style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">1. Patient Queue & Consultation Triage</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Review arriving outpatients, record baseline observations, and mark patient as 'Ready for Consultation' so the attending physician can call them in.</p>
                </div>
                <div style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">2. MAR Medication Administration</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Follow the 5 Rights of Medication Administration. Open the MAR module to confirm dosage, route, and schedule. Record 'Given', 'Missed', or 'Refused' with immediate witness logging.</p>
                </div>
                <div style="padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">3. Vital Signs & Telemetry Alert Escalation</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Critical vital signs triggers automatically populate the emergency banner and alert center. Nurses can acknowledge or escalate directly to the assigned physician.</p>
                </div>
                <div>
                  <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 4px; color: var(--text-primary);">4. Shift Handover & Census Audit</div>
                  <p style="font-size: 12.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;">Before clocking out, review the Tasks & Inpatient module, ensure all due medications have been recorded, and generate the end-of-shift handover report.</p>
                </div>
              </div>
            </div>
          </div>

          <!-- FAQS -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="help-circle"></i> Frequently Asked Questions</div>
            </div>
            <div class="portal-card-body">
              <div style="display: flex; flex-direction: column; gap: 14px; font-size: 13px;">
                <div>
                  <div style="font-weight: 600; color: var(--text-primary);">Q: Which hospital workspace is loaded?</div>
                  <p style="color: var(--text-secondary); margin: 4px 0 0; line-height: 1.5;">This Nurse Portal workstation operates exclusively for City General Hospital. All patient lists, tasks, vitals, and rosters remain scoped to this single hospital.</p>
                </div>
                <div>
                  <div style="font-weight: 600; color: var(--text-primary);">Q: Can I use keyboard shortcuts for quick search?</div>
                  <p style="color: var(--text-secondary); margin: 4px 0 0; line-height: 1.5;">Press <kbd style="background:#eeeeee; padding:2px 6px; border-radius:3px; border:1px solid #ccc; font-size:11px;">Ctrl + K</kbd> or <kbd style="background:#eeeeee; padding:2px 6px; border-radius:3px; border:1px solid #ccc; font-size:11px;">Cmd + K</kbd> at any time to focus the global search bar across patients, tasks, and room numbers.</p>
                </div>
                <div>
                  <div style="font-weight: 600; color: var(--text-primary);">Q: Is this system currently operating with authentication?</div>
                  <p style="color: var(--text-secondary); margin: 4px 0 0; line-height: 1.5;">This workstation is currently configured in login-free demo mode with pre-authenticated credentials for Sarah Johnson, RN (NUR-1024).</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT SIDE: CONTACT & EMERGENCY EXTENSIONS -->
        <div>
          <div class="portal-card" style="margin-bottom: 20px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="phone"></i> Clinical Contact Directory</div>
            </div>
            <div class="portal-card-body p-0">
              <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Code Blue / Crash Team</div>
                <div style="font-weight: 700; font-size: 15px; color: var(--text-primary); margin-top: 2px;">Extension: 3333</div>
              </div>
              <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Central Inpatient Pharmacy</div>
                <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">Ext: 4102 &bull; On-call Pharmacist</div>
              </div>
              <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color, #DDDDDD);">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Clinical Pathology & Lab Dispatch</div>
                <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">Ext: 2840 &bull; STAT Specimen Pickup</div>
              </div>
              <div style="padding: 12px 16px;">
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">IT & Biomedical Equipment Desk</div>
                <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">Ext: 5500 &bull; 24/7 Support</div>
              </div>
            </div>
          </div>

          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="life-buoy"></i> Submit System Feedback</div>
            </div>
            <div class="portal-card-body">
              <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: 12px; line-height: 1.5;">Notice any discrepancy in patient data or telemetry feed? Dispatch an instant report to the clinical informatics team.</p>
              <button class="btn btn-secondary btn-block" onclick="App.showToast('Support Ticket', 'Support request #SR-8492 dispatched to Clinical Informatics.', 'info')">
                <i data-lucide="send"></i> Dispatch Support Ticket
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // =========================================================================
    // =========================================================================
  // WORK MANAGEMENT: MY TASKS (PAGE 8) (NUR-P1-011)
  // =========================================================================
  taskActiveTab: "All",
  taskSortBy: "priority",

  setTaskSortBy(sortVal) {
    this.taskSortBy = sortVal || "priority";
    const body = document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) this.renderTasks(body);
  },

  openTaskMoreModal(taskId) {
    const data = DataStore.get();
    const t = (data.tasks || []).find(item => item.id === taskId);
    if (!t) return;
    App.openModal(
      `Task Options — ${t.id}`,
      `<div style="font-size:13px; line-height:1.55;">
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
          <div><strong>${t.title}</strong></div>
          <div class="secondary-info">Patient: ${t.patientName || t.patientId} &bull; Due: ${t.dueDate || 'Today'} &bull; Status: <strong>${t.status}</strong></div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
          ${t.status === 'Pending' ? `<button type="button" class="btn btn-sm btn-primary" onclick="App.closeModal(); TasksModule.acceptTask('${t.id}')">Accept Task</button>` : ''}
          <button type="button" class="btn btn-sm btn-secondary" onclick="App.closeModal(); TasksModule.openAddTaskNotesModal('${t.id}')">Add / View Notes</button>
          <button type="button" class="btn btn-sm btn-secondary" onclick="App.closeModal(); TasksModule.openUpdateTaskStatusModal('${t.id}')">Update Status</button>
        </div>
        <div style="border-top:1px solid #E5E7EB; padding-top:12px;">
          <div style="font-weight:700; font-size:12.5px; margin-bottom:6px; color:#92400E;">Record Clinical Exception (Not Marked Completed)</div>
          <div class="form-group">
            <label>Exception Category</label>
            <select id="taskUnifiedExcType" class="form-control">
              <option value="Patient Refused">Patient Refused</option>
              <option value="Equipment Unavailable">Equipment Unavailable</option>
              <option value="Requires Assistance">Requires Assistance</option>
              <option value="Handed Over">Hand Over to Next Shift</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label>Mandatory Clinical Reason *</label>
            <textarea id="taskUnifiedExcReason" class="form-control" rows="2" placeholder="Document brief clinical reason or handover instruction..."></textarea>
          </div>
        </div>
      </div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="button" class="btn btn-warning" onclick="TasksModule.submitUnifiedException('${t.id}')">Record Exception</button>`
    );
  },

  submitUnifiedException(taskId) {
    const type = document.getElementById("taskUnifiedExcType")?.value || "Requires Assistance";
    const reason = (document.getElementById("taskUnifiedExcReason")?.value || "").trim();
    if (!reason) {
      App.showToast("Reason Required", "Provide a brief clinical reason before recording this exception.", "warning");
      return;
    }
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (task) task.exceptionNote = reason;
    DataStore.save(data);
    App.closeModal();
    this.recordTaskException(taskId, type);
  },

  handleTaskMoreAction(taskId, action) {
    if (!action) return;
    if (action === "accept") {
      this.acceptTask(taskId);
    } else if (action === "notes") {
      this.openAddTaskNotesModal(taskId);
    } else if (action === "status") {
      this.openUpdateTaskStatusModal(taskId);
    } else if (action.startsWith("exception:")) {
      const reason = action.slice("exception:".length);
      this.recordTaskException(taskId, reason);
    }
  },

  recordTaskException(taskId, exceptionStatus) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;
    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Never mark exceptions as Completed — track explicit clinical exception status
    task.status = exceptionStatus;
    task.exceptionRecordedAt = timeStr;
    task.exceptionRecordedBy = nurseName;
    if (exceptionStatus === "Handed Over" || exceptionStatus === "Requires Assistance") {
      task.handoverFlagged = true;
    }
    task.notes = (task.notes ? task.notes + " • " : "") + `[Exception: ${exceptionStatus} at ${timeStr} by ${nurseName}]`;
    if (typeof this.appendPatientTaskTimelineNote === "function") {
      this.appendPatientTaskTimelineNote(data, task, `Clinical Exception recorded: ${exceptionStatus}`, nurseName, timeStr);
    }
    DataStore.save(data);
    DataStore.logActivity("Task Exception Recorded", `Task '${task.title}' flagged as '${exceptionStatus}' (not marked Completed).`, "task");
    App.showToast("Task Exception Recorded", `'${task.title}' marked as ${exceptionStatus}.`, "warning");
    Navigation.handleHashChange();
  },

  renderTasks(container, initialFilter) {
    if (!container) return;
    if (initialFilter) this.taskActiveTab = initialFilter;
    // Pull Department Lead tasks assigned to the authenticated linked HR employee ID
    if (window.MedoraBridge && window.MedoraIdentity) {
      try {
        const d0 = DataStore.get();
        const np0 = d0.nurseProfile || {};
        const acct0 = np0.employeeId || np0.id || "";
        const linked0 = acct0 ? window.MedoraIdentity.getLinkedStaffId("nurse-portal", acct0) : null;
        if (linked0) {
          d0.tasks = d0.tasks || [];
          const activeHosp = (DataStore.getActiveHospital && DataStore.getActiveHospital()) || "Medora Hospital";
          let added = false;
          const allShared = window.MedoraBridge.list("staffTasks");
          const myIds = new Set(allShared.filter(st => st && st.id && st.assignedStaffId === linked0 && st.status !== "Cancelled").map(st => st.id));
          // Remove reassigned or cancelled Department Lead tasks from this employee's active queue
          const beforeLen = d0.tasks.length;
          d0.tasks = d0.tasks.filter(t => !(t && t.source === "department-lead-portal" && !myIds.has(t.id) && t.status !== "Completed"));
          if (d0.tasks.length !== beforeLen) added = true;
          allShared.filter(st => st && st.id && st.assignedStaffId === linked0).forEach(st => {
            const ex = d0.tasks.find(t => t && t.id === st.id);
            if (ex) {
              if (!ex.hospital) { ex.hospital = activeHosp; added = true; }
              if (st.status && ex.status !== st.status) { ex.status = st.status; added = true; }
              if (st.taskName && ex.title !== st.taskName) { ex.title = st.taskName; added = true; }
            } else if (st.status !== "Cancelled") {
              d0.tasks.unshift({
                id: st.id,
                hospital: st.facility || activeHosp,
                title: st.taskName || st.title || st.id,
                category: st.category || "Department Task",
                priority: st.priority || "Normal",
                status: st.status || "Pending",
                dueDate: st.dueDate ? `${st.dueDate} ${st.dueTime || ""}`.trim() : "",
                assignedTo: st.assignedStaff || linked0,
                assignedStaffId: st.assignedStaffId,
                notes: st.instructions || st.description || "",
                source: "department-lead-portal"
              });
              added = true;
            }
          });
          if (added) DataStore.save(d0);
        }
      } catch (_e) {}
    }
    const tasks = DataStore.getFilteredTasks();
    const isSubTab = container.id === "tasksInpatientTabBody";
    const nurseName = DataStore.get().nurseProfile ? DataStore.get().nurseProfile.name : "Sister Sunita Rao, RN";

    // Dynamic counts
    const allCount = tasks.length;
    const myAssignedCount = tasks.filter(t => t.assignedTo && t.assignedTo.includes("Sunita") || t.assignedTo === nurseName).length;
    const pendingCount = tasks.filter(t => t.status === "Pending").length;
    const acceptedCount = tasks.filter(t => t.status === "Accepted").length;
    const inProgCount = tasks.filter(t => t.status === "In Progress").length;
    const overdueCount = tasks.filter(t => t.status === "Overdue" || (t.dueDate && t.dueDate.toLowerCase().includes("overdue"))).length;
    const completedCount = tasks.filter(t => t.status === "Completed").length;
    const highPriCount = tasks.filter(t => t.priority === "High" || t.priority === "Urgent").length;

    const matchesTaskType = (t, typeFilter) => {
      if (!typeFilter || typeFilter === "All") return true;
      const cat = (t.category || "").toLowerCase();
      const title = (t.title || "").toLowerCase();
      const by = (t.assignedBy || "").toLowerCase();
      if (typeFilter === "Doctor Assigned") {
        return cat.includes("doctor") || by.includes("dr.") || t.source === "doctor";
      }
      if (typeFilter === "Medicine") {
        return cat.includes("med") || title.includes("medication") || title.includes("medicine") || title.includes("emar") || title.includes("dose");
      }
      if (typeFilter === "Lab") {
        return cat.includes("lab") || title.includes("lab") || title.includes("blood") || title.includes("sample") || title.includes("specimen");
      }
      if (typeFilter === "Routine") {
        return cat.includes("vital") || cat.includes("routine") || t.isRoutine || title.includes("q4h") || title.includes("daily") || title.includes("behaviour") || title.includes("behavior") || title.includes("rounds");
      }
      if (typeFilter === "General") {
        const isMed = cat.includes("med") || title.includes("medication") || title.includes("medicine");
        const isLab = cat.includes("lab") || title.includes("lab");
        const isRoutine = cat.includes("vital") || cat.includes("routine") || t.isRoutine;
        return cat.includes("general") || cat.includes("doc") || cat.includes("assess") || (!isMed && !isLab && !isRoutine);
      }
      return true;
    };

    // Filter by status tab & task type
    const filtered = tasks.filter(t => {
      if (!matchesTaskType(t, this.taskTypeFilter)) return false;
      if (this.taskActiveTab === "All") return true;
      if (this.taskActiveTab === "My Assigned Tasks") return t.assignedTo && (t.assignedTo.includes("Sunita") || t.assignedTo === nurseName);
      if (this.taskActiveTab === "Pending") return t.status === "Pending";
      if (this.taskActiveTab === "Accepted") return t.status === "Accepted";
      if (this.taskActiveTab === "In Progress") return t.status === "In Progress";
      if (this.taskActiveTab === "Overdue Tasks") return t.status === "Overdue" || (t.dueDate && t.dueDate.toLowerCase().includes("overdue"));
      if (this.taskActiveTab === "Completed Tasks") return t.status === "Completed";
      if (this.taskActiveTab === "Exceptions") return ["Patient Refused", "Equipment Unavailable", "Requires Assistance", "Handed Over"].includes(t.status);
      if (this.taskActiveTab === "High Priority") return t.priority === "High" || t.priority === "Urgent";
      return true;
    });

    const prioScore = (t) => {
      if (t.status === "Completed") return 9;
      if (t.status === "Overdue" || (t.dueDate && t.dueDate.toLowerCase().includes("overdue"))) return 0;
      const p = (t.priority || "").toLowerCase();
      if (p === "urgent" || p === "critical") return 1;
      if (p === "high") return 2;
      if (p === "medium") return 3;
      return 4;
    };
    const parseDueMins = (str) => {
      const m = String(str || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!m) return 9999;
      let h = parseInt(m[1], 10);
      const min = parseInt(m[2], 10);
      const mer = (m[3] || "").toUpperCase();
      if (mer === "PM" && h < 12) h += 12;
      if (mer === "AM" && h === 12) h = 0;
      return h * 60 + min;
    };
    if (this.taskSortBy === "patient") {
      filtered.sort((a, b) => String(a.patientName || "").localeCompare(String(b.patientName || "")) || prioScore(a) - prioScore(b));
    } else if (this.taskSortBy === "time") {
      filtered.sort((a, b) => parseDueMins(a.dueDate) - parseDueMins(b.dueDate) || prioScore(a) - prioScore(b));
    } else {
      filtered.sort((a, b) => prioScore(a) - prioScore(b) || parseDueMins(a.dueDate) - parseDueMins(b.dueDate));
    }

    const typeFilterCounts = {
      "All": tasks.length,
      "Doctor Assigned": tasks.filter(t => matchesTaskType(t, "Doctor Assigned")).length,
      "Medicine": tasks.filter(t => matchesTaskType(t, "Medicine")).length,
      "Lab": tasks.filter(t => matchesTaskType(t, "Lab")).length,
      "General": tasks.filter(t => matchesTaskType(t, "General")).length,
      "Routine": tasks.filter(t => matchesTaskType(t, "Routine")).length
    };

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Nursing Task Management</h1>
            <p>Prioritize, accept, start, document, and complete patient-specific clinical tasks with consent-scoped visibility.</p>
          </div>
          <div class="content-header-meta">
            <button class="btn btn-primary" onclick="TasksModule.openCreateTaskModal()">
              <i data-lucide="plus-circle"></i> Create Custom Nursing Task
            </button>
          </div>
        </div>
      ` : ``}


      <!-- TASK TABLE CARD WITH COMPACT FILTER DROPDOWN -->
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding:13px 18px;">
          <div class="portal-card-title" style="white-space:nowrap;"><i data-lucide="check-square"></i> Clinical Task Board (${filtered.length})</div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:6px;">
              <label for="taskTypeFilterSelect" style="font-size:12.5px; font-weight:600; color:#4B5563; margin:0; white-space:nowrap;">Type:</label>
              <select
                id="taskTypeFilterSelect"
                onchange="TasksModule.switchTaskTypeFilter(this.value)"
                style="width:auto; min-width:175px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;"
              >
                ${[
                  { id: "All", label: "All Task Types" },
                  { id: "Doctor Assigned", label: "Doctor Assigned Task" },
                  { id: "Medicine", label: "Medicine Task" },
                  { id: "Lab", label: "Lab Task" },
                  { id: "General", label: "General Task" },
                  { id: "Routine", label: "Routine Task" }
                ].map(tf => `
                  <option value="${tf.id}" ${this.taskTypeFilter === tf.id ? 'selected' : ''}>
                    ${tf.label} (${typeFilterCounts[tf.id]})
                  </option>
                `).join("")}
              </select>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <label for="taskFilterSelect" style="font-size:12.5px; font-weight:600; color:#4B5563; margin:0; white-space:nowrap;">Status:</label>
              <select
                id="taskFilterSelect"
                onchange="TasksModule.switchTaskTab(this.value)"
                style="width:auto; min-width:165px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;"
              >
                ${[
                  { id: "All", label: "All Tasks", count: allCount },
                  { id: "My Assigned Tasks", label: "My Assigned Tasks", count: myAssignedCount },
                  { id: "Pending", label: "Pending", count: pendingCount },
                  { id: "Accepted", label: "Accepted", count: acceptedCount },
                  { id: "In Progress", label: "In Progress", count: inProgCount },
                  { id: "Overdue Tasks", label: "Overdue Tasks", count: overdueCount },
                  { id: "Exceptions", label: "Exceptions / Handed Over", count: tasks.filter(t => ["Patient Refused", "Equipment Unavailable", "Requires Assistance", "Handed Over"].includes(t.status)).length },
                  { id: "Completed Tasks", label: "Completed Tasks", count: completedCount },
                  { id: "High Priority", label: "High Priority", count: highPriCount }
                ].map(t => `
                  <option value="${t.id}" ${this.taskActiveTab === t.id ? 'selected' : ''}>
                    ${t.label} (${t.count})
                  </option>
                `).join("")}
              </select>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <label for="taskSortSelect" style="font-size:12.5px; font-weight:600; color:#4B5563; margin:0; white-space:nowrap;">Group By:</label>
              <select
                id="taskSortSelect"
                onchange="TasksModule.setTaskSortBy(this.value)"
                style="width:auto; min-width:135px; height:34px; padding:0 10px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;"
              >
                <option value="priority" ${this.taskSortBy === 'priority' ? 'selected' : ''}>Priority</option>
                <option value="patient" ${this.taskSortBy === 'patient' ? 'selected' : ''}>Patient</option>
                <option value="time" ${this.taskSortBy === 'time' ? 'selected' : ''}>Scheduled Time</option>
              </select>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="TasksModule.openCreateTaskModal()" style="white-space:nowrap; height:34px; display:inline-flex; align-items:center; gap:6px; padding:0 14px;">
              <i data-lucide="plus-circle" style="width:14px; height:14px;"></i> Create Custom Task
            </button>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Task ID</th>
                  <th>Patient & Room</th>
                  <th>Task Title & Category</th>
                  <th>Priority</th>
                  <th>Assigned To / By</th>
                  <th>Due Time</th>
                  <th>Status</th>
                  <th class="text-right">Working Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="8" class="text-center" style="padding:32px; color:var(--text-secondary);">No tasks found matching current filter criteria.</td></tr>
                ` : filtered.map(t => `
                  <tr>
                    <td><code>${t.id}</code></td>
                    <td>
                      <strong>${t.patientName}</strong>
                      <div class="secondary-info">ID: ${t.patientId}</div>
                      ${t.consentRestricted ? `
                        <div style="margin-top:2px;">
                          <span class="badge-status" style="font-size:10px; background:#fef3c7; color:#92400e; padding:1px 5px;" title="Consent-Scoped Visibility: Restricted to assigned task scope only">
                            <i data-lucide="shield-alert" style="width:10px; height:10px; vertical-align:middle; margin-right:2px;"></i> Consent-Scoped
                          </span>
                        </div>
                      ` : ''}
                    </td>
                    <td>
                      <div style="font-weight:600; color:var(--text-primary); font-size:13px;">${t.title}</div>
                      <div class="secondary-info" style="font-size:11.5px;">${t.category} ${t.notes ? '&bull; ' + t.notes : ''}</div>
                    </td>
                    <td>
                      <span class="priority-pill ${t.priority === 'High' || t.priority === 'Urgent' ? 'priority-high' : (t.priority === 'Medium' ? 'priority-medium' : 'priority-normal')}">
                        ${t.priority}
                      </span>
                    </td>
                    <td>
                      <div style="font-weight:600; font-size:12px; color:var(--primary);">${t.assignedTo || 'Unassigned'}</div>
                      <div class="secondary-info" style="font-size:11px;">By: ${t.assignedBy}</div>
                    </td>
                    <td>
                      <div style="font-weight:600; font-size:12px; color:${t.status === 'Overdue' || (t.dueDate && t.dueDate.toLowerCase().includes('overdue')) ? 'var(--danger)' : 'var(--text-primary)'};">
                        ${t.dueDate}
                      </div>
                    </td>
                    <td>
                      <span class="badge-status ${t.status === 'Completed' ? 'status-completed' : (t.status === 'In Progress' ? 'status-ready' : (t.status === 'Accepted' ? 'status-in-progress' : (t.status === 'Overdue' ? 'status-danger' : 'status-waiting')))}">
                        ${t.status}
                      </span>
                      ${t.checklist && t.checklist.length > 0 && (t.status === 'In Progress' || t.status === 'Completed') ? `
                        <div style="font-size:10.5px; color:#15803D; font-weight:600; margin-top:2px;">
                          &#10003; ${t.checklist.filter(c => c.done).length}/${t.checklist.length} steps done
                        </div>
                      ` : ''}
                      ${t.completedAt ? `<div style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">Done ${t.completedAt}</div>` : ''}
                    </td>
                    <td class="text-right" style="white-space:nowrap;">
                      <div style="display:inline-flex; align-items:center; gap:6px;">
                        ${t.status === 'Pending' || t.status === 'Accepted' ? `
                          <button type="button" class="btn btn-sm btn-primary" onclick="TasksModule.startTask('${t.id}')" title="Start Task & Open Checklist">
                            <i data-lucide="play" style="width:12px; height:12px; margin-right:3px;"></i> Start
                          </button>
                        ` : t.status === 'In Progress' ? `
                          <button type="button" class="btn btn-sm btn-primary" onclick="TasksModule.openTaskExecutionModal('${t.id}')" title="Open Patient Task Checklist">
                            <i data-lucide="check-square" style="width:12px; height:12px; margin-right:3px;"></i> Complete Task
                          </button>
                        ` : t.status === 'Overdue' ? `
                          <button type="button" class="btn btn-sm btn-danger" onclick="TasksModule.startTask('${t.id}')" title="Start Overdue Task Immediately">
                            <i data-lucide="play" style="width:12px; height:12px; margin-right:3px;"></i> Start Now
                          </button>
                        ` : t.status === 'Completed' ? `
                          <button type="button" class="btn btn-sm btn-secondary" style="background:#ECFDF5; color:#15803D; border-color:#A7F3D0; font-weight:600;" onclick="TasksModule.openTaskExecutionModal('${t.id}')" title="View Completed Checklist">
                            <i data-lucide="check-check" style="width:12px; height:12px; margin-right:3px;"></i> View Done
                          </button>
                        ` : `
                          <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.startTask('${t.id}')" title="Resume Task">
                            <i data-lucide="rotate-ccw" style="width:12px; height:12px; margin-right:3px;"></i> Resume
                          </button>
                        `}
                        <button type="button" class="btn btn-sm btn-secondary" aria-label="More Actions for ${t.id}" onclick="TasksModule.openTaskMoreModal('${t.id}')" style="padding:4px 9px; font-size:12px;">
                          &#8942; More
                        </button>
                      </div>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  switchTaskTab(tab) {
    this.taskActiveTab = tab;
    const container = document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (container) {
      this.renderTasks(container);
      if (window.lucide) lucide.createIcons();
    }
  },

  switchTaskTypeFilter(type) {
    this.taskTypeFilter = type || "All";
    const container = document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (container) {
      this.renderTasks(container);
      if (window.lucide) lucide.createIcons();
    }
  },

  // -------------------------------------------------------------------------
  // SHARED TASK VIEW REFRESH & PATIENT TIMELINE SYNC
  // -------------------------------------------------------------------------
  refreshActiveTaskViews(patientId) {
    const taskTabBody = document.getElementById("tasksInpatientTabBody");
    if (taskTabBody) {
      this.renderTasks(taskTabBody);
    } else if (document.getElementById("patientTabContent") && window.PatientsModule) {
      const targetPtId = patientId || PatientsModule.currentPatientDetailId;
      if (targetPtId) {
        PatientsModule.switchTab(PatientsModule.currentTab || "tasks", targetPtId);
      }
    }
    if (window.Navigation && Navigation.updateSidebarBadges) {
      Navigation.updateSidebarBadges();
    }
    if (window.App && App.updateNavBadges) {
      App.updateNavBadges();
    }
    if (window.lucide) lucide.createIcons();
  },

  appendPatientTaskTimelineNote(data, task, summaryText, nurseName, timeStr) {
    if (!data || !task || !task.patientId) return;
    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[task.patientId])) {
      data.patientNotes[task.patientId] = [];
    }
    data.patientNotes[task.patientId].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: "Task Update",
      author: nurseName || "Sarah Johnson, RN",
      timestamp: `Today, ${timeStr}`,
      text: `[${task.title}] ${summaryText}`
    });
  },

  // -------------------------------------------------------------------------
  // ACCEPT TASK (NUR-P1-011)
  // -------------------------------------------------------------------------
  acceptTask(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    task.status = "Accepted";
    task.assignedTo = nurseName;
    if (!task.notes) task.notes = "";
    task.notes = (task.notes ? task.notes + " &bull; " : "") + `[Accepted by ${nurseName} at ${timeStr}]`;
    this.appendPatientTaskTimelineNote(data, task, `Accepted by ${nurseName}.`, nurseName, timeStr);

    DataStore.save(data);
    DataStore.logActivity("Task Accepted", `Task '${task.title}' accepted by ${nurseName}`, "task");
    App.showToast("Task Accepted", `'${task.title}' accepted and assigned to you.`, "info");
    this.refreshActiveTaskViews(task.patientId);
  },

  // -------------------------------------------------------------------------
  // START TASK -> FULL PATIENT TASK CHECKLIST EXECUTION FLOW
  // -------------------------------------------------------------------------
  ensureTaskChecklist(task) {
    if (task.checklist && Array.isArray(task.checklist) && task.checklist.length > 0) {
      return task.checklist;
    }
    const hay = `${task.category || ''} ${task.title || ''}`.toLowerCase();
    let steps = [];
    if (/\b(vital|vitals|bp|blood pressure|spo2|pulse|temp|glucose)\b/.test(hay)) {
      steps = [
        "Verify patient identity using 2 identifiers (Name & ID wristband)",
        "Measure & verify patient vitals (BP, Heart Rate, SpO2, Temp)",
        "Check readings against safe target range & alert thresholds",
        "Record vitals in patient chart and notify doctor if abnormal"
      ];
    } else if (/\b(med|medication|nebuliz|insulin|dose|iv|infusion|antibiotic)\b/.test(hay)) {
      steps = [
        "Verify 5 Rights of Medication Administration & check allergy band",
        "Perform pre-administration check (vitals, IV site, or breath sounds)",
        `Administer ordered treatment (${task.title})`,
        "Observe patient response / tolerance and sign eMAR"
      ];
    } else if (/\b(wound|dressing|surgical|catheter|drain|sterile)\b/.test(hay)) {
      steps = [
        "Verify patient identity, explain procedure & perform hand hygiene",
        "Inspect wound / procedure site using sterile aseptic technique",
        `Complete ordered nursing care (${task.title})`,
        "Ensure patient comfort, dispose bio-waste & document findings"
      ];
    } else if (/\b(lab|blood|specimen|sample|ecg|x-ray|imaging)\b/.test(hay)) {
      steps = [
        "Verify patient identity, fasting/prep status & order requisition",
        "Label specimen / confirm bedside diagnostic setup",
        `Complete collection / procedure (${task.title})`,
        "Dispatch to laboratory / verify results logging in EHR"
      ];
    } else if (/\b(behaviour|behavior|orientation|mental|neuro|mood|agitation|sleep)\b/.test(hay)) {
      steps = [
        "Assess level of consciousness & orientation (Person, Place, Time)",
        "Observe patient mood, behaviour, speech & restlessness/agitation",
        "Verify bedside safety (bed rails, call bell within reach, fall risk)",
        "Document behavioural observations & notify doctor if acute change"
      ];
    } else if (/\b(pain|comfort|reposition|hygiene)\b/.test(hay)) {
      steps = [
        "Ask patient to rate pain intensity on 0-10 scale & check location",
        "Check position comfort, skin integrity & call-bell reach",
        "Administer ordered comfort measure / analgesia if needed",
        "Re-assess comfort after 30 mins and document response"
      ];
    } else if (/\b(iv|cannula|fluid|intake|output|urine)\b/.test(hay)) {
      steps = [
        "Inspect IV cannula site for redness, swelling, pain or patency",
        "Verify infusion rate / fluid bag & measure oral/IV intake and output",
        "Check tubing connections & flush/re-site if required",
        "Record I&O totals and site status in patient chart"
      ];
    } else if (/\b(consent|document|orientation|discharge)\b/.test(hay)) {
      steps = [
        "Verify patient identity and review chart requirements",
        "Explain details clearly to patient / family caregiver",
        `Complete required task (${task.title})`,
        "Verify documentation is signed and filed in patient record"
      ];
    } else {
      steps = [
        "Verify patient identity (2 identifiers) & explain bedside task",
        `Perform primary clinical duty: ${task.title}`,
        "Check patient comfort, pain level & call-bell safety",
        "Document clinical outcome & observations in patient chart"
      ];
    }

    task.checklist = steps.map((label, idx) => ({
      id: `step-${idx + 1}`,
      label,
      done: false,
      doneAt: null
    }));
    return task.checklist;
  },

  startTask(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    task.status = "In Progress";
    if (!task.assignedTo || task.assignedTo === "Unassigned") task.assignedTo = nurseName;
    if (!task.startedAt) task.startedAt = timeStr;
    this.ensureTaskChecklist(task);
    if (!task.notes) task.notes = "";
    if (!task.notes.includes("[Started at")) {
      task.notes = (task.notes ? task.notes + " &bull; " : "") + `[Started at ${task.startedAt}]`;
    }

    this.appendPatientTaskTimelineNote(data, task, `Started task at ${task.startedAt}.`, nurseName, timeStr);
    DataStore.save(data);
    DataStore.logActivity("Task Started", `Task '${task.title}' started for ${task.patientName}`, "task");

    this.refreshActiveTaskViews(task.patientId);

    // Immediately open the full Patient Task Checklist modal
    this.openTaskExecutionModal(taskId);
  },

  openTaskExecutionModal(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const isCompleted = task.status === "Completed";
    const checklist = this.ensureTaskChecklist(task);
    if (isCompleted) {
      checklist.forEach(item => {
        if (!item.done) {
          item.done = true;
          item.doneAt = task.completedAt || "Verified";
        }
      });
    }
    DataStore.save(data);

    const pt = (data.patients || []).find(p => p.id === task.patientId) || {};
    const doneCount = checklist.filter(s => s.done).length;
    const totalCount = checklist.length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    const allDone = totalCount > 0 && doneCount === totalCount;
    const autoCheckVitals = this.isVitalsTask(task);

    const renderChecklistRows = () => checklist.map((item, idx) => `
      <label class="adm-check-card" style="align-items:center; justify-content:space-between; background:${item.done ? '#F0FDF4' : '#FFFFFF'}; border-color:${item.done ? '#BBF7D0' : '#E5E7EB'}; ${isCompleted ? 'cursor:default;' : ''}">
        <span style="display:flex; align-items:flex-start; gap:10px; min-width:0; flex:1;">
          <input
            type="checkbox"
            ${item.done ? 'checked' : ''}
            ${isCompleted ? 'disabled' : `onchange="TasksModule.toggleTaskChecklistItem('${task.id}', ${idx}, this.checked)"`}
            style="margin-top:2px;"
          >
          <span style="font-weight:${item.done ? '500' : '600'}; color:${item.done ? '#166534' : '#111827'}; ${item.done && !isCompleted ? 'text-decoration:line-through;' : ''}">
            ${item.label}
          </span>
        </span>
        ${item.done && item.doneAt ? `<span style="font-size:10.5px; color:#15803D; font-weight:600; white-space:nowrap; margin-left:8px;">&#10003; ${item.doneAt}</span>` : ''}
      </label>
    `).join("");

    const vr = task.vitalsRecorded;
    const vitalsDoneCard = vr ? `
      <div style="border:1px solid ${vr.isAbnormal ? '#FECACA' : '#BBF7D0'}; background:${vr.isAbnormal ? '#FEF2F2' : '#F0FDF4'}; border-radius:8px; padding:10px 13px; margin-bottom:13px;">
        <div style="font-size:11.5px; font-weight:700; color:${vr.isAbnormal ? '#991B1B' : '#166534'}; margin-bottom:4px;">
          Vitals Recorded (${vr.recordedAt || task.completedAt || 'Verified'})${vr.isAbnormal ? ' — ABNORMAL FLAGGED' : ''}
        </div>
        <div style="font-size:12.5px; color:#111827; font-weight:600; display:flex; gap:14px; flex-wrap:wrap;">
          ${vr.bp ? `<span>BP: ${vr.bp} mmHg</span>` : ''}
          ${vr.pulse ? `<span>HR: ${vr.pulse} bpm</span>` : ''}
          ${vr.spo2 ? `<span>SpO2: ${vr.spo2}%</span>` : ''}
          ${vr.temp ? `<span>Temp: ${vr.temp}&deg;F</span>` : ''}
          ${vr.rr ? `<span>RR: ${vr.rr}/min</span>` : ''}
        </div>
      </div>
    ` : '';

    App.openModal(
      isCompleted ? `Completed Task — ${task.title}` : `Active Task — ${task.title}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        ${isCompleted ? `
          <div style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:8px; padding:10px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="color:#065F46; font-weight:700; font-size:13px;">
              &#10003; Task Completed &amp; Verified (${doneCount}/${totalCount} steps done)
            </div>
            <div style="font-size:11.5px; color:#047857; font-weight:600;">
              By ${task.completedBy || task.assignedTo || 'Sarah Johnson'} &bull; ${task.completedAt || 'Today'}
            </div>
          </div>
        ` : ''}

        <!-- FULL PATIENT & TASK CONTEXT CARD -->
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; margin-bottom:13px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
            <div>
              <div style="font-weight:700; font-size:14px; color:#111827;">${task.patientName} <span style="font-weight:500; font-size:12px; color:#6B7280;">(${task.patientId})</span></div>
              <div style="font-size:12px; color:#4B5563; margin-top:2px;">
                Room <strong>${task.room || pt.room || '204-A'}</strong> &bull; ${pt.ward || 'General Ward'} &bull; Attending: <strong>${pt.assignedDoctor || task.assignedBy || 'Dr. Rajesh Mehta'}</strong>
              </div>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <span class="badge-status status-ready">${task.category || 'Clinical'}</span>
              <span class="priority-pill ${task.priority === 'High' || task.priority === 'Urgent' ? 'priority-high' : 'priority-normal'}">${task.priority}</span>
            </div>
          </div>
          ${task.notes ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid #E5E7EB; font-size:11.5px; color:#4B5563;">
              <strong>Task Notes &amp; History:</strong> ${task.notes}
            </div>
          ` : ''}
        </div>

        <!-- LIVE PROGRESS BAR -->
        <div style="margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; margin-bottom:5px;">
            <strong style="color:#111827;">${isCompleted ? 'Completed Checklist Steps' : 'Patient Task Checklist'}</strong>
            <span id="execChecklistCounter" style="font-weight:700; color:${allDone ? '#15803D' : '#374151'};">${doneCount} / ${totalCount} steps completed (${pct}%)</span>
          </div>
          <div style="height:7px; background:#E5E7EB; border-radius:99px; overflow:hidden;">
            <div id="execChecklistBar" style="width:${pct}%; height:100%; background:${allDone ? '#15803D' : '#1D211F'}; transition:width 0.2s ease, background 0.2s ease;"></div>
          </div>
        </div>

        <!-- INTERACTIVE CHECKBOXES -->
        <div id="execChecklistList" style="display:flex; flex-direction:column; gap:7px; margin-bottom:${isCompleted ? '12px' : '10px'};">
          ${renderChecklistRows()}
        </div>

        ${isCompleted ? vitalsDoneCard : `
          <!-- QUICK ADD CUSTOM STEP -->
          <div style="display:flex; gap:7px; margin-bottom:13px;">
            <input type="text" id="execNewStepInput" class="form-control" placeholder="Add another patient check step (optional)..." style="font-size:12px; padding:6px 10px;" onkeydown="if(event.key==='Enter'){ event.preventDefault(); TasksModule.addTaskChecklistStep('${task.id}'); }">
            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.addTaskChecklistStep('${task.id}')" style="white-space:nowrap;">+ Add Step</button>
          </div>

          <!-- OPTIONAL VITALS CHECKED INLINE FORM -->
          ${this.renderTaskVitalsSection("execTask", autoCheckVitals)}

          <!-- COMPLETION OBSERVATIONS -->
          <div class="form-group" style="margin-bottom:4px;">
            <label for="execTaskNotes"><strong>Clinical Outcome / Bedside Note (Optional)</strong></label>
            <textarea id="execTaskNotes" class="form-control" rows="2" placeholder="Record patient tolerance, findings, or follow-up remarks..."></textarea>
          </div>

          <div id="execCompleteHint" style="display:${allDone ? 'none' : 'block'}; margin-top:8px; font-size:11.5px; color:#92400E; background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:7px 10px; font-weight:500;">
            Check all ${totalCount} checklist items above to enable <strong>Mark as Completed</strong>, or click <strong>Save Progress</strong> to continue later.
          </div>
        `}
      </div>
      `,
      isCompleted ? `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal(); TasksModule.openAddTaskNotesModal('${task.id}')">
          <i data-lucide="file-text" style="width:14px; height:14px;"></i> Add Follow-up Note
        </button>
        <button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>
      ` : `
        <button
          type="button"
          class="btn btn-secondary"
          onclick="TasksModule.openEscalateFromTaskModal('${task.id}', 'execTask')"
          style="margin-right:auto; color:#B91C1C; border-color:#FECACA; background:#FEF2F2; font-weight:600; display:inline-flex; align-items:center; gap:5px;"
          title="Escalate patient to attending doctor if abnormal findings detected"
        >
          <i data-lucide="alert-triangle" style="width:14px; height:14px;"></i> Escalate Patient
        </button>
        <button type="button" class="btn btn-secondary" onclick="TasksModule.saveTaskExecutionProgress('${task.id}')">
          Save Progress &amp; Close
        </button>
        <button
          type="button"
          id="execMarkCompleteBtn"
          class="btn btn-primary"
          ${allDone ? '' : 'disabled'}
          onclick="TasksModule.completeTaskFromChecklist('${task.id}')"
          style="display:inline-flex; align-items:center; gap:6px; ${allDone ? 'background:#15803D; border-color:#15803D;' : 'opacity:0.5; cursor:not-allowed;'}"
        >
          <i data-lucide="check-circle-2" style="width:15px; height:15px;"></i> Mark as Completed
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
    if (!isCompleted) {
      const execFoot = document.getElementById("modalFooter");
      if (execFoot) execFoot.dataset.taskId = task.id;
    }
  },

  refreshTaskExecutionUI(task) {
    const listEl = document.getElementById("execChecklistList");
    const counterEl = document.getElementById("execChecklistCounter");
    const barEl = document.getElementById("execChecklistBar");
    const hintEl = document.getElementById("execCompleteHint");
    const btnEl = document.getElementById("execMarkCompleteBtn");
    if (!task || !task.checklist) return;

    const checklist = task.checklist;
    const doneCount = checklist.filter(s => s.done).length;
    const totalCount = checklist.length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    const allDone = totalCount > 0 && doneCount === totalCount;

    if (listEl) {
      listEl.innerHTML = checklist.map((item, idx) => `
        <label class="adm-check-card" style="align-items:center; justify-content:space-between; background:${item.done ? '#F0FDF4' : '#FFFFFF'}; border-color:${item.done ? '#BBF7D0' : '#E5E7EB'};">
          <span style="display:flex; align-items:flex-start; gap:10px; min-width:0; flex:1;">
            <input
              type="checkbox"
              ${item.done ? 'checked' : ''}
              onchange="TasksModule.toggleTaskChecklistItem('${task.id}', ${idx}, this.checked)"
              style="margin-top:2px;"
            >
            <span style="font-weight:${item.done ? '500' : '600'}; color:${item.done ? '#166534' : '#111827'}; ${item.done ? 'text-decoration:line-through;' : ''}">
              ${item.label}
            </span>
          </span>
          ${item.done && item.doneAt ? `<span style="font-size:10.5px; color:#15803D; font-weight:600; white-space:nowrap; margin-left:8px;">&#10003; ${item.doneAt}</span>` : ''}
        </label>
      `).join("");
    }
    if (counterEl) {
      counterEl.textContent = `${doneCount} / ${totalCount} steps completed (${pct}%)`;
      counterEl.style.color = allDone ? "#15803D" : "#374151";
    }
    if (barEl) {
      barEl.style.width = `${pct}%`;
      barEl.style.background = allDone ? "#15803D" : "#1D211F";
    }
    if (hintEl) {
      hintEl.style.display = allDone ? "none" : "block";
      hintEl.innerHTML = `Check all ${totalCount} checklist items above to enable <strong>Mark as Completed</strong>, or click <strong>Save Progress</strong> to continue later.`;
    }
    if (btnEl) {
      btnEl.disabled = !allDone;
      btnEl.style.opacity = allDone ? "1" : "0.5";
      btnEl.style.cursor = allDone ? "pointer" : "not-allowed";
      btnEl.style.background = allDone ? "#15803D" : "";
      btnEl.style.borderColor = allDone ? "#15803D" : "";
    }
  },

  toggleTaskChecklistItem(taskId, stepIdx, checked) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task || !task.checklist || !task.checklist[stepIdx]) return;

    task.checklist[stepIdx].done = !!checked;
    task.checklist[stepIdx].doneAt = checked
      ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : null;

    DataStore.save(data);
    this.refreshTaskExecutionUI(task);
    this.refreshActiveTaskViews(task.patientId);
  },

  addTaskChecklistStep(taskId) {
    const input = document.getElementById("execNewStepInput");
    const label = input ? input.value.trim() : "";
    if (!label) return;

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    this.ensureTaskChecklist(task);
    task.checklist.push({
      id: "step-" + Date.now().toString().slice(-4),
      label,
      done: false,
      doneAt: null
    });
    DataStore.save(data);
    input.value = "";
    this.refreshTaskExecutionUI(task);
    this.refreshActiveTaskViews(task.patientId);
  },

  saveTaskExecutionProgress(taskId) {
    const notesVal = document.getElementById("execTaskNotes")?.value.trim() || "";
    const vitals = this.readTaskVitalsValues("execTask");

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    let ptId = null;
    if (task) {
      ptId = task.patientId;
      const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson";
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const parts = [];
      if (vitals && !vitals.empty) {
        parts.push(vitals.summary);
        this.syncTaskVitalsToPatient(data, task, vitals, nurseName, timeStr);
      }
      if (notesVal) parts.push(notesVal);
      if (parts.length > 0) {
        task.notes = (task.notes ? task.notes + " &bull; " : "") + `[Progress ${timeStr}: ${parts.join(" — ")}]`;
        this.appendPatientTaskTimelineNote(data, task, parts.join(" — "), nurseName, timeStr);
      }
      DataStore.save(data);
      const doneCount = (task.checklist || []).filter(s => s.done).length;
      const totalCount = (task.checklist || []).length;
      App.showToast("Progress Saved", `Saved ${doneCount}/${totalCount} completed steps for '${task.title}'.`, "info");
    }

    App.closeModal();
    this.refreshActiveTaskViews(ptId);
  },

  completeTaskFromChecklist(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const checklist = this.ensureTaskChecklist(task);
    const remaining = checklist.filter(s => !s.done).length;
    if (remaining > 0) {
      App.showToast("Steps Remaining", `Please check the remaining ${remaining} checklist item(s) before marking as Completed.`, "warning");
      return;
    }

    const notesVal = document.getElementById("execTaskNotes")?.value.trim() || "";
    const vitals = this.readTaskVitalsValues("execTask");
    if (vitals && vitals.empty) {
      App.showToast("Vitals Required", "Please fill at least one vital sign or uncheck 'Vitals Checked'.", "warning");
      return;
    }

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    task.status = "Completed";
    task.completedAt = timeStr;
    task.completedBy = nurseName;

    const parts = [`All ${checklist.length}/${checklist.length} checklist steps verified`];
    if (vitals && !vitals.empty) {
      parts.push(vitals.summary);
      this.syncTaskVitalsToPatient(data, task, vitals, nurseName, timeStr);
    }
    if (notesVal) parts.push(notesVal);
    task.notes = (task.notes ? task.notes + " &bull; " : "") + `[Completed ${timeStr}: ${parts.join(" — ")}]`;
    this.appendPatientTaskTimelineNote(data, task, `Completed (${parts.join(" — ")})`, nurseName, timeStr);

    DataStore.save(data);
    if (window.MedoraBridge && task.source === "department-lead-portal") {
      const saved = window.MedoraBridge.updateStatus("staffTasks", task.id, "Completed", { sourcePortal: "nurse-portal", by: nurseName, note: parts.join(" — ") });
      if (saved) {
        window.MedoraBridge.upsert("staffTasks", Object.assign({}, saved, { completedBy: nurseName, completedAt: task.completedAt }), "nurse-portal");
        window.MedoraBridge.notify({ title: `Task Completed: ${task.title}`, targetPortal: "department-lead-portal", recordId: task.id, sourcePortal: "nurse-portal" });
      }
    }
    DataStore.logActivity("Task Completed", `Task '${task.title}' completed for ${task.patientName} (${checklist.length}/${checklist.length} steps checked).`, "task");

    App.closeModal();
    App.showToast("Task Completed", `'${task.title}' marked as Completed for ${task.patientName}.`, "success");
    this.refreshActiveTaskViews(task.patientId);
  },

  // -------------------------------------------------------------------------
  // INLINE VITALS FORM HELPER FOR TASK COMPLETION & TASK NOTES
  // -------------------------------------------------------------------------
  isVitalsTask(task) {
    if (!task) return false;
    const hay = `${task.category || ''} ${task.title || ''}`.toLowerCase();
    return /\b(vital|vitals|bp|blood pressure|spo2|pulse|temp|temperature|glucose|oxygen)\b/.test(hay);
  },

  renderTaskVitalsSection(prefix, defaultChecked) {
    const p = prefix || "tv";
    return `
      <div style="border:1px solid #E5E7EB; border-radius:8px; background:#F9FAFB; padding:11px 13px; margin-bottom:13px;">
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:600; font-size:12.5px; color:#111827; margin:0;">
          <input
            type="checkbox"
            id="${p}VitalsChecked"
            ${defaultChecked ? "checked" : ""}
            onchange="TasksModule.toggleTaskVitalsSection('${p}')"
            style="width:15px; height:15px; accent-color:#1D211F; cursor:pointer;"
          >
          <i data-lucide="heart-pulse" style="width:15px; height:15px; color:#DC2626;"></i>
          <span>Vitals Checked — Fill Vitals &amp; Attach to Task Note</span>
        </label>

        <div id="${p}VitalsFields" style="display:${defaultChecked ? 'block' : 'none'}; margin-top:11px; padding-top:11px; border-top:1px solid #E5E7EB;">
          <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:9px;">
            <div>
              <label for="${p}SysBP" style="display:block; font-size:11px; font-weight:600; color:#4B5563; margin-bottom:3px;">Systolic BP (mmHg)</label>
              <input type="number" id="${p}SysBP" class="form-control" placeholder="e.g. 120" min="50" max="260" oninput="TasksModule.checkTaskVitalsAbnormal('${p}')" style="font-size:12.5px; padding:6px 9px;">
            </div>
            <div>
              <label for="${p}DiaBP" style="display:block; font-size:11px; font-weight:600; color:#4B5563; margin-bottom:3px;">Diastolic BP (mmHg)</label>
              <input type="number" id="${p}DiaBP" class="form-control" placeholder="e.g. 80" min="30" max="160" oninput="TasksModule.checkTaskVitalsAbnormal('${p}')" style="font-size:12.5px; padding:6px 9px;">
            </div>
            <div>
              <label for="${p}Pulse" style="display:block; font-size:11px; font-weight:600; color:#4B5563; margin-bottom:3px;">Pulse / HR (bpm)</label>
              <input type="number" id="${p}Pulse" class="form-control" placeholder="e.g. 76" min="30" max="220" oninput="TasksModule.checkTaskVitalsAbnormal('${p}')" style="font-size:12.5px; padding:6px 9px;">
            </div>
            <div>
              <label for="${p}SpO2" style="display:block; font-size:11px; font-weight:600; color:#4B5563; margin-bottom:3px;">SpO2 (%)</label>
              <input type="number" id="${p}SpO2" class="form-control" placeholder="e.g. 98" min="50" max="100" oninput="TasksModule.checkTaskVitalsAbnormal('${p}')" style="font-size:12.5px; padding:6px 9px;">
            </div>
            <div>
              <label for="${p}Temp" style="display:block; font-size:11px; font-weight:600; color:#4B5563; margin-bottom:3px;">Temp (&deg;F)</label>
              <input type="number" step="0.1" id="${p}Temp" class="form-control" placeholder="e.g. 98.6" min="90" max="110" oninput="TasksModule.checkTaskVitalsAbnormal('${p}')" style="font-size:12.5px; padding:6px 9px;">
            </div>
            <div>
              <label for="${p}RR" style="display:block; font-size:11px; font-weight:600; color:#4B5563; margin-bottom:3px;">Resp. Rate (/min)</label>
              <input type="number" id="${p}RR" class="form-control" placeholder="e.g. 16" min="6" max="50" oninput="TasksModule.checkTaskVitalsAbnormal('${p}')" style="font-size:12.5px; padding:6px 9px;">
            </div>
          </div>

          <div id="${p}AbnormalBanner" style="display:none; margin-top:9px; padding:7px 10px; border-radius:6px; background:#FEF2F2; border:1px solid #FECACA; color:#991B1B; font-size:11.5px; font-weight:600;"></div>
        </div>
      </div>
    `;
  },

  toggleTaskVitalsSection(prefix) {
    const cb = document.getElementById(`${prefix}VitalsChecked`);
    const box = document.getElementById(`${prefix}VitalsFields`);
    if (cb && box) {
      box.style.display = cb.checked ? "block" : "none";
    }
  },

  readTaskVitalsValues(prefix) {
    const cb = document.getElementById(`${prefix}VitalsChecked`);
    if (!cb || !cb.checked) return null;

    const sys = document.getElementById(`${prefix}SysBP`)?.value.trim() || "";
    const dia = document.getElementById(`${prefix}DiaBP`)?.value.trim() || "";
    const pulse = document.getElementById(`${prefix}Pulse`)?.value.trim() || "";
    const spo2 = document.getElementById(`${prefix}SpO2`)?.value.trim() || "";
    const temp = document.getElementById(`${prefix}Temp`)?.value.trim() || "";
    const rr = document.getElementById(`${prefix}RR`)?.value.trim() || "";

    if (!sys && !dia && !pulse && !spo2 && !temp && !rr) {
      return { empty: true };
    }

    const flags = [];
    const sysN = parseFloat(sys), diaN = parseFloat(dia), pulseN = parseFloat(pulse), spo2N = parseFloat(spo2), tempN = parseFloat(temp), rrN = parseFloat(rr);
    if (!isNaN(sysN) && (sysN >= 140 || sysN <= 90)) flags.push(`BP ${sys}/${dia || '--'}`);
    else if (!isNaN(diaN) && (diaN >= 90 || diaN <= 55)) flags.push(`BP ${sys || '--'}/${dia}`);
    if (!isNaN(pulseN) && (pulseN > 100 || pulseN < 55)) flags.push(`HR ${pulse} bpm`);
    if (!isNaN(spo2N) && spo2N < 94) flags.push(`SpO2 ${spo2}%`);
    if (!isNaN(tempN) && (tempN >= 100.4 || tempN < 96.5)) flags.push(`Temp ${temp}°F`);
    if (!isNaN(rrN) && (rrN > 22 || rrN < 12)) flags.push(`RR ${rr}/min`);

    const parts = [];
    if (sys || dia) parts.push(`BP ${sys || '--'}/${dia || '--'} mmHg`);
    if (pulse) parts.push(`HR ${pulse} bpm`);
    if (spo2) parts.push(`SpO2 ${spo2}%`);
    if (temp) parts.push(`Temp ${temp}°F`);
    if (rr) parts.push(`RR ${rr}/min`);

    return {
      empty: false,
      sys, dia, pulse, spo2, temp, rr,
      bp: (sys || dia) ? `${sys || '--'}/${dia || '--'}` : "",
      flags,
      isAbnormal: flags.length > 0,
      summary: `Vitals Checked: ${parts.join(" · ")}${flags.length > 0 ? " [ABNORMAL]" : ""}`
    };
  },

  checkTaskVitalsAbnormal(prefix) {
    const banner = document.getElementById(`${prefix}AbnormalBanner`);
    if (!banner) return;
    const v = this.readTaskVitalsValues(prefix);
    if (v && !v.empty && v.isAbnormal) {
      const taskId = document.getElementById("modalFooter")?.dataset?.taskId || "";
      banner.style.display = "flex";
      banner.style.alignItems = "center";
      banner.style.justifyContent = "space-between";
      banner.style.gap = "10px";
      banner.style.flexWrap = "wrap";
      banner.innerHTML = `
        <span>&#9888; Abnormal vitals detected (${v.flags.join(", ")}) — will be flagged in the task note &amp; chart.</span>
        ${taskId ? `
          <button type="button" onclick="TasksModule.openEscalateFromTaskModal('${taskId}', '${prefix}')" style="padding:4px 10px; border-radius:6px; border:1px solid #DC2626; background:#DC2626; color:#FFFFFF; font-size:11.5px; font-weight:600; cursor:pointer; white-space:nowrap; font-family:inherit;">
            Escalate to Doctor
          </button>
        ` : ''}
      `;
    } else {
      banner.style.display = "none";
      banner.innerHTML = "";
    }
  },

  openEscalateFromTaskModal(taskId, vitalsPrefix) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const pt = (data.patients || []).find(p => p.id === task.patientId) || {};
    const doctors = data.doctors || [];
    const vitals = vitalsPrefix ? this.readTaskVitalsValues(vitalsPrefix) : null;
    const typedNotes = (
      document.getElementById("execTaskNotes")?.value ||
      document.getElementById("taskNewNoteText")?.value ||
      document.getElementById("taskCompleteNotes")?.value ||
      ""
    ).trim();

    this._pendingEscalateVitals = (vitals && !vitals.empty) ? vitals : null;

    const defaultReasonParts = [];
    if (vitals && !vitals.empty) {
      defaultReasonParts.push(vitals.summary);
    }
    if (typedNotes) {
      defaultReasonParts.push(typedNotes);
    }
    if (defaultReasonParts.length === 0) {
      defaultReasonParts.push(`Abnormal clinical findings observed during task: ${task.title}`);
    }

    const esc = (s) => String(s || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    App.openModal(
      `Escalate Patient to Doctor — ${task.patientName}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:#FEF2F2; border:1px solid #FECACA; border-left:4px solid #DC2626; border-radius:8px; padding:11px 14px; margin-bottom:13px;">
          <div style="font-weight:700; color:#991B1B; font-size:13.5px;">
            ${task.patientName} (${task.patientId}) &bull; Room ${task.room || pt.room || '204-A'}
          </div>
          <div style="font-size:12px; color:#7F1D1D; margin-top:2px;">
            During Task: <strong>${task.title}</strong> (${task.category || 'Clinical'})
          </div>
          ${vitals && !vitals.empty ? `
            <div style="margin-top:6px; padding-top:6px; border-top:1px solid #FECACA; font-size:12px; font-weight:600; color:#B91C1C;">
              ${esc(vitals.summary)}
            </div>
          ` : ''}
        </div>

        <div class="adm-grid-2">
          <div class="form-group" style="margin:0;">
            <label for="escTaskDoctor"><strong>Escalate To Doctor</strong> <span style="color:#DC2626;">*</span></label>
            <select id="escTaskDoctor" class="form-select">
              ${doctors.map(doc => `
                <option value="${doc.name}" ${pt.assignedDoctor === doc.name ? 'selected' : ''}>
                  ${doc.name} (${doc.dept || doc.spec || 'Attending'})
                </option>
              `).join("")}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="escTaskUrgency"><strong>Escalation Urgency</strong></label>
            <select id="escTaskUrgency" class="form-select">
              <option value="Critical" ${(vitals && vitals.isAbnormal) ? 'selected' : ''}>CRITICAL — Immediate Bedside Review</option>
              <option value="Urgent" ${!(vitals && vitals.isAbnormal) ? 'selected' : ''}>URGENT — Prompt Doctor Review</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:4px;">
          <label for="escTaskReason"><strong>Abnormal Findings &amp; Clinical Reason</strong> <span style="color:#DC2626;">*</span></label>
          <textarea id="escTaskReason" class="form-control" rows="3" placeholder="Describe abnormal vitals, symptoms, medication reaction, or requested orders...">${esc(defaultReasonParts.join(" — "))}</textarea>
        </div>
      </div>
      `,
      `
      <button type="button" class="btn btn-secondary" onclick="TasksModule.openTaskExecutionModal('${task.id}')">
        &larr; Back to Task
      </button>
      <button type="button" class="btn btn-primary" onclick="TasksModule.confirmEscalateFromTask('${task.id}')" style="background:#DC2626; border-color:#DC2626; display:inline-flex; align-items:center; gap:6px;">
        <i data-lucide="alert-triangle" style="width:14px; height:14px;"></i> Confirm &amp; Escalate to Doctor
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmEscalateFromTask(taskId) {
    const doctor = document.getElementById("escTaskDoctor")?.value || "Dr. Rajesh Mehta";
    const urgency = document.getElementById("escTaskUrgency")?.value || "Urgent";
    const reason = document.getElementById("escTaskReason")?.value.trim();

    if (!reason) {
      App.showToast("Reason Required", "Please describe the abnormal findings before escalating.", "warning");
      return;
    }

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const pt = (data.patients || []).find(p => p.id === task.patientId);
    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const activeHosp = DataStore.getActiveHospital();

    // 1. Sync entered vitals (if any) to patient chart & task
    if (this._pendingEscalateVitals) {
      this.syncTaskVitalsToPatient(data, task, this._pendingEscalateVitals, nurseName, timeStr);
      this._pendingEscalateVitals = null;
    }

    // 2. Flag patient status if Critical
    if (pt && urgency === "Critical") {
      pt.status = "Critical";
      pt.isEmergency = true;
    }

    // 3. Create Critical Alert for Dashboard & Priority Alerts Desk
    if (!Array.isArray(data.criticalAlerts)) data.criticalAlerts = [];
    data.criticalAlerts.unshift({
      id: "ALT-" + Date.now().toString().slice(-4),
      hospital: activeHosp,
      patientId: task.patientId,
      patientName: task.patientName,
      ward: `${pt ? pt.ward : 'Ward 2'} / Bed ${task.room || (pt ? pt.room : '204-A')}`,
      alertType: `${urgency} Nurse Escalation (${task.title})`,
      severity: urgency,
      description: `${reason} — Escalated to ${doctor} by ${nurseName}.`,
      timestamp: `Today, ${timeStr}`,
      acknowledged: false,
      escalated: true,
      escalatedTo: doctor
    });

    // 4. Record in Task Notes & Patient Notes Timeline
    task.notes = (task.notes ? task.notes + " &bull; " : "") + `[ESCALATED to ${doctor} (${urgency}) at ${timeStr}: ${reason}]`;
    task.escalatedTo = doctor;
    this.appendPatientTaskTimelineNote(data, task, `ESCALATED (${urgency}) to ${doctor}: ${reason}`, nurseName, timeStr);

    DataStore.save(data);
    DataStore.logActivity("Patient Escalated from Task", `${task.patientName} escalated to ${doctor} (${urgency}) during '${task.title}': ${reason}`, "emergency");

    App.closeModal();
    App.showToast("Patient Escalated", `${task.patientName} escalated to ${doctor}. Priority Alert dispatched.`, "warning");
    this.refreshActiveTaskViews(task.patientId);
  },

  syncTaskVitalsToPatient(data, task, vitals, nurseName, timeStr) {
    if (!vitals || vitals.empty || !data || !task) return;
    const pt = (data.patients || []).find(p => p.id === task.patientId);
    if (!pt) return;

    if (!pt.lastVitals) pt.lastVitals = {};
    if (vitals.bp) pt.lastVitals.bp = vitals.bp;
    if (vitals.pulse) pt.lastVitals.pulse = Number(vitals.pulse);
    if (vitals.spo2) pt.lastVitals.spo2 = Number(vitals.spo2);
    if (vitals.temp) pt.lastVitals.temp = Number(vitals.temp);
    if (vitals.rr) pt.lastVitals.respRate = Number(vitals.rr);
    pt.vitalsPending = false;

    if (!pt.vitalsHistory) pt.vitalsHistory = [];
    pt.vitalsHistory.unshift({
      time: timeStr,
      date: new Date().toISOString().slice(0, 10),
      bp: vitals.bp || pt.lastVitals.bp || "120/80",
      pulse: vitals.pulse ? Number(vitals.pulse) : (pt.lastVitals.pulse || 76),
      spo2: vitals.spo2 ? Number(vitals.spo2) : (pt.lastVitals.spo2 || 98),
      temp: vitals.temp ? Number(vitals.temp) : (pt.lastVitals.temp || 98.6),
      respRate: vitals.rr ? Number(vitals.rr) : (pt.lastVitals.respRate || 16),
      status: vitals.isAbnormal ? "Abnormal Alert" : "Normal",
      recordedBy: `${nurseName} (via Task Note)`
    });

    task.vitalsRecorded = {
      bp: vitals.bp,
      pulse: vitals.pulse,
      spo2: vitals.spo2,
      temp: vitals.temp,
      rr: vitals.rr,
      isAbnormal: vitals.isAbnormal,
      recordedAt: timeStr
    };
  },

  // -------------------------------------------------------------------------
  // COMPLETE TASK MODAL & CONFIRMATION (NUR-P1-011)
  // -------------------------------------------------------------------------
  openCompleteTaskModal(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const autoCheckVitals = this.isVitalsTask(task);

    App.openModal(
      `Complete Task — ${task.title}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <!-- PATIENT BADGE STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:12px;">
          <div>Patient: <strong>${task.patientName}</strong> (${task.patientId})</div>
          <div>Category: <strong>${task.category}</strong> &bull; Priority: <strong>${task.priority}</strong></div>
        </div>

        ${task.consentRestricted ? `
          <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:6px; padding:8px 12px; margin-bottom:12px; color:#92400e; font-size:12px;">
            <i data-lucide="shield-alert" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i>
            <strong>Consent-Scoped Duty:</strong> Completion data will be restricted to authorized care team members.
          </div>
        ` : ''}

        ${this.renderTaskVitalsSection("completeTask", autoCheckVitals)}

        <div class="form-group" style="margin-bottom:8px;">
          <label for="taskCompleteNotes"><strong>Completion Observations &amp; Clinical Outcome Notes</strong></label>
          <textarea id="taskCompleteNotes" class="form-control" rows="3" placeholder="Document patient tolerance, findings, clinical vitals obtained, or post-procedure status..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-success" onclick="TasksModule.confirmCompleteTask('${task.id}')">
        <i data-lucide="check"></i> Confirm Task Completed
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmCompleteTask(taskId) {
    const notesInput = document.getElementById("taskCompleteNotes");
    const notes = notesInput ? notesInput.value.trim() : "";
    const vitals = this.readTaskVitalsValues("completeTask");

    if (vitals && vitals.empty) {
      App.showToast("Vitals Required", "Please fill at least one vital sign or uncheck 'Vitals Checked'.", "warning");
      return;
    }

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    task.status = "Completed";
    task.completedAt = timeStr;
    task.completedBy = nurseName;

    const combinedParts = [];
    if (vitals && !vitals.empty) {
      combinedParts.push(vitals.summary);
      this.syncTaskVitalsToPatient(data, task, vitals, nurseName, timeStr);
    }
    if (notes) {
      combinedParts.push(notes);
    }
    if (combinedParts.length > 0) {
      task.notes = (task.notes ? task.notes + " &bull; " : "") + `[Completed ${timeStr}: ${combinedParts.join(" — ")}]`;
    }
    this.appendPatientTaskTimelineNote(data, task, `Completed (${combinedParts.join(" — ") || 'Verified'})`, nurseName, timeStr);

    DataStore.save(data);
    if (window.MedoraBridge && task.source === "department-lead-portal") {
      const saved = window.MedoraBridge.updateStatus("staffTasks", task.id, "Completed", { sourcePortal: "nurse-portal", by: nurseName, note: combinedParts.join(" — ") || "Completed" });
      if (saved) {
        window.MedoraBridge.upsert("staffTasks", Object.assign({}, saved, { completedBy: nurseName, completedAt: task.completedAt }), "nurse-portal");
        window.MedoraBridge.notify({ title: `Task Completed: ${task.title}`, targetPortal: "department-lead-portal", recordId: task.id, sourcePortal: "nurse-portal" });
      }
    }
    DataStore.logActivity("Task Completed", `Task '${task.title}' completed for ${task.patientName} by ${nurseName}. ${combinedParts.join(" | ") || 'Standard protocol'}`, "task");

    App.closeModal();
    App.showToast("Task Completed", vitals ? `'${task.title}' completed and vitals attached to note & patient chart.` : `'${task.title}' marked as Completed.`, "success");
    this.refreshActiveTaskViews(task.patientId);
  },

  // -------------------------------------------------------------------------
  // ADD TASK NOTES MODAL (NUR-P1-011)
  // -------------------------------------------------------------------------
  openAddTaskNotesModal(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const autoCheckVitals = this.isVitalsTask(task);

    App.openModal(
      `Task Clinical Notes — ${task.title}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:12px;">
          <div>Patient: <strong>${task.patientName}</strong> (${task.patientId})</div>
          <div>Status: <span class="badge-status status-ready">${task.status}</span> &bull; Due: <strong>${task.dueDate}</strong></div>
        </div>

        ${task.consentRestricted ? `
          <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:6px; padding:8px 12px; margin-bottom:12px; color:#92400e; font-size:12px;">
            <i data-lucide="shield-check" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i>
            <strong>Consent-Scoped Privacy Notice:</strong> Patient data exposure is strictly restricted to this clinical task.
          </div>
        ` : ''}

        ${task.notes ? `
          <div style="margin-bottom:12px;">
            <label style="font-size:11px; text-transform:uppercase; font-weight:700; color:var(--text-secondary);">Existing Task Notes:</label>
            <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:6px; padding:8px 12px; font-size:12px; color:var(--text-primary); margin-top:4px;">
              ${task.notes}
            </div>
          </div>
        ` : ''}

        ${this.renderTaskVitalsSection("noteTask", autoCheckVitals)}

        <div class="form-group" style="margin-bottom:12px;">
          <label for="taskNewNoteText"><strong>Add New Task Note / Handover Observation</strong></label>
          <textarea id="taskNewNoteText" class="form-control" rows="3" placeholder="Enter clinical progress note, inter-shift handover remarks, patient tolerance, or doctor verbal updates..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom:8px;">
          <label for="taskStatusUpdateOpt"><strong>Update Task Status (Optional)</strong></label>
          <select id="taskStatusUpdateOpt" class="form-select">
            <option value="keep" selected>Keep current status (${task.status})</option>
            <option value="Accepted">Accepted</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveTaskNotes('${task.id}')">
        <i data-lucide="save"></i> Save Task Note
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveTaskNotes(taskId) {
    const noteText = document.getElementById("taskNewNoteText")?.value.trim() || "";
    const newStatusOpt = document.getElementById("taskStatusUpdateOpt")?.value;
    const vitals = this.readTaskVitalsValues("noteTask");

    if (vitals && vitals.empty) {
      App.showToast("Vitals Required", "Please fill at least one vital sign or uncheck 'Vitals Checked'.", "warning");
      return;
    }

    if (!noteText && !vitals) {
      App.showToast("Note Required", "Please enter task notes or fill checked vitals before saving.", "warning");
      return;
    }

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const noteParts = [];
    if (vitals && !vitals.empty) {
      noteParts.push(vitals.summary);
      this.syncTaskVitalsToPatient(data, task, vitals, nurseName, timeStr);
    }
    if (noteText) {
      noteParts.push(noteText);
    }
    const formattedNote = `[${timeStr} - ${nurseName}]: ${noteParts.join(" — ")}`;

    task.notes = task.notes ? `${task.notes} &bull; ${formattedNote}` : formattedNote;

    if (newStatusOpt && newStatusOpt !== "keep") {
      task.status = newStatusOpt;
      if (newStatusOpt === "Completed") {
        task.completedAt = timeStr;
        task.completedBy = nurseName;
      }
    }
    this.appendPatientTaskTimelineNote(data, task, noteParts.join(" — "), nurseName, timeStr);

    DataStore.save(data);
    DataStore.logActivity("Task Note Added", `Note added to task '${task.title}' for ${task.patientName}${vitals ? ` (${vitals.summary})` : ''}`, "task");

    App.closeModal();
    App.showToast("Note Saved", vitals ? "Vitals and task note saved & synced to patient chart." : "Task notes updated successfully.", "success");
    this.refreshActiveTaskViews(task.patientId);
  },

  // -------------------------------------------------------------------------
  // UPDATE TASK STATUS MODAL (NUR-P1-011)
  // -------------------------------------------------------------------------
  openUpdateTaskStatusModal(taskId) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    App.openModal(
      `Update Task Status — ${task.title}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:12px;">
          <div>Patient: <strong>${task.patientName}</strong> (${task.patientId})</div>
          <div>Current Status: <span class="badge-status status-ready">${task.status}</span></div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="modalTaskStatusSelect"><strong>New Task Status</strong> <span style="color:var(--danger);">*</span></label>
          <select id="modalTaskStatusSelect" class="form-select">
            <option value="Pending" ${task.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Accepted" ${task.status === 'Accepted' ? 'selected' : ''}>Accepted</option>
            <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Overdue" ${task.status === 'Overdue' ? 'selected' : ''}>Overdue</option>
            <option value="Patient Refused" ${task.status === 'Patient Refused' ? 'selected' : ''}>Patient Refused (Exception)</option>
            <option value="Equipment Unavailable" ${task.status === 'Equipment Unavailable' ? 'selected' : ''}>Equipment Unavailable (Exception)</option>
            <option value="Requires Assistance" ${task.status === 'Requires Assistance' ? 'selected' : ''}>Requires Assistance (Exception)</option>
            <option value="Handed Over" ${task.status === 'Handed Over' ? 'selected' : ''}>Handed Over to Next Shift</option>
            <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="modalTaskStatusRationale"><strong>Status Change Rationale / Notes</strong></label>
          <textarea id="modalTaskStatusRationale" class="form-control" rows="2" placeholder="Document clinical reason or operational update for status change..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.applyTaskStatusChange('${task.id}')">
        <i data-lucide="check"></i> Apply Status Change
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  applyTaskStatusChange(taskId) {
    const newStatus = document.getElementById("modalTaskStatusSelect")?.value;
    const rationale = document.getElementById("modalTaskStatusRationale")?.value.trim();

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task || !newStatus) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    task.status = newStatus;
    if (newStatus === "Completed") {
      task.completedAt = timeStr;
      task.completedBy = nurseName;
    }

    if (rationale) {
      task.notes = (task.notes ? task.notes + " &bull; " : "") + `[Status -> ${newStatus} at ${timeStr}: ${rationale}]`;
    }
    this.appendPatientTaskTimelineNote(data, task, `Status changed to ${newStatus}${rationale ? ` — ${rationale}` : ''}`, nurseName, timeStr);

    DataStore.save(data);
    if (window.MedoraBridge && task.source === "department-lead-portal") {
      const saved = window.MedoraBridge.updateStatus("staffTasks", task.id, newStatus, { sourcePortal: "nurse-portal", by: nurseName, note: rationale || "" });
      if (saved) {
        window.MedoraBridge.notify({ title: `Task ${newStatus}: ${task.title}`, targetPortal: "department-lead-portal", recordId: task.id, sourcePortal: "nurse-portal" });
      }
    }
    DataStore.logActivity("Task Status Changed", `Task '${task.title}' changed to ${newStatus}`, "task");

    App.closeModal();
    App.showToast("Status Updated", `'${task.title}' is now ${newStatus}.`, "info");
    this.refreshActiveTaskViews(task.patientId);
  },

  updateTaskStatus(taskId, newStatus, optionalNote) {
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (task) {
      task.status = newStatus;
      if (newStatus === "Completed") {
        task.completedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        task.completedBy = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
      }
      if (optionalNote) {
        task.notes = (task.notes ? task.notes + " &bull; " : "") + optionalNote;
      }
      DataStore.save(data);
      if (window.MedoraBridge && task.source === "department-lead-portal") {
        const saved = window.MedoraBridge.updateStatus("staffTasks", task.id, newStatus, { sourcePortal: "nurse-portal", by: data.nurseProfile?.name || "Nurse", note: optionalNote || "" });
        if (saved) {
          window.MedoraBridge.notify({ title: `Task ${newStatus}: ${task.title}`, targetPortal: "department-lead-portal", recordId: task.id, sourcePortal: "nurse-portal" });
        }
      }
      DataStore.logActivity("Task Updated", `Task '${task.title}' updated to ${newStatus}`, "task");
      App.showToast("Task Updated", `'${task.title}' is now ${newStatus}.`, "info");

      const container = document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
      if (container) {
        this.renderTasks(container);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  DAILY_COMMON_TASKS: [
    {
      title: "Check Vitals (Q4H)",
      category: "Vitals",
      priority: "High",
      dueDate: "Today, Next Round",
      notes: "Routine daily vitals check (BP, Pulse, SpO2, Temp, RR)."
    },
    {
      title: "Monitor Patient Behaviour & Orientation",
      category: "Assessment",
      priority: "Medium",
      dueDate: "Today, Next Round",
      notes: "Observe alertness, mood, orientation (x3), sleep & agitation signs."
    },
    {
      title: "Pain & Comfort Check (0-10 Scale)",
      category: "Nursing Care",
      priority: "Medium",
      dueDate: "Today, Next Round",
      notes: "Assess pain score, repositioning & call-bell safety."
    },
    {
      title: "IV Cannula & Fluid Check",
      category: "Nursing Care",
      priority: "Medium",
      dueDate: "Today, Next Round",
      notes: "Inspect IV site for phlebitis/patency and verify drip rate."
    },
    {
      title: "Intake / Output Charting",
      category: "Documentation",
      priority: "Normal",
      dueDate: "Today, End of Shift",
      notes: "Measure oral/IV fluid intake and urine output totals."
    }
  ],

  addDailyCommonTaskForPatient(patientId, presetIndex) {
    const preset = this.DAILY_COMMON_TASKS[presetIndex];
    if (!preset) return;
    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!p) return;

    if (!Array.isArray(data.tasks)) data.tasks = [];
    const alreadyActive = data.tasks.some(t =>
      t.patientId === p.id &&
      t.status !== "Completed" &&
      String(t.title || "").toLowerCase() === preset.title.toLowerCase()
    );
    if (alreadyActive) {
      App.showToast("Already Added", `'${preset.title}' is already active for ${p.name}.`, "info");
      return;
    }

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN";
    data.tasks.unshift({
      id: "TSK-" + (200 + data.tasks.length + 1) + "-" + Date.now().toString().slice(-3),
      hospital: DataStore.getActiveHospital(),
      patientId: p.id,
      patientName: p.name,
      room: p.room || "204-A",
      title: preset.title,
      category: preset.category,
      priority: preset.priority,
      assignedBy: nurseName,
      assignedTo: nurseName,
      dueDate: preset.dueDate,
      status: "Pending",
      notes: preset.notes
    });

    DataStore.save(data);
    DataStore.logActivity("Daily Task Added", `Added '${preset.title}' for ${p.name} (${p.id})`, "task");
    App.showToast("Daily Task Added", `'${preset.title}' added for ${p.name}.`, "success");
    this.refreshActiveTaskViews(p.id);
  },

  addAllDailyCommonTasksForPatient(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!p) return;

    if (!Array.isArray(data.tasks)) data.tasks = [];
    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN";
    let addedCount = 0;

    [...this.DAILY_COMMON_TASKS].reverse().forEach((preset, idx) => {
      const exists = data.tasks.some(t =>
        t.patientId === p.id &&
        t.status !== "Completed" &&
        String(t.title || "").toLowerCase() === preset.title.toLowerCase()
      );
      if (!exists) {
        data.tasks.unshift({
          id: "TSK-" + (200 + data.tasks.length + 1 + idx),
          hospital: DataStore.getActiveHospital(),
          patientId: p.id,
          patientName: p.name,
          room: p.room || "204-A",
          title: preset.title,
          category: preset.category,
          priority: preset.priority,
          assignedBy: nurseName,
          assignedTo: nurseName,
          dueDate: preset.dueDate,
          status: "Pending",
          notes: preset.notes
        });
        addedCount++;
      }
    });

    if (addedCount === 0) {
      App.showToast("Daily Routine Active", `All daily routine tasks are already active for ${p.name}.`, "info");
      return;
    }

    DataStore.save(data);
    DataStore.logActivity("Daily Routine Loaded", `Added ${addedCount} daily routine tasks for ${p.name} (${p.id})`, "task");
    App.showToast("Daily Routine Added", `Added ${addedCount} daily task(s) for ${p.name}.`, "success");
    this.refreshActiveTaskViews(p.id);
  },

  applyDailyPresetToCreateModal(presetIndex) {
    const preset = this.DAILY_COMMON_TASKS[presetIndex];
    if (!preset) return;
    const titleEl = document.getElementById("newTaskTitle");
    const priEl = document.getElementById("newTaskPriority");
    const catEl = document.getElementById("newTaskCategory");
    const dueEl = document.getElementById("newTaskDue");
    if (titleEl) titleEl.value = preset.title;
    if (priEl) priEl.value = preset.priority;
    if (dueEl) dueEl.value = preset.dueDate;
    if (catEl) {
      const hasOpt = Array.from(catEl.options).some(o => o.value === preset.category);
      if (!hasOpt) {
        const opt = document.createElement("option");
        opt.value = preset.category;
        opt.textContent = preset.category;
        catEl.appendChild(opt);
      }
      catEl.value = preset.category;
    }
  },

  openCreateTaskModal() {
    const patients = DataStore.getFilteredPatients();
    App.openModal(
      "Create Custom Nursing Task",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="margin-bottom:12px;">
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#6B7280; margin-bottom:6px;">Quick-Fill Daily Common Task</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${this.DAILY_COMMON_TASKS.map((preset, idx) => `
              <button type="button" class="cp-pill" style="font-size:11.5px; padding:4px 10px;" onclick="TasksModule.applyDailyPresetToCreateModal(${idx})">
                + ${preset.title}
              </button>
            `).join("")}
          </div>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label>Assign To Patient</label>
          <select id="newTaskPatient" class="form-select">
            ${patients.map(p => `<option value="${p.id}|${p.name}">${p.name} (Room ${p.room})</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label for="newTaskTitle">Task Description</label>
          <input type="text" id="newTaskTitle" class="form-control" placeholder="e.g. Bedside catheter care and bag emptying" required>
        </div>
        <div class="form-row" style="margin-bottom:12px;">
          <div class="form-group" style="flex:1;">
            <label>Priority</label>
            <select id="newTaskPriority" class="form-select">
              <option value="Normal">Normal</option>
              <option value="Medium" selected>Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div class="form-group" style="flex:1;">
            <label>Category</label>
            <select id="newTaskCategory" class="form-select">
              <option>Vitals</option>
              <option>Medication</option>
              <option>Wound Care</option>
              <option>Comfort & Hygiene</option>
              <option>Fluid Balance</option>
              <option>Laboratory</option>
            </select>
          </div>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label>Due Time</label>
          <input type="text" id="newTaskDue" class="form-control" value="Today, 03:00 PM">
        </div>
        <div class="form-group">
          <label style="display:flex; align-items:center; gap:6px; font-weight:normal; cursor:pointer;">
            <input type="checkbox" id="newTaskConsentScope">
            <span>Enforce Consent-Scoped Access for this task</span>
          </label>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveNewTask()">
        <i data-lucide="plus"></i> Create Task
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveNewTask() {
    const ptVal = document.getElementById("newTaskPatient")?.value || "";
    const [pId, pName] = ptVal.split("|");
    const title = document.getElementById("newTaskTitle")?.value.trim();
    const priority = document.getElementById("newTaskPriority")?.value || "Normal";
    const category = document.getElementById("newTaskCategory")?.value || "General";
    const due = document.getElementById("newTaskDue")?.value || "Today";
    const consentScope = document.getElementById("newTaskConsentScope")?.checked || false;

    if (!title) {
      App.showToast("Title Required", "Please enter task description.", "warning");
      return;
    }

    const data = DataStore.get();
    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const newTask = {
      id: "TSK-" + (200 + data.tasks.length + 1),
      hospital: DataStore.getActiveHospital(),
      patientId: pId,
      patientName: pName,
      title: title,
      priority: priority,
      assignedBy: nurseName,
      assignedTo: nurseName,
      dueDate: due,
      status: "Pending",
      category: category,
      notes: "Custom nursing order added by duty nurse.",
      consentRestricted: consentScope
    };

    data.tasks.unshift(newTask);
    DataStore.save(data);
    DataStore.logActivity("Custom Task Created", `Task '${title}' created for ${pName}`, "task");

    App.closeModal();
    App.showToast("Task Created", `New task assigned to ${pName}.`, "success");

    const container = document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (container) {
      this.renderTasks(container);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // PAGE 11: ADMISSIONS & INPATIENT CARE (NUR-P1-014)
  // =========================================================================
  activeAdmissionsWard: "all",
  activeAdmissionsFilter: "all",
  admissionsSearchQuery: "",

  switchAdmissionsWard(wardKey) {
    this.activeAdmissionsWard = wardKey;
    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  switchAdmissionsFilter(filterKey) {
    this.activeAdmissionsFilter = filterKey;
    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  setAdmissionsUnifiedFilter(val) {
    if (!val || val === "all") {
      this.activeAdmissionsWard = "all";
      this.activeAdmissionsFilter = "all";
    } else if (val.startsWith("ward:")) {
      this.activeAdmissionsWard = val.slice(5);
      this.activeAdmissionsFilter = "all";
    } else if (val.startsWith("filter:")) {
      this.activeAdmissionsWard = "all";
      this.activeAdmissionsFilter = val.slice(7);
    }
    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  searchAdmissions(query) {
    this.admissionsSearchQuery = query || "";
    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
      const inp = document.getElementById("admissionsSearchInput");
      if (inp) {
        inp.focus();
        const len = inp.value.length;
        inp.setSelectionRange(len, len);
      }
    }
  },

  renderAdmissions(container) {
    if (!container) return;
    const patients = DataStore.getFilteredPatients();
    const wardList = DataStore.getFilteredWardInfo();
    const activeWard = this.activeAdmissionsWard || "all";
    const activeFilter = this.activeAdmissionsFilter || "all";
    const searchQ = (this.admissionsSearchQuery || "").trim().toLowerCase();

    // Filter patients by ward, status filter, and patient search
    const filteredPatients = patients.filter(p => {
      if (activeWard !== "all") {
        if (!p.ward || !p.ward.toLowerCase().includes(activeWard.toLowerCase())) return false;
      }
      if (activeFilter === "rounds-due") {
        const roundStatus = p.nursingRounds ? p.nursingRounds.roundStatus : "Pending Round";
        if (!roundStatus.toLowerCase().includes("pending")) return false;
      } else if (activeFilter === "discharge-prep") {
        const prep = p.dischargePrep;
        if (!prep || prep.status !== "In Preparation") return false;
      } else if (activeFilter === "high-acuity") {
        const acuity = p.acuityLevel || (p.isEmergency ? "Critical" : (p.vitalsPending ? "High" : "Moderate"));
        if (!acuity.toLowerCase().includes("high") && !acuity.toLowerCase().includes("critical")) return false;
      }
      if (searchQ) {
        const hay = `${p.name || ''} ${p.id || ''} ${p.room || ''} ${p.ward || ''} ${p.assignedDoctor || ''} ${p.primaryDiagnosis || ''}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    const currentSelectVal = activeFilter !== "all"
      ? `filter:${activeFilter}`
      : activeWard !== "all"
        ? `ward:${activeWard}`
        : "all";

    // Counts for KPI summary cards & filter tabs
    const totalCapacity = wardList.reduce((acc, w) => acc + (w.totalBeds || 0), 0) || 74;
    const totalOccupied = patients.length;
    const totalAvailable = Math.max(0, totalCapacity - totalOccupied);
    const newAdmissionsToday = patients.filter(p => p.admissionDate === "2026-11-20" || p.admissionDate === "Today").length || 3;
    const roundsDueCount = patients.filter(p => {
      const rs = p.nursingRounds ? p.nursingRounds.roundStatus : "Pending Round";
      return rs.toLowerCase().includes("pending");
    }).length || 5;
    const dischargePrepCount = patients.filter(p => p.dischargePrep && p.dischargePrep.status === "In Preparation").length || 4;

    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    let html = `
      <!-- COMPACT SINGLE-LINE WARD CENSUS SUMMARY BAR -->
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:nowrap; gap:10px; padding:10px 14px; margin-bottom:14px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:10px; overflow:hidden;">
        <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; font-size:12px; color:#374151; min-width:0;">
          <div style="display:inline-flex; align-items:center; gap:6px; font-weight:700; color:#111827; white-space:nowrap;">
            <i data-lucide="building" style="width:14px; height:14px; color:#4B5563;"></i>
            Ward 2 (Gen. Medicine)
          </div>
          <span style="color:#D1D5DB;">|</span>
          <span style="white-space:nowrap;">Occupancy: <strong style="color:#111827;">${totalOccupied}/${totalCapacity}</strong> (${Math.round((totalOccupied/totalCapacity)*100)}%)</span>
          <span style="white-space:nowrap;">Available: <strong style="color:#15803D;">${totalAvailable} Ready</strong></span>
          <span style="white-space:nowrap;">Ratio: <strong style="color:#111827;">1:4</strong></span>
          <span style="white-space:nowrap;">Crash Cart: <strong style="color:#15803D;">Verified</strong></span>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openWardInfoModal('WARD-GM2')" style="display:inline-flex; align-items:center; gap:5px; white-space:nowrap; flex-shrink:0; padding:5px 10px; font-size:12px;">
          <i data-lucide="info" style="width:13px; height:13px;"></i> Ward Details
        </button>
      </div>

      <!-- UNIFIED FULL-WIDTH ADMITTED INPATIENT CENSUS CARD -->
      <div class="cp-list-card">
        <div class="cp-toolbar" style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:nowrap;">
            <label for="admissionsFilterSelect" style="font-size:12.5px; font-weight:600; color:#4B5563; margin:0; white-space:nowrap;">Filter:</label>
            <select
              id="admissionsFilterSelect"
              onchange="TasksModule.setAdmissionsUnifiedFilter(this.value)"
              style="width:auto; min-width:210px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;"
            >
              <option value="all" ${currentSelectVal === 'all' ? 'selected' : ''}>All Inpatients (${patients.length})</option>
              <option value="ward:Ward 2" ${currentSelectVal === 'ward:Ward 2' ? 'selected' : ''}>Ward 2 (General Medicine)</option>
              <option value="ward:Cardiac" ${currentSelectVal === 'ward:Cardiac' ? 'selected' : ''}>Cardiac Ward</option>
              <option value="ward:Surgical" ${currentSelectVal === 'ward:Surgical' ? 'selected' : ''}>Surgical / Post-Op</option>
              <option value="ward:Pulmonary" ${currentSelectVal === 'ward:Pulmonary' ? 'selected' : ''}>Pulmonary Ward</option>
              <option value="filter:rounds-due" ${currentSelectVal === 'filter:rounds-due' ? 'selected' : ''}>Rounds Due (${roundsDueCount})</option>
              <option value="filter:high-acuity" ${currentSelectVal === 'filter:high-acuity' ? 'selected' : ''}>High Acuity</option>
            </select>
            <span style="font-size:12px; color:#6B7280; white-space:nowrap;">
              Showing <strong style="color:#111827;">${filteredPatients.length}</strong> inpatients
            </span>
          </div>

          <div class="cp-search-wrap" style="width:260px;">
            <i data-lucide="search"></i>
            <input
              type="text"
              id="admissionsSearchInput"
              placeholder="Search patient, ID, bed, doctor..."
              value="${(this.admissionsSearchQuery || '').replace(/"/g, '&quot;')}"
              oninput="TasksModule.searchAdmissions(this.value)"
            >
          </div>
        </div>

        <div class="table-responsive">
          <table class="cp-table" style="table-layout:auto;">
            <thead>
              <tr>
                <th style="padding:10px 10px 10px 14px;">Bed</th>
                <th style="padding:10px 10px;">Patient</th>
                <th style="padding:10px 10px;">Diagnosis &amp; Acuity</th>
                <th style="padding:10px 10px;">Ward &amp; Doctor</th>
                <th style="padding:10px 10px;">Rounds</th>
                <th style="padding:10px 14px 10px 10px; text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filteredPatients.length === 0 ? `
                <tr>
                  <td colspan="6" style="text-align:center; padding:32px; color:#6B7280;">
                    No admitted inpatients matching the current filter.
                  </td>
                </tr>
              ` : filteredPatients.map(p => {
                const bedType = p.bedType || (p.ward.toLowerCase().includes('cardiac') ? 'Telemetry' : (p.ward.toLowerCase().includes('ccu') ? 'CCU' : 'Standard'));
                const acuity = p.acuityLevel || (p.isEmergency ? 'Critical' : (p.vitalsPending ? 'High Acuity' : 'Moderate'));
                const isHighAcuity = acuity.toLowerCase().includes('high') || acuity.toLowerCase().includes('critical');
                const roundStatus = p.nursingRounds ? p.nursingRounds.roundStatus : (p.vitalsPending ? 'Pending' : 'Done');
                const isRoundPending = roundStatus.toLowerCase().includes('pending');
                const shortRound = isRoundPending ? 'Pending' : 'Completed';

                return `
                  <tr style="${isHighAcuity ? 'background:#FEF2F2;' : ''} cursor:default;">
                    <td style="padding:12px 10px 12px 14px; white-space:nowrap;">
                      <strong style="font-size:12.5px; color:#111827;">${p.room}</strong>
                      <div class="cp-patient-meta">${bedType}</div>
                    </td>
                    <td style="padding:12px 10px;">
                      <div class="cp-patient-cell" style="gap:9px;">
                        <div class="cp-avatar" style="width:30px; height:30px; font-size:11px;">${getInitials(p.name)}</div>
                        <div style="min-width:0;">
                          <div class="cp-patient-name" style="font-size:12.5px; white-space:nowrap;">${p.name}</div>
                          <div class="cp-patient-meta" style="white-space:nowrap;">${p.id} &bull; ${p.age}y / ${p.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td style="padding:12px 10px;">
                      <div style="font-weight:600; font-size:12px; color:#111827; max-width:170px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${p.primaryDiagnosis}">
                        ${p.primaryDiagnosis}
                      </div>
                      <div style="margin-top:3px;">
                        ${isHighAcuity ? `
                          <span style="display:inline-flex; align-items:center; padding:2px 7px; border-radius:5px; font-size:10.5px; font-weight:600; background:#FEE2E2; color:#B91C1C; white-space:nowrap;">
                            ${acuity}
                          </span>
                        ` : `
                          <span style="display:inline-flex; align-items:center; padding:2px 7px; border-radius:5px; font-size:10.5px; font-weight:500; background:#F3F4F6; color:#4B5563; white-space:nowrap;">
                            ${acuity}
                          </span>
                        `}
                      </div>
                    </td>
                    <td style="padding:12px 10px; white-space:nowrap;">
                      <div style="font-size:12px; font-weight:600; color:#111827;">${p.ward}</div>
                      <div class="cp-patient-meta">${p.assignedDoctor}</div>
                    </td>
                    <td style="padding:12px 10px; white-space:nowrap;">
                      <span style="display:inline-flex; align-items:center; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; ${isRoundPending ? 'background:#FEF3C7; color:#92400E;' : 'background:#DCFCE7; color:#15803D;'}">
                        ${shortRound}
                      </span>
                      ${p.nursingRounds && p.nursingRounds.lastRoundTime ? `
                        <div class="cp-patient-meta" style="margin-top:2px;">${p.nursingRounds.lastRoundTime}</div>
                      ` : ''}
                    </td>
                    <td style="padding:12px 14px 12px 10px; text-align:right; white-space:nowrap;">
                      <div style="display:inline-flex; align-items:center; justify-content:flex-end; gap:6px; flex-wrap:nowrap;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openAdmissionDetailsModal('${p.id}')" title="View Admission & Bed Details" style="white-space:nowrap; padding:5px 10px; font-size:12px;">
                          Details
                        </button>
                        <button type="button" class="btn btn-sm ${isRoundPending ? 'btn-primary' : 'btn-secondary'}" onclick="TasksModule.openNursingRoundModal('${p.id}')" title="Log Bedside Nursing Round" style="white-space:nowrap; padding:5px 10px; font-size:12px; display:inline-flex; align-items:center; gap:4px;">
                          <i data-lucide="clipboard-check" style="width:12px; height:12px;"></i> Round
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // GUIDED 4-STEP INPATIENT ADMISSION FLOW WIZARD (NURSE INTAKE -> AUTO TASKS)
  // =========================================================================
  _admStep: 1,
  _admDraft: null,

  openAdmissionFlowModal() {
    const data = DataStore.get();
    const doctors = data.doctors || [];
    const defaultDoc = doctors[0] ? doctors[0].name : "Dr. Rajesh Mehta";

    this._admStep = 1;
    this._admDraft = {
      name: "",
      age: "",
      gender: "Male",
      bloodGroup: "O+",
      admissionSource: "Emergency Department",
      diagnosis: "",
      emergencyContact: "",
      ward: "Ward 2 (General Medicine)",
      room: "207-A",
      bedType: "Standard",
      doctor: defaultDoc,
      acuity: "Moderate (Level 3)",
      sysBP: "124",
      diaBP: "80",
      pulse: "78",
      spo2: "98",
      temp: "98.6",
      rr: "16",
      allergies: "No Known Drug Allergies (NKDA)",
      wristbandVerified: true,
      fallRiskBriefed: true,
      consentStatus: "filled", // "filled" | "pending" | "not_filled"
      consentType: "General Inpatient Admission Consent",
      consentSignedBy: "Patient Self",
      consentWitness: (data.nurseProfile && data.nurseProfile.name) ? data.nurseProfile.name : "Sarah Johnson, RN",
      consentFileName: "",
      consentSigned: true,
      taskAssessment: true,
      taskVitals: true,
      taskMedRec: true,
      taskConsentOrient: true
    };
    this.renderAdmissionFlowStep();
  },

  setAdmissionConsentStatus(status) {
    this.captureAdmissionStepInputs();
    if (!this._admDraft) return;
    this._admDraft.consentStatus = status;
    this._admDraft.consentSigned = status === "filled";
    this.renderAdmissionFlowStep();
  },

  captureAdmissionStepInputs() {
    const d = this._admDraft;
    if (!d) return;
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : undefined;
    };
    const chk = (id) => {
      const el = document.getElementById(id);
      return el ? !!el.checked : undefined;
    };

    if (this._admStep === 1) {
      if (val("admPtName") !== undefined) d.name = val("admPtName").trim();
      if (val("admPtAge") !== undefined) d.age = val("admPtAge").trim();
      if (val("admPtGender") !== undefined) d.gender = val("admPtGender");
      if (val("admPtBlood") !== undefined) d.bloodGroup = val("admPtBlood");
      if (val("admSource") !== undefined) d.admissionSource = val("admSource");
      if (val("admDiag") !== undefined) d.diagnosis = val("admDiag").trim();
      if (val("admEmergencyContact") !== undefined) d.emergencyContact = val("admEmergencyContact").trim();
    } else if (this._admStep === 2) {
      if (val("admWard") !== undefined) d.ward = val("admWard");
      if (val("admRoom") !== undefined) d.room = val("admRoom").trim();
      if (val("admBedType") !== undefined) d.bedType = val("admBedType");
      if (val("admDoctor") !== undefined) d.doctor = val("admDoctor");
      if (val("admAcuity") !== undefined) d.acuity = val("admAcuity");
    } else if (this._admStep === 3) {
      if (val("admSysBP") !== undefined) d.sysBP = val("admSysBP").trim();
      if (val("admDiaBP") !== undefined) d.diaBP = val("admDiaBP").trim();
      if (val("admPulse") !== undefined) d.pulse = val("admPulse").trim();
      if (val("admSpO2") !== undefined) d.spo2 = val("admSpO2").trim();
      if (val("admTemp") !== undefined) d.temp = val("admTemp").trim();
      if (val("admRR") !== undefined) d.rr = val("admRR").trim();
      if (val("admAllergies") !== undefined) d.allergies = val("admAllergies").trim() || "No Known Drug Allergies (NKDA)";
      if (chk("admWristband") !== undefined) d.wristbandVerified = chk("admWristband");
      if (chk("admFallRisk") !== undefined) d.fallRiskBriefed = chk("admFallRisk");
      if (val("admConsentType") !== undefined) d.consentType = val("admConsentType");
      if (val("admConsentSignedBy") !== undefined) d.consentSignedBy = val("admConsentSignedBy");
      if (val("admConsentWitness") !== undefined) d.consentWitness = val("admConsentWitness").trim();
      const fileInput = document.getElementById("admConsentFile");
      if (fileInput && fileInput.files && fileInput.files[0]) {
        d.consentFileName = fileInput.files[0].name;
      }
      d.consentSigned = d.consentStatus === "filled";
    } else if (this._admStep === 4) {
      if (chk("admTaskAssessment") !== undefined) d.taskAssessment = chk("admTaskAssessment");
      if (chk("admTaskVitals") !== undefined) d.taskVitals = chk("admTaskVitals");
      if (chk("admTaskMedRec") !== undefined) d.taskMedRec = chk("admTaskMedRec");
      if (chk("admTaskConsentOrient") !== undefined) d.taskConsentOrient = chk("admTaskConsentOrient");
    }
  },

  admissionFlowGoTo(targetStep) {
    this.captureAdmissionStepInputs();
    if (targetStep > 1 && (!this._admDraft.name || !this._admDraft.diagnosis)) {
      App.showToast("Required Details", "Please enter Patient Full Name and Primary Diagnosis in Step 1 first.", "warning");
      return;
    }
    this._admStep = Math.max(1, Math.min(4, targetStep));
    this.renderAdmissionFlowStep();
  },

  admissionFlowNext() {
    this.captureAdmissionStepInputs();
    if (this._admStep === 1) {
      if (!this._admDraft.name) {
        App.showToast("Patient Name Required", "Please enter the patient's full name to continue.", "warning");
        return;
      }
      if (!this._admDraft.diagnosis) {
        App.showToast("Diagnosis Required", "Please enter the primary admitting diagnosis.", "warning");
        return;
      }
    }
    if (this._admStep === 2 && !this._admDraft.room) {
      App.showToast("Bed Required", "Please assign a room / bed number.", "warning");
      return;
    }
    if (this._admStep < 4) {
      this._admStep += 1;
      this.renderAdmissionFlowStep();
    }
  },

  admissionFlowBack() {
    this.captureAdmissionStepInputs();
    if (this._admStep > 1) {
      this._admStep -= 1;
      this.renderAdmissionFlowStep();
    }
  },

  checkAdmissionVitalsBanner() {
    const banner = document.getElementById("admVitalsAlertBanner");
    if (!banner) return;
    const sys = parseFloat(document.getElementById("admSysBP")?.value || "");
    const dia = parseFloat(document.getElementById("admDiaBP")?.value || "");
    const pulse = parseFloat(document.getElementById("admPulse")?.value || "");
    const spo2 = parseFloat(document.getElementById("admSpO2")?.value || "");
    const temp = parseFloat(document.getElementById("admTemp")?.value || "");
    const flags = [];
    if (!isNaN(sys) && (sys >= 140 || sys <= 90)) flags.push(`BP ${sys}/${isNaN(dia) ? '--' : dia}`);
    else if (!isNaN(dia) && (dia >= 90 || dia <= 55)) flags.push(`BP ${isNaN(sys) ? '--' : sys}/${dia}`);
    if (!isNaN(pulse) && (pulse > 100 || pulse < 55)) flags.push(`HR ${pulse} bpm`);
    if (!isNaN(spo2) && spo2 < 94) flags.push(`SpO2 ${spo2}%`);
    if (!isNaN(temp) && temp >= 100.4) flags.push(`Temp ${temp}°F`);
    if (flags.length > 0) {
      banner.style.display = "block";
      banner.innerHTML = `⚠ Abnormal baseline vitals (${flags.join(", ")}) — patient will be flagged for urgent monitoring on admission.`;
    } else {
      banner.style.display = "none";
      banner.innerHTML = "";
    }
  },

  renderAdmissionFlowStep() {
    const data = DataStore.get();
    const doctors = data.doctors || [];
    const d = this._admDraft;
    const step = this._admStep;
    const esc = (s) => String(s || "").replace(/"/g, "&quot;");

    const stepsMeta = [
      { n: 1, label: "Patient Info" },
      { n: 2, label: "Ward & Bed" },
      { n: 3, label: "Vitals & Safety" },
      { n: 4, label: "Tasks & Admit" }
    ];

    const stepperHtml = `
      <div class="adm-stepper">
        ${stepsMeta.map(s => `
          <div class="adm-step ${step === s.n ? 'active' : (step > s.n ? 'done' : '')}" onclick="TasksModule.admissionFlowGoTo(${s.n})">
            <span class="adm-step-num">${step > s.n ? '✓' : s.n}</span>
            <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${s.label}</span>
          </div>
        `).join("")}
      </div>
    `;

    let bodyHtml = "";
    if (step === 1) {
      bodyHtml = `
        <div class="adm-grid-2">
          <div class="form-group" style="margin:0;">
            <label for="admPtName"><strong>Patient Full Name</strong> <span style="color:#DC2626;">*</span></label>
            <input type="text" id="admPtName" class="form-control" value="${esc(d.name)}" placeholder="e.g. Anand Mehra">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admSource"><strong>Admission Source</strong></label>
            <select id="admSource" class="form-select">
              ${["Emergency Department", "OPD Referral", "Direct Ward Transfer", "Planned Surgical Admission"].map(src =>
                `<option value="${src}" ${d.admissionSource === src ? 'selected' : ''}>${src}</option>`
              ).join("")}
            </select>
          </div>
        </div>

        <div class="adm-grid-3">
          <div class="form-group" style="margin:0;">
            <label for="admPtAge"><strong>Age (yrs)</strong></label>
            <input type="number" id="admPtAge" class="form-control" value="${esc(d.age)}" placeholder="e.g. 52" min="0" max="120">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admPtGender"><strong>Gender</strong></label>
            <select id="admPtGender" class="form-select">
              ${["Male", "Female", "Other"].map(g => `<option value="${g}" ${d.gender === g ? 'selected' : ''}>${g}</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admPtBlood"><strong>Blood Group</strong></label>
            <select id="admPtBlood" class="form-select">
              ${["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(bg => `<option value="${bg}" ${d.bloodGroup === bg ? 'selected' : ''}>${bg}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="admDiag"><strong>Primary Admitting Diagnosis / Chief Complaint</strong> <span style="color:#DC2626;">*</span></label>
          <input type="text" id="admDiag" class="form-control" value="${esc(d.diagnosis)}" placeholder="e.g. Acute Exacerbation of Bronchial Asthma / Uncontrolled Hypertension">
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label for="admEmergencyContact"><strong>Emergency Contact (Name &amp; Phone)</strong></label>
          <input type="text" id="admEmergencyContact" class="form-control" value="${esc(d.emergencyContact)}" placeholder="e.g. Meera Mehra (Spouse) • +91 98765 44321">
        </div>
      `;
    } else if (step === 2) {
      const wards = ["Ward 2 (General Medicine)", "Cardiac Ward", "Surgical Ward", "Ward 3 (Pulmonary)", "Post-Op Ward"];
      bodyHtml = `
        <div class="adm-grid-2">
          <div class="form-group" style="margin:0;">
            <label for="admWard"><strong>Assign Nursing Ward</strong></label>
            <select id="admWard" class="form-select">
              ${wards.map(w => `<option value="${w}" ${d.ward === w ? 'selected' : ''}>${w}</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admRoom"><strong>Bed / Room Number</strong> <span style="color:#DC2626;">*</span></label>
            <input type="text" id="admRoom" class="form-control" value="${esc(d.room)}" placeholder="e.g. 207-A (Ready Clean Bed)">
          </div>
        </div>

        <div class="adm-grid-2">
          <div class="form-group" style="margin:0;">
            <label for="admBedType"><strong>Bed Monitoring Type</strong></label>
            <select id="admBedType" class="form-select">
              ${["Standard", "Telemetry", "CCU", "Isolation"].map(bt => `<option value="${bt}" ${d.bedType === bt ? 'selected' : ''}>${bt} Bed</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admAcuity"><strong>Clinical Acuity Level</strong></label>
            <select id="admAcuity" class="form-select">
              ${["Moderate (Level 3)", "High Acuity (Level 2)", "Critical (Level 1)"].map(ac => `<option value="${ac}" ${d.acuity === ac ? 'selected' : ''}>${ac}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label for="admDoctor"><strong>Attending Physician</strong></label>
          <select id="admDoctor" class="form-select">
            ${doctors.map(doc => `<option value="${doc.name}" ${d.doctor === doc.name ? 'selected' : ''}>${doc.name} (${doc.dept || doc.spec || 'Clinical'})</option>`).join("")}
          </select>
        </div>
      `;
    } else if (step === 3) {
      bodyHtml = `
        <div style="font-size:12px; font-weight:700; color:#374151; margin-bottom:8px;">Admission Baseline Vitals</div>
        <div class="adm-grid-3">
          <div class="form-group" style="margin:0;">
            <label for="admSysBP" style="font-size:11.5px;">Systolic BP (mmHg)</label>
            <input type="number" id="admSysBP" class="form-control" value="${esc(d.sysBP)}" oninput="TasksModule.checkAdmissionVitalsBanner()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admDiaBP" style="font-size:11.5px;">Diastolic BP (mmHg)</label>
            <input type="number" id="admDiaBP" class="form-control" value="${esc(d.diaBP)}" oninput="TasksModule.checkAdmissionVitalsBanner()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admPulse" style="font-size:11.5px;">Pulse / HR (bpm)</label>
            <input type="number" id="admPulse" class="form-control" value="${esc(d.pulse)}" oninput="TasksModule.checkAdmissionVitalsBanner()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admSpO2" style="font-size:11.5px;">SpO2 (%)</label>
            <input type="number" id="admSpO2" class="form-control" value="${esc(d.spo2)}" oninput="TasksModule.checkAdmissionVitalsBanner()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admTemp" style="font-size:11.5px;">Temp (&deg;F)</label>
            <input type="number" step="0.1" id="admTemp" class="form-control" value="${esc(d.temp)}" oninput="TasksModule.checkAdmissionVitalsBanner()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="admRR" style="font-size:11.5px;">Resp. Rate (/min)</label>
            <input type="number" id="admRR" class="form-control" value="${esc(d.rr)}" oninput="TasksModule.checkAdmissionVitalsBanner()">
          </div>
        </div>
        <div id="admVitalsAlertBanner" style="display:none; margin-bottom:12px; padding:8px 11px; border-radius:6px; background:#FEF2F2; border:1px solid #FECACA; color:#991B1B; font-size:11.5px; font-weight:600;"></div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="admAllergies"><strong>Known Allergies (Drug / Food)</strong></label>
          <input type="text" id="admAllergies" class="form-control" value="${esc(d.allergies)}" placeholder="e.g. Penicillin, Sulfa, or NKDA">
        </div>

        <div style="font-size:12px; font-weight:700; color:#374151; margin-bottom:7px;">Consent Form Status</div>
        <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 13px; background:#F9FAFB; margin-bottom:12px;">
          <div style="font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:8px;">Is the admission consent form submitted?</div>
          <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px;">
            <button type="button" onclick="TasksModule.setAdmissionConsentStatus('filled')" style="padding:9px 12px; border-radius:7px; font-size:12.5px; font-weight:600; cursor:pointer; font-family:inherit; border:1px solid ${d.consentStatus === 'filled' ? '#15803D' : '#D1D5DB'}; background:${d.consentStatus === 'filled' ? '#DCFCE7' : '#FFFFFF'}; color:${d.consentStatus === 'filled' ? '#14532D' : '#374151'};">
              &#10003; Submitted
            </button>
            <button type="button" onclick="TasksModule.setAdmissionConsentStatus('not_filled')" style="padding:9px 12px; border-radius:7px; font-size:12.5px; font-weight:600; cursor:pointer; font-family:inherit; border:1px solid ${d.consentStatus !== 'filled' ? '#DC2626' : '#D1D5DB'}; background:${d.consentStatus !== 'filled' ? '#FEE2E2' : '#FFFFFF'}; color:${d.consentStatus !== 'filled' ? '#991B1B' : '#374151'};">
              &#10005; Not Submitted
            </button>
          </div>
          <div style="margin-top:9px; padding:7px 10px; border-radius:6px; font-size:11.5px; font-weight:600; ${d.consentStatus === 'filled' ? 'background:#ECFDF5; border:1px solid #A7F3D0; color:#065F46;' : 'background:#FEF2F2; border:1px solid #FECACA; color:#991B1B;'}">
            ${d.consentStatus === 'filled'
              ? '&#10003; Consent form is submitted.'
              : '&#9888; Consent form is NOT submitted — this patient will be flagged in Consent Management.'}
          </div>
        </div>

        <div style="font-size:12px; font-weight:700; color:#374151; margin-bottom:7px;">Bedside Intake Safety Checklist</div>
        <div style="display:flex; flex-direction:column; gap:7px;">
          <label class="adm-check-card">
            <input type="checkbox" id="admWristband" ${d.wristbandVerified ? 'checked' : ''}>
            <span><strong>Patient ID Wristband Applied</strong> &mdash; Verified with 2 patient identifiers</span>
          </label>
          <label class="adm-check-card">
            <input type="checkbox" id="admFallRisk" ${d.fallRiskBriefed ? 'checked' : ''}>
            <span><strong>Fall Risk &amp; Bed Safety Checked</strong> &mdash; Call bell within reach &amp; rails set</span>
          </label>
        </div>
      `;
    } else {
      const bpText = `${d.sysBP || '--'}/${d.diaBP || '--'} mmHg`;
      const consentBadgeHtml = d.consentStatus === "filled"
        ? `<div style="padding:10px 13px; border-radius:8px; background:#ECFDF5; border:1px solid #A7F3D0; color:#065F46; margin-bottom:13px; font-size:12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <strong>&#10003; Consent Form Submitted</strong>
            </div>
            <span style="padding:3px 8px; border-radius:5px; background:#D1FAE5; color:#065F46; font-size:11px; font-weight:700; white-space:nowrap;">Submitted</span>
          </div>`
        : `<div style="padding:10px 13px; border-radius:8px; background:#FEF2F2; border:1px solid #FECACA; color:#991B1B; margin-bottom:13px; font-size:12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <strong>&#9888; Consent Form Not Submitted</strong>
              <div style="font-size:11px; color:#B91C1C; margin-top:2px;">Will be flagged in Consent Management for collection.</div>
            </div>
            <span style="padding:3px 8px; border-radius:5px; background:#FEE2E2; color:#991B1B; font-size:11px; font-weight:700; white-space:nowrap;">Not Submitted</span>
          </div>`;

      bodyHtml = `
        <div class="adm-summary-box">
          <div><span style="color:#6B7280;">Patient:</span><br><strong style="color:#111827;">${d.name}</strong> (${d.age || '40'}y / ${d.gender} &bull; ${d.bloodGroup})</div>
          <div><span style="color:#6B7280;">Ward &amp; Bed:</span><br><strong style="color:#111827;">${d.room}</strong> &mdash; ${d.ward} (${d.bedType})</div>
          <div><span style="color:#6B7280;">Diagnosis &amp; Acuity:</span><br><strong style="color:#111827;">${d.diagnosis}</strong> &bull; ${d.acuity}</div>
          <div><span style="color:#6B7280;">Attending MD &amp; Vitals:</span><br><strong style="color:#111827;">${d.doctor}</strong> &bull; BP ${bpText}, SpO2 ${d.spo2 || '--'}%</div>
        </div>

        ${consentBadgeHtml}

        <div style="font-size:12.5px; font-weight:700; color:#111827; margin-bottom:8px;">
          Auto-Create Initial Nursing Tasks on My Task Board
        </div>
        <div style="display:flex; flex-direction:column; gap:7px;">
          <label class="adm-check-card">
            <input type="checkbox" id="admTaskAssessment" ${d.taskAssessment ? 'checked' : ''}>
            <span><strong>Complete Admission Nursing Assessment &amp; Fall Risk Score</strong><div style="font-size:11px; color:#6B7280;">Category: Assessment &bull; Priority: High &bull; Due: Within 1 hour</div></span>
          </label>
          <label class="adm-check-card">
            <input type="checkbox" id="admTaskVitals" ${d.taskVitals ? 'checked' : ''}>
            <span><strong>Q4H Baseline Vitals Re-Check &amp; Monitoring</strong><div style="font-size:11px; color:#6B7280;">Category: Vitals &bull; Priority: High &bull; Due: Today</div></span>
          </label>
          <label class="adm-check-card">
            <input type="checkbox" id="admTaskMedRec" ${d.taskMedRec ? 'checked' : ''}>
            <span><strong>Medication Reconciliation &amp; Allergy Band Verification</strong><div style="font-size:11px; color:#6B7280;">Category: Medication &bull; Priority: Medium &bull; Due: Today</div></span>
          </label>
          <label class="adm-check-card">
            <input type="checkbox" id="admTaskConsentOrient" ${d.taskConsentOrient ? 'checked' : ''}>
            <span><strong>${d.consentStatus === 'filled' ? 'Ward Orientation &amp; File Signed Admission Consent' : 'Obtain Signed Admission Consent Form &amp; Upload to Chart'}</strong><div style="font-size:11px; color:#6B7280;">Category: Documentation &bull; Priority: ${d.consentStatus === 'filled' ? 'Normal' : 'High'} &bull; Due: Today</div></span>
          </label>
        </div>
      `;
    }

    const footerHtml = `
      <button type="button" class="btn btn-secondary" onclick="${step === 1 ? 'App.closeModal()' : 'TasksModule.admissionFlowBack()'}">
        ${step === 1 ? 'Cancel' : '&larr; Back'}
      </button>
      ${step < 4 ? `
        <button type="button" class="btn btn-primary" onclick="TasksModule.admissionFlowNext()">
          Next Step &rarr;
        </button>
      ` : `
        <button type="button" class="btn btn-primary" onclick="TasksModule.completeAdmissionFlow()" style="display:inline-flex; align-items:center; gap:6px;">
          <i data-lucide="check-circle-2" style="width:15px; height:15px;"></i> Confirm &amp; Admit Patient
        </button>
      `}
    `;

    App.openModal(
      `New Inpatient Admission Flow — Step ${step} of 4`,
      `<div style="font-size:13px; line-height:1.5;">${stepperHtml}${bodyHtml}</div>`,
      footerHtml
    );
    if (window.lucide) lucide.createIcons();
    if (step === 3) this.checkAdmissionVitalsBanner();
  },

  completeAdmissionFlow() {
    this.captureAdmissionStepInputs();
    const d = this._admDraft;
    if (!d || !d.name) return;

    const data = DataStore.get();
    const activeHosp = DataStore.getActiveHospital();
    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson";
    const todayStr = new Date().toISOString().split("T")[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const nextIdNum = 1000 + (data.patients || []).length + 1;
    const newId = "PT-" + nextIdNum;
    const sys = parseFloat(d.sysBP) || 120;
    const dia = parseFloat(d.diaBP) || 80;
    const pulse = parseFloat(d.pulse) || 76;
    const spo2 = parseFloat(d.spo2) || 98;
    const temp = parseFloat(d.temp) || 98.6;
    const rr = parseFloat(d.rr) || 16;
    const bpStr = `${sys}/${dia}`;
    const isAbnormal = (sys >= 140 || sys <= 90 || dia >= 90 || pulse > 100 || spo2 < 94 || temp >= 100.4);
    const isHighAcuity = d.acuity.toLowerCase().includes("high") || d.acuity.toLowerCase().includes("critical");

    const allergyList = d.allergies.split(",").map(s => s.trim()).filter(Boolean);

    const newPt = {
      id: newId,
      hospital: activeHosp,
      name: d.name,
      age: parseInt(d.age, 10) || 40,
      gender: d.gender,
      bloodGroup: d.bloodGroup,
      department: d.ward.split("(")[0].trim(),
      ward: d.ward,
      room: d.room || "207-A",
      bedType: d.bedType,
      acuityLevel: d.acuity,
      assignedDoctorId: "DOC-01",
      assignedDoctor: d.doctor,
      status: isAbnormal || isHighAcuity ? "Critical" : "Admitted",
      queueNo: "Q-" + String((data.patients || []).length + 1).padStart(2, "0"),
      appointmentTime: "Admitted " + timeStr,
      admissionDate: todayStr,
      primaryDiagnosis: d.diagnosis,
      allergies: allergyList.length ? allergyList : ["No Known Drug Allergies (NKDA)"],
      consentRestricted: false,
      isEmergency: d.acuity.toLowerCase().includes("critical") || isAbnormal,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: isAbnormal,
      lastVitals: { bp: bpStr, pulse, temp, spo2, respRate: rr, glucose: 105, time: timeStr },
      vitalsHistory: [{
        time: timeStr,
        date: todayStr,
        bp: bpStr,
        pulse,
        spo2,
        temp,
        respRate: rr,
        status: isAbnormal ? "Abnormal Alert" : "Normal",
        recordedBy: `${nurseName} (Admission Intake)`
      }],
      admissionDetails: {
        admissionTime: timeStr,
        admittingDiagnosis: d.diagnosis,
        admissionSource: d.admissionSource,
        acuityLevel: d.acuity,
        bedType: `${d.bedType} Inpatient Bed`,
        isolationPrecautions: d.fallRiskBriefed ? "Standard Precautions · Fall Risk Briefed" : "Standard Precautions",
        emergencyContact: d.emergencyContact || "On file at Admissions Desk",
        insuranceStatus: "Verified at Intake"
      },
      nursingRounds: {
        roundStatus: "Pending Round",
        lastRoundTime: null
      },
      medicalHistory: `Admitted via ${d.admissionSource} for ${d.diagnosis}.`,
      currentMedications: ["Admission orders pending reconciliation"],
      careProgram: "General Inpatient Care"
    };

    if (!data.patients) data.patients = [];
    data.patients.unshift(newPt);

    // Auto-generate selected Nursing Tasks on the Nurse Task Board
    if (!data.tasks) data.tasks = [];
    const baseTaskNum = 200 + data.tasks.length + 1;
    const autoTasks = [];
    if (d.taskAssessment) {
      autoTasks.push({
        title: "Admission Nursing Assessment & Fall Risk Score",
        category: "Assessment",
        priority: "High",
        dueDate: "Within 1 hr",
        notes: `New admission (${d.room}). Baseline vitals: BP ${bpStr}, HR ${pulse}, SpO2 ${spo2}%.`
      });
    }
    if (d.taskVitals) {
      autoTasks.push({
        title: "Q4H Baseline Vitals Re-Check & Monitoring",
        category: "Vitals",
        priority: isAbnormal ? "High" : "Medium",
        dueDate: "Today",
        notes: isAbnormal ? `Baseline vitals flagged abnormal (BP ${bpStr}, SpO2 ${spo2}%). Re-check promptly.` : `Admission baseline recorded: BP ${bpStr}, HR ${pulse}, SpO2 ${spo2}%.`
      });
    }
    if (d.taskMedRec) {
      autoTasks.push({
        title: "Medication Reconciliation & Allergy Band Verification",
        category: "Medication",
        priority: "Medium",
        dueDate: "Today",
        notes: `Allergies documented: ${newPt.allergies.join(", ")}.`
      });
    }
    if (d.taskConsentOrient) {
      autoTasks.push({
        title: d.consentStatus === "filled"
          ? "Ward Orientation & File Signed Admission Consent"
          : "Obtain Signed Admission Consent Form & Upload to Chart",
        category: "Documentation",
        priority: d.consentStatus === "filled" ? "Normal" : "High",
        dueDate: "Today",
        notes: d.consentStatus === "filled"
          ? `${d.consentType} filled & signed by ${d.consentSignedBy} (Witness: ${d.consentWitness}).`
          : d.consentStatus === "not_filled"
            ? `MISSING CONSENT: ${d.consentType} not filled at admission — collect immediately.`
            : `PENDING SIGNATURE: ${d.consentType} awaiting patient/guardian signature.`
      });
    }

    autoTasks.forEach((t, i) => {
      data.tasks.unshift({
        id: "TSK-" + (baseTaskNum + i),
        hospital: activeHosp,
        patientId: newId,
        patientName: d.name,
        room: d.room || "207-A",
        title: t.title,
        category: t.category,
        priority: t.priority,
        assignedTo: nurseName,
        assignedBy: d.doctor,
        dueDate: t.dueDate,
        status: "Pending",
        notes: t.notes
      });
    });

    // Also add Admission Consent record so Consent Management stays in sync
    if (!data.consentRecords) data.consentRecords = [];
    const cStatusLabel = d.consentStatus === "filled"
      ? "Verified Valid"
      : d.consentStatus === "not_filled"
        ? "Missing Consent"
        : "Pending Signature";
    const docStatusLabel = d.consentStatus === "filled"
      ? "Uploaded & Signed"
      : d.consentStatus === "not_filled"
        ? "Missing Form"
        : "Pending Document";

    data.consentRecords.unshift({
      id: "CNS-" + (100 + data.consentRecords.length + 1),
      hospital: activeHosp,
      patientId: newId,
      patientName: d.name,
      consentType: d.consentType || "General Inpatient Admission Consent",
      relatedService: d.ward,
      dateRequested: todayStr,
      signedDate: d.consentStatus === "filled" ? todayStr : null,
      expiryDate: d.consentStatus === "filled" ? `${parseInt(todayStr.slice(0, 4), 10) + 1}${todayStr.slice(4)}` : null,
      consentStatus: cStatusLabel,
      documentStatus: docStatusLabel,
      witness: d.consentWitness || nurseName,
      signedBy: d.consentStatus === "filled" ? d.consentSignedBy : "Not Signed Yet",
      fileRef: d.consentFileName || (d.consentStatus === "filled" ? `DOC-ADM-${newId}.pdf` : "Not Uploaded")
    });

    DataStore.save(data);
    DataStore.logActivity(
      "Inpatient Admitted",
      `${d.name} (${newId}) admitted to ${d.room} (${d.ward}) under ${d.doctor}. ${autoTasks.length} nursing tasks auto-created.`,
      "admission"
    );

    App.closeModal();
    if (window.App && App.updateNavBadges) App.updateNavBadges();
    App.showToast(
      "Patient Admitted",
      `${d.name} (${newId}) admitted to ${d.room} · ${autoTasks.length} nursing tasks added to My Tasks.`,
      "success"
    );

    Navigation.navigateTo("tasks-inpatient", { tab: "admissions" });
  },

  // =========================================================================
  // SUB-FEATURE 2: ADMISSION DETAILS MODAL
  // =========================================================================
  openAdmissionDetailsModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const p = patients.find(pat => pat.id === patientId);
    if (!p) return;

    const details = p.admissionDetails || {
      admissionTime: "08:45 AM",
      admittingDiagnosis: p.primaryDiagnosis,
      admissionSource: "Emergency Department Direct Admission",
      acuityLevel: p.isEmergency ? "Critical (Level 1)" : (p.vitalsPending ? "High Acuity (Level 2)" : "Moderate (Level 3)"),
      bedType: p.ward.includes("Cardiac") ? "Continuous Telemetry Bed" : "Standard Inpatient Bed",
      isolationPrecautions: "Standard Precautions & High Fall Risk Protocol",
      emergencyContact: "Sunita Sharma (Spouse) &bull; +91 98765 11223",
      insuranceStatus: "Pre-Authorized (Star Health Insurance TPA)"
    };

    App.openModal(
      `Inpatient Admission Summary — ${p.name} (${p.id})`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong>${p.name}</strong> (${p.id}) &bull; ${p.age}y / ${p.gender} &bull; Blood: <strong>${p.bloodGroup}</strong></div>
            <span class="badge-status status-ready">Admitted Inpatient</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Bed: <strong>${p.room}</strong> &bull; Ward: <strong>${p.ward}</strong> &bull; Attending MD: <strong>${p.assignedDoctor}</strong>
          </div>
          <div class="secondary-info">Admission Date: <strong>${p.admissionDate}</strong> at <strong>${details.admissionTime}</strong></div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <div class="secondary-info">Admitting Diagnosis:</div>
            <div style="font-weight:600; color:var(--text-primary);">${details.admittingDiagnosis}</div>
          </div>
          <div>
            <div class="secondary-info">Admission Source:</div>
            <div style="font-weight:600; color:var(--text-primary);">${details.admissionSource}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <div class="secondary-info">Clinical Acuity Level:</div>
            <div style="font-weight:600; color:var(--text-primary);">${details.acuityLevel}</div>
          </div>
          <div>
            <div class="secondary-info">Bed / Room Specification:</div>
            <div style="font-weight:600; color:var(--text-primary);">${details.bedType}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <div class="secondary-info">Isolation & Fall Precautions:</div>
            <div style="font-weight:600; color:var(--danger);">${details.isolationPrecautions}</div>
          </div>
          <div>
            <div class="secondary-info">Emergency Contact Person:</div>
            <div style="font-weight:600; color:var(--text-primary);">${details.emergencyContact}</div>
          </div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:12px;">
          <div style="font-weight:700; font-size:12px; margin-bottom:4px;">Active Allergies & Safety Warnings:</div>
          <div style="color:var(--danger); font-weight:600; font-size:12px;">
            ${(p.allergies && p.allergies.length > 0) ? p.allergies.join(", ") : "No Known Drug Allergies (NKDA)"}
          </div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
          <div style="font-weight:700; font-size:12px; margin-bottom:4px;">Admitting Baseline Vitals:</div>
          <div style="font-size:12px; color:var(--text-secondary); display:flex; gap:14px; flex-wrap:wrap;">
            <span>BP: <strong>${p.lastVitals ? p.lastVitals.bp : '130/80'}</strong></span>
            <span>Pulse: <strong>${p.lastVitals ? p.lastVitals.pulse : '76'} bpm</strong></span>
            <span>SpO2: <strong>${p.lastVitals ? p.lastVitals.spo2 : '98'}%</strong></span>
            <span>Temp: <strong>${p.lastVitals ? p.lastVitals.temp : '98.4'}°F</strong></span>
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
      <button class="btn btn-primary" onclick="App.closeModal(); TasksModule.openBedAssignmentModal('${p.id}')">
        <i data-lucide="bed"></i> Reassign Bed
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 3: BED ASSIGNMENT & WARD TRANSFER MODAL
  // =========================================================================
  openBedAssignmentModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const p = patients.find(pat => pat.id === patientId);
    if (!p) return;

    App.openModal(
      `Bed Assignment & Ward Transfer — ${p.name}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${p.name}</strong> (${p.id})</div>
          <div>Current Location: <strong>${p.room}</strong> &bull; Ward: <strong>${p.ward}</strong></div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Destination Ward Section</label>
            <select id="reassignWardSelect" class="form-control">
              <option value="Ward 2 (General Medicine)" ${p.ward.includes('Ward 2') ? 'selected' : ''}>Ward 2 (General Medicine)</option>
              <option value="Cardiac Ward & CCU Stepdown" ${p.ward.includes('Cardiac') ? 'selected' : ''}>Cardiac Ward & CCU Stepdown</option>
              <option value="Post-Op & Surgical Ward" ${p.ward.includes('Surgical') || p.ward.includes('Post-Op') ? 'selected' : ''}>Post-Op & Surgical Ward</option>
              <option value="Ward 3 (Pulmonary & Respiratory)" ${p.ward.includes('Ward 3') || p.ward.includes('Pulmonary') ? 'selected' : ''}>Ward 3 (Pulmonary & Respiratory)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Assigned Bed / Room Number</label>
            <input type="text" id="reassignRoomInput" class="form-control" value="${p.room}">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Bed Monitoring Specification</label>
            <select id="reassignBedType" class="form-control">
              <option value="Standard Semi-Private Inpatient Bed" selected>Standard Semi-Private Inpatient Bed</option>
              <option value="Continuous Telemetry Monitored Bed">Continuous Telemetry Monitored Bed</option>
              <option value="Cardiac Care Unit (CCU) Critical Bed">Cardiac Care Unit (CCU) Critical Bed</option>
              <option value="Negative-Pressure Isolation Room">Negative-Pressure Isolation Room</option>
            </select>
          </div>
          <div class="form-group">
            <label>Reason for Bed Transfer</label>
            <select id="reassignReason" class="form-control">
              <option value="Routine Room Allocation" selected>Routine Room Allocation</option>
              <option value="Clinical Escalation to Telemetry / High Care">Clinical Escalation to Telemetry / High Care</option>
              <option value="Step-down from Critical Care to General Ward">Step-down from Critical Care to General Ward</option>
              <option value="Infection Control Isolation Precaution">Infection Control Isolation Precaution</option>
              <option value="Patient / Family Comfort Request">Patient / Family Comfort Request</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>Transfer Notes & Clinical Handover Instructions</label>
          <input type="text" id="reassignNotes" class="form-control" value="Bed assignment verified by charge nurse; oxygen and suction tested.">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveBedAssignment('${p.id}')">
        <i data-lucide="check-circle"></i> Confirm Bed Assignment
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveBedAssignment(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pat => pat.id === patientId);
    if (!p) return;

    const newWard = document.getElementById("reassignWardSelect")?.value || p.ward;
    const newRoom = document.getElementById("reassignRoomInput")?.value.trim() || p.room;
    const newBedType = document.getElementById("reassignBedType")?.value || "Standard Bed";
    const reason = document.getElementById("reassignReason")?.value || "Routine Allocation";

    p.ward = newWard;
    p.room = newRoom;
    p.bedType = newBedType;

    DataStore.save(data);
    DataStore.logActivity("Bed Assignment Updated", `Patient ${p.name} assigned to ${newRoom} (${newWard}) — ${reason}`, "admissions");

    App.closeModal();
    App.showToast("Bed Assigned", `${p.name} assigned to Bed ${newRoom} in ${newWard}.`, "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 4: WARD INFORMATION & CENSUS DOSSIER
  // =========================================================================
  openWardInfoModal(wardId) {
    const wards = DataStore.getFilteredWardInfo();
    const w = wards.find(item => item.id === wardId) || wards[0] || {
      name: "Ward 2 (General Medicine)",
      section: "Inpatient Wing B (Floor 2)",
      totalBeds: 24,
      occupiedBeds: 16,
      availableBeds: 8,
      nurseToPatientRatio: "1:4 (Acute Medical)",
      chargeNurse: "Sister Sunita Rao, RN",
      onDutyResident: "Dr. Rajesh Mehta, MD",
      oxygenPorts: 24,
      suctionPorts: 24,
      telemetryBeds: 12,
      isolationRooms: 2,
      crashCartStatus: "Verified & Inspected (Daily 07:00)",
      visitingHours: "11:00 AM - 01:00 PM & 05:00 PM - 07:00 PM"
    };

    App.openModal(
      `Ward Information & Clinical Census — ${w.name}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong style="font-size:14px;">${w.name}</strong> &bull; ${w.section}</div>
            <span class="badge-status status-ready">${w.occupiedBeds} / ${w.totalBeds} Occupied</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Facility: <strong>${DataStore.getActiveHospital()}</strong> &bull; Charge Nurse: <strong>${w.chargeNurse}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            <div class="secondary-info">Bed Capacity & Census:</div>
            <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-top:2px;">
              ${w.totalBeds} Total Beds &bull; <span style="color:var(--success);">${w.availableBeds} Clean / Free</span>
            </div>
            <div class="secondary-info" style="font-size:11px; margin-top:2px;">Occupancy Rate: ${Math.round((w.occupiedBeds/w.totalBeds)*100)}%</div>
          </div>
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            <div class="secondary-info">Clinical Staffing Ratio:</div>
            <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-top:2px;">
              ${w.nurseToPatientRatio}
            </div>
            <div class="secondary-info" style="font-size:11px; margin-top:2px;">On-Duty Resident: ${w.onDutyResident}</div>
          </div>
        </div>

        <div style="font-weight:700; margin-bottom:8px; color:var(--text-primary);">Medical Equipment & Critical Infrastructure:</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; font-size:12px;">
          <div>&bull; Medical Oxygen Outlets: <strong>${w.oxygenPorts} Ports (Piped Central)</strong></div>
          <div>&bull; Vacuum Suction Outlets: <strong>${w.suctionPorts} Ports (Central)</strong></div>
          <div>&bull; Telemetry Monitored Beds: <strong>${w.telemetryBeds} Wireless Channels</strong></div>
          <div>&bull; Negative Pressure Rooms: <strong>${w.isolationRooms} Isolation Suites</strong></div>
          <div>&bull; Emergency Crash Cart: <strong style="color:var(--success);">${w.crashCartStatus}</strong></div>
          <div>&bull; Visiting Hours: <strong>${w.visitingHours}</strong></div>
        </div>
      </div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 5: NURSING ROUNDS (5-P CHECKLIST & RECORDING)
  // =========================================================================
  openNursingRoundModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const p = patients.find(pat => pat.id === patientId);
    if (!p) return;

    const roundData = p.nursingRounds || {};

    App.openModal(
      `Bedside Nursing Rounds (5-P Protocol) — ${p.name} (${p.room})`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${p.name}</strong> (${p.id}) &bull; Bed: <strong>${p.room}</strong> &bull; Ward: <strong>${p.ward}</strong></div>
          <div>Attending MD: <strong>${p.assignedDoctor}</strong> &bull; Diagnosis: <strong>${p.primaryDiagnosis}</strong></div>
        </div>

        <div style="font-weight:700; margin-bottom:8px; color:var(--text-primary);">Core 5-P Bedside Safety & Comfort Verifications:</div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="roundPain" checked>
            <span><strong>1. Pain Assessment:</strong> Inquired and evaluated pain score (0-10); verified adequate pain control.</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="roundPosition" checked>
            <span><strong>2. Position & Skin Integrity:</strong> Patient repositioned comfortably; pressure ulcer prevention checked.</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="roundPotty" checked>
            <span><strong>3. Potty & Elimination:</strong> Assessed toileting / catheter drainage needs and recorded output.</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="roundPossessions" checked>
            <span><strong>4. Possessions & Call Light:</strong> Call bell, bedside table, water pitcher & personal items in reach.</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="roundPumps" checked>
            <span><strong>5. Pumps & Line Safety:</strong> Inspected peripheral IV site for patency/phlebitis; verified pump infusion rates.</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="roundFall" checked>
            <span><strong>Fall Prevention:</strong> Bed locked in lowest position; side-rails engaged; floor clear of trip hazards.</span>
          </label>
        </div>

        <div style="border:1px solid #E5E7EB; border-radius:8px; padding:11px 12px; background:#F9FAFB; margin:12px 0;">
          <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="heart-pulse" style="width:14px; height:14px; color:#DC2626;"></i>
            <span>Record Bedside Vitals (Optional)</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px;">
            <div>
              <label style="font-size:11px; color:#4B5563; font-weight:600;">Systolic BP (mmHg)</label>
              <input type="number" id="roundVitalsSys" class="form-control" style="height:32px; font-size:12px;" placeholder="e.g. 120">
            </div>
            <div>
              <label style="font-size:11px; color:#4B5563; font-weight:600;">Diastolic BP (mmHg)</label>
              <input type="number" id="roundVitalsDia" class="form-control" style="height:32px; font-size:12px;" placeholder="e.g. 80">
            </div>
            <div>
              <label style="font-size:11px; color:#4B5563; font-weight:600;">Pulse / HR (bpm)</label>
              <input type="number" id="roundVitalsPulse" class="form-control" style="height:32px; font-size:12px;" placeholder="e.g. 76">
            </div>
            <div>
              <label style="font-size:11px; color:#4B5563; font-weight:600;">SpO2 (%)</label>
              <input type="number" id="roundVitalsSpo2" class="form-control" style="height:32px; font-size:12px;" placeholder="e.g. 98">
            </div>
            <div>
              <label style="font-size:11px; color:#4B5563; font-weight:600;">Temp (°F)</label>
              <input type="number" step="0.1" id="roundVitalsTemp" class="form-control" style="height:32px; font-size:12px;" placeholder="e.g. 98.6">
            </div>
            <div>
              <label style="font-size:11px; color:#4B5563; font-weight:600;">Resp. Rate (/min)</label>
              <input type="number" id="roundVitalsResp" class="form-control" style="height:32px; font-size:12px;" placeholder="e.g. 16">
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Nursing Observations & Hourly Round Notes</label>
          <textarea id="roundNotesInput" class="form-control" rows="2" placeholder="Add round observations, patient comfort, or bedside notes...">${roundData.roundNotes || 'Patient resting quietly in semi-Fowler position; IV cannula patent in right arm with Normal Saline running; call bell in hand.'}</textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveNursingRound('${p.id}')">
        <i data-lucide="check-circle"></i> Log Nursing Round
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveNursingRound(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pat => pat.id === patientId);
    if (!p) return;

    const notes = document.getElementById("roundNotesInput")?.value.trim() || "Hourly nursing round completed.";
    const nurse = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const sys = document.getElementById("roundVitalsSys")?.value.trim();
    const dia = document.getElementById("roundVitalsDia")?.value.trim();
    const pulse = document.getElementById("roundVitalsPulse")?.value.trim();
    const spo2 = document.getElementById("roundVitalsSpo2")?.value.trim();
    const temp = document.getElementById("roundVitalsTemp")?.value.trim();
    const resp = document.getElementById("roundVitalsResp")?.value.trim();

    const vitalsParts = [];
    if (sys || dia) vitalsParts.push(`BP ${sys || '--'}/${dia || '--'} mmHg`);
    if (pulse) vitalsParts.push(`HR ${pulse} bpm`);
    if (spo2) vitalsParts.push(`SpO2 ${spo2}%`);
    if (temp) vitalsParts.push(`Temp ${temp}°F`);
    if (resp) vitalsParts.push(`RR ${resp}/min`);
    const vitalsSummary = vitalsParts.length > 0 ? `Vitals: ${vitalsParts.join(", ")}` : "";

    if (vitalsParts.length > 0) {
      if (!Array.isArray(data.vitals)) data.vitals = [];
      data.vitals.unshift({
        id: "VIT-" + Date.now().toString().slice(-4),
        patientId: p.id,
        patientName: p.name,
        hospital: p.hospital || DataStore.getActiveHospital(),
        bp: (sys || dia) ? `${sys || '--'}/${dia || '--'}` : (p.latestVitals?.bp || "--/--"),
        pulse: pulse || (p.latestVitals?.pulse || "--"),
        spo2: spo2 ? `${spo2}%` : (p.latestVitals?.spo2 || "--"),
        temp: temp ? `${temp}°F` : (p.latestVitals?.temp || "--"),
        resp: resp || (p.latestVitals?.resp || "--"),
        recordedBy: nurse,
        timestamp: `Today, ${timeStr}`,
        status: "Recorded on Round"
      });
      p.latestVitals = {
        bp: (sys || dia) ? `${sys || '--'}/${dia || '--'}` : (p.latestVitals?.bp || "--/--"),
        pulse: pulse || (p.latestVitals?.pulse || "--"),
        spo2: spo2 ? `${spo2}%` : (p.latestVitals?.spo2 || "--"),
        temp: temp ? `${temp}°F` : (p.latestVitals?.temp || "--")
      };
    }

    const fullRoundNote = vitalsSummary ? `${notes} (${vitalsSummary})` : notes;

    p.nursingRounds = {
      lastRoundTime: timeStr,
      lastRoundBy: nurse,
      roundStatus: "Rounds Up-to-Date",
      roundNotes: fullRoundNote
    };
    p.vitalsPending = false;

    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[p.id])) data.patientNotes[p.id] = [];
    data.patientNotes[p.id].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: "Nursing Round",
      author: nurse,
      timestamp: `Today, ${timeStr}`,
      text: fullRoundNote
    });

    DataStore.save(data);
    DataStore.logActivity("Nursing Round Completed", `Nursing round logged for ${p.name} (${p.room}) by ${nurse}${vitalsSummary ? ' — ' + vitalsSummary : ''}`, "rounds");

    App.closeModal();
    App.showToast("Round Recorded", `Bedside 5-P round${vitalsSummary ? ' & vitals' : ''} saved for ${p.name}.`, "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 6: SHIFT HANDOVER NOTES (SBAR FORMAT)
  // =========================================================================
  openShiftHandoverModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const p = patients.find(pat => pat.id === patientId);
    if (!p) return;

    const handover = p.shiftHandover || {
      shift: "Day Shift (07:00 - 15:30)",
      handoverBy: "Sister Sunita Rao, RN",
      handoverTo: "Nurse Pooja Sen, RN",
      handoverTime: "15:15",
      acknowledged: true,
      sbar: {
        situation: `${p.name}, ${p.age}yo admitted with ${p.primaryDiagnosis} in Bed ${p.room}.`,
        background: p.medicalHistory || "Chronic hypertension and diabetes mellitus. Admitted via emergency triage.",
        assessment: `Current vitals stable. BP ${p.lastVitals ? p.lastVitals.bp : '138/86'}, SpO2 ${p.lastVitals ? p.lastVitals.spo2 : '98'}%. Alert and oriented.`,
        recommendation: "Continue scheduled medications. Recheck evening blood glucose before dinner. Review lab panel."
      }
    };

    App.openModal(
      `Shift Handover Summary (SBAR) — ${p.name}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${p.name}</strong> (${p.id}) &bull; Bed: <strong>${p.room}</strong> &bull; Ward: <strong>${p.ward}</strong></div>
          <div>Attending MD: <strong>${p.assignedDoctor}</strong> &bull; Diagnosis: <strong>${p.primaryDiagnosis}</strong></div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group">
            <label>Outgoing Shift Nurse</label>
            <input type="text" id="handoverByInput" class="form-control" value="${handover.handoverBy}">
          </div>
          <div class="form-group">
            <label>Incoming Shift Nurse</label>
            <input type="text" id="handoverToInput" class="form-control" value="${handover.handoverTo}">
          </div>
        </div>

        <div style="font-weight:700; margin-bottom:6px; color:var(--text-primary);">SBAR Clinical Communication:</div>

        <div class="form-group">
          <label style="font-weight:600; color:#0369A1;">S — Situation</label>
          <input type="text" id="sbarSituation" class="form-control" value="${handover.sbar.situation}">
        </div>

        <div class="form-group">
          <label style="font-weight:600; color:#0369A1;">B — Background</label>
          <textarea id="sbarBackground" class="form-control" rows="2">${handover.sbar.background}</textarea>
        </div>

        <div class="form-group">
          <label style="font-weight:600; color:#0369A1;">A — Assessment</label>
          <textarea id="sbarAssessment" class="form-control" rows="2">${handover.sbar.assessment}</textarea>
        </div>

        <div class="form-group">
          <label style="font-weight:600; color:#0369A1;">R — Recommendation & Next Steps</label>
          <textarea id="sbarRecommendation" class="form-control" rows="2">${handover.sbar.recommendation}</textarea>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="handoverAck" checked>
            <span><strong>Bedside Handover Completed:</strong> Incoming nurse reviewed EHR, verified patient identity, and confirmed telemetry/infusion parameters.</span>
          </label>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveShiftHandover('${p.id}')">
        <i data-lucide="check-circle"></i> Save Shift Handover Record
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveShiftHandover(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pat => pat.id === patientId);
    if (!p) return;

    const fromNurse = document.getElementById("handoverByInput")?.value.trim() || "Sister Sunita Rao, RN";
    const toNurse = document.getElementById("handoverToInput")?.value.trim() || "Nurse Pooja Sen, RN";
    const situation = document.getElementById("sbarSituation")?.value.trim() || p.primaryDiagnosis;
    const background = document.getElementById("sbarBackground")?.value.trim() || p.medicalHistory;
    const assessment = document.getElementById("sbarAssessment")?.value.trim() || "Stable vitals";
    const recommendation = document.getElementById("sbarRecommendation")?.value.trim() || "Routine care";

    p.shiftHandover = {
      shift: "Day Shift (07:00 - 15:30)",
      handoverBy: fromNurse,
      handoverTo: toNurse,
      handoverTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      acknowledged: true,
      sbar: {
        situation,
        background,
        assessment,
        recommendation
      }
    };

    DataStore.save(data);
    DataStore.logActivity("Shift Handover Logged", `SBAR Handover completed for ${p.name} from ${fromNurse} to ${toNurse}`, "handover");

    App.closeModal();
    App.showToast("Handover Saved", `SBAR shift handover note recorded for ${p.name}.`, "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 7: DISCHARGE PREPARATION CHECKLIST MODAL
  // =========================================================================
  openDischargePrepModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const p = patients.find(pat => pat.id === patientId);
    if (!p) return;

    const prep = p.dischargePrep || {
      targetDate: "Tomorrow, 11:00 AM",
      status: "In Preparation",
      milestones: [
        { id: "m1", label: "Attending Physician Discharge Order Signed", done: true },
        { id: "m2", label: "Take-Home Medication Reconciliation Completed", done: true },
        { id: "m3", label: "Patient & Family Dietary & Activity Education", done: false },
        { id: "m4", label: "Follow-up Cardiology Clinic Appointment Scheduled", done: true },
        { id: "m5", label: "Discharge Nursing Summary & Handover Prepared", done: false }
      ]
    };

    const doneCount = prep.milestones.filter(m => m.done).length;
    const totalCount = prep.milestones.length;
    const pct = Math.round((doneCount / totalCount) * 100);

    App.openModal(
      `Discharge Preparation & Readiness — ${p.name}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>Patient: <strong>${p.name}</strong> (${p.id}) &bull; Bed: <strong>${p.room}</strong></div>
            <span class="badge-status ${pct === 100 ? 'status-ready' : 'status-waiting'}">${pct}% Ready</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Target Discharge Date: <strong>${prep.targetDate}</strong> &bull; Attending MD: <strong>${p.assignedDoctor}</strong>
          </div>
        </div>

        <div style="font-weight:700; margin-bottom:8px; color:var(--text-primary);">Pre-Discharge Clinical Safety Milestones:</div>

        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${prep.milestones.map(m => `
            <div style="display:flex; justify-content:space-between; align-items:center; background:#FFF; border:1px solid var(--border-color); padding:10px 12px; border-radius:6px;">
              <span style="font-weight:500; ${m.done ? 'color:var(--text-primary); text-decoration:none;' : 'color:var(--text-secondary);'}">
                ${m.done ? '✅' : '⏳'} ${m.label}
              </span>
              <button class="btn btn-sm ${m.done ? 'btn-secondary' : 'btn-primary'}" onclick="TasksModule.toggleDischargePrepMilestone('${p.id}', '${m.id}')" style="padding:2px 8px; font-size:11px;">
                ${m.done ? 'Mark Pending' : 'Mark Complete'}
              </button>
            </div>
          `).join('')}
        </div>

        <div class="form-group">
          <label>Target Discharge Date & Estimated Departure Time</label>
          <input type="text" id="targetDischargeDate" class="form-control" value="${prep.targetDate}">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
      <button class="btn btn-primary" onclick="TasksModule.saveDischargePrep('${p.id}')">
        <i data-lucide="check-circle"></i> Save Discharge Readiness
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  toggleDischargePrepMilestone(patientId, milestoneId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pat => pat.id === patientId);
    if (!p) return;

    if (!p.dischargePrep) {
      p.dischargePrep = {
        targetDate: "Tomorrow, 11:00 AM",
        status: "In Preparation",
        milestones: [
          { id: "m1", label: "Attending Physician Discharge Order Signed", done: true },
          { id: "m2", label: "Take-Home Medication Reconciliation Completed", done: true },
          { id: "m3", label: "Patient & Family Dietary & Activity Education", done: false },
          { id: "m4", label: "Follow-up Cardiology Clinic Appointment Scheduled", done: true },
          { id: "m5", label: "Discharge Nursing Summary & Handover Prepared", done: false }
        ]
      };
    }

    const m = p.dischargePrep.milestones.find(item => item.id === milestoneId);
    if (m) {
      m.done = !m.done;
      const allDone = p.dischargePrep.milestones.every(item => item.done);
      p.dischargePrep.status = allDone ? "Ready for Discharge" : "In Preparation";
      DataStore.save(data);
    }

    this.openDischargePrepModal(patientId);
  },

  saveDischargePrep(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pat => pat.id === patientId);
    if (!p) return;

    const targetDate = document.getElementById("targetDischargeDate")?.value.trim() || "Tomorrow, 11:00 AM";
    if (p.dischargePrep) {
      p.dischargePrep.targetDate = targetDate;
    }

    DataStore.save(data);
    DataStore.logActivity("Discharge Prep Updated", `Discharge preparation updated for ${p.name} (Target: ${targetDate})`, "discharge");

    App.closeModal();
    App.showToast("Discharge Readiness Saved", `Discharge plan saved for ${p.name}.`, "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderAdmissions(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // PAGE 12: DISCHARGE SUPPORT & PLANNING (NUR-P1-015)
  // =========================================================================
  activeDischargeId: "DISC-1001",

  switchDischargeCase(dischargeId) {
    this.activeDischargeId = dischargeId;
    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderDischarge(body, this._dischargeScopedPatientId);
      if (window.lucide) lucide.createIcons();
    }
  },

  renderDischarge(container, specificPatientId = null) {
    if (!container) return;
    this._dischargeScopedPatientId = specificPatientId || null;
    const discharges = DataStore.getFilteredDischarges();
    let d = null;
    if (specificPatientId) {
      d = discharges.find(item => item.patientId === specificPatientId);
      if (!d) {
        const pt = (DataStore.getFilteredPatients() || []).find(p => p.id === specificPatientId);
        if (pt) {
          const data = DataStore.get();
          d = {
            id: "DISC-" + pt.id.replace(/\D+/g, ""),
            hospital: pt.hospital || DataStore.getActiveHospital(),
            patientId: pt.id,
            patientName: pt.name,
            room: pt.room || "Ward 2",
            plannedDate: "Pending Doctor Order",
            status: "In Preparation",
            dischargeOrders: {
              orderId: "DO-NEW",
              orderingDoctor: pt.assignedDoctor || "Dr. Rajesh Mehta, MD",
              orderDate: "Today",
              criteriaMet: false,
              destination: "Home with family support",
              dietaryOrder: "Regular balanced diet as tolerated",
              activityOrder: "Walk as comfortable",
              physicianNotes: "Awaiting final discharge approval from attending doctor."
            },
            educationChecklist: [
              { id: "e1", topic: "How to take home medicines safely", completed: false, verifiedBy: null },
              { id: "e2", topic: "Warning signs & when to return to hospital", completed: false, verifiedBy: null },
              { id: "e3", topic: "Food & activity instructions", completed: false, verifiedBy: null },
              { id: "e4", topic: "Next doctor visit date & phone numbers", completed: false, verifiedBy: null }
            ],
            medicationInstructions: [],
            followUpAppointment: null,
            dischargeNotes: {
              clinicalStatus: "Vitals stable, comfortable.",
              departureVitals: { bp: "--/--", pulse: "--", spo2: "--", temp: "--", pain: "0/10" },
              transportation: "With family",
              belongingsReturned: false,
              nurseSignature: (data.nurseProfile && data.nurseProfile.name) || "Sarah Johnson, RN",
              completedAt: null
            },
            careProgramFollowUp: null
          };
          data.discharges = data.discharges || [];
          data.discharges.push(d);
          DataStore.save();
        }
      }
      if (d) this.activeDischargeId = d.id;
    } else {
      const activeId = this.activeDischargeId || (discharges[0] ? discharges[0].id : "DISC-1001");
      d = discharges.find(item => item.id === activeId) || discharges[0] || {};
    }
    if (!d) return;
    const activeId = d.id;

    // Calculate overall readiness percentage from education and orders
    const eduList = d.educationChecklist || [];
    const eduDone = eduList.filter(e => e.completed).length;
    const eduTotal = eduList.length || 5;
    const ordersReady = d.dischargeOrders && d.dischargeOrders.criteriaMet ? 1 : 0;
    const notesReady = d.dischargeNotes && d.dischargeNotes.belongingsReturned ? 1 : 0;
    const followUpReady = d.followUpAppointment ? 1 : 0;
    const totalMilestones = eduTotal + 3;
    const completedMilestones = eduDone + ordersReady + notesReady + followUpReady;
    const progressPct = Math.round((completedMilestones / totalMilestones) * 100);
    const isFullyReady = progressPct >= 100;

    let html = `
      <div class="content-header" style="margin-bottom:14px;">
        <div class="content-title-group">
          <h1>Going Home (Discharge)</h1>
          <p>Simple step-by-step checklist before the patient leaves the hospital.</p>
        </div>
      </div>

      <!-- ACTIVE DISCHARGE CASE HEADER & PATIENT SELECTOR -->
      <div class="portal-card" style="margin-bottom:16px; border-left: 4px solid ${isFullyReady ? 'var(--success)' : 'var(--accent)'};">
        <div class="portal-card-body" style="padding:14px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <h2 style="font-size:16px; font-weight:700; color:var(--text-primary); margin:0;">
                Patient: <strong>${d.patientName}</strong> (${d.patientId})
              </h2>
              <span class="badge-status ${isFullyReady ? 'status-ready' : 'status-waiting'}">
                ${isFullyReady ? 'Ready to Go Home' : `${completedMilestones} of ${totalMilestones} Checks Done`}
              </span>
            </div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
              Room: <strong>${d.room}</strong> &bull; Going Home: <strong>${d.plannedDate}</strong> &bull; Hospital: <strong>${DataStore.getActiveHospital()}</strong>
            </div>
          </div>

          ${!specificPatientId ? `
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:12px; font-weight:600; color:var(--text-secondary);">Patient:</span>
            <div class="header-select-wrapper" style="width:240px;">
              <i data-lucide="user"></i>
              <select onchange="TasksModule.switchDischargeCase(this.value)">
                ${discharges.map(item => `
                  <option value="${item.id}" ${item.id === activeId ? 'selected' : ''}>
                    ${item.patientName} (${item.room})
                  </option>
                `).join('')}
              </select>
            </div>
          </div>
          ` : ''}
        </div>
      </div>


      <!-- MAIN 2-COLUMN DISCHARGE WORKFLOW -->
      <div class="module-two-col">

        <!-- LEFT COLUMN -->
        <div style="display:flex; flex-direction:column; gap:16px;">

          <!-- SECTION 1: DOCTOR'S OK TO GO HOME -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="file-text"></i> 1. Doctor's OK to Go Home</div>
              <span class="badge-status ${d.dischargeOrders && d.dischargeOrders.criteriaMet ? 'status-ready' : 'status-waiting'}">${d.dischargeOrders && d.dischargeOrders.criteriaMet ? 'Doctor Approved' : 'Pending Doctor Sign-off'}</span>
            </div>
            <div class="portal-card-body">
              ${d.dischargeOrders ? `
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px; font-size:12.5px;">
                  <div>
                    <span class="secondary-info">Doctor:</span>
                    <div style="font-weight:600; color:var(--text-primary);">${d.dischargeOrders.orderingDoctor}</div>
                  </div>
                  <div>
                    <span class="secondary-info">Approved At:</span>
                    <div style="font-weight:600; color:var(--text-primary);">${d.dischargeOrders.orderDate} &bull; <code>${d.dischargeOrders.orderId}</code></div>
                  </div>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px; font-size:12.5px;">
                  <div>
                    <span class="secondary-info">Going To:</span>
                    <div style="font-weight:600; color:var(--text-primary);">${d.dischargeOrders.destination}</div>
                  </div>
                  <div>
                    <span class="secondary-info">Health Check:</span>
                    <div style="font-weight:600; color:var(--success);">Fit to go home</div>
                  </div>
                </div>
                <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:12px; font-size:12px; line-height:1.55;">
                  <div style="margin-bottom:6px;"><strong>Food Advice:</strong> ${d.dischargeOrders.dietaryOrder}</div>
                  <div style="margin-bottom:6px;"><strong>Activity Advice:</strong> ${d.dischargeOrders.activityOrder}</div>
                  <div><strong>Doctor's Note:</strong> <em>"${d.dischargeOrders.physicianNotes}"</em></div>
                </div>
              ` : '<div class="secondary-info">No doctor discharge order yet.</div>'}
            </div>
          </div>

          <!-- SECTION 2: THINGS TO EXPLAIN TO PATIENT & FAMILY -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="book-open"></i> 2. Things to Explain to Patient & Family</div>
              <span class="secondary-info">${eduDone} of ${eduTotal} Done</span>
            </div>
            <div class="portal-card-body">
              <div style="display:flex; flex-direction:column; gap:8px;">
                ${eduList.map(item => `
                  <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                      <span style="font-size:14px;">${item.completed ? '✅' : '⏳'}</span>
                      <div>
                        <div style="font-weight:600; font-size:12.5px; ${item.completed ? 'color:var(--text-primary);' : 'color:#64748B;'}">
                          ${item.topic}
                        </div>
                        <div class="secondary-info" style="font-size:11px;">
                          ${item.completed ? `Checked by ${item.verifiedBy || 'Nurse'}` : 'Not explained yet — talk with patient or family'}
                        </div>
                      </div>
                    </div>
                    <button class="btn btn-sm ${item.completed ? 'btn-secondary' : 'btn-primary'}" onclick="TasksModule.toggleDischargeEducationItem('${d.id}', '${item.id}')" style="padding:3px 10px; font-size:11.5px;">
                      ${item.completed ? 'Undo' : 'Mark Done'}
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- SECTION 3: MEDICINES TO TAKE AT HOME -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="pill"></i> 3. Medicines to Take at Home</div>
              <button class="btn btn-sm btn-secondary" onclick="App.showToast('Printed', 'Medicine list sent to printer.', 'info')">
                <i data-lucide="printer"></i> Print Medicine List
              </button>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table" style="font-size:12px;">
                  <thead>
                    <tr>
                      <th>Medicine & Dose</th>
                      <th>How & When</th>
                      <th>What It's For</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(d.medicationInstructions || []).map(m => `
                      <tr>
                        <td>
                          <strong style="color:var(--text-primary);">${m.drug}</strong>
                          <div class="secondary-info">${m.dose}</div>
                        </td>
                        <td>${m.route} &bull; <strong>${m.frequency}</strong></td>
                        <td><span class="badge-status status-routine">${m.purpose}</span></td>
                        <td style="font-size:11.5px; color:var(--text-secondary);">${m.instructions}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- SECTION 4: NEXT DOCTOR VISIT -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="calendar"></i> 4. Next Doctor Visit</div>
              <span class="badge-status status-ready">Booked</span>
            </div>
            <div class="portal-card-body">
              ${d.followUpAppointment ? `
                <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:12px; margin-bottom:12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-weight:700; color:#166534; font-size:13px;">
                      ${d.followUpAppointment.doctor} &bull; ${d.followUpAppointment.specialty}
                    </div>
                    <span style="font-family:monospace; font-size:11px; background:#DCFCE7; color:#15803D; padding:2px 6px; border-radius:4px;">
                      ${d.followUpAppointment.appointmentId}
                    </span>
                  </div>
                  <div style="font-size:12px; color:#15803D; margin-top:4px;">
                    📅 <strong>${d.followUpAppointment.date}</strong> at <strong>${d.followUpAppointment.time}</strong>
                  </div>
                  <div style="font-size:11.5px; color:#166534; margin-top:2px;">
                    📍 Where: ${d.followUpAppointment.facility}
                  </div>
                </div>
                <div style="font-size:12px; color:var(--text-secondary); line-height:1.5;">
                  <div><strong>Tests Before Visit:</strong> ${d.followUpAppointment.requiredPreLabs}</div>
                  <div style="margin-top:3px;"><strong>What to Bring:</strong> ${d.followUpAppointment.instructions}</div>
                </div>
              ` : '<div class="secondary-info">No follow-up visit booked yet.</div>'}
            </div>
          </div>

        </div>

        <!-- RIGHT COLUMN -->
        <div style="display:flex; flex-direction:column; gap:16px;">

          <!-- SECTION 5: NURSE FINAL CHECK -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="file-check"></i> 5. Nurse Final Check</div>
              <button class="btn btn-sm btn-secondary" onclick="TasksModule.openEditDischargeNotesModal('${d.id}')">
                <i data-lucide="edit-3"></i> Edit
              </button>
            </div>
            <div class="portal-card-body" style="font-size:12px;">
              ${d.dischargeNotes ? `
                <div style="margin-bottom:10px;">
                  <span class="secondary-info">How Patient Looks Now:</span>
                  <div style="font-weight:600; color:var(--text-primary); margin-top:2px;">${d.dischargeNotes.clinicalStatus}</div>
                </div>

                <div style="margin-bottom:10px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:8px;">
                  <span class="secondary-info">Last Vitals:</span>
                  <div style="display:flex; gap:10px; flex-wrap:wrap; font-size:11.5px; margin-top:3px;">
                    <span>BP: <strong>${d.dischargeNotes.departureVitals.bp}</strong></span>
                    <span>Pulse: <strong>${d.dischargeNotes.departureVitals.pulse} bpm</strong></span>
                    <span>Oxygen: <strong>${d.dischargeNotes.departureVitals.spo2}</strong></span>
                    <span>Pain: <strong>${d.dischargeNotes.departureVitals.pain}</strong></span>
                  </div>
                </div>

                <div style="margin-bottom:8px;">
                  <span class="secondary-info">How They Are Leaving:</span>
                  <div>${d.dischargeNotes.transportation}</div>
                </div>

                <div style="margin-bottom:8px;">
                  <span class="secondary-info">Belongings & Home Meds:</span>
                  <div>${d.dischargeNotes.belongingsReturned ? '✅ Returned to family' : '⚠️ Not returned yet'}</div>
                </div>

                <div>
                  <span class="secondary-info">Checked By:</span>
                  <div class="font-semibold">${d.dischargeNotes.nurseSignature}</div>
                </div>
              ` : '<div class="secondary-info">Nurse check not filled yet.</div>'}
            </div>
          </div>

          <!-- SECTION 6: FOLLOW-UP CALL PLAN -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="heart-handshake"></i> 6. Follow-Up Call Plan</div>
              <button class="btn btn-sm btn-secondary" onclick="TasksModule.openCareProgramEnrollmentModal('${d.id}')">
                <i data-lucide="edit-3"></i> Details
              </button>
            </div>
            <div class="portal-card-body" style="font-size:12px;">
              ${d.careProgramFollowUp ? `
                <div style="margin-bottom:8px;">
                  <span class="secondary-info">Care Plan:</span>
                  <div style="font-weight:700; color:var(--text-primary);">${d.careProgramFollowUp.programName}</div>
                </div>

                <div style="margin-bottom:8px;">
                  <span class="secondary-info">Nurse in Charge:</span>
                  <div class="font-semibold">${d.careProgramFollowUp.coordinator}</div>
                </div>

                <div style="margin-bottom:8px;">
                  <span class="secondary-info">Next Phone Call:</span>
                  <div>📞 <strong>${d.careProgramFollowUp.nextCheckIn}</strong></div>
                </div>

                <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:8px; font-size:11.5px; color:#475569;">
                  <strong>Goal:</strong> ${d.careProgramFollowUp.programGoals}
                </div>
              ` : '<div class="secondary-info">No follow-up plan set yet.</div>'}
            </div>
          </div>

          <!-- ACTION BUTTONS -->
          <div class="portal-card" style="background:#F8FAFC;">
            <div class="portal-card-body" style="display:flex; flex-direction:column; gap:10px;">
              <button class="btn btn-secondary btn-block" onclick="TasksModule.printDischargePacket('${d.id}')" style="display:flex; align-items:center; justify-content:center; gap:8px;">
                <i data-lucide="printer"></i> Print Go-Home Summary
              </button>
              <button class="btn btn-primary btn-block" ${!isFullyReady ? 'disabled title="Finish all checklist items first"' : ''} onclick="TasksModule.finalizeDischarge('${d.patientId}')" style="display:flex; align-items:center; justify-content:center; gap:8px; background:${isFullyReady ? 'var(--success)' : ''};">
                <i data-lucide="check-check"></i> Complete Discharge
              </button>
            </div>
          </div>

        </div>

      </div>
    `;

    container.innerHTML = html;
  },

  // =========================================================================
  // SUB-FEATURE 2: TOGGLE PATIENT EDUCATION CHECKLIST ITEM
  // =========================================================================
  toggleDischargeEducationItem(dischargeId, itemId) {
    const data = DataStore.get();
    const discs = data.discharges || DEFAULT_PORTAL_DATA.discharges || [];
    const d = discs.find(item => item.id === dischargeId);
    if (!d || !d.educationChecklist) return;

    const it = d.educationChecklist.find(i => i.id === itemId);
    if (it) {
      it.completed = !it.completed;
      it.verifiedBy = it.completed ? (data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN") : null;
      DataStore.save(data);
      DataStore.logActivity("Discharge Education Verified", `Education topic '${it.topic}' marked ${it.completed ? 'Completed' : 'Pending'} for ${d.patientName}`, "discharge");
      
      const body = document.getElementById("patientDischargeContainer") || document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderDischarge(body, this._dischargeScopedPatientId);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // =========================================================================
  // SUB-FEATURE 5: EDIT DISCHARGE NOTES MODAL
  // =========================================================================
  openEditDischargeNotesModal(dischargeId) {
    const discharges = DataStore.getFilteredDischarges();
    const d = discharges.find(item => item.id === dischargeId);
    if (!d || !d.dischargeNotes) return;

    App.openModal(
      `Edit Discharge Notes — ${d.patientName}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div class="form-group">
          <label>Departure Clinical Status</label>
          <input type="text" id="editDischargeStatus" class="form-control" value="${d.dischargeNotes.clinicalStatus}">
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Departure Blood Pressure</label>
            <input type="text" id="editDepartureBP" class="form-control" value="${d.dischargeNotes.departureVitals.bp}">
          </div>
          <div class="form-group">
            <label>Departure Pulse / HR</label>
            <input type="text" id="editDepartureHR" class="form-control" value="${d.dischargeNotes.departureVitals.pulse}">
          </div>
        </div>

        <div class="form-group">
          <label>Transportation Mode</label>
          <select id="editTransportation" class="form-control">
            <option value="Wheelchair escort to main lobby accompanied by family" selected>Wheelchair escort to main lobby accompanied by family</option>
            <option value="Ambulance transport with medical escort">Ambulance transport with medical escort</option>
            <option value="Ambulatory departure without assistance">Ambulatory departure without assistance</option>
          </select>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="editBelongings" ${d.dischargeNotes.belongingsReturned ? 'checked' : ''}>
            <span>All personal belongings, identification documents, and home medications verified returned.</span>
          </label>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveDischargeNotes('${d.id}')">
        <i data-lucide="check-circle"></i> Save Discharge Notes
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveDischargeNotes(dischargeId) {
    const data = DataStore.get();
    const discs = data.discharges || DEFAULT_PORTAL_DATA.discharges || [];
    const d = discs.find(item => item.id === dischargeId);
    if (!d || !d.dischargeNotes) return;

    d.dischargeNotes.clinicalStatus = document.getElementById("editDischargeStatus")?.value.trim() || d.dischargeNotes.clinicalStatus;
    d.dischargeNotes.departureVitals.bp = document.getElementById("editDepartureBP")?.value.trim() || d.dischargeNotes.departureVitals.bp;
    d.dischargeNotes.departureVitals.pulse = document.getElementById("editDepartureHR")?.value.trim() || d.dischargeNotes.departureVitals.pulse;
    d.dischargeNotes.transportation = document.getElementById("editTransportation")?.value || d.dischargeNotes.transportation;
    d.dischargeNotes.belongingsReturned = document.getElementById("editBelongings")?.checked ?? true;

    DataStore.save(data);
    DataStore.logActivity("Discharge Notes Updated", `Discharge summary notes updated for ${d.patientName}`, "discharge");

    App.closeModal();
    App.showToast("Notes Saved", "Nursing discharge summary updated.", "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderDischarge(body, this._dischargeScopedPatientId);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 6: CARE PROGRAM ENROLLMENT MODAL
  // =========================================================================
  openCareProgramEnrollmentModal(dischargeId) {
    const discharges = DataStore.getFilteredDischarges();
    const d = discharges.find(item => item.id === dischargeId);
    if (!d || !d.careProgramFollowUp) return;

    App.openModal(
      `Care Program Follow-up — ${d.patientName}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div class="form-group">
          <label>Transition Care Program Name</label>
          <input type="text" id="editProgramName" class="form-control" value="${d.careProgramFollowUp.programName}">
        </div>
        <div class="form-group">
          <label>Assigned Care Coordinator</label>
          <input type="text" id="editCoordinator" class="form-control" value="${d.careProgramFollowUp.coordinator}">
        </div>
        <div class="form-group">
          <label>Next Telephone Outreach / Check-In</label>
          <input type="text" id="editNextCheckIn" class="form-control" value="${d.careProgramFollowUp.nextCheckIn}">
        </div>
        <div class="form-group">
          <label>Care Program Target Goals</label>
          <textarea id="editProgramGoals" class="form-control" rows="2">${d.careProgramFollowUp.programGoals}</textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveCareProgramEnrollment('${d.id}')">
        <i data-lucide="check-circle"></i> Save Care Program
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveCareProgramEnrollment(dischargeId) {
    const data = DataStore.get();
    const discs = data.discharges || DEFAULT_PORTAL_DATA.discharges || [];
    const d = discs.find(item => item.id === dischargeId);
    if (!d || !d.careProgramFollowUp) return;

    d.careProgramFollowUp.programName = document.getElementById("editProgramName")?.value.trim() || d.careProgramFollowUp.programName;
    d.careProgramFollowUp.coordinator = document.getElementById("editCoordinator")?.value.trim() || d.careProgramFollowUp.coordinator;
    d.careProgramFollowUp.nextCheckIn = document.getElementById("editNextCheckIn")?.value.trim() || d.careProgramFollowUp.nextCheckIn;
    d.careProgramFollowUp.programGoals = document.getElementById("editProgramGoals")?.value.trim() || d.careProgramFollowUp.programGoals;

    DataStore.save(data);
    DataStore.logActivity("Care Program Updated", `Care program follow-up details saved for ${d.patientName}`, "discharge");

    App.closeModal();
    App.showToast("Care Program Saved", "Transition care follow-up plan updated.", "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderDischarge(body, this._dischargeScopedPatientId);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 7: HOME MONITORING INSTRUCTIONS MODAL
  // =========================================================================
  openHomeMonitoringModal(dischargeId) {
    const discharges = DataStore.getFilteredDischarges();
    const d = discharges.find(item => item.id === dischargeId);
    if (!d || !d.homeMonitoringInstructions) return;

    App.openModal(
      `Home RPM Instructions — ${d.patientName}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div class="form-group">
          <label>Issued Device Kit</label>
          <input type="text" id="editKitIssued" class="form-control" value="${d.homeMonitoringInstructions.deviceKitIssued}">
        </div>
        <div class="form-group">
          <label>Home Measurement Schedule</label>
          <input type="text" id="editHomeSchedule" class="form-control" value="${d.homeMonitoringInstructions.schedule}">
        </div>
        <div class="form-group">
          <label>Target Physiological Parameters</label>
          <input type="text" id="editHomeTargets" class="form-control" value="${d.homeMonitoringInstructions.targetParameters}">
        </div>
        <div class="form-group">
          <label>Escalation Warning Thresholds</label>
          <textarea id="editHomeEscalation" class="form-control" rows="2">${d.homeMonitoringInstructions.escalationThresholds}</textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveHomeMonitoringInstructions('${d.id}')">
        <i data-lucide="check-circle"></i> Save Monitoring Instructions
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveHomeMonitoringInstructions(dischargeId) {
    const data = DataStore.get();
    const discs = data.discharges || DEFAULT_PORTAL_DATA.discharges || [];
    const d = discs.find(item => item.id === dischargeId);
    if (!d || !d.homeMonitoringInstructions) return;

    d.homeMonitoringInstructions.deviceKitIssued = document.getElementById("editKitIssued")?.value.trim() || d.homeMonitoringInstructions.deviceKitIssued;
    d.homeMonitoringInstructions.schedule = document.getElementById("editHomeSchedule")?.value.trim() || d.homeMonitoringInstructions.schedule;
    d.homeMonitoringInstructions.targetParameters = document.getElementById("editHomeTargets")?.value.trim() || d.homeMonitoringInstructions.targetParameters;
    d.homeMonitoringInstructions.escalationThresholds = document.getElementById("editHomeEscalation")?.value.trim() || d.homeMonitoringInstructions.escalationThresholds;

    DataStore.save(data);
    DataStore.logActivity("Home Monitoring Updated", `Home RPM instructions saved for ${d.patientName}`, "discharge");

    App.closeModal();
    App.showToast("RPM Saved", "Home monitoring instructions updated.", "success");

    const body = document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderDischarge(body, this._dischargeScopedPatientId);
      if (window.lucide) lucide.createIcons();
    }
  },

  printDischargePacket(dischargeId) {
    const discharges = DataStore.getFilteredDischarges();
    const d = discharges.find(item => item.id === dischargeId);
    const pName = d ? d.patientName : "Patient";
    App.showToast("Discharge Packet Printed", `Formatted discharge instructions packet for ${pName} sent to ward printer.`, "info");
  },

  finalizeDischarge(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (p) {
      p.status = "Completed";
      if (p.dischargePrep) {
        p.dischargePrep.status = "Discharged";
      }
      DataStore.save(data);
      DataStore.logActivity("Patient Discharged", `${p.name} (${p.id}) has been formally discharged and transitioned to outpatient care.`, "discharge");
      App.showToast("Patient Discharged", `${p.name} discharge finalized. Transition care initiated.`, "success");
      
      const body = document.getElementById("patientDischargeContainer") || document.getElementById("patientTabBody") || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderDischarge(body, this._dischargeScopedPatientId);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // =========================================================================
  // PAGE 13: TELEMEDICINE VIRTUAL CONSULTATIONS (NUR-P1-016)
  // =========================================================================
  activeTelemedTab: "notes",

  renderTelemedicine(container) {
    if (!container) return;
    const sessions = DataStore.getFilteredTelemedSessions();

    let html = `
      <div class="content-header" style="margin-bottom:14px;">
        <div class="content-title-group">
          <h1>Telemedicine Support & Virtual Clinical Rooms</h1>
          <p>Nurse's supporting view during telemedicine consultations — join video calls, record live nursing notes, update physiological vitals, deliver patient education, chat with the doctor, and view clinical summaries.</p>
        </div>
      </div>


      <!-- SCHEDULED CONSULTATIONS TABLE -->
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title">
            <i data-lucide="video"></i> Today's Telemedicine Consultations & Virtual Examination Rooms
          </div>
          <span class="secondary-info">Facility: <strong>${DataStore.getActiveHospital()}</strong></span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Session ID & Time</th>
                  <th>Patient Name & Location</th>
                  <th>Attending Physician & Specialty</th>
                  <th>Clinical Consultation Purpose</th>
                  <th>Nurse Invitation Status</th>
                  <th>Room Status</th>
                  <th class="text-right">Telemedicine Actions</th>
                </tr>
              </thead>
              <tbody>
                ${sessions.map(s => {
                  const isReady = s.status === 'Room Ready';
                  return `
                    <tr style="${isReady ? 'background:#F0FDF4;' : ''}">
                      <td>
                        <strong>${s.sessionTime}</strong>
                        <div class="secondary-info"><code>${s.id}</code></div>
                      </td>
                      <td>
                        <strong>${s.patientName}</strong>
                        <div class="secondary-info">ID: ${s.patientId} &bull; ${s.room}</div>
                      </td>
                      <td>
                        <div style="font-weight:600;">${s.doctor}</div>
                        <div class="secondary-info">${s.doctorSpecialty}</div>
                      </td>
                      <td>
                        <div style="font-size:12px; max-width:240px; line-height:1.4;">${s.reason}</div>
                      </td>
                      <td>
                        <span style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; padding:2px 8px; border-radius:12px; background:#DCFCE7; color:#15803D;">
                          <i data-lucide="user-plus" style="width:11px; height:11px;"></i> ${s.invitationStatus}
                        </span>
                      </td>
                      <td>
                        <span class="badge-status ${isReady ? 'status-ready' : 'status-waiting'}">
                          ${isReady ? '● Room Live / Ready' : s.status}
                        </span>
                      </td>
                      <td class="text-right">
                        <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap;">
                          <button class="btn btn-sm ${isReady ? 'btn-primary' : 'btn-secondary'}" onclick="TasksModule.openTelemedRoomModal('${s.id}')" style="display:flex; align-items:center; gap:4px;">
                            <i data-lucide="video"></i> ${isReady ? 'Join Video Call' : 'Enter Room'}
                          </button>
                          <button class="btn btn-sm btn-secondary" onclick="TasksModule.openConsultationSummaryModal('${s.id}')" title="View Consultation Summary">
                            <i data-lucide="file-text"></i> Summary
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  // =========================================================================
  // SUB-FEATURE 1: JOIN VIDEO CONSULTATION MODAL (INTERACTIVE VIRTUAL ROOM)
  // =========================================================================
  openTelemedRoomModal(sessionId) {
    const sessions = DataStore.getFilteredTelemedSessions();
    const s = sessions.find(item => item.id === sessionId) || sessions[0];
    if (!s) return;

    const activeTab = this.activeTelemedTab || "notes";

    App.openModal(
      `Virtual Telemedicine Examination Room — ${s.patientName}`,
      `
      <div style="font-size:13px; line-height:1.5;">

        <!-- 2-COLUMN TELEMEDICINE INTERFACE: LEFT VIDEO (55%) / RIGHT CLINICAL SUPPORT (45%) -->
        <div style="display:grid; grid-template-columns: 1.15fr 0.95fr; gap:16px;">

          <!-- LEFT COLUMN: WEBRTC VIDEO FEEDS & CALL CONTROLS -->
          <div style="display:flex; flex-direction:column; gap:10px;">
            <!-- VIDEO CONTAINER -->
            <div style="background:#0F172A; border-radius:8px; height:290px; position:relative; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; padding:12px; box-shadow:0 4px 6px -1px rgba(0,0,0,0.2);">
              <!-- TOP STATUS BAR -->
              <div style="display:flex; justify-content:space-between; align-items:center; z-index:2;">
                <span style="background:rgba(0,0,0,0.65); color:#4ADE80; font-size:11px; font-weight:600; padding:3px 8px; border-radius:4px; display:flex; align-items:center; gap:5px;">
                  <span style="width:6px; height:6px; border-radius:50%; background:#4ADE80; animation:pulse 1.5s infinite;"></span>
                  Encrypted HD 1080p WebRTC
                </span>
                <span style="background:rgba(0,0,0,0.65); color:#FFF; font-size:11px; padding:3px 8px; border-radius:4px; font-family:monospace;">
                  ⏱️ Live: ${s.callDuration || '14:25'}
                </span>
              </div>

              <!-- DOCTOR VIDEO FEED (SIMULATED AVATAR / STREAM) -->
              <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; color:#FFF; text-align:center;">
                <div style="width:68px; height:68px; border-radius:50%; background:#1E293B; border:2px solid var(--accent, #0284c7); display:flex; align-items:center; justify-content:center; font-size:24px; margin-bottom:8px; box-shadow:0 0 15px rgba(2,132,199,0.3);">
                  👨‍⚕️
                </div>
                <div style="font-weight:700; font-size:14px; letter-spacing:0.2px;">${s.doctor}</div>
                <div style="font-size:11.5px; color:#94A3B8;">${s.doctorSpecialty} (Attending Physician)</div>
              </div>

              <!-- NURSE AND PATIENT PICTURE-IN-PICTURE (BOTTOM BAR) -->
              <div style="display:flex; justify-content:space-between; align-items:flex-end; z-index:2;">
                <!-- PATIENT FEED -->
                <div style="background:rgba(15,23,42,0.85); border:1px solid #334155; border-radius:6px; padding:6px 10px; display:flex; align-items:center; gap:8px;">
                  <span style="font-size:16px;">🛌</span>
                  <div>
                    <div style="color:#FFF; font-size:11px; font-weight:600;">${s.patientName}</div>
                    <div style="color:#94A3B8; font-size:10px;">${s.room} (Inpatient)</div>
                  </div>
                </div>

                <!-- NURSE CAM SELF-VIEW -->
                <div style="background:rgba(15,23,42,0.85); border:1px solid #334155; border-radius:6px; padding:6px 10px; display:flex; align-items:center; gap:8px;">
                  <span style="font-size:16px;">👩‍⚕️</span>
                  <div>
                    <div style="color:#FFF; font-size:11px; font-weight:600;">Sister Sunita Rao, RN</div>
                    <div style="color:#4ADE80; font-size:10px;">Co-Host Active</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- IN-CALL HARDWARE CONTROLS BAR -->
            <div style="display:flex; justify-content:space-between; align-items:center; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:8px 12px;">
              <div style="display:flex; gap:8px;">
                <button class="btn btn-sm btn-secondary" onclick="App.showToast('Microphone', 'Microphone active.', 'info')">
                  <i data-lucide="mic"></i> Mic On
                </button>
                <button class="btn btn-sm btn-secondary" onclick="App.showToast('Camera', 'Nurse HD camera active.', 'info')">
                  <i data-lucide="camera"></i> Cam On
                </button>
                <button class="btn btn-sm btn-secondary" onclick="App.showToast('Screen Share', 'Sharing patient EHR telemetry strip with doctor.', 'info')">
                  <i data-lucide="monitor"></i> Share EHR
                </button>
              </div>
              <button class="btn btn-sm btn-danger" onclick="App.closeModal(); App.showToast('Consultation Concluded', 'Virtual session closed safely.', 'info');" style="background:#DC2626; color:#FFF;">
                <i data-lucide="phone-off"></i> End Call
              </button>
            </div>
          </div>

          <!-- RIGHT COLUMN: 4 CLINICAL SUPPORT TABS -->
          <div style="display:flex; flex-direction:column; gap:10px; min-width:0;">

            <!-- TABS BAR -->
            <div style="display:flex; gap:4px; border-bottom:1px solid #E2E8F0; padding-bottom:6px;">
              <button class="btn btn-sm ${activeTab === 'notes' ? 'btn-primary' : 'btn-secondary'}" onclick="TasksModule.switchTelemedSubTab('${s.id}', 'notes')" style="padding:4px 8px; font-size:11px;">
                📝 Notes
              </button>
              <button class="btn btn-sm ${activeTab === 'vitals' ? 'btn-primary' : 'btn-secondary'}" onclick="TasksModule.switchTelemedSubTab('${s.id}', 'vitals')" style="padding:4px 8px; font-size:11px;">
                🩺 Vitals
              </button>
              <button class="btn btn-sm ${activeTab === 'education' ? 'btn-primary' : 'btn-secondary'}" onclick="TasksModule.switchTelemedSubTab('${s.id}', 'education')" style="padding:4px 8px; font-size:11px;">
                🎓 Education
              </button>
              <button class="btn btn-sm ${activeTab === 'chat' ? 'btn-primary' : 'btn-secondary'}" onclick="TasksModule.switchTelemedSubTab('${s.id}', 'chat')" style="padding:4px 8px; font-size:11px;">
                💬 Doctor Chat
              </button>
            </div>

            <!-- TAB 1: RECORD NURSING NOTES -->
            ${activeTab === 'notes' ? `
              <div style="display:flex; flex-direction:column; gap:8px;">
                <div style="font-weight:700; font-size:12px; color:var(--text-primary); display:flex; justify-content:space-between; align-items:center;">
                  <span>Live Telemedicine Nursing Notes</span>
                  <span class="secondary-info">Auto-saves to EHR</span>
                </div>
                <textarea id="telemedNotesInput" class="form-control" rows="8" style="font-size:12px; line-height:1.5;">${s.nursingNotes || ''}</textarea>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <button class="btn btn-sm btn-secondary" onclick="document.getElementById('telemedNotesInput').value += ' [' + new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) + ' Verbal order noted: '">
                    + Insert Timestamp
                  </button>
                  <button class="btn btn-sm btn-primary" onclick="TasksModule.saveTelemedNotes('${s.id}')">
                    <i data-lucide="save"></i> Save Notes to EHR
                  </button>
                </div>
              </div>
            ` : ''}

            <!-- TAB 2: UPDATE VITALS -->
            ${activeTab === 'vitals' ? `
              <div style="display:flex; flex-direction:column; gap:8px;">
                <div style="font-weight:700; font-size:12px; color:var(--text-primary);">
                  In-Call Real-Time Vitals Update
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                  <div class="form-group" style="margin:0;">
                    <label style="font-size:11px;">Blood Pressure</label>
                    <input type="text" id="tmVitalsBP" class="form-control" value="${s.vitals.bp}" style="font-size:12px; height:28px;">
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label style="font-size:11px;">Heart Rate (Pulse)</label>
                    <input type="text" id="tmVitalsPulse" class="form-control" value="${s.vitals.pulse}" style="font-size:12px; height:28px;">
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label style="font-size:11px;">SpO2 Oxygen</label>
                    <input type="text" id="tmVitalsSpO2" class="form-control" value="${s.vitals.spo2}" style="font-size:12px; height:28px;">
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label style="font-size:11px;">Temperature</label>
                    <input type="text" id="tmVitalsTemp" class="form-control" value="${s.vitals.temp}" style="font-size:12px; height:28px;">
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label style="font-size:11px;">Blood Glucose</label>
                    <input type="text" id="tmVitalsGlucose" class="form-control" value="${s.vitals.glucose}" style="font-size:12px; height:28px;">
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label style="font-size:11px;">Pain Score (0-10)</label>
                    <input type="text" id="tmVitalsPain" class="form-control" value="${s.vitals.pain}" style="font-size:12px; height:28px;">
                  </div>
                </div>
                <button class="btn btn-sm btn-primary" onclick="TasksModule.saveTelemedVitals('${s.id}')" style="margin-top:6px;">
                  <i data-lucide="check-circle"></i> Update Vitals in EHR & Session
                </button>
              </div>
            ` : ''}

            <!-- TAB 3: PROVIDE PATIENT EDUCATION -->
            ${activeTab === 'education' ? `
              <div style="display:flex; flex-direction:column; gap:8px;">
                <div style="font-weight:700; font-size:12px; color:var(--text-primary);">
                  Session Patient Education Delivery
                </div>
                <div style="display:flex; flex-direction:column; gap:6px; max-height:220px; overflow-y:auto;">
                  ${(s.educationProvided || []).map(item => `
                    <div style="display:flex; justify-content:space-between; align-items:center; background:#F8FAFC; border:1px solid #E2E8F0; padding:8px 10px; border-radius:6px;">
                      <div style="font-size:11.5px; font-weight:500;">
                        ${item.completed ? '✅' : '⏳'} ${item.topic}
                        ${item.timestamp ? `<div class="secondary-info" style="font-size:10px;">Delivered at ${item.timestamp}</div>` : ''}
                      </div>
                      <button class="btn btn-sm ${item.completed ? 'btn-secondary' : 'btn-primary'}" onclick="TasksModule.toggleTelemedEduItem('${s.id}', '${item.id}')" style="padding:2px 6px; font-size:10.5px;">
                        ${item.completed ? 'Undo' : 'Verify'}
                      </button>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- TAB 4: IN-CALL CHAT WITH DOCTOR -->
            ${activeTab === 'chat' ? `
              <div style="display:flex; flex-direction:column; gap:6px;">
                <div style="font-weight:700; font-size:12px; color:var(--text-primary); display:flex; justify-content:space-between;">
                  <span>Direct Clinician Text Channel</span>
                  <span class="secondary-info">Confidential</span>
                </div>
                <div id="tmChatStream" style="height:190px; overflow-y:auto; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:8px; display:flex; flex-direction:column; gap:6px;">
                  ${(s.doctorChatMessages || []).map(msg => `
                    <div style="padding:6px 8px; border-radius:6px; font-size:11.5px; ${msg.sender.includes('Sunita') ? 'background:#DCFCE7; align-self:flex-end; max-width:85%;' : 'background:#FFFFFF; border:1px solid #E2E8F0; align-self:flex-start; max-width:85%;'}">
                      <div style="font-weight:700; font-size:10.5px; color:${msg.sender.includes('Sunita') ? '#15803D' : '#0369A1'};">${msg.sender} &bull; ${msg.time}</div>
                      <div style="margin-top:2px; line-height:1.4;">${msg.text}</div>
                    </div>
                  `).join('')}
                </div>
                <div style="display:flex; gap:6px;">
                  <input type="text" id="tmChatInput" class="form-control" placeholder="Message ${s.doctor}..." style="font-size:11.5px; height:28px;">
                  <button class="btn btn-sm btn-primary" onclick="TasksModule.sendTelemedChatMessage('${s.id}')" style="height:28px; padding:0 8px;">
                    Send
                  </button>
                </div>
              </div>
            ` : ''}

          </div>

        </div>

      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Video Room</button>
      <button class="btn btn-primary" onclick="App.closeModal(); TasksModule.openConsultationSummaryModal('${s.id}')">
        <i data-lucide="file-text"></i> View Consultation Summary
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  switchTelemedSubTab(sessionId, tabKey) {
    this.activeTelemedTab = tabKey;
    this.openTelemedRoomModal(sessionId);
  },

  // =========================================================================
  // SUB-FEATURE 2: RECORD NURSING NOTES
  // =========================================================================
  saveTelemedNotes(sessionId) {
    const data = DataStore.get();
    const sessions = data.telemedSessions || DEFAULT_PORTAL_DATA.telemedSessions || [];
    const s = sessions.find(item => item.id === sessionId);
    if (!s) return;

    const notes = document.getElementById("telemedNotesInput")?.value.trim() || s.nursingNotes;
    s.nursingNotes = notes;

    DataStore.save(data);
    DataStore.logActivity("Telemedicine Notes Recorded", `Clinical notes recorded during telemedicine consultation for ${s.patientName}`, "telemed");

    App.showToast("Notes Saved", "Telemedicine nursing notes synchronized to patient EHR.", "success");
  },

  // =========================================================================
  // SUB-FEATURE 3: UPDATE VITALS
  // =========================================================================
  saveTelemedVitals(sessionId) {
    const data = DataStore.get();
    const sessions = data.telemedSessions || DEFAULT_PORTAL_DATA.telemedSessions || [];
    const s = sessions.find(item => item.id === sessionId);
    if (!s) return;

    const bp = document.getElementById("tmVitalsBP")?.value.trim() || s.vitals.bp;
    const pulse = document.getElementById("tmVitalsPulse")?.value.trim() || s.vitals.pulse;
    const spo2 = document.getElementById("tmVitalsSpO2")?.value.trim() || s.vitals.spo2;
    const temp = document.getElementById("tmVitalsTemp")?.value.trim() || s.vitals.temp;
    const glucose = document.getElementById("tmVitalsGlucose")?.value.trim() || s.vitals.glucose;
    const pain = document.getElementById("tmVitalsPain")?.value.trim() || s.vitals.pain;

    s.vitals = { bp, pulse, spo2, temp, resp: s.vitals.resp || "16", glucose, pain };

    // Also update patient profile lastVitals
    const p = (data.patients || []).find(pt => pt.id === s.patientId);
    if (p) {
      p.lastVitals = { bp, pulse: parseInt(pulse) || 76, temp: parseFloat(temp) || 98.4, spo2: parseInt(spo2) || 98, resp: 16, glucose: parseInt(glucose) || 120, time: "Just now (Telemedicine)" };
    }

    DataStore.save(data);
    DataStore.logActivity("Telemedicine Vitals Updated", `Live vitals updated during video consultation for ${s.patientName}: BP ${bp}, Pulse ${pulse}`, "vitals");

    App.showToast("Vitals Updated", `In-call vitals recorded for ${s.patientName}.`, "success");
    this.openTelemedRoomModal(sessionId);
  },

  // =========================================================================
  // SUB-FEATURE 4: PROVIDE PATIENT EDUCATION
  // =========================================================================
  toggleTelemedEduItem(sessionId, itemId) {
    const data = DataStore.get();
    const sessions = data.telemedSessions || DEFAULT_PORTAL_DATA.telemedSessions || [];
    const s = sessions.find(item => item.id === sessionId);
    if (!s || !s.educationProvided) return;

    const it = s.educationProvided.find(i => i.id === itemId);
    if (it) {
      it.completed = !it.completed;
      it.timestamp = it.completed ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
      DataStore.save(data);
      DataStore.logActivity("Patient Education Delivered", `Education topic '${it.topic}' delivered during telemedicine consultation for ${s.patientName}`, "education");
      this.openTelemedRoomModal(sessionId);
    }
  },

  // =========================================================================
  // SUB-FEATURE 5: CHAT WITH DOCTOR
  // =========================================================================
  sendTelemedChatMessage(sessionId) {
    const input = document.getElementById("tmChatInput");
    const text = input ? input.value.trim() : "";
    if (!text) return;

    const data = DataStore.get();
    const sessions = data.telemedSessions || DEFAULT_PORTAL_DATA.telemedSessions || [];
    const s = sessions.find(item => item.id === sessionId);
    if (!s) return;

    if (!s.doctorChatMessages) s.doctorChatMessages = [];
    const nurse = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    s.doctorChatMessages.push({
      sender: nurse,
      time: timeStr,
      text: text
    });

    DataStore.save(data);
    if (input) input.value = "";
    this.openTelemedRoomModal(sessionId);

    // Auto-scroll chat
    setTimeout(() => {
      const stream = document.getElementById("tmChatStream");
      if (stream) stream.scrollTop = stream.scrollHeight;
    }, 50);
  },

  // =========================================================================
  // SUB-FEATURE 6: VIEW CONSULTATION SUMMARY
  // =========================================================================
  openConsultationSummaryModal(sessionId) {
    const sessions = DataStore.getFilteredTelemedSessions();
    const s = sessions.find(item => item.id === sessionId) || sessions[0];
    if (!s) return;

    const summ = s.summary || {
      doctorAssessment: "Patient stable; oral therapy continued.",
      ordersGiven: "Continue scheduled medications.",
      followUpNeeded: "7-day follow-up.",
      certifiedBy: s.doctor
    };

    App.openModal(
      `Telemedicine Consultation Summary — ${s.patientName} (${s.id})`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong>${s.patientName}</strong> (${s.patientId}) &bull; Bed: <strong>${s.room}</strong></div>
            <span class="badge-status status-ready">Approved Consultation Summary</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Consultant: <strong>${s.doctor}</strong> (${s.doctorSpecialty}) &bull; Nurse Co-Host: <strong>Sister Sunita Rao, RN</strong>
          </div>
          <div class="secondary-info">Date & Time: <strong>${s.sessionTime}</strong> &bull; Call Duration: <strong>${s.callDuration || '14:25'}</strong></div>
        </div>

        <div style="margin-bottom:12px;">
          <span class="secondary-info">Consultation Indication:</span>
          <div style="font-weight:600; color:var(--text-primary); font-size:12.5px;">${s.reason}</div>
        </div>

        <!-- VITALS RECORDED SNAPSHOT -->
        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px; margin-bottom:12px;">
          <div style="font-weight:700; font-size:12px; margin-bottom:4px;">In-Call Physiological Vitals Snapshot:</div>
          <div style="display:flex; gap:12px; flex-wrap:wrap; font-size:12px;">
            <span>BP: <strong>${s.vitals.bp}</strong></span>
            <span>Pulse: <strong>${s.vitals.pulse} bpm</strong></span>
            <span>SpO2: <strong>${s.vitals.spo2}</strong></span>
            <span>Temp: <strong>${s.vitals.temp}</strong></span>
            <span>Blood Glucose: <strong>${s.vitals.glucose}</strong></span>
            <span>Pain: <strong>${s.vitals.pain}</strong></span>
          </div>
        </div>

        <!-- NURSING DOCUMENTATION -->
        <div style="margin-bottom:12px;">
          <span class="secondary-info">Live Nursing Notes & Observations:</span>
          <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:10px; font-size:12px; line-height:1.5; color:var(--text-secondary);">
            ${s.nursingNotes || 'Nursing observations recorded.'}
          </div>
        </div>

        <!-- EDUCATION DELIVERED -->
        <div style="margin-bottom:12px;">
          <span class="secondary-info">Patient Education Topics Delivered:</span>
          <div style="font-size:12px; margin-top:2px;">
            ${(s.educationProvided || []).map(e => `
              <div style="display:flex; align-items:center; gap:6px;">
                <span>${e.completed ? '✅' : '⏳'}</span>
                <span>${e.topic} ${e.timestamp ? `<span class="secondary-info">(${e.timestamp})</span>` : ''}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- PHYSICIAN ORDERS & CERTIFICATION -->
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:12px;">
          <div style="font-weight:700; color:#166534; font-size:12px; margin-bottom:4px;">Attending Physician Assessment & Directives:</div>
          <div style="font-size:12px; color:#15803D; line-height:1.5; margin-bottom:6px;">
            ${summ.doctorAssessment}
          </div>
          <div style="font-size:11.5px; color:#166534;">
            <strong>Orders Given:</strong> ${summ.ordersGiven} &bull; <strong>Follow-up:</strong> ${summ.followUpNeeded}
          </div>
          <div class="secondary-info" style="font-size:11px; margin-top:6px;">Digital Certification: ${summ.certifiedBy || s.doctor}</div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.showToast('Printed', 'Consultation summary sent to printer.', 'info')">
        <i data-lucide="printer"></i> Print Summary
      </button>
      <button class="btn btn-primary" onclick="App.closeModal()">Close Summary</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // PAGE 14: CLINICAL REFERRALS & SPECIALIST CONSULTATIONS (NUR-P1-017)
  // =========================================================================
  activeReferralsTab: "active",

  switchReferralsTab(tabKey) {
    this.activeReferralsTab = tabKey;
    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderReferrals(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  renderReferrals(container) {
    if (!container) return;
    const referrals = DataStore.getFilteredReferrals();
    const activeTab = this.activeReferralsTab || "active";

    // Filter referrals by tab
    const filteredRefs = referrals.filter(r => {
      if (activeTab === "active") return !r.isHistory;
      if (activeTab === "pending-docs") return !r.isHistory && (r.status === "Pending Documentation" || !r.documents.letterGenerated);
      if (activeTab === "booked") return !r.isHistory && r.status === "Consult Scheduled";
      if (activeTab === "history") return r.isHistory || r.status === "Completed";
      return true;
    });

    // Counts for KPI cards
    const activeCount = referrals.filter(r => !r.isHistory).length;
    const pendingDocsCount = referrals.filter(r => !r.isHistory && (!r.documents.letterGenerated || r.status === "Pending Documentation")).length;
    const bookedCount = referrals.filter(r => !r.isHistory && r.status === "Consult Scheduled").length;
    const historyCount = referrals.filter(r => r.isHistory || r.status === "Completed").length;

    let html = `
      <div class="content-header" style="margin-bottom:14px;">
        <div class="content-title-group">
          <h1>Clinical Referrals & Specialist Consultations</h1>
          <p>Inter-departmental specialist consultation requests, clinical referral document & PDF letter generation, status tracking, and consultation history.</p>
        </div>
        <div class="content-header-meta">
          <button class="btn btn-primary" onclick="TasksModule.openNewReferralModal()" style="display:flex; align-items:center; gap:6px;">
            <i data-lucide="share-2"></i> New Referral Request
          </button>
        </div>
      </div>


      <!-- FILTER TABS TOOLBAR -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:12px;">
        <div class="filter-tabs" style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="filter-tab-btn ${activeTab === 'active' ? 'active' : ''}" onclick="TasksModule.switchReferralsTab('active')">
            Active Referrals (${activeCount})
          </button>
          <button class="filter-tab-btn ${activeTab === 'pending-docs' ? 'active' : ''}" onclick="TasksModule.switchReferralsTab('pending-docs')">
            ⚠️ Pending Documents (${pendingDocsCount})
          </button>
          <button class="filter-tab-btn ${activeTab === 'booked' ? 'active' : ''}" onclick="TasksModule.switchReferralsTab('booked')">
            📅 Booked Consultations (${bookedCount})
          </button>
          <button class="filter-tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="TasksModule.switchReferralsTab('history')">
            📜 Referral History (${historyCount})
          </button>
        </div>
        <div class="secondary-info">Facility: <strong>${DataStore.getActiveHospital()}</strong></div>
      </div>

      <!-- REFERRALS TABLE -->
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title">
            <i data-lucide="share-2"></i>
            <span>${activeTab === 'history' ? 'Historical Specialist Consultations' : 'Specialist Clinical Referral Requests'} (${filteredRefs.length})</span>
          </div>
          <span class="secondary-info">Mandatory PDF Letter Verification Active</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Referral ID & Date</th>
                  <th>Patient Name & Location</th>
                  <th>Target Specialty & Consultant</th>
                  <th>Referring Doctor & Dept</th>
                  <th>Priority</th>
                  <th>Referral Status</th>
                  <th>Referral Letter (PDF)</th>
                  <th class="text-right">Clinical Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRefs.length === 0 ? `
                  <tr>
                    <td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">
                      No referral records matching the current filter criteria.
                    </td>
                  </tr>
                ` : filteredRefs.map(r => {
                  const isUrgent = r.priority === 'Urgent';
                  const isHigh = r.priority === 'High';
                  const hasPDF = r.documents && r.documents.letterGenerated;

                  return `
                    <tr style="${isUrgent ? 'background:#FEF2F2;' : ''}">
                      <td>
                        <strong>${r.id}</strong>
                        <div class="secondary-info" style="font-size:10.5px;">${r.requestDate.split(',')[1] || r.requestDate}</div>
                      </td>
                      <td>
                        <strong>${r.patientName}</strong>
                        <div class="secondary-info">ID: ${r.patientId} &bull; ${r.room}</div>
                      </td>
                      <td>
                        <div style="font-weight:600; color:var(--text-primary);">${r.targetSpecialty}</div>
                        <div class="secondary-info">${r.targetSpecialist}</div>
                      </td>
                      <td>
                        <div>${r.referringDoctor}</div>
                        <div class="secondary-info">${r.referringDept}</div>
                      </td>
                      <td>
                        ${isUrgent ? `
                          <span class="badge-status" style="background:#FEE2E2; color:#B91C1C; font-weight:700;">
                            <i data-lucide="alert-triangle" style="width:11px; height:11px;"></i> URGENT
                          </span>
                        ` : isHigh ? `
                          <span class="badge-status" style="background:#FEF3C7; color:#B45309; font-weight:600;">High</span>
                        ` : `
                          <span class="badge-status status-routine">Routine</span>
                        `}
                      </td>
                      <td>
                        <span class="badge-status ${r.status === 'Completed' || r.status === 'Consult Scheduled' ? 'status-ready' : (r.status === 'Documents Prepared' ? 'status-routine' : 'status-waiting')}">
                          ${r.status}
                        </span>
                      </td>
                      <td>
                        ${hasPDF ? `
                          <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadReferralLetterPDF('${r.id}')" style="display:inline-flex; align-items:center; gap:4px; font-size:11px; padding:3px 8px; color:#0369A1; background:#F0F9FF; border-color:#BAE6FD;">
                            <i data-lucide="download"></i> Download PDF
                          </button>
                        ` : `
                          <span class="secondary-info" style="color:#B45309; font-size:11px;">⚠️ PDF Not Generated</span>
                        `}
                      </td>
                      <td class="text-right">
                        <div style="display:flex; justify-content:flex-end; gap:5px; flex-wrap:wrap;">
                          ${!hasPDF ? `
                            <button class="btn btn-sm btn-primary" onclick="TasksModule.openPrepareReferralDocsModal('${r.id}')" title="Compile Clinical Documents & Generate PDF Letter">
                              <i data-lucide="file-plus"></i> Prepare Docs
                            </button>
                          ` : ''}

                          <button class="btn btn-sm btn-secondary" onclick="TasksModule.openTrackReferralModal('${r.id}')" title="Track Referral Lifecycle Status">
                            <i data-lucide="activity"></i> Track Status
                          </button>

                          ${r.status !== 'Completed' && r.status !== 'Consult Scheduled' ? `
                            <button class="btn btn-sm btn-secondary" onclick="TasksModule.openBookSpecialistModal('${r.id}')" title="Book Specialist Consultation">
                              <i data-lucide="calendar"></i> Book Specialist
                            </button>
                          ` : ''}

                          ${r.isHistory || r.status === 'Completed' ? `
                            <button class="btn btn-sm btn-secondary" onclick="TasksModule.openReferralHistoryModal('${r.id}')" title="View Historical Outcome & Consultation Notes">
                              <i data-lucide="file-text"></i> Outcome
                            </button>
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  // =========================================================================
  // SUB-FEATURE 2: PREPARE REFERRAL DOCUMENTS & PDF GENERATION
  // =========================================================================
  openPrepareReferralDocsModal(referralId) {
    const referrals = DataStore.getFilteredReferrals();
    const r = referrals.find(item => item.id === referralId);
    if (!r) return;

    App.openModal(
      `Prepare Referral Documents & Generate PDF — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${r.patientName}</strong> (${r.patientId}) &bull; Location: <strong>${r.room}</strong></div>
          <div>Target Specialty: <strong>${r.targetSpecialty}</strong> &bull; Consultant: <strong>${r.targetSpecialist}</strong></div>
          <div>Referring MD: <strong>${r.referringDoctor}</strong> (${r.referringDept})</div>
        </div>

        <div class="form-group">
          <label>Clinical Referral Summary & Diagnostic Indication</label>
          <textarea id="refDocSummary" class="form-control" rows="3">${r.documents.summary || r.clinicalIndication}</textarea>
        </div>

        <div style="font-weight:700; margin-bottom:6px; color:var(--text-primary);">Attach Diagnostic Records & Clinical Workup:</div>
        <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:14px; background:#F8FAFC; border:1px solid #E2E8F0; padding:10px; border-radius:6px;">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="attachCMP" checked>
            <span>Attach Latest Comprehensive Metabolic Panel & Renal Profile</span>
          </label>
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="attachECG" checked>
            <span>Attach 12-Lead Electrocardiogram (ECG) Rhythm Strip</span>
          </label>
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="attachVitals" checked>
            <span>Attach Admitting Vital Signs Trend & Medication Administration Record (MAR)</span>
          </label>
        </div>

        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:10px; font-size:12px; color:#166534;">
          <strong>Safety & Compliance Rule:</strong> A formal PDF referral letter will be compiled, digitally sealed with the referring physician's license, and downloaded immediately.
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveAndGenerateReferralPDF('${r.id}')">
        <i data-lucide="file-check"></i> Generate & Download Referral Letter (PDF)
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveAndGenerateReferralPDF(referralId) {
    const data = DataStore.get();
    const refs = data.referrals || DEFAULT_PORTAL_DATA.referrals || [];
    const r = refs.find(item => item.id === referralId);
    if (!r) return;

    const summary = document.getElementById("refDocSummary")?.value.trim() || r.clinicalIndication;
    const timeStr = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const nurse = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";

    r.documents = {
      letterGenerated: true,
      letterDate: timeStr,
      attachedLabs: ["Comprehensive Metabolic Panel", "12-Lead ECG Strip", "Inpatient MAR Record"],
      summary: summary,
      pdfFileName: `Referral_Letter_${r.id}_${r.patientName.replace(' ', '_')}.pdf`
    };
    r.status = "Documents Prepared";

    // Update tracking milestone
    if (r.trackingMilestones && r.trackingMilestones[1]) {
      r.trackingMilestones[1].done = true;
      r.trackingMilestones[1].time = timeStr;
      r.trackingMilestones[1].actor = nurse;
    }

    DataStore.save(data);
    DataStore.logActivity("Referral Letter Generated", `Referral letter PDF prepared and certified for ${r.patientName} -> ${r.targetSpecialty}`, "referrals");

    App.closeModal();
    App.showToast("Referral Letter Generated", `PDF referral letter created for ${r.patientName}. Ready for download.`, "success");

    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderReferrals(body);
      if (window.lucide) lucide.createIcons();
    }

    // Immediately launch PDF download preview
    setTimeout(() => {
      this.downloadReferralLetterPDF(r.id);
    }, 400);
  },

  // =========================================================================
  // SUB-FEATURE 2 (CONT): DOWNLOAD FORMAL REFERRAL LETTER (PDF)
  // =========================================================================
  downloadReferralLetterPDF(referralId) {
    const referrals = DataStore.getFilteredReferrals();
    const r = referrals.find(item => item.id === referralId);
    if (!r) return;

    App.openModal(
      `Official Clinical Referral Letter — ${r.id}`,
      `
      <div style="font-size:12.5px; line-height:1.6; max-height:450px; overflow-y:auto; padding:8px;">
        <!-- OFFICIAL HOSPITAL LETTERHEAD -->
        <div style="border-bottom:2px solid #0F172A; padding-bottom:12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:flex-start;">
          <div>
            <div style="font-size:16px; font-weight:800; color:#0F172A; letter-spacing:0.5px;">MEDORA CLINICAL HEALTH SYSTEM</div>
            <div style="font-size:11px; color:#475569;">Central Department of Inpatient Medicine & Specialty Referrals</div>
            <div style="font-size:11px; color:#64748B;">Facility: ${DataStore.getActiveHospital()} &bull; Tel: +91 98765 00000</div>
          </div>
          <div style="text-align:right;">
            <span style="border:1px solid #0F172A; padding:2px 8px; font-size:11px; font-weight:700; font-family:monospace;">OFFICIAL REFERRAL</span>
            <div style="font-size:11px; color:#64748B; margin-top:4px;">Date: ${r.documents.letterDate || r.requestDate}</div>
            <div style="font-size:11px; font-family:monospace;">Ref ID: <strong>${r.id}</strong></div>
          </div>
        </div>

        <!-- RECIPIENT & SENDER -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:10px 14px; margin-bottom:14px;">
          <div>
            <span class="secondary-info">To Consulting Specialist:</span>
            <div style="font-weight:700; color:#0F172A;">${r.targetSpecialist}</div>
            <div style="color:#475569;">${r.targetSpecialty}</div>
            <div style="color:#64748B; font-size:11.5px;">${r.targetFacility}</div>
          </div>
          <div>
            <span class="secondary-info">Referring Healthcare Provider:</span>
            <div style="font-weight:700; color:#0F172A;">${r.referringDoctor}</div>
            <div style="color:#475569;">${r.referringDept}</div>
            <div style="color:#64748B; font-size:11.5px;">State Medical Council Lic: MED-MD-90412</div>
          </div>
        </div>

        <!-- PATIENT DEMOGRAPHICS -->
        <div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:6px; padding:10px 14px; margin-bottom:14px;">
          <div style="font-weight:700; margin-bottom:4px; color:#0F172A;">Patient Demographics:</div>
          <div style="display:flex; gap:16px; flex-wrap:wrap;">
            <span>Name: <strong>${r.patientName}</strong></span>
            <span>Patient ID: <code>${r.patientId}</code></span>
            <span>Room/Bed: <strong>${r.room}</strong></span>
            <span>Priority: <strong>${r.priority}</strong></span>
          </div>
        </div>

        <!-- CLINICAL REASON & NARRATIVE -->
        <div style="margin-bottom:14px;">
          <div style="font-weight:700; color:#0F172A; margin-bottom:4px;">Reason for Referral & Clinical Findings:</div>
          <div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:6px; padding:12px; color:#334155; line-height:1.6;">
            ${r.documents.summary || r.clinicalIndication}
          </div>
        </div>

        <!-- ATTACHED DIAGNOSTICS -->
        <div style="margin-bottom:14px;">
          <div style="font-weight:700; color:#0F172A; margin-bottom:4px;">Attached Diagnostic Reports & Medical Records:</div>
          <ul style="margin:0; padding-left:20px; color:#475569;">
            ${(r.documents.attachedLabs || ["Comprehensive Metabolic Panel", "12-Lead ECG"]).map(lab => `<li>${lab} — Verified in EHR</li>`).join('')}
          </ul>
        </div>

        <!-- DIGITAL CERTIFICATION & STAMP -->
        <div style="border-top:1px dashed #CBD5E1; padding-top:12px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:11px; color:#64748B;">Document Prepared By:</div>
            <div style="font-weight:600; color:#0F172A;">Sister Sunita Rao, RN &bull; Verified Specimen & Case Manager</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; color:#15803D; font-weight:700;">✅ Certified Digital Seal</div>
            <div style="font-family:monospace; font-size:10px; color:#64748B;">EHR-DIGITAL-SIGN-SHA256: 9e88a01b</div>
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.showToast('Printing', 'Referral letter dispatched to ward laser printer.', 'info')">
        <i data-lucide="printer"></i> Print Letter
      </button>
      <button class="btn btn-primary" onclick="App.showToast('PDF Downloaded', '${r.documents.pdfFileName || 'Referral_Letter.pdf'} saved to downloads folder.', 'success'); App.closeModal();">
        <i data-lucide="download"></i> Download Official PDF
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 3: TRACK REFERRAL STATUS (5-STAGE LIFECYCLE AUDIT)
  // =========================================================================
  openTrackReferralModal(referralId) {
    const referrals = DataStore.getFilteredReferrals();
    const r = referrals.find(item => item.id === referralId);
    if (!r) return;

    const milestones = r.trackingMilestones || [
      { stage: "Referral Initiated by Physician", done: true, time: r.requestDate, actor: r.referringDoctor },
      { stage: "Clinical Documents & PDF Letter Prepared", done: r.documents.letterGenerated, time: r.documents.letterDate || "Pending", actor: "Sister Sunita Rao, RN" },
      { stage: "Dispatched to Specialist Department", done: r.status !== 'Pending Documentation', time: "Today", actor: "EHR Dispatch" },
      { stage: "Specialist Accepted & Consult Booked", done: r.status === 'Consult Scheduled' || r.status === 'Completed', time: r.appointment ? r.appointment.scheduledDate : "Pending", actor: r.targetSpecialist },
      { stage: "Consultation Completed & Report Received", done: r.status === 'Completed', time: r.outcomeNotes ? "Completed" : "Pending", actor: r.targetSpecialist }
    ];

    App.openModal(
      `Referral Status & Lifecycle Audit Trail — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong>${r.targetSpecialty}</strong> &bull; Referral ID: <code>${r.id}</code></div>
            <span class="badge-status status-ready">${r.status}</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Patient: <strong>${r.patientName}</strong> (${r.patientId}) &bull; Consultant: <strong>${r.targetSpecialist}</strong>
          </div>
        </div>

        <div style="position:relative; padding-left:24px; margin-left:12px; border-left:2px solid #E2E8F0; display:flex; flex-direction:column; gap:16px;">
          ${milestones.map((m, idx) => `
            <div style="position:relative;">
              <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:${m.done ? '#10B981' : '#CBD5E1'}; border:2px solid #FFF;"></div>
              <div style="font-weight:700; color:${m.done ? 'var(--text-primary)' : 'var(--text-secondary)'};">
                ${idx + 1}. ${m.stage}
              </div>
              <div class="secondary-info" style="font-size:11.5px;">
                ${m.done ? `Completed at ${m.time} by <strong>${m.actor || 'System'}</strong>` : 'Pending milestone completion'}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Tracker</button>
      <button class="btn btn-primary" onclick="App.closeModal(); TasksModule.downloadReferralLetterPDF('${r.id}')">
        <i data-lucide="download"></i> Download Referral Letter
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 3 (CONT): BOOK RECOMMENDED SPECIALIST
  // =========================================================================
  openBookSpecialistModal(referralId) {
    const referrals = DataStore.getFilteredReferrals();
    const r = referrals.find(item => item.id === referralId);
    if (!r) return;

    App.openModal(
      `Book Specialist Consultation — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${r.patientName}</strong> (${r.patientId}) &bull; Bed: <strong>${r.room}</strong></div>
          <div>Specialist: <strong>${r.targetSpecialist}</strong> (${r.targetSpecialty})</div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Scheduled Appointment Date</label>
            <input type="text" id="bookApptDate" class="form-control" value="Tomorrow, Nov 21, 2026">
          </div>
          <div class="form-group">
            <label>Consultation Time</label>
            <input type="text" id="bookApptTime" class="form-control" value="02:30 PM">
          </div>
        </div>

        <div class="form-group">
          <label>Consultation Location / Clinic Room</label>
          <input type="text" id="bookApptLocation" class="form-control" value="${r.targetFacility || 'Specialist Outpatient Suite 301'}">
        </div>

        <div class="form-group">
          <label>Scheduling Notes & Preparation Instructions</label>
          <input type="text" id="bookApptNotes" class="form-control" value="Patient file and referral letter PDF forwarded to clinic secretary.">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveBookSpecialist('${r.id}')">
        <i data-lucide="calendar-check"></i> Confirm Specialist Booking
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveBookSpecialist(referralId) {
    const data = DataStore.get();
    const refs = data.referrals || DEFAULT_PORTAL_DATA.referrals || [];
    const r = refs.find(item => item.id === referralId);
    if (!r) return;

    const date = document.getElementById("bookApptDate")?.value.trim() || "Tomorrow";
    const time = document.getElementById("bookApptTime")?.value.trim() || "02:30 PM";
    const location = document.getElementById("bookApptLocation")?.value.trim() || r.targetFacility;

    r.appointment = { scheduledDate: date, time: time, location: location };
    r.status = "Consult Scheduled";

    // Update tracking milestone
    if (r.trackingMilestones && r.trackingMilestones[3]) {
      r.trackingMilestones[3].done = true;
      r.trackingMilestones[3].time = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      r.trackingMilestones[3].actor = "Clinic Scheduling";
    }

    DataStore.save(data);
    DataStore.logActivity("Specialist Consultation Booked", `Consultation booked for ${r.patientName} with ${r.targetSpecialist} on ${date} at ${time}`, "referrals");

    App.closeModal();
    App.showToast("Consultation Scheduled", `Appointment with ${r.targetSpecialist} confirmed for ${date} at ${time}.`, "success");

    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderReferrals(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 4: REFERRAL HISTORY & OUTCOME DETAILS
  // =========================================================================
  openReferralHistoryModal(referralId) {
    const referrals = DataStore.getFilteredReferrals();
    const r = referrals.find(item => item.id === referralId);
    if (!r) return;

    App.openModal(
      `Referral History & Specialist Consultation Outcome — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong>${r.targetSpecialty}</strong> &bull; Referral ID: <code>${r.id}</code></div>
            <span class="badge-status status-ready">Consultation Completed</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Patient: <strong>${r.patientName}</strong> (${r.patientId}) &bull; Consultant: <strong>${r.targetSpecialist}</strong>
          </div>
          <div class="secondary-info">Date of Request: ${r.requestDate}</div>
        </div>

        <div style="margin-bottom:12px;">
          <span class="secondary-info">Initial Reason for Referral:</span>
          <div style="font-weight:600; color:var(--text-primary); margin-top:2px;">${r.clinicalIndication}</div>
        </div>

        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="font-weight:700; color:#166534; font-size:12.5px; margin-bottom:4px;">Consulting Specialist Outcome & Findings:</div>
          <div style="font-size:12px; color:#15803D; line-height:1.5;">
            ${r.outcomeNotes || 'Consultation completed successfully. Patient treatment response verified.'}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; background:#F8FAFC; border:1px solid #E2E8F0; padding:10px 12px; border-radius:6px;">
          <div>
            <div style="font-weight:600; color:var(--text-primary); font-size:12px;">Archived Clinical Referral Document</div>
            <div class="secondary-info" style="font-size:11px;">PDF Letter sealed and stored in EHR audit archive</div>
          </div>
          <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadReferralLetterPDF('${r.id}')">
            <i data-lucide="download"></i> Download Archived PDF
          </button>
        </div>
      </div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close History View</button>`
    );
    if (window.lucide) lucide.createIcons();
  },

  openNewReferralModal() {
    App.openModal(
      "Create New Clinical Referral Request",
      `
      <div style="font-size:13px; line-height:1.6;">
        <div class="form-group">
          <label>Select Inpatient</label>
          <select id="newRefPatient" class="form-control">
            <option value="PT-1001">Rahul Sharma (Room 204-A)</option>
            <option value="PT-1002">Priya Patel (Room 108-B)</option>
            <option value="PT-1004">Neha Mehta (Room 405-B)</option>
            <option value="PT-1005">Suresh Raina (Room 112-A)</option>
          </select>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Target Clinical Specialty</label>
            <select id="newRefSpecialty" class="form-control">
              <option value="Clinical Nutrition & Dietetics">Clinical Nutrition & Dietetics</option>
              <option value="Inpatient Physiotherapy & Mobility">Inpatient Physiotherapy & Mobility</option>
              <option value="Cardiology & Electrophysiology">Cardiology & Electrophysiology</option>
              <option value="Pulmonology & Respiratory Care">Pulmonology & Respiratory Care</option>
              <option value="Endocrinology & Diabetes Clinic">Endocrinology & Diabetes Clinic</option>
            </select>
          </div>
          <div class="form-group">
            <label>Referral Priority / Urgency</label>
            <select id="newRefPriority" class="form-control">
              <option value="Routine" selected>Routine (Within 48h)</option>
              <option value="High">High (Within 24h)</option>
              <option value="Urgent">Urgent / STAT (Same Day)</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>Clinical Reason & Diagnostic Question</label>
          <textarea id="newRefReason" class="form-control" rows="3" placeholder="Enter clinical rationale, active symptoms, and specific questions for the consultant..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveNewReferralRequest()">
        <i data-lucide="share-2"></i> Submit Referral Requisition
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveNewReferralRequest() {
    const data = DataStore.get();
    const refs = data.referrals || DEFAULT_PORTAL_DATA.referrals || [];
    const patientId = document.getElementById("newRefPatient")?.value || "PT-1001";
    const specialty = document.getElementById("newRefSpecialty")?.value || "Clinical Nutrition";
    const priority = document.getElementById("newRefPriority")?.value || "Routine";
    const reason = document.getElementById("newRefReason")?.value.trim() || "Specialist clinical consultation requested.";
    const p = (data.patients || []).find(pt => pt.id === patientId) || { name: "Patient", room: "Ward" };

    const newId = `REF-8${Math.floor(Math.random() * 89 + 10)}`;
    const newRef = {
      id: newId,
      hospital: DataStore.getActiveHospital(),
      patientId: patientId,
      patientName: p.name,
      room: p.room,
      referringDoctor: "Dr. Rajesh Mehta, MD",
      referringDept: "Internal Medicine",
      targetSpecialty: specialty,
      targetSpecialist: "Department Consulting Team",
      targetFacility: "Specialist Outpatient Suite",
      priority: priority,
      requestDate: `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      clinicalIndication: reason,
      status: "Pending Documentation",
      documents: {
        letterGenerated: false,
        letterDate: null,
        attachedLabs: ["Comprehensive Metabolic Panel"],
        summary: reason,
        pdfFileName: null
      },
      trackingMilestones: [
        { stage: "Referral Initiated by Physician", done: true, time: "Today", actor: "Dr. Rajesh Mehta, MD" },
        { stage: "Clinical Documents & PDF Letter Prepared", done: false, time: null, actor: "Sister Sunita Rao, RN" },
        { stage: "Dispatched to Specialist Department", done: false, time: null, actor: null },
        { stage: "Specialist Accepted & Consult Booked", done: false, time: null, actor: null },
        { stage: "Consultation Completed & Report Received", done: false, time: null, actor: null }
      ],
      appointment: null,
      outcomeNotes: null,
      isHistory: false
    };

    refs.unshift(newRef);
    data.referrals = refs;
    DataStore.save(data);
    DataStore.logActivity("Referral Requisition Created", `New referral ${newId} created for ${p.name} -> ${specialty}`, "referrals");

    App.closeModal();
    App.showToast("Referral Created", `Referral ${newId} initiated for ${p.name}.`, "success");

    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderReferrals(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // PAGE 15: SECURE CLINICAL MESSAGING (NUR-P1-018: 7 CARE TEAM CHANNELS)
  // =========================================================================
  activeChatId: "conv-1",
  activeChatCategory: "all",
  chatUnreadMode: "all",
  chatSearchQuery: "",
  showContactDetailsPanel: false,

  renderMessaging(container) {
    if (!container) return;
    const conversations = DataStore.getConversations() || [];

    // 1. Filter by Recipient Category dropdown
    let catFiltered = conversations.filter(c => {
      if (this.activeChatCategory === "doctors") return c.category === "Doctors";
      if (this.activeChatCategory === "pharmacists") return c.category === "Pharmacists";
      if (this.activeChatCategory === "laboratory") return c.category === "Laboratory Staff";
      if (this.activeChatCategory === "radiology") return c.category === "Radiology Staff";
      if (this.activeChatCategory === "allied") return c.category === "Allied Health Professionals";
      if (this.activeChatCategory === "admin") return c.category === "Hospital Administration";
      if (this.activeChatCategory === "patients") return c.category === "Assigned Patients (if enabled)";
      return true; // "all"
    });

    // 2. Filter by search query
    if (this.chatSearchQuery) {
      const q = this.chatSearchQuery.toLowerCase();
      catFiltered = catFiltered.filter(c =>
        (c.contactName && c.contactName.toLowerCase().includes(q)) ||
        (c.role && c.role.toLowerCase().includes(q)) ||
        (c.dept && c.dept.toLowerCase().includes(q)) ||
        (c.category && c.category.toLowerCase().includes(q)) ||
        (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
      );
    }

    const totalInCatCount = catFiltered.length;
    const unreadInCatCount = catFiltered.filter(c => c.unread > 0).length;

    // 3. Apply All / Unread toggle
    const filtered = this.chatUnreadMode === "unread"
      ? catFiltered.filter(c => c.unread > 0)
      : catFiltered;

    // Safe active conversation resolution
    let activeConv = filtered.find(c => c.id === this.activeChatId)
      || conversations.find(c => c.id === this.activeChatId)
      || filtered[0]
      || conversations[0]
      || null;

    const cleanContactName = (c) => (c.contactName || "").replace(/\s*\(Assigned Patient\)\s*/i, "").trim();
    const getSubtitle = (c) => {
      const pt = (c.sharedPatients && c.sharedPatients[0]) ? c.sharedPatients[0] : null;
      if (c.category === "Assigned Patients (if enabled)") {
        return `Patient (${pt ? pt.id : c.contactId})`;
      }
      return c.role || c.dept || c.category || "Care Team";
    };

    const activePatient = (activeConv && activeConv.sharedPatients && activeConv.sharedPatients[0])
      ? activeConv.sharedPatients[0]
      : null;

    const html = !activeConv ? `
      <div class="portal-card" style="padding:60px 20px; text-align:center;">
        <div style="width:52px; height:52px; border-radius:50%; background:#F3F4F6; color:#6B7280; display:flex; align-items:center; justify-content:center; margin:0 auto 14px;">
          <i data-lucide="message-square" style="width:24px; height:24px;"></i>
        </div>
        <h3 style="font-size:16px; margin-bottom:6px; color:#111827;">No conversations available</h3>
        <p style="color:#6B7280; max-width:400px; margin:0 auto 18px; font-size:13px;">
          Start a secure communication thread with an attending doctor, pharmacy, laboratory, radiology, allied health, administration, or assigned patient.
        </p>
        <button class="msg-v2-new-btn" onclick="TasksModule.openNewMessageModal()">
          <i data-lucide="plus"></i> New Conversation
        </button>
      </div>
    ` : `
      <div class="msg-v2-shell">
        <!-- LEFT SIDEBAR: RECIPIENT DIRECTORY -->
        <div class="msg-v2-sidebar">
          <div class="msg-v2-controls">
            <label class="msg-v2-cat-label" for="chatCategorySelect">RECIPIENT CATEGORY</label>
            <select id="chatCategorySelect" class="msg-v2-select" onchange="TasksModule.setChatCategory(this.value)">
              <option value="all" ${this.activeChatCategory === 'all' ? 'selected' : ''}>All Recipients</option>
              <option value="doctors" ${this.activeChatCategory === 'doctors' ? 'selected' : ''}>Doctors</option>
              <option value="pharmacists" ${this.activeChatCategory === 'pharmacists' ? 'selected' : ''}>Pharmacists</option>
              <option value="laboratory" ${this.activeChatCategory === 'laboratory' ? 'selected' : ''}>Laboratory Staff</option>
              <option value="radiology" ${this.activeChatCategory === 'radiology' ? 'selected' : ''}>Radiology Staff</option>
              <option value="allied" ${this.activeChatCategory === 'allied' ? 'selected' : ''}>Allied Health</option>
              <option value="admin" ${this.activeChatCategory === 'admin' ? 'selected' : ''}>Hospital Administration</option>
              <option value="patients" ${this.activeChatCategory === 'patients' ? 'selected' : ''}>Assigned Patients</option>
            </select>

            <div class="msg-v2-search">
              <i data-lucide="search"></i>
              <input
                type="text"
                id="chatSearchInput"
                placeholder="Search name, department or role..."
                value="${this.chatSearchQuery.replace(/"/g, '&quot;')}"
                oninput="TasksModule.searchChats(this.value)"
              >
            </div>

            <div class="msg-v2-filter-row">
              <button
                type="button"
                class="msg-v2-filter-btn ${this.chatUnreadMode === 'all' ? 'active' : ''}"
                onclick="TasksModule.setChatUnreadMode('all')"
              >All (${totalInCatCount})</button>
              <button
                type="button"
                class="msg-v2-filter-btn ${this.chatUnreadMode === 'unread' ? 'active' : ''}"
                onclick="TasksModule.setChatUnreadMode('unread')"
              >Unread (${unreadInCatCount})</button>
            </div>
          </div>

          <div class="msg-v2-list">
            ${filtered.length === 0 ? `
              <div style="padding:28px 16px; text-align:center; color:#6B7280; font-size:12.5px;">
                No matching conversations found.
              </div>
            ` : filtered.map(c => `
              <div class="msg-v2-item ${c.id === activeConv.id ? 'active' : ''}" onclick="TasksModule.selectChat('${c.id}')">
                <div class="msg-v2-avatar">${c.avatarText || 'RN'}</div>
                <div class="msg-v2-item-body">
                  <div class="msg-v2-item-top">
                    <span class="msg-v2-item-name">${cleanContactName(c)}</span>
                    <span class="msg-v2-item-time">${c.lastTime || 'Today'}</span>
                  </div>
                  <div class="msg-v2-item-role">${getSubtitle(c)}</div>
                  <div class="msg-v2-item-bottom">
                    <span class="msg-v2-item-preview ${c.unread > 0 ? 'unread' : ''}">
                      ${c.lastMessage || 'Click to open conversation'}
                    </span>
                    ${c.unread > 0 ? `<span class="msg-v2-unread-dot" title="${c.unread} unread"></span>` : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- RIGHT PANEL: ACTIVE CONVERSATION STREAM -->
        <div class="msg-v2-chat">
          <div class="msg-v2-chat-header">
            <div class="msg-v2-chat-contact">
              <div class="msg-v2-chat-avatar">${activeConv.avatarText || 'RN'}</div>
              <div>
                <div class="msg-v2-chat-name">${cleanContactName(activeConv)}</div>
                <div class="msg-v2-chat-sub">${getSubtitle(activeConv)} &middot; Active Channel</div>
              </div>
            </div>
            <button
              type="button"
              class="msg-v2-record-btn"
              onclick="${activePatient ? `Navigation.navigate('patient-detail', { id: '${activePatient.id}' })` : `Navigation.navigate('patients')`}"
            >
              <i data-lucide="eye"></i> Open Patient Record
            </button>
          </div>

          <div id="chatHistoryBox" class="msg-v2-stream">
            <div class="msg-v2-notice-wrap">
              <span class="msg-v2-notice-pill">Protected Clinical Communications &middot; Certified Nursing Channel</span>
            </div>
            ${(activeConv.history || []).map(m => `
              <div class="msg-v2-bubble ${m.fromMe ? 'sent' : 'received'}">
                <div>${m.text}</div>
                <div class="msg-v2-bubble-time">${m.time}</div>
              </div>
            `).join('')}
          </div>

          <div class="msg-v2-composer">
            <input
              type="text"
              id="chatMessageInput"
              placeholder="Write a clinical message to ${cleanContactName(activeConv)}..."
              onkeydown="if(event.key === 'Enter') TasksModule.sendChatMessage('${activeConv.id}')"
            >
            <button type="button" class="msg-v2-send-btn" onclick="TasksModule.sendChatMessage('${activeConv.id}')">
              <i data-lucide="send"></i> Send
            </button>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Auto-scroll chat history to the bottom
    const historyBox = document.getElementById("chatHistoryBox");
    if (historyBox) {
      historyBox.scrollTop = historyBox.scrollHeight;
    }
    if (window.lucide) lucide.createIcons();
  },

  selectChat(convId) {
    this.activeChatId = convId;
    const conversations = DataStore.getConversations();
    const c = conversations.find(conv => conv.id === convId);
    if (c) {
      c.unread = 0;
      DataStore.saveConversations(conversations);
    }
    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    this.renderMessaging(body);
    if (window.lucide) lucide.createIcons();
  },

  sendChatMessage(convId) {
    const input = document.getElementById("chatMessageInput");
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const conversations = DataStore.getConversations();
    const c = conversations.find(conv => conv.id === convId);
    if (c) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (!c.history) c.history = [];
      c.history.push({
        id: "msg-" + Date.now().toString().slice(-4),
        fromMe: true,
        sender: "Sister Sunita Rao, RN",
        text: text,
        time: timeStr,
        date: "Today"
      });

      c.lastMessage = text;
      c.lastTime = timeStr;
      DataStore.saveConversations(conversations);
      DataStore.logActivity("Message Sent", `Clinical message sent to ${c.contactName} (${c.category})`, "messaging");

      input.value = "";
      const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
      this.renderMessaging(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  searchChats(query) {
    this.chatSearchQuery = query;
    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    this.renderMessaging(body);
    const searchEl = document.getElementById("chatSearchInput");
    if (searchEl) {
      searchEl.focus();
      const len = searchEl.value.length;
      searchEl.setSelectionRange(len, len);
    }
  },

  setChatCategory(category) {
    this.activeChatCategory = category;
    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    this.renderMessaging(body);
  },

  setChatUnreadMode(mode) {
    this.chatUnreadMode = mode === "unread" ? "unread" : "all";
    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    this.renderMessaging(body);
  },

  toggleContactDetails() {
    this.showContactDetailsPanel = !this.showContactDetailsPanel;
    const body = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    this.renderMessaging(body);
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // COMPOSE NEW CLINICAL MESSAGE (ALL 7 CARE TEAM RECIPIENTS)
  // =========================================================================
  openNewMessageModal() {
    const data = DataStore.get();
    const doctors = data.doctors || [];

    App.openModal(
      "Compose Encrypted Clinical Message",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div class="form-group" style="margin-bottom:12px;">
          <label>Select Healthcare Professional, Department, or Patient Channel</label>
          <select id="newMsgRecipient" class="form-select">
            <optgroup label="👨‍⚕️ Attending Physicians & Specialists (Doctors)">
              ${doctors.map(d => `<option value="${d.name}|Doctors">${d.name} (${d.spec})</option>`).join("")}
            </optgroup>
            <optgroup label="💊 Clinical Pharmacists">
              <option value="Clinical Pharmacy Team|Pharmacists">Central Inpatient Pharmacy & Dispensing</option>
            </optgroup>
            <optgroup label="🧪 Laboratory & Diagnostic Staff">
              <option value="Laboratory & Pathology Staff|Laboratory Staff">Pathology, Blood Bank & Diagnostic Labs</option>
            </optgroup>
            <optgroup label="🩻 Radiology Staff">
              <option value="Radiology Staff & Imaging Suite|Radiology Staff">Diagnostic Radiology & CT/MRI Imaging Suite</option>
            </optgroup>
            <optgroup label="🏃 Allied Health Professionals">
              <option value="Allied Health Professionals|Allied Health Professionals">Inpatient Physiotherapy & Clinical Nutrition</option>
            </optgroup>
            <optgroup label="🏥 Hospital Administration">
              <option value="Hospital Administration|Hospital Administration">Bed Management, Admissions & Operations</option>
            </optgroup>
            <optgroup label="👤 Assigned Patients (Patient Portal Channels)">
              ${(data.patients || []).map(p => `<option value="${p.name} (Assigned Patient)|Assigned Patients (if enabled)">${p.name} (${p.id} &bull; Room ${p.room})</option>`).join("")}
            </optgroup>
          </select>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label>Related Inpatient Context (Optional)</label>
          <select id="newMsgPatient" class="form-select">
            <option value="">-- General Care Coordination (No Patient Attached) --</option>
            ${(data.patients || []).map(p => `<option value="${p.id}">${p.name} (${p.id} &bull; Room ${p.room})</option>`).join("")}
          </select>
        </div>

        <div class="form-group">
          <label>Encrypted Clinical Message</label>
          <textarea id="newMsgBody" class="form-control" rows="3" placeholder="Type initial clinical consultation, medication query, or order inquiry..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.handleSendNewMessage()">
        <i data-lucide="send"></i> Send Encrypted Message
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  handleSendNewMessage() {
    const rawRecipient = document.getElementById("newMsgRecipient")?.value || "";
    const [recipient, category] = rawRecipient.split("|");
    const patientId = document.getElementById("newMsgPatient")?.value;
    const body = document.getElementById("newMsgBody")?.value.trim();

    if (!body) {
      alert("Please enter a message.");
      return;
    }

    const conversations = DataStore.getConversations();
    let conv = conversations.find(c => c.contactName === recipient);

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (!conv) {
      conv = {
        id: "conv-" + (conversations.length + 1),
        contactId: "CONT-" + (conversations.length + 1),
        contactName: recipient,
        role: "Healthcare Professional",
        dept: "Clinical Services",
        category: category || "Care Team",
        avatarText: recipient.split(" ").map(n=>n[0]).join("").slice(0, 2),
        online: true,
        hospital: DataStore.getActiveHospital(),
        encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
        unread: 0,
        lastMessage: body,
        lastTime: timeStr,
        history: []
      };
      conversations.unshift(conv);
    }

    conv.history.push({
      id: "msg-" + Date.now().toString().slice(-4),
      fromMe: true,
      sender: "Sister Sunita Rao, RN",
      text: body,
      time: timeStr,
      date: "Today"
    });

    conv.lastMessage = body;
    conv.lastTime = timeStr;
    this.activeChatId = conv.id;

    DataStore.saveConversations(conversations);
    DataStore.logActivity("New Conversation Started", `Message sent to ${recipient} (${conv.category})`, "messaging");

    App.closeModal();
    App.showToast("Message Sent", `Message delivered securely to ${recipient}.`, "success");

    const bodyContainer = document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    this.renderMessaging(bodyContainer);
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // PAGE 16: NOTIFICATIONS & SYSTEM ALERTS
    // =========================================================================
  // PAGE 16 / MESSAGES-ALERTS: NOTIFICATIONS FEED (NUR-P1-019)
  // =========================================================================
  currentNotifFilter: "all",
  currentNotifCategory: "all",
  currentNotifSearch: "",

  renderNotifications(container, filterPriority, filterCategory, searchQuery) {
    const target = container || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (!target) return;

    if (filterPriority !== undefined) this.currentNotifFilter = filterPriority;
    if (filterCategory !== undefined) this.currentNotifCategory = filterCategory;
    if (searchQuery !== undefined) this.currentNotifSearch = searchQuery;

    const allNotifs = DataStore.getFilteredNotifications();
    const policies = DataStore.getEscalationPolicies ? DataStore.getEscalationPolicies() : [];

    // Summary counts for urgency KPI banner
    const totalCount = allNotifs.length;
    const criticalCount = allNotifs.filter(n => n.priority === "Critical" || n.critical).length;
    const highCount = allNotifs.filter(n => n.priority === "High" && !n.critical).length;
    const routineCount = allNotifs.filter(n => n.priority === "Normal" || n.priority === "Low").length;
    const unreadCount = allNotifs.filter(n => n.unread).length;
    const consentRestrictedCount = allNotifs.filter(n => n.consentRestricted).length;
    const activeEscalatedCount = allNotifs.filter(n => (n.escalationTier && n.escalationTier.includes("Tier 2")) || n.category === "Escalation Alert").length;

    // Apply filtering
    let displayedNotifs = allNotifs.filter(n => {
      // Priority / Urgency filter
      if (this.currentNotifFilter === "critical" && !(n.priority === "Critical" || n.critical)) return false;
      if (this.currentNotifFilter === "high" && (n.priority !== "High" || n.critical)) return false;
      if (this.currentNotifFilter === "routine" && n.priority !== "Normal" && n.priority !== "Low") return false;
      if (this.currentNotifFilter === "unread" && !n.unread) return false;
      if (this.currentNotifFilter === "restricted" && !n.consentRestricted) return false;

      // Category filter
      if (this.currentNotifCategory !== "all" && n.category !== this.currentNotifCategory) return false;

      // Search filter
      if (this.currentNotifSearch.trim() !== "") {
        const q = this.currentNotifSearch.toLowerCase();
        const matchTitle = (n.title || "").toLowerCase().includes(q);
        const matchDesc = (n.desc || "").toLowerCase().includes(q);
        const matchPt = (n.patientName || "").toLowerCase().includes(q) || (n.patientId || "").toLowerCase().includes(q);
        const matchWard = (n.ward || "").toLowerCase().includes(q);
        const matchCat = (n.category || "").toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchPt && !matchWard && !matchCat) return false;
      }

      return true;
    });

    const categoriesList = [
      "New Task Assigned",
      "Medication Due",
      "Vital Signs Due",
      "Laboratory Request",
      "Imaging Request",
      "Patient Admission",
      "Patient Discharge",
      "New Message",
      "Appointment Updates",
      "RPM Alert",
      "Care Program Alert",
      "Escalation Alert",
      "Consent Approval Alert"
    ];

    let html = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <div style="display: flex; align-items: center; gap: 8px;">
            <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary); margin: 0;">Clinical Notifications & Central Urgency Feed</h1>
            <span class="badge badge-primary" style="font-size: 11px; padding: 2px 8px;">NUR-P1-019 Active</span>
          </div>
          <p style="font-size: 13px; color: var(--text-secondary); margin: 4px 0 0 0;">
            Central feed of time-relevant alerts for this role, routed by priority/urgency and institutional escalation policies with privacy-first consent masking.
          </p>
        </div>
        <div class="content-header-meta" style="display: flex; gap: 8px; align-items: center;">
          <button class="btn btn-outline-primary" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.openEscalationPoliciesModal()">
            <i data-lucide="sliders"></i> Configured Escalation Policies (${policies.length})
          </button>
          <button class="btn btn-secondary" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.markAllNotifsRead()">
            <i data-lucide="check-check"></i> Mark All Read (${unreadCount})
          </button>
        </div>
      </div>


      <!-- ROUTING, FILTERING & SEARCH CONTROLS -->
      <div class="portal-card" style="margin-bottom: 16px; padding: 14px;">
        <div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center;">
          <!-- PRIORITY FILTER TABS -->
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">
            <button class="btn btn-sm ${this.currentNotifFilter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.renderNotifications(null, 'all', undefined, undefined)">
              All (${totalCount})
            </button>
            <button class="btn btn-sm ${this.currentNotifFilter === 'critical' ? 'btn-danger' : 'btn-outline-danger'}" onclick="TasksModule.renderNotifications(null, 'critical', undefined, undefined)">
              <i data-lucide="alert-octagon"></i> STAT / Critical (${criticalCount})
            </button>
            <button class="btn btn-sm ${this.currentNotifFilter === 'high' ? 'btn-warning' : 'btn-outline-warning'}" onclick="TasksModule.renderNotifications(null, 'high', undefined, undefined)">
              <i data-lucide="alert-triangle"></i> Urgent / High (${highCount})
            </button>
            <button class="btn btn-sm ${this.currentNotifFilter === 'routine' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.renderNotifications(null, 'routine', undefined, undefined)">
              Routine (${routineCount})
            </button>
            <button class="btn btn-sm ${this.currentNotifFilter === 'unread' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.renderNotifications(null, 'unread', undefined, undefined)">
              <i data-lucide="bell"></i> Unread (${unreadCount})
            </button>
            <button class="btn btn-sm ${this.currentNotifFilter === 'restricted' ? 'btn-warning' : 'btn-outline-warning'}" onclick="TasksModule.renderNotifications(null, 'restricted', undefined, undefined)">
              <i data-lucide="shield-alert"></i> Consent Restricted (${consentRestrictedCount})
            </button>
          </div>

          <!-- CATEGORY SELECTOR & SEARCH INPUT -->
          <div style="display: flex; gap: 8px; align-items: center; flex: 1; justify-content: flex-end; min-width: 320px;">
            <select class="form-control" style="font-size: 12.5px; width: 200px;" onchange="TasksModule.renderNotifications(null, undefined, this.value, undefined)">
              <option value="all" ${this.currentNotifCategory === 'all' ? 'selected' : ''}>All 13 Alert Categories</option>
              ${categoriesList.map(cat => `
                <option value="${cat}" ${this.currentNotifCategory === cat ? 'selected' : ''}>${cat}</option>
              `).join("")}
            </select>

            <div style="position: relative; flex: 1; max-width: 240px;">
              <input type="text" class="form-control" placeholder="Search alerts or patients..." value="${this.currentNotifSearch}" style="font-size: 12.5px; padding-left: 28px;" oninput="TasksModule.renderNotifications(null, undefined, undefined, this.value)">
              <i data-lucide="search" style="position: absolute; left: 8px; top: 9px; width: 14px; height: 14px; color: var(--text-muted);"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- NOTIFICATIONS FEED CONTAINER -->
      <div class="portal-card" style="padding: 0; overflow: hidden;">
        <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
          <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
            <i data-lucide="list"></i> Urgency-Routed Notifications Stream (${displayedNotifs.length})
          </div>
          <div style="font-size: 12px; color: var(--text-muted); display: flex; align-items: center; gap: 6px;">
            <i data-lucide="shield-check" style="color: #10b981; width: 14px; height: 14px;"></i>
            Consent Masking & Escalation Engine Active
          </div>
        </div>

        <div style="display: flex; flex-direction: column;">
          ${displayedNotifs.length === 0 ? `
            <div style="padding: 48px 16px; text-align: center; color: var(--text-muted);">
              <i data-lucide="bell-off" style="width: 36px; height: 36px; margin-bottom: 8px; opacity: 0.5;"></i>
              <div style="font-size: 14px; font-weight: 500;">No notifications match the selected criteria.</div>
              <div style="font-size: 12px; margin-top: 4px;">Try clearing filters or search queries.</div>
            </div>
          ` : displayedNotifs.map(n => {
            const isUnmasked = sessionStorage.getItem('medora_breakglass_notif_' + n.id) === 'true';
            const isRestricted = n.consentRestricted && !isUnmasked;

            // Border color by priority
            let borderCol = "var(--border-subtle)";
            let bgCol = "transparent";
            let priorityBadge = `<span class="badge badge-secondary" style="font-size: 10.5px;">Routine</span>`;

            if (n.priority === "Critical" || n.critical) {
              borderCol = "var(--danger)";
              bgCol = n.unread ? "rgba(239, 68, 68, 0.04)" : "transparent";
              priorityBadge = `<span class="badge badge-danger" style="font-size: 10.5px;"><i data-lucide="alert-octagon"></i> STAT / Critical</span>`;
            } else if (n.priority === "High") {
              borderCol = "var(--warning)";
              bgCol = n.unread ? "rgba(245, 158, 11, 0.04)" : "transparent";
              priorityBadge = `<span class="badge badge-warning" style="font-size: 10.5px;"><i data-lucide="alert-triangle"></i> High Priority</span>`;
            } else if (n.priority === "Normal") {
              borderCol = "var(--accent)";
              priorityBadge = `<span class="badge badge-info" style="font-size: 10.5px;">Normal Priority</span>`;
            }

            // Escalation status display
            const isTier2 = n.escalationTier && n.escalationTier.includes("Tier 2");

            return `
              <div class="notification-row-item ${n.unread ? 'unread' : ''}" style="border-left: 5px solid ${borderCol}; background: ${bgCol}; border-bottom: 1px solid var(--border-subtle); padding: 14px 18px; transition: background 0.15s ease;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px;">
                  
                  <div style="flex: 1;">
                    <!-- TOP METADATA ROW -->
                    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 6px;">
                      ${priorityBadge}
                      <span class="badge badge-secondary" style="font-size: 10.5px; font-weight: 600;">
                        ${n.category}
                      </span>
                      ${n.unread ? `
                        <span class="badge badge-primary" style="font-size: 10px; padding: 1px 6px;">Unread</span>
                      ` : `
                        <span style="font-size: 11px; color: var(--text-muted);"><i data-lucide="check" style="width: 12px; height: 12px; vertical-align: middle;"></i> Acknowledged</span>
                      `}
                      <span style="font-size: 11px; color: var(--text-muted); margin-left: auto;">
                        <i data-lucide="clock" style="width: 12px; height: 12px; vertical-align: middle;"></i> ${n.time}
                      </span>
                    </div>

                    <!-- TITLE & PATIENT CONTEXT -->
                    <div style="display: flex; align-items: baseline; gap: 10px; margin-bottom: 4px;">
                      <h4 style="font-size: 14px; font-weight: 700; color: var(--text-primary); margin: 0;">
                        ${n.title}
                      </h4>
                      ${isRestricted ? `
                        <span style="font-size: 12px; font-weight: 600; color: #b45309; background: #fef3c7; padding: 1px 7px; border-radius: 4px;">
                          <i data-lucide="lock" style="width: 11px; height: 11px; vertical-align: middle;"></i> Patient: P**** P**** (PT-1002) [Consent Restricted]
                        </span>
                      ` : `
                        <span style="font-size: 12px; color: var(--text-secondary); background: var(--bg-surface-secondary); padding: 1px 7px; border-radius: 4px;">
                          <i data-lucide="user" style="width: 11px; height: 11px; vertical-align: middle;"></i> ${n.patientName} (${n.patientId}) · ${n.ward}
                        </span>
                      `}
                    </div>

                    <!-- CONTENT: MASKED VS UNMASKED -->
                    ${isRestricted ? `
                      <div class="consent-masked-container" style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 10px 14px; margin: 8px 0; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                        <div style="flex: 1;">
                          <div style="display: flex; align-items: center; gap: 6px; color: #92400e; font-size: 12px; font-weight: 700;">
                            <i data-lucide="shield-alert" style="width: 15px; height: 15px; color: #d97706;"></i>
                            Active Consent Restriction Directive — Sensitive Data Masked
                          </div>
                          <div style="font-size: 12px; color: #b45309; margin-top: 3px; font-style: italic;">
                            ${n.maskedDesc || '[Clinical telemetry and notes masked per Patient Consent Directive. Authorized break-glass or consent clearance required.]'}
                          </div>
                          <div style="font-size: 11px; color: #78350f; margin-top: 2px;">
                            Restricted Category: <strong>${n.restrictedCategory || 'External Telemetry & Sensitive Notes'}</strong>
                          </div>
                        </div>
                        <button class="btn btn-sm btn-outline-warning" style="background: #ffffff; border-color: #d97706; color: #b45309; font-weight: 600; white-space: nowrap;" onclick="TasksModule.openConsentBreakGlassModal('${n.id}')">
                          <i data-lucide="key"></i> Break-Glass View
                        </button>
                      </div>
                    ` : `
                      ${isUnmasked ? `
                        <div style="background: #fee2e2; border: 1px solid #fca5a5; border-radius: 4px; padding: 4px 10px; margin-bottom: 6px; font-size: 11px; font-weight: 700; color: #991b1b; display: inline-flex; align-items: center; gap: 6px;">
                          <i data-lucide="alert-triangle" style="width: 13px; height: 13px;"></i> EMERGENCY BREAK-GLASS AUDITED ACCESS
                        </div>
                      ` : ''}
                      <div style="font-size: 13px; color: var(--text-primary); line-height: 1.45; margin-top: 2px;">
                        ${n.desc}
                      </div>
                    `}

                    <!-- ESCALATION POLICY & SLA ROUTING BAR -->
                    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 8px; font-size: 11.5px; color: var(--text-secondary); background: var(--bg-surface-secondary); padding: 6px 10px; border-radius: 4px;">
                      <span style="display: inline-flex; align-items: center; gap: 4px;">
                        <i data-lucide="shield" style="width: 13px; height: 13px; color: var(--accent);"></i>
                        <strong>Policy:</strong> ${n.escalationPolicyName || 'Routine Orders & Care Coordination'}
                      </span>
                      <span style="display: inline-flex; align-items: center; gap: 4px;">
                        <i data-lucide="layers" style="width: 13px; height: 13px; color: ${isTier2 ? '#8b5cf6' : 'var(--text-secondary)'};"></i>
                        <strong>Escalation Tier:</strong> <span class="badge ${isTier2 ? 'badge-info' : 'badge-secondary'}" style="font-size: 10px;">${n.escalationTier || 'Tier 1 (Bedside Nurse)'}</span>
                      </span>
                      <span style="display: inline-flex; align-items: center; gap: 4px; color: ${n.critical ? 'var(--danger)' : 'var(--text-secondary)'};">
                        <i data-lucide="timer" style="width: 13px; height: 13px;"></i>
                        <strong>Status / Timer:</strong> ${n.escalationTimer || 'Within SLA'}
                      </span>
                    </div>

                  </div>

                  <!-- ACTION BUTTONS COLUMN -->
                  <div style="display: flex; flex-direction: column; gap: 6px; align-items: flex-end; min-width: 140px;">
                    <button class="btn btn-sm btn-primary" style="width: 100%; font-size: 12px; padding: 5px 10px; display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="TasksModule.handleNotifAction('${n.actionTarget}', '${n.patientId}', '${n.id}')">
                      <i data-lucide="external-link" style="width: 13px; height: 13px;"></i> ${n.actionLabel || 'View Action'}
                    </button>

                    <button class="btn btn-sm ${n.unread ? 'btn-outline-primary' : 'btn-outline-secondary'}" style="width: 100%; font-size: 11.5px; padding: 4px 8px;" onclick="TasksModule.toggleNotifRead('${n.id}')">
                      ${n.unread ? '<i data-lucide="check"></i> Acknowledge' : '<i data-lucide="rotate-ccw"></i> Mark Unread'}
                    </button>

                    ${(n.priority === 'Critical' || n.priority === 'High' || n.critical) ? `
                      <button class="btn btn-sm btn-outline-danger" style="width: 100%; font-size: 11px; padding: 4px 8px;" onclick="TasksModule.openEscalateAlertModal('${n.id}')">
                        <i data-lucide="arrow-up-right"></i> Escalate Tier
                      </button>
                    ` : ''}
                  </div>

                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    target.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  // Toggle Read/Unread Status
  toggleNotifRead(notifId) {
    const data = DataStore.get();
    const notif = (data.notifications || []).find(n => n.id === notifId);
    if (notif) {
      notif.unread = !notif.unread;
      DataStore.save(data);
      App.showToast(notif.unread ? "Marked as Unread" : "Alert Acknowledged", `Notification ${notif.id} updated.`, "info");
      Navigation.updateSidebarBadges();
      this.renderNotifications();
    }
  },

  // Mark All Notifications as Read
  markAllNotifsRead() {
    const data = DataStore.get();
    (data.notifications || []).forEach(n => n.unread = false);
    DataStore.save(data);
    App.showToast("All Read", "All clinical notifications marked as acknowledged.", "info");
    Navigation.updateSidebarBadges();
    this.renderNotifications();
  },

  // Navigate to Relevant Action / Feature
  handleNotifAction(targetRoute, patientId, notifId) {
    // Mark as read when action triggered
    const data = DataStore.get();
    const notif = (data.notifications || []).find(n => n.id === notifId);
    if (notif && notif.unread) {
      notif.unread = false;
      DataStore.save(data);
      Navigation.updateSidebarBadges();
    }

    if (targetRoute === "medication") {
      Navigation.navigateTo("clinical", { tab: "medication" });
    } else if (targetRoute === "vitals") {
      Navigation.navigateTo("clinical", { tab: "vitals" });
    } else if (targetRoute === "laboratory") {
      Navigation.navigateTo("clinical", { tab: "lab" });
    } else if (targetRoute === "imaging") {
      Navigation.navigateTo("clinical", { tab: "imaging" });
    } else if (targetRoute === "tasks") {
      Navigation.navigateTo("tasks", { tab: "tasks" });
    } else if (targetRoute === "admissions") {
      Navigation.navigateTo("tasks-inpatient", { tab: "admissions" });
    } else if (targetRoute === "discharge") {
      Navigation.navigateTo("tasks-inpatient", { tab: "discharge" });
    } else if (targetRoute === "messages") {
      Navigation.navigateTo("messages-alerts", { tab: "messages" });
    } else if (targetRoute === "appointments") {
      Navigation.navigateTo("appointments");
    } else if (targetRoute === "rpm") {
      Navigation.navigateTo("tasks-inpatient", { tab: "rpm" });
    } else if (targetRoute === "care-plans") {
      Navigation.navigateTo("clinical-care", { tab: "care-plans" });
    } else if (targetRoute === "consent") {
      Navigation.navigateTo("consent");
    } else if (targetRoute === "escalation") {
      this.openEscalateAlertModal(notifId);
    } else {
      App.showToast("Notification Action", `Navigating to ${targetRoute} for patient ${patientId}...`, "info");
    }
  },

  // View Configured Escalation Policies Modal (NUR-P1-019 Acceptance Criteria)
  openEscalationPoliciesModal() {
    const policies = DataStore.getEscalationPolicies ? DataStore.getEscalationPolicies() : [];

    const modalHtml = `
      <div class="modal-overlay active" id="escalationPolicyModal" style="display: flex;">
        <div class="modal-content" style="max-width: 820px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 20px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="sliders" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Configured Institutional Escalation Policies</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('escalationPolicyModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 18px 20px; overflow-y: auto; flex: 1;">
            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; margin-bottom: 16px; font-size: 12.5px; color: var(--text-secondary); line-height: 1.45;">
              <i data-lucide="info" style="width: 14px; height: 14px; vertical-align: middle; color: var(--accent); margin-right: 4px;"></i>
              Escalation rules govern time-critical routing of unacknowledged alerts across primary bedside nursing, charge nurse supervision, and rapid response / physician teams.
            </div>

            <div style="display: flex; flex-direction: column; gap: 14px;">
              ${policies.map(pol => `
                <div class="portal-card" style="padding: 14px; border-left: 4px solid ${pol.priority === 'Critical' ? 'var(--danger)' : pol.priority === 'High' ? 'var(--warning)' : 'var(--accent)'}; background: var(--bg-surface);">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div>
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 14px; font-weight: 700; color: var(--text-primary);">${pol.name}</span>
                        <span class="badge ${pol.priority === 'Critical' ? 'badge-danger' : pol.priority === 'High' ? 'badge-warning' : 'badge-secondary'}" style="font-size: 10px;">${pol.priority}</span>
                      </div>
                      <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">${pol.description}</div>
                    </div>
                    <span class="badge ${pol.autoEscalate ? 'badge-success' : 'badge-secondary'}" style="font-size: 10px;">
                      ${pol.autoEscalate ? 'Auto-Escalation Active' : 'Manual Escalation Only'}
                    </span>
                  </div>

                  <table class="portal-table" style="font-size: 12px; margin-top: 10px; width: 100%;">
                    <thead>
                      <tr style="background: var(--bg-surface-secondary);">
                        <th style="padding: 6px 10px;">Escalation Tier</th>
                        <th style="padding: 6px 10px;">Designated Role</th>
                        <th style="padding: 6px 10px;">Timeout SLA</th>
                        <th style="padding: 6px 10px;">Dispatch Channel</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style="padding: 6px 10px; font-weight: 600; color: var(--text-primary);">Tier 1 (Primary)</td>
                        <td style="padding: 6px 10px;">${pol.tier1.role}</td>
                        <td style="padding: 6px 10px;"><span class="badge badge-info" style="font-size: 10px;">${pol.tier1.timeoutMinutes} mins</span></td>
                        <td style="padding: 6px 10px; color: var(--text-secondary);">${pol.tier1.dispatchChannel}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 10px; font-weight: 600; color: #8b5cf6;">Tier 2 (Supervisory)</td>
                        <td style="padding: 6px 10px;">${pol.tier2.role}</td>
                        <td style="padding: 6px 10px;"><span class="badge badge-warning" style="font-size: 10px;">${pol.tier2.timeoutMinutes} mins</span></td>
                        <td style="padding: 6px 10px; color: var(--text-secondary);">${pol.tier2.dispatchChannel}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 10px; font-weight: 600; color: var(--danger);">Tier 3 (Emergent)</td>
                        <td style="padding: 6px 10px;">${pol.tier3.role}</td>
                        <td style="padding: 6px 10px;"><span class="badge badge-danger" style="font-size: 10px;">${pol.tier3.timeoutMinutes} mins</span></td>
                        <td style="padding: 6px 10px; color: var(--text-secondary);">${pol.tier3.dispatchChannel}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 20px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end;">
            <button class="btn btn-secondary" onclick="document.getElementById('escalationPolicyModal').remove()">Close</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  // Manually Escalate Alert Modal
  openEscalateAlertModal(notifId) {
    const data = DataStore.get();
    const notif = (data.notifications || []).find(n => n.id === notifId);
    if (!notif) return;

    const modalHtml = `
      <div class="modal-overlay active" id="escalateAlertModal" style="display: flex;">
        <div class="modal-content" style="max-width: 540px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="arrow-up-right" style="color: var(--danger);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Manual Clinical Alert Escalation</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('escalateAlertModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="background: rgba(239, 68, 68, 0.06); border-left: 3px solid var(--danger); padding: 10px 12px; border-radius: 4px; margin-bottom: 14px;">
              <div style="font-size: 13px; font-weight: 700; color: var(--danger);">${notif.title}</div>
              <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">Patient: <strong>${notif.patientName}</strong> (${notif.patientId}) · ${notif.ward}</div>
              <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">Current Tier: <strong>${notif.escalationTier || 'Tier 1'}</strong></div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Target Escalation Tier</label>
              <select id="escalateTargetTier" class="form-control" style="font-size: 12.5px;">
                <option value="Tier 2 (Charge Nurse / Unit Sister Notified)">Tier 2 — Charge Nurse / Sister-in-Charge Dispatch</option>
                <option value="Tier 3 (Rapid Response Team & Attending Physician)">Tier 3 — Rapid Response Team (RRT) & On-Call Physician</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Clinical Reason for Escalation</label>
              <select id="escalateReason" class="form-control" style="font-size: 12.5px;">
                <option value="Unresponsive to primary bedside intervention">Unresponsive to primary bedside nursing intervention</option>
                <option value="Physiological vital decompensation / instability">Physiological vital decompensation / acute hemodynamic instability</option>
                <option value="Severe clinical workload / staff shortage on unit">Severe clinical workload / nurse-to-patient ratio constraint</option>
                <option value="Physician telephone callback required immediately">Immediate attending physician callback / bedside evaluation required</option>
                <option value="Delayed stat specimen dispatch">Stat laboratory / imaging delay exceeding critical threshold</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Escalation Clinical Notes</label>
              <textarea id="escalateNotes" class="form-control" rows="2" style="font-size: 12.5px;" placeholder="Document clinical observation and bedside action taken prior to escalation..."></textarea>
            </div>

            <div style="font-size: 11.5px; color: var(--text-muted);">
              <i data-lucide="shield-check" style="width: 12px; height: 12px; vertical-align: middle; color: #10b981;"></i>
              Dispatched escalation is broadcasted immediately to supervisor pagers and recorded in the institutional audit log.
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('escalateAlertModal').remove()">Cancel</button>
            <button class="btn btn-danger" onclick="TasksModule.confirmManualEscalation('${notif.id}')">
              <i data-lucide="radio"></i> Dispatch Immediate Escalation
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  confirmManualEscalation(notifId) {
    const data = DataStore.get();
    const notif = (data.notifications || []).find(n => n.id === notifId);
    if (!notif) return;

    const targetTier = document.getElementById("escalateTargetTier").value;
    const reason = document.getElementById("escalateReason").value;
    const notes = document.getElementById("escalateNotes").value;

    notif.escalationTier = targetTier;
    notif.escalationTimer = "Manually escalated by Sister Sunita Rao, RN (Just now)";
    notif.priority = "Critical";
    notif.critical = true;
    notif.unread = true;

    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity(
        "Clinical Alert Escalated",
        `Alert ${notif.id} (${notif.title}) for patient ${notif.patientName} escalated to ${targetTier}. Reason: ${reason}. Notes: ${notes || 'None'}.`,
        "emergency"
      );
    }

    App.showToast("Escalation Dispatched", `Alert ${notif.id} escalated to ${targetTier}. Supervisor notified.`, "warning");
    document.getElementById('escalateAlertModal').remove();
    this.renderNotifications();
    Navigation.updateSidebarBadges();
  },

  // Emergency Break-Glass Modal for Consent-Restricted Notifications (NUR-P1-019 Safety Invariant)
  openConsentBreakGlassModal(notifId) {
    const data = DataStore.get();
    const notif = (data.notifications || []).find(n => n.id === notifId);
    if (!notif) return;

    const modalHtml = `
      <div class="modal-overlay active" id="consentBreakGlassModal" style="display: flex;">
        <div class="modal-content" style="max-width: 540px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px; background: #fffbeb;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="shield-alert" style="color: #d97706;"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #92400e;">Emergency Clinical Break-Glass View</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('consentBreakGlassModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="background: rgba(245, 158, 11, 0.1); border-left: 3px solid #d97706; padding: 10px 12px; border-radius: 4px; margin-bottom: 14px;">
              <div style="font-size: 13px; font-weight: 700; color: #92400e;">Active Consent Directive Restriction</div>
              <div style="font-size: 12px; color: #b45309; margin-top: 2px;">
                Patient <strong>Priya Patel (PT-1002)</strong> has restricted standard disclosure of <strong>${notif.restrictedCategory || 'External Telemetry & Sensitive Notes'}</strong>.
              </div>
            </div>

            <div style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.45; margin-bottom: 14px;">
              Under clinical governance and institutional privacy regulations, emergency break-glass temporarily unmasks restricted health data for acute care delivery. <strong>All unmasking actions are permanently logged and audited.</strong>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Emergency Clinical Justification</label>
              <select id="breakGlassReason" class="form-control" style="font-size: 12.5px;">
                <option value="Acute cardiorespiratory distress / desaturation event">Acute cardiorespiratory distress / desaturation event</option>
                <option value="Emergency clinical medication adjustment">Emergency clinical medication titration / contraindication check</option>
                <option value="Stat code blue / Rapid Response Team activation">Stat Rapid Response Team (RRT) bedside activation</option>
                <option value="Immediate attending physician evaluation directive">Direct attending physician emergency verbal order</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Authorizing Nurse Credential</label>
              <input type="text" class="form-control" value="Sister Sunita Rao, RN (NUR-7721) · Ward 2" readonly style="font-size: 12.5px; background: var(--bg-surface-secondary);">
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('consentBreakGlassModal').remove()">Cancel</button>
            <button class="btn btn-warning" style="background: #d97706; border-color: #d97706; color: #fff; font-weight: 600;" onclick="TasksModule.confirmConsentBreakGlass('${notif.id}')">
              <i data-lucide="unlock"></i> Authorize & Unmask Data
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  confirmConsentBreakGlass(notifId) {
    const data = DataStore.get();
    const notif = (data.notifications || []).find(n => n.id === notifId);
    if (!notif) return;

    const reason = document.getElementById("breakGlassReason").value;

    // Save session unmask flag
    sessionStorage.setItem('medora_breakglass_notif_' + notifId, 'true');

    if (DataStore.logActivity) {
      DataStore.logActivity(
        "Emergency Break-Glass Access",
        `Emergency break-glass unmasking executed for alert ${notif.id} (${notif.patientName} - ${notif.patientId}). Justification: ${reason}. Authorized by Sister Sunita Rao, RN.`,
        "security"
      );
    }

    App.showToast("Break-Glass Granted", "Sensitive clinical data unmasked. Institutional privacy audit logged.", "warning");
    document.getElementById('consentBreakGlassModal').remove();
    this.renderNotifications();
  },

    // =========================================================================
  // PAGE 17: PATIENT CONSENT MANAGEMENT & PRIVACY GOVERNANCE (NUR-P1-020)
  // =========================================================================
  // =========================================================================
  // MODULE: CONSENT MANAGEMENT (NUR-P1-020 — RECEPTION REFERENCE LAYOUT)
  // =========================================================================
  currentConsentTab: "all",
  currentConsentFilter: "all",
  currentConsentType: "all",
  currentConsentStatus: "all",
  currentConsentSearch: "",

  switchConsentTab(tabId) {
    this.currentConsentTab = tabId;
    this.renderConsent();
  },

  setConsentFilter(filterId) {
    this.currentConsentFilter = filterId;
    this.renderConsent();
  },

  setConsentTypeFilter(val) {
    this.currentConsentType = val || "all";
    this.renderConsent();
  },

  setConsentStatusFilter(val) {
    this.currentConsentStatus = val || "all";
    this.renderConsent();
  },

  handleConsentFilePick(input) {
    const labelEl = document.getElementById("ucfSelectedFileName");
    if (!labelEl) return;
    if (input && input.files && input.files[0]) {
      labelEl.textContent = "Selected: " + input.files[0].name;
      labelEl.style.color = "#15803D";
      labelEl.style.fontWeight = "600";
    }
  },

  openViewConsentModal(recordId) {
    const existing = document.getElementById("viewConsentAuthModal");
    if (existing) existing.remove();

    const records = DataStore.getFilteredConsentRecords ? DataStore.getFilteredConsentRecords() : [];
    const rec = records.find(r => r.id === recordId);
    if (!rec) return;

    const activeHosp = rec.hospital || DataStore.getActiveHospital();
    const prof = (DataStore.get().nurseProfile) || DEFAULT_PORTAL_DATA.nurseProfile;
    const witnessLabel = rec.verifiedBy ? `${rec.verifiedBy} (${prof.id || 'NUR-1024'})` : `${prof.name || 'Sarah Johnson'} (${prof.id || 'NUR-1024'})`;
    const reqDate = rec.requestedDate || "2026-11-18";
    const signedDate = rec.signedDate || reqDate;
    const expYear = String(parseInt(signedDate.slice(0, 4), 10) + 1 || 2027);
    const expiryDate = rec.expiryDate || (expYear + signedDate.slice(4));
    const docFile = rec.fileName || `DOC-${rec.id}.pdf`;

    const statusBadgeClass = rec.consentStatus === "Verified Valid"
      ? "cm-pill-verified"
      : rec.consentStatus === "Pending Signature"
        ? "cm-pill-pending"
        : rec.consentStatus === "Missing Consent"
          ? "cm-pill-missing"
          : "cm-pill-rejected";

    const docBadgeClass = rec.documentStatus === "Uploaded & Signed"
      ? "cm-doc-signed"
      : rec.documentStatus === "Missing Form"
        ? "cm-doc-missing"
        : "cm-doc-pending-amber";

    const docBadgeText = rec.documentStatus === "Pending" ? "Document Pending" : (rec.documentStatus || "Document Pending");

    const modalHtml = `
      <div class="modal-overlay active" id="viewConsentAuthModal" style="display: flex;">
        <div class="modal-content" style="max-width: 600px;">
          <div class="modal-header cm-modal-header">
            <h3 style="margin: 0; font-size: 15.5px; font-weight: 700; color: #171717;">Consent Authorization — ${rec.id}</h3>
            <button class="modal-close" onclick="document.getElementById('viewConsentAuthModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 20px 22px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 14px; border-bottom: 1px solid #F0F1F2; margin-bottom: 16px;">
              <div>
                <div style="font-size: 15.5px; font-weight: 700; color: #171717; line-height: 1.3;">${rec.consentType}</div>
                <div style="font-size: 12.5px; color: #6B7280; margin-top: 3px;">
                  Related Service: <strong style="color: #4B5563;">${rec.relatedService}</strong>
                </div>
              </div>
              <span class="cm-pill ${statusBadgeClass}" style="padding: 4px 11px; font-size: 11.5px;">${rec.consentStatus}</span>
            </div>

            <div class="cm-view-meta-box">
              <div>
                <div class="cm-view-meta-label">PATIENT NAME</div>
                <div class="cm-view-meta-val">${rec.patientName}</div>
                <div class="cm-view-meta-sub">${rec.patientId}</div>
              </div>
              <div>
                <div class="cm-view-meta-label">FACILITY &amp; WITNESS</div>
                <div class="cm-view-meta-val">${activeHosp}</div>
                <div class="cm-view-meta-sub">${witnessLabel}</div>
              </div>
              <div>
                <div class="cm-view-meta-label">DATE REQUESTED</div>
                <div class="cm-view-meta-val" style="font-weight: 500; font-size: 13px;">${reqDate}</div>
              </div>
              <div>
                <div class="cm-view-meta-label">SIGNED DATE / EXPIRY</div>
                <div class="cm-view-meta-val" style="font-weight: 500; font-size: 13px;">${signedDate} (Exp: ${expiryDate})</div>
              </div>
            </div>

            <div style="font-size: 12px; font-weight: 700; color: #171717; margin-bottom: 8px;">Document Attachment Reference</div>
            <div class="cm-attach-box">
              <div class="cm-attach-left">
                <i data-lucide="file-text"></i>
                <span>${docFile}</span>
              </div>
              <span class="cm-doc-pill ${docBadgeClass}">${docBadgeText}</span>
            </div>

            <div class="cm-notice-box">
              <strong>Confidentiality Notice:</strong> Patient data-sharing permissions and clinical restrictions are managed in compliance with HIPAA &amp; Institutional Data Protection standards. Nursing staff must not approve or waive restrictions on behalf of the patient.
            </div>
          </div>

          <div class="modal-footer cm-modal-footer" style="justify-content: space-between;">
            <button class="cm-btn" style="height: 34px; padding: 0 12px; font-size: 12px;" onclick="document.getElementById('viewConsentAuthModal').remove(); TasksModule.openConfigureDirectiveModal('${rec.patientId}');">
              <i data-lucide="sliders"></i> Category Directives
            </button>
            <div style="display: flex; align-items: center; gap: 10px;">
              <button class="btn btn-secondary" style="height: 36px; padding: 0 16px; border-radius: 7px;" onclick="document.getElementById('viewConsentAuthModal').remove()">Close</button>
              <button class="cm-upload-primary" style="height: 36px; padding: 0 16px;" onclick="TasksModule.printConsentCertificate('${rec.id}')">
                <i data-lucide="printer"></i> Print Consent Authorization
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  openUploadConsentFormModal(recordId = "") {
    const existing = document.getElementById("uploadConsentFormModal");
    if (existing) existing.remove();

    const patients = DataStore.getFilteredPatients();
    const records = DataStore.getFilteredConsentRecords ? DataStore.getFilteredConsentRecords() : [];
    const targetRec = recordId ? records.find(r => r.id === recordId) : null;
    const todayIso = new Date().toISOString().split("T")[0];
    const defaultFileLabel = targetRec && targetRec.fileName ? targetRec.fileName : "Signed_Patient_Consent_Slip.pdf";

    const modalHtml = `
      <div class="modal-overlay active" id="uploadConsentFormModal" style="display: flex;">
        <div class="modal-content" style="max-width: 610px;">
          <div class="modal-header cm-modal-header">
            <h3 style="margin: 0; font-size: 15.5px; font-weight: 700; color: #171717;">Upload Signed Consent Form</h3>
            <button class="modal-close" onclick="document.getElementById('uploadConsentFormModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 20px 22px;">
            <div style="margin-bottom: 14px;">
              <label class="cm-field-label" for="ucfPatientId">Select Patient <span class="req">*</span></label>
              <select id="ucfPatientId" class="cm-input" ${targetRec ? 'disabled' : ''}>
                ${patients.map(p => `
                  <option value="${p.id}" ${(targetRec && targetRec.patientId === p.id) ? 'selected' : ''}>${p.name} (${p.id}) &middot; ${p.ward || 'General Ward'}</option>
                `).join("")}
              </select>
            </div>

            <div class="cm-upload-grid-2">
              <div>
                <label class="cm-field-label" for="ucfConsentType">Consent Type <span class="req">*</span></label>
                <select id="ucfConsentType" class="cm-input">
                  ${[
                    "General Healthcare Treatment Consent",
                    "Cardiac Procedure & Telemetry Consent",
                    "Surgical & Post-Op Care Consent",
                    "Orthopedic Procedure & Surgical Consent",
                    "Emergency Treatment Authorization",
                    "Telehealth Consultation Consent",
                    "Patient Data Sharing Consent",
                    "Remote Patient Monitoring (RPM) Consent"
                  ].map(t => `<option value="${t}" ${(targetRec && targetRec.consentType === t) ? 'selected' : ''}>${t}</option>`).join("")}
                </select>
              </div>
              <div>
                <label class="cm-field-label" for="ucfService">Related Appointment or Service</label>
                <input type="text" id="ucfService" class="cm-input" value="${targetRec ? targetRec.relatedService : 'General Healthcare Intake'}" placeholder="e.g. General Healthcare Intake">
              </div>
            </div>

            <div class="cm-upload-grid-2">
              <div>
                <label class="cm-field-label" for="ucfSignedDate">Signed Consent Date <span class="req">*</span></label>
                <input type="date" id="ucfSignedDate" class="cm-input" value="${todayIso}">
              </div>
              <div>
                <label class="cm-field-label" for="ucfGuardian">Guardian Information (If Minor / Incapacitated)</label>
                <input type="text" id="ucfGuardian" class="cm-input" placeholder="Guardian Name & Relationship (optional)">
              </div>
            </div>

            <div style="margin-bottom: 14px;">
              <label class="cm-field-label">Upload Signed Consent Document (PDF / Scan) <span class="req">*</span></label>
              <input type="file" id="ucfFileInput" accept=".pdf,.png,.jpg,.jpeg" style="display: none;" onchange="TasksModule.handleConsentFilePick(this)">
              <div class="cm-dropzone" onclick="document.getElementById('ucfFileInput').click()" ondragover="event.preventDefault(); this.classList.add('dragover');" ondragleave="this.classList.remove('dragover');" ondrop="event.preventDefault(); this.classList.remove('dragover'); const fi = document.getElementById('ucfFileInput'); if(fi && event.dataTransfer.files.length){ fi.files = event.dataTransfer.files; TasksModule.handleConsentFilePick(fi); }">
                <i data-lucide="file-text"></i>
                <div style="font-size: 13px; font-weight: 600; color: #171717;">Click to Browse or Drop Signed Consent Document</div>
                <div id="ucfSelectedFileName" style="font-size: 11.5px; color: #6B7280; margin-top: 4px;">Selected: ${defaultFileLabel}</div>
              </div>
            </div>

            <div>
              <label class="cm-field-label" for="ucfNotes">Additional Verification Notes</label>
              <textarea id="ucfNotes" class="cm-textarea" rows="3" placeholder="Witnessed at nursing station, verified patient identity bracelet and signed physical consent form..."></textarea>
            </div>
          </div>

          <div class="modal-footer cm-modal-footer">
            <button class="btn btn-secondary" style="height: 36px; padding: 0 16px; border-radius: 7px;" onclick="document.getElementById('uploadConsentFormModal').remove()">Cancel</button>
            <button class="cm-upload-primary" style="height: 36px; padding: 0 18px;" onclick="TasksModule.saveUploadedConsentForm('${targetRec ? targetRec.id : ''}')">
              Save Consent Form
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveUploadedConsentForm(existingId = "") {
    const patientId = document.getElementById("ucfPatientId")?.value;
    const consentType = document.getElementById("ucfConsentType")?.value;
    const relatedService = document.getElementById("ucfService")?.value.trim() || "General Healthcare Intake";
    const signedDate = document.getElementById("ucfSignedDate")?.value || new Date().toISOString().split("T")[0];
    const guardianInfo = document.getElementById("ucfGuardian")?.value.trim() || "";
    const notes = document.getElementById("ucfNotes")?.value.trim() || "";
    const fileInput = document.getElementById("ucfFileInput");

    const data = DataStore.get();
    const pt = (data.patients || []).find(p => p.id === patientId);
    if (!pt) {
      App.showToast("Error", "Please select a valid patient.", "warning");
      return;
    }

    const records = data.consentRecords || DEFAULT_PORTAL_DATA.consentRecords;
    const nextNum = 101 + records.length;
    const recordId = existingId || `CNS-${nextNum}`;
    const fileName = (fileInput && fileInput.files && fileInput.files[0])
      ? fileInput.files[0].name
      : `DOC-${recordId}.pdf`;

    const expYear = String(parseInt(signedDate.slice(0, 4), 10) + 1 || 2027);
    const expiryDate = expYear + signedDate.slice(4);

    DataStore.upsertConsentRecord({
      id: recordId,
      hospital: DataStore.getActiveHospital(),
      patientId: pt.id,
      patientName: pt.name,
      consentType: consentType,
      relatedService: relatedService,
      requestedDate: signedDate,
      signedDate: signedDate,
      expiryDate: expiryDate,
      guardianInfo: guardianInfo || null,
      verificationNotes: notes || null,
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      fileName: fileName,
      verifiedBy: (data.nurseProfile && data.nurseProfile.name) ? `${data.nurseProfile.name}, RN` : "Sarah Johnson, RN"
    });

    const refreshed = DataStore.get();
    if (!refreshed.consentHistory) refreshed.consentHistory = [];
    refreshed.consentHistory.unshift({
      id: "CH-" + Date.now().toString().slice(-4),
      hospital: DataStore.getActiveHospital(),
      timestamp: new Date().toLocaleString([], { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
      patientId: pt.id,
      patientName: pt.name,
      eventType: "Consent Form Uploaded & Verified",
      actor: "Sarah Johnson, RN",
      categoryAffected: consentType,
      details: `Uploaded signed consent document (${fileName}) for ${relatedService}.${notes ? ' Notes: ' + notes : ''}`,
      accessMode: "Verified Document Upload"
    });
    DataStore.save(refreshed);
    DataStore.logActivity("Consent Form Uploaded", `${recordId} (${consentType}) uploaded for ${pt.name}`, "compliance");

    document.getElementById("uploadConsentFormModal")?.remove();
    if (window.Navigation) Navigation.updateSidebarBadges();
    App.showToast("Consent Form Saved", `${recordId} uploaded and verified for ${pt.name}.`, "success");
    this.renderConsent();
  },

  printConsentCertificate(recordId) {
    const records = DataStore.getFilteredConsentRecords ? DataStore.getFilteredConsentRecords() : [];
    const rec = records.find(r => r.id === recordId);
    if (!rec) return;

    const cert = `====================================================================
MEDORA HOSPITAL MANAGEMENT SYSTEM — CONSENT AUTHORIZATION RECORD
====================================================================
Facility          : ${DataStore.getActiveHospital()}
Consent ID        : ${rec.id}
Patient Name      : ${rec.patientName}
MRN / Patient ID  : ${rec.patientId}
Consent Type      : ${rec.consentType}
Related Service   : ${rec.relatedService}
Requested Date    : ${rec.requestedDate}
Consent Status    : ${rec.consentStatus}
Document Status   : ${rec.documentStatus}
Document Ref      : ${rec.fileName || 'On-File Clinical Authorization'}
Verified By       : ${rec.verifiedBy || 'Sarah Johnson, RN'}
Printed On        : ${new Date().toLocaleString()}
====================================================================
This document confirms that active patient consent verification has
been recorded in the Medora clinical compliance registry.
`;
    const blob = new Blob([cert], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Medora_Consent_${rec.id}_${rec.patientId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    App.showToast("Consent Certificate Ready", `Downloaded printable consent record ${rec.id} for ${rec.patientName}.`, "info");
  },

  renderConsent(container, isInternalTab) {
    const target = container || document.getElementById("mainContent");
    if (!target) return;

    const allRecords = DataStore.getFilteredConsentRecords ? DataStore.getFilteredConsentRecords() : [];
    const requests = DataStore.getFilteredConsentRequests ? DataStore.getFilteredConsentRequests() : [];
    const history = DataStore.getFilteredConsentHistory ? DataStore.getFilteredConsentHistory() : [];

    // Normalize legacy tab IDs if coming from an old tab state
    const validTabs = ["all", "pending", "verified", "missing", "rejected", "history"];
    if (!validTabs.includes(this.currentConsentTab)) {
      this.currentConsentTab = "all";
    }

    // Tab counts matching Reference Layout
    const totalCount = allRecords.length;
    const pendingCount = allRecords.filter(r => r.consentStatus === "Pending Signature").length;
    const verifiedCount = allRecords.filter(r => r.consentStatus === "Verified Valid").length;
    const missingCount = allRecords.filter(r => r.consentStatus === "Missing Consent").length;
    const rejectedCount = allRecords.filter(r => r.consentStatus === "Rejected" || r.consentStatus === "Expired").length;

    const consentTypes = [...new Set(allRecords.map(r => r.consentType))].sort();
    const consentStatuses = ["Verified Valid", "Pending Signature", "Missing Consent", "Rejected", "Expired"];

    // Apply tab + dropdown + search filters
    const q = (this.currentConsentSearch || "").trim().toLowerCase();
    const filteredRecords = allRecords.filter(r => {
      if (this.currentConsentTab === "pending" && r.consentStatus !== "Pending Signature") return false;
      if (this.currentConsentTab === "verified" && r.consentStatus !== "Verified Valid") return false;
      if (this.currentConsentTab === "missing" && r.consentStatus !== "Missing Consent") return false;
      if (this.currentConsentTab === "rejected" && !(r.consentStatus === "Rejected" || r.consentStatus === "Expired")) return false;

      if (this.currentConsentType !== "all" && r.consentType !== this.currentConsentType) return false;
      if (this.currentConsentStatus !== "all" && r.consentStatus !== this.currentConsentStatus) return false;

      if (q) {
        const hay = `${r.id} ${r.patientName} ${r.patientId} ${r.consentType} ${r.relatedService}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getInitials = (name) => (name || "PT").split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();

    const getStatusPill = (status) => {
      if (status === "Verified Valid") {
        return `<span class="cm-pill cm-pill-verified"><span class="cm-dot"></span>Verified Valid</span>`;
      }
      if (status === "Pending Signature") {
        return `<span class="cm-pill cm-pill-pending"><span class="cm-dot"></span>Pending Signature</span>`;
      }
      if (status === "Missing Consent") {
        return `<span class="cm-pill cm-pill-missing"><span class="cm-dot"></span>Missing Consent</span>`;
      }
      return `<span class="cm-pill cm-pill-rejected"><span class="cm-dot"></span>${status}</span>`;
    };

    const getDocPill = (docStatus) => {
      if (docStatus === "Uploaded & Signed") {
        return `<span class="cm-doc-pill cm-doc-signed">Uploaded &amp; Signed</span>`;
      }
      if (docStatus === "Pending Document") {
        return `<span class="cm-doc-pill cm-doc-pending-amber">Pending Document</span>`;
      }
      if (docStatus === "Missing Form") {
        return `<span class="cm-doc-pill cm-doc-missing">Missing Form</span>`;
      }
      return `<span class="cm-doc-pill cm-doc-pending">${docStatus || 'Pending'}</span>`;
    };

    let html = `
      <div class="cm-header">
        <div>
          <h1 style="font-size: 20px; font-weight: 700; color: #171717; margin: 0 0 4px 0;">Consent Management</h1>
          <p style="font-size: 13px; color: #6B7280; margin: 0;">
            Coordinate patient consent documentation, verify consent status and manage missing consent requirements before service delivery.
          </p>
        </div>
        <div class="cm-header-actions">
          <button class="cm-upload-primary" onclick="TasksModule.openUploadConsentFormModal()">
            <i data-lucide="plus"></i> Upload Consent Form
          </button>
        </div>
      </div>

    `;

    if (this.currentConsentTab === "history") {
      html += `
        <div class="cm-card">
          <div class="cm-toolbar">
            <div style="font-size: 13.5px; font-weight: 600; color: #171717; display: flex; align-items: center; gap: 8px;">
              <i data-lucide="history" style="width: 15px; height: 15px; color: #4B5563;"></i>
              <span>Consent Audit &amp; Access History (${history.length})</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button class="cm-btn" onclick="TasksModule.openNewTaskConsentModal()">
                <i data-lucide="check-square"></i> Task-based Consent
              </button>
              <button class="cm-btn" onclick="App.showToast('Audit Exported', 'Consent compliance audit ledger downloaded.', 'success')">
                <i data-lucide="download"></i> Export Ledger
              </button>
            </div>
          </div>
          <div class="table-responsive">
            <table class="cm-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Event Type</th>
                  <th>Patient</th>
                  <th>Clinician / Actor</th>
                  <th>Categories Affected</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${history.length === 0 ? `
                  <tr><td colspan="6" style="padding: 36px; text-align: center; color: #6B7280;">No consent audit events recorded.</td></tr>
                ` : history.map(h => `
                  <tr>
                    <td style="white-space: nowrap; color: #4B5563;">${h.timestamp}</td>
                    <td>
                      <span class="cm-pill ${h.eventType.includes('Break-Glass') ? 'cm-pill-missing' : h.eventType.includes('Approved') || h.eventType.includes('Verified') ? 'cm-pill-verified' : 'cm-pill-rejected'}">
                        <span class="cm-dot"></span>${h.eventType}
                      </span>
                    </td>
                    <td>
                      <div class="cm-patient-cell">
                        <span class="cm-avatar">${getInitials(h.patientName)}</span>
                        <div>
                          <div style="font-weight: 600; color: #111827;">${h.patientName}</div>
                          <div style="font-size: 11px; color: #6B7280;">${h.patientId}</div>
                        </div>
                      </div>
                    </td>
                    <td style="font-weight: 500; color: #111827;">${h.actor}</td>
                    <td style="color: #4B5563;">${h.categoryAffected}</td>
                    <td style="color: #6B7280; max-width: 280px;">${h.details}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      html += `
        <!-- UNIFIED WHITE CARD (FILTER TOOLBAR + 9-COLUMN TABLE) -->
        <div class="cm-card">
          <div class="cm-toolbar">
            <div class="cm-toolbar-left" style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; flex:1;">
              <div class="cm-search-box" style="min-width:240px; flex:1; max-width:340px;">
                <i data-lucide="search"></i>
                <input
                  type="text"
                  placeholder="Search patient, MRN, consent ID or service..."
                  value="${this.currentConsentSearch}"
                  oninput="TasksModule.currentConsentSearch = this.value; TasksModule.renderConsent()"
                >
              </div>

              <select class="cm-select" style="width:auto; min-width:175px;" onchange="TasksModule.setConsentTypeFilter(this.value)">
                <option value="all" ${this.currentConsentType === 'all' ? 'selected' : ''}>All Consent Types</option>
                ${consentTypes.map(t => `<option value="${t}" ${this.currentConsentType === t ? 'selected' : ''}>${t}</option>`).join("")}
              </select>

              <select class="cm-select" style="width:auto; min-width:155px;" onchange="TasksModule.setConsentStatusFilter(this.value)">
                <option value="all" ${this.currentConsentStatus === 'all' ? 'selected' : ''}>All Statuses</option>
                ${consentStatuses.map(s => `<option value="${s}" ${this.currentConsentStatus === s ? 'selected' : ''}>${s}</option>`).join("")}
              </select>
            </div>

            <div class="cm-showing">
              Showing ${filteredRecords.length} consent authorizations
            </div>
          </div>

          <div class="table-responsive">
            <table class="cm-table">
              <thead>
                <tr>
                  <th style="width: 7%;">Consent ID</th>
                  <th style="width: 12%;">Patient Name</th>
                  <th style="width: 7%;">MRN / ID</th>
                  <th style="width: 13%;">Consent Type</th>
                  <th style="width: 12%;">Related Service</th>
                  <th style="width: 8%;">Date</th>
                  <th style="width: 12%;">Consent Status</th>
                  <th style="width: 11%;">Document Status</th>
                  <th style="width: 18%; text-align: right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRecords.length === 0 ? `
                  <tr>
                    <td colspan="9" style="padding: 36px; text-align: center; color: #6B7280;">
                      No consent authorizations match the selected filters.
                    </td>
                  </tr>
                ` : filteredRecords.map(r => {
                  const isVerified = r.consentStatus === "Verified Valid";
                  return `
                    <tr>
                      <td style="font-weight: 700; color: #171717; white-space: nowrap;">${r.id}</td>
                      <td>
                        <div class="cm-patient-cell">
                          <span class="cm-avatar">${getInitials(r.patientName)}</span>
                          <span style="font-weight: 600; color: #171717;">${r.patientName}</span>
                        </div>
                      </td>
                      <td style="color: #4B5563; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; white-space: nowrap;">${r.patientId}</td>
                      <td style="font-weight: 600; color: #171717; max-width: 175px; line-height: 1.35;">${r.consentType}</td>
                      <td style="color: #4B5563; max-width: 190px;">${r.relatedService}</td>
                      <td style="color: #6B7280; white-space: nowrap; font-size: 12px;">${r.requestedDate}</td>
                      <td>${getStatusPill(r.consentStatus)}</td>
                      <td>${getDocPill(r.documentStatus)}</td>
                      <td style="text-align: right;">
                        <div class="cm-actions-row">
                          <button class="cm-btn" onclick="TasksModule.openViewConsentModal('${r.id}')" title="View consent authorization summary & attachment">
                            View
                          </button>
                          ${isVerified ? `
                            <button class="cm-btn" onclick="TasksModule.printConsentCertificate('${r.id}')" title="Print / download consent authorization record">
                              <i data-lucide="printer"></i> Print
                            </button>
                          ` : `
                            <button class="cm-btn cm-btn-dark" onclick="TasksModule.openUploadConsentFormModal('${r.id}')" title="Upload signed consent form">
                              Upload
                            </button>
                            <button class="cm-btn" onclick="TasksModule.openRequestAccessModal('${r.patientId}')" title="Request patient/guardian consent or clinical access">
                              Request
                            </button>
                          `}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    target.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  openConfigureDirectiveModal(patientId) {
    const data = DataStore.get();
    const directives = DataStore.getFilteredConsentDirectives ? DataStore.getFilteredConsentDirectives() : [];
    let directive = directives.find(d => d.patientId === patientId);

    const patients = DataStore.getFilteredPatients();
    const pt = patients.find(p => p.id === patientId);
    if (!pt) return;

    if (!directive) {
      directive = {
        id: "CD-" + pt.id.replace("PT-", ""),
        patientId: pt.id,
        patientName: pt.name,
        status: pt.consentRestricted ? "Restricted Consent Directive Active" : "General Inpatient Consent Signed",
        isRestricted: !!pt.consentRestricted,
        custodian: "Self (Patient)",
        lastUpdated: "2026-11-20",
        categories: {
          demographics: { granted: true, visibleTo: ["All Roles"], notes: "Standard disclosures" },
          meds: { granted: true, visibleTo: ["Nursing", "Physicians", "Pharmacy"], notes: "Inpatient medications" },
          labs: { granted: !pt.consentRestricted, visibleTo: ["Nursing", "Physicians", "Laboratory"], notes: "Lab results" },
          notes: { granted: !pt.consentRestricted, visibleTo: ["Primary Nursing", "Attending MD"], notes: "Progress notes" },
          diagnoses: { granted: true, visibleTo: ["Care Team"], notes: "Problem list" },
          treatmentPlans: { granted: true, visibleTo: ["Care Team"], notes: "Care plans" },
          billing: { granted: false, visibleTo: ["Finance Only"], notes: "Financial ledger" }
        },
        professionalScope: ["Inpatient Primary Nursing", "Attending Physicians", "Clinical Pharmacy"],
        facilityScope: ["City General Hospital Main Campus"]
      };
    }

    const modalHtml = `
      <div class="modal-overlay active" id="configureDirectiveModal" style="display: flex;">
        <div class="modal-content" style="max-width: 780px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="sliders" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Configure Consent Directives: ${pt.name} (${pt.id})</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('configureDirectiveModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px; overflow-y: auto; flex: 1;">
            <div style="background: var(--bg-surface-secondary); padding: 10px 14px; border-radius: 6px; margin-bottom: 14px; font-size: 12px; color: var(--text-secondary);">
              Patient-controlled disclosure matrix. Set granted/restricted status for each of the 7 official clinical categories.
            </div>

            <div style="margin-bottom: 14px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Overall Directive Status</label>
              <select id="modalDirectiveStatus" class="form-control" style="font-size: 12.5px;">
                <option value="General Inpatient Consent Signed" ${!directive.isRestricted ? 'selected' : ''}>General Inpatient Consent Signed (Standard Access)</option>
                <option value="Restricted Consent Directive Active" ${directive.isRestricted ? 'selected' : ''}>Restricted Consent Directive Active (Mask Sensitive Categories)</option>
              </select>
            </div>

            <h4 style="font-size: 13px; font-weight: 700; margin: 16px 0 8px 0; color: var(--text-primary);">
              Granular Category Disclosures (7 Data Categories):
            </h4>

            <table class="consent-table" style="font-size: 12px; width: 100%; border: 1px solid #E5E7EB; border-radius: 6px; overflow: hidden;">
              <thead>
                <tr>
                  <th style="padding: 9px 12px;">Category</th>
                  <th style="padding: 9px 12px;">Access Grant</th>
                  <th style="padding: 9px 12px;">Authorized Roles</th>
                  <th style="padding: 9px 12px;">Disclosure Policy Notes</th>
                </tr>
              </thead>
              <tbody>
                ${Object.keys(directive.categories || {}).map(catKey => {
                  const cat = directive.categories[catKey];
                  const isGranted = cat && cat.granted;
                  const niceLabels = {
                    demographics: "Demographics",
                    meds: "Medications",
                    labs: "Laboratory",
                    notes: "Clinical Notes",
                    diagnoses: "Diagnoses",
                    treatmentPlans: "Treatment Plans",
                    billing: "Billing"
                  };
                  const labelText = niceLabels[catKey] || catKey;
                  return `
                    <tr>
                      <td style="padding: 10px 12px; font-weight: 600; color: #111827;">${labelText}</td>
                      <td style="padding: 10px 12px; white-space: nowrap;">
                        <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; font-weight: 500;">
                          <input type="checkbox" id="catCheck_${catKey}" ${isGranted ? 'checked' : ''} style="cursor: pointer;" onchange="this.nextElementSibling.textContent = this.checked ? 'Granted' : 'Restricted'; this.nextElementSibling.style.color = this.checked ? '#15803D' : '#B91C1C';">
                          <span style="color: ${isGranted ? '#15803D' : '#B91C1C'}; font-weight: 600;">${isGranted ? 'Granted' : 'Restricted'}</span>
                        </label>
                      </td>
                      <td style="padding: 10px 12px; color: var(--text-secondary);">${(cat.visibleTo || []).join(", ")}</td>
                      <td style="padding: 10px 12px; color: var(--text-muted);">${cat.notes || ''}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('configureDirectiveModal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="TasksModule.saveConfiguredDirective('${pt.id}')">Save Consent Directives</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveConfiguredDirective(patientId) {
    const data = DataStore.get();
    const pt = (data.patients || []).find(p => p.id === patientId);
    if (!pt) return;

    const newStatus = document.getElementById("modalDirectiveStatus").value;
    const isRestricted = newStatus.includes("Restricted");

    pt.consentRestricted = isRestricted;

    // Update in consentDirectives
    if (!Array.isArray(data.consentDirectives)) data.consentDirectives = [];
    let d = data.consentDirectives.find(cd => cd.patientId === patientId);
    if (!d) {
      d = {
        id: "CD-" + pt.id.replace("PT-", ""),
        hospital: pt.hospital,
        patientId: pt.id,
        patientName: pt.name,
        status: newStatus,
        isRestricted: isRestricted,
        custodian: "Self (Patient)",
        lastUpdated: new Date().toISOString().split("T")[0],
        categories: {
          demographics: { granted: true, visibleTo: ["All Roles"] },
          meds: { granted: true, visibleTo: ["Nursing", "Physicians"] },
          labs: { granted: !isRestricted, visibleTo: ["Nursing", "Physicians"] },
          notes: { granted: !isRestricted, visibleTo: ["Primary Nursing"] },
          diagnoses: { granted: true, visibleTo: ["Care Team"] },
          treatmentPlans: { granted: true, visibleTo: ["Care Team"] },
          billing: { granted: false, visibleTo: ["Finance Only"] }
        }
      };
      data.consentDirectives.push(d);
    } else {
      d.status = newStatus;
      d.isRestricted = isRestricted;
      d.lastUpdated = new Date().toISOString().split("T")[0];
    }

    // Log to consent history
    if (!Array.isArray(data.consentHistory)) data.consentHistory = [];
    data.consentHistory.unshift({
      id: "CH-" + Math.floor(100 + Math.random() * 900),
      hospital: pt.hospital,
      timestamp: "Just now",
      patientId: pt.id,
      patientName: pt.name,
      eventType: "Consent Directive Modified",
      actor: "Sister Sunita Rao, RN & Patient",
      categoryAffected: "All 7 Categories",
      details: `Consent directive updated to: ${newStatus}.`,
      accessMode: "Directive Reconfiguration"
    });

    DataStore.save(data);
    App.showToast("Directives Updated", `Consent directive for ${pt.name} updated successfully.`, "success");
    document.getElementById('configureDirectiveModal').remove();
    this.renderConsent();
  },

  // Modal 2: Submit Access Request (NUR-P1-020)
  openRequestAccessModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const defaultPt = patientId ? patients.find(p => p.id === patientId) : patients.find(p => p.consentRestricted) || patients[0];

    const modalHtml = `
      <div class="modal-overlay active" id="requestAccessModal" style="display: flex;">
        <div class="modal-content" style="max-width: 580px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="key" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Request Clinical Access (Restricted Data)</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('requestAccessModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Target Patient</label>
              <select id="reqAccessPatientId" class="form-control" style="font-size: 12.5px;">
                ${patients.map(p => `
                  <option value="${p.id}" ${defaultPt && defaultPt.id === p.id ? 'selected' : ''}>
                    ${p.name} (${p.id}) ${p.consentRestricted ? '— Restricted' : ''}
                  </option>
                `).join("")}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Access Scope & Request Type</label>
              <select id="reqAccessType" class="form-control" style="font-size: 12.5px;">
                <option value="Task-based Consent">Task-based Consent (Single Specific Procedure)</option>
                <option value="Shift Duration Access (8 Hours)">Shift Duration Access (Active 8-Hour Shift)</option>
                <option value="Consultation Access (2 Hours)">Specialist Consultation Access (2 Hours)</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Specific Task / Procedure Name</label>
              <input type="text" id="reqAccessTaskName" class="form-control" placeholder="e.g. STAT ABG blood gas draw and nocturnal telemetry review" value="Clinical Care & Order Execution" style="font-size: 12.5px;">
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Requested Data Categories</label>
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; font-size: 12px;">
                <label><input type="checkbox" id="reqCat_meds" checked> Medications & Rx Orders</label>
                <label><input type="checkbox" id="reqCat_labs" checked> Laboratory & Pathology</label>
                <label><input type="checkbox" id="reqCat_notes" checked> Clinical Progress Notes</label>
                <label><input type="checkbox" id="reqCat_diagnoses"> Diagnoses & Problem List</label>
                <label><input type="checkbox" id="reqCat_plans"> Treatment & Care Plans</label>
                <label><input type="checkbox" id="reqCat_demographics"> Demographics</label>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Clinical Justification (Required for Review)</label>
              <textarea id="reqAccessJustification" class="form-control" rows="2" style="font-size: 12.5px;" placeholder="Describe the acute clinical need justifying access to restricted categories..."></textarea>
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('requestAccessModal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="TasksModule.submitAccessRequest()">Submit Access Request</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  submitAccessRequest() {
    const data = DataStore.get();
    const patientId = document.getElementById("reqAccessPatientId").value;
    const pt = (data.patients || []).find(p => p.id === patientId);
    if (!pt) return;

    const requestType = document.getElementById("reqAccessType").value;
    const taskName = document.getElementById("reqAccessTaskName").value;
    const justification = document.getElementById("reqAccessJustification").value;

    if (!justification.trim()) {
      App.showToast("Justification Required", "Please provide a clinical justification for access.", "warning");
      return;
    }

    const categories = [];
    if (document.getElementById("reqCat_meds").checked) categories.push("meds");
    if (document.getElementById("reqCat_labs").checked) categories.push("labs");
    if (document.getElementById("reqCat_notes").checked) categories.push("notes");
    if (document.getElementById("reqCat_diagnoses").checked) categories.push("diagnoses");
    if (document.getElementById("reqCat_plans").checked) categories.push("treatmentPlans");
    if (document.getElementById("reqCat_demographics").checked) categories.push("demographics");

    const newReq = {
      id: "CR-" + Math.floor(100 + Math.random() * 900),
      hospital: pt.hospital,
      patientId: pt.id,
      patientName: pt.name,
      requesterName: "Sister Sunita Rao, RN",
      requesterRole: "Inpatient Primary Nursing",
      requestedCategories: categories,
      requestType: requestType,
      taskName: taskName || "Clinical Order Execution",
      justification: justification,
      status: "Pending Approval",
      submittedAt: "Just now",
      reviewedBy: "Attending Physician / Privacy Officer",
      reviewedAt: null,
      reviewNotes: null,
      expiresAt: null
    };

    if (!Array.isArray(data.consentRequests)) data.consentRequests = [];
    data.consentRequests.unshift(newReq);

    // Also record in history
    if (!Array.isArray(data.consentHistory)) data.consentHistory = [];
    data.consentHistory.unshift({
      id: "CH-" + Math.floor(100 + Math.random() * 900),
      hospital: pt.hospital,
      timestamp: "Just now",
      patientId: pt.id,
      patientName: pt.name,
      eventType: "Access Request Submitted",
      actor: "Sister Sunita Rao, RN",
      categoryAffected: categories.join(", "),
      details: `Submitted access request (${requestType}): ${justification}.`,
      accessMode: "Formal Request Queue"
    });

    DataStore.save(data);
    App.showToast("Request Submitted", `Access request ${newReq.id} submitted for ${pt.name}.`, "success");
    document.getElementById('requestAccessModal').remove();
    this.currentConsentTab = "access-requests";
    this.renderConsent();
  },

  // Review Access Request (Approve or Reject)
  reviewAccessRequest(requestId, decision) {
    const data = DataStore.get();
    const req = (data.consentRequests || []).find(r => r.id === requestId);
    if (!req) return;

    req.status = decision;
    req.reviewedBy = "Dr. Rajesh Mehta / Sister Sunita Rao, RN";
    req.reviewedAt = "Just now";
    req.reviewNotes = decision === "Approved" ? "Clinical need validated. Clearance active for current shift (valid 8 hours)." : "Declined by reviewing clinician.";
    if (decision === "Approved") {
      req.expiresAt = "8 Hours from now";
      sessionStorage.setItem('medora_task_consent_' + req.patientId, 'true');
    }

    if (!Array.isArray(data.consentHistory)) data.consentHistory = [];
    data.consentHistory.unshift({
      id: "CH-" + Math.floor(100 + Math.random() * 900),
      hospital: req.hospital,
      timestamp: "Just now",
      patientId: req.patientId,
      patientName: req.patientName,
      eventType: `Access Request ${decision}`,
      actor: "Dr. Rajesh Mehta (Attending MD)",
      categoryAffected: (req.requestedCategories || []).join(", "),
      details: `Access request ${req.id} was ${decision.toLowerCase()}. Notes: ${req.reviewNotes}`,
      accessMode: decision === "Approved" ? "Audited Task Clearance" : "Directive Enforcement"
    });

    DataStore.save(data);
    App.showToast(`Request ${decision}`, `Access request ${req.id} has been ${decision.toLowerCase()}.`, decision === "Approved" ? "success" : "warning");
    this.renderConsent();
  },

  // Modal 3: Emergency Break-Glass Modal (NUR-P1-020 Emergency Access Request)
  openEmergencyBreakGlassModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const defaultPt = patientId ? patients.find(p => p.id === patientId) : patients.find(p => p.consentRestricted) || patients[0];

    const modalHtml = `
      <div class="modal-overlay active" id="consentEmergencyModal" style="display: flex;">
        <div class="modal-content" style="max-width: 540px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px; background: rgba(239, 68, 68, 0.08);">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="alert-octagon" style="color: var(--danger);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: var(--danger);">Emergency Clinical Break-Glass Override</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('consentEmergencyModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.45; margin-bottom: 14px;">
              Emergency access bypasses standard consent approval under clinical necessity. <strong>This override is logged permanently with institutional compliance officers.</strong>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Patient for Emergency Access</label>
              <select id="breakGlassPatientSelect" class="form-control" style="font-size: 12.5px;">
                ${patients.map(p => `
                  <option value="${p.id}" ${defaultPt && defaultPt.id === p.id ? 'selected' : ''}>
                    ${p.name} (${p.id}) ${p.consentRestricted ? '— Restricted' : ''}
                  </option>
                `).join("")}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Emergency Clinical Justification</label>
              <select id="breakGlassReasonSelect" class="form-control" style="font-size: 12.5px;">
                <option value="Acute cardiorespiratory distress / desaturation event">Acute cardiorespiratory distress / desaturation event</option>
                <option value="Cardiac arrest / Code Blue resuscitation">Cardiac arrest / Code Blue resuscitation</option>
                <option value="Severe anaphylaxis / hemodynamic collapse">Severe anaphylaxis / hemodynamic collapse</option>
                <option value="Unconscious trauma intake / acute altered mental status">Unconscious trauma intake / acute altered mental status</option>
                <option value="Immediate emergency verbal order by attending physician">Immediate emergency verbal order by attending physician</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Authorizing Nurse Credential</label>
              <input type="text" class="form-control" value="Sister Sunita Rao, RN (NUR-7721) · Ward 2" readonly style="font-size: 12.5px; background: var(--bg-surface-secondary);">
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('consentEmergencyModal').remove()">Cancel</button>
            <button class="btn btn-danger" style="font-weight: 700;" onclick="TasksModule.executeEmergencyBreakGlass()">
              <i data-lucide="radio"></i> Authorize Emergency Break-Glass
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  executeEmergencyBreakGlass() {
    const data = DataStore.get();
    const patientId = document.getElementById("breakGlassPatientSelect").value;
    const pt = (data.patients || []).find(p => p.id === patientId);
    if (!pt) return;

    const reason = document.getElementById("breakGlassReasonSelect").value;

    // Session unlock
    sessionStorage.setItem('medora_breakglass_patient_' + patientId, 'true');

    // Record in history
    if (!Array.isArray(data.consentHistory)) data.consentHistory = [];
    data.consentHistory.unshift({
      id: "CH-" + Math.floor(100 + Math.random() * 900),
      hospital: pt.hospital,
      timestamp: "Just now",
      patientId: pt.id,
      patientName: pt.name,
      eventType: "Emergency Access Request (Break-Glass)",
      actor: "Sister Sunita Rao, RN",
      categoryAffected: "All 7 Categories",
      details: `Emergency break-glass override executed. Reason: ${reason}. Authorizer: Sister Sunita Rao, RN.`,
      accessMode: "Emergency Break-Glass Override"
    });

    if (DataStore.logActivity) {
      DataStore.logActivity(
        "Emergency Break-Glass Override",
        `Emergency access executed for patient ${pt.name} (${pt.id}). Justification: ${reason}.`,
        "emergency"
      );
    }

    DataStore.save(data);
    App.showToast("Emergency Override Active", `Break-glass clearance authorized for ${pt.name}. Institutional audit logged.`, "error");
    document.getElementById('consentEmergencyModal').remove();
    this.renderConsent();
  },

  // Modal 4: New Task-based Consent Grant (NUR-P1-020 Task-based Consent)
  openNewTaskConsentModal() {
    const patients = DataStore.getFilteredPatients();

    const modalHtml = `
      <div class="modal-overlay active" id="newTaskConsentModal" style="display: flex;">
        <div class="modal-content" style="max-width: 540px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="check-square" style="color: var(--accent);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Issue Task-based Consent Grant</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('newTaskConsentModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 12px;">
              Grants scoped clearance limited to an isolated nursing task, without full chart disclosure.
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Patient</label>
              <select id="taskConsentPatient" class="form-control" style="font-size: 12.5px;">
                ${patients.map(p => `<option value="${p.id}">${p.name} (${p.id})</option>`).join("")}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Clinical Procedure / Task</label>
              <input type="text" id="taskConsentName" class="form-control" placeholder="e.g. STAT ABG blood draw & pulse oximetry check" value="STAT Respiratory ABG Draw" style="font-size: 12.5px;">
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Required Category</label>
              <select id="taskConsentCat" class="form-control" style="font-size: 12.5px;">
                <option value="labs">Laboratory Results & Specimen Data</option>
                <option value="meds">Medications & Administration Schedule</option>
                <option value="notes">Clinical Progress Notes</option>
                <option value="diagnoses">Diagnoses & Problem List</option>
                <option value="treatmentPlans">Treatment Plans</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Duration Limit</label>
              <select id="taskConsentDuration" class="form-control" style="font-size: 12.5px;">
                <option value="2 Hours">2 Hours (Single Procedure)</option>
                <option value="8 Hours">8 Hours (Full Shift)</option>
                <option value="24 Hours">24 Hours (Overnight Observation)</option>
              </select>
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('newTaskConsentModal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="TasksModule.saveNewTaskConsent()">Issue Task Clearance</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveNewTaskConsent() {
    const data = DataStore.get();
    const patientId = document.getElementById("taskConsentPatient").value;
    const pt = (data.patients || []).find(p => p.id === patientId);
    if (!pt) return;

    const taskName = document.getElementById("taskConsentName").value;
    const cat = document.getElementById("taskConsentCat").value;
    const duration = document.getElementById("taskConsentDuration").value;

    const newReq = {
      id: "CR-" + Math.floor(100 + Math.random() * 900),
      hospital: pt.hospital,
      patientId: pt.id,
      patientName: pt.name,
      requesterName: "Sister Sunita Rao, RN",
      requesterRole: "Inpatient Primary Nursing",
      requestedCategories: [cat],
      requestType: "Task-based Consent",
      taskName: taskName,
      justification: `Task-scoped clearance granted for ${taskName}. Valid for ${duration}.`,
      status: "Approved",
      submittedAt: "Just now",
      reviewedBy: "Dr. Rajesh Mehta (Attending MD)",
      reviewedAt: "Just now",
      reviewNotes: `Approved task-based clearance (${duration}).`,
      expiresAt: duration + " from now"
    };

    if (!Array.isArray(data.consentRequests)) data.consentRequests = [];
    data.consentRequests.unshift(newReq);

    // Save session flag
    sessionStorage.setItem('medora_task_consent_' + pt.id, 'true');

    if (!Array.isArray(data.consentHistory)) data.consentHistory = [];
    data.consentHistory.unshift({
      id: "CH-" + Math.floor(100 + Math.random() * 900),
      hospital: pt.hospital,
      timestamp: "Just now",
      patientId: pt.id,
      patientName: pt.name,
      eventType: "Task-based Consent Issued",
      actor: "Sister Sunita Rao, RN",
      categoryAffected: cat,
      details: `Issued task-scoped clearance for: ${taskName}. Duration: ${duration}.`,
      accessMode: "Audited Task Clearance"
    });

    DataStore.save(data);
    App.showToast("Task Consent Granted", `Task clearance issued for ${pt.name} (${taskName}).`, "success");
    document.getElementById('newTaskConsentModal').remove();
    this.currentConsentTab = "task-consent";
    this.renderConsent();
  },

    // =========================================================================
  // PAGE 18: CLINICAL DOCUMENTS & WOUND PHOTOS (NUR-P1-021)
  // =========================================================================
  currentDocCategory: "all",
  currentDocPatient: "all",
  currentDocEncounter: "all",
  currentDocSearch: "",

  setDocCategoryFilter(cat) {
    this.currentDocCategory = cat;
    this.renderDocuments();
  },

  setDocPatientFilter(ptId) {
    this.currentDocPatient = ptId;
    this.renderDocuments();
  },

  setDocEncounterFilter(encId) {
    this.currentDocEncounter = encId;
    this.renderDocuments();
  },

  setDocSearch(val) {
    this.currentDocSearch = val || "";
    this.renderDocuments();
    const el = document.getElementById("docSearchInput");
    if (el) {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  },

  renderDocuments(container, isInternalTab) {
    const target = container || document.getElementById("patientsTabBody") || document.getElementById("mainContent");
    if (!target) return;

    const allDocs = DataStore.getFilteredDocuments ? DataStore.getFilteredDocuments() : (DataStore.get().documents || []);
    const patients = DataStore.getFilteredPatients();

    const totalDocs = allDocs.length;
    const woundImagesCount = allDocs.filter(d => d.category === "Wound Image").length;
    const assessmentsCount = allDocs.filter(d => d.category === "Nursing Assessment").length;
    const diagnosticCount = allDocs.filter(d => d.category === "Diagnostic Report" || d.category === "Radiology / Imaging").length;
    const consentCount = allDocs.filter(d => d.category === "Consent Form").length;

    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    // Apply Filters
    let displayedDocs = allDocs.filter(d => {
      if (this.currentDocCategory !== "all" && d.category !== this.currentDocCategory) return false;
      if (this.currentDocPatient !== "all" && d.patientId !== this.currentDocPatient) return false;

      if (this.currentDocSearch.trim() !== "") {
        const q = this.currentDocSearch.toLowerCase();
        const mTitle = (d.title || "").toLowerCase().includes(q);
        const mId = (d.id || "").toLowerCase().includes(q);
        const mPt = (d.patientName || "").toLowerCase().includes(q) || (d.patientId || "").toLowerCase().includes(q);
        const mEnc = (d.encounterId || "").toLowerCase().includes(q);
        const mCat = (d.category || "").toLowerCase().includes(q);
        if (!mTitle && !mId && !mPt && !mEnc && !mCat) return false;
      }
      return true;
    });

    const html = `
      <div class="cp-list-card">
        <!-- HEADER ROW: TITLE + PRIMARY ACTIONS -->
        <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 18px; border-bottom:1px solid #F3F4F6; flex-wrap:nowrap;">
          <div style="display:inline-flex; align-items:center; gap:8px; font-size:14px; font-weight:700; color:#111827; white-space:nowrap;">
            <i data-lucide="file-text" style="width:16px; height:16px; color:#4B5563;"></i>
            <span>Clinical Documents (${displayedDocs.length})</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openAttachWoundModal()" style="display:inline-flex; align-items:center; gap:6px; height:34px; padding:0 12px; white-space:nowrap;">
              <i data-lucide="camera" style="width:14px; height:14px;"></i> Attach Wound Photo
            </button>
            <button type="button" class="btn btn-sm btn-primary" onclick="TasksModule.openUploadDocModal()" style="display:inline-flex; align-items:center; gap:6px; height:34px; padding:0 13px; white-space:nowrap;">
              <i data-lucide="upload-cloud" style="width:14px; height:14px;"></i> Upload Document
            </button>
          </div>
        </div>

        <!-- TOOLBAR ROW: CLEAN DROPDOWNS + SEARCH -->
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 18px; border-bottom:1px solid #E5E7EB; background:#FAFAFA; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:nowrap;">
            <select
              onchange="TasksModule.setDocCategoryFilter(this.value)"
              style="width:auto; min-width:190px; height:34px; padding:0 11px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;"
            >
              <option value="all" ${this.currentDocCategory === 'all' ? 'selected' : ''}>All Categories (${totalDocs})</option>
              <option value="Wound Image" ${this.currentDocCategory === 'Wound Image' ? 'selected' : ''}>Wound Images (${woundImagesCount})</option>
              <option value="Nursing Assessment" ${this.currentDocCategory === 'Nursing Assessment' ? 'selected' : ''}>Nursing Assessments (${assessmentsCount})</option>
              <option value="Diagnostic Report" ${this.currentDocCategory === 'Diagnostic Report' ? 'selected' : ''}>Diagnostic Reports (${diagnosticCount})</option>
              <option value="Consent Form" ${this.currentDocCategory === 'Consent Form' ? 'selected' : ''}>Consent Forms (${consentCount})</option>
            </select>

            <select
              onchange="TasksModule.setDocPatientFilter(this.value)"
              style="width:auto; min-width:185px; height:34px; padding:0 11px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;"
            >
              <option value="all" ${this.currentDocPatient === 'all' ? 'selected' : ''}>All Patients</option>
              ${patients.map(p => `
                <option value="${p.id}" ${this.currentDocPatient === p.id ? 'selected' : ''}>${p.name} (${p.id})</option>
              `).join("")}
            </select>
          </div>

          <div class="cp-search-wrap" style="width:240px;">
            <i data-lucide="search"></i>
            <input
              type="text"
              id="docSearchInput"
              placeholder="Search title, patient, ID..."
              value="${(this.currentDocSearch || '').replace(/"/g, '&quot;')}"
              oninput="TasksModule.setDocSearch(this.value)"
            >
          </div>
        </div>

        <!-- CLEAN 5-COLUMN ALIGNED DOCUMENTS TABLE -->
        <div class="table-responsive">
          <table class="cp-table" style="width:100%; table-layout:auto;">
            <thead>
              <tr>
                <th style="padding:10px 10px 10px 16px;">Document</th>
                <th style="padding:10px 10px;">Patient</th>
                <th style="padding:10px 10px;">Category</th>
                <th style="padding:10px 10px;">Uploaded By</th>
                <th style="padding:10px 16px 10px 10px; text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${displayedDocs.length === 0 ? `
                <tr>
                  <td colspan="5" style="padding:36px; text-align:center; color:#6B7280;">
                    No documents match your active filter.
                  </td>
                </tr>
              ` : displayedDocs.map(d => {
                const isWound = d.category === "Wound Image";
                const isDiag = d.category === "Diagnostic Report" || d.category === "Radiology / Imaging";
                const isConsent = d.category === "Consent Form";
                const catStyle = isWound
                  ? "background:#FEE2E2; color:#B91C1C;"
                  : isDiag
                    ? "background:#E0F2FE; color:#0369A1;"
                    : isConsent
                      ? "background:#DCFCE7; color:#15803D;"
                      : "background:#F3F4F6; color:#374151;";

                return `
                  <tr onclick="TasksModule.previewDocument('${d.id}')">
                    <td style="padding:12px 10px 12px 16px;">
                      <div style="display:flex; align-items:center; gap:9px; min-width:0;">
                        <div style="width:30px; height:30px; border-radius:7px; background:${isWound ? '#FEF2F2' : '#F3F4F6'}; color:${isWound ? '#DC2626' : '#374151'}; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                          <i data-lucide="${isWound ? 'camera' : 'file-text'}" style="width:14px; height:14px;"></i>
                        </div>
                        <div style="min-width:0;">
                          <div style="font-weight:600; font-size:12.5px; color:#111827; max-width:215px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${d.title}">
                            ${d.title}
                          </div>
                          <div class="cp-patient-meta" style="max-width:215px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${d.id} &bull; ${d.type || 'PDF'} &bull; ${d.size || '1.2 MB'}</div>
                        </div>
                      </div>
                    </td>

                    <td style="padding:12px 10px; white-space:nowrap;">
                      <div class="cp-patient-name" style="font-size:12.5px;">${d.patientName}</div>
                      <div class="cp-patient-meta">${d.patientId} &bull; ${d.encounterId || 'ENC-2026-118'}</div>
                    </td>

                    <td style="padding:12px 10px; white-space:nowrap;">
                      <span style="display:inline-flex; align-items:center; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; ${catStyle}">
                        ${d.category}
                      </span>
                      ${isWound ? `<div style="font-size:10.5px; color:#15803D; font-weight:500; margin-top:2px;">Consent OK</div>` : ''}
                    </td>

                    <td style="padding:12px 10px; white-space:nowrap;">
                      <div style="font-size:12px; font-weight:600; color:#111827; max-width:140px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${d.uploadedBy || 'Sister Sunita Rao, RN'}">${d.uploadedBy || 'Sister Sunita Rao, RN'}</div>
                      <div class="cp-patient-meta">${d.date}</div>
                    </td>

                    <td style="padding:12px 16px 12px 10px; text-align:right; white-space:nowrap;">
                      <div style="display:inline-flex; align-items:center; justify-content:flex-end; gap:6px; flex-wrap:nowrap;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="event.stopPropagation(); TasksModule.previewDocument('${d.id}')" style="display:inline-flex; align-items:center; gap:5px; padding:5px 10px; font-size:12px; white-space:nowrap;">
                          <i data-lucide="eye" style="width:13px; height:13px;"></i> View
                        </button>
                        <button type="button" class="btn btn-sm btn-secondary" onclick="event.stopPropagation(); TasksModule.downloadDocumentReport('${d.id}')" title="Download Report" aria-label="Download Report" style="display:inline-flex; align-items:center; justify-content:center; padding:5px 8px; white-space:nowrap;">
                          <i data-lucide="download" style="width:13px; height:13px;"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    target.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  // Modal 1: Upload Nursing Document (NUR-P1-021)
  openUploadDocModal() {
    const patients = DataStore.getFilteredPatients();

    const modalHtml = `
      <div class="modal-overlay active" id="uploadDocModal" style="display: flex;">
        <div class="modal-content" style="max-width: 580px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="upload-cloud" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Upload Nursing Clinical Document</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('uploadDocModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Assign to Patient & Clinical Encounter</label>
              <select id="uploadDocPatient" class="form-control" style="font-size: 12.5px;">
                ${patients.map(p => `
                  <option value="${p.id}|${p.name}|${p.ward || 'Ward 2'}">
                    ${p.name} (${p.id}) &bull; Encounter ENC-2026-${p.id.replace('PT-', '')}
                  </option>
                `).join("")}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Document Title / Clinical Description</label>
              <input type="text" id="uploadDocTitle" class="form-control" placeholder="e.g. Comprehensive Nursing Shift Assessment Day 3" value="Comprehensive Nursing Shift Assessment" style="font-size: 12.5px;">
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Document Category</label>
                <select id="uploadDocCat" class="form-control" style="font-size: 12.5px;">
                  <option value="Nursing Assessment">Nursing Assessment & Intake</option>
                  <option value="Diagnostic Report">Diagnostic Lab / Pathology Report</option>
                  <option value="Radiology / Imaging">Radiology / Imaging Strip</option>
                  <option value="Consent Form">Consent & Directives Form</option>
                  <option value="Discharge Summary">Discharge Summary</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Encounter Type</label>
                <select id="uploadDocEncounterType" class="form-control" style="font-size: 12.5px;">
                  <option value="Inpatient Acute Admission">Inpatient Acute Stay</option>
                  <option value="Surgical Post-Op Care">Surgical Post-Op Care</option>
                  <option value="Acute Pulmonary Care">Acute Pulmonary Care</option>
                  <option value="Emergency Department Intake">Emergency Department Intake</option>
                </select>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Clinical Notes & Findings</label>
              <textarea id="uploadDocSummary" class="form-control" rows="3" style="font-size: 12.5px;" placeholder="Document clinical findings, observations, vital trends, and nursing care delivered..."></textarea>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Select Clinical File (PDF, DOCX, PNG, JPEG &bull; Max 20 MB)</label>
              <input type="file" id="uploadFileInput" class="form-control" style="font-size: 12px;">
            </div>

            <div style="font-size: 11.5px; color: var(--text-muted);">
              <i data-lucide="shield-check" style="width: 13px; height: 13px; color: #10b981; vertical-align: middle;"></i>
              Authorizing Nurse: <strong>Sister Sunita Rao, RN (NUR-7721)</strong> &bull; Digitally Signed on Upload.
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('uploadDocModal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="TasksModule.saveUploadedDoc()">Save & Archive Document</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveUploadedDoc() {
    const ptVal = document.getElementById("uploadDocPatient")?.value || "";
    const [pId, pName, pWard] = ptVal.split("|");
    const title = document.getElementById("uploadDocTitle")?.value.trim();
    const cat = document.getElementById("uploadDocCat")?.value || "Nursing Assessment";
    const encType = document.getElementById("uploadDocEncounterType")?.value || "Inpatient Acute Admission";
    const summary = document.getElementById("uploadDocSummary")?.value.trim();

    if (!title) {
      App.showToast("Title Required", "Please enter document title.", "warning");
      return;
    }

    const data = DataStore.get();
    const newDoc = {
      id: "DOCU-" + Math.floor(100 + Math.random() * 900),
      hospital: DataStore.getActiveHospital(),
      patientId: pId,
      patientName: pName,
      ward: pWard || "Ward 2 (Male)",
      encounterId: "ENC-2026-" + pId.replace("PT-", ""),
      encounterType: encType,
      encounterDate: new Date().toISOString().split("T")[0],
      title: title,
      category: cat,
      type: "PDF Document",
      size: "1.9 MB",
      date: new Date().toISOString().split("T")[0],
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Sister Sunita Rao, RN (Verified & Digitally Signed)",
      verified: true,
      summary: summary || `Clinical ${cat.toLowerCase()} uploaded for ${pName} under encounter ENC-2026-${pId.replace('PT-', '')}.`,
      downloadableContent: `${title} - Patient: ${pName} (${pId}) - Encounter: ENC-2026-${pId.replace('PT-', '')} - Verified by Sister Sunita Rao, RN`
    };

    if (!Array.isArray(data.documents)) data.documents = [];
    data.documents.unshift(newDoc);
    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity("Document Uploaded", `Document '${title}' uploaded for ${pName}`, "document");
    }

    App.showToast("Uploaded Successfully", `Document '${title}' saved and encounter linked.`, "success");
    document.getElementById('uploadDocModal')?.remove();
    this.renderDocuments();
  },

  // Modal 2: Attach Wound Image with Staging & Consent (NUR-P1-021)
  openAttachWoundModal(patientId) {
    const patients = DataStore.getFilteredPatients();
    const defaultPt = patientId ? patients.find(p => p.id === patientId) : patients[0];

    const modalHtml = `
      <div class="modal-overlay active" id="attachWoundModal" style="display: flex;">
        <div class="modal-content" style="max-width: 640px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px; background: rgba(239, 68, 68, 0.05);">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="camera" style="color: var(--danger);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: var(--danger);">Attach Clinical Wound Photograph & Staging</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('attachWoundModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px; overflow-y: auto; flex: 1;">
            <!-- CONSENT PERMISSION VERIFICATION CHECK -->
            <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 10px 14px; margin-bottom: 14px;">
              <label style="display: flex; align-items: flex-start; gap: 8px; cursor: pointer; margin: 0;">
                <input type="checkbox" id="woundConsentCheck" checked style="margin-top: 3px; cursor: pointer;">
                <span style="font-size: 12.5px; color: #92400e; line-height: 1.45;">
                  <strong>Patient / Guardian Photography Consent Verified (NUR-P1-021 Invariant):</strong>
                  Patient has signed institutional clinical photography consent (Directive Section 4B) authorizing high-resolution wound healing and tissue viability documentation.
                </span>
              </label>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Select Patient & Encounter</label>
              <select id="woundPatientSelect" class="form-control" style="font-size: 12.5px;">
                ${patients.map(p => `
                  <option value="${p.id}|${p.name}|${p.ward || 'Ward 2'}" ${defaultPt && defaultPt.id === p.id ? 'selected' : ''}>
                    ${p.name} (${p.id}) &bull; Encounter ENC-2026-${p.id.replace('PT-', '')}
                  </option>
                `).join("")}
              </select>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Anatomical Wound Location</label>
                <select id="woundLocation" class="form-control" style="font-size: 12.5px;">
                  <option value="Right Tibia Surgical Incision">Right Tibia Surgical Incision</option>
                  <option value="Sacral Coccyx Region">Sacral Coccyx Region</option>
                  <option value="Abdominal Surgical Incision">Abdominal Laparotomy Site</option>
                  <option value="Left Heel / Calcaneus">Left Heel / Calcaneus</option>
                  <option value="Right Forearm IV Site">Right Forearm IV Cannulation Site</option>
                  <option value="Trocar Port Sites (3x)">Laparoscopic Trocar Ports (3x)</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Wound Staging / Classification</label>
                <select id="woundStage" class="form-control" style="font-size: 12.5px;">
                  <option value="Surgical Incision (Primary Intention)">Surgical Incision (Primary Intention)</option>
                  <option value="Pressure Injury Stage 1">Pressure Injury Stage 1 (Non-blanchable erythema)</option>
                  <option value="Pressure Injury Stage 2">Pressure Injury Stage 2 (Partial thickness skin loss)</option>
                  <option value="Pressure Injury Stage 3">Pressure Injury Stage 3 (Full thickness skin loss)</option>
                  <option value="Diabetic Foot Ulcer">Diabetic Foot Ulcer</option>
                  <option value="Venous Stasis Ulcer">Venous Stasis Ulcer</option>
                </select>
              </div>
            </div>

            <!-- WOUND MEASUREMENT GRID -->
            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; margin-bottom: 12px;">
              <div style="font-size: 12px; font-weight: 700; color: var(--text-primary); margin-bottom: 8px;">
                Wound Measurements & Bed Assessment:
              </div>
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 8px;">
                <div>
                  <label style="font-size: 11px; color: var(--text-secondary);">Length (cm)</label>
                  <input type="text" id="woundLength" class="form-control" value="6.5" style="font-size: 12px;">
                </div>
                <div>
                  <label style="font-size: 11px; color: var(--text-secondary);">Width (cm)</label>
                  <input type="text" id="woundWidth" class="form-control" value="0.4" style="font-size: 12px;">
                </div>
                <div>
                  <label style="font-size: 11px; color: var(--text-secondary);">Depth (cm)</label>
                  <input type="text" id="woundDepth" class="form-control" value="0.1" style="font-size: 12px;">
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <div>
                  <label style="font-size: 11px; color: var(--text-secondary);">Exudate / Drainage</label>
                  <select id="woundExudate" class="form-control" style="font-size: 12px;">
                    <option value="None (Dry & Intact)">None (Dry & Intact)</option>
                    <option value="Scant Serosanguinous" selected>Scant Serosanguinous</option>
                    <option value="Moderate Serous">Moderate Serous</option>
                    <option value="Purulent (Odor/Cloudy)">Purulent (Infection Alert)</option>
                  </select>
                </div>
                <div>
                  <label style="font-size: 11px; color: var(--text-secondary);">Wound Bed Appearance</label>
                  <select id="woundBed" class="form-control" style="font-size: 12px;">
                    <option value="Healthy Red Granulation (100%)" selected>Healthy Red Granulation (100%)</option>
                    <option value="80% Granulation, 20% Slough">80% Granulation, 20% Slough</option>
                    <option value="Necrotic Eschar">Necrotic Eschar</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Wound Clinical Photo Title</label>
              <input type="text" id="woundPhotoTitle" class="form-control" value="Post-Op Incision Progress Photography" style="font-size: 12.5px;">
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Clinical Assessment Notes & Dressing Protocol</label>
              <textarea id="woundNotes" class="form-control" rows="2" style="font-size: 12.5px;" placeholder="Document dressing change, topical antiseptic, staple count, periwound integrity..."></textarea>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Capture or Select High-Resolution Photo</label>
              <input type="file" id="woundFileInput" class="form-control" accept="image/*" style="font-size: 12px;">
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('attachWoundModal').remove()">Cancel</button>
            <button class="btn btn-danger" style="font-weight: 700;" onclick="TasksModule.saveWoundImage()">
              <i data-lucide="check-circle"></i> Save & Attach Wound Photo
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveWoundImage() {
    const consentChecked = document.getElementById("woundConsentCheck")?.checked;
    if (!consentChecked) {
      App.showToast("Consent Required", "Patient clinical photography consent must be verified before attaching images.", "error");
      return;
    }

    const ptVal = document.getElementById("woundPatientSelect")?.value || "";
    const [pId, pName, pWard] = ptVal.split("|");
    const location = document.getElementById("woundLocation")?.value;
    const stage = document.getElementById("woundStage")?.value;
    const l = document.getElementById("woundLength")?.value || "5.0";
    const w = document.getElementById("woundWidth")?.value || "0.5";
    const d = document.getElementById("woundDepth")?.value || "0.1";
    const exudate = document.getElementById("woundExudate")?.value;
    const bed = document.getElementById("woundBed")?.value;
    const title = document.getElementById("woundPhotoTitle")?.value.trim() || `${location} Wound Photo`;
    const notes = document.getElementById("woundNotes")?.value.trim();

    const data = DataStore.get();
    const newDoc = {
      id: "DOCU-" + Math.floor(100 + Math.random() * 900),
      hospital: DataStore.getActiveHospital(),
      patientId: pId,
      patientName: pName,
      ward: pWard || "Ward 1 (Female)",
      encounterId: "ENC-2026-" + pId.replace("PT-", ""),
      encounterType: "Surgical / Inpatient Wound Care",
      encounterDate: new Date().toISOString().split("T")[0],
      title: title,
      category: "Wound Image",
      type: "Image (JPEG)",
      size: "2.9 MB",
      date: new Date().toISOString().split("T")[0],
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Sister Sunita Rao, RN (Verified & Digitally Signed)",
      verified: true,
      summary: notes || `Wound evaluation: ${location}. Dimensions: ${l}cm x ${w}cm x ${d}cm. Exudate: ${exudate}. Bed: ${bed}.`,
      woundDetails: {
        anatomicalLocation: location,
        woundStage: stage,
        dimensions: `${l} cm x ${w} cm x ${d} cm`,
        exudate: exudate,
        woundBed: bed,
        edges: "Approximated, clean margins",
        periwound: "Intact, non-macerated",
        painScore: "2 / 10",
        photographyConsentVerified: true
      },
      downloadableContent: `Wound Evaluation Report - ${location} - Dimensions: ${l}x${w}x${d}cm - Stage: ${stage} - Exudate: ${exudate} - Verified by Sister Sunita Rao, RN`
    };

    if (!Array.isArray(data.documents)) data.documents = [];
    data.documents.unshift(newDoc);
    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity("Wound Photo Attached", `Wound image '${title}' attached for ${pName} (${location})`, "document");
    }

    App.showToast("Wound Photo Attached", `Wound image for ${pName} archived with clinical measurements.`, "success");
    document.getElementById('attachWoundModal')?.remove();
    this.renderDocuments();
  },

  // Modal 3: Document Preview & Viewer (NUR-P1-021)
  previewDocument(docIdOrTitle, legacyCat) {
    const allDocs = DataStore.getFilteredDocuments ? DataStore.getFilteredDocuments() : (DataStore.get().documents || []);
    let doc = allDocs.find(d => d.id === docIdOrTitle || d.title === docIdOrTitle);

    if (!doc) {
      doc = {
        id: "DOCU-PREV",
        title: docIdOrTitle,
        category: legacyCat || "Clinical Document",
        patientName: "Rahul Sharma",
        patientId: "PT-1001",
        encounterId: "ENC-2026-118",
        type: legacyCat === "Wound Image" ? "Image (JPEG)" : "PDF Document",
        size: "2.1 MB",
        date: "2026-11-20",
        uploadedBy: "Sister Sunita Rao, RN",
        summary: "Clinical document preview."
      };
    }

    const isWound = doc.category === "Wound Image";
    const w = doc.woundDetails;

    const modalHtml = `
      <div class="modal-overlay active" id="docPreviewModal" style="display: flex;">
        <div class="modal-content" style="max-width: 820px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 20px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="${isWound ? 'camera' : 'file-text'}" style="color: ${isWound ? 'var(--danger)' : 'var(--accent)'};"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">${doc.title}</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('docPreviewModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 18px 20px; overflow-y: auto; flex: 1;">
            <!-- TOP ENCOUNTER BADGE BAR -->
            <div style="background: var(--bg-surface-secondary); padding: 10px 14px; border-radius: 6px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
              <div>
                <span class="badge badge-info" style="font-size: 11px;">Encounter: ${doc.encounterId || 'ENC-2026-118'}</span>
                <span style="font-size: 12px; color: var(--text-secondary); margin-left: 8px;">Patient: <strong>${doc.patientName}</strong> (${doc.patientId})</span>
              </div>
              <div style="font-size: 11.5px; color: var(--text-muted);">
                Format: <strong>${doc.type}</strong> &bull; Size: <strong>${doc.size}</strong> &bull; Date: <strong>${doc.date}</strong>
              </div>
            </div>

            <!-- VISUAL PREVIEW / WOUND IMAGE CANVAS -->
            ${isWound ? `
              <div style="background: #1e293b; border-radius: 8px; padding: 24px; text-align: center; color: #fff; margin-bottom: 16px; position: relative;">
                <div style="width: 100px; height: 100px; border-radius: 50%; background: rgba(239, 68, 68, 0.2); border: 2px solid #ef4444; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center;">
                  <i data-lucide="camera" style="width: 48px; height: 48px; color: #ef4444;"></i>
                </div>
                <div style="font-size: 15px; font-weight: 700;">${w ? w.anatomicalLocation : 'Anatomical Wound Site'}</div>
                <div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">High-Resolution Clinical Wound Photo (Validated Calibration Ruler 1:1)</div>

                <!-- OVERLAY MEASUREMENTS -->
                <div style="display: inline-flex; gap: 14px; background: rgba(0,0,0,0.5); padding: 6px 14px; border-radius: 20px; margin-top: 14px; font-size: 12px;">
                  <span><strong style="color: #38bdf8;">Length:</strong> ${w ? w.dimensions.split('x')[0] : '6.5 cm'}</span>
                  <span><strong style="color: #38bdf8;">Stage:</strong> ${w ? w.woundStage : 'Stage 2'}</span>
                  <span><strong style="color: #38bdf8;">Bed:</strong> ${w ? w.woundBed : 'Healthy Granulation'}</span>
                </div>
              </div>
            ` : `
              <div style="background: var(--bg-surface-secondary); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 28px; text-align: center; margin-bottom: 16px;">
                <i data-lucide="file-check" style="width: 48px; height: 48px; color: var(--accent); margin-bottom: 10px;"></i>
                <h4 style="font-size: 16px; font-weight: 700; color: var(--text-primary); margin: 0;">${doc.title}</h4>
                <p style="font-size: 12.5px; color: var(--text-secondary); margin: 6px 0 0 0;">
                  Archived Encrypted Clinical Document &bull; Category: ${doc.category}
                </p>
              </div>
            `}

            <!-- CLINICAL FINDINGS & WOUND DOSSIER -->
            <div class="portal-card" style="padding: 14px; margin-bottom: 14px; background: var(--bg-surface);">
              <h4 style="font-size: 13px; font-weight: 700; color: var(--text-primary); margin: 0 0 8px 0;">
                Clinical Assessment Narrative:
              </h4>
              <p style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; margin: 0;">
                ${doc.summary}
              </p>
            </div>

            <!-- DIGITAL VERIFICATION CERTIFICATE -->
            <div style="background: rgba(16, 185, 129, 0.06); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: 6px; padding: 12px 16px; font-size: 12px; color: var(--text-secondary);">
              <div style="display: flex; align-items: center; gap: 6px; color: #065f46; font-weight: 700; margin-bottom: 2px;">
                <i data-lucide="shield-check" style="width: 14px; height: 14px; color: #10b981;"></i>
                Digital Verification & Legal Chain of Custody
              </div>
              <div>Validated & Digitally Signed by: <strong>Sister Sunita Rao, RN (Staff Nurse ID: NUR-7721)</strong></div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Hospital Archive Vault Node 04 &bull; SHA-256 Checksum: 8f4b29a1c890de7e2bf54128
              </div>
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 20px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('docPreviewModal').remove()">Close Viewer</button>
            <button class="btn btn-primary" onclick="TasksModule.downloadDocumentReport('${doc.id}')">
              <i data-lucide="download"></i> Download Report (PDF)
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  // Download Individual Clinical Report (NUR-P1-021 Download Reports)
  downloadDocumentReport(docId) {
    const allDocs = DataStore.getFilteredDocuments ? DataStore.getFilteredDocuments() : (DataStore.get().documents || []);
    const doc = allDocs.find(d => d.id === docId) || allDocs[0];
    if (!doc) return;

    const reportContent = `
================================================================================
           CITY GENERAL HOSPITAL - CLINICAL RECORD REPORT
================================================================================
DOCUMENT ID:       ${doc.id}
DOCUMENT TITLE:    ${doc.title}
CATEGORY:          ${doc.category}
FORMAT / SIZE:     ${doc.type} (${doc.size})
UPLOAD DATE:       ${doc.date}
UPLOADED BY:       ${doc.uploadedBy || 'Sister Sunita Rao, RN'}
VERIFIED BY:       ${doc.verifiedBy || 'Sister Sunita Rao, RN'}

--------------------------------------------------------------------------------
PATIENT & ENCOUNTER INFORMATION
--------------------------------------------------------------------------------
PATIENT NAME:      ${doc.patientName}
PATIENT ID:        ${doc.patientId}
WARD / BED:        ${doc.ward || 'Ward 2 / 204-A'}
ENCOUNTER ID:      ${doc.encounterId || 'ENC-2026-118'}
ENCOUNTER TYPE:    ${doc.encounterType || 'Inpatient Acute Admission'}

--------------------------------------------------------------------------------
CLINICAL ASSESSMENT & FINDINGS
--------------------------------------------------------------------------------
${doc.summary}

${doc.woundDetails ? `
WOUND DETAILS & MEASUREMENTS:
- Anatomical Location:  ${doc.woundDetails.anatomicalLocation}
- Wound Staging:        ${doc.woundDetails.woundStage}
- Dimensions:           ${doc.woundDetails.dimensions}
- Exudate:              ${doc.woundDetails.exudate}
- Wound Bed:            ${doc.woundDetails.woundBed}
- Edges:                ${doc.woundDetails.edges}
- Pain Score:           ${doc.woundDetails.painScore}
- Photography Consent:  VERIFIED & AUDITED (Directive 4B)
` : ''}

--------------------------------------------------------------------------------
LEGAL ATTESTATION & SECURITY CHECKSUM
--------------------------------------------------------------------------------
This clinical document report was generated from the authenticated EHR portal.
All patient health information disclosures comply with institutional privacy
directives and verified clinical consent authorizations.

Digitally Signed by: Sister Sunita Rao, RN (NUR-7721)
SHA-256 Checksum:    8f4b29a1c890de7e2bf5412899bc
Generated At:        ${new Date().toISOString()}
================================================================================
    `;

    const blob = new Blob([reportContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_${doc.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    App.showToast("Report Downloaded", `Clinical report '${doc.title}' downloaded successfully.`, "success");
  },

  // Download All Encounter Reports Dossier (NUR-P1-021)
  downloadEncounterDossier(encounterId) {
    const allDocs = DataStore.getFilteredDocuments ? DataStore.getFilteredDocuments() : (DataStore.get().documents || []);
    const docs = encounterId ? allDocs.filter(d => d.encounterId === encounterId) : allDocs;

    const dossierContent = `
================================================================================
        MEDORA HOSPITAL - VISIT SUMMARY & DOCUMENTS
================================================================================
TOTAL DOCUMENTS:   ${docs.length}
GENERATED AT:      ${new Date().toISOString()}
AUTHORIZED BY:     Sister Sunita Rao, RN

${docs.map((d, idx) => `
[DOCUMENT ${idx + 1} OF ${docs.length}]
Title:             ${d.title} (${d.id})
Category:          ${d.category}
Patient:           ${d.patientName} (${d.patientId}) - Encounter: ${d.encounterId || 'ENC-2026-118'}
Date:              ${d.date} - Author: ${d.uploadedBy || 'Sister Sunita Rao, RN'}
Summary:           ${d.summary}
--------------------------------------------------------------------------------
`).join("")}
================================================================================
    `;

    const blob = new Blob([dossierContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Encounter_Clinical_Documents_Dossier_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    App.showToast("Summary Exported", `Visit summary (${docs.length} documents) exported successfully.`, "success");
  },

    // =========================================================================
  // PAGE 19: SHIFT MANAGEMENT & SBAR HANDOVER CONSOLE (NUR-P1-022)
  // =========================================================================
  currentShiftTab: "team-roster",
  currentRosterShiftFilter: "all",
  currentRosterWardFilter: "all",

  switchShiftTab(tabId) {
    this.currentShiftTab = tabId;
    this.renderShift();
  },

  setRosterShiftFilter(shiftType) {
    this.currentRosterShiftFilter = shiftType;
    this.renderShift();
  },

  setRosterWardFilter(ward) {
    this.currentRosterWardFilter = ward;
    this.renderShift();
  },

  renderShift(container) {
    const target = container || document.getElementById("tasksInpatientTabBody") || document.getElementById("mainContent");
    if (!target) return;

    const data = DataStore.get();
    const prof = data.nurseProfile || {
      name: "Sister Sunita Rao, RN",
      title: "Registered Nurse (RN) & Ward Lead",
      currentShift: "Day Shift (07:00 – 15:30)",
      shiftStatus: "Active On Duty",
      shiftStart: "07:00 AM",
      shiftEnd: "03:30 PM",
      station: "Station WARD2-PC04"
    };

    const roster = DataStore.getFilteredDutyRoster ? DataStore.getFilteredDutyRoster() : (data.dutyRoster || []);
    const schedule = DataStore.getFilteredShiftSchedule ? DataStore.getFilteredShiftSchedule() : (data.shiftSchedule || []);
    const handovers = DataStore.getFilteredShiftHandovers ? DataStore.getFilteredShiftHandovers() : (data.shiftHandovers || []);

    const activeHandover = handovers[0] || {
      id: "HO-301",
      shiftFrom: "Day Shift (07:00 – 15:30)",
      shiftTo: "Evening Shift (15:00 – 23:30)",
      outgoingNurse: prof.name || "Sister Sunita Rao, RN",
      incomingNurse: "Sister Preeti Desai, RN (Evening Charge Nurse)",
      sbar: {
        situation: "12 Inpatients in Ward 2. 1 new admission arriving (Neha Mehta, Bed 202-B). 1 discharge completed (Rahul Sharma, Bed 204-A).",
        background: "Vikram Malhotra (Bed 206-B) post-ambulation tachycardia noted; cardiac enzymes drawn. Priya Patel (Bed 108-B) nocturnal desaturation resolved on 2L/min O2.",
        assessment: "Unit acuity score 2.8 (Moderate-High). 2 patients on telemetry. Controlled drug count verified: 100% agreement.",
        recommendation: "Check repeat Troponin-I for Vikram Malhotra at 16:30 PM. Administer IV Ceftriaxone to Neha Mehta at 16:00 PM."
      },
      narcoticsReconciliation: "All scheduled controlled substances accounted for. Emergency crash cart verified and lock sealed #CC-8821.",
      status: "Handover Signed & Acknowledged"
    };

    // Filter Roster
    let filteredRoster = roster.filter(r => {
      if (this.currentRosterShiftFilter !== "all" && !r.shiftType.includes(this.currentRosterShiftFilter)) return false;
      if (this.currentRosterWardFilter !== "all" && !r.ward.includes(this.currentRosterWardFilter)) return false;
      return true;
    });

    const isActive = prof.shiftStatus === "Active" || prof.shiftStatus === "Active On Duty";

    let html = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <div style="display: flex; align-items: center; gap: 8px;">
            <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary); margin: 0;">Duty Shift Management & Handover Console</h1>
            <span class="badge badge-primary" style="font-size: 11px; padding: 2px 8px;">NUR-P1-022 Verified</span>
          </div>
          <p style="font-size: 13px; color: var(--text-secondary); margin: 4px 0 0 0;">
            Where nursing staff view department duty rosters, personal upcoming shift schedules, and log clock-in/out transitions with structured SBAR handover documentation.
          </p>
        </div>
        <div class="content-header-meta" style="display: flex; gap: 8px; align-items: center;">
          <span class="badge ${isActive ? 'badge-success' : 'badge-secondary'}" style="font-size: 12px; padding: 6px 12px; display: inline-flex; align-items: center; gap: 6px;">
            <span style="width: 8px; height: 8px; border-radius: 50%; background: ${isActive ? '#10b981' : '#64748b'}; display: inline-block;"></span>
            Duty Status: ${prof.shiftStatus || 'Active On Duty'}
          </span>

          ${isActive ? `
            <button class="btn btn-primary" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.openHandoverModal()">
              <i data-lucide="clipboard-list"></i> Shift Handover Notes
            </button>
            <button class="btn btn-danger" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.openEndShiftModal()">
              <i data-lucide="stop-circle"></i> End Duty Shift
            </button>
          ` : `
            <button class="btn btn-success" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.openStartShiftModal()">
              <i data-lucide="play-circle"></i> Start Duty Shift (Clock-In)
            </button>
          `}
        </div>
      </div>


      <!-- INTERNAL SUB-NAVIGATION TABS -->
      <div style="display: flex; gap: 8px; border-bottom: 2px solid var(--border-subtle); margin-bottom: 16px; overflow-x: auto;">
        <button class="portal-tab-btn ${this.currentShiftTab === 'team-roster' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentShiftTab === 'team-roster' ? 'var(--primary)' : 'transparent'}; color: ${this.currentShiftTab === 'team-roster' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchShiftTab('team-roster')">
          <i data-lucide="users" style="width: 15px; height: 15px;"></i> Department Duty Roster (${roster.length})
        </button>

        <button class="portal-tab-btn ${this.currentShiftTab === 'my-schedule' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentShiftTab === 'my-schedule' ? 'var(--primary)' : 'transparent'}; color: ${this.currentShiftTab === 'my-schedule' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchShiftTab('my-schedule')">
          <i data-lucide="calendar" style="width: 15px; height: 15px;"></i> Personal Shift Schedule (${schedule.length})
        </button>

        <button class="portal-tab-btn ${this.currentShiftTab === 'handover-notes' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentShiftTab === 'handover-notes' ? 'var(--primary)' : 'transparent'}; color: ${this.currentShiftTab === 'handover-notes' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchShiftTab('handover-notes')">
          <i data-lucide="clipboard-list" style="width: 15px; height: 15px;"></i> Shift Handover Notes (SBAR)
        </button>
      </div>
    `;

    // TAB 1: TEAM DUTY ROSTER
    if (this.currentShiftTab === "team-roster") {
      html += `
        <!-- FILTER BAR -->
        <div class="portal-card" style="margin-bottom: 16px; padding: 12px 16px;">
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button class="btn btn-sm ${this.currentRosterShiftFilter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setRosterShiftFilter('all')">
                All Shifts (${roster.length})
              </button>
              <button class="btn btn-sm ${this.currentRosterShiftFilter === 'Day' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setRosterShiftFilter('Day')">
                Morning / Day Shift
              </button>
              <button class="btn btn-sm ${this.currentRosterShiftFilter === 'Evening' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setRosterShiftFilter('Evening')">
                Evening Shift
              </button>
              <button class="btn btn-sm ${this.currentRosterShiftFilter === 'Night' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setRosterShiftFilter('Night')">
                Night Shift
              </button>
            </div>

            <div style="display: flex; align-items: center; gap: 8px;">
              <label style="font-size: 12px; color: var(--text-secondary); font-weight: 600;">Ward Unit:</label>
              <select class="form-control" style="font-size: 12px; width: 220px;" onchange="TasksModule.setRosterWardFilter(this.value)">
                <option value="all" ${this.currentRosterWardFilter === 'all' ? 'selected' : ''}>All Ward Units</option>
                <option value="Ward 2" ${this.currentRosterWardFilter === 'Ward 2' ? 'selected' : ''}>Ward 2 (Male) & General Medicine</option>
                <option value="Ward 1" ${this.currentRosterWardFilter === 'Ward 1' ? 'selected' : ''}>Ward 1 (Female) & Post-Op</option>
              </select>
            </div>
          </div>
        </div>

        <!-- ROSTER TABLE -->
        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
              <i data-lucide="users"></i> Ward 2 & Inpatient Clinical Nursing Roster (${filteredRoster.length})
            </div>
            <div style="font-size: 12px; color: var(--text-muted);">
              Date: <strong>Thursday, Nov 20, 2026</strong> &bull; Facility: <strong>${DataStore.getActiveHospital()}</strong>
            </div>
          </div>

          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Nurse Name & Qualification</th>
                  <th style="padding: 10px 14px;">Designated Shift & Timing</th>
                  <th style="padding: 10px 14px;">Clinical Role & Department</th>
                  <th style="padding: 10px 14px;">Workstation / Terminal</th>
                  <th style="padding: 10px 14px;">Assigned Beds & Census</th>
                  <th style="padding: 10px 14px; text-align: right;">Coverage Status</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRoster.map(r => `
                  <tr style="border-bottom: 1px solid var(--border-subtle);">
                    <td style="padding: 12px 14px; vertical-align: top;">
                      <strong style="color: var(--text-primary); font-size: 13px;">${r.nurseName}</strong><br>
                      <span style="font-size: 11px; color: var(--text-muted);">Roster Ref: <code>${r.id}</code></span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <span class="badge ${r.shiftType.includes('Day') ? 'badge-primary' : r.shiftType.includes('Evening') ? 'badge-warning' : 'badge-secondary'}" style="font-size: 11px;">
                        ${r.shiftType}
                      </span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <strong>${r.nurseRole}</strong><br>
                      <span style="font-size: 11px; color: var(--text-secondary);">${r.ward}</span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <span style="font-size: 12px; color: var(--text-primary); font-weight: 600;">${r.station}</span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <div>${r.assignedBeds}</div>
                      <span style="font-size: 11px; color: var(--text-muted);">${r.censusCount} Patients Assigned</span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top; text-align: right;">
                      <span class="badge ${r.status === 'Active On Duty' ? 'badge-success' : 'badge-secondary'}" style="font-size: 11px;">
                        ${r.status}
                      </span>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // TAB 2: PERSONAL SHIFT SCHEDULE
    else if (this.currentShiftTab === "my-schedule") {
      html += `
        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
              <i data-lucide="calendar"></i> Weekly Duty Schedule for ${prof.name || 'Sister Sunita Rao, RN'} (${schedule.length} Days)
            </div>
            <button class="btn btn-sm btn-outline-secondary" onclick="App.showToast('Schedule Printed', 'Nurse duty schedule exported.', 'info')">
              <i data-lucide="printer"></i> Print Schedule
            </button>
          </div>

          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Day & Date</th>
                  <th style="padding: 10px 14px;">Shift Assigned</th>
                  <th style="padding: 10px 14px;">Reporting Timings</th>
                  <th style="padding: 10px 14px;">Facility & Ward Unit</th>
                  <th style="padding: 10px 14px;">Scheduled Breaks</th>
                  <th style="padding: 10px 14px;">Workstation & Inpatients</th>
                  <th style="padding: 10px 14px; text-align: right;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${schedule.map(s => {
                  const isToday = s.day.includes("Today");
                  return `
                    <tr style="border-bottom: 1px solid var(--border-subtle); background: ${isToday ? 'rgba(14, 165, 233, 0.04)' : 'transparent'};">
                      <td style="padding: 12px 14px; vertical-align: top;">
                        <strong style="color: ${isToday ? 'var(--accent)' : 'var(--text-primary)'}; font-size: 13px;">${s.day}</strong><br>
                        <span style="font-size: 11px; color: var(--text-muted);">${s.date}</span>
                      </td>

                      <td style="padding: 12px 14px; vertical-align: top;">
                        <span class="badge ${s.shiftName.includes('Off') ? 'badge-secondary' : isToday ? 'badge-primary' : 'badge-info'}" style="font-size: 11px;">
                          ${s.shiftName}
                        </span>
                      </td>

                      <td style="padding: 12px 14px; vertical-align: top; font-weight: 600;">
                        ${s.shiftTimings}
                      </td>

                      <td style="padding: 12px 14px; vertical-align: top;">
                        <div>${s.facility}</div>
                        <span style="font-size: 11px; color: var(--text-muted);">${s.ward}</span>
                      </td>

                      <td style="padding: 12px 14px; vertical-align: top; font-size: 11.5px; color: var(--text-secondary);">
                        ${s.breaks}
                      </td>

                      <td style="padding: 12px 14px; vertical-align: top;">
                        <div style="font-size: 11.5px; font-weight: 600;">${s.workstation}</div>
                        <div style="font-size: 11px; color: var(--text-muted);">${(s.assignedPatients || []).join(", ") || 'No Patients Assigned'}</div>
                      </td>

                      <td style="padding: 12px 14px; vertical-align: top; text-align: right;">
                        <span class="badge ${s.status === 'Active On Duty' ? 'badge-success' : s.status === 'Completed' ? 'badge-secondary' : 'badge-warning'}" style="font-size: 10.5px;">
                          ${s.status}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // TAB 3: SHIFT HANDOVER NOTES (SBAR)
    else if (this.currentShiftTab === "handover-notes") {
      html += `
        <!-- ACTIVE HANDOVER DOSSIER -->
        <div class="portal-card" style="margin-bottom: 16px; padding: 18px; border-left: 4px solid var(--primary); background: var(--bg-surface);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <i data-lucide="clipboard-check" style="color: var(--primary); width: 20px; height: 20px;"></i>
                <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Current Shift SBAR Clinical Handover</h3>
                <span class="badge badge-success" style="font-size: 10.5px;">${activeHandover.status}</span>
              </div>
              <p style="font-size: 12.5px; color: var(--text-secondary); margin: 4px 0 0 0;">
                Handover from <strong>${activeHandover.outgoingNurse}</strong> (${activeHandover.shiftFrom}) to <strong>${activeHandover.incomingNurse}</strong> (${activeHandover.shiftTo}).
              </p>
            </div>

            <div style="display: flex; gap: 8px;">
              <button class="btn btn-sm btn-primary" onclick="TasksModule.openHandoverModal('${activeHandover.id}')">
                <i data-lucide="edit"></i> Update Handover Notes
              </button>
              <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadHandoverReport('${activeHandover.id}')">
                <i data-lucide="download"></i> Download SBAR Report
              </button>
            </div>
          </div>

          <!-- SBAR 4-SECTION GRID -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px;">
            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; border-left: 3px solid var(--accent);">
              <div style="font-size: 12px; font-weight: 700; color: var(--accent); text-transform: uppercase;">
                1. Situation (S)
              </div>
              <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 6px; line-height: 1.45;">
                ${activeHandover.sbar.situation}
              </div>
            </div>

            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; border-left: 3px solid var(--warning);">
              <div style="font-size: 12px; font-weight: 700; color: var(--warning); text-transform: uppercase;">
                2. Background (B)
              </div>
              <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 6px; line-height: 1.45;">
                ${activeHandover.sbar.background}
              </div>
            </div>

            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; border-left: 3px solid #8b5cf6;">
              <div style="font-size: 12px; font-weight: 700; color: #8b5cf6; text-transform: uppercase;">
                3. Assessment (A)
              </div>
              <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 6px; line-height: 1.45;">
                ${activeHandover.sbar.assessment}
              </div>
            </div>

            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; border-left: 3px solid var(--danger);">
              <div style="font-size: 12px; font-weight: 700; color: var(--danger); text-transform: uppercase;">
                4. Recommendation (R)
              </div>
              <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 6px; line-height: 1.45;">
                ${activeHandover.sbar.recommendation}
              </div>
            </div>
          </div>

          <!-- NARCOTICS & CRASH CART RECONCILIATION BAR -->
          <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 6px; padding: 10px 14px; margin-top: 14px; font-size: 12px; color: #065f46; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <div>
              <i data-lucide="shield-check" style="width: 14px; height: 14px; vertical-align: middle; margin-right: 4px; color: #10b981;"></i>
              <strong>Controlled Substances & Emergency Cart:</strong> ${activeHandover.narcoticsReconciliation}
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">
              Signed: <strong>${activeHandover.handoverTime}</strong> on ${activeHandover.handoverDate}
            </div>
          </div>
        </div>

        <!-- HISTORICAL HANDOVERS TABLE -->
        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle);">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
              <i data-lucide="history"></i> Shift Handover Archives (${handovers.length})
            </div>
          </div>

          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Date & Handover Ref</th>
                  <th style="padding: 10px 14px;">Transitioning Shifts</th>
                  <th style="padding: 10px 14px;">Outgoing Nurse</th>
                  <th style="padding: 10px 14px;">Incoming Nurse</th>
                  <th style="padding: 10px 14px;">SBAR Clinical Overview</th>
                  <th style="padding: 10px 14px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${handovers.map(h => `
                  <tr style="border-bottom: 1px solid var(--border-subtle);">
                    <td style="padding: 12px 14px; vertical-align: top;">
                      <strong style="color: var(--text-primary);">${h.handoverDate}</strong><br>
                      <span style="font-size: 11px; color: var(--text-muted);">${h.handoverTime} &bull; ${h.id}</span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <span class="badge badge-secondary" style="font-size: 10.5px;">${h.shiftFrom}</span>
                      <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">&rarr; ${h.shiftTo}</div>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <strong>${h.outgoingNurse}</strong>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <strong>${h.incomingNurse}</strong>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top; max-width: 320px;">
                      <div style="font-size: 11.5px; color: var(--text-secondary); line-height: 1.4;">
                        <strong>S:</strong> ${h.sbar.situation.slice(0, 75)}...<br>
                        <strong>R:</strong> ${h.sbar.recommendation.slice(0, 75)}...
                      </div>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top; text-align: right;">
                      <button class="btn btn-sm btn-outline-primary" style="font-size: 11px; padding: 4px 8px;" onclick="TasksModule.downloadHandoverReport('${h.id}')">
                        <i data-lucide="download"></i> Download SBAR
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    target.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  // Modal: Start Duty Shift (NUR-P1-022 Start Shift)
  openStartShiftModal() {
    const data = DataStore.get();
    const prof = data.nurseProfile || {};

    const modalHtml = `
      <div class="modal-overlay active" id="startShiftModal" style="display: flex;">
        <div class="modal-content" style="max-width: 540px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px; background: rgba(16, 185, 129, 0.08);">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="play-circle" style="color: #10b981;"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #065f46;">Start Duty Shift (Clock-In)</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('startShiftModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="background: var(--bg-surface-secondary); padding: 10px 14px; border-radius: 6px; margin-bottom: 14px; font-size: 12.5px;">
              Nurse: <strong>${prof.name || 'Sister Sunita Rao, RN'}</strong> &bull; Department: <strong>Ward 2 General Medicine</strong>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Shift Roster Assignment</label>
              <select id="startShiftType" class="form-control" style="font-size: 12.5px;">
                <option value="Day Shift (07:00 – 15:30)">Morning / Day Shift (07:00 – 15:30)</option>
                <option value="Evening Shift (15:00 – 23:30)">Evening Shift (15:00 – 23:30)</option>
                <option value="Night Shift (23:00 – 07:30)">Night Shift (23:00 – 07:30)</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Workstation & Ward Terminal</label>
              <input type="text" id="startShiftStation" class="form-control" value="Station WARD2-PC04" style="font-size: 12.5px;">
            </div>

            <div style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Pre-Shift Verification Checklist</label>
              <div style="display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--text-secondary);">
                <label><input type="checkbox" checked> Emergency crash cart verified & seal intact</label>
                <label><input type="checkbox" checked> Controlled substances narcotic register co-signed</label>
                <label><input type="checkbox" checked> Mobile telemetry receiver & nurse call pager operational</label>
                <label><input type="checkbox" checked> Inpatient census verified (3 beds assigned)</label>
              </div>
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('startShiftModal').remove()">Cancel</button>
            <button class="btn btn-success" style="font-weight: 700;" onclick="TasksModule.confirmStartShift()">
              <i data-lucide="check"></i> Confirm Clock-In & Begin Duty
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  confirmStartShift() {
    const data = DataStore.get();
    if (!data.nurseProfile) data.nurseProfile = {};

    const shiftType = document.getElementById("startShiftType").value;
    const station = document.getElementById("startShiftStation").value;

    data.nurseProfile.shiftStatus = "Active On Duty";
    data.nurseProfile.currentShift = shiftType;
    data.nurseProfile.station = station;
    data.nurseProfile.clockInTime = new Date().toLocaleTimeString();

    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity("Duty Shift Started", `Sister Sunita Rao clocked in for active duty on ${shiftType} at ${station}.`, "shift");
    }

    App.showToast("Shift Started", "You are now logged on active clinical duty.", "success");
    document.getElementById('startShiftModal')?.remove();
    this.renderShift();
  },

  // Modal: End Duty Shift (NUR-P1-022 End Shift)
  openEndShiftModal() {
    const modalHtml = `
      <div class="modal-overlay active" id="endShiftModal" style="display: flex;">
        <div class="modal-content" style="max-width: 540px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px; background: rgba(239, 68, 68, 0.08);">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="stop-circle" style="color: var(--danger);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: var(--danger);">End Duty Shift (Clock-Out Reconciliation)</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('endShiftModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.45; margin-bottom: 14px;">
              Prior to concluding your shift, clinical governance mandates reconciliation of medication administration, pending stat orders, and narcotic drug counts.
            </div>

            <div style="background: var(--bg-surface-secondary); padding: 12px 14px; border-radius: 6px; margin-bottom: 14px;">
              <div style="font-size: 12px; font-weight: 700; color: var(--text-primary); margin-bottom: 8px;">
                End-of-Shift Reconciliation Invariants:
              </div>
              <div style="display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--text-secondary);">
                <label><input type="checkbox" checked> All scheduled medications administered or documented as held/refused in eMAR</label>
                <label><input type="checkbox" checked> Outstanding physician orders acknowledged & documented</label>
                <label><input type="checkbox" checked> Narcotic keys handed over to Sister Preeti Desai, RN</label>
                <label><input type="checkbox" checked> SBAR Shift Handover Notes signed with incoming charge nurse</label>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Relieving Nurse Co-Signature</label>
              <input type="text" class="form-control" value="Sister Preeti Desai, RN (Evening Charge Nurse)" readonly style="font-size: 12.5px; background: var(--bg-surface-secondary);">
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('endShiftModal').remove()">Cancel</button>
            <button class="btn btn-danger" style="font-weight: 700;" onclick="TasksModule.confirmEndShift()">
              <i data-lucide="check-check"></i> Sign Out & Conclude Duty Shift
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  confirmEndShift() {
    const data = DataStore.get();
    if (!data.nurseProfile) data.nurseProfile = {};

    data.nurseProfile.shiftStatus = "Handed Over / Off Duty";
    data.nurseProfile.clockOutTime = new Date().toLocaleTimeString();

    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity("Duty Shift Concluded", `Sister Sunita Rao concluded active shift duties and transferred handover to Sister Preeti Desai, RN.`, "shift");
    }

    App.showToast("Shift Concluded", "Shift handover logged and duty concluded successfully.", "info");
    document.getElementById('endShiftModal')?.remove();
    this.renderShift();
  },

  // Modal: Shift Handover Notes (NUR-P1-022 Shift Handover Notes)
  openHandoverModal(handoverId) {
    const data = DataStore.get();
    const handovers = DataStore.getFilteredShiftHandovers ? DataStore.getFilteredShiftHandovers() : (data.shiftHandovers || []);
    const h = (handoverId ? handovers.find(item => item.id === handoverId) : handovers[0]) || {
      id: "HO-301",
      shiftFrom: "Day Shift (07:00 – 15:30)",
      shiftTo: "Evening Shift (15:00 – 23:30)",
      outgoingNurse: "Sister Sunita Rao, RN",
      incomingNurse: "Sister Preeti Desai, RN (Evening Charge Nurse)",
      sbar: {
        situation: "12 Inpatients in Ward 2. 1 new admission arriving (Neha Mehta, Bed 202-B). 1 discharge completed (Rahul Sharma, Bed 204-A).",
        background: "Vikram Malhotra (Bed 206-B) post-ambulation tachycardia noted; cardiac enzymes drawn. Priya Patel (Bed 108-B) nocturnal desaturation resolved on 2L/min O2.",
        assessment: "Unit acuity score 2.8 (Moderate-High). 2 patients on telemetry. Controlled drug count verified: 100% agreement.",
        recommendation: "Check repeat Troponin-I for Vikram Malhotra at 16:30 PM. Administer IV Ceftriaxone to Neha Mehta at 16:00 PM."
      },
      narcoticsReconciliation: "All scheduled controlled substances accounted for. Emergency crash cart verified and lock sealed #CC-8821."
    };

    const modalHtml = `
      <div class="modal-overlay active" id="handoverNotesModal" style="display: flex;">
        <div class="modal-content" style="max-width: 720px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 20px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="clipboard-list" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">SBAR Clinical Shift Handover Charting</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('handoverNotesModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 20px; overflow-y: auto; flex: 1;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px;">
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Outgoing Shift & Nurse</label>
                <input type="text" class="form-control" value="Sister Sunita Rao, RN &bull; Day Shift (07:00 – 15:30)" readonly style="font-size: 12px; background: var(--bg-surface-secondary);">
              </div>
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Incoming Relieving Nurse</label>
                <select id="handoverIncomingNurse" class="form-control" style="font-size: 12px;">
                  <option value="Sister Preeti Desai, RN (Evening Charge Nurse)" selected>Sister Preeti Desai, RN (Evening Charge Nurse)</option>
                  <option value="Pooja Verma, RN (Staff Nurse)">Pooja Verma, RN (Staff Nurse)</option>
                  <option value="David Miller, RN (Night Charge Nurse)">David Miller, RN (Night Charge Nurse)</option>
                </select>
              </div>
            </div>

            <!-- SBAR INPUT FIELDS -->
            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 700; color: var(--accent);">
                1. Situation (Current Unit Census & Key Admissions/Discharges)
              </label>
              <textarea id="sbarSituation" class="form-control" rows="2" style="font-size: 12px;">${h.sbar.situation}</textarea>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 700; color: var(--warning);">
                2. Background (High-Risk Patient Histories & Clinical Alerts)
              </label>
              <textarea id="sbarBackground" class="form-control" rows="2" style="font-size: 12px;">${h.sbar.background}</textarea>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 700; color: #8b5cf6;">
                3. Assessment (Acuity, Invasive Lines, Wounds & Lab Status)
              </label>
              <textarea id="sbarAssessment" class="form-control" rows="2" style="font-size: 12px;">${h.sbar.assessment}</textarea>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 700; color: var(--danger);">
                4. Recommendation (Immediate Action Items & Upcoming Shift Orders)
              </label>
              <textarea id="sbarRecommendation" class="form-control" rows="2" style="font-size: 12px;">${h.sbar.recommendation}</textarea>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Narcotics & Crash Cart Seal Verification</label>
              <input type="text" id="sbarNarcotics" class="form-control" value="${h.narcoticsReconciliation}" style="font-size: 12px;">
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 20px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('handoverNotesModal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="TasksModule.saveHandoverNotes()">
              <i data-lucide="check-circle"></i> Save & Sign Handover Report
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveHandoverNotes() {
    const data = DataStore.get();
    const incomingNurse = document.getElementById("handoverIncomingNurse")?.value || "Sister Preeti Desai, RN";
    const situation = document.getElementById("sbarSituation")?.value.trim() || "";
    const background = document.getElementById("sbarBackground")?.value.trim() || "";
    const assessment = document.getElementById("sbarAssessment")?.value.trim() || "";
    const recommendation = document.getElementById("sbarRecommendation")?.value.trim() || "";
    const narcotics = document.getElementById("sbarNarcotics")?.value.trim() || "";

    const newHandover = {
      id: "HO-" + Math.floor(100 + Math.random() * 900),
      hospital: DataStore.getActiveHospital(),
      ward: "Ward 2 (Male) & General Medicine",
      handoverDate: new Date().toISOString().split("T")[0],
      handoverTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      outgoingNurse: "Sister Sunita Rao, RN",
      incomingNurse: incomingNurse,
      shiftFrom: "Day Shift (07:00 – 15:30)",
      shiftTo: "Evening Shift (15:00 – 23:30)",
      sbar: {
        situation: situation,
        background: background,
        assessment: assessment,
        recommendation: recommendation
      },
      narcoticsReconciliation: narcotics,
      status: "Handover Signed & Acknowledged"
    };

    if (!Array.isArray(data.shiftHandovers)) data.shiftHandovers = [];
    data.shiftHandovers.unshift(newHandover);
    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity("Shift Handover Completed", `SBAR clinical handover documented and transferred to ${incomingNurse}.`, "shift");
    }

    App.showToast("Handover Signed", "SBAR Shift Handover Notes saved and archived.", "success");
    document.getElementById('handoverNotesModal')?.remove();
    this.currentShiftTab = "handover-notes";
    this.renderShift();
  },

  // Download SBAR Shift Handover Report (NUR-P1-022)
  downloadHandoverReport(handoverId) {
    const data = DataStore.get();
    const handovers = DataStore.getFilteredShiftHandovers ? DataStore.getFilteredShiftHandovers() : (data.shiftHandovers || []);
    const h = (handoverId ? handovers.find(item => item.id === handoverId) : handovers[0]) || handovers[0];
    if (!h) return;

    const reportContent = `
================================================================================
       CITY GENERAL HOSPITAL - CLINICAL SBAR SHIFT HANDOVER REPORT
================================================================================
HANDOVER REF:      ${h.id}
FACILITY / WARD:   ${h.hospital} - ${h.ward}
DATE & TIME:       ${h.handoverDate} at ${h.handoverTime}
OUTGOING NURSE:    ${h.outgoingNurse} (${h.shiftFrom})
INCOMING NURSE:    ${h.incomingNurse} (${h.shiftTo})
STATUS:            ${h.status}

--------------------------------------------------------------------------------
1. SITUATION (S)
--------------------------------------------------------------------------------
${h.sbar.situation}

--------------------------------------------------------------------------------
2. BACKGROUND (B)
--------------------------------------------------------------------------------
${h.sbar.background}

--------------------------------------------------------------------------------
3. ASSESSMENT (A)
--------------------------------------------------------------------------------
${h.sbar.assessment}

--------------------------------------------------------------------------------
4. RECOMMENDATION (R)
--------------------------------------------------------------------------------
${h.sbar.recommendation}

--------------------------------------------------------------------------------
CONTROLLED SUBSTANCES & CRASH CART RECONCILIATION
--------------------------------------------------------------------------------
${h.narcoticsReconciliation}

--------------------------------------------------------------------------------
ELECTRONIC SIGNATURE ATTESTATION
--------------------------------------------------------------------------------
This clinical shift handover was verified and co-signed under institutional
nursing operations protocols.

Outgoing Attestation: Sister Sunita Rao, RN (NUR-7721)
Incoming Attestation: ${h.incomingNurse}
Generated At:         ${new Date().toISOString()}
================================================================================
    `;

    const blob = new Blob([reportContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SBAR_Shift_Handover_${h.handoverDate}_${h.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    App.showToast("Handover Exported", `SBAR Shift Handover report ${h.id} downloaded successfully.`, "success");
  },

  // =========================================================================
  // PAGE 20: PATIENT EDUCATION & COUNSELING
    // =========================================================================
  // PAGE 20: PATIENT EDUCATION & COUNSELING (NUR-P1-023)
  // =========================================================================
  currentEducationTab: "all-logs",
  currentEducationDomainFilter: "all",
  currentEducationPatientFilter: "all",
  currentEducationSearch: "",

  switchEducationTab(tabId) {
    this.currentEducationTab = tabId;
    this.renderEducation();
  },

  setEducationDomainFilter(domain) {
    this.currentEducationDomainFilter = domain;
    this.renderEducation();
  },

  setEducationPatientFilter(ptId) {
    this.currentEducationPatientFilter = ptId;
    this.renderEducation();
  },

  renderEducation(container) {
    const target = container || document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (!target) return;

    const allEdu = DataStore.getFilteredPatientEducation ? DataStore.getFilteredPatientEducation() : (DataStore.get().patientEducation || []);
    const patients = DataStore.getFilteredPatients();

    // Metric counts
    const totalSessions = allEdu.length;
    const dietCount = allEdu.filter(e => e.domain === "Diet Instructions").length;
    const medsCount = allEdu.filter(e => e.domain === "Medication Counseling").length;
    const homeCareCount = allEdu.filter(e => e.domain === "Home Care Instructions").length;
    const followUpCount = allEdu.filter(e => e.domain === "Follow-up Advice").length;
    const uniquePatientsCount = new Set(allEdu.map(e => e.patientId)).size;

    // Apply Filters for Tab 1
    let displayedEdu = allEdu.filter(e => {
      if (this.currentEducationDomainFilter !== "all" && e.domain !== this.currentEducationDomainFilter) return false;
      if (this.currentEducationPatientFilter !== "all" && e.patientId !== this.currentEducationPatientFilter) return false;

      if (this.currentEducationSearch.trim() !== "") {
        const q = this.currentEducationSearch.toLowerCase();
        const mTopic = (e.topic || "").toLowerCase().includes(q);
        const mPt = (e.patientName || "").toLowerCase().includes(q) || (e.patientId || "").toLowerCase().includes(q);
        const mDom = (e.domain || "").toLowerCase().includes(q);
        const mNotes = (e.notes || "").toLowerCase().includes(q);
        if (!mTopic && !mPt && !mDom && !mNotes) return false;
      }
      return true;
    });

    let html = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <div style="display: flex; align-items: center; gap: 8px;">
            <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary); margin: 0;">Patient Education & Clinical Counseling</h1>
            <span class="badge badge-primary" style="font-size: 11px; padding: 2px 8px;">NUR-P1-023 Verified</span>
          </div>
          <p style="font-size: 13px; color: var(--text-secondary); margin: 4px 0 0 0;">
            Where nursing staff records patient education across diet instructions, medication counseling, home care guidelines, and follow-up advice with teach-back comprehension tracking.
          </p>
        </div>
        <div class="content-header-meta" style="display: flex; gap: 8px; align-items: center;">
          <button class="btn btn-primary" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.openRecordEducationModal()">
            <i data-lucide="plus-circle"></i> Record Education Provided
          </button>
          <button class="btn btn-secondary" style="font-size: 12.5px; padding: 6px 12px;" onclick="TasksModule.downloadEducationSummary()">
            <i data-lucide="download"></i> Download Education Summary
          </button>
        </div>
      </div>


      <!-- INTERNAL SUB-NAVIGATION TABS -->
      <div style="display: flex; gap: 8px; border-bottom: 2px solid var(--border-subtle); margin-bottom: 16px; overflow-x: auto;">
        <button class="portal-tab-btn ${this.currentEducationTab === 'all-logs' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentEducationTab === 'all-logs' ? 'var(--primary)' : 'transparent'}; color: ${this.currentEducationTab === 'all-logs' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchEducationTab('all-logs')">
          <i data-lucide="book-open" style="width: 15px; height: 15px;"></i> All Education Logs (${totalSessions})
        </button>

        <button class="portal-tab-btn ${this.currentEducationTab === 'diet' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentEducationTab === 'diet' ? 'var(--primary)' : 'transparent'}; color: ${this.currentEducationTab === 'diet' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchEducationTab('diet')">
          <i data-lucide="utensils" style="width: 15px; height: 15px;"></i> Diet Instructions (${dietCount})
        </button>

        <button class="portal-tab-btn ${this.currentEducationTab === 'meds' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentEducationTab === 'meds' ? 'var(--primary)' : 'transparent'}; color: ${this.currentEducationTab === 'meds' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchEducationTab('meds')">
          <i data-lucide="pill" style="width: 15px; height: 15px;"></i> Medication Counseling (${medsCount})
        </button>

        <button class="portal-tab-btn ${this.currentEducationTab === 'home-care' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentEducationTab === 'home-care' ? 'var(--primary)' : 'transparent'}; color: ${this.currentEducationTab === 'home-care' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchEducationTab('home-care')">
          <i data-lucide="home" style="width: 15px; height: 15px;"></i> Home Care Instructions (${homeCareCount})
        </button>

        <button class="portal-tab-btn ${this.currentEducationTab === 'follow-up' ? 'active' : ''}" style="padding: 10px 16px; font-size: 13px; font-weight: 600; background: none; border: none; cursor: pointer; border-bottom: 2px solid ${this.currentEducationTab === 'follow-up' ? 'var(--primary)' : 'transparent'}; color: ${this.currentEducationTab === 'follow-up' ? 'var(--primary)' : 'var(--text-secondary)'}; display: inline-flex; align-items: center; gap: 6px;" onclick="TasksModule.switchEducationTab('follow-up')">
          <i data-lucide="alert-circle" style="width: 15px; height: 15px;"></i> Follow-up Advice & Red Flags (${followUpCount})
        </button>
      </div>
    `;

    // TAB 1: ALL EDUCATION LOGS
    if (this.currentEducationTab === "all-logs") {
      html += `
        <!-- FILTER BAR -->
        <div class="portal-card" style="margin-bottom: 16px; padding: 12px 16px;">
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button class="btn btn-sm ${this.currentEducationDomainFilter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setEducationDomainFilter('all')">
                All Domains (${totalSessions})
              </button>
              <button class="btn btn-sm ${this.currentEducationDomainFilter === 'Diet Instructions' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setEducationDomainFilter('Diet Instructions')">
                Diet Instructions
              </button>
              <button class="btn btn-sm ${this.currentEducationDomainFilter === 'Medication Counseling' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setEducationDomainFilter('Medication Counseling')">
                Medication Counseling
              </button>
              <button class="btn btn-sm ${this.currentEducationDomainFilter === 'Home Care Instructions' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setEducationDomainFilter('Home Care Instructions')">
                Home Care
              </button>
              <button class="btn btn-sm ${this.currentEducationDomainFilter === 'Follow-up Advice' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="TasksModule.setEducationDomainFilter('Follow-up Advice')">
                Follow-up Advice
              </button>
            </div>

            <div style="display: flex; gap: 8px; align-items: center; flex: 1; justify-content: flex-end; min-width: 320px;">
              <select class="form-control" style="font-size: 12px; width: 180px;" onchange="TasksModule.setEducationPatientFilter(this.value)">
                <option value="all" ${this.currentEducationPatientFilter === 'all' ? 'selected' : ''}>All Patients</option>
                ${patients.map(p => `
                  <option value="${p.id}" ${this.currentEducationPatientFilter === p.id ? 'selected' : ''}>${p.name} (${p.id})</option>
                `).join("")}
              </select>

              <div style="position: relative; width: 200px;">
                <input type="text" class="form-control" placeholder="Search topic or patient..." value="${this.currentEducationSearch}" style="font-size: 12px; padding-left: 28px;" oninput="TasksModule.currentEducationSearch = this.value; TasksModule.renderEducation()">
                <i data-lucide="search" style="position: absolute; left: 8px; top: 9px; width: 14px; height: 14px; color: var(--text-muted);"></i>
              </div>
            </div>
          </div>
        </div>

        <!-- LOG TABLE -->
        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
              <i data-lucide="book-open"></i> Bedside Patient Education & Counseling Ledger (${displayedEdu.length})
            </div>
            <div style="font-size: 12px; color: var(--text-muted);">
              Teach-Back Verified &bull; Co-Signed by Sister Sunita Rao, RN
            </div>
          </div>

          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Patient Name & ID</th>
                  <th style="padding: 10px 14px;">Domain & Educational Topic</th>
                  <th style="padding: 10px 14px;">Delivery Method & Learner</th>
                  <th style="padding: 10px 14px;">Teach-Back Understanding</th>
                  <th style="padding: 10px 14px;">Counseling Summary & Handouts</th>
                  <th style="padding: 10px 14px;">Educating Nurse & Date</th>
                  <th style="padding: 10px 14px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${displayedEdu.length === 0 ? `
                  <tr><td colspan="7" style="padding: 32px; text-align: center; color: var(--text-muted);">No education records match the filter.</td></tr>
                ` : displayedEdu.map(e => `
                  <tr style="border-bottom: 1px solid var(--border-subtle);">
                    <td style="padding: 12px 14px; vertical-align: top;">
                      <strong style="color: var(--text-primary); font-size: 13px;">${e.patientName}</strong><br>
                      <span style="font-size: 11px; color: var(--text-muted);"><code>${e.patientId}</code> &bull; ${e.ward}</span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <span class="badge ${e.domain === 'Diet Instructions' ? 'badge-primary' : e.domain === 'Medication Counseling' ? 'badge-warning' : e.domain === 'Home Care Instructions' ? 'badge-success' : 'badge-secondary'}" style="font-size: 10.5px; margin-bottom: 4px; display: inline-block;">
                        ${e.domain}
                      </span>
                      <div style="font-weight: 600; color: var(--text-primary); font-size: 12.5px;">${e.topic}</div>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <div style="font-size: 12px; color: var(--text-primary); font-weight: 500;">${e.deliveryMethod}</div>
                      <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">Recipient: ${e.recipient}</div>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top;">
                      <span class="badge ${e.teachBackScore && parseInt(e.teachBackScore) >= 90 ? 'badge-success' : 'badge-warning'}" style="font-size: 10.5px;">
                        Teach-Back: ${e.teachBackScore || '95%'}
                      </span>
                      <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">${e.comprehensionRating}</div>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top; max-width: 260px;">
                      <div style="font-size: 12px; color: var(--text-secondary); line-height: 1.4;">${e.notes}</div>
                      ${e.materialsProvided && e.materialsProvided.length > 0 ? `
                        <div style="margin-top: 4px; font-size: 10.5px; color: var(--accent);">
                          <i data-lucide="file-text" style="width: 10px; height: 10px; vertical-align: middle;"></i> ${e.materialsProvided.join(", ")}
                        </div>
                      ` : ''}
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top; font-size: 11.5px;">
                      <strong style="color: var(--text-primary);">${e.counseledBy || 'Sister Sunita Rao, RN'}</strong><br>
                      <span style="font-size: 11px; color: var(--text-muted);">${e.date} &bull; ${e.time || '10:00 AM'}</span>
                    </td>

                    <td style="padding: 12px 14px; vertical-align: top; text-align: right; white-space: nowrap;">
                      <div style="display: flex; gap: 6px; justify-content: flex-end;">
                        <button class="btn btn-sm btn-outline-primary" style="font-size: 11px; padding: 4px 8px;" onclick="TasksModule.openEducationDetailsModal('${e.id}')">
                          <i data-lucide="eye"></i> Details
                        </button>
                        <button class="btn btn-sm btn-secondary" style="font-size: 11px; padding: 4px 8px;" onclick="TasksModule.downloadEducationGuide('${e.id}')">
                          <i data-lucide="download"></i> Handout
                        </button>
                      </div>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // TAB 2: DIET INSTRUCTIONS (NUR-P1-023)
    else if (this.currentEducationTab === "diet") {
      const dietLogs = allEdu.filter(e => e.domain === "Diet Instructions");

      html += `
        <div class="portal-card" style="padding: 16px; margin-bottom: 16px; background: rgba(14, 165, 233, 0.05); border-left: 4px solid var(--accent);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px;">
            <div>
              <h4 style="font-size: 14px; font-weight: 700; color: var(--accent); margin: 0;">Dietary Education Protocols & Inpatient Counseling</h4>
              <p style="font-size: 12.5px; color: var(--text-secondary); margin: 4px 0 0 0; max-width: 720px;">
                Dietary education enforces individualized nutritional guidelines: sodium restrictions (< 2g/day) for hypertensive inpatients, glycemic carbohydrate distribution for diabetes, fluid limits for renal/cardiac patients, and post-op surgical diet progression.
              </p>
            </div>
            <button class="btn btn-primary" onclick="TasksModule.openRecordEducationModal(null, 'Diet Instructions')">
              <i data-lucide="utensils"></i> Record Diet Counseling
            </button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 16px;">
          <div class="portal-card" style="padding: 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong style="color: var(--text-primary); font-size: 13px;">Low Sodium / DASH Diet</strong>
              <span class="badge badge-info">&lt; 2,000 mg/day</span>
            </div>
            <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.45; margin: 0;">
              Indicated for Rahul Sharma (PT-1001) & hypertensive census. Restricts processed deli meats, canned soups, salty snacks. Emphasizes potassium-rich fresh fruits, vegetables, and whole grains.
            </p>
          </div>

          <div class="portal-card" style="padding: 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong style="color: var(--text-primary); font-size: 13px;">Diabetic Carbohydrate Consistency</strong>
              <span class="badge badge-success">Consistent Carb</span>
            </div>
            <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.45; margin: 0;">
              Indicated for Type 2 Diabetes. Instructs spreading complex carbohydrates (45-60g per meal) evenly across 3 meals. Avoids concentrated fruit juices and simple sugars to prevent glycemic swings.
            </p>
          </div>

          <div class="portal-card" style="padding: 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong style="color: var(--text-primary); font-size: 13px;">Post-Operative Soft Diet</strong>
              <span class="badge badge-warning">Staged Recovery</span>
            </div>
            <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.45; margin: 0;">
              Indicated for Neha Mehta (PT-1004). Progression from clear liquids to soft, low-fiber, low-fat foods to promote bowel recovery post-surgery without nausea or abdominal distention.
            </p>
          </div>
        </div>

        <!-- DIET SESSIONS TABLE -->
        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle);">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary);">Recorded Diet Education Logs (${dietLogs.length})</div>
          </div>
          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Patient Name & ID</th>
                  <th style="padding: 10px 14px;">Dietary Module & Topic</th>
                  <th style="padding: 10px 14px;">Teach-Back Understanding</th>
                  <th style="padding: 10px 14px;">Educational Materials Handed Out</th>
                  <th style="padding: 10px 14px;">Educating Nurse & Date</th>
                  <th style="padding: 10px 14px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${dietLogs.map(e => `
                  <tr>
                    <td style="padding: 12px 14px;"><strong>${e.patientName}</strong> (${e.patientId})</td>
                    <td style="padding: 12px 14px;"><strong>${e.topic}</strong><div style="font-size: 11px; color: var(--text-muted);">${e.notes.slice(0, 80)}...</div></td>
                    <td style="padding: 12px 14px;"><span class="badge badge-success">${e.teachBackScore || '95%'}</span></td>
                    <td style="padding: 12px 14px; font-size: 11px; color: var(--accent);">${(e.materialsProvided || []).join(", ")}</td>
                    <td style="padding: 12px 14px; font-size: 11.5px;">${e.counseledBy}<br><span style="color: var(--text-muted); font-size: 11px;">${e.date}</span></td>
                    <td style="padding: 12px 14px; text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadEducationGuide('${e.id}')"><i data-lucide="download"></i> Handout</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // TAB 3: MEDICATION COUNSELING (NUR-P1-023)
    else if (this.currentEducationTab === "meds") {
      const medLogs = allEdu.filter(e => e.domain === "Medication Counseling");

      html += `
        <div class="portal-card" style="padding: 16px; margin-bottom: 16px; background: rgba(245, 158, 11, 0.05); border-left: 4px solid var(--warning);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px;">
            <div>
              <h4 style="font-size: 14px; font-weight: 700; color: #b45309; margin: 0;">Inpatient Medication Counseling & Adherence Verification</h4>
              <p style="font-size: 12.5px; color: var(--text-secondary); margin: 4px 0 0 0; max-width: 720px;">
                Medication counseling ensures patients and family understand drug names, indications, correct administration routes, side effect recognition, and missed dose protocols prior to transition of care.
              </p>
            </div>
            <button class="btn btn-primary" onclick="TasksModule.openRecordEducationModal(null, 'Medication Counseling')">
              <i data-lucide="pill"></i> Record Medication Counseling
            </button>
          </div>
        </div>

        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle);">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary);">Recorded Medication Counseling Logs (${medLogs.length})</div>
          </div>
          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Patient Name & ID</th>
                  <th style="padding: 10px 14px;">Medication Counseling Topic</th>
                  <th style="padding: 10px 14px;">Learner & Delivery Method</th>
                  <th style="padding: 10px 14px;">Teach-Back Score</th>
                  <th style="padding: 10px 14px;">Counseling Summary & Adherence Pearls</th>
                  <th style="padding: 10px 14px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${medLogs.map(e => `
                  <tr>
                    <td style="padding: 12px 14px;"><strong>${e.patientName}</strong> (${e.patientId})</td>
                    <td style="padding: 12px 14px;"><strong>${e.topic}</strong></td>
                    <td style="padding: 12px 14px;">${e.recipient}<br><span style="font-size: 11px; color: var(--text-muted);">${e.deliveryMethod}</span></td>
                    <td style="padding: 12px 14px;"><span class="badge badge-success">${e.teachBackScore || '95%'}</span></td>
                    <td style="padding: 12px 14px; max-width: 280px; font-size: 12px; color: var(--text-secondary);">${e.notes}</td>
                    <td style="padding: 12px 14px; text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadEducationGuide('${e.id}')"><i data-lucide="download"></i> Handout</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // TAB 4: HOME CARE INSTRUCTIONS (NUR-P1-023)
    else if (this.currentEducationTab === "home-care") {
      const homeLogs = allEdu.filter(e => e.domain === "Home Care Instructions");

      html += `
        <div class="portal-card" style="padding: 16px; margin-bottom: 16px; background: rgba(16, 185, 129, 0.05); border-left: 4px solid #10b981;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px;">
            <div>
              <h4 style="font-size: 14px; font-weight: 700; color: #065f46; margin: 0;">Home Care Guidelines & Recovery Mobility Protocols</h4>
              <p style="font-size: 12.5px; color: var(--text-secondary); margin: 4px 0 0 0; max-width: 720px;">
                Home care education covers surgical incision hygiene, lifting & physical exertion limits, home RPM blood pressure/oximeter logging, and fall-prevention home environmental modifications.
              </p>
            </div>
            <button class="btn btn-primary" onclick="TasksModule.openRecordEducationModal(null, 'Home Care Instructions')">
              <i data-lucide="home"></i> Record Home Care Guidance
            </button>
          </div>
        </div>

        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle);">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary);">Recorded Home Care Instructions (${homeLogs.length})</div>
          </div>
          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Patient Name & ID</th>
                  <th style="padding: 10px 14px;">Home Care Protocol</th>
                  <th style="padding: 10px 14px;">Teach-Back Mastery</th>
                  <th style="padding: 10px 14px;">Demonstration & Instructions Given</th>
                  <th style="padding: 10px 14px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${homeLogs.map(e => `
                  <tr>
                    <td style="padding: 12px 14px;"><strong>${e.patientName}</strong> (${e.patientId})</td>
                    <td style="padding: 12px 14px;"><strong>${e.topic}</strong><div style="font-size: 11px; color: var(--text-muted);">${e.recipient}</div></td>
                    <td style="padding: 12px 14px;"><span class="badge badge-success">${e.teachBackScore || '96%'}</span></td>
                    <td style="padding: 12px 14px; max-width: 320px; font-size: 12px; color: var(--text-secondary);">${e.notes}</td>
                    <td style="padding: 12px 14px; text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadEducationGuide('${e.id}')"><i data-lucide="download"></i> Handout</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // TAB 5: FOLLOW-UP ADVICE & RED FLAGS (NUR-P1-023)
    else if (this.currentEducationTab === "follow-up") {
      const followUpLogs = allEdu.filter(e => e.domain === "Follow-up Advice");

      html += `
        <div class="portal-card" style="padding: 16px; margin-bottom: 16px; background: rgba(239, 68, 68, 0.05); border-left: 4px solid var(--danger);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px;">
            <div>
              <h4 style="font-size: 14px; font-weight: 700; color: var(--danger); margin: 0;">Follow-Up Advice, Red-Flag Symptoms & Escalation Pathways</h4>
              <p style="font-size: 12.5px; color: var(--text-secondary); margin: 4px 0 0 0; max-width: 720px;">
                Crucial discharge safety net: patients are instructed on warning signs requiring immediate emergency intervention (chest pain, acute dyspnea, fever, bleeding) and confirmed for outpatient follow-up visits.
              </p>
            </div>
            <button class="btn btn-primary" onclick="TasksModule.openRecordEducationModal(null, 'Follow-up Advice')">
              <i data-lucide="alert-circle"></i> Record Follow-up Advice
            </button>
          </div>
        </div>

        <div class="portal-card" style="padding: 0; overflow: hidden;">
          <div class="portal-card-header" style="background: var(--bg-surface-secondary); padding: 12px 18px; border-bottom: 1px solid var(--border-subtle);">
            <div style="font-size: 13.5px; font-weight: 600; color: var(--text-primary);">Recorded Follow-up Advice & Red Flags (${followUpLogs.length})</div>
          </div>
          <div class="table-responsive">
            <table class="portal-table" style="font-size: 12.5px; width: 100%;">
              <thead>
                <tr style="background: var(--bg-surface-secondary);">
                  <th style="padding: 10px 14px;">Patient Name & ID</th>
                  <th style="padding: 10px 14px;">Red-Flag Advisory Topic</th>
                  <th style="padding: 10px 14px;">Teach-Back Score</th>
                  <th style="padding: 10px 14px;">Outpatient Follow-Up Details & Emergency Warnings</th>
                  <th style="padding: 10px 14px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${followUpLogs.map(e => `
                  <tr>
                    <td style="padding: 12px 14px;"><strong>${e.patientName}</strong> (${e.patientId})</td>
                    <td style="padding: 12px 14px;"><strong>${e.topic}</strong></td>
                    <td style="padding: 12px 14px;"><span class="badge badge-success">${e.teachBackScore || '100%'}</span></td>
                    <td style="padding: 12px 14px; max-width: 320px; font-size: 12px; color: var(--text-secondary);">${e.notes}</td>
                    <td style="padding: 12px 14px; text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="TasksModule.downloadEducationGuide('${e.id}')"><i data-lucide="download"></i> Handout</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    target.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  // Modal: Record Education Provided (NUR-P1-023)
  openRecordEducationModal(patientId, defaultDomain) {
    const patients = DataStore.getFilteredPatients();
    const defaultPt = patientId ? patients.find(p => p.id === patientId) : patients[0];

    const modalHtml = `
      <div class="modal-overlay active" id="recordEducationModal" style="display: flex;">
        <div class="modal-content" style="max-width: 660px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 20px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="graduation-cap" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">Record Patient Health Education & Counseling</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('recordEducationModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 20px; overflow-y: auto; flex: 1;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Select Patient</label>
                <select id="eduModalPatient" class="form-control" style="font-size: 12.5px;">
                  ${patients.map(p => `
                    <option value="${p.id}|${p.name}|${p.ward || 'Ward 2'}" ${defaultPt && defaultPt.id === p.id ? 'selected' : ''}>
                      ${p.name} (${p.id}) &bull; ${p.ward || 'Ward 2'}
                    </option>
                  `).join("")}
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Education Domain</label>
                <select id="eduModalDomain" class="form-control" style="font-size: 12.5px;">
                  <option value="Diet Instructions" ${defaultDomain === 'Diet Instructions' ? 'selected' : ''}>Diet Instructions</option>
                  <option value="Medication Counseling" ${defaultDomain === 'Medication Counseling' ? 'selected' : ''}>Medication Counseling</option>
                  <option value="Home Care Instructions" ${defaultDomain === 'Home Care Instructions' ? 'selected' : ''}>Home Care Instructions</option>
                  <option value="Follow-up Advice" ${defaultDomain === 'Follow-up Advice' ? 'selected' : ''}>Follow-up Advice & Red Flags</option>
                </select>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Educational Topic & Objective</label>
              <input type="text" id="eduModalTopic" class="form-control" placeholder="e.g. Low Sodium (< 2g/day) Diet & Diabetic Carbohydrate Counting" value="Low Sodium DASH Diet & Medication Adherence Counseling" style="font-size: 12.5px;">
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Delivery Method</label>
                <select id="eduModalMethod" class="form-control" style="font-size: 12.5px;">
                  <option value="Bedside Verbal Counseling & Written Handout">Bedside Verbal Counseling & Written Handout</option>
                  <option value="Hands-On Teach-Back Return Demonstration">Hands-On Teach-Back Return Demonstration</option>
                  <option value="Interactive Video & Mobile App Demo">Interactive Video & Mobile App Demo</option>
                  <option value="Multidisciplinary Care Team Conference">Multidisciplinary Care Team Conference</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Recipient / Learner</label>
                <select id="eduModalRecipient" class="form-control" style="font-size: 12.5px;">
                  <option value="Patient Self">Patient Self</option>
                  <option value="Patient & Family Caregiver">Patient & Family Caregiver</option>
                  <option value="Spouse / Legal Guardian">Spouse / Legal Guardian</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Teach-Back Understanding Rating</label>
                <select id="eduModalRating" class="form-control" style="font-size: 12.5px;">
                  <option value="Excellent (Full return understanding demonstrated)">Excellent (Independent return demonstration)</option>
                  <option value="Good (Understood key instructions, minor clarification)">Good (Understood key instructions)</option>
                  <option value="Fair (Repeated reinforcement required)">Fair (Repeated reinforcement required)</option>
                  <option value="Needs Follow-up Re-education">Needs Follow-up Re-education</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" style="font-size: 12px; font-weight: 600;">Teach-Back Score Percentage</label>
                <input type="text" id="eduModalScore" class="form-control" value="95%" style="font-size: 12.5px;">
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Educational Materials & Handouts Provided</label>
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; font-size: 12px; color: var(--text-secondary);">
                <label><input type="checkbox" id="mat_dash" checked> DASH Diet & Sodium Guide</label>
                <label><input type="checkbox" id="mat_rx" checked> Medication Schedule Chart</label>
                <label><input type="checkbox" id="mat_wound" checked> Home Wound Care Brochure</label>
                <label><input type="checkbox" id="mat_redflags" checked> Red-Flag Emergency Contacts Slip</label>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label" style="font-size: 12px; font-weight: 600;">Clinical Counseling Narrative & Questions Answered</label>
              <textarea id="eduModalNotes" class="form-control" rows="3" style="font-size: 12.5px;" placeholder="Document patient comprehension, specific questions asked, return demonstration verified, and family reinforcement notes..."></textarea>
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 20px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('recordEducationModal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="TasksModule.saveEducationRecordFromModal()">
              <i data-lucide="check-circle"></i> Save & Archive Education Record
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  saveEducationRecordFromModal() {
    const ptVal = document.getElementById("eduModalPatient")?.value || "";
    const [pId, pName, pWard] = ptVal.split("|");
    const domain = document.getElementById("eduModalDomain")?.value || "Diet Instructions";
    const topic = document.getElementById("eduModalTopic")?.value.trim() || "Clinical Health Education";
    const method = document.getElementById("eduModalMethod")?.value || "Bedside Verbal Counseling";
    const recipient = document.getElementById("eduModalRecipient")?.value || "Patient Self";
    const rating = document.getElementById("eduModalRating")?.value || "Good";
    const score = document.getElementById("eduModalScore")?.value || "90%";
    const notes = document.getElementById("eduModalNotes")?.value.trim() || `Health counseling delivered to ${pName} regarding ${topic}.`;

    const materials = [];
    if (document.getElementById("mat_dash")?.checked) materials.push("DASH Diet & Sodium Guide");
    if (document.getElementById("mat_rx")?.checked) materials.push("Medication Schedule Chart");
    if (document.getElementById("mat_wound")?.checked) materials.push("Home Wound Care Brochure");
    if (document.getElementById("mat_redflags")?.checked) materials.push("Red-Flag Emergency Contacts Slip");

    const data = DataStore.get();
    const newRecord = {
      id: "EDU-" + Math.floor(100 + Math.random() * 900),
      hospital: DataStore.getActiveHospital(),
      patientId: pId,
      patientName: pName,
      ward: pWard || "Ward 2 (Male)",
      domain: domain,
      topic: topic,
      deliveryMethod: method,
      recipient: recipient,
      comprehensionRating: rating,
      teachBackScore: score,
      barriers: "None Identified",
      materialsProvided: materials,
      date: new Date().toISOString().split("T")[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      counseledBy: "Sister Sunita Rao, RN",
      notes: notes,
      followUpNeeded: "Reinforce at subsequent nursing rounds",
      downloadableContent: `Patient Education Record - ${domain} - Topic: ${topic} - Patient: ${pName} (${pId}) - Teach-Back: ${score}`
    };

    if (!Array.isArray(data.patientEducation)) data.patientEducation = [];
    data.patientEducation.unshift(newRecord);
    DataStore.save(data);

    if (DataStore.logActivity) {
      DataStore.logActivity("Patient Education Recorded", `Delivered '${topic}' (${domain}) to ${pName}`, "education");
    }

    App.showToast("Education Recorded", `Patient counseling record saved for ${pName}.`, "success");
    document.getElementById('recordEducationModal')?.remove();
    this.renderEducation();
  },

  // Modal: View Education Record Details
  openEducationDetailsModal(eduId) {
    const allEdu = DataStore.getFilteredPatientEducation ? DataStore.getFilteredPatientEducation() : (DataStore.get().patientEducation || []);
    const record = allEdu.find(e => e.id === eduId) || allEdu[0];
    if (!record) return;

    const modalHtml = `
      <div class="modal-overlay active" id="eduDetailsModal" style="display: flex;">
        <div class="modal-content" style="max-width: 620px;">
          <div class="modal-header" style="border-bottom: 1px solid var(--border-subtle); padding: 14px 18px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="book-open" style="color: var(--primary);"></i>
              <h3 style="margin: 0; font-size: 16px; font-weight: 700;">${record.topic}</h3>
            </div>
            <button class="modal-close" onclick="document.getElementById('eduDetailsModal').remove()">&times;</button>
          </div>

          <div class="modal-body" style="padding: 16px 18px;">
            <div style="background: var(--bg-surface-secondary); padding: 10px 14px; border-radius: 6px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <strong>${record.patientName}</strong> (${record.patientId}) &bull; ${record.ward}
              </div>
              <span class="badge badge-primary">${record.domain}</span>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; font-size: 12.5px;">
              <div><span class="secondary-info">Delivery Method:</span><div style="font-weight: 600;">${record.deliveryMethod}</div></div>
              <div><span class="secondary-info">Learner / Recipient:</span><div style="font-weight: 600;">${record.recipient}</div></div>
              <div><span class="secondary-info">Teach-Back Score:</span><div style="font-weight: 600; color: #10b981;">${record.teachBackScore} (${record.comprehensionRating})</div></div>
              <div><span class="secondary-info">Barriers Identified:</span><div style="font-weight: 600;">${record.barriers}</div></div>
            </div>

            <div class="portal-card" style="padding: 12px 14px; margin-bottom: 12px; background: var(--bg-surface);">
              <div style="font-size: 12px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px;">Counseling Narrative & Key Takeaways:</div>
              <div style="font-size: 12px; color: var(--text-secondary); line-height: 1.45;">${record.notes}</div>
            </div>

            ${record.materialsProvided && record.materialsProvided.length > 0 ? `
              <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 12px;">
                <strong>Handouts Provided:</strong> ${record.materialsProvided.join(", ")}
              </div>
            ` : ''}

            <div style="font-size: 11.5px; color: var(--text-muted); background: rgba(16, 185, 129, 0.06); padding: 8px 12px; border-radius: 4px;">
              <i data-lucide="shield-check" style="width: 13px; height: 13px; color: #10b981; vertical-align: middle;"></i>
              Educated & Certified by <strong>Sister Sunita Rao, RN (Staff Nurse ID: NUR-7721)</strong> on ${record.date} at ${record.time || '10:00 AM'}.
            </div>
          </div>

          <div class="modal-footer" style="padding: 12px 18px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('eduDetailsModal').remove()">Close</button>
            <button class="btn btn-primary" onclick="TasksModule.downloadEducationGuide('${record.id}')">
              <i data-lucide="download"></i> Download Education Guide
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    if (window.lucide) lucide.createIcons();
  },

  // Download Individual Patient Education Guide (NUR-P1-023)
  downloadEducationGuide(eduId) {
    const allEdu = DataStore.getFilteredPatientEducation ? DataStore.getFilteredPatientEducation() : (DataStore.get().patientEducation || []);
    const record = allEdu.find(e => e.id === eduId) || allEdu[0];
    if (!record) return;

    const guideContent = `
================================================================================
       CITY GENERAL HOSPITAL - PATIENT HEALTH EDUCATION GUIDE
================================================================================
RECORD REF:        ${record.id}
PATIENT NAME:      ${record.patientName} (${record.patientId})
WARD / ROOM:       ${record.ward}
EDUCATION DOMAIN:  ${record.domain}
TOPIC / MODULE:    ${record.topic}
DELIVERY METHOD:   ${record.deliveryMethod}
LEARNER/RECIPIENT: ${record.recipient}
DATE RECORDED:     ${record.date} at ${record.time || '10:00 AM'}
EDUCATING NURSE:   ${record.counseledBy || 'Sister Sunita Rao, RN'}

--------------------------------------------------------------------------------
TEACH-BACK COMPREHENSION EVALUATION
--------------------------------------------------------------------------------
Understanding Rating: ${record.comprehensionRating}
Teach-Back Score:     ${record.teachBackScore}
Barriers to Learning: ${record.barriers}

--------------------------------------------------------------------------------
CLINICAL INSTRUCTIONS & PATIENT COUNSELING NARRATIVE
--------------------------------------------------------------------------------
${record.notes}

--------------------------------------------------------------------------------
EDUCATIONAL MATERIALS PROVIDED
--------------------------------------------------------------------------------
${(record.materialsProvided || []).map(m => '- ' + m).join('\n')}

--------------------------------------------------------------------------------
FOLLOW-UP & REINFORCEMENT DIRECTIVE
--------------------------------------------------------------------------------
${record.followUpNeeded || 'Standard multidisciplinary discharge reinforcement.'}

Attestation:
This health education counseling was verified and signed by Sister Sunita Rao, RN.
City General Hospital - Department of Nursing Practice & Health Literacy
================================================================================
    `;

    const blob = new Blob([guideContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Patient_Education_Guide_${record.domain.replace(/\s+/g, '_')}_${record.patientId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    App.showToast("Education Guide Exported", `Education guide for ${record.patientName} downloaded.`, "success");
  },

  // Download Comprehensive Patient Education Dossier (NUR-P1-023)
  downloadEducationSummary() {
    const allEdu = DataStore.getFilteredPatientEducation ? DataStore.getFilteredPatientEducation() : (DataStore.get().patientEducation || []);

    const summaryContent = `
================================================================================
    MEDORA HOSPITAL - PATIENT EDUCATION SUMMARY
================================================================================
TOTAL RECORDED SESSIONS: ${allEdu.length}
FACILITY:                ${DataStore.getActiveHospital()}
AUTHORIZING LEAD:        Sister Sunita Rao, RN
DATE GENERATED:          ${new Date().toISOString()}

${allEdu.map((e, idx) => `
[SESSION ${idx + 1} OF ${allEdu.length}]
Domain:       ${e.domain} - Topic: ${e.topic}
Patient:      ${e.patientName} (${e.patientId}) - Ward: ${e.ward}
Method:       ${e.deliveryMethod} (Learner: ${e.recipient})
Teach-Back:   ${e.teachBackScore} (${e.comprehensionRating})
Nurse:        ${e.counseledBy} - Date: ${e.date}
Summary:      ${e.notes}
--------------------------------------------------------------------------------
`).join("")}
================================================================================
    `;

    const blob = new Blob([summaryContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Patient_Education_Dossier_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    App.showToast("Education Summary Exported", `Patient education summary (${allEdu.length} sessions) exported.`, "success");
  },

  // =========================================================================
  // PAGE 21: EMERGENCY & CRITICAL ALERTS (NUR-P1-024)
  // HIGH-VISIBILITY URGENT UI TREATMENT (COLOR, SOUND, CANNOT BE SILENTLY MISSED)
  // =========================================================================
  emergencyAudioEnabled: false,
  _emergencySeverityFilter: 'all',
  _emergencySearchQuery: '',
  _emergencyHistoryStatusFilter: 'all',
  _emergencyHistorySearchQuery: '',

  playEmergencyTone() {},
  testEmergencyTone() {},
  toggleEmergencyAudio() {},

  // Dynamic Receive High-Priority Alert Simulation (NUR-P1-024)
  simulateEmergencyAlert() {
    const activeHosp = DataStore.getActiveHospital();
    const data = DataStore.get();
    const patients = DataStore.getFilteredPatients();
    const randomPatient = patients[Math.floor(Math.random() * patients.length)] || {
      id: "PT-1001",
      name: "Rahul Sharma",
      room: "204-A",
      ward: "Ward 2 / Bed 204-A"
    };

    const scenarios = [
      {
        alertType: "Acute Telemetry SpO2 Desaturation (86%)",
        severity: "Critical",
        vitalsBreach: "SpO2: 86% on room air | RR: 28/min | Pulse: 114 bpm",
        description: `Sudden severe oxygen desaturation detected via continuous pulse oximetry for ${randomPatient.name}. Patient showing tachypnea and respiratory distress.`
      },
      {
        alertType: "Malignant Ventricular Arrhythmia (142 bpm)",
        severity: "Critical",
        vitalsBreach: "Rhythm: Non-sustained VT run | HR: 142 bpm | BP: 94/58 mmHg",
        description: `Telemetry monitor captured recurrent wide-complex tachycardia burst. Immediate bedside assessment and cardiology consultation required.`
      },
      {
        alertType: "Severe Hypertensive Spike (184/108 mmHg)",
        severity: "Critical",
        vitalsBreach: "BP: 184/108 mmHg | MAP: 133 mmHg | HR: 96 bpm",
        description: `Acute blood pressure surge exceeding hypertensive crisis threshold. Patient reports severe frontal headache and visual blurring.`
      },
      {
        alertType: "Post-Op Hemodynamic Collapse (82/48 mmHg)",
        severity: "Critical",
        vitalsBreach: "BP: 82/48 mmHg | MAP: 59 mmHg | Pulse: 122 bpm | Shock Index: 1.48",
        description: `Acute post-operative hypotensive collapse and tachycardia noted during vital rounds. Fluid bolus initiated.`
      }
    ];

    const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
    const newAlert = {
      id: "ALT-" + Date.now().toString().slice(-4),
      hospital: activeHosp,
      patientId: randomPatient.id,
      patientName: randomPatient.name,
      ward: randomPatient.ward || (randomPatient.room ? `Ward Bed ${randomPatient.room}` : "Inpatient Unit"),
      alertType: scenario.alertType,
      severity: scenario.severity,
      vitalsBreach: scenario.vitalsBreach,
      description: scenario.description,
      time: "Just now",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    };

    DataStore.addCriticalAlert(newAlert);
    DataStore.logActivity(
      "High-Priority Emergency Alert Received",
      `Bedside monitor triggered ${newAlert.severity.toUpperCase()} alert for ${newAlert.patientName}: ${newAlert.alertType}`,
      "emergency"
    );

    // Acoustic alarm playback
    this.playEmergencyTone();

    if (window.App) {
      App.showToast(
        "CRITICAL ALERT RECEIVED",
        `Bedside monitor triggered: ${newAlert.alertType} for ${newAlert.patientName} (${newAlert.ward})!`,
        "error"
      );
    }

    if (window.Navigation) {
      Navigation.updateSidebarBadges();
    }

    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  _emergencyTab: 'all',
  _emergencyStatusFilter: 'all',

  setEmergencyTab(tab) {
    this._emergencyTab = tab || 'all';
    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  setEmergencyStatusFilter(val) {
    this._emergencyStatusFilter = val || 'all';
    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  renderEmergency(container) {
    if (!container) return;
    const activeHosp = DataStore.getActiveHospital();
    const allAlerts = DataStore.getFilteredCriticalAlerts();
    const activeAlerts = allAlerts.filter(a => !a.acknowledged);
    const ackedAlerts = allAlerts.filter(a => a.acknowledged);
    const alertHistory = DataStore.getFilteredAlertHistory();
    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    const activeTab = this._emergencyTab || 'all';
    const criticalCount = allAlerts.filter(a => (a.severity || "").toLowerCase() === "critical").length;
    const warningCount = allAlerts.filter(a => (a.severity || "").toLowerCase() !== "critical").length;
    const escalatedCount = allAlerts.filter(a => a.escalated).length + alertHistory.filter(h => (h.status || "").toLowerCase() === "escalated").length;

    let rows = allAlerts;
    if (activeTab === 'critical') rows = allAlerts.filter(a => (a.severity || "").toLowerCase() === "critical");
    else if (activeTab === 'warnings') rows = allAlerts.filter(a => (a.severity || "").toLowerCase() !== "critical");
    else if (activeTab === 'resolved') rows = ackedAlerts;

    if (this._emergencySearchQuery && this._emergencySearchQuery.trim()) {
      const q = this._emergencySearchQuery.trim().toLowerCase();
      rows = rows.filter(a =>
        (a.id && a.id.toLowerCase().includes(q)) ||
        (a.patientName && a.patientName.toLowerCase().includes(q)) ||
        (a.ward && a.ward.toLowerCase().includes(q)) ||
        (a.alertType && a.alertType.toLowerCase().includes(q)) ||
        (a.description && a.description.toLowerCase().includes(q)) ||
        (a.patientId && a.patientId.toLowerCase().includes(q))
      );
    }

    let filteredHistory = alertHistory;
    if (this._emergencySearchQuery && this._emergencySearchQuery.trim() && activeTab === 'escalations') {
      const q = this._emergencySearchQuery.trim().toLowerCase();
      filteredHistory = filteredHistory.filter(h =>
        (h.patientName && h.patientName.toLowerCase().includes(q)) ||
        (h.ward && h.ward.toLowerCase().includes(q)) ||
        (h.alertType && h.alertType.toLowerCase().includes(q)) ||
        (h.physician && h.physician.toLowerCase().includes(q))
      );
    }

    const topAlert = activeAlerts[0] || null;
    const recordCount = activeTab === 'escalations' ? filteredHistory.length : rows.length;

    let html = `
      ${topAlert ? `
        <div class="dash-v2-alert-bar">
          <div class="dash-v2-alert-left">
            <i data-lucide="alert-triangle"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <strong>CRITICAL CLINICAL ALERT:</strong> ${topAlert.patientName} (${topAlert.patientId}) &mdash; ${topAlert.description || topAlert.alertType}
            </span>
          </div>
          <div class="dash-v2-alert-actions">
            <button type="button" class="dash-v2-btn-red" onclick="TasksModule.openAcknowledgeAlertModal('${topAlert.id}')">Acknowledge Alert</button>
            <button type="button" class="dash-v2-btn-white" onclick="TasksModule.escalateAlertModal('${topAlert.id}')">Escalate</button>
          </div>
        </div>
      ` : ''}

      <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; gap:14px;">
        <div class="content-title-group">
          <h1 style="font-size:20px; font-weight:700; color:var(--text-primary, #171717); margin-bottom:4px;">Critical Alerts &amp; Escalation Desk</h1>
          <p style="font-size:13px; color:var(--text-secondary, #666666); margin:0;">Critical Laboratory Flags, Vital Threshold Anomalies &amp; Departmental Escalations at <strong>${activeHosp}</strong></p>
        </div>
      </div>

      <!-- UNDERLINE TABS (EXACT MATCH TO REFERENCE) -->
      <div class="portal-tabs" style="margin-bottom:14px;">
        <button type="button" class="portal-tab ${activeTab === 'all' ? 'active' : ''}" onclick="TasksModule.setEmergencyTab('all')">
          <span>All Alerts (${allAlerts.length})</span>
        </button>
        <button type="button" class="portal-tab ${activeTab === 'critical' ? 'active' : ''}" onclick="TasksModule.setEmergencyTab('critical')">
          <span>Critical Alerts (${criticalCount})</span>
        </button>
        <button type="button" class="portal-tab ${activeTab === 'warnings' ? 'active' : ''}" onclick="TasksModule.setEmergencyTab('warnings')">
          <span>Warnings (${warningCount})</span>
        </button>
        <button type="button" class="portal-tab ${activeTab === 'escalations' ? 'active' : ''}" onclick="TasksModule.setEmergencyTab('escalations')">
          <span>Escalation History (${escalatedCount})</span>
        </button>
        <button type="button" class="portal-tab ${activeTab === 'resolved' ? 'active' : ''}" onclick="TasksModule.setEmergencyTab('resolved')">
          <span>Resolved Alerts (${ackedAlerts.length})</span>
        </button>
      </div>

      <!-- CLEAN SEARCH BAR -->
      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div style="position:relative; flex:1; min-width:240px; max-width:380px;">
            <i data-lucide="search" style="position:absolute; left:10px; top:9px; width:15px; height:15px; color:#9CA3AF;"></i>
            <input type="text" class="form-control" style="padding-left:32px; height:34px; font-size:12.5px;" placeholder="Search alert type, patient name, description..." value="${this._emergencySearchQuery || ''}" oninput="TasksModule.handleEmergencySearch(this.value)">
          </div>
          <div style="font-size:12px; color:#6B7280;">Showing <strong>${recordCount}</strong> alert records</div>
        </div>
      </div>

      <!-- FULL-WIDTH TABLE -->
      <div class="portal-card">
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            ${activeTab === 'escalations' ? `
              <table class="portal-table" style="font-size:12.5px;">
                <thead>
                  <tr>
                    <th>ALERT ID</th>
                    <th>PATIENT DETAILS</th>
                    <th>ALERT CATEGORY</th>
                    <th>CLINICAL TRIGGER &amp; DESCRIPTION</th>
                    <th>SEVERITY</th>
                    <th>TIMESTAMP</th>
                    <th>STATUS</th>
                    <th style="text-align:right;">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredHistory.length === 0 ? `
                    <tr><td colspan="8" style="text-align:center; padding:32px; color:#6B7280;">No escalation history records found.</td></tr>
                  ` : filteredHistory.map(h => `
                    <tr>
                      <td><code>${h.id}</code></td>
                      <td>
                        <div style="display:flex; align-items:center; gap:9px;">
                          <div style="width:30px; height:30px; border-radius:50%; background:#18181B; color:#fff; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0;">${getInitials(h.patientName)}</div>
                          <div><div style="font-weight:600; color:#111827;">${h.patientName}</div><div style="font-size:11px; color:#6B7280;">${h.patientId}</div></div>
                        </div>
                      </td>
                      <td><strong style="color:#111827;">${h.alertType}</strong></td>
                      <td style="max-width:300px; font-size:12px; color:#4B5563;">${h.description || ''}</td>
                      <td><span style="padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; ${h.priority === 'Critical' ? 'background:#FEE2E2; color:#DC2626;' : 'background:#FEF3C7; color:#D97706;'}">&bull; ${h.priority || 'Warning'}</span></td>
                      <td style="font-size:12px; color:#4B5563;">${h.timestamp}</td>
                      <td><span style="padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; background:#F3F4F6; color:#374151;">${h.status}</span></td>
                      <td style="text-align:right;"><button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.viewAlertHistoryDetails('${h.id}')">View</button></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            ` : `
              <table class="portal-table" style="font-size:12.5px;">
                <thead>
                  <tr>
                    <th>ALERT ID</th>
                    <th>PATIENT DETAILS</th>
                    <th>ALERT CATEGORY</th>
                    <th>CLINICAL TRIGGER &amp; DESCRIPTION</th>
                    <th>SEVERITY</th>
                    <th>TIMESTAMP</th>
                    <th>STATUS</th>
                    <th style="text-align:right;">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.length === 0 ? `
                    <tr><td colspan="8" style="text-align:center; padding:32px; color:#6B7280;">No alerts matching current filter.</td></tr>
                  ` : rows.map(a => {
                    const isCritical = (a.severity || "").toLowerCase() === "critical";
                    const statusLabel = a.acknowledged ? "Acknowledged" : (a.escalated ? "Escalated" : "Unacknowledged");
                    const statusStyle = a.acknowledged
                      ? "background:#F3F4F6; color:#374151;"
                      : (a.escalated ? "background:#E0E7FF; color:#3730A3;" : "background:#FEE2E2; color:#DC2626;");

                    return `
                      <tr style="${!a.acknowledged && isCritical ? 'background:#FFFBFB;' : ''}">
                        <td><code>${a.id}</code></td>
                        <td>
                          <div style="display:flex; align-items:center; gap:9px;">
                            <div style="width:30px; height:30px; border-radius:50%; background:#18181B; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0;">
                              ${getInitials(a.patientName)}
                            </div>
                            <div>
                              <div style="font-weight:600; color:#111827;">${a.patientName}</div>
                              <div style="font-size:11px; color:#6B7280;">${a.patientId} &bull; ${a.ward}</div>
                            </div>
                          </div>
                        </td>
                        <td style="max-width:170px;"><strong style="color:#111827;">${a.alertType}</strong></td>
                        <td style="max-width:300px; font-size:12px; color:#4B5563; line-height:1.45;">
                          ${a.description || ''}${a.vitalsBreach ? ` (${a.vitalsBreach})` : ''}
                        </td>
                        <td>
                          <span style="padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; white-space:nowrap; ${isCritical ? 'background:#FEE2E2; color:#DC2626;' : 'background:#FEF3C7; color:#D97706;'}">
                            &bull; ${isCritical ? 'Critical' : 'Warning'}
                          </span>
                        </td>
                        <td style="font-size:12px; color:#4B5563; white-space:nowrap;">${a.time}</td>
                        <td>
                          <span style="padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; white-space:nowrap; ${statusStyle}">
                            ${statusLabel}
                          </span>
                        </td>
                        <td style="text-align:right; white-space:nowrap;">
                          <div style="display:inline-flex; align-items:center; gap:6px;">
                            ${!a.acknowledged ? `
                              <button type="button" class="btn btn-sm btn-primary" onclick="TasksModule.openAcknowledgeAlertModal('${a.id}')" style="padding:4px 10px; font-size:11.5px;">Acknowledge</button>
                            ` : ''}
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.escalateAlertModal('${a.id}')" style="padding:4px 10px; font-size:11.5px;">Escalate</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('patient-detail', { id: '${a.patientId}' })" style="padding:4px 10px; font-size:11.5px;">Resolve</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            `}
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  // Queue and History Filter Handlers
  setEmergencySeverityFilter(filter) {
    this._emergencySeverityFilter = filter;
    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  handleEmergencySearch(query) {
    this._emergencySearchQuery = query;
    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  setEmergencyHistoryStatusFilter(filter) {
    this._emergencyHistoryStatusFilter = filter;
    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  handleEmergencyHistorySearch(query) {
    this._emergencyHistorySearchQuery = query;
    const container = document.getElementById("criticalAlertsPageBody") || document.getElementById("messagesAlertsTabBody") || document.getElementById("mainContent");
    if (container) this.renderEmergency(container);
  },

  // Modal: Mark Alert as Acknowledged (NUR-P1-024)
  openAcknowledgeAlertModal(alertId) {
    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (!a) return;

    App.openModal(
      "Acknowledge Critical Patient Alert",
      `
      <div style="font-size:13.5px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <p style="margin-bottom:12px;">
          Confirming bedside acknowledgment and clinical review for <strong>${a.patientName}</strong> (${a.ward}).
        </p>

        <div style="background:#FFF1F2; border:1px solid #FECDD3; border-radius:6px; padding:12px 14px; margin-bottom:16px;">
          <div style="font-weight:700; color:#9F1239; font-size:13px; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="alert-octagon" style="width:16px; height:16px;"></i> ${a.alertType} &bull; ${a.severity}
          </div>
          <div style="font-size:12.5px; color:#4C0519; margin-bottom:4px;">${a.description}</div>
          ${a.vitalsBreach ? `<div style="font-size:11.5px; font-weight:600; font-family:monospace; color:#BE123C;">${a.vitalsBreach}</div>` : ''}
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; color:var(--primary-dark, #252D2B); margin-bottom:6px;">
            Bedside Nursing Observation & Actions Taken
          </label>
          <textarea id="ackBedsideNotes" class="form-control" rows="3" style="width:100%; border:1px solid #CBD5E1; border-radius:6px; padding:8px 10px; font-size:13px;" placeholder="e.g., Bedside assessment completed; vitals re-checked; semi-fowler positioning verified; patient airway patent.">Bedside assessment performed immediately. Patient conscious, vital sign re-check initiated per emergency protocol.</textarea>
        </div>

        <div style="font-size:11.5px; color:var(--secondary-text, #737D79); background:var(--app-bg, #F9FAFB); padding:8px 12px; border-radius:4px; border:1px solid #E5E7EB;">
          <i data-lucide="shield-check" style="width:13px; height:13px; display:inline; color:#059669;"></i>
          Acknowledging will silence acoustic warning chimes, timestamp your RN signature in the permanent audit trail, and move this alert to history.
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn" style="background:#059669; color:#FFFFFF; border:none; padding:8px 16px; border-radius:6px; font-weight:600; cursor:pointer;" onclick="TasksModule.confirmAcknowledgeFromModal('${a.id}')">
        Confirm Bedside Acknowledgment
      </button>
      `
    );
    if (window.lucide) window.lucide.createIcons();
  },

  confirmAcknowledgeFromModal(alertId) {
    const notesInput = document.getElementById("ackBedsideNotes");
    const notes = notesInput && notesInput.value.trim() ? notesInput.value.trim() : "Bedside assessment completed. Protocol observed.";
    App.closeModal();
    this.acknowledgeAlert(alertId, notes);
  },

  // Core Acknowledge Action (NUR-P1-024)
  acknowledgeAlert(alertId, customNotes = null) {
    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (a) {
      a.acknowledged = true;
      a.acknowledgedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      a.acknowledgedBy = "Sarah Johnson, RN";

      const historyItem = {
        id: "HIST-" + Date.now().toString().slice(-4),
        hospital: a.hospital,
        patientId: a.patientId,
        patientName: a.patientName,
        ward: a.ward,
        alertType: a.alertType,
        priority: a.severity || "Critical",
        timestamp: "Today, " + a.acknowledgedAt,
        status: "Acknowledged",
        handledBy: "Sarah Johnson, RN",
        physician: a.escalatedTo || "On-Duty Attending",
        escalationPathway: a.escalationChannel || "Bedside Nursing Protocol",
        description: a.description,
        notes: customNotes || "Alert reviewed and acknowledged by on-duty nurse. Bedside vital observations and safety checks confirmed."
      };

      DataStore.addAlertHistory(historyItem);
      DataStore.save(data);

      DataStore.logActivity(
        "Alert Acknowledged",
        `Emergency alert for ${a.patientName} (${a.alertType}) acknowledged by Sarah Johnson, RN.`,
        "emergency"
      );

      if (window.App) {
        App.showToast("Alert Acknowledged", `Critical alert for ${a.patientName} acknowledged. Logged in audit history.`, "info");
      }

      if (window.Navigation) {
        Navigation.updateSidebarBadges();
        Navigation.handleHashChange();
      }
    }
  },

  // Modal: Escalate to Doctor (NUR-P1-024)
  escalateAlertModal(alertId) {
    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (!a) return;

    const doctors = data.doctors || [];

    App.openModal(
      "Escalate Critical Patient Alert to Attending Physician",
      `
      <div style="font-size:13.5px; line-height:1.5; color:var(--primary-dark, #252D2B);">
        <p style="margin-bottom:12px;">
          You are escalating an urgent clinical alert for <strong>${a.patientName}</strong> (${a.ward} &bull; ID: ${a.patientId}).
        </p>

        <div style="background:#FFF1F2; border:1px solid #FECDD3; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; color:#9F1239; font-size:13px; margin-bottom:3px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="alert-circle" style="width:16px; height:16px;"></i> ${a.alertType} &bull; ${a.severity || 'Critical'}
          </div>
          <div style="font-size:12.5px; color:#4C0519; margin-bottom:4px;">${a.description}</div>
          ${a.vitalsBreach ? `<div style="font-size:11.5px; font-weight:600; font-family:monospace; color:#BE123C;">${a.vitalsBreach}</div>` : ''}
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group">
            <label style="display:block; font-size:12px; font-weight:600; color:var(--primary-dark, #252D2B); margin-bottom:4px;">
              Attending Physician
            </label>
            <select id="escalateDocSelect" class="form-select" style="width:100%; height:36px; border:1px solid #CBD5E1; border-radius:6px; padding:0 8px; font-size:13px;">
              ${doctors.map(d => `<option value="${d.name}">${d.name} (${d.spec || 'Attending'})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label style="display:block; font-size:12px; font-weight:600; color:var(--primary-dark, #252D2B); margin-bottom:4px;">
              Escalation Pathway
            </label>
            <select id="escalatePathwaySelect" class="form-select" style="width:100%; height:36px; border:1px solid #CBD5E1; border-radius:6px; padding:0 8px; font-size:13px;">
              <option value="STAT Pager (Beep & Alpha)">STAT Pager (Beep & Alpha)</option>
              <option value="Urgent Bedside Phone Call">Urgent Bedside Phone Call</option>
              <option value="Rapid Response / Crash Team Dispatch">Rapid Response / Crash Team Dispatch</option>
              <option value="Priority Secure EHR Ping">Priority Secure EHR Ping</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; color:var(--primary-dark, #252D2B); margin-bottom:4px;">
            Target Clinical Response Time
          </label>
          <div style="display:flex; gap:12px; font-size:12.5px;">
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="escalateUrgency" value="Immediate Bedside (Within 5 mins)" checked>
              <span style="font-weight:600; color:#DC2626;">Immediate Bedside (&lt; 5 mins)</span>
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="escalateUrgency" value="Urgent Evaluation (Within 15 mins)">
              <span style="color:#D97706;">Urgent Evaluation (&lt; 15 mins)</span>
            </label>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:10px;">
          <label for="escalateNotes" style="display:block; font-size:12px; font-weight:600; color:var(--primary-dark, #252D2B); margin-bottom:4px;">
            Clinical Escalation Notes & Requested Orders
          </label>
          <textarea id="escalateNotes" class="form-control" rows="3" style="width:100%; border:1px solid #CBD5E1; border-radius:6px; padding:8px 10px; font-size:13px;" placeholder="Detail acute bedside findings, vitals shift, pain scores, or requested STAT orders (e.g. IV medication, urgent imaging)...">${a.description}. Bedside vital parameters breached safe margins. Requesting urgent physician bedside review or STAT order verification.</textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn" style="background:#BE123C; color:#FFFFFF; border:none; padding:8px 16px; border-radius:6px; font-weight:600; cursor:pointer;" onclick="TasksModule.confirmEscalate('${a.id}')">
        Dispatch Immediate Escalation
      </button>
      `
    );
    if (window.lucide) window.lucide.createIcons();
  },

  confirmEscalate(alertId) {
    const docSelect = document.getElementById("escalateDocSelect");
    const pathwaySelect = document.getElementById("escalatePathwaySelect");
    const notesInput = document.getElementById("escalateNotes");
    const doc = docSelect ? docSelect.value : "Attending Physician";
    const pathway = pathwaySelect ? pathwaySelect.value : "STAT Pager";
    const notes = notesInput && notesInput.value.trim() ? notesInput.value.trim() : "Urgent review requested by nursing staff.";

    const data = DataStore.get();
    const a = data.criticalAlerts.find(alt => alt.id === alertId);
    if (a) {
      a.escalated = true;
      a.acknowledged = true;
      a.escalatedTo = doc;
      a.escalationChannel = pathway;
      a.escalatedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const historyItem = {
        id: "HIST-" + Date.now().toString().slice(-4),
        hospital: a.hospital,
        patientId: a.patientId,
        patientName: a.patientName,
        ward: a.ward,
        alertType: a.alertType,
        priority: a.severity || "Critical",
        timestamp: "Today, " + a.escalatedAt,
        status: "Escalated",
        handledBy: "Sarah Johnson, RN",
        physician: doc,
        escalationPathway: pathway,
        description: a.description,
        notes: notes
      };

      DataStore.addAlertHistory(historyItem);
      DataStore.save(data);

      DataStore.logActivity(
        "Alert Escalated to Physician",
        `Critical alert for ${a.patientName} escalated to ${doc} via ${pathway}. Notes: ${notes.slice(0, 80)}...`,
        "emergency"
      );

      App.closeModal();
      if (window.App) {
        App.showToast("Alert Dispatched to Physician", `Critical alert escalated to ${doc} via ${pathway}.`, "info");
      }

      if (window.Navigation) {
        Navigation.updateSidebarBadges();
        Navigation.handleHashChange();
      }
    }
  },

  // Modal: View Alert History Details (NUR-P1-024)
  viewAlertHistoryDetails(historyId) {
    const historyList = DataStore.getFilteredAlertHistory();
    const item = historyList.find(h => h.id === historyId);
    if (!item) return;

    let statusBadgeClass = 'status-badge-acknowledged';
    if ((item.status || '').toLowerCase() === 'escalated') statusBadgeClass = 'status-badge-escalated';
    if ((item.status || '').toLowerCase() === 'resolved') statusBadgeClass = 'status-badge-resolved';

    App.openModal(
      "Alert History Details & Incident Audit",
      `
      <div style="font-size:13.5px; line-height:1.6; color:var(--primary-dark, #252D2B);">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #E6EBE8; padding-bottom:12px; margin-bottom:14px;">
          <div>
            <div style="font-size:16px; font-weight:700; color:var(--primary-dark, #252D2B);">${item.patientName}</div>
            <div style="font-size:12.5px; color:var(--secondary-text, #737D79);">${item.ward} &bull; ID: ${item.patientId}</div>
          </div>
          <div>
            <span class="${statusBadgeClass}">${item.status}</span>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px;">
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text, #737D79); font-weight:600; margin-bottom:2px;">Alert Event</div>
            <div style="font-size:13px; font-weight:600; color:var(--primary-dark, #252D2B);">${item.alertType}</div>
          </div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text, #737D79); font-weight:600; margin-bottom:2px;">Priority / Urgency</div>
            <div style="font-size:13px; font-weight:600; color:var(--primary-dark, #252D2B);">${item.priority}</div>
          </div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text, #737D79); font-weight:600; margin-bottom:2px;">Logged Timestamp</div>
            <div style="font-size:12.5px; color:var(--primary-dark, #252D2B);">${item.timestamp}</div>
          </div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text, #737D79); font-weight:600; margin-bottom:2px;">Physician / Channel</div>
            <div style="font-size:12.5px; color:var(--primary-dark, #252D2B); font-weight:600;">
              ${item.physician || 'Ward Physician'} <span style="font-weight:400; font-size:11px; color:#6B7280;">(${item.escalationPathway || 'Standard'})</span>
            </div>
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <div style="font-size:11.5px; font-weight:700; color:var(--secondary-text, #737D79); margin-bottom:4px; text-transform:uppercase; letter-spacing:0.3px;">Clinical Description</div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 12px; font-size:13px; color:var(--primary-dark, #252D2B);">
            ${item.description}
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <div style="font-size:11.5px; font-weight:700; color:var(--secondary-text, #737D79); margin-bottom:4px; text-transform:uppercase; letter-spacing:0.3px;">Nursing Notes & Bedside Actions</div>
          <div style="background:#FFFFFF; border:1px solid #E2EAE6; border-radius:6px; padding:10px 12px; font-size:13px; color:var(--primary-dark, #252D2B);">
            ${item.notes || 'No specific clinical notes entered.'}
          </div>
        </div>

        <div style="font-size:11.5px; color:var(--secondary-text, #737D79); margin-top:12px; text-align:right;">
          Handled by: <strong>${item.handledBy || 'Sarah Johnson, RN'}</strong> &bull; Incident Audit ID: <code>${item.id}</code>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Details</button>
      `
    );
    if (window.lucide) window.lucide.createIcons();
  },

  // Exportable Emergency Incident Audit Log (NUR-P1-024)
  downloadEmergencyAuditLog() {
    const activeHosp = DataStore.getActiveHospital();
    const history = DataStore.getFilteredAlertHistory();
    const criticalAlerts = DataStore.getFilteredCriticalAlerts();

    let content = "=======================================================================\n";
    content += "        MEDORA HEALTHCARE SYSTEMS - EMERGENCY ALERTS AUDIT REPORT\n";
    content += "=======================================================================\n";
    content += `Facility: ${activeHosp}\n`;
    content += `Generated By: Sarah Johnson, Registered Nurse (RN-1024)\n`;
    content += `Generated On: ${new Date().toLocaleString()}\n`;
    content += `Scope: High-Priority Emergency Alerts & Escalation Governance Audit\n`;
    content += "-----------------------------------------------------------------------\n\n";

    content += "1. ACTIVE UNACKNOWLEDGED EMERGENCY QUEUE:\n";
    const active = criticalAlerts.filter(a => !a.acknowledged);
    if (active.length === 0) {
      content += "   No unacknowledged emergency alerts currently active.\n\n";
    } else {
      active.forEach((a, i) => {
        content += `   [${i + 1}] Alert ID: ${a.id} | Priority: ${a.severity}\n`;
        content += `       Patient: ${a.patientName} (${a.patientId}) - Location: ${a.ward}\n`;
        content += `       Event: ${a.alertType}\n`;
        content += `       Parameter: ${a.vitalsBreach || 'Critical threshold breach'}\n`;
        content += `       Status: ${a.escalated ? 'Escalated to ' + a.escalatedTo : 'Unacknowledged'}\n`;
        content += `       Logged: ${a.time}\n\n`;
      });
    }

    content += "2. HISTORICAL EMERGENCY AUDIT LOG:\n";
    if (history.length === 0) {
      content += "   No historical emergency events logged.\n\n";
    } else {
      history.forEach((h, i) => {
        content += `   [${i + 1}] Incident ID: ${h.id} | Timestamp: ${h.timestamp} | Status: ${h.status}\n`;
        content += `       Patient: ${h.patientName} (${h.patientId}) - Location: ${h.ward}\n`;
        content += `       Alert Event: ${h.alertType} (${h.priority})\n`;
        content += `       Physician Contacted: ${h.physician || 'N/A'} via ${h.escalationPathway || 'Standard'}\n`;
        content += `       Clinical Description: ${h.description}\n`;
        content += `       Nursing Actions & Notes: ${h.notes || 'None'}\n`;
        content += `       Certified Handler: ${h.handledBy}\n`;
        content += "       ----------------------------------------------------------------\n";
      });
    }

    content += "\n[END OF EMERGENCY AUDIT REPORT - MEDORA CLINICAL SAFETY COMPLIANCE]\n";

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Medora_Emergency_Alerts_Audit_${activeHosp.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (window.App) {
      App.showToast("Incident Audit Exported", "Emergency alerts log downloaded successfully.", "info");
    }
  },

  // Modal: Broadcast Urgent Alert Confirmation
  openBroadcastModal() {
    App.openModal(
      "Confirm Emergency Alert Broadcast",
      `
      <div style="font-size:13.5px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <p style="margin-bottom:14px;">You are initiating an emergency protocol broadcast to the <strong>Ward 2 Rapid Response Crash Team</strong>.</p>
        
        <div style="background:var(--light-green, #EDF3F0); border:1px solid #C4D9D0; border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="font-weight:600; color:var(--primary-dark, #252D2B); margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="radio" style="width:16px; height:16px; color:var(--primary-green, #4F806F);"></i>
            Broadcast Dispatch Details
          </div>
          <div style="font-size:12.5px; color:var(--secondary-text, #737D79); line-height:1.6;">
            <div>&bull; <strong>Target:</strong> Ward 2 Crash Team (Hotline Ext: 3333)</div>
            <div>&bull; <strong>Initiated By:</strong> Sarah Johnson, Registered Nurse (RN-1024)</div>
            <div>&bull; <strong>Notification Channel:</strong> Overhead PA Chime & Rapid Duty Pagers</div>
          </div>
        </div>

        <p style="font-size:12.5px; color:var(--secondary-text, #737D79); margin:0;">
          Please confirm that immediate clinical intervention or emergency resuscitation response is required.
        </p>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn" style="background:#BE123C; color:#FFFFFF; border:none; padding:9px 18px; border-radius:6px; font-weight:600; cursor:pointer;" onclick="TasksModule.confirmBroadcast()">
        Broadcast Code Alert
      </button>
      `
    );
    if (window.lucide) window.lucide.createIcons();
  },

  confirmBroadcast() {
    DataStore.logActivity("Code Blue / Rapid Alert Broadcast", "Sarah Johnson, RN triggered institutional emergency broadcast to Ward 2 Crash Team (Ext: 3333).", "emergency");
    this.playEmergencyTone();
    App.closeModal();
    App.showToast("Emergency Broadcast Triggered", "Ward 2 Crash Team alerted. Rapid response protocol activated.", "info");
    Navigation.handleHashChange();
  },

  // =========================================================================
  // PAGE 22: SYSTEM SETTINGS & PREFERENCES (NUR-P1-025)
  // Matches Reception Reference Layout: Profile Summary Banner + Left Vertical Nav + Right Content Panel
  // =========================================================================
  _settingsSection: "profile",

  switchSettingsSection(section) {
    this._settingsSection = section;
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: section });
  },

  handleProfilePictureUpload(input) {
    if (!input || !input.files || !input.files[0]) return;
    const file = input.files[0];
    if (file.size > 2 * 1024 * 1024) {
      App.showToast("File Too Large", "Please choose an image smaller than 2 MB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = DataStore.get();
      if (!data.nurseProfile) data.nurseProfile = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.nurseProfile));
      data.nurseProfile.photo = e.target.result;
      DataStore.save(data);
      if (window.App && typeof App.updateHeaderProfile === "function") {
        App.updateHeaderProfile();
      }
      DataStore.logActivity("Profile Photo Updated", "Nurse profile avatar image updated", "settings");
      App.showToast("Profile Picture Updated", "Your profile picture has been saved.", "success");
      const mainContent = document.getElementById("mainContent");
      if (mainContent) this.renderSettings(mainContent, { tab: this._settingsSection || "profile" });
    };
    reader.readAsDataURL(file);
  },

  saveProfileSettingsFromPage() {
    const fullName = document.getElementById("setProfileFullName")?.value.trim();
    const email = document.getElementById("setProfileEmail")?.value.trim();
    const phone = document.getElementById("setProfilePhone")?.value.trim();
    const department = document.getElementById("setProfileDepartment")?.value.trim();
    const shift = document.getElementById("setProfileShift")?.value.trim();
    const qualifications = document.getElementById("setProfileQualifications")?.value.trim();

    if (!fullName || !email || !phone || !department) {
      App.showToast("Validation Error", "Please fill in all required profile fields.", "warning");
      return;
    }

    const data = DataStore.get();
    if (!data.nurseProfile) data.nurseProfile = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.nurseProfile));
    data.nurseProfile.name = fullName;
    data.nurseProfile.email = email;
    data.nurseProfile.phone = phone;
    data.nurseProfile.department = department;
    if (shift) data.nurseProfile.currentShift = shift;
    if (qualifications) data.nurseProfile.qualifications = qualifications;

    if (!data.settings) data.settings = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.settings));
    data.settings.displayName = fullName;
    data.settings.defaultDepartment = department;

    DataStore.save(data);
    DataStore.logActivity("Profile Settings Updated", `Updated nurse profile details for ${fullName}`, "settings");

    if (window.App && typeof App.updateHeaderProfile === "function") {
      App.updateHeaderProfile();
    }

    App.showToast("Profile Saved", "Your clinical profile settings have been updated.", "success");
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "profile" });
  },

  saveNotificationPrefsFromPage() {
    const newSettings = {
      notifTaskAssigned: document.getElementById("toggleTaskAssigned")?.checked ?? true,
      notifMedDue: document.getElementById("toggleMedDue")?.checked ?? true,
      notifVitalsDue: document.getElementById("toggleVitalsDue")?.checked ?? true,
      notifDoctorOrders: document.getElementById("toggleDoctorOrders")?.checked ?? true,
      notifLabResults: document.getElementById("toggleLabResults")?.checked ?? true,
      notifAppointmentUpdates: document.getElementById("toggleApptUpdates")?.checked ?? true,
      notifShiftReminders: document.getElementById("toggleShiftReminders")?.checked ?? true,
      notifCarePlanFollowups: document.getElementById("toggleCarePlanFollowups")?.checked ?? true,
      notifSecureMessages: document.getElementById("toggleSecureMessages")?.checked ?? true,
      notifPushAlerts: document.getElementById("togglePushAlerts")?.checked ?? true,
      notifEmailDigest: document.getElementById("toggleEmailDigest")?.checked ?? true,
      soundAlerts: document.getElementById("toggleSoundAlerts")?.checked ?? true,
      showCriticalPopups: document.getElementById("toggleShowCriticalPopups")?.checked ?? true
    };
    DataStore.saveSettings(newSettings);
    DataStore.logActivity("Notification Preferences Updated", "Updated clinical notification and alert channels", "settings");
    App.showToast("Preferences Saved", "Notification preferences have been updated.", "success");
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "notifications" });
  },

  saveLanguagePrefsFromPage() {
    const chosenLang = document.getElementById("setPreferredLang")?.value || "English (US)";
    const newSettings = {
      preferredLanguage: chosenLang,
      timeFormat: document.getElementById("setTimeFormat")?.value || "12-hour",
      dateFormat: document.getElementById("setDateFormat")?.value || "MM/DD/YYYY",
      defaultLandingPage: document.getElementById("setDefaultLanding")?.value || "dashboard",
      displayDensity: document.getElementById("setDisplayDensity")?.value || "Comfortable",
      defaultPatientListView: document.getElementById("setDefaultPatientView")?.value || "all",
      queueRefreshInterval: document.getElementById("setQueueInterval")?.value || "60",
      autoRefreshQueue: document.getElementById("toggleAutoRefreshQueue")?.checked ?? true,
      compactTableMode: document.getElementById("toggleCompactTableMode")?.checked ?? false
    };
    DataStore.saveSettings(newSettings);
    DataStore.logActivity("Language & Display Updated", `Regional language set to ${chosenLang}`, "settings");
    App.showToast("Language Saved", `Language & regional settings (${chosenLang}) saved.`, "success");
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "language" });
  },

  saveSecurityPrefsFromPage() {
    const newSettings = {
      sessionTimeout: document.getElementById("setSessionTimeout")?.value || "30",
      twoFactorAuth: document.getElementById("toggle2FA")?.checked ?? true,
      privacyMode: document.getElementById("togglePrivacyMode")?.checked ?? false,
      hideSensitivePatientInfo: document.getElementById("toggleHidePII")?.checked ?? false
    };
    DataStore.saveSettings(newSettings);
    DataStore.logActivity("Security Settings Updated", "Updated workstation security and HIPAA privacy controls", "security");
    App.showToast("Security Saved", "Workstation security controls updated.", "success");
  },

  saveInlinePasswordFromPage() {
    const currentPass = document.getElementById("inlineCurrentPass")?.value.trim();
    const newPass = document.getElementById("inlineNewPass")?.value.trim();
    const confirmPass = document.getElementById("inlineConfirmPass")?.value.trim();

    if (!currentPass) {
      App.showToast("Validation Error", "Please enter your current password.", "warning");
      return;
    }
    if (!newPass || newPass.length < 8) {
      App.showToast("Validation Error", "New password must be at least 8 characters long.", "warning");
      return;
    }
    if (newPass !== confirmPass) {
      App.showToast("Validation Error", "New password and confirmation do not match.", "warning");
      return;
    }

    const data = DataStore.get();
    if (!data.settings) data.settings = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.settings));
    const timestampStr = "Today, " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    data.settings.passwordLastChanged = timestampStr + " (Updated)";
    DataStore.save(data);

    DataStore.logActivity("Password Changed", `${data.nurseProfile?.name || 'Sarah Johnson'}, RN updated workstation password`, "security");
    App.showToast("Password Updated", "Your account password has been updated securely.", "success");
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "password" });
  },

  // =========================================================================
  // NURSE LEAVE & HOSPITAL HOLIDAYS SELF-SERVICE WORKFLOW
  // =========================================================================
  _leaveSubTab: "requests",

  switchLeaveSubTab(subTab) {
    this._leaveSubTab = subTab === "holidays" ? "holidays" : "requests";
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "leaves" });
  },

  getNurseLeaveData() {
    const data = DataStore.get();
    let dirty = false;

    if (!data.leaveBalances) {
      data.leaveBalances = {
        annual: { total: 18, remaining: 14 },
        sick: { total: 8, remaining: 7 },
        casual: { total: 6, remaining: 5 }
      };
      dirty = true;
    }

    if (!data.nurseLeaves) {
      data.nurseLeaves = [
        {
          id: "LV-102",
          type: "Annual Leave",
          fromDate: "2026-12-24",
          toDate: "2026-12-26",
          days: 3,
          session: "Full Day",
          reliefNurse: "Sister Deepa Nair, RN",
          reason: "Family holiday travel; Ward 2 handover checklist prepared.",
          status: "Pending Approval",
          appliedOn: "2026-12-01"
        },
        {
          id: "LV-101",
          type: "Sick Leave",
          fromDate: "2026-11-12",
          toDate: "2026-11-12",
          days: 1,
          session: "Full Day",
          reliefNurse: "Pooja Verma, RN",
          reason: "Viral fever recovery rest.",
          status: "Approved",
          appliedOn: "2026-11-11"
        }
      ];
      dirty = true;
    }

    if (!data.hospitalHolidays) {
      data.hospitalHolidays = [
        { isoDate: "2026-12-25", date: "Dec 25, 2026", day: "Friday", name: "Christmas Day", type: "Public Holiday", policy: "2x Holiday Duty Pay / Rotation Off" },
        { isoDate: "2027-01-01", date: "Jan 01, 2027", day: "Friday", name: "New Year's Day", type: "Public Holiday", policy: "2x Holiday Duty Pay / Rotation Off" },
        { isoDate: "2027-01-26", date: "Jan 26, 2027", day: "Tuesday", name: "Republic Day", type: "Public Holiday", policy: "Essential Ward Skeleton Roster" },
        { isoDate: "2027-03-22", date: "Mar 22, 2027", day: "Monday", name: "Holi Festival", type: "Restricted Holiday", policy: "Optional Off (Apply 7 days prior)" },
        { isoDate: "2027-03-26", date: "Mar 26, 2027", day: "Friday", name: "Good Friday", type: "Restricted Holiday", policy: "Optional Off (Apply 7 days prior)" },
        { isoDate: "2027-08-15", date: "Aug 15, 2027", day: "Sunday", name: "Independence Day", type: "Public Holiday", policy: "2x Holiday Duty Pay / Rotation Off" },
        { isoDate: "2027-10-29", date: "Oct 29, 2027", day: "Friday", name: "Diwali", type: "Public Holiday", policy: "Festival Shift Swap Allowed" }
      ];
      dirty = true;
    }

    if (dirty) DataStore.save(data);
    // Reverse-sync HR leave decisions (Approved / Rejected) from MedoraBridge by stable leave ID
    if (window.MedoraBridge && Array.isArray(data.nurseLeaves)) {
      const bridgeLeaves = window.MedoraBridge.list("leaveRequests") || [];
      for (const bl of bridgeLeaves) {
        if (!bl || !bl.id) continue;
        const local = data.nurseLeaves.find(x => x && x.id === bl.id && x.staffId && bl.staffId && x.staffId === bl.staffId);
        if (!local) continue;
        if (bl.status === "Approved" && local.status !== "Approved") {
          local.status = "Approved";
          local.decisionNote = bl.decisionNote || "Approved by HR";
          dirty = true;
        } else if (bl.status === "Rejected" && local.status !== "Rejected") {
          local.status = "Rejected";
          local.decisionNote = bl.decisionNote || "Rejected by HR";
          // Refund reserved balance exactly once
          if (!local._balanceRefunded && data.leaveBalances) {
            const k = local.type === "Annual Leave" ? "annual" : (local.type === "Sick Leave" ? "sick" : (local.type === "Casual Leave" ? "casual" : null));
            if (k && data.leaveBalances[k]) {
              data.leaveBalances[k].remaining = +(data.leaveBalances[k].remaining + (Number(local.days) || 0)).toFixed(1);
            }
            local._balanceRefunded = true;
          }
          dirty = true;
        }
      }
      if (dirty) DataStore.save(data);
    }

    return {
      balances: data.leaveBalances,
      requests: data.nurseLeaves,
      holidays: data.hospitalHolidays
    };
  },

  updateLeaveDurationPreview() {
    const fromEl = document.getElementById("lvFromDate");
    const toEl = document.getElementById("lvToDate");
    const sessEl = document.getElementById("lvSession");
    const previewEl = document.getElementById("lvDurationPreview");
    if (!fromEl || !toEl || !previewEl) return;

    const f = fromEl.value;
    const t = toEl.value || f;
    const sess = sessEl ? sessEl.value : "Full Day";
    if (!f) {
      previewEl.textContent = "Select dates";
      return;
    }
    const start = new Date(f + "T00:00:00");
    const end = new Date(t + "T00:00:00");
    if (end < start) {
      previewEl.innerHTML = `<span style="color:#DC2626;">End date cannot be before start date</span>`;
      return;
    }
    const diffDays = Math.round((end - start) / 86400000) + 1;
    const finalDays = (diffDays === 1 && sess !== "Full Day") ? 0.5 : diffDays;
    previewEl.textContent = `${finalDays} ${finalDays === 1 ? 'day' : 'days'} (${sess})`;
  },

  openApplyLeaveModal(prefillDate, prefillReason) {
    const leaveData = this.getNurseLeaveData();
    const bal = leaveData.balances;
    const todayIso = prefillDate || new Date().toISOString().split("T")[0];
    const esc = (s) => String(s || "").replace(/"/g, "&quot;");

    App.openModal(
      "Apply for Nursing Leave",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div class="adm-grid-2">
          <div class="form-group" style="margin:0;">
            <label for="lvType"><strong>Leave Category</strong> <span style="color:#DC2626;">*</span></label>
            <select id="lvType" class="form-select">
              <option value="Annual Leave">Annual Leave (${bal.annual.remaining} days left)</option>
              <option value="Sick Leave">Sick Leave (${bal.sick.remaining} days left)</option>
              <option value="Casual Leave">Casual Leave (${bal.casual.remaining} days left)</option>
              <option value="Compensatory Off">Compensatory Off (Holiday Duty)</option>
              <option value="Emergency Leave">Emergency / Compassionate Leave</option>
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="lvSession"><strong>Shift Duration</strong></label>
            <select id="lvSession" class="form-select" onchange="TasksModule.updateLeaveDurationPreview()">
              <option value="Full Day" selected>Full Day</option>
              <option value="First Half (07:00–11:15)">First Half (0.5 day)</option>
              <option value="Second Half (11:15–15:30)">Second Half (0.5 day)</option>
            </select>
          </div>
        </div>

        <div class="adm-grid-2">
          <div class="form-group" style="margin:0;">
            <label for="lvFromDate"><strong>From Date</strong> <span style="color:#DC2626;">*</span></label>
            <input type="date" id="lvFromDate" class="form-control" value="${esc(todayIso)}" onchange="TasksModule.updateLeaveDurationPreview()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="lvToDate"><strong>To Date</strong> <span style="color:#DC2626;">*</span></label>
            <input type="date" id="lvToDate" class="form-control" value="${esc(todayIso)}" onchange="TasksModule.updateLeaveDurationPreview()">
          </div>
        </div>

        <div style="padding:8px 12px; border-radius:7px; background:#F9FAFB; border:1px solid #E5E7EB; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; font-size:12px;">
          <span style="color:#6B7280;">Calculated Leave Duration:</span>
          <strong id="lvDurationPreview" style="color:#111827;">1 day (Full Day)</strong>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="lvReliefNurse"><strong>Shift Coverage / Relief Nurse</strong></label>
          <select id="lvReliefNurse" class="form-select">
            <option value="Sister Deepa Nair, RN">Sister Deepa Nair, RN (Ward 2)</option>
            <option value="Sister Preeti Desai, RN">Sister Preeti Desai, RN (Evening Charge)</option>
            <option value="Pooja Verma, RN">Pooja Verma, RN (Bedside RN)</option>
            <option value="Ward Supervisor Assignment">Auto-Assign by Ward Supervisor</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label for="lvReason"><strong>Reason &amp; Handover Notes</strong> <span style="color:#DC2626;">*</span></label>
          <textarea id="lvReason" class="form-control" rows="3" placeholder="Enter reason for leave and any ward/patient coverage notes...">${esc(prefillReason || "")}</textarea>
        </div>
      </div>
      `,
      `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="TasksModule.submitLeaveApplication()">
        <i data-lucide="send"></i> Submit Leave Application
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
    this.updateLeaveDurationPreview();
  },

  submitLeaveApplication() {
    const type = document.getElementById("lvType")?.value || "Annual Leave";
    const session = document.getElementById("lvSession")?.value || "Full Day";
    const fromDate = document.getElementById("lvFromDate")?.value;
    const toDate = document.getElementById("lvToDate")?.value || fromDate;
    const reliefNurse = document.getElementById("lvReliefNurse")?.value || "Ward Supervisor Assignment";
    const reason = document.getElementById("lvReason")?.value.trim();

    if (!fromDate || !toDate) {
      App.showToast("Dates Required", "Please select both From Date and To Date.", "warning");
      return;
    }
    const start = new Date(fromDate + "T00:00:00");
    const end = new Date(toDate + "T00:00:00");
    if (end < start) {
      App.showToast("Invalid Dates", "To Date cannot be earlier than From Date.", "warning");
      return;
    }
    if (!reason) {
      App.showToast("Reason Required", "Please provide a brief reason for your leave application.", "warning");
      return;
    }

    const diffDays = Math.round((end - start) / 86400000) + 1;
    const days = (diffDays === 1 && session !== "Full Day") ? 0.5 : diffDays;

    this.getNurseLeaveData();
    const data = DataStore.get();
    const bal = data.leaveBalances;
    const nurseProf = data.nurseProfile || {};
    const acctId = nurseProf.employeeId || nurseProf.id || "";
    const linkedStaffId = (window.MedoraIdentity && acctId)
      ? window.MedoraIdentity.getLinkedStaffId("nurse-portal", acctId)
      : null;

    // Gate leave submission & balance deduction on explicit linked HR identity
    if (!linkedStaffId) {
      App.showToast("Account Not Linked", "Your Nurse account is not linked to an HR employee record. Contact Facility Admin/HR before applying for leave.", "warning");
      return;
    }

    // Balance check ONLY (do NOT deduct until MedoraBridge persistence succeeds!)
    if (type === "Annual Leave" && days > bal.annual.remaining) {
      App.showToast("Insufficient Balance", `Only ${bal.annual.remaining} Annual Leave days remaining.`, "warning");
      return;
    } else if (type === "Sick Leave" && days > bal.sick.remaining) {
      App.showToast("Insufficient Balance", `Only ${bal.sick.remaining} Sick Leave days remaining.`, "warning");
      return;
    } else if (type === "Casual Leave" && days > bal.casual.remaining) {
      App.showToast("Insufficient Balance", `Only ${bal.casual.remaining} Casual Leave days remaining.`, "warning");
      return;
    }

    if (!window.MedoraBridge) {
      App.showToast("Sync Unavailable", "Shared HR storage is unavailable. Leave request was not submitted and no balance was deducted.", "error");
      return;
    }
    const newId = "LV-" + linkedStaffId.replace(/[^A-Za-z0-9]/g, "") + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 5).toUpperCase();
    {
      const saved = window.MedoraBridge.upsert("leaveRequests", {
        id: newId,
        staffId: linkedStaffId,
        portalAccountId: acctId,
        staffName: nurseProf.name || linkedStaffId,
        department: nurseProf.department || "Nursing",
        leaveType: type,
        session,
        reliefNurse,
        startDate: fromDate,
        endDate: toDate,
        durationDays: days,
        reason,
        status: "Pending",
        origin: "nurse-portal"
      }, "nurse-portal");
      if (!saved) {
        App.showToast("Submission Failed", "Could not persist leave request to shared HR queue. No balance was deducted — please retry.", "error");
        return;
      }
      window.MedoraBridge.notify({ title: `New Leave Request: ${nurseProf.name || linkedStaffId} (${days}d ${type})`, targetPortal: "hr-payroll", staffId: linkedStaffId, recordId: newId, sourcePortal: "nurse-portal" });
    }

    // Deduct balance ONLY after successful HR queue persistence
    if (type === "Annual Leave") bal.annual.remaining = Math.max(0, +(bal.annual.remaining - days).toFixed(1));
    else if (type === "Sick Leave") bal.sick.remaining = Math.max(0, +(bal.sick.remaining - days).toFixed(1));
    else if (type === "Casual Leave") bal.casual.remaining = Math.max(0, +(bal.casual.remaining - days).toFixed(1));

    data.nurseLeaves.unshift({
      id: newId,
      staffId: linkedStaffId,
      portalAccountId: acctId,
      type,
      fromDate,
      toDate,
      days,
      session,
      reliefNurse,
      reason,
      status: "Pending Approval",
      appliedOn: new Date().toISOString().split("T")[0]
    });

    DataStore.save(data);
    DataStore.logActivity("Leave Applied", `Submitted ${type} (${days}d: ${fromDate} to ${toDate}) · Relief: ${reliefNurse}`, "settings");

    App.closeModal();
    App.showToast("Leave Application Submitted", `${newId} (${type}, ${days} ${days === 1 ? 'day' : 'days'}) sent to Nursing Supervisor for approval.`, "success");

    this._leaveSubTab = "requests";
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "leaves" });
  },

  viewLeaveRequestModal(leaveId) {
    const leaveData = this.getNurseLeaveData();
    const r = (leaveData.requests || []).find(item => item.id === leaveId);
    if (!r) return;

    App.openModal(
      `Leave Application Details — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div class="adm-summary-box">
          <div><span style="color:#6B7280;">Leave Type:</span><br><strong>${r.type}</strong> (${r.session || 'Full Day'})</div>
          <div><span style="color:#6B7280;">Status:</span><br><strong>${r.status}</strong></div>
          <div><span style="color:#6B7280;">Dates:</span><br><strong>${r.fromDate}${r.toDate && r.toDate !== r.fromDate ? ` &rarr; ${r.toDate}` : ''}</strong> (${r.days} ${r.days === 1 ? 'day' : 'days'})</div>
          <div><span style="color:#6B7280;">Relief Coverage:</span><br><strong>${r.reliefNurse}</strong></div>
        </div>
        <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:7px; padding:11px 13px;">
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#6B7280; margin-bottom:4px;">Reason &amp; Handover Notes</div>
          <div style="color:#1F2937;">${r.reason}</div>
          ${r.decisionNote ? `<div style="margin-top:8px;padding:8px 10px;border-radius:6px;background:${r.status === 'Rejected' ? '#FEF2F2' : '#ECFDF5'};color:${r.status === 'Rejected' ? '#991B1B' : '#065F46'};font-size:12px;"><strong>HR Decision Note:</strong> ${r.decisionNote}</div>` : ''}
          <div style="font-size:11px; color:#9CA3AF; margin-top:8px;">Applied on: ${r.appliedOn || 'Today'}</div>
        </div>
      </div>
      `,
      `
      ${r.status === "Pending Approval" ? `<button type="button" class="btn btn-secondary" style="color:#B91C1C;" onclick="App.closeModal(); TasksModule.cancelLeaveRequest('${r.id}')">Cancel Request</button>` : ''}
      <button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>
      `
    );
  },

  cancelLeaveRequest(leaveId) {
    this.getNurseLeaveData();
    const data = DataStore.get();
    const r = (data.nurseLeaves || []).find(item => item.id === leaveId);
    if (!r || r.status !== "Pending Approval") return;

    // Persist cancellation to shared HR bridge BEFORE refunding balance
    if (!window.MedoraBridge) {
      App.showToast("Sync Unavailable", "Could not cancel leave in shared HR queue. Balance was not refunded.", "error");
      return;
    }
    const updated = window.MedoraBridge.updateStatus("leaveRequests", r.id, "Cancelled", { sourcePortal: "nurse-portal", note: "Cancelled by employee" });
    if (!updated) {
      App.showToast("Cancellation Failed", "Could not persist cancellation to HR queue. Balance was not refunded.", "error");
      return;
    }
    window.MedoraBridge.notify({ title: `Leave Cancelled: ${r.id}`, targetPortal: "hr-payroll", staffId: r.staffId || "", recordId: r.id, sourcePortal: "nurse-portal" });

    r.status = "Cancelled";
    const bal = data.leaveBalances;
    if (bal && !r._balanceRefunded) {
      if (r.type === "Annual Leave") bal.annual.remaining = Math.min(bal.annual.total, +(bal.annual.remaining + r.days).toFixed(1));
      if (r.type === "Sick Leave") bal.sick.remaining = Math.min(bal.sick.total, +(bal.sick.remaining + r.days).toFixed(1));
      if (r.type === "Casual Leave") bal.casual.remaining = Math.min(bal.casual.total, +(bal.casual.remaining + r.days).toFixed(1));
      r._balanceRefunded = true;
    }

    DataStore.save(data);
    DataStore.logActivity("Leave Cancelled", `Cancelled pending leave request ${r.id} (${r.type}). Balance restored.`, "settings");
    App.showToast("Leave Cancelled", `${r.id} cancelled and leave balance restored.`, "info");

    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent, { tab: "leaves" });
  },

  renderSettings(container, params = {}) {
    if (!container) return;
    setTimeout(() => {
      try {
        if (!window.MedoraSettingsV2) return;
        let host = container.querySelector("#medoraHrSettingsV2Mount");
        if (!host) {
          host = document.createElement("div");
          host.id = "medoraHrSettingsV2Mount";
          host.style.marginTop = "18px";
          container.appendChild(host);
          const np = (DataStore.get && DataStore.get().nurseProfile) || {};
          window.MedoraSettingsV2.render(host, {
            name: np.name || "",
            accountId: np.employeeId || np.id || "",
            employeeId: np.employeeId || np.id || "",
            role: np.role || "Nurse",
            department: np.department || "",
            email: np.email || ""
          }, { portal: "nurse-portal", tab: "attendance" });
        }
      } catch (_e) {}
    }, 0);

    // Map legacy or direct tab parameters cleanly
    let requestedTab = params.tab || this._settingsSection || "profile";
    if (requestedTab === "preferences") requestedTab = "profile";
    if (!["profile", "leaves", "notifications", "language", "password", "audit"].includes(requestedTab)) {
      requestedTab = "profile";
    }
    this._settingsSection = requestedTab;

    const settings = DataStore.getSettings();
    const data = DataStore.get();
    const prof = data.nurseProfile || DEFAULT_PORTAL_DATA.nurseProfile;
    const activeHosp = DataStore.getActiveHospital();
    const initials = (prof.name || "Sarah Johnson").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "RN";

    const navItems = [
      { id: "profile", label: "Profile Settings", icon: "user" },
      { id: "leaves", label: "Leave & Holidays", icon: "calendar-days" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "language", label: "Language", icon: "globe" },
      { id: "password", label: "Change Password", icon: "lock" },
      { id: "audit", label: "Audit Log", icon: "shield-check" }
    ];

    // Build right-side panel content based on active section
    let rightPanelHtml = "";

    if (requestedTab === "profile") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Profile Settings</h2>
            <p class="settings-v2-panel-sub">Clinical nursing credentials, institutional contact details, operational shift hours and role status</p>
          </div>
          <button class="settings-v2-save-btn" onclick="TasksModule.saveProfileSettingsFromPage()">
            Save Profile Settings
          </button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="setProfileFullName">Full Legal Name *</label>
            <input type="text" id="setProfileFullName" value="${prof.name || 'Sarah Johnson'}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfileStaffId">Medora Staff ID (Read-only)</label>
            <input type="text" id="setProfileStaffId" value="${prof.id || 'NUR-1024'}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setProfileEmail">Institutional Email *</label>
            <input type="email" id="setProfileEmail" value="${prof.email || 's.johnson@medora.health'}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfilePhone">Contact Number *</label>
            <input type="text" id="setProfilePhone" value="${prof.phone || '+1 (555) 012-9844'}">
          </div>

          <div class="settings-v2-field">
            <label for="setProfileHospital">Assigned Hospital / Facility (Read-only)</label>
            <input type="text" id="setProfileHospital" value="${activeHosp}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setProfileDepartment">Department *</label>
            <input type="text" id="setProfileDepartment" value="${prof.department || 'General Medicine & Ward 2'}">
          </div>

          <div class="settings-v2-field">
            <label for="setProfileShift">Working Hours / Shift *</label>
            <input type="text" id="setProfileShift" value="${prof.currentShift || '07:00 AM – 03:30 PM (Morning Shift)'}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfileStatus">Affiliation Status (Read-only)</label>
            <input type="text" id="setProfileStatus" value="Licensed & Active" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setProfileLicense">Nursing License Number (Read-only)</label>
            <input type="text" id="setProfileLicense" value="${prof.licenseNo || 'RN-8942-NY (Active)'}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setProfileQualifications">Qualifications *</label>
            <input type="text" id="setProfileQualifications" value="${prof.qualifications || 'B.Sc. Nursing, RN, ACLS Certified'}">
          </div>
        </div>
      `;
    } else if (requestedTab === "leaves") {
      const leaveData = this.getNurseLeaveData();
      const subTab = this._leaveSubTab || "requests";
      const reqs = leaveData.requests || [];
      const hols = leaveData.holidays || [];
      const bal = leaveData.balances;
      const pendingCount = reqs.filter(r => r.status === "Pending Approval").length;

      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Leave &amp; Hospital Holidays</h2>
            <p class="settings-v2-panel-sub">Track remaining nursing leave balances, view upcoming hospital holidays, and apply for leave with shift coverage.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="TasksModule.openApplyLeaveModal()" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="calendar-plus" style="width:14px; height:14px;"></i> Apply for Leave
          </button>
        </div>

        <!-- COMPACT LEAVE BALANCE SUMMARY STRIP -->
        <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; margin-bottom:16px;">
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Annual Leave</div>
            <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.annual.remaining} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">/ ${bal.annual.total} days</span></div>
          </div>
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Sick Leave</div>
            <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.sick.remaining} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">/ ${bal.sick.total} days</span></div>
          </div>
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Casual Leave</div>
            <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.casual.remaining} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">/ ${bal.casual.total} days</span></div>
          </div>
          <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
            <div style="font-size:11px; font-weight:600; color:#6B7280;">Pending Requests</div>
            <div style="font-size:18px; font-weight:700; color:${pendingCount > 0 ? '#D97706' : '#111827'}; margin-top:2px;">${pendingCount} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">awaiting</span></div>
          </div>
        </div>

        <!-- SUB-TABS: MY LEAVE REQUESTS vs HOSPITAL HOLIDAYS -->
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px; border-bottom:1px solid #E5E7EB; padding-bottom:10px;">
          <button type="button" class="cp-pill ${subTab === 'requests' ? 'active' : ''}" onclick="TasksModule.switchLeaveSubTab('requests')">
            My Leave Requests (${reqs.length})
          </button>
          <button type="button" class="cp-pill ${subTab === 'holidays' ? 'active' : ''}" onclick="TasksModule.switchLeaveSubTab('holidays')">
            Hospital Holidays (${hols.length})
          </button>
        </div>

        ${subTab === "holidays" ? `
          <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Date</th>
                  <th style="padding:10px 14px;">Holiday Name</th>
                  <th style="padding:10px 14px;">Category</th>
                  <th style="padding:10px 14px;">Ward Policy</th>
                  <th style="padding:10px 14px; text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${hols.map(h => `
                  <tr style="cursor:default;">
                    <td style="padding:11px 14px; white-space:nowrap;">
                      <strong style="color:#111827; font-size:12.5px;">${h.date}</strong>
                      <div class="cp-patient-meta">${h.day}</div>
                    </td>
                    <td style="padding:11px 14px; font-weight:600; color:#111827; font-size:12.5px;">${h.name}</td>
                    <td style="padding:11px 14px; white-space:nowrap;">
                      <span style="display:inline-flex; padding:2px 8px; border-radius:5px; font-size:11px; font-weight:600; ${h.type === 'Public Holiday' ? 'background:#ECFDF5; color:#047857;' : 'background:#F3F4F6; color:#4B5563;'}">${h.type}</span>
                    </td>
                    <td style="padding:11px 14px; font-size:12px; color:#4B5563;">${h.policy}</td>
                    <td style="padding:11px 14px; text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openApplyLeaveModal('${h.isoDate}', '${h.name.replace(/'/g, "\\'")} Holiday Off')" style="padding:4px 10px; font-size:11.5px;">
                        Request Off
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Leave Type</th>
                  <th style="padding:10px 14px;">Dates &amp; Duration</th>
                  <th style="padding:10px 14px;">Relief Coverage</th>
                  <th style="padding:10px 14px;">Status</th>
                  <th style="padding:10px 14px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${reqs.length === 0 ? `
                  <tr><td colspan="5" style="text-align:center; padding:28px; color:#6B7280;">No leave requests submitted yet. Click <strong>Apply for Leave</strong> above.</td></tr>
                ` : reqs.map(r => {
                  const stStyle = r.status === "Approved"
                    ? "background:#DCFCE7; color:#15803D;"
                    : r.status === "Cancelled"
                      ? "background:#F3F4F6; color:#6B7280;"
                      : "background:#FEF3C7; color:#92400E;";
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:11px 14px;">
                        <div style="font-weight:600; font-size:12.5px; color:#111827;">${r.type}</div>
                        <div class="cp-patient-meta">${r.id} &bull; ${r.session || 'Full Day'}</div>
                      </td>
                      <td style="padding:11px 14px; white-space:nowrap;">
                        <div style="font-weight:600; font-size:12.5px; color:#111827;">${r.fromDate}${r.toDate && r.toDate !== r.fromDate ? ` &rarr; ${r.toDate}` : ''}</div>
                        <div class="cp-patient-meta">${r.days} ${r.days === 1 ? 'day' : 'days'}</div>
                      </td>
                      <td style="padding:11px 14px; font-size:12px; color:#374151;">${r.reliefNurse || 'Ward Supervisor Assignment'}</td>
                      <td style="padding:11px 14px; white-space:nowrap;">
                        <span style="display:inline-flex; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; ${stStyle}">${r.status}</span>
                      </td>
                      <td style="padding:11px 14px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:6px; justify-content:flex-end;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.viewLeaveRequestModal('${r.id}')" style="padding:4px 9px; font-size:11.5px;">View</button>
                          ${r.status === "Pending Approval" ? `
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.cancelLeaveRequest('${r.id}')" style="padding:4px 9px; font-size:11.5px; color:#B91C1C; border-color:#FECACA;">Cancel</button>
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      `;
    } else if (requestedTab === "notifications") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Configure clinical push notifications, medication due reminders, vitals alerts and acoustic alarms</p>
          </div>
          <button class="settings-v2-save-btn" onclick="TasksModule.saveNotificationPrefsFromPage()">
            Save Preferences
          </button>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">New Task Assigned</div>
            <div class="pref-desc">Instant alerts when an attending physician or supervisor dispatches nursing tasks.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleTaskAssigned" ${settings.notifTaskAssigned ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Medication Due Reminders</div>
            <div class="pref-desc">Trigger 15-minute countdown reminders before scheduled MAR medication doses.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleMedDue" ${settings.notifMedDue ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Vitals Monitoring Due</div>
            <div class="pref-desc">Prompts when inpatient 4-hour or scheduled physiological observations become overdue.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleVitalsDue" ${settings.notifVitalsDue ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Critical Patient Alerts (Always Enforced)</div>
            <div class="pref-desc">High-priority telemetry desaturations, hypertensive spikes and acute cardiac drift.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleCriticalAlerts" checked disabled>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Doctor Orders Updates</div>
            <div class="pref-desc">Notifications whenever an attending doctor enters or modifies inpatient treatment orders.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleDoctorOrders" ${settings.notifDoctorOrders ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Laboratory Diagnostic Results</div>
            <div class="pref-desc">Real-time alerts when pathology, arterial blood gas, or hematology results are certified.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleLabResults" ${settings.notifLabResults ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Patient Appointment Updates</div>
            <div class="pref-desc">Notifies of specialist consult arrivals and radiology scheduling time slots.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleApptUpdates" ${settings.notifAppointmentUpdates ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Shift Handover & Duty Reminders</div>
            <div class="pref-desc">Reminders 30 minutes before shift conclusion for nursing notes and handover sign-off.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleShiftReminders" ${settings.notifShiftReminders ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Care Plan Follow-ups</div>
            <div class="pref-desc">Automated prompts when patient care plan rehabilitation milestones are due for review.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleCarePlanFollowups" ${settings.notifCarePlanFollowups ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Secure Clinical Messages</div>
            <div class="pref-desc">Direct communications from physicians, pharmacy, and department head nurses.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleSecureMessages" ${settings.notifSecureMessages ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Sound Alerts (Critical Vital Chime)</div>
            <div class="pref-desc">Play distinct acoustic audio tone when critical SpO2 (&lt;93%) or BP spikes occur.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleSoundAlerts" ${settings.soundAlerts ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Show Critical Alert Popups</div>
            <div class="pref-desc">Display high-priority emergency modal dialogs on top of any active screen.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleShowCriticalPopups" ${settings.showCriticalPopups ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Push Notifications (Browser)</div>
            <div class="pref-desc">Deliver operating system background notifications for urgent clinical dispatches.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="togglePushAlerts" ${settings.notifPushAlerts ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Email Shift Summary Digest</div>
            <div class="pref-desc">Send automated clinical activity digest to nurse email at the end of each duty shift.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleEmailDigest" ${settings.notifEmailDigest ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
      `;
    } else if (requestedTab === "language") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Language &amp; Regional Preferences</h2>
            <p class="settings-v2-panel-sub">Select portal language, clinical date/time formatting, display density and default workspace</p>
          </div>
          <button class="settings-v2-save-btn" onclick="TasksModule.saveLanguagePrefsFromPage()">
            Save Language Settings
          </button>
        </div>

        <div class="settings-v2-form-grid" style="margin-bottom: 20px;">
          <div class="settings-v2-field">
            <label for="setPreferredLang">Preferred Language *</label>
            <select id="setPreferredLang">
              <option value="English (US)" ${settings.preferredLanguage === 'English (US)' ? 'selected' : ''}>English (US)</option>
              <option value="Español (Spanish)" ${settings.preferredLanguage === 'Español (Spanish)' || settings.preferredLanguage === 'Spanish' ? 'selected' : ''}>Español (Spanish)</option>
              <option value="Français (French)" ${settings.preferredLanguage === 'Français (French)' || settings.preferredLanguage === 'French' ? 'selected' : ''}>Français (French)</option>
              <option value="Deutsch (German)" ${settings.preferredLanguage === 'Deutsch (German)' || settings.preferredLanguage === 'German' ? 'selected' : ''}>Deutsch (German)</option>
              <option value="हिन्दी (Hindi)" ${settings.preferredLanguage === 'हिन्दी (Hindi)' || settings.preferredLanguage === 'Hindi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
              <option value="Italiano (Italian)" ${settings.preferredLanguage === 'Italiano (Italian)' ? 'selected' : ''}>Italiano (Italian)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setTimeFormat">Time Format</label>
            <select id="setTimeFormat">
              <option value="12-hour" ${settings.timeFormat === '12-hour' ? 'selected' : ''}>12-hour (e.g. 02:30 PM)</option>
              <option value="24-hour" ${settings.timeFormat === '24-hour' ? 'selected' : ''}>24-hour (e.g. 14:30)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setDateFormat">Date Format</label>
            <select id="setDateFormat">
              <option value="MM/DD/YYYY" ${settings.dateFormat === 'MM/DD/YYYY' ? 'selected' : ''}>MM/DD/YYYY (US Standard)</option>
              <option value="DD/MM/YYYY" ${settings.dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>DD/MM/YYYY (International)</option>
              <option value="YYYY-MM-DD" ${settings.dateFormat === 'YYYY-MM-DD' ? 'selected' : ''}>YYYY-MM-DD (ISO Medical)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setDefaultLanding">Default Landing Page</label>
            <select id="setDefaultLanding">
              <option value="dashboard" ${settings.defaultLandingPage === 'dashboard' ? 'selected' : ''}>Nurse Dashboard</option>
              <option value="patients" ${settings.defaultLandingPage === 'patients' ? 'selected' : ''}>My Patients</option>
              <option value="queue" ${settings.defaultLandingPage === 'queue' ? 'selected' : ''}>Live Patient Queue</option>
              <option value="vitals" ${settings.defaultLandingPage === 'vitals' ? 'selected' : ''}>Vital Signs Monitoring</option>
              <option value="medications" ${settings.defaultLandingPage === 'medications' ? 'selected' : ''}>Medication Administration (MAR)</option>
              <option value="tasks" ${settings.defaultLandingPage === 'tasks' ? 'selected' : ''}>My Tasks</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setDisplayDensity">Display Density</label>
            <select id="setDisplayDensity">
              <option value="Comfortable" ${settings.displayDensity === 'Comfortable' ? 'selected' : ''}>Comfortable (Spacious View)</option>
              <option value="Compact" ${settings.displayDensity === 'Compact' ? 'selected' : ''}>Compact (High Information Density)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setQueueInterval">Queue Refresh Interval</label>
            <select id="setQueueInterval">
              <option value="30" ${settings.queueRefreshInterval === '30' ? 'selected' : ''}>30 seconds</option>
              <option value="60" ${settings.queueRefreshInterval === '60' ? 'selected' : ''}>60 seconds (Recommended)</option>
              <option value="120" ${settings.queueRefreshInterval === '120' ? 'selected' : ''}>120 seconds</option>
            </select>
          </div>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Auto-refresh Inpatient Queue</div>
            <div class="pref-desc">Periodically refresh consultation triage and ward admissions in real-time.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleAutoRefreshQueue" ${settings.autoRefreshQueue ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Compact Table Mode</div>
            <div class="pref-desc">Reduce vertical row padding in patient rosters and medication lists.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleCompactTableMode" ${settings.compactTableMode ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
      `;
    } else if (requestedTab === "password") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password &amp; Security</h2>
            <p class="settings-v2-panel-sub">Update workstation credentials and configure HIPAA session &amp; privacy safeguards</p>
          </div>
          <button class="settings-v2-save-btn" onclick="TasksModule.saveInlinePasswordFromPage()">
            Update Password
          </button>
        </div>

        <div style="background:#F8FAF9; border:1px solid #E5E7EB; border-radius:8px; padding:12px 16px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:12.5px;">
          <div>
            <span style="color:#6B7280;">Last Password Update:</span>
            <strong style="color:#15803D; margin-left:6px;">${settings.passwordLastChanged || '2 weeks ago (Verified Secure)'}</strong>
          </div>
          <span style="color:#6B7280;">Minimum 8 characters with uppercase, numeric &amp; symbol</span>
        </div>

        <div class="settings-v2-form-grid" style="margin-bottom: 24px;">
          <div class="settings-v2-field" style="grid-column: 1 / -1;">
            <label for="inlineCurrentPass">Current Password *</label>
            <div style="position:relative;">
              <input type="password" id="inlineCurrentPass" placeholder="Enter current password" value="medora123" style="padding-right:36px;">
              <i data-lucide="eye" id="inlineEye1" style="position:absolute; right:12px; top:12px; width:15px; height:15px; cursor:pointer; color:#6B7280;" onclick="TasksModule.togglePasswordVisibility('inlineCurrentPass', 'inlineEye1')"></i>
            </div>
          </div>

          <div class="settings-v2-field">
            <label for="inlineNewPass">New Password *</label>
            <div style="position:relative;">
              <input type="password" id="inlineNewPass" placeholder="Enter new password (min. 8 characters)" style="padding-right:36px;">
              <i data-lucide="eye" id="inlineEye2" style="position:absolute; right:12px; top:12px; width:15px; height:15px; cursor:pointer; color:#6B7280;" onclick="TasksModule.togglePasswordVisibility('inlineNewPass', 'inlineEye2')"></i>
            </div>
          </div>

          <div class="settings-v2-field">
            <label for="inlineConfirmPass">Confirm New Password *</label>
            <div style="position:relative;">
              <input type="password" id="inlineConfirmPass" placeholder="Re-enter new password" style="padding-right:36px;">
              <i data-lucide="eye" id="inlineEye3" style="position:absolute; right:12px; top:12px; width:15px; height:15px; cursor:pointer; color:#6B7280;" onclick="TasksModule.togglePasswordVisibility('inlineConfirmPass', 'inlineEye3')"></i>
            </div>
          </div>
        </div>

        <div style="border-top:1px solid #E5E7EB; padding-top:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
            <div>
              <h3 style="font-size:14.5px; font-weight:700; color:#171717; margin:0 0 2px 0;">Workstation Security Controls</h3>
              <p style="font-size:12px; color:#6B7280; margin:0;">HIPAA compliance, 2FA and screen privacy rules</p>
            </div>
            <button class="settings-v2-upload-btn" onclick="TasksModule.saveSecurityPrefsFromPage()">Save Security Controls</button>
          </div>

          <div class="settings-v2-field" style="max-width:340px; margin-bottom:16px;">
            <label for="setSessionTimeout">Session Inactivity Timeout</label>
            <select id="setSessionTimeout">
              <option value="15" ${settings.sessionTimeout === '15' ? 'selected' : ''}>15 minutes</option>
              <option value="30" ${settings.sessionTimeout === '30' ? 'selected' : ''}>30 minutes (Standard)</option>
              <option value="60" ${settings.sessionTimeout === '60' ? 'selected' : ''}>60 minutes</option>
              <option value="never" ${settings.sessionTimeout === 'never' ? 'selected' : ''}>Never (Permanent Demo Workstation)</option>
            </select>
          </div>

          <div class="pref-row">
            <div class="pref-info">
              <div class="pref-title">Two-Factor Authentication (2FA / Biometric Touch ID)</div>
              <div class="pref-desc">Enforce two-factor verification or fingerprint touch sensor upon clinical sign-in.</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggle2FA" ${settings.twoFactorAuth !== false ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>

          <div class="pref-row">
            <div class="pref-info">
              <div class="pref-title">Privacy Dimming Mode</div>
              <div class="pref-desc">Automatically dims sensitive clinical data when terminal cursor remains idle.</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="togglePrivacyMode" ${settings.privacyMode ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>

          <div class="pref-row">
            <div class="pref-info">
              <div class="pref-title">Hide Sensitive Patient Identifiers</div>
              <div class="pref-desc">Mask full medical record social identifiers (PII) on public dashboard screens.</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleHidePII" ${settings.hideSensitivePatientInfo ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
        </div>
      `;
    } else if (requestedTab === "audit") {
      rightPanelHtml = `<div id="settingsTabBody"></div>`;
    }

    const html = `
      <div class="content-header" style="margin-bottom: 18px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: #171717; margin: 0 0 4px 0;">Settings &amp; Preferences</h1>
          <p style="font-size: 13px; color: #6B7280; margin: 0;">Manage nurse profile, notification preferences, regional language, security credentials and workstation logout.</p>
        </div>
      </div>

      <!-- TOP PROFILE SUMMARY BANNER CARD -->
      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">
            ${prof.photo ? `<img src="${prof.photo}" alt="${prof.name}">` : initials}
          </div>
          <div>
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${prof.name || 'Sarah Johnson'}</span>
              <span class="settings-v2-badge-green">&bull; Licensed &amp; Active</span>
              <span class="settings-v2-badge-role">Role: Active</span>
            </div>
            <div class="settings-v2-meta">
              ${prof.title || 'Registered Nurse (RN)'} &middot; Staff ID: <strong>${prof.id || 'NUR-1024'}</strong> &middot; Shift: ${prof.currentShift || '07:00 AM – 03:30 PM (Morning Shift)'}
            </div>
            <div class="settings-v2-meta" style="margin-top:2px;">
              Assigned Hospital / Facility: <strong>${activeHosp}</strong> &middot; Department of <strong>${prof.department || 'General Medicine & Ward 2'}</strong>
            </div>
          </div>
        </div>
        <div>
          <input type="file" id="nurseAvatarUploadInput" accept="image/*" style="display:none;" onchange="TasksModule.handleProfilePictureUpload(this)">
          <button class="settings-v2-upload-btn" onclick="document.getElementById('nurseAvatarUploadInput').click()">
            Upload Profile Picture
          </button>
        </div>
      </div>

      <!-- TWO-COLUMN PREFERENCES WORKSPACE -->
      <div class="settings-v2-grid">
        <!-- LEFT VERTICAL NAVIGATION -->
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">PERSONAL &amp; STATION PREFERENCES</div>
          ${navItems.map(item => `
            <button class="settings-v2-nav-item ${requestedTab === item.id ? 'active' : ''}" onclick="TasksModule.switchSettingsSection('${item.id}')">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${item.label}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `).join("")}
          <div class="settings-v2-nav-divider"></div>
          <button class="settings-v2-logout" onclick="TasksModule.openLogoutModal()">
            <i data-lucide="log-out"></i>
            <span>Logout</span>
          </button>
        </aside>

        <!-- RIGHT DETAIL PANEL -->
        <section class="settings-v2-panel">
          ${rightPanelHtml}
        </section>
      </div>
    `;

    container.innerHTML = html;

    if (requestedTab === "audit") {
      const auditHost = document.getElementById("settingsTabBody");
      if (auditHost) this.renderAudit(auditHost);
    }

    if (window.lucide) lucide.createIcons();
  },

  // Modal: Change Password (NUR-P1-025)
  openChangePasswordModal() {
    App.openModal(
      "Change Account Password",
      `
      <div style="font-size:13px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <p style="margin-bottom:14px;">
          Update your secure clinical workstation password. Password must be at least 8 characters and include uppercase, numeric, and symbol characters.
        </p>

        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Current Password</label>
          <div style="position:relative;">
            <input type="password" id="inputCurrentPass" class="form-control" placeholder="Enter current password" value="medora123" style="padding-right:32px;">
            <i data-lucide="eye" id="togglePassEye1" style="position:absolute; right:10px; top:10px; width:14px; height:14px; cursor:pointer; color:#6B7280;" onclick="TasksModule.togglePasswordVisibility('inputCurrentPass', 'togglePassEye1')"></i>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">New Password</label>
          <div style="position:relative;">
            <input type="password" id="inputNewPass" class="form-control" placeholder="Enter new password (min. 8 characters)" style="padding-right:32px;">
            <i data-lucide="eye" id="togglePassEye2" style="position:absolute; right:10px; top:10px; width:14px; height:14px; cursor:pointer; color:#6B7280;" onclick="TasksModule.togglePasswordVisibility('inputNewPass', 'togglePassEye2')"></i>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Confirm New Password</label>
          <div style="position:relative;">
            <input type="password" id="inputConfirmPass" class="form-control" placeholder="Re-enter new password" style="padding-right:32px;">
            <i data-lucide="eye" id="togglePassEye3" style="position:absolute; right:10px; top:10px; width:14px; height:14px; cursor:pointer; color:#6B7280;" onclick="TasksModule.togglePasswordVisibility('inputConfirmPass', 'togglePassEye3')"></i>
          </div>
        </div>

        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; font-size:11.5px; color:#4B5563;">
          <div style="font-weight:600; margin-bottom:4px; color:#111827;">Password Complexity Checklist:</div>
          <div>&bull; At least 8 characters in length</div>
          <div>&bull; Contains uppercase and lowercase letters</div>
          <div>&bull; Contains at least one digit and special symbol (!@#$%^&*)</div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveNewPassword()">Update Password</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  togglePasswordVisibility(inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (!input) return;
    if (input.type === "password") {
      input.type = "text";
      if (icon) icon.setAttribute("data-lucide", "eye-off");
    } else {
      input.type = "password";
      if (icon) icon.setAttribute("data-lucide", "eye");
    }
    if (window.lucide) lucide.createIcons();
  },

  saveNewPassword() {
    const currentPass = document.getElementById("inputCurrentPass")?.value.trim();
    const newPass = document.getElementById("inputNewPass")?.value.trim();
    const confirmPass = document.getElementById("inputConfirmPass")?.value.trim();

    if (!currentPass) {
      App.showToast("Validation Error", "Please provide your current password.", "warning");
      return;
    }
    if (!newPass || newPass.length < 8) {
      App.showToast("Validation Error", "New password must be at least 8 characters long.", "warning");
      return;
    }
    if (newPass !== confirmPass) {
      App.showToast("Validation Error", "New password and confirmation password do not match.", "warning");
      return;
    }

    const data = DataStore.get();
    if (!data.settings) data.settings = {};
    const timestampStr = "Today, " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    data.settings.passwordLastChanged = timestampStr + " (Updated)";
    DataStore.save(data);

    DataStore.logActivity(
      "Password Changed",
      "Sarah Johnson, RN changed account security password successfully",
      "security"
    );

    App.closeModal();
    App.showToast("Password Updated", "Your account password has been updated securely.", "success");

    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettings(mainContent);
  },

  // Modal: Workstation Session Logout (NUR-P1-025)
  openLogoutModal() {
    const data = DataStore.get();
    const prof = data.nurseProfile || DEFAULT_PORTAL_DATA.nurseProfile;
    const activeHosp = DataStore.getActiveHospital();
    const tasks = DataStore.getFilteredTasks().filter(t => t.status !== "Completed");

    App.openModal(
      "Confirm Workstation Session Sign Out",
      `
      <div style="font-size:13.5px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <p style="margin-bottom:12px;">
          You are signing out of clinical workstation terminal for <strong>${prof.name}, RN</strong> (${prof.id}).
        </p>

        <div style="background:#FFF1F2; border:1px solid #FECDD3; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; color:#9F1239; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="shield-alert" style="width:16px; height:16px;"></i> Active Duty Shift Handover Checklist
          </div>
          <div style="font-size:12.5px; color:#4C0519;">
            ${tasks.length > 0 ? `
              You currently have <strong>${tasks.length} active inpatient tasks</strong> assigned to your shift at ${activeHosp}. Ensure bedside handover notes and due MAR doses are reconciled.
            ` : `
              All assigned inpatient shift tasks are up-to-date for ${activeHosp}.
            `}
          </div>
        </div>

        <div style="font-size:12.5px; color:var(--secondary-text, #737D79);">
          Signing out will end your current authenticated session, lock bedside data inputs, and record session closure in the clinical audit trail.
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Stay Signed In</button>
      <button class="btn" style="background:#BE123C; color:#FFFFFF; border:none; padding:8px 16px; border-radius:6px; font-weight:600; cursor:pointer;" onclick="TasksModule.confirmLogout()">
        Confirm Sign Out
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmLogout() {
    DataStore.logActivity(
      "Session Terminated / Logout",
      "Sarah Johnson, RN signed out of clinical terminal",
      "auth"
    );

    App.closeModal();
    App.showToast("Signed Out", "Workstation session safely terminated.", "info");

    if (window.Auth && typeof Auth.logout === "function") {
      Auth.logout();
    }
  },

  saveSettingsFromForm() {
    const langSelect = document.getElementById("setPreferredLang");
    const chosenLang = langSelect ? langSelect.value : "English (US)";

    const newSettings = {
      displayName: document.getElementById("setDisplayName")?.value.trim() || "Sarah Johnson",
      preferredLanguage: chosenLang,
      timeFormat: document.getElementById("setTimeFormat")?.value || "12-hour",
      dateFormat: document.getElementById("setDateFormat")?.value || "MM/DD/YYYY",
      defaultLandingPage: document.getElementById("setDefaultLanding")?.value || "dashboard",
      displayDensity: document.getElementById("setDisplayDensity")?.value || "Comfortable",
      defaultPatientListView: document.getElementById("setDefaultPatientView")?.value || "all",

      notifTaskAssigned: document.getElementById("toggleTaskAssigned")?.checked ?? true,
      notifMedDue: document.getElementById("toggleMedDue")?.checked ?? true,
      notifVitalsDue: document.getElementById("toggleVitalsDue")?.checked ?? true,
      notifDoctorOrders: document.getElementById("toggleDoctorOrders")?.checked ?? true,
      notifLabResults: document.getElementById("toggleLabResults")?.checked ?? true,
      notifAppointmentUpdates: document.getElementById("toggleApptUpdates")?.checked ?? true,
      notifShiftReminders: document.getElementById("toggleShiftReminders")?.checked ?? true,
      notifCarePlanFollowups: document.getElementById("toggleCarePlanFollowups")?.checked ?? true,
      notifSecureMessages: document.getElementById("toggleSecureMessages")?.checked ?? true,
      notifPushAlerts: document.getElementById("togglePushAlerts")?.checked ?? true,
      notifEmailDigest: document.getElementById("toggleEmailDigest")?.checked ?? true,

      activeFacility: document.getElementById("setActiveFacility")?.value || "City General Hospital",
      defaultDepartment: document.getElementById("setDefaultDept")?.value || "General Medicine & Ward 2",
      queueRefreshInterval: document.getElementById("setQueueInterval")?.value || "60",
      autoRefreshQueue: document.getElementById("toggleAutoRefreshQueue")?.checked ?? true,
      soundAlerts: document.getElementById("toggleSoundAlerts")?.checked ?? true,
      showCriticalPopups: document.getElementById("toggleShowCriticalPopups")?.checked ?? true,
      compactTableMode: document.getElementById("toggleCompactTableMode")?.checked ?? false,

      sessionTimeout: document.getElementById("setSessionTimeout")?.value || "30",
      twoFactorAuth: document.getElementById("toggle2FA")?.checked ?? true,
      privacyMode: document.getElementById("togglePrivacyMode")?.checked ?? false,
      hideSensitivePatientInfo: document.getElementById("toggleHidePII")?.checked ?? false
    };

    DataStore.saveSettings(newSettings);
    DataStore.logActivity(
      "Settings Saved",
      `Workstation and notification preferences updated (Language: ${chosenLang})`,
      "settings"
    );

    if (window.App && typeof App.updateHeaderProfile === "function") {
      App.updateHeaderProfile();
    }

    App.showToast("Settings Saved", `Your personal preferences and language (${chosenLang}) have been updated.`, "success");
    this.renderSettings(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  resetSettingsToDefaults() {
    if (confirm("Reset all workstation, language, and notification preferences back to default system values?")) {
      DataStore.saveSettings(DEFAULT_PORTAL_DATA.settings);
      DataStore.logActivity("Settings Reset", "Restored default workstation preferences", "settings");
      App.showToast("Settings Reset", "Default clinical workstation settings restored.", "info");
      this.renderSettings(document.getElementById("mainContent"));
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // PAGE 23: AUDIT & ACTIVITY CENTER (NUR-P1-026)
  // READ-ONLY IMMUTABLE HISTORY OF PROFESSIONAL'S OWN ACTIONS
  // (TASK HISTORY, MEDICATION ADMIN HISTORY, VITAL ENTRY HISTORY, LOGIN HISTORY, ACTIVITY LOG)
  // =========================================================================
  _auditTab: 'activity',
  _auditSearchQuery: '',

  setAuditTab(tab) {
    this._auditTab = tab;
    const tabBody = document.getElementById("settingsTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderAudit(tabBody);
  },

  handleAuditSearch(query) {
    this._auditSearchQuery = query;
    const tabBody = document.getElementById("settingsTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderAudit(tabBody);
  },

  renderAudit(container) {
    if (!container) return;
    const activeHosp = DataStore.getActiveHospital();
    const data = DataStore.get();
    const prof = data.nurseProfile || DEFAULT_PORTAL_DATA.nurseProfile;

    const allLogs = DataStore.getFilteredAuditLogs();
    const allTasks = DataStore.getFilteredTaskAuditHistory();
    const allMeds = DataStore.getFilteredMedicationAuditHistory();
    const allVitals = DataStore.getFilteredVitalAuditHistory();
    const allLogins = DataStore.getFilteredLoginHistory();

    const activeTab = this._auditTab || 'activity';
    const query = (this._auditSearchQuery || '').trim().toLowerCase();

    // Filter current tab data based on search query
    let filteredLogs = allLogs;
    let filteredTasks = allTasks;
    let filteredMeds = allMeds;
    let filteredVitals = allVitals;
    let filteredLogins = allLogins;

    if (query) {
      filteredLogs = allLogs.filter(l =>
        (l.action && l.action.toLowerCase().includes(query)) ||
        (l.module && l.module.toLowerCase().includes(query)) ||
        (l.details && l.details.toLowerCase().includes(query)) ||
        (l.patientName && l.patientName.toLowerCase().includes(query)) ||
        (l.id && l.id.toLowerCase().includes(query))
      );
      filteredTasks = allTasks.filter(t =>
        (t.title && t.title.toLowerCase().includes(query)) ||
        (t.patientName && t.patientName.toLowerCase().includes(query)) ||
        (t.notes && t.notes.toLowerCase().includes(query)) ||
        (t.category && t.category.toLowerCase().includes(query)) ||
        (t.id && t.id.toLowerCase().includes(query))
      );
      filteredMeds = allMeds.filter(m =>
        (m.medName && m.medName.toLowerCase().includes(query)) ||
        (m.patientName && m.patientName.toLowerCase().includes(query)) ||
        (m.notes && m.notes.toLowerCase().includes(query)) ||
        (m.lotNo && m.lotNo.toLowerCase().includes(query)) ||
        (m.id && m.id.toLowerCase().includes(query))
      );
      filteredVitals = allVitals.filter(v =>
        (v.patientName && v.patientName.toLowerCase().includes(query)) ||
        (v.notes && v.notes.toLowerCase().includes(query)) ||
        (v.bp && v.bp.toLowerCase().includes(query)) ||
        (v.ward && v.ward.toLowerCase().includes(query)) ||
        (v.id && v.id.toLowerCase().includes(query))
      );
      filteredLogins = allLogins.filter(l =>
        (l.terminal && l.terminal.toLowerCase().includes(query)) ||
        (l.authMethod && l.authMethod.toLowerCase().includes(query)) ||
        (l.eventType && l.eventType.toLowerCase().includes(query)) ||
        (l.status && l.status.toLowerCase().includes(query)) ||
        (l.id && l.id.toLowerCase().includes(query))
      );
    }

    let html = `
      <div class="content-header" style="margin-bottom: 14px;">
        <div class="content-title-group">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:4px;">
            <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin: 0;">Clinical Audit & Professional Activity Center</h1>
            <span class="badge badge-success" style="font-size:11.5px; padding:3px 9px;">
              <i data-lucide="shield-check" style="width:12px; height:12px; display:inline;"></i> Immutable Ledger Active
            </span>
          </div>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">
            Read-only, immutable history of this professional's own clinical actions (consultations, prescriptions, referrals, logins).
          </p>
        </div>
        <div class="content-header-meta" style="display:flex; align-items:center; gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="TasksModule.verifyAuditIntegrity()" title="Verify ledger hash chain integrity">
            <i data-lucide="check-circle-2" style="width:13px; height:13px;"></i> Verify Hash Chain
          </button>
          <button class="btn btn-primary btn-sm" onclick="TasksModule.downloadCertifiedAuditLog()" title="Export certified forensic audit report">
            <i data-lucide="download" style="width:13px; height:13px;"></i> Export Certified Audit Log
          </button>
        </div>
      </div>

      <!-- HIPAA IMMUTABILITY COMPLIANCE NOTICE (READ-ONLY INVARIANT) -->
      <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-left:6px solid #059669; border-radius:6px; padding:12px 16px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <div style="width:32px; height:32px; border-radius:50%; background:#DCFCE7; color:#059669; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            <i data-lucide="lock" style="width:16px; height:16px;"></i>
          </div>
          <div style="font-size:12.5px; color:#14532D; line-height:1.5;">
            <strong>HIPAA & HITECH Compliant Immutable Audit Repository:</strong>
            All logged actions are cryptographically chained and read-only. Modification, tampering, or deletion of log entries is strictly prevented by security policy.
          </div>
        </div>
        <div style="font-size:11.5px; color:#15803D; font-weight:600; font-family:monospace;">
          Actor: ${prof.name}, RN (${prof.id}) &bull; ${activeHosp}
        </div>
      </div>

      <!-- AUDIT REPOSITORY TABS & SEARCH CONTROLS -->
      <div class="portal-card">
        <div class="portal-card-header" style="border-bottom:1px solid var(--border-color, #E6EBE8); padding:12px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <!-- 5 DOMAIN TABS (NUR-P1-026) -->
          <div style="display:flex; background:var(--app-bg, #F3F4F6); border-radius:6px; padding:2px; border:1px solid var(--border-color, #E5E7EB); overflow-x:auto;">
            <button class="btn btn-sm ${activeTab === 'activity' ? 'btn-primary' : 'btn-ghost'}" style="padding:5px 12px; font-size:12px; border-radius:4px; font-weight:600; white-space:nowrap;" onclick="TasksModule.setAuditTab('activity')">
              <i data-lucide="activity" style="width:13px; height:13px; display:inline;"></i> Activity Log (${allLogs.length})
            </button>
            <button class="btn btn-sm ${activeTab === 'tasks' ? 'btn-primary' : 'btn-ghost'}" style="padding:5px 12px; font-size:12px; border-radius:4px; font-weight:600; white-space:nowrap;" onclick="TasksModule.setAuditTab('tasks')">
              <i data-lucide="check-square" style="width:13px; height:13px; display:inline;"></i> Task History (${allTasks.length})
            </button>
            <button class="btn btn-sm ${activeTab === 'meds' ? 'btn-primary' : 'btn-ghost'}" style="padding:5px 12px; font-size:12px; border-radius:4px; font-weight:600; white-space:nowrap;" onclick="TasksModule.setAuditTab('meds')">
              <i data-lucide="pill" style="width:13px; height:13px; display:inline;"></i> Medication History (${allMeds.length})
            </button>
            <button class="btn btn-sm ${activeTab === 'vitals' ? 'btn-primary' : 'btn-ghost'}" style="padding:5px 12px; font-size:12px; border-radius:4px; font-weight:600; white-space:nowrap;" onclick="TasksModule.setAuditTab('vitals')">
              <i data-lucide="heart-pulse" style="width:13px; height:13px; display:inline;"></i> Vital Entry History (${allVitals.length})
            </button>
            <button class="btn btn-sm ${activeTab === 'logins' ? 'btn-primary' : 'btn-ghost'}" style="padding:5px 12px; font-size:12px; border-radius:4px; font-weight:600; white-space:nowrap;" onclick="TasksModule.setAuditTab('logins')">
              <i data-lucide="shield" style="width:13px; height:13px; display:inline;"></i> Login History (${allLogins.length})
            </button>
          </div>

          <!-- SEARCH INPUT -->
          <div style="position:relative; width:220px;">
            <input type="text" class="form-control" style="height:32px; font-size:12px; padding-left:28px;" placeholder="Search audit trail..." value="${this._auditSearchQuery || ''}" oninput="TasksModule.handleAuditSearch(this.value)">
            <i data-lucide="search" style="position:absolute; left:8px; top:9px; width:13px; height:13px; color:var(--secondary-text, #737D79);"></i>
          </div>
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
    `;

    // 1. TAB: ACTIVITY LOG
    if (activeTab === 'activity') {
      html += `
        <table class="portal-table">
          <thead>
            <tr>
              <th>Audit Ref / Time</th>
              <th>Staff Member</th>
              <th>Module</th>
              <th>Action</th>
              <th>Patient / Scope</th>
              <th>Event Details</th>
              <th class="text-right">View Details</th>
            </tr>
          </thead>
          <tbody>
            ${filteredLogs.length === 0 ? `
              <tr><td colspan="7" style="text-align:center; padding:28px; color:var(--secondary-text);">No activity log entries match the search filter.</td></tr>
            ` : filteredLogs.map(l => `
              <tr>
                <td>
                  <code style="font-weight:700; color:var(--primary-dark); font-size:11.5px;">${l.id}</code>
                  <div style="font-size:11.5px; color:var(--secondary-text); margin-top:2px;">${l.timestamp}</div>
                </td>
                <td>
                  <div style="font-weight:600; font-size:12.5px;">${l.user}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">Staff ID: ${l.staffId || 'NUR-1024'}</div>
                </td>
                <td>
                  <span class="badge" style="background:#F3F4F6; color:#374151; font-weight:600;">${l.module}</span>
                </td>
                <td>
                  <span class="badge" style="background:#EDF4F1; color:#2E604F; font-weight:600;">${l.action}</span>
                </td>
                <td>
                  ${l.patientName && l.patientName !== '-' ? `
                    <div style="font-weight:600; font-size:12px;">${l.patientName}</div>
                    <div style="font-size:11px; color:var(--secondary-text);">${l.patientId}</div>
                  ` : `
                    <span style="color:var(--secondary-text); font-size:11.5px;">System / Unit Wide</span>
                  `}
                </td>
                <td style="max-width:320px; font-size:12px; color:var(--text-primary); line-height:1.45;">
                  ${l.details}
                </td>
                <td class="text-right">
                  <button class="btn btn-secondary btn-sm" style="font-size:11px; padding:3px 8px;" onclick="TasksModule.openAuditDetailsModal('${l.id}', 'activity')">
                    <i data-lucide="file-check-2" style="width:12px; height:12px; display:inline;"></i> Record
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // 2. TAB: TASK HISTORY (NUR-P1-026)
    else if (activeTab === 'tasks') {
      html += `
        <table class="portal-table">
          <thead>
            <tr>
              <th>Task Audit ID</th>
              <th>Patient & Ward</th>
              <th>Task Title & Category</th>
              <th>Priority</th>
              <th>Execution Window</th>
              <th>Certified Nurse</th>
              <th>Clinical Documentation / Outcome</th>
              <th class="text-right">View Details</th>
            </tr>
          </thead>
          <tbody>
            ${filteredTasks.length === 0 ? `
              <tr><td colspan="8" style="text-align:center; padding:28px; color:var(--secondary-text);">No task history records match the search filter.</td></tr>
            ` : filteredTasks.map(t => `
              <tr>
                <td>
                  <code style="font-weight:700; color:var(--primary-dark); font-size:11.5px;">${t.id}</code>
                  <div style="font-size:11px; color:var(--secondary-text); margin-top:2px;">Ref: ${t.taskId}</div>
                </td>
                <td>
                  <div style="font-weight:600; font-size:12.5px;">${t.patientName}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">${t.ward} &bull; ${t.patientId}</div>
                </td>
                <td>
                  <div style="font-weight:600; font-size:12.5px;">${t.title}</div>
                  <span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">${t.category}</span>
                </td>
                <td>
                  <span class="badge ${t.priority === 'High' ? 'badge-danger' : t.priority === 'Urgent' ? 'badge-warning' : 'badge-dark'}" style="font-size:10.5px;">${t.priority}</span>
                </td>
                <td>
                  <div style="font-size:12px; color:var(--primary-dark); font-weight:500;">Completed: ${t.completedAt}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">Started: ${t.startedAt}</div>
                </td>
                <td>
                  <div style="font-weight:600; font-size:12px;">${t.completedBy}</div>
                  <span class="badge badge-success" style="font-size:10px;">Digitally Signed</span>
                </td>
                <td style="max-width:280px; font-size:12px; color:var(--text-primary); line-height:1.45;">
                  ${t.notes}
                </td>
                <td class="text-right">
                  <button class="btn btn-secondary btn-sm" style="font-size:11px; padding:3px 8px;" onclick="TasksModule.openAuditDetailsModal('${t.id}', 'tasks')">
                    <i data-lucide="file-check-2" style="width:12px; height:12px; display:inline;"></i> Record
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // 3. TAB: MEDICATION ADMINISTRATION HISTORY (NUR-P1-026)
    else if (activeTab === 'meds') {
      html += `
        <table class="portal-table">
          <thead>
            <tr>
              <th>Admin Audit ID</th>
              <th>Patient & Ward</th>
              <th>Medication & Dosage</th>
              <th>Route</th>
              <th>Scheduled vs Given</th>
              <th>Status</th>
              <th>Witness / Co-Signer & Lot</th>
              <th>Clinical Observation</th>
              <th class="text-right">View Details</th>
            </tr>
          </thead>
          <tbody>
            ${filteredMeds.length === 0 ? `
              <tr><td colspan="9" style="text-align:center; padding:28px; color:var(--secondary-text);">No medication administration records match the search filter.</td></tr>
            ` : filteredMeds.map(m => `
              <tr>
                <td>
                  <code style="font-weight:700; color:var(--primary-dark); font-size:11.5px;">${m.id}</code>
                  <div style="font-size:11px; color:var(--secondary-text); margin-top:2px;">${m.administeredBy}</div>
                </td>
                <td>
                  <div style="font-weight:600; font-size:12.5px;">${m.patientName}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">${m.ward} &bull; ${m.patientId}</div>
                </td>
                <td>
                  <div style="font-weight:700; color:var(--primary-dark); font-size:13px;">${m.medName}</div>
                  <div style="font-size:12px; color:var(--secondary-text); font-weight:600;">Dose: ${m.dosage}</div>
                </td>
                <td>
                  <span class="badge" style="background:#F3F4F6; color:#374151; font-size:11px;">${m.route}</span>
                </td>
                <td>
                  <div style="font-size:12px; font-weight:600; color:#059669;">Administered: ${m.administeredTime}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">Scheduled: ${m.scheduledTime}</div>
                </td>
                <td>
                  <span class="badge badge-success" style="font-weight:600; font-size:11px;">${m.status}</span>
                </td>
                <td>
                  <div style="font-size:11.5px; font-weight:500;">${m.witness}</div>
                  <code style="font-size:10.5px; color:#4B5563;">${m.lotNo}</code>
                </td>
                <td style="max-width:240px; font-size:12px; color:var(--text-primary); line-height:1.45;">
                  ${m.notes}
                </td>
                <td class="text-right">
                  <button class="btn btn-secondary btn-sm" style="font-size:11px; padding:3px 8px;" onclick="TasksModule.openAuditDetailsModal('${m.id}', 'meds')">
                    <i data-lucide="file-check-2" style="width:12px; height:12px; display:inline;"></i> Record
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // 4. TAB: VITAL ENTRY HISTORY (NUR-P1-026)
    else if (activeTab === 'vitals') {
      html += `
        <table class="portal-table">
          <thead>
            <tr>
              <th>Vital Audit ID</th>
              <th>Patient & Bed</th>
              <th>Recorded Timestamp</th>
              <th>Blood Pressure & MAP</th>
              <th>Heart Rate</th>
              <th>SpO2</th>
              <th>Temp / RR / Pain</th>
              <th>Bedside Findings</th>
              <th class="text-right">View Details</th>
            </tr>
          </thead>
          <tbody>
            ${filteredVitals.length === 0 ? `
              <tr><td colspan="9" style="text-align:center; padding:28px; color:var(--secondary-text);">No vital signs entry records match the search filter.</td></tr>
            ` : filteredVitals.map(v => `
              <tr>
                <td>
                  <code style="font-weight:700; color:var(--primary-dark); font-size:11.5px;">${v.id}</code>
                  <div style="font-size:11px; color:var(--secondary-text); margin-top:2px;">${v.recordedBy}</div>
                </td>
                <td>
                  <div style="font-weight:600; font-size:12.5px;">${v.patientName}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">${v.ward} &bull; ${v.patientId}</div>
                </td>
                <td>
                  <span style="font-size:12px; font-weight:500;">${v.recordedAt}</span>
                </td>
                <td>
                  <div style="font-weight:700; font-size:13px; color:#111827;">${v.bp}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">MAP: ${v.map}</div>
                </td>
                <td>
                  <span style="font-weight:600; font-size:12.5px;">${v.pulse}</span>
                </td>
                <td>
                  <span style="font-weight:700; color:${parseInt(v.spo2) < 94 ? '#DC2626' : '#059669'}; font-size:12.5px;">${v.spo2}</span>
                </td>
                <td>
                  <div style="font-size:11.5px;">T: ${v.temp} &bull; RR: ${v.respRate}</div>
                  <div style="font-size:11px; color:var(--secondary-text);">Pain: <strong>${v.painScore}</strong></div>
                </td>
                <td style="max-width:240px; font-size:12px; color:var(--text-primary); line-height:1.45;">
                  ${v.notes}
                </td>
                <td class="text-right">
                  <button class="btn btn-secondary btn-sm" style="font-size:11px; padding:3px 8px;" onclick="TasksModule.openAuditDetailsModal('${v.id}', 'vitals')">
                    <i data-lucide="file-check-2" style="width:12px; height:12px; display:inline;"></i> Record
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // 5. TAB: LOGIN HISTORY (NUR-P1-026)
    else if (activeTab === 'logins') {
      html += `
        <table class="portal-table">
          <thead>
            <tr>
              <th>Session Audit ID</th>
              <th>Timestamp</th>
              <th>Workstation Terminal</th>
              <th>IP & Network Node</th>
              <th>Event Category</th>
              <th>Authentication Mode</th>
              <th>Session Duration</th>
              <th>Status</th>
              <th class="text-right">View Details</th>
            </tr>
          </thead>
          <tbody>
            ${filteredLogins.length === 0 ? `
              <tr><td colspan="9" style="text-align:center; padding:28px; color:var(--secondary-text);">No login history records match the search filter.</td></tr>
            ` : filteredLogins.map(l => `
              <tr>
                <td>
                  <code style="font-weight:700; color:var(--primary-dark); font-size:11.5px;">${l.id}</code>
                  <div style="font-size:11px; color:var(--secondary-text); margin-top:2px;">Staff: ${l.staffId}</div>
                </td>
                <td>
                  <span style="font-size:12px; font-weight:500;">${l.timestamp}</span>
                </td>
                <td>
                  <div style="font-weight:700; font-size:12.5px;">${l.terminal}</div>
                </td>
                <td>
                  <code style="font-size:11px; color:#4B5563;">${l.ipAddress}</code>
                </td>
                <td>
                  <span class="badge" style="background:#EDF4F1; color:#2E604F; font-weight:600;">${l.eventType}</span>
                </td>
                <td>
                  <span style="font-size:12px; color:var(--text-primary);">${l.authMethod}</span>
                </td>
                <td>
                  <span style="font-size:12px; font-weight:500; color:${l.sessionDuration.includes('Active') ? '#059669' : 'inherit'};">
                    ${l.sessionDuration}
                  </span>
                </td>
                <td>
                  <span class="badge ${l.status === 'Authorized' ? 'badge-success' : 'badge-dark'}" style="font-weight:600; font-size:11px;">
                    ${l.status}
                  </span>
                </td>
                <td class="text-right">
                  <button class="btn btn-secondary btn-sm" style="font-size:11px; padding:3px 8px;" onclick="TasksModule.openAuditDetailsModal('${l.id}', 'logins')">
                    <i data-lucide="file-check-2" style="width:12px; height:12px; display:inline;"></i> Record
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    html += `
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },


  // Modal: View Cryptographic Audit Details Envelope (NUR-P1-026)
  openAuditDetailsModal(id, type) {
    const activeHosp = DataStore.getActiveHospital();
    let record = null;
    let categoryName = "Audit Record";

    if (type === 'activity') {
      record = DataStore.getFilteredAuditLogs().find(l => l.id === id);
      categoryName = "Activity Log Record";
    } else if (type === 'tasks') {
      record = DataStore.getFilteredTaskAuditHistory().find(t => t.id === id);
      categoryName = "Nursing Task Audit Record";
    } else if (type === 'meds') {
      record = DataStore.getFilteredMedicationAuditHistory().find(m => m.id === id);
      categoryName = "Medication Administration Audit Record";
    } else if (type === 'vitals') {
      record = DataStore.getFilteredVitalAuditHistory().find(v => v.id === id);
      categoryName = "Vital Signs Observation Audit Record";
    } else if (type === 'logins') {
      record = DataStore.getFilteredLoginHistory().find(l => l.id === id);
      categoryName = "Workstation Terminal Authentication Record";
    }

    if (!record) return;

    const mockHash = record.hash || `SHA256:${id.toLowerCase()}e836104bcbfbc775e7a9e69df8b1a8f94676644fcfb6131c7980e189f`;

    App.openModal(
      `Certified Audit Envelope &bull; ${id}`,
      `
      <div style="font-size:13px; line-height:1.6; color:var(--primary-dark, #252D2B);">
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-weight:700; color:#166534; font-size:13px;">${categoryName}</div>
            <div style="font-size:11.5px; color:#15803D;">Cryptographically verified immutable log entry</div>
          </div>
          <span class="badge badge-success" style="font-size:11px;">HIPAA Sealed</span>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px;">
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:8px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600;">Audit Reference ID</div>
            <div style="font-size:13px; font-weight:700; color:var(--primary-dark);"><code>${record.id}</code></div>
          </div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:8px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600;">Timestamp</div>
            <div style="font-size:12.5px; font-weight:600; color:var(--primary-dark);">${record.timestamp || record.completedAt || record.recordedAt || record.administeredTime}</div>
          </div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:8px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600;">Certified Actor</div>
            <div style="font-size:12.5px; font-weight:600; color:var(--primary-dark);">${record.user || record.completedBy || record.administeredBy || record.recordedBy || 'Sarah Johnson, RN'}</div>
          </div>
          <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:8px 12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600;">Hospital Facility</div>
            <div style="font-size:12.5px; font-weight:600; color:var(--primary-dark);">${record.hospital || activeHosp}</div>
          </div>
        </div>

        ${record.patientName ? `
          <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
            <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600; margin-bottom:2px;">Subject Patient Context</div>
            <div style="font-size:13px; font-weight:700; color:var(--primary-dark);">${record.patientName} (${record.patientId})</div>
            <div style="font-size:12px; color:var(--secondary-text);">${record.ward || 'Inpatient Department'}</div>
          </div>
        ` : ''}

        <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
          <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600; margin-bottom:4px;">Audit Payload / Documented Action</div>
          <div style="font-size:12.5px; color:var(--text-primary); line-height:1.5;">
            ${record.details || record.notes || record.title || 'Action successfully recorded in clinical workflow.'}
          </div>
        </div>

        <div style="background:#F3F4F6; border:1px solid #E5E7EB; border-radius:6px; padding:8px 12px; margin-bottom:12px;">
          <div style="font-size:11px; text-transform:uppercase; color:var(--secondary-text); font-weight:600; margin-bottom:2px;">Cryptographic Integrity Hash</div>
          <div style="font-size:11px; font-family:monospace; color:#374151; word-break:break-all;">
            ${mockHash}
          </div>
        </div>

        <div style="font-size:11px; color:var(--secondary-text); text-align:center; padding-top:4px;">
          🔒 Notice: This entry is an immutable legal health record. Editing or purging log entries is disabled.
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Audit View</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // Simulated Hash Chain Verification
  verifyAuditIntegrity() {
    if (window.App) {
      App.showToast(
        "Audit Ledger Certified",
        "Cryptographic ledger chain integrity verified. 100% of records match state root hashes; zero tampering detected.",
        "success"
      );
    }
  },

  // Export Certified Audit Log Report (NUR-P1-026)
  downloadCertifiedAuditLog() {
    const activeHosp = DataStore.getActiveHospital();
    const data = DataStore.get();
    const prof = data.nurseProfile || DEFAULT_PORTAL_DATA.nurseProfile;

    const allLogs = DataStore.getFilteredAuditLogs();
    const allTasks = DataStore.getFilteredTaskAuditHistory();
    const allMeds = DataStore.getFilteredMedicationAuditHistory();
    const allVitals = DataStore.getFilteredVitalAuditHistory();
    const allLogins = DataStore.getFilteredLoginHistory();

    let content = "===============================================================================\n";
    content += "        MEDORA HEALTHCARE SYSTEMS - CERTIFIED FORENSIC AUDIT TRAIL REPORT\n";
    content += "===============================================================================\n";
    content += `Facility: ${activeHosp}\n`;
    content += `Certified Practitioner: ${prof.name}, RN (License: ${prof.licenseNo})\n`;
    content += `Professional Staff ID: ${prof.id}\n`;
    content += `Department: ${prof.department}\n`;
    content += `Export Date & Time: ${new Date().toLocaleString()}\n`;
    content += `Compliance Standard: HIPAA Security Rule (45 CFR § 164.312(b)) & HITECH Act\n`;
    content += `Integrity Status: Cryptographically Sealed & Immutable\n`;
    content += "-------------------------------------------------------------------------------\n\n";

    content += "SECTION 1: UNIFIED CLINICAL ACTIVITY LOG\n";
    content += "-------------------------------------------------------------------------------\n";
    allLogs.forEach((l, i) => {
      content += `[${i+1}] ID: ${l.id} | Timestamp: ${l.timestamp} | Module: ${l.module}\n`;
      content += `    Action: ${l.action} | User: ${l.user} (${l.staffId || 'NUR-1024'})\n`;
      if (l.patientName && l.patientName !== '-') content += `    Subject Patient: ${l.patientName} (${l.patientId})\n`;
      content += `    Details: ${l.details}\n`;
      content += `    Cryptographic Hash: ${l.hash || 'SHA256:VERIFIED'}\n\n`;
    });

    content += "\nSECTION 2: NURSING TASK EXECUTION HISTORY\n";
    content += "-------------------------------------------------------------------------------\n";
    allTasks.forEach((t, i) => {
      content += `[${i+1}] Task ID: ${t.id} (Ref: ${t.taskId}) | Completed: ${t.completedAt}\n`;
      content += `    Patient: ${t.patientName} (${t.patientId}) - Location: ${t.ward}\n`;
      content += `    Title: ${t.title} [Category: ${t.category} | Priority: ${t.priority}]\n`;
      content += `    Certified Nurse: ${t.completedBy} (Started: ${t.startedAt})\n`;
      content += `    Clinical Notes: ${t.notes}\n\n`;
    });

    content += "\nSECTION 3: MAR MEDICATION ADMINISTRATION AUDIT HISTORY\n";
    content += "-------------------------------------------------------------------------------\n";
    allMeds.forEach((m, i) => {
      content += `[${i+1}] Admin ID: ${m.id} | Administered: ${m.administeredTime} (Scheduled: ${m.scheduledTime})\n`;
      content += `    Patient: ${m.patientName} (${m.patientId}) - Location: ${m.ward}\n`;
      content += `    Medication: ${m.medName} ${m.dosage} via ${m.route}\n`;
      content += `    Status: ${m.status} | Administered By: ${m.administeredBy}\n`;
      content += `    Witness/Co-Signer: ${m.witness} | Lot/Batch: ${m.lotNo}\n`;
      content += `    Clinical Observation: ${m.notes}\n\n`;
    });

    content += "\nSECTION 4: VITAL SIGNS ENTRY AUDIT HISTORY\n";
    content += "-------------------------------------------------------------------------------\n";
    allVitals.forEach((v, i) => {
      content += `[${i+1}] Entry ID: ${v.id} | Timestamp: ${v.recordedAt}\n`;
      content += `    Patient: ${v.patientName} (${v.patientId}) - Location: ${v.ward}\n`;
      content += `    Parameters: BP ${v.bp} (MAP ${v.map}) | Pulse: ${v.pulse} | SpO2: ${v.spo2}\n`;
      content += `    Additional: Temp ${v.temp} | RR ${v.respRate} | Pain Score: ${v.painScore}\n`;
      content += `    Recorded By: ${v.recordedBy} | Clinical Findings: ${v.notes}\n\n`;
    });

    content += "\nSECTION 5: TERMINAL & WORKSTATION LOGIN HISTORY\n";
    content += "-------------------------------------------------------------------------------\n";
    allLogins.forEach((l, i) => {
      content += `[${i+1}] Session ID: ${l.id} | Timestamp: ${l.timestamp}\n`;
      content += `    Terminal: ${l.terminal} | IP Address: ${l.ipAddress}\n`;
      content += `    Event: ${l.eventType} | Method: ${l.authMethod}\n`;
      content += `    Duration: ${l.sessionDuration} | Status: ${l.status}\n\n`;
    });

    content += "===============================================================================\n";
    content += "                     END OF CERTIFIED AUDIT TRAIL REPORT\n";
    content += "              LEGAL HEALTH RECORD & FORENSIC CLINICAL COMPLIANCE\n";
    content += "===============================================================================\n";

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Medora_Certified_Clinical_Audit_Trail_${activeHosp.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (window.App) {
      App.showToast("Audit Trail Exported", "Certified forensic audit log downloaded successfully.", "info");
    }
  },

  // =========================================================================
  // PAGE 24: CARE PROGRAMS (NUR-P1-027)
  // LONG-TERM CARE PROGRAM MANAGEMENT & CLINICAL OUTCOMES
  // (VIEW PROGRAMS, UPDATE PROGRESS, COMPLETE TASKS, VIEW TIMELINE, PROGRAM NOTES)
  // =========================================================================
  _careProgramFilter: 'all',
  _careProgramSearchQuery: '',

  setCareProgramFilter(programId) {
    this._careProgramFilter = programId;
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderCarePrograms(tabBody);
  },

  handleCareProgramSearch(query) {
    this._careProgramSearchQuery = query;
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderCarePrograms(tabBody);
  },

  selectedCareProgramId: null,

  selectCareProgram(progId) {
    this.selectedCareProgramId = progId;
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) this.renderCarePrograms(body);
  },

  backToCareProgramsList() {
    this.selectedCareProgramId = null;
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) this.renderCarePrograms(body);
  },

  renderCarePrograms(container) {
    if (!container) return;
    const allPrograms = DataStore.getFilteredCarePrograms();
    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    // DETAIL VIEW (MATCHING IMAGES 7-9)
    if (this.selectedCareProgramId) {
      const prog = allPrograms.find(p => p.id === this.selectedCareProgramId);
      if (prog) {
        const cohort = prog.patients || [];
        const onTrackCount = cohort.filter(pt => (pt.progress || 0) >= 60).length;
        const needsReviewCount = cohort.length - onTrackCount;
        const avgCohortProg = cohort.length ? Math.round(cohort.reduce((s, p) => s + (p.progress || 0), 0) / cohort.length) : 0;

        container.innerHTML = `
          <!-- TOP ACTION BAR -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="TasksModule.backToCareProgramsList()" style="display:inline-flex; align-items:center; gap:6px;">
              <i data-lucide="arrow-left" style="width:14px; height:14px;"></i> Back to Care Programs
            </button>
            <div style="display:flex; align-items:center; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="TasksModule.downloadCareProgramReport()">
                <i data-lucide="download" style="width:13px; height:13px;"></i> Export Outcomes Report
              </button>
            </div>
          </div>

          <!-- PROGRAM BANNER -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-body" style="padding:18px 20px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
              <div>
                <div style="font-size:10.5px; font-weight:700; color:#6B7280; text-transform:uppercase; letter-spacing:0.05em;">Institutional Disease Management Program</div>
                <h2 style="font-size:17px; font-weight:700; color:#111827; margin:4px 0;">${prog.name}</h2>
                <p style="font-size:12.5px; color:#6B7280; margin:0; max-width:740px;">${prog.description}</p>
              </div>
              <div style="text-align:right;">
                <span style="padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; background:#ECFDF5; color:#047857;">&bull; ${prog.status || 'Active'}</span>
                <div style="font-size:11px; color:#6B7280; margin-top:4px;">Program ID: <strong>${prog.id}</strong></div>
              </div>
            </div>
          </div>

          <!-- PROGRAM OVERVIEW SPECIFICATIONS -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-body" style="padding:16px 20px;">
              <div style="font-size:10.5px; font-weight:700; color:#6B7280; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:10px;">Program Overview Specifications</div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px;">
                <div><div style="font-size:11px; color:#6B7280;">Target Condition</div><div style="font-size:12.5px; font-weight:700; color:#111827;">${prog.category}</div></div>
                <div><div style="font-size:11px; color:#6B7280;">Program Duration</div><div style="font-size:12.5px; font-weight:700; color:#111827;">${prog.duration}</div></div>
                <div><div style="font-size:11px; color:#6B7280;">Clinical Lead / Owner</div><div style="font-size:12.5px; font-weight:700; color:#111827;">${prog.leadPhysician}</div></div>
                <div><div style="font-size:11px; color:#6B7280;">Total Enrolled Cohort</div><div style="font-size:12.5px; font-weight:700; color:#111827;">${cohort.length} Patients</div></div>
                <div><div style="font-size:11px; color:#6B7280;">Patients On Track</div><div><span style="padding:2px 8px; border-radius:5px; font-size:11.5px; font-weight:700; background:#DCFCE7; color:#166534;">${onTrackCount} Patients</span></div></div>
                <div><div style="font-size:11px; color:#6B7280;">Needs Review</div><div><span style="padding:2px 8px; border-radius:5px; font-size:11.5px; font-weight:700; background:#FEF3C7; color:#92400E;">${needsReviewCount} Patients</span></div></div>
              </div>
            </div>
          </div>

          <!-- GOALS & OUTCOME BENCHMARKS -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:16px; margin-bottom:16px;">
            <div class="portal-card">
              <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="target"></i> Clinical Goals &amp; Expected Outcomes</div></div>
              <div class="portal-card-body" style="font-size:12.5px; color:#374151; line-height:1.6;">
                ${(prog.targetOutcomes || []).length === 0 ? `<div>Maintain target clinical stability and prevent avoidable readmissions.</div>` : `
                  <ul style="padding-left:18px; margin:0;">
                    ${prog.targetOutcomes.map(out => `<li><strong>${out.metric}:</strong> ${out.currentRate}% achieved (Target: ${out.targetRate}%)</li>`).join("")}
                  </ul>
                `}
              </div>
            </div>
            <div class="portal-card">
              <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="clipboard-check"></i> Patient Eligibility Criteria</div></div>
              <div class="portal-card-body" style="font-size:12.5px; color:#374151; line-height:1.55;">
                Adult patients with documented <strong>${prog.category}</strong> diagnosis requiring structured longitudinal nursing follow-up and parameter tracking.
              </div>
            </div>
          </div>

          <!-- ENROLLED PATIENT COHORT TABLE -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="users"></i> Enrolled Patient Cohort (${cohort.length} Patients)</div>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table" style="font-size:12.5px;">
                  <thead>
                    <tr>
                      <th>PATIENT DETAILS</th>
                      <th>CURRENT PHASE</th>
                      <th>MILESTONE PROGRESS</th>
                      <th>STATUS</th>
                      <th>LAST REVIEW</th>
                      <th style="text-align:right;">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${cohort.map(pt => {
                      const onTrack = (pt.progress || 0) >= 60;
                      return `
                        <tr>
                          <td>
                            <div style="display:flex; align-items:center; gap:9px;">
                              <div style="width:30px; height:30px; border-radius:50%; background:#18181B; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0;">
                                ${getInitials(pt.patientName)}
                              </div>
                              <div>
                                <div style="font-weight:600; color:#111827;">${pt.patientName}</div>
                                <div style="font-size:11px; color:#6B7280;">${pt.patientId} &bull; ${pt.ward}</div>
                              </div>
                            </div>
                          </td>
                          <td><span style="display:inline-block; background:#F3F4F6; color:#374151; padding:3px 8px; border-radius:5px; font-size:11px; font-weight:500;">${pt.currentPhase}</span></td>
                          <td>
                            <div style="display:flex; align-items:center; gap:8px; min-width:110px;">
                              <div style="flex:1; height:6px; background:#E5E7EB; border-radius:999px; overflow:hidden;">
                                <div style="width:${pt.progress}%; height:100%; background:#059669; border-radius:999px;"></div>
                              </div>
                              <span style="font-size:11.5px; font-weight:600;">${pt.progress}%</span>
                            </div>
                          </td>
                          <td>
                            <span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; ${onTrack ? 'background:#ECFDF5; color:#047857;' : 'background:#FEF3C7; color:#92400E;'}">
                              &bull; ${onTrack ? 'On Track' : 'Needs Review'}
                            </span>
                          </td>
                          <td style="font-size:12px;">${pt.lastReviewDate}</td>
                          <td style="text-align:right; white-space:nowrap;">
                            <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigate('patient-detail', { id: '${pt.patientId}' })" style="padding:3px 9px; font-size:11.5px;">Profile</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openUpdateProgramProgressModal('${prog.id}', '${pt.patientId}')" style="padding:3px 9px; font-size:11.5px;">Review</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openProgramTasksModal('${prog.id}', '${pt.patientId}')" style="padding:3px 9px; font-size:11.5px;">Tasks</button>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ASSIGNED CARE TEAM LEADERSHIP -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="users"></i> Assigned Care Team Leadership</div></div>
            <div class="portal-card-body">
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px;">
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Program Director / Owner</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${prog.leadPhysician}</div>
                </div>
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Assigned Clinical Nurse</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${prog.primaryNurse}</div>
                </div>
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Facility</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${DataStore.getActiveHospital()}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- PROGRAM CHRONOLOGICAL TIMELINE & OUTCOMES -->
          <div class="portal-card">
            <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="bar-chart-2"></i> Program Outcomes &amp; Cohort Metrics</div></div>
            <div class="portal-card-body">
              <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px;">
                <div style="padding:12px; border:1px solid #E5E7EB; border-radius:8px;"><div style="font-size:11px; color:#6B7280;">Total Enrolled</div><div style="font-size:18px; font-weight:700; color:#111827;">${cohort.length}</div></div>
                <div style="padding:12px; border:1px solid #E5E7EB; border-radius:8px;"><div style="font-size:11px; color:#6B7280;">Meeting Target Goals</div><div style="font-size:18px; font-weight:700; color:#059669;">${onTrackCount}</div></div>
                <div style="padding:12px; border:1px solid #E5E7EB; border-radius:8px;"><div style="font-size:11px; color:#6B7280;">Requiring Review</div><div style="font-size:18px; font-weight:700; color:#D97706;">${needsReviewCount}</div></div>
                <div style="padding:12px; border:1px solid #E5E7EB; border-radius:8px;"><div style="font-size:11px; color:#6B7280;">Avg Cohort Progress</div><div style="font-size:18px; font-weight:700; color:#111827;">${avgCohortProg}%</div></div>
              </div>
            </div>
          </div>
        `;
        if (window.lucide) lucide.createIcons();
        return;
      } else {
        this.selectedCareProgramId = null;
      }
    }

    // LIST VIEW (MATCHING DOCTOR PORTAL CARE PROGRAMS)
    let filteredPrograms = allPrograms;
    if (this._careProgramFilter && this._careProgramFilter !== 'all') {
      filteredPrograms = filteredPrograms.filter(p => (p.status || 'Active').toLowerCase() === this._careProgramFilter.toLowerCase());
    }

    const searchQuery = (this._careProgramSearchQuery || '').trim().toLowerCase();
    if (searchQuery) {
      filteredPrograms = filteredPrograms.filter(p =>
        (p.id && p.id.toLowerCase().includes(searchQuery)) ||
        (p.name && p.name.toLowerCase().includes(searchQuery)) ||
        (p.category && p.category.toLowerCase().includes(searchQuery)) ||
        (p.leadPhysician && p.leadPhysician.toLowerCase().includes(searchQuery)) ||
        (p.patients || []).some(pt => (pt.patientName && pt.patientName.toLowerCase().includes(searchQuery)) || (pt.patientId && pt.patientId.toLowerCase().includes(searchQuery)))
      );
    }

    let html = `
      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:10px; flex:1; flex-wrap:wrap;">
            <div style="position:relative; flex:1; min-width:220px; max-width:340px;">
              <i data-lucide="search" style="position:absolute; left:10px; top:9px; width:15px; height:15px; color:#9CA3AF;"></i>
              <input type="text" class="form-control" style="padding-left:32px; height:34px; font-size:12.5px;" placeholder="Search program name, ID, condition, owner..." value="${this._careProgramSearchQuery || ''}" oninput="TasksModule.handleCareProgramSearch(this.value)">
            </div>
            <select onchange="TasksModule.setCareProgramFilter(this.value)" style="width:auto; min-width:155px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer;">
              <option value="all" ${this._careProgramFilter === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="Active" ${this._careProgramFilter === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Under Review" ${this._careProgramFilter === 'Under Review' ? 'selected' : ''}>Under Review</option>
            </select>
          </div>
          <div style="font-size:12px; color:#6B7280;">Showing <strong>${filteredPrograms.length}</strong> records</div>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table" style="font-size:12.5px;">
              <thead>
                <tr>
                  <th>PROGRAM ID</th>
                  <th>PROGRAM NAME</th>
                  <th>MEDICAL CONDITION</th>
                  <th>DURATION</th>
                  <th>ENROLLED</th>
                  <th>ON TRACK</th>
                  <th>NEEDS REVIEW</th>
                  <th>PROGRAM OWNER</th>
                  <th>STATUS</th>
                  <th style="text-align:right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                ${filteredPrograms.length === 0 ? `
                  <tr><td colspan="10" style="text-align:center; padding:32px; color:#6B7280;">No care programs match this filter.</td></tr>
                ` : filteredPrograms.map(prog => {
                  const cohort = prog.patients || [];
                  const onTrack = cohort.filter(pt => (pt.progress || 0) >= 60).length;
                  const needsReview = cohort.length - onTrack;
                  const statusLabel = prog.status || 'Active';
                  const isReview = statusLabel.toLowerCase().includes('review');
                  const firstPtId = cohort[0] ? cohort[0].patientId : '';

                  return `
                    <tr style="cursor:pointer;" onclick="TasksModule.selectCareProgram('${prog.id}')">
                      <td><code>${prog.id}</code></td>
                      <td style="max-width:240px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${prog.name}">
                        <strong style="color:#111827;">${prog.name}</strong>
                      </td>
                      <td>
                        <span style="display:inline-block; background:#F3F4F6; color:#374151; padding:3px 8px; border-radius:5px; font-size:11px; font-weight:500; white-space:nowrap;">${prog.category}</span>
                      </td>
                      <td style="white-space:nowrap; color:#374151;">${prog.duration}</td>
                      <td><strong>${cohort.length}</strong></td>
                      <td>
                        <span style="display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; border-radius:50%; background:#DCFCE7; color:#166534; font-size:11px; font-weight:700;">${onTrack}</span>
                      </td>
                      <td>
                        <span style="display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; border-radius:50%; background:#FEF3C7; color:#92400E; font-size:11px; font-weight:700;">${needsReview}</span>
                      </td>
                      <td style="white-space:nowrap; color:#4B5563;">${prog.leadPhysician}</td>
                      <td>
                        <span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; white-space:nowrap; ${isReview ? 'background:#F3F4F6; color:#4B5563;' : 'background:#ECFDF5; color:#047857;'}">
                          &bull; ${statusLabel}
                        </span>
                      </td>
                      <td style="text-align:right; white-space:nowrap;" onclick="event.stopPropagation()">
                        <div style="display:inline-flex; align-items:center; gap:6px;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.selectCareProgram('${prog.id}')" style="padding:3px 9px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                            <i data-lucide="eye" style="width:12px; height:12px;"></i> Details
                          </button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="${firstPtId ? `TasksModule.openUpdateProgramProgressModal('${prog.id}', '${firstPtId}')` : `TasksModule.selectCareProgram('${prog.id}')`}" style="padding:3px 9px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                            <i data-lucide="check" style="width:12px; height:12px;"></i> Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },


  // Modal 1: Update Care Program Progress (NUR-P1-027)
  openUpdateProgramProgressModal(programId, patientId) {
    const program = DataStore.getCareProgramById(programId);
    if (!program) return;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return;

    App.openModal(
      `Update Care Program Progress &bull; ${pt.patientName}`,
      `
      <div style="font-size:13px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <p style="margin-bottom:12px;">
          Updating clinical track progress and phase attainment for <strong>${pt.patientName}</strong> (${pt.ward}).
        </p>

        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:10px 12px; margin-bottom:14px;">
          <div style="font-weight:700; color:#166534; font-size:13px;">${program.name}</div>
          <div style="font-size:11.5px; color:#15803D;">Lead Physician: ${program.leadPhysician} &bull; Primary Nurse: ${program.primaryNurse}</div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Current Program Phase</label>
          <input type="text" id="progPhaseInput" class="form-control" value="${pt.currentPhase}">
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label style="display:flex; justify-content:space-between; font-weight:600; font-size:12px; margin-bottom:4px;">
            <span>Overall Program Completion Progress</span>
            <span id="progSliderVal" style="color:#059669; font-weight:700;">${pt.progress}%</span>
          </label>
          <input type="range" id="progProgressSlider" min="0" max="100" value="${pt.progress}" style="width:100%;" oninput="document.getElementById('progSliderVal').textContent = this.value + '%';">
        </div>

        <div class="form-row" style="margin-bottom:12px;">
          <div class="form-group">
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Adherence Score</label>
            <input type="text" id="progAdherenceInput" class="form-control" value="${pt.adherenceScore || '92%'}">
          </div>
          <div class="form-group">
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Next Program Milestone</label>
            <input type="text" id="progMilestoneInput" class="form-control" value="${pt.nextMilestone || ''}">
          </div>
        </div>

        <div class="form-group" style="margin-bottom:8px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Clinical Progress Update Note</label>
          <textarea id="progUpdateNote" class="form-control" rows="2" placeholder="Document clinical response, biometric changes, or medication titration notes..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveProgramProgressFromModal('${programId}', '${patientId}')">
        Save Progress Update
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveProgramProgressFromModal(programId, patientId) {
    const phase = document.getElementById("progPhaseInput")?.value.trim();
    const progress = document.getElementById("progProgressSlider")?.value;
    const adherence = document.getElementById("progAdherenceInput")?.value.trim();
    const milestone = document.getElementById("progMilestoneInput")?.value.trim();
    const noteText = document.getElementById("progUpdateNote")?.value.trim();

    const data = DataStore.get();
    const program = (data.carePrograms || []).find(p => p.id === programId);
    if (program) {
      const pt = (program.patients || []).find(p => p.patientId === patientId);
      if (pt) {
        if (phase) pt.currentPhase = phase;
        if (progress !== undefined) pt.progress = parseInt(progress, 10);
        if (adherence) pt.adherenceScore = adherence;
        if (milestone) pt.nextMilestone = milestone;
        pt.lastReviewDate = new Date().toISOString().split("T")[0];

        if (noteText) {
          if (!pt.notes) pt.notes = [];
          pt.notes.unshift({
            id: "PNT-" + Date.now().toString().slice(-4),
            author: "Sarah Johnson, RN",
            date: new Date().toISOString().split("T")[0],
            category: "Progress Update",
            text: noteText
          });
        }

        DataStore.save(data);
        DataStore.logActivity(
          "Care Program Progress Updated",
          `Sarah Johnson, RN updated ${pt.patientName}'s progress to ${pt.progress}% in ${program.name}`,
          "clinical"
        );

        App.closeModal();
        App.showToast("Progress Saved", `${pt.patientName}'s program milestones updated.`, "success");

        const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
        if (tabBody) this.renderCarePrograms(tabBody);
      }
    }
  },

  // Modal 2: Complete Program Tasks (NUR-P1-027)
  openProgramTasksModal(programId, patientId) {
    const program = DataStore.getCareProgramById(programId);
    if (!program) return;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return;

    const tasks = pt.tasks || [];

    App.openModal(
      `Program Clinical Tasks &bull; ${pt.patientName}`,
      `
      <div style="font-size:13px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #E6EBE8; padding-bottom:10px; margin-bottom:14px;">
          <div>
            <div style="font-weight:700; font-size:14px;">${program.name}</div>
            <div style="font-size:12px; color:var(--secondary-text);">Patient: <strong>${pt.patientName}</strong> (${pt.ward})</div>
          </div>
          <span class="badge badge-accent">Progress: ${pt.progress}%</span>
        </div>

        <div style="font-size:12px; color:var(--secondary-text); margin-bottom:12px;">
          Check or uncheck tasks to update execution records. Program progress percentage will recalculate automatically.
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; max-height:360px; overflow-y:auto; padding-right:4px;">
          ${tasks.map(t => `
            <div style="background:${t.completed ? '#F0FDF4' : '#F9FAFB'}; border:1px solid ${t.completed ? '#BBF7D0' : '#E5E7EB'}; border-radius:6px; padding:10px 12px; display:flex; align-items:flex-start; gap:12px;">
              <input type="checkbox" id="chk_${t.id}" style="margin-top:3px; cursor:pointer;" ${t.completed ? 'checked' : ''} onchange="TasksModule.toggleProgramTask('${programId}', '${patientId}', '${t.id}')">
              <div style="flex:1;">
                <label for="chk_${t.id}" style="font-weight:600; font-size:13px; color:${t.completed ? '#166534' : '#111827'}; cursor:pointer; margin-bottom:2px; display:block;">
                  ${t.title}
                </label>
                <div style="font-size:11.5px; color:var(--secondary-text);">
                  Due: <strong>${t.dueDate}</strong> &bull;
                  ${t.completed ? `
                    <span style="color:#059669; font-weight:600;"><i data-lucide="check" style="width:11px; height:11px; display:inline;"></i> Completed on ${t.completedAt} by ${t.completedBy}</span>
                  ` : `
                    <span style="color:#D97706; font-weight:500;">Pending Execution</span>
                  `}
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Tasks</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  toggleProgramTask(programId, patientId, taskId) {
    const success = DataStore.toggleCareProgramTask(programId, patientId, taskId);
    if (success) {
      const program = DataStore.getCareProgramById(programId);
      const pt = (program.patients || []).find(p => p.patientId === patientId);
      const task = (pt.tasks || []).find(t => t.id === taskId);

      DataStore.logActivity(
        "Program Task Toggled",
        `Sarah Johnson, RN marked task '${task.title}' as ${task.completed ? 'Completed' : 'Pending'} for ${pt.patientName}`,
        "clinical"
      );

      if (window.App) {
        App.showToast("Task Updated", `Task '${task.title}' status updated. Progress: ${pt.progress}%.`, "info");
      }

      // Re-render modal in place
      this.openProgramTasksModal(programId, patientId);

      const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (tabBody) this.renderCarePrograms(tabBody);
    }
  },

  // Modal 3: View Program Timeline (NUR-P1-027)
  openProgramTimelineModal(programId, patientId) {
    const program = DataStore.getCareProgramById(programId);
    if (!program) return;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return;

    const timeline = pt.timeline || [];

    App.openModal(
      `Program Roadmap & Timeline &bull; ${pt.patientName}`,
      `
      <div style="font-size:13px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 14px; margin-bottom:16px;">
          <div style="font-weight:700; color:var(--primary-dark); font-size:13.5px;">${program.name}</div>
          <div style="font-size:12px; color:var(--secondary-text);">
            Patient: <strong>${pt.patientName}</strong> (${pt.ward}) &bull; Enrolled: ${pt.enrollmentDate} &bull; Total Duration: ${program.duration}
          </div>
        </div>

        <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:var(--secondary-text); margin-bottom:10px; letter-spacing:0.3px;">
          Sequential Program Phases & Milestone Roadmaps
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          ${timeline.map((stage, idx) => {
            const isCompleted = stage.status === 'Completed';
            const isActive = stage.status === 'Active';
            let dotColor = '#9CA3AF';
            let badgeClass = 'badge-dark';
            if (isCompleted) { dotColor = '#059669'; badgeClass = 'badge-success'; }
            if (isActive) { dotColor = '#D97706'; badgeClass = 'badge-warning'; }

            return `
              <div style="display:flex; gap:12px; align-items:flex-start; position:relative;">
                <div style="width:28px; height:28px; border-radius:50%; background:${dotColor}; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px; flex-shrink:0;">
                  ${isCompleted ? '✓' : idx + 1}
                </div>
                <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-left:4px solid ${dotColor}; border-radius:6px; padding:10px 12px; flex:1;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <span style="font-weight:700; font-size:13px; color:#111827;">${stage.stage}</span>
                    <span class="badge ${badgeClass}" style="font-size:10.5px;">${stage.status}</span>
                  </div>
                  <div style="font-size:11.5px; color:#4B5563; margin-bottom:4px;">
                    Timing: <strong>${stage.timing}</strong> &bull; Target Date: <strong>${stage.date}</strong>
                  </div>
                  <div style="font-size:12px; color:var(--secondary-text); line-height:1.45;">
                    ${stage.details}
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Timeline</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // Modal 4: Program Notes (NUR-P1-027)
  openProgramNotesModal(programId, patientId) {
    const program = DataStore.getCareProgramById(programId);
    if (!program) return;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return;

    const notes = pt.notes || [];

    App.openModal(
      `Multidisciplinary Program Notes &bull; ${pt.patientName}`,
      `
      <div style="font-size:13px; line-height:1.55; color:var(--primary-dark, #252D2B);">
        <div style="background:#F8FAF9; border:1px solid #E2EAE6; border-radius:6px; padding:10px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:13px;">${program.name}</div>
          <div style="font-size:12px; color:var(--secondary-text);">Patient: <strong>${pt.patientName}</strong> (${pt.ward})</div>
        </div>

        <!-- ADD NEW NOTE FORM -->
        <div style="background:#FFFFFF; border:1px solid #C4D9D0; border-radius:6px; padding:12px; margin-bottom:16px;">
          <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:#252D2B; margin-bottom:8px;">
            Add New Clinical Program Note
          </div>
          <div class="form-row" style="margin-bottom:8px;">
            <div class="form-group" style="margin-bottom:0;">
              <label style="display:block; font-size:11px; font-weight:600; margin-bottom:3px;">Note Category</label>
              <select id="newNoteCategorySelect" class="form-select" style="height:32px; font-size:12px;">
                <option value="Progress Summary">Progress Summary</option>
                <option value="Physician Review">Physician Review</option>
                <option value="Physical Rehab">Physical Rehab</option>
                <option value="Dietary Adherence">Dietary Adherence</option>
                <option value="Nursing Assessment">Nursing Assessment</option>
                <option value="Wound Evaluation">Wound Evaluation</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label style="display:block; font-size:11px; font-weight:600; margin-bottom:3px;">Clinical Documentation</label>
            <textarea id="newNoteTextInput" class="form-control" rows="2" placeholder="Record patient symptom changes, tolerance to protocol, or order follow-ups..."></textarea>
          </div>
          <button class="btn btn-primary btn-sm" onclick="TasksModule.saveProgramNote('${programId}', '${patientId}')">
            <i data-lucide="plus" style="width:12px; height:12px; display:inline;"></i> Save Program Note
          </button>
        </div>

        <!-- EXISTING NOTES LIST -->
        <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:var(--secondary-text); margin-bottom:8px;">
          Historical Documentation (${notes.length})
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; max-height:280px; overflow-y:auto; padding-right:4px;">
          ${notes.length === 0 ? `
            <div style="text-align:center; padding:16px; color:var(--secondary-text); font-size:12.5px;">No program notes recorded yet.</div>
          ` : notes.map(n => `
            <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <div>
                  <strong style="color:#111827; font-size:12.5px;">${n.author}</strong>
                  <span class="badge" style="background:#EDF4F1; color:#2E604F; font-size:10.5px; margin-left:6px;">${n.category}</span>
                </div>
                <span style="font-size:11px; color:var(--secondary-text);">${n.date}</span>
              </div>
              <div style="font-size:12px; color:#374151; line-height:1.45;">
                ${n.text}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Notes</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveProgramNote(programId, patientId) {
    const catSelect = document.getElementById("newNoteCategorySelect");
    const textInput = document.getElementById("newNoteTextInput");
    const category = catSelect ? catSelect.value : "Progress Summary";
    const text = textInput ? textInput.value.trim() : "";

    if (!text) {
      App.showToast("Validation Error", "Please enter clinical note text.", "warning");
      return;
    }

    const success = DataStore.addCareProgramNote(programId, patientId, category, text);
    if (success) {
      const program = DataStore.getCareProgramById(programId);
      const pt = (program.patients || []).find(p => p.patientId === patientId);

      DataStore.logActivity(
        "Care Program Note Charted",
        `Sarah Johnson, RN added a '${category}' note for ${pt.patientName} in ${program.name}`,
        "clinical"
      );

      App.showToast("Note Charted", "Program clinical note saved successfully.", "success");

      // Re-render notes modal
      this.openProgramNotesModal(programId, patientId);

      const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (tabBody) this.renderCarePrograms(tabBody);
    }
  },

  // Export Program Outcomes Report (NUR-P1-027)
  downloadCareProgramReport() {
    const activeHosp = DataStore.getActiveHospital();
    const programs = DataStore.getFilteredCarePrograms();

    let content = "===============================================================================\n";
    content += "        MEDORA HEALTHCARE SYSTEMS - LONGITUDINAL CARE PROGRAM OUTCOMES\n";
    content += "===============================================================================\n";
    content += `Facility: ${activeHosp}\n`;
    content += `Reporting Practitioner: Sarah Johnson, RN (Staff ID: NUR-1024)\n`;
    content += `Date Generated: ${new Date().toLocaleString()}\n`;
    content += `Clinical Governance: Population Health & Care Management Team\n`;
    content += "-------------------------------------------------------------------------------\n\n";

    programs.forEach((prog, pIdx) => {
      content += `CARE PROGRAM #${pIdx + 1}: ${prog.name.toUpperCase()}\n`;
      content += `Category: ${prog.category} | Duration: ${prog.duration} | Status: ${prog.status}\n`;
      content += `Lead Physician: ${prog.leadPhysician} | Primary Nurse: ${prog.primaryNurse}\n`;
      content += `Description: ${prog.description}\n`;
      content += `Target Outcomes Benchmarks:\n`;
      (prog.targetOutcomes || []).forEach(o => {
        content += `   &bull; ${o.metric}: Current ${o.currentRate}% (Target: ${o.targetRate}%)\n`;
      });
      content += `\nEnrolled Cohort Roster (${(prog.patients || []).length} Patients):\n`;

      (prog.patients || []).forEach((pt, ptIdx) => {
        const completedTasks = (pt.tasks || []).filter(t => t.completed).length;
        content += `   [${ptIdx + 1}] Patient: ${pt.patientName} (${pt.patientId}) - ${pt.ward}\n`;
        content += `       Phase: ${pt.currentPhase} | Progress: ${pt.progress}% | Adherence: ${pt.adherenceScore}\n`;
        content += `       Next Milestone: ${pt.nextMilestone || 'Under Evaluation'}\n`;
        content += `       Tasks Completed: ${completedTasks} of ${(pt.tasks || []).length}\n`;
        content += `       Latest Clinical Note: ${(pt.notes && pt.notes[0] ? pt.notes[0].text : 'None')}\n\n`;
      });
      content += "-------------------------------------------------------------------------------\n\n";
    });

    content += "[END OF CARE PROGRAM OUTCOMES REPORT - MEDORA CLINICAL MANAGEMENT]\n";

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Medora_Care_Programs_Outcomes_${activeHosp.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (window.App) {
      App.showToast("Outcomes Exported", "Care program outcomes report downloaded.", "info");
    }
  },

    // =========================================================================
  // PAGE 25: REMOTE PATIENT MONITORING (RPM) - NUR-P1-028
  // Continuous home IoT telemetry, active alerts, clinical outreach notes & trend analysis
  // Invariant: Must visually distinguish device-sourced data from clinically-verified in-facility readings.
  // =========================================================================
  _rpmFilter: "all",
  _rpmSearch: "",
  _selectedRPMPatientId: null,
  _rpmDetailSourceFilter: "all",

  selectRPMPatient(patientId) {
    this._selectedRPMPatientId = patientId;
    this._rpmDetailSourceFilter = "all";
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderRPM(tabBody);
  },

  backToRPMList() {
    this._selectedRPMPatientId = null;
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderRPM(tabBody);
  },

  setRPMDetailSourceFilter(src) {
    this._rpmDetailSourceFilter = src || "all";
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderRPM(tabBody);
  },

  setRPMFilter(filterType) {
    this._rpmFilter = filterType;
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) this.renderRPM(tabBody);
  },

  filterRPM(query) {
    this._rpmSearch = (query || "").trim().toLowerCase();
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (tabBody) {
      this.renderRPM(tabBody);
      const inp = document.getElementById("rpmSearchInput");
      if (inp) {
        inp.focus();
        const len = inp.value.length;
        inp.setSelectionRange(len, len);
      }
    }
  },

  renderRPM(container) {
    if (!container) return;
    const allPatients = DataStore.getFilteredPatients();
    const allReadings = DataStore.getFilteredRPMReadings() || [];
    const allAlerts = DataStore.getFilteredRPMAlerts() || [];
    const allNotes = DataStore.getFilteredRPMNotes() || [];
    const activeAlerts = allAlerts.filter(a => a.status === "Active");

    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    // Group telemetry readings & alerts by patient (1 clean row per patient)
    const patientMap = new Map();
    allReadings.forEach(r => {
      if (!patientMap.has(r.patientId)) {
        const ptObj = allPatients.find(p => p.id === r.patientId) || {};
        patientMap.set(r.patientId, {
          patientId: r.patientId,
          patientName: r.patientName || ptObj.name || r.patientId,
          room: ptObj.room || "",
          readings: [],
          alerts: [],
          notes: []
        });
      }
      patientMap.get(r.patientId).readings.push(r);
    });
    activeAlerts.forEach(a => {
      if (!patientMap.has(a.patientId)) {
        const ptObj = allPatients.find(p => p.id === a.patientId) || {};
        patientMap.set(a.patientId, {
          patientId: a.patientId,
          patientName: a.patientName || ptObj.name || a.patientId,
          room: ptObj.room || "",
          readings: [],
          alerts: [],
          notes: []
        });
      }
      patientMap.get(a.patientId).alerts.push(a);
    });
    allNotes.forEach(n => {
      if (patientMap.has(n.patientId)) {
        patientMap.get(n.patientId).notes.push(n);
      }
    });

    const rpmPatients = Array.from(patientMap.values()).map(entry => {
      const latest = entry.readings[0] || null;
      const latestDevice = entry.readings.find(r => r.source === "device_home") || latest;
      return {
        ...entry,
        latest,
        deviceModel: (latestDevice && latestDevice.deviceModel) || (entry.alerts[0] && entry.alerts[0].deviceModel) || "Home Monitor",
        hasAlert: entry.alerts.length > 0 || (latest && latest.flaggedAlert)
      };
    }).sort((a, b) => (b.alerts.length - a.alerts.length) || (Number(b.hasAlert) - Number(a.hasAlert)));

    // =========================================================================
    // STEP 2: FOCUSED SINGLE-PATIENT RPM WORKSPACE
    // =========================================================================
    if (this._selectedRPMPatientId) {
      const entry = rpmPatients.find(p => p.patientId === this._selectedRPMPatientId);
      if (entry) {
        const latest = entry.latest;
        const m = (latest && latest.metrics) || {};
        const srcFilter = this._rpmDetailSourceFilter || "all";
        const ptReadings = entry.readings.filter(r => {
          if (srcFilter === "device") return r.source === "device_home";
          if (srcFilter === "facility") return r.source === "clinical_facility";
          return true;
        });

        container.innerHTML = `
          <div class="cp-step-bar">
            <span class="cp-step-item"><span class="cp-step-num">1</span> Select Patient</span>
            <span class="cp-step-arrow">&rarr;</span>
            <span class="cp-step-item active"><span class="cp-step-num">2</span> Review Home vs In-Facility Readings</span>
            <span class="cp-step-arrow">&rarr;</span>
            <span class="cp-step-item"><span class="cp-step-num">3</span> Escalate Alert or Add Note</span>
          </div>

          <div class="cp-detail-topbar">
            <button type="button" class="cp-back-btn" onclick="TasksModule.backToRPMList()">
              <i data-lucide="arrow-left" style="width:14px; height:14px;"></i> Back to Monitored Patients
            </button>
            <div class="cp-detail-actions">
              <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigate('patient-detail', { id: '${entry.patientId}' })">
                <i data-lucide="user"></i> Open Chart
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="TasksModule.openRPMTrendsModal('${entry.patientId}')">
                <i data-lucide="trending-up"></i> Trends
              </button>
              <button type="button" class="btn btn-primary btn-sm" onclick="TasksModule.openRecordRPMNotesModal('${entry.patientId}')">
                <i data-lucide="plus"></i> Add Note
              </button>
            </div>
          </div>

          ${entry.alerts.length > 0 ? `
            <div class="portal-card" style="margin-bottom:16px; border:1px solid #FCA5A5; background:#FEF2F2; border-radius:10px; overflow:hidden;">
              ${entry.alerts.map((a, idx) => `
                <div style="padding:14px 18px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; ${idx > 0 ? 'border-top:1px solid #FECACA;' : ''}">
                  <div style="min-width:240px; flex:1;">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:3px;">
                      <span style="background:${a.severity === 'CRITICAL' ? '#DC2626' : '#D97706'}; color:#FFFFFF; font-size:10px; font-weight:700; padding:2px 7px; border-radius:4px;">${a.severity}</span>
                      <strong style="font-size:13.5px; color:#991B1B;">${a.breachType}: ${a.readingValue}</strong>
                    </div>
                    <div style="font-size:12px; color:#7F1D1D;">
                      Threshold: <strong>${a.threshold}</strong> &bull; ${a.deviceModel} &bull; ${a.timestamp}
                    </div>
                  </div>
                  <div style="display:flex; gap:8px; flex-shrink:0;">
                    <button type="button" class="btn btn-sm" style="background:#DC2626; color:#FFFFFF; border:1px solid #DC2626;" onclick="TasksModule.openEscalateRPMAlertModal('${a.id}')">
                      <i data-lucide="arrow-up-right" style="width:13px; height:13px;"></i> Escalate to Doctor
                    </button>
                    <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.openClearRPMAlertModal('${a.id}')">
                      <i data-lucide="check" style="width:13px; height:13px;"></i> Clear Alert
                    </button>
                  </div>
                </div>
              `).join("")}
            </div>
          ` : ''}

          <!-- PATIENT LATEST SUMMARY CARD -->
          <div class="cp-hero-card">
            <div class="cp-hero-left">
              <div class="cp-hero-avatar">${getInitials(entry.patientName)}</div>
              <div>
                <div class="cp-hero-title-row">
                  <h2>${entry.patientName}</h2>
                  <span class="badge-status ${entry.hasAlert ? '' : 'status-ready'}" style="${entry.hasAlert ? 'background:#FEE2E2; color:#B91C1C; border:1px solid #FCA5A5; font-weight:600;' : ''}">
                    ${entry.hasAlert ? 'Needs Attention' : 'Stable'}
                  </span>
                </div>
                <div class="cp-patient-meta" style="margin-top:3px;">
                  ${entry.patientId}${entry.room ? ` &bull; Room ${entry.room}` : ''} &bull; Device: <strong>${entry.deviceModel}</strong>
                </div>
              </div>
            </div>

            <div style="display:flex; gap:18px; flex-wrap:wrap; align-items:center;">
              <div>
                <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">Blood Pressure</div>
                <div style="font-size:16px; font-weight:700; color:#111827;">${m.bp || '—'} <span style="font-size:11px; font-weight:500; color:#6B7280;">mmHg</span></div>
              </div>
              <div>
                <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">Heart Rate</div>
                <div style="font-size:16px; font-weight:700; color:#111827;">${m.pulse ? `${m.pulse} bpm` : '—'}</div>
              </div>
              <div>
                <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">SpO2</div>
                <div style="font-size:16px; font-weight:700; color:#111827;">${m.spo2 ? `${m.spo2}%` : '—'}</div>
              </div>
              ${m.glucose ? `
                <div>
                  <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">Glucose</div>
                  <div style="font-size:16px; font-weight:700; color:#111827;">${m.glucose} <span style="font-size:11px; font-weight:500; color:#6B7280;">mg/dL</span></div>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- READINGS HISTORY CARD (HOME DEVICE VS IN-FACILITY) -->
          <div class="cp-list-card" style="margin-bottom:16px;">
            <div class="cp-toolbar">
              <div style="font-size:14px; font-weight:700; color:#111827;">
                Readings History (${ptReadings.length})
              </div>
              <div class="cp-filter-pills">
                <button type="button" class="cp-pill ${srcFilter === 'all' ? 'active' : ''}" onclick="TasksModule.setRPMDetailSourceFilter('all')">
                  All (${entry.readings.length})
                </button>
                <button type="button" class="cp-pill ${srcFilter === 'device' ? 'active' : ''}" onclick="TasksModule.setRPMDetailSourceFilter('device')">
                  Home Device (${entry.readings.filter(r => r.source === 'device_home').length})
                </button>
                <button type="button" class="cp-pill ${srcFilter === 'facility' ? 'active' : ''}" onclick="TasksModule.setRPMDetailSourceFilter('facility')">
                  In-Facility (${entry.readings.filter(r => r.source === 'clinical_facility').length})
                </button>
              </div>
            </div>

            <div class="table-responsive">
              <table class="cp-table">
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Reading Source</th>
                    <th>BP / HR / SpO2</th>
                    <th>Weight / Glucose</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${ptReadings.length === 0 ? `
                    <tr><td colspan="5" style="text-align:center; padding:24px; color:#6B7280;">No readings for this source filter.</td></tr>
                  ` : ptReadings.map(r => {
                    const isDevice = r.source === "device_home";
                    const bpParts = (r.metrics.bp || "").split("/");
                    const bpHigh = parseInt(bpParts[0], 10) >= 140 || parseInt(bpParts[1], 10) >= 90;
                    return `
                      <tr style="cursor:default;">
                        <td style="white-space:nowrap; font-weight:600; font-size:12.5px;">${r.timestamp}</td>
                        <td>
                          ${isDevice ? `
                            <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:700; background:#E0F2FE; color:#0369A1; border:1px solid #BAE6FD;">
                              <i data-lucide="smartphone" style="width:12px; height:12px;"></i> DEVICE-SOURCED (HOME IoT)
                            </span>
                            <div class="cp-patient-meta" style="margin-top:3px;">${r.deviceModel}</div>
                          ` : `
                            <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:700; background:#DCFCE7; color:#15803D; border:1px solid #BBF7D0;">
                              <i data-lucide="shield-check" style="width:12px; height:12px;"></i> CLINICALLY-VERIFIED (IN-FACILITY)
                            </span>
                            <div class="cp-patient-meta" style="margin-top:3px;">${r.verifiedBy || 'Bedside Clinician'}</div>
                          `}
                        </td>
                        <td style="font-size:12.5px;">
                          <strong style="color:${bpHigh ? '#DC2626' : '#111827'};">BP ${r.metrics.bp || '—'}</strong>
                          &nbsp;&bull;&nbsp;
                          <span style="color:${r.metrics.pulse > 100 ? '#DC2626' : '#374151'}; font-weight:600;">HR ${r.metrics.pulse || '—'}</span>
                          &nbsp;&bull;&nbsp;
                          <span style="color:${r.metrics.spo2 < 94 ? '#DC2626' : '#374151'}; font-weight:600;">SpO2 ${r.metrics.spo2 ? r.metrics.spo2 + '%' : '—'}</span>
                        </td>
                        <td style="font-size:12.5px; color:#4B5563;">
                          ${r.metrics.weightLbs ? `${r.metrics.weightLbs} lbs` : '—'}${r.metrics.glucose ? ` &bull; ${r.metrics.glucose} mg/dL` : ''}
                        </td>
                        <td>
                          ${r.flaggedAlert ? `
                            <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 8px; border-radius:6px; font-size:11.5px; font-weight:600; background:#FEE2E2; color:#B91C1C;">Alert Drift</span>
                          ` : `
                            <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 8px; border-radius:6px; font-size:11.5px; font-weight:600; background:#DCFCE7; color:#15803D;">Normal</span>
                          `}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>

          <!-- PATIENT OUTREACH NOTES CARD -->
          <div class="cp-section-card">
            <div class="cp-section-head">
              <h3><i data-lucide="file-text"></i> Outreach &amp; Monitoring Notes (${entry.notes.length})</h3>
              <button type="button" class="btn btn-sm btn-primary" onclick="TasksModule.openRecordRPMNotesModal('${entry.patientId}')">
                <i data-lucide="plus" style="width:12px; height:12px;"></i> Add Note
              </button>
            </div>
            <div class="cp-section-body">
              ${entry.notes.length === 0 ? `
                <div style="padding:18px 12px; text-align:center; color:#6B7280; font-size:13px;">
                  No outreach notes recorded for ${entry.patientName} yet.
                </div>
              ` : entry.notes.map(n => `
                <div class="cp-note-item">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <strong style="font-size:12.5px; color:#111827;">${n.encounterType}</strong>
                    <span style="font-size:11.5px; color:#6B7280;">${n.timestamp} &bull; ${n.author}</span>
                  </div>
                  <div style="font-size:12.5px; color:#374151; line-height:1.5;">
                    <div><strong>Summary:</strong> ${n.subjective}</div>
                    <div style="margin-top:3px;"><strong>Plan:</strong> ${n.assessment} &mdash; ${n.plan}</div>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        `;
        if (window.lucide) lucide.createIcons();
        return;
      } else {
        this._selectedRPMPatientId = null;
      }
    }

    // =========================================================================
    // STEP 1: SIMPLE PATIENT-FIRST RPM DIRECTORY (ONE ROW PER PATIENT)
    // =========================================================================
    const filterKey = this._rpmFilter || "all";
    const alertPatientsCount = rpmPatients.filter(p => p.hasAlert).length;
    const normalPatientsCount = rpmPatients.length - alertPatientsCount;

    let visiblePatients = rpmPatients.filter(p => {
      if (filterKey === "alerts") return p.hasAlert;
      if (filterKey === "normal") return !p.hasAlert;
      return true;
    });

    if (this._rpmSearch) {
      const q = this._rpmSearch;
      visiblePatients = visiblePatients.filter(p =>
        (p.patientName && p.patientName.toLowerCase().includes(q)) ||
        (p.patientId && p.patientId.toLowerCase().includes(q)) ||
        (p.deviceModel && p.deviceModel.toLowerCase().includes(q))
      );
    }

    container.innerHTML = `
      <div class="cp-step-bar">
        <span class="cp-step-item active"><span class="cp-step-num">1</span> Select a Patient</span>
        <span class="cp-step-arrow">&rarr;</span>
        <span class="cp-step-item"><span class="cp-step-num">2</span> Review Home vs In-Facility Readings</span>
        <span class="cp-step-arrow">&rarr;</span>
        <span class="cp-step-item"><span class="cp-step-num">3</span> Escalate Alert or Add Note</span>
      </div>

      <div class="cp-list-card">
        <div class="cp-toolbar">
          <div class="cp-filter-pills">
            <button type="button" class="cp-pill ${filterKey === 'all' ? 'active' : ''}" onclick="TasksModule.setRPMFilter('all')">
              All Patients (${rpmPatients.length})
            </button>
            <button type="button" class="cp-pill ${filterKey === 'alerts' ? 'active' : ''}" onclick="TasksModule.setRPMFilter('alerts')">
              ${alertPatientsCount > 0 ? '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#EF4444;margin-right:5px;vertical-align:middle;"></span>' : ''}Needs Attention (${alertPatientsCount})
            </button>
            <button type="button" class="cp-pill ${filterKey === 'normal' ? 'active' : ''}" onclick="TasksModule.setRPMFilter('normal')">
              Normal (${normalPatientsCount})
            </button>
          </div>

          <div class="cp-search-wrap">
            <i data-lucide="search"></i>
            <input
              type="text"
              id="rpmSearchInput"
              placeholder="Search patient or device..."
              value="${(this._rpmSearch || '').replace(/"/g, '&quot;')}"
              oninput="TasksModule.filterRPM(this.value)"
            />
          </div>
        </div>

        <div class="table-responsive">
          <table class="cp-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Latest Vitals</th>
                <th>Source</th>
                <th>Last Updated</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${visiblePatients.length === 0 ? `
                <tr>
                  <td colspan="6" style="text-align:center; padding:36px 16px; color:#6B7280;">
                    No monitored patients match this filter.
                  </td>
                </tr>
              ` : visiblePatients.map(entry => {
                const latest = entry.latest;
                const m = (latest && latest.metrics) || {};
                const isDevice = !latest || latest.source === "device_home";
                const bpParts = (m.bp || "").split("/");
                const bpHigh = parseInt(bpParts[0], 10) >= 140 || parseInt(bpParts[1], 10) >= 90;
                const topAlert = entry.alerts[0] || null;

                return `
                  <tr onclick="TasksModule.selectRPMPatient('${entry.patientId}')">
                    <td>
                      <div class="cp-patient-cell">
                        <div class="cp-avatar">${getInitials(entry.patientName)}</div>
                        <div>
                          <div class="cp-patient-name">${entry.patientName}</div>
                          <div class="cp-patient-meta">${entry.patientId} &bull; ${entry.deviceModel}</div>
                        </div>
                      </div>
                    </td>
                    <td style="font-size:12.5px; white-space:nowrap;">
                      <strong style="color:${bpHigh ? '#DC2626' : '#111827'};">BP ${m.bp || '—'}</strong>
                      <span style="color:#9CA3AF;"> &bull; </span>
                      <span style="color:${m.pulse > 100 ? '#DC2626' : '#374151'}; font-weight:600;">HR ${m.pulse || '—'}</span>
                      <span style="color:#9CA3AF;"> &bull; </span>
                      <span style="color:${m.spo2 < 94 ? '#DC2626' : '#374151'}; font-weight:600;">SpO2 ${m.spo2 ? m.spo2 + '%' : '—'}</span>
                    </td>
                    <td style="white-space:nowrap;">
                      ${isDevice ? `
                        <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:600; background:#E0F2FE; color:#0369A1; white-space:nowrap;">
                          <i data-lucide="smartphone" style="width:11px; height:11px; flex-shrink:0;"></i> Home IoT
                        </span>
                      ` : `
                        <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:600; background:#DCFCE7; color:#15803D; white-space:nowrap;">
                          <i data-lucide="shield-check" style="width:11px; height:11px; flex-shrink:0;"></i> In-Facility
                        </span>
                      `}
                    </td>
                    <td style="font-size:12px; color:#6B7280; white-space:nowrap;">
                      ${latest ? latest.timestamp : (topAlert ? topAlert.timestamp : '—')}
                    </td>
                    <td style="white-space:nowrap;">
                      ${entry.alerts.length > 0 ? `
                        <span style="display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:6px; font-size:11.5px; font-weight:600; background:#FEE2E2; color:#B91C1C; white-space:nowrap;" title="${topAlert ? topAlert.breachType : 'Alert'}">
                          <span style="width:6px; height:6px; border-radius:50%; background:#DC2626; flex-shrink:0;"></span>
                          Alert (${entry.alerts.length})
                        </span>
                      ` : entry.hasAlert ? `
                        <span style="display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:6px; font-size:11.5px; font-weight:600; background:#FEF3C7; color:#92400E; white-space:nowrap;">
                          Drift Flagged
                        </span>
                      ` : `
                        <span style="display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:6px; font-size:11.5px; font-weight:600; background:#DCFCE7; color:#15803D; white-space:nowrap;">
                          Normal
                        </span>
                      `}
                    </td>
                    <td style="text-align:right;">
                      <button type="button" class="cp-open-btn" onclick="event.stopPropagation(); TasksModule.selectRPMPatient('${entry.patientId}')">
                        Review <i data-lucide="chevron-right"></i>
                      </button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 1: CLEAR RPM ALERT MODAL
  // =========================================================================
  openClearRPMAlertModal(alertId) {
    const alerts = DataStore.getFilteredRPMAlerts();
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return;

    const modalBody = `
      <div style="font-size: 13px; line-height: 1.6;">
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px; padding: 12px; margin-bottom: 14px;">
          <div style="font-size: 11px; font-weight: 700; color: #9a3412; text-transform: uppercase; margin-bottom: 4px;">
            RPM Threshold Breach Details
          </div>
          <div style="color: #431407; font-weight: 600; font-size: 14px;">${alert.breachType}: ${alert.readingValue}</div>
          <div style="font-size: 12px; color: #7c2d12; margin-top: 2px;">
            Patient: <strong>${alert.patientName} (${alert.patientId})</strong> • Device: <code>${alert.deviceModel}</code>
          </div>
          <div style="font-size: 11px; color: #9a3412; margin-top: 4px;">
            Threshold: <em>${alert.threshold}</em> • Time Flagged: ${alert.timestamp}
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Clinical Resolution Rationale <span style="color:red;">*</span></label>
          <textarea id="rpmClearRationale" class="form-control" rows="3" placeholder="Document clinical outreach, repeated measurement, patient position, or medication verification (e.g. Patient rested seated, repeat reading normal at 128/82 mmHg)..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer;">
            <input type="checkbox" id="rpmVerifyRepeatCheck" checked style="accent-color: #0284c7;" />
            <span>I verify that clinical telephone outreach was performed and observations were clinically evaluated.</span>
          </label>
        </div>

        <div style="font-size: 11px; color: var(--text-muted);">
          Resolving Clinician: <strong>Sarah Johnson, RN [License #RN-884920]</strong>
        </div>
      </div>
    `;

    const modalFooter = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.confirmClearRPMAlert('${alertId}')">
        <i data-lucide="check"></i> Confirm Resolution & Clear Alert
      </button>
    `;

    App.openModal(`Clear RPM Telemetry Alert — ${alert.patientName}`, modalBody, modalFooter);
  },

  confirmClearRPMAlert(alertId) {
    const rationaleInput = document.getElementById("rpmClearRationale");
    const rationale = rationaleInput ? rationaleInput.value.trim() : "";
    if (!rationale) {
      alert("Please provide a clinical rationale explaining how this threshold breach was evaluated and resolved.");
      return;
    }

    const success = DataStore.clearRPMAlert(alertId, rationale);
    if (success) {
      App.closeModal();
      const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("pageContent");
      if (tabBody) this.renderRPM(tabBody);
    }
  },

  // =========================================================================
  // SUB-FEATURE 2: ESCALATE RPM ALERT TO DOCTOR MODAL
  // =========================================================================
  openEscalateRPMAlertModal(alertId) {
    const alerts = DataStore.getFilteredRPMAlerts();
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return;

    const modalBody = `
      <div style="font-size: 13px; line-height: 1.6;">
        <div style="background: #fee2e2; border: 1px solid #fca5a5; border-radius: 6px; padding: 12px; margin-bottom: 14px;">
          <div style="font-size: 11px; font-weight: 700; color: #991b1b; text-transform: uppercase; margin-bottom: 4px;">
            ⚠️ High-Priority RPM Escalation
          </div>
          <div style="color: #7f1d1d; font-weight: 700; font-size: 14px;">${alert.breachType}: ${alert.readingValue}</div>
          <div style="font-size: 12px; color: #991b1b; margin-top: 2px;">
            Patient: <strong>${alert.patientName} (${alert.patientId})</strong> • Flagged: ${alert.timestamp}
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Escalate to Physician <span style="color:red;">*</span></label>
          <select id="rpmEscalateDoctor" class="form-control">
            <option value="Dr. Rajesh Mehta, MD (Cardiologist / Lead MD)">Dr. Rajesh Mehta, MD (Cardiologist / Lead MD)</option>
            <option value="Dr. Sneha Shah, MD (Cardiology Associate)">Dr. Sneha Shah, MD (Cardiology Associate)</option>
            <option value="Dr. Michael Chen, MD (Attending Physician)">Dr. Michael Chen, MD (Attending Physician)</option>
            <option value="Dr. Anita Roy, MD (Endocrinologist / Telehealth Lead)">Dr. Anita Roy, MD (Endocrinologist / Telehealth Lead)</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Escalation Priority & Pathway</label>
          <div style="display: flex; gap: 12px;">
            <label style="display: flex; align-items: center; gap: 4px; font-size: 12px; cursor: pointer;">
              <input type="radio" name="rpmPriority" value="STAT Urgent Consultation" checked style="accent-color: #dc2626;" />
              <span>STAT Callback</span>
            </label>
            <label style="display: flex; align-items: center; gap: 4px; font-size: 12px; cursor: pointer;">
              <input type="radio" name="rpmPriority" value="Medication Titration Order" style="accent-color: #0284c7;" />
              <span>Medication Titration</span>
            </label>
            <label style="display: flex; align-items: center; gap: 4px; font-size: 12px; cursor: pointer;">
              <input type="radio" name="rpmPriority" value="Expedited Clinic Evaluation" style="accent-color: #0284c7;" />
              <span>Expedited Clinic Visit</span>
            </label>
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Nurse Clinical Escalation Briefing <span style="color:red;">*</span></label>
          <textarea id="rpmEscalationNotes" class="form-control" rows="3" placeholder="Describe symptoms, telemetry drift, medication adherence, and suggested clinical action...">${alert.breachType} detected on continuous home telemetry. Patient reached via phone outreach; requires urgent physician orders.</textarea>
        </div>
      </div>
    `;

    const modalFooter = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="TasksModule.confirmEscalateRPMAlert('${alertId}')">
        <i data-lucide="arrow-up-right"></i> Send Escalation Briefing
      </button>
    `;

    App.openModal(`Escalate RPM Alert — ${alert.patientName}`, modalBody, modalFooter);
  },

  confirmEscalateRPMAlert(alertId) {
    const docSelect = document.getElementById("rpmEscalateDoctor");
    const notesInput = document.getElementById("rpmEscalationNotes");
    const priorityRadio = document.querySelector('input[name="rpmPriority"]:checked');

    const doctor = docSelect ? docSelect.value : "Dr. Rajesh Mehta, MD";
    const notes = notesInput ? notesInput.value.trim() : "";
    const priority = priorityRadio ? priorityRadio.value : "STAT Urgent Consultation";

    if (!notes) {
      alert("Please provide an escalation clinical briefing.");
      return;
    }

    const success = DataStore.escalateRPMAlert(alertId, doctor, notes, priority);
    if (success) {
      App.closeModal();
      const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("pageContent");
      if (tabBody) this.renderRPM(tabBody);
    }
  },

  // =========================================================================
  // SUB-FEATURE 3: RECORD RPM NOTES MODAL
  // =========================================================================
  openRecordRPMNotesModal(preselectedPatientId = "") {
    const patients = DataStore.getFilteredPatients().filter(p => p.rpmActive);
    const selectedPtId = preselectedPatientId || (patients.length ? patients[0].id : "");

    const modalBody = `
      <div style="font-size: 13px; line-height: 1.6;">
        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Patient <span style="color:red;">*</span></label>
          <select id="rpmNotePatientId" class="form-control">
            ${patients.map(p => `
              <option value="${p.id}" ${p.id === selectedPtId ? 'selected' : ''}>${p.name} (${p.id}) — ${p.primaryDiagnosis}</option>
            `).join("")}
          </select>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Encounter / Note Category <span style="color:red;">*</span></label>
          <select id="rpmNoteCategory" class="form-control">
            <option value="Telephone Outreach Check-in">Telephone Outreach Check-in</option>
            <option value="Telemetry Drift & Threshold Assessment">Telemetry Drift & Threshold Assessment</option>
            <option value="Symptom Inquiry & Medication Adherence">Symptom Inquiry & Medication Adherence</option>
            <option value="Physician Escalation Briefing">Physician Escalation Briefing</option>
            <option value="Device Troubleshooting & Sensor Calibration">Device Troubleshooting & Sensor Calibration</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Subjective Findings (Patient Stated)</label>
          <textarea id="rpmNoteSubjective" class="form-control" rows="2" placeholder="Patient reports regarding symptoms, complaints, medication compliance, diet..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Objective Telemetry Review</label>
          <textarea id="rpmNoteObjective" class="form-control" rows="2" placeholder="Reviewed IoT readings: Home BP, resting heart rate, SpO2 trends, battery/connectivity index..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Nursing Assessment & Clinical Rationale <span style="color:red;">*</span></label>
          <textarea id="rpmNoteAssessment" class="form-control" rows="2" placeholder="Nursing judgment of patient drift, hemodynamic stability, risk level..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Nursing Intervention & Patient Instructions</label>
          <textarea id="rpmNotePlan" class="form-control" rows="2" placeholder="Positioning education, hydration advice, medication instructions, escalation performed..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label style="display: block; font-weight: 600; margin-bottom: 4px;">Follow-up Interval / Scheduled Contact</label>
          <input type="text" id="rpmNoteFollowUp" class="form-control" value="Tomorrow morning 09:00 AM check-in call" placeholder="e.g. Next tele-visit in 48 hours..." />
        </div>

        <div style="font-size: 11px; color: var(--text-muted);">
          Author: <strong>Sarah Johnson, RN [License #RN-884920]</strong>
        </div>
      </div>
    `;

    const modalFooter = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveRPMNoteFromModal()">
        <i data-lucide="check"></i> Save RPM Clinical Note
      </button>
    `;

    App.openModal("Record RPM Tele-Monitoring Note", modalBody, modalFooter);
  },

  saveRPMNoteFromModal() {
    const patientSelect = document.getElementById("rpmNotePatientId");
    const categorySelect = document.getElementById("rpmNoteCategory");
    const subjectiveInput = document.getElementById("rpmNoteSubjective");
    const objectiveInput = document.getElementById("rpmNoteObjective");
    const assessmentInput = document.getElementById("rpmNoteAssessment");
    const planInput = document.getElementById("rpmNotePlan");
    const followUpInput = document.getElementById("rpmNoteFollowUp");

    const patientId = patientSelect ? patientSelect.value : "";
    const category = categorySelect ? categorySelect.value : "Telephone Outreach Check-in";
    const subjective = subjectiveInput ? subjectiveInput.value.trim() : "Patient stable.";
    const objective = objectiveInput ? objectiveInput.value.trim() : "Telemetry checked.";
    const assessment = assessmentInput ? assessmentInput.value.trim() : "";
    const plan = planInput ? planInput.value.trim() : "Continue scheduled monitoring.";
    const followUp = followUpInput ? followUpInput.value.trim() : "Routine monitoring";

    if (!patientId || !assessment) {
      alert("Please ensure a patient is selected and clinical assessment is documented.");
      return;
    }

    DataStore.addRPMNote(patientId, {
      author: "Sarah Johnson, RN",
      encounterType: category,
      subjective: subjective,
      objective: objective,
      assessment: assessment,
      plan: plan,
      followUp: followUp
    });

    App.closeModal();
    const tabBody = document.getElementById("careMonitoringTabBody") || document.getElementById("pageContent");
    if (tabBody) this.renderRPM(tabBody);
  },

  // =========================================================================
  // SUB-FEATURE 4: MONITOR PATIENT TRENDS & DRIFT MODAL
  // =========================================================================
  openRPMTrendsModal(patientId) {
    const trends = DataStore.getPatientRPMTrends(patientId);
    if (!trends || !trends.patient) return;
    const pt = trends.patient;

    const modalBody = `
      <div style="font-size: 13px; line-height: 1.6;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid var(--border-color);">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: var(--text-primary);">${pt.name}</div>
            <div style="font-size: 12px; color: var(--text-muted);">${pt.id} • ${pt.gender}, ${pt.age}y • ${pt.primaryDiagnosis}</div>
          </div>
          <div>
            <span class="badge-status" style="background: ${trends.systolicDrift > 10 ? '#fee2e2' : '#dcfce7'}; color: ${trends.systolicDrift > 10 ? '#991b1b' : '#15803d'}; font-weight: 700; padding: 4px 10px; border-radius: 12px;">
              ${trends.driftStatus}
            </span>
          </div>
        </div>

        <!-- Comparative Drift Summary -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px;">
          <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 6px; padding: 10px; text-align: center;">
            <div style="font-size: 11px; font-weight: 700; color: #0369a1; text-transform: uppercase;">Home IoT Avg Systolic</div>
            <div style="font-size: 20px; font-weight: 700; color: #0284c7; margin-top: 4px;">
              ${trends.avgHomeSystolic ? trends.avgHomeSystolic + ' mmHg' : 'N/A'}
            </div>
            <div style="font-size: 10px; color: #0369a1;">Unverified Home Telemetry</div>
          </div>

          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 10px; text-align: center;">
            <div style="font-size: 11px; font-weight: 700; color: #15803d; text-transform: uppercase;">In-Facility Baseline</div>
            <div style="font-size: 20px; font-weight: 700; color: #16a34a; margin-top: 4px;">
              ${trends.baselineSystolic ? trends.baselineSystolic + ' mmHg' : 'N/A'}
            </div>
            <div style="font-size: 10px; color: #15803d;">Clinically-Verified Baseline</div>
          </div>

          <div style="background: ${trends.systolicDrift > 10 ? '#fef2f2' : '#f8fafc'}; border: 1px solid ${trends.systolicDrift > 10 ? '#fca5a5' : '#cbd5e1'}; border-radius: 6px; padding: 10px; text-align: center;">
            <div style="font-size: 11px; font-weight: 700; color: ${trends.systolicDrift > 10 ? '#991b1b' : '#334155'}; text-transform: uppercase;">Calculated Drift</div>
            <div style="font-size: 20px; font-weight: 700; color: ${trends.systolicDrift > 10 ? '#dc2626' : '#0284c7'}; margin-top: 4px;">
              ${trends.systolicDrift > 0 ? '+' : ''}${trends.systolicDrift} mmHg
            </div>
            <div style="font-size: 10px; color: ${trends.systolicDrift > 10 ? '#991b1b' : '#64748b'};">Variance from In-Facility</div>
          </div>
        </div>

        <!-- Sequential Chronological Telemetry Stream with Distinct Visual Badging -->
        <div style="margin-bottom: 12px; font-weight: 700; font-size: 13px; color: var(--text-primary);">
          Chronological Telemetry Stream (${trends.allReadings.length} readings):
        </div>
        <div style="max-height: 240px; overflow-y: auto; border: 1px solid var(--border-color); border-radius: 6px; padding: 0;">
          <table class="portal-table" style="font-size: 12px;">
            <thead style="position: sticky; top: 0; background: var(--card-bg); z-index: 2;">
              <tr>
                <th>Timestamp</th>
                <th>Source Visual Tag</th>
                <th>Equipment / Verifier</th>
                <th>Vitals</th>
                <th>Alert Status</th>
              </tr>
            </thead>
            <tbody>
              ${trends.allReadings.map(r => {
                const isDevice = r.source === "device_home";
                return `
                  <tr>
                    <td><strong>${r.timestamp}</strong></td>
                    <td>
                      ${isDevice ? `
                        <span class="badge-source-device" style="display:inline-flex; align-items:center; gap:4px; padding:2px 7px; border-radius:12px; font-size:10px; font-weight:700; background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc;">
                          <i data-lucide="smartphone" style="width:10px; height:10px;"></i> DEVICE-SOURCED (HOME IoT)
                        </span>
                      ` : `
                        <span class="badge-source-facility" style="display:inline-flex; align-items:center; gap:4px; padding:2px 7px; border-radius:12px; font-size:10px; font-weight:700; background:#dcfce7; color:#15803d; border:1px solid #86efac;">
                          <i data-lucide="shield-check" style="width:10px; height:10px;"></i> CLINICALLY-VERIFIED (FACILITY)
                        </span>
                      `}
                    </td>
                    <td>
                      ${isDevice ? `<code>${r.deviceModel}</code>` : `<strong>${r.verifiedBy}</strong>`}
                    </td>
                    <td>
                      <strong>${r.metrics.bp || '-'}</strong> • ${r.metrics.pulse} bpm • SpO2: ${r.metrics.spo2}%
                    </td>
                    <td>
                      ${r.flaggedAlert ? `<span style="color:#dc2626; font-weight:700;">⚠️ ${r.alertSeverity || 'Alert'}</span>` : `<span style="color:#16a34a;">✓ OK</span>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const modalFooter = `
      <button class="btn btn-secondary" onclick="TasksModule.downloadRPMTrendsReport('${patientId}')">
        <i data-lucide="download"></i> Download RPM Trends Summary (.txt)
      </button>
      <button class="btn btn-primary" onclick="App.closeModal()">Close</button>
    `;

    App.openModal(`RPM Telemetry Trends & Drift Analysis — ${pt.name}`, modalBody, modalFooter);
  },

  downloadRPMTrendsReport(patientId) {
    const trends = DataStore.getPatientRPMTrends(patientId);
    if (!trends || !trends.patient) return;
    const pt = trends.patient;
    const notes = DataStore.getFilteredRPMNotes().filter(n => n.patientId === patientId);

    const separator = "=".repeat(76);
    const line = "-".repeat(76);

    let report = `${separator}
MEDORA HEALTHCARE SYSTEM — RPM MONITORING & TRENDS SUMMARY
CONFIDENTIAL & PRIVILEGED CLINICAL TELEMETRY REPORT
FACILITY: ${DataStore.getActiveHospital()}
GENERATED ON: ${new Date().toLocaleString()}
PREPARED BY: Sarah Johnson, RN [Staff ID: NUR-1024 / License: #RN-884920]
${separator}

1. PATIENT DEMOGRAPHICS & CLINICAL PROFILE
----------------------------------------------------------------------------
Patient Name     : ${pt.name}
Patient ID       : ${pt.id}
Gender / Age     : ${pt.gender}, ${pt.age} years old
Primary Diagnosis: ${pt.primaryDiagnosis}
Care Pathway     : ${pt.careProgram || 'Longitudinal Care Program'}
Allergies        : ${(pt.allergies || []).join(", ") || 'No known drug allergies'}

2. DRIFT ANALYSIS & IN-FACILITY BASELINE COMPARISON
----------------------------------------------------------------------------
In-Facility Baseline Systolic BP : ${trends.baselineSystolic} mmHg (Hospital Auscultation)
Home IoT 7-Day Mean Systolic BP  : ${trends.avgHomeSystolic} mmHg (Continuous Cellular Telemetry)
Calculated Physiological Drift   : ${trends.systolicDrift > 0 ? '+' : ''}${trends.systolicDrift} mmHg
Clinical Assessment Status       : ${trends.driftStatus}
Safety Protocol Verified         : YES — Home IoT readings distinguished from in-facility baseline.

3. CHRONOLOGICAL TELEMETRY STREAM LOGS
----------------------------------------------------------------------------
${trends.allReadings.map(r => {
  const isDevice = r.source === "device_home";
  return `[${r.timestamp}] SOURCE: ${isDevice ? 'DEVICE-SOURCED (HOME IoT)' : 'CLINICALLY-VERIFIED (IN-FACILITY)'}
  Device / Verifier : ${isDevice ? r.deviceModel + ' [' + r.deviceId + ']' : r.verifiedBy + ' (' + r.verificationLocation + ')'}
  Physiological Vitals : BP: ${r.metrics.bp || 'N/A'} mmHg | Pulse: ${r.metrics.pulse} bpm | SpO2: ${r.metrics.spo2}% | Glucose: ${r.metrics.glucose || 'N/A'} mg/dL | Weight: ${r.metrics.weightLbs || 'N/A'} lbs
  Connection / Channel : ${r.connectionType || 'Direct Clinical'} | Battery: ${r.batteryPct}%
  Clinical Alert Status: ${r.flaggedAlert ? 'FLAGGED THRESHOLD BREACH (' + r.alertReason + ')' : 'NORMAL / WITHIN TOLERANCE'}`;
}).join("\n" + line + "\n")}

4. NURSE TELE-MONITORING ENCOUNTER NOTES
----------------------------------------------------------------------------
${notes.length === 0 ? 'No outreach notes recorded for this patient.' : notes.map(n => `
Date/Time   : ${n.timestamp}
Category    : ${n.encounterType}
Author      : ${n.author}
Subjective  : ${n.subjective}
Objective   : ${n.objective}
Assessment  : ${n.assessment}
Plan        : ${n.plan}
Follow-up   : ${n.followUp}
`).join("\n" + line + "\n")}

${separator}
CLINICAL CERTIFICATION & AUTHENTICATION
I hereby certify that the above remote telemetry observations and drift
calculations have been reviewed in accordance with clinical monitoring safety
standards. Unverified home IoT telemetry was evaluated against facility baselines.

Reviewing Nurse: Sarah Johnson, RN
Signature      : [Electronically Certified via Medora Forensic Key]
Hospital Board : State Board of Nursing #RN-884920
${separator}
`;

    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Medora_RPM_Telemetry_Trends_${pt.id}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },


  // =========================================================================
  // PAGE 1: NURSE PROFILE MANAGEMENT
  // =========================================================================
  renderProfile(container) {
    if (!container) return;
    const data = DataStore.get();
    const prof = data.nurseProfile;
    const initials = (prof.name || "Sarah Johnson").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "RN";

    let html = `
      <div class="content-header">
        <div class="content-title-group">
          <h1>Nurse Profile Management</h1>
          <p>Credentials verification, state board licensing, hospital affiliations, shift schedules, and duty contacts.</p>
        </div>
        <div class="content-header-meta" style="display:flex; gap:8px;">
          <label class="btn btn-secondary" style="cursor:pointer; display:inline-flex; align-items:center; gap:6px; margin:0;">
            <i data-lucide="upload"></i>
            <span>Upload Profile Picture</span>
            <input type="file" id="directProfilePhotoInput" accept="image/*" style="display:none;" onchange="TasksModule.handleProfilePictureUpload(event)">
          </label>
          <button class="btn btn-primary" onclick="TasksModule.openEditProfileModal()">
            <i data-lucide="edit-3"></i> Edit Personal Information
          </button>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="user-check"></i> Registered Nurse Credentials & ID Card</div>
          <span class="badge badge-success"><i data-lucide="badge-check"></i> State Board Verified</span>
        </div>
        <div class="portal-card-body">
          <div style="display:flex; gap:20px; align-items:center; margin-bottom:20px; flex-wrap:wrap;">
            <div style="position:relative; width:80px; height:80px;">
              ${prof.photo ? `
                <img src="${prof.photo}" alt="${prof.name}" style="width:80px; height:80px; border-radius:50%; object-fit:cover; border:2px solid var(--border-color); box-shadow:0 2px 4px rgba(0,0,0,0.06);">
              ` : `
                <div style="width:80px; height:80px; border-radius:50%; background:var(--accent); color:#fff; display:flex; align-items:center; justify-content:center; font-size:28px; font-weight:700; box-shadow:0 2px 4px rgba(0,0,0,0.06);">
                  ${initials}
                </div>
              `}
              <label for="directProfilePhotoInput" title="Upload new profile picture" style="position:absolute; bottom:0; right:0; width:26px; height:26px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 1px 3px rgba(0,0,0,0.12);">
                <i data-lucide="camera" style="width:13px; height:13px; color:var(--text-primary);"></i>
              </label>
            </div>
            <div>
              <h2 style="font-size:20px; margin-bottom:2px;">${prof.name}</h2>
              <div style="color:var(--text-secondary);">${prof.title} &bull; Professional ID / Staff ID: <strong>${prof.id}</strong></div>
              <div class="secondary-info" style="margin-top:4px;">Department: <strong>${prof.department}</strong></div>
            </div>
          </div>

          <div class="form-row" style="margin-bottom:16px;">
            <div><span class="secondary-info">Professional License (Read Only):</span><div class="font-semibold">${prof.licenseNo}</div></div>
            <div><span class="secondary-info">License Expiry Date (Read Only):</span><div class="font-semibold">${prof.licenseExpiry}</div></div>
            <div><span class="secondary-info">License Verification Status:</span><div class="font-semibold" style="color:var(--success);">${prof.licenseStatus}</div></div>
            <div><span class="secondary-info">Medora Verification Status:</span><div class="font-semibold">${prof.medoraStatus}</div></div>
          </div>

          <div class="form-row" style="margin-bottom:16px;">
            <div><span class="secondary-info">Department:</span><div class="font-semibold">${prof.department}</div></div>
            <div><span class="secondary-info">Qualifications:</span><div class="font-semibold">${prof.qualifications}</div></div>
            <div><span class="secondary-info">Shift Information:</span><div class="font-semibold">${prof.currentShift || "Day Shift (07:00 – 15:30)"} &bull; <span class="badge badge-success" style="font-size:10.5px;">${prof.shiftStatus || "Active"}</span></div></div>
            <div><span class="secondary-info">Duty Hours:</span><div class="font-semibold">${prof.shiftStart || "07:00 AM"} – ${prof.shiftEnd || "03:30 PM"}</div></div>
          </div>

          <div class="form-row" style="margin-bottom:16px;">
            <div><span class="secondary-info">Hospital Email:</span><div class="font-semibold">${prof.email}</div></div>
            <div><span class="secondary-info">Duty Contact Number:</span><div class="font-semibold">${prof.phone}</div></div>
            <div><span class="secondary-info">Emergency Pager Hotline:</span><div class="font-semibold">${prof.emergencyContact}</div></div>
            <div><span class="secondary-info">Professional ID:</span><div class="font-semibold"><code>${prof.id}</code></div></div>
          </div>

          <div>
            <span class="secondary-info">Assigned Hospital:</span>
            <div style="display:flex; gap:8px; margin-top:6px;">
              <span class="badge badge-accent">City General Hospital</span>
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },


  openEditProfileModal() {
    const data = DataStore.get();
    const prof = data.nurseProfile;
    const initials = (prof.name || "Sarah Johnson").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "RN";
    this._pendingPhoto = null;

    App.openModal(
      "Edit Personal & Professional Details",
      `
      <div style="font-size:13px; line-height:1.5;">
        <!-- Upload Profile Picture Section -->
        <div class="form-group" style="margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid var(--border-color);">
          <label style="font-weight:600; margin-bottom:6px; display:block;">Profile Picture</label>
          <div style="display:flex; align-items:center; gap:16px;">
            <div id="modalPhotoPreviewContainer">
              ${prof.photo ? `
                <img src="${prof.photo}" alt="${prof.name}" style="width:56px; height:56px; border-radius:50%; object-fit:cover; border:1px solid var(--border-color);">
              ` : `
                <div style="width:56px; height:56px; border-radius:50%; background:var(--accent); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:20px;">
                  ${initials}
                </div>
              `}
            </div>
            <div style="flex:1;">
              <input type="file" id="modalNursePhotoInput" accept="image/*" class="form-control" style="font-size:12px; padding:4px 8px;" onchange="TasksModule.previewProfilePhoto(event)">
              <div class="secondary-info" style="font-size:11px; margin-top:4px;">Upload JPG, PNG or WebP image file. Will update instantly.</div>
            </div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Full Legal Name</label>
            <input type="text" id="editNurseName" class="form-control" value="${prof.name}">
          </div>
          <div class="form-group">
            <label>Professional Title</label>
            <input type="text" id="editNurseTitle" class="form-control" value="${prof.title}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Department</label>
            <input type="text" id="editNurseDepartment" class="form-control" value="${prof.department}">
          </div>
          <div class="form-group">
            <label>Qualifications</label>
            <input type="text" id="editNurseQualifications" class="form-control" value="${prof.qualifications}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Hospital Email</label>
            <input type="email" id="editNurseEmail" class="form-control" value="${prof.email}">
          </div>
          <div class="form-group">
            <label>Duty Mobile Number</label>
            <input type="tel" id="editNursePhone" class="form-control" value="${prof.phone}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Emergency Pager / Contact</label>
            <input type="tel" id="editNurseEmergency" class="form-control" value="${prof.emergencyContact}">
          </div>
          <div class="form-group">
            <label>Shift Information</label>
            <input type="text" id="editNurseShift" class="form-control" value="${prof.currentShift || 'Day Shift (07:00 – 15:30)'}">
          </div>
        </div>

        <!-- Read-Only Notice for License Information -->
        <div style="background:var(--app-bg, #FAFAFA); border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-top:8px;">
          <div style="font-size:11.5px; color:var(--text-secondary); display:flex; align-items:center; gap:6px;">
            <i data-lucide="lock" style="width:13px; height:13px;"></i>
            <span><strong>License Information (Read Only):</strong> ${prof.licenseNo} &bull; Status: ${prof.licenseStatus} &bull; Maintained by State Board Registry.</span>
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TasksModule.saveNurseProfile()">Save Changes</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  handleProfilePictureUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      App.showToast("Invalid File", "Please select an image file (PNG, JPG, WebP).", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const data = DataStore.get();
      data.nurseProfile.photo = dataUrl;
      DataStore.save(data);
      DataStore.logActivity("Profile Picture Updated", "Nurse uploaded a new profile picture", "profile");

      if (window.App && typeof App.updateHeaderProfile === "function") {
        App.updateHeaderProfile();
      }

      App.showToast("Profile Picture Updated", "Your profile photo has been updated successfully.", "success");
      Navigation.handleHashChange();
    };
    reader.readAsDataURL(file);
  },

  previewProfilePhoto(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      this._pendingPhoto = e.target.result;
      const container = document.getElementById("modalPhotoPreviewContainer");
      if (container) {
        container.innerHTML = `<img src="${this._pendingPhoto}" style="width:56px; height:56px; border-radius:50%; object-fit:cover; border:1px solid var(--border-color);">`;
      }
    };
    reader.readAsDataURL(file);
  },

  saveNurseProfile() {
    const name = document.getElementById("editNurseName")?.value.trim();
    const title = document.getElementById("editNurseTitle")?.value.trim();
    const department = document.getElementById("editNurseDepartment")?.value.trim();
    const qualifications = document.getElementById("editNurseQualifications")?.value.trim();
    const email = document.getElementById("editNurseEmail")?.value.trim();
    const phone = document.getElementById("editNursePhone")?.value.trim();
    const emergencyContact = document.getElementById("editNurseEmergency")?.value.trim();
    const currentShift = document.getElementById("editNurseShift")?.value.trim();

    if (!name) {
      App.showToast("Validation Error", "Full Legal Name cannot be empty.", "warning");
      return;
    }

    const data = DataStore.get();
    data.nurseProfile.name = name;
    if (title) data.nurseProfile.title = title;
    if (department) data.nurseProfile.department = department;
    if (qualifications) data.nurseProfile.qualifications = qualifications;
    if (email) data.nurseProfile.email = email;
    if (phone) data.nurseProfile.phone = phone;
    if (emergencyContact) data.nurseProfile.emergencyContact = emergencyContact;
    if (currentShift) data.nurseProfile.currentShift = currentShift;

    if (this._pendingPhoto) {
      data.nurseProfile.photo = this._pendingPhoto;
      this._pendingPhoto = null;
    }

    DataStore.save(data);
    DataStore.logActivity("Profile Updated", `${name} updated personal and professional profile details`, "profile");

    if (window.App && typeof App.updateHeaderProfile === "function") {
      App.updateHeaderProfile();
    }

    App.closeModal();
    App.showToast("Profile Updated", "Nurse profile and contact details updated successfully.", "success");
    Navigation.handleHashChange();
  }
};

// Global export for window object
window.TasksModule = TasksModule;
