/**
 * PATIENTS.JS — MY PATIENTS, PATIENT DETAIL (10 TABS), QUEUE & APPOINTMENTS
 * Nurse Portal — Hospital Management System
 */

const PatientsModule = {
  currentTab: "overview",
  patientSearchTerm: "",
  patientFilterDept: "all",

  getStatusClass(status) {
    if (typeof window.getStatusClass === "function") {
      return window.getStatusClass(status);
    }
    if (window.Dashboard && typeof Dashboard.getStatusClass === "function") {
      return Dashboard.getStatusClass(status);
    }
    return "status-default";
  },

  // =========================================================================
  // MODULE 2: PATIENTS & RECORDS (GROUPED WITH INTERNAL TABS)
  // =========================================================================
  render(container, params = {}) {
    if (!container) return;
    const tab = params.tab || "my-patients";

    if (tab === "consent") {
      Navigation.navigateTo("consent");
      return;
    }

    const tabs = [
      { id: "my-patients", label: "My Patients", icon: "users" },
      { id: "assessment", label: "Nursing Assessment", icon: "clipboard-check" },
      { id: "documents", label: "Clinical Documents", icon: "file-text" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Patients & Records</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Patient list, nursing assessments, and clinical documents.</p>
        </div>
        <div class="content-header-actions">
          <button class="btn btn-primary" onclick="PatientsModule.openNewPatientModal()">
            <i data-lucide="user-plus"></i>
            <span>New Inpatient Admission</span>
          </button>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, tab, 'patients')}
      <div id="patientTabBody"></div>
    `;

    const tabBody = document.getElementById("patientTabBody");
    if (!tabBody) return;

    if (tab === "documents") {
      if (window.TasksModule && typeof TasksModule.renderDocuments === "function") {
        TasksModule.renderDocuments(tabBody, true);
      }
    } else if (tab === "assessment") {
      if (window.ClinicalModule && typeof ClinicalModule.renderAssessment === "function") {
        ClinicalModule.renderAssessment(tabBody, params.patientId, true);
      }
    } else {
      this.renderList(tabBody, true);
    }
  },

  // =========================================================================
  // MODULE 3: APPOINTMENTS & QUEUE (GROUPED WITH INTERNAL TABS)
  // =========================================================================
  renderAppointmentsQueue(container, params = {}) {
    if (!container) return;
    const tab = params.tab || "appointments";

    const tabs = [
      { id: "appointments", label: "Appointments", icon: "calendar" },
      { id: "queue", label: "Patient Queue", icon: "list-ordered" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Appointments & Queue</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Manage clinical appointments and live consultation queuing.</p>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, tab, 'appointments-queue')}
      <div id="apptQueueTabBody"></div>
    `;

    const tabBody = document.getElementById("apptQueueTabBody");
    if (!tabBody) return;

    if (tab === "queue") {
      this.renderPatientQueue(tabBody, true);
    } else {
      this.renderAppointments(tabBody, true);
    }
  },

  renderList(container, isSubTab = false) {
    if (!container) return;
    const patients = DataStore.getFilteredPatients();
    const depts = [...new Set(patients.map(p => p.department))];

    // Counts for summary cards
    const totalAssigned = patients.length;
    const activeCount = patients.filter(p => p.status !== "Completed").length;
    const vitalsPendingCount = patients.filter(p => p.vitalsPending || p.status === "Vitals Pending").length;
    const completedAssessCount = patients.filter(p => !p.vitalsPending).length;

    // Filter patients
    const filtered = patients.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(this.patientSearchTerm.toLowerCase()) ||
                          p.id.toLowerCase().includes(this.patientSearchTerm.toLowerCase()) ||
                          p.room.toLowerCase().includes(this.patientSearchTerm.toLowerCase());
      const matchDept = this.patientFilterDept === "all" || p.department === this.patientFilterDept;
      return matchSearch && matchDept;
    });

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>My Patients</h1>
            <p>Assigned inpatient roster and active clinical caseload under your nursing care.</p>
          </div>
          <div class="content-header-meta">
            <button class="btn btn-primary" onclick="PatientsModule.openNewPatientModal()">
              <i data-lucide="user-plus"></i> New Inpatient Admission
            </button>
          </div>
        </div>
      ` : ''}


      <!-- FILTER & SEARCH BAR -->
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-body" style="padding:14px 18px;">
          <div class="form-row" style="align-items:center;">
            <div class="input-icon-wrapper" style="flex:2;">
              <i data-lucide="search"></i>
              <input type="text" id="patientSearchInput" placeholder="Filter by patient name, ID, or bed number..." value="${this.patientSearchTerm}">
            </div>
            <div style="flex:1;">
              <select id="patientDeptFilter" class="form-select">
                <option value="all">All Departments / Wards</option>
                ${depts.map(d => `<option value="${d}" ${this.patientFilterDept === d ? 'selected' : ''}>${d}</option>`).join("")}
              </select>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-secondary" onclick="PatientsModule.resetFilters()">Reset</button>
            </div>
          </div>
        </div>
      </div>

      <!-- PATIENTS TABLE CARD -->
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="users"></i>
            <span>Assigned Inpatient List (${filtered.length})</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Patient Name & ID</th>
                  <th>Age / Sex</th>
                  <th>Ward & Bed</th>
                  <th>Primary Diagnosis</th>
                  <th>Attending Physician</th>
                  <th>Allergies</th>
                  <th>Status</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="8" class="text-center" style="padding:32px;">No matching patients found.</td></tr>
                ` : filtered.map(p => `
                  <tr>
                    <td>
                      <div class="patient-cell">
                        <div class="patient-avatar-sm">${p.name.split(" ").map(n=>n[0]).join("")}</div>
                        <div>
                          <div class="patient-meta-name">
                            <a href="#patient-detail?id=${p.id}" class="text-link" style="font-weight:600; color:var(--text-primary);">${p.name}</a>
                            ${p.consentRestricted ? '<span class="badge badge-warning" style="margin-left:4px; font-size:9.5px;">Restricted</span>' : ''}
                          </div>
                          <div class="patient-meta-sub">ID: <code>${p.id}</code> &bull; Blood: ${p.bloodGroup}</div>
                        </div>
                      </div>
                    </td>
                    <td>${p.age} yrs / ${p.gender}</td>
                    <td><strong>${p.room}</strong><br><span class="secondary-info">${p.ward}</span></td>
                    <td style="max-width:200px;">${p.primaryDiagnosis}</td>
                    <td>${p.assignedDoctor}</td>
                    <td>
                      ${p.allergies.map(a => `<span class="badge" style="background:#EEEEEE; color:#333333; border:1px solid #DDDDDD; margin-right:2px; font-size:10px;">${a}</span>`).join("")}
                    </td>
                    <td>
                      <span class="badge-status ${PatientsModule.getStatusClass(p.status)}">${p.status}</span>
                    </td>
                    <td class="text-right" style="min-width:175px;">
                      <div class="patient-actions" style="display:inline-flex; gap:8px; align-items:center;">
                        <button class="btn btn-sm btn-secondary" style="height:32px; padding:0 14px; font-size:12px; font-weight:500;" onclick="Navigation.navigateTo('patient-detail', { id: '${p.id}' })">Details</button>
                        <button class="btn btn-sm btn-primary" style="height:32px; padding:0 14px; font-size:12px; font-weight:500;" onclick="Navigation.navigateTo('clinical-care', { tab: 'vitals', patientId: '${p.id}' })">Vitals</button>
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

    // Attach search & filter handlers
    const searchInput = document.getElementById("patientSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.patientSearchTerm = e.target.value;
        this.renderList(container);
      });
    }

    const deptSelect = document.getElementById("patientDeptFilter");
    if (deptSelect) {
      deptSelect.addEventListener("change", (e) => {
        this.patientFilterDept = e.target.value;
        this.renderList(container);
      });
    }
  },

  resetFilters() {
    this.patientSearchTerm = "";
    this.patientFilterDept = "all";
    const mainContent = document.getElementById("mainContent");
    this.renderList(mainContent);
  },

  renderDetail(container, patientId, subTab) {
    if (!container) return;
    if (subTab) this.currentTab = subTab;
    const data = DataStore.get();
    const activeHosp = DataStore.getActiveHospital();
    const scopedPatients = DataStore.getFilteredPatients();
    const exactScoped = patientId ? scopedPatients.find(pt => pt.id === patientId) : scopedPatients[0];
    const existsElsewhere = patientId && !exactScoped && data.patients.some(pt => pt.id === patientId);

    if (existsElsewhere) {
      container.innerHTML = `
        <div class="portal-card" style="border-left:4px solid var(--danger);">
          <div class="portal-card-body" style="padding:24px;">
            <h2 style="margin:0 0 8px 0; font-size:18px; color:#991B1B;">Hospital Workspace Isolation</h2>
            <p style="margin:0 0 14px 0; font-size:13px; color:#4B5563;">
              Patient record <strong>${patientId}</strong> is not assigned to active workspace <strong>${activeHosp}</strong>. Switch hospital workspace or select an assigned patient.
            </p>
            <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.goBack()">
              <i data-lucide="arrow-left"></i> Back
            </button>
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const p = exactScoped || scopedPatients[0];
    if (!p) return;
    this.currentPatientDetailId = p.id;

    let html = `
      <!-- PATIENT BANNER CARD -->
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-body" style="padding:20px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
            <div style="display:flex; gap:16px; align-items:center;">
              <div style="width:56px; height:56px; border-radius:50%; background:#1D211F; color:#fff; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700;">
                ${p.name.split(" ").map(n=>n[0]).join("")}
              </div>
              <div>
                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                  <h2 style="font-size:20px; font-weight:700; margin:0;">${p.name}</h2>
                  <span class="badge-status ${Dashboard.getStatusClass(p.status)}">${p.status}</span>
                  ${p.consentRestricted ? '<span class="cm-pill cm-pill-pending"><span class="cm-dot"></span>Consent Restricted</span>' : '<span class="cm-pill cm-pill-verified"><span class="cm-dot"></span>Full Access</span>'}
                </div>
                <div style="display:flex; gap:16px; margin-top:6px; font-size:12px; color:var(--text-secondary); flex-wrap:wrap;">
                  <span><strong>ID:</strong> ${p.id}</span>
                  <span><strong>Age/Sex:</strong> ${p.age} yrs &bull; ${p.gender}</span>
                  <span><strong>Blood:</strong> ${p.bloodGroup}</span>
                  <span><strong>Room:</strong> ${p.room} (${p.ward})</span>
                  <span><strong>Physician:</strong> ${p.assignedDoctor}</span>
                  <span><strong>Admitted:</strong> ${p.admissionDate}</span>
                </div>
              </div>
            </div>

            <!-- Quick Action Buttons -->
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-primary" onclick="PatientsModule.switchTab('assessment', '${p.id}')">
                <i data-lucide="clipboard-plus"></i> Start Assessment
              </button>
              <button class="btn btn-secondary" onclick="Navigation.navigateTo('clinical-care', { tab: 'vitals', patientId: '${p.id}' })">
                <i data-lucide="heart-pulse"></i> Record Vitals
              </button>
              <button class="btn btn-secondary" onclick="PatientsModule.switchTab('medications', '${p.id}')">
                <i data-lucide="pill"></i> Medications
              </button>
              <button class="btn btn-secondary" onclick="PatientsModule.switchTab('tasks', '${p.id}')">
                <i data-lucide="check-square"></i> Tasks
              </button>
              <button class="btn btn-secondary" onclick="PatientsModule.switchTab('notes', '${p.id}')">
                <i data-lucide="file-pen-line"></i> Add Note
              </button>
            </div>
          </div>
        </div>
      </div>

      ${(() => {
        const ptTasksCount = (DataStore.getFilteredTasks() || []).filter(t => t.patientId === p.id && t.status !== 'Completed').length;
        const ptNotesCount = this.getPatientNotes(p.id).length;
        const legacyLabsCount = (DataStore.getFilteredLabOrders ? DataStore.getFilteredLabOrders() : []).filter(l => l.patientId === p.id).length;
        const sharedLabsCount = (window.NurseLabFlow && NurseLabFlow.getOrdersForPatient) ? NurseLabFlow.getOrdersForPatient(p).length : 0;
        const ptLabsCount = sharedLabsCount || legacyLabsCount;
        const activeNormalized = ['demographics', 'allergies', 'admission', 'emergency', 'history'].includes(this.currentTab)
          ? 'overview'
          : ['careprogram', 'rpm', 'visits'].includes(this.currentTab)
            ? 'careplans'
            : this.currentTab;

        return `
          <!-- ACTIONABLE 5-TAB PATIENT WORKSPACE BAR -->
          <div class="portal-tabs" style="margin-bottom: 16px;">
            <button class="portal-tab ${activeNormalized === 'overview' ? 'active' : ''}" onclick="PatientsModule.switchTab('overview', '${p.id}')">
              <i data-lucide="user"></i>
              <span>Overview</span>
            </button>
            <button class="portal-tab ${activeNormalized === 'tasks' ? 'active' : ''}" onclick="PatientsModule.switchTab('tasks', '${p.id}')">
              <i data-lucide="check-square"></i>
              <span>Tasks &amp; Updates</span>
              ${ptTasksCount > 0 ? `<span class="portal-tab-badge">${ptTasksCount}</span>` : ''}
            </button>
            <button class="portal-tab ${activeNormalized === 'notes' ? 'active' : ''}" onclick="PatientsModule.switchTab('notes', '${p.id}')">
              <i data-lucide="file-text"></i>
              <span>Notes &amp; Updates</span>
              <span class="portal-tab-badge">${ptNotesCount}</span>
            </button>
            <button class="portal-tab ${activeNormalized === 'medications' ? 'active' : ''}" onclick="PatientsModule.switchTab('medications', '${p.id}')">
              <i data-lucide="pill"></i>
              <span>Medications &amp; Vitals</span>
            </button>
            <button class="portal-tab ${activeNormalized === 'labs' ? 'active' : ''}" onclick="PatientsModule.switchTab('labs', '${p.id}')">
              <i data-lucide="flask-conical"></i>
              <span>Lab Orders</span>
              ${ptLabsCount > 0 ? `<span class="portal-tab-badge">${ptLabsCount}</span>` : ''}
            </button>
            <button class="portal-tab ${activeNormalized === 'careplans' ? 'active' : ''}" onclick="PatientsModule.switchTab('careplans', '${p.id}')">
              <i data-lucide="activity"></i>
              <span>Care Plan &amp; Visits</span>
            </button>
            <button class="portal-tab ${activeNormalized === 'discharge' ? 'active' : ''}" onclick="PatientsModule.switchTab('discharge', '${p.id}')">
              <i data-lucide="log-out"></i>
              <span>Going Home (Discharge)</span>
            </button>
          </div>
        `;
      })()}

      <!-- TAB CONTENT CONTAINER -->
      <div id="patientTabContent">
        ${this.renderTabContent(this.currentTab, p)}
      </div>
    `;

    container.innerHTML = html;
  },

  getPatientNotes(patientId) {
    const data = DataStore.get();
    const saved = (data.patientNotes && Array.isArray(data.patientNotes[patientId])) ? data.patientNotes[patientId] : [];
    const rpmNotes = (DataStore.getFilteredRPMNotes ? DataStore.getFilteredRPMNotes() : [])
      .filter(n => n.patientId === patientId)
      .map(n => ({
        id: n.id,
        category: n.encounterType || "RPM Note",
        author: n.author || "Sarah Johnson, RN",
        timestamp: n.timestamp,
        text: `${n.assessment} ${n.plan ? '— Plan: ' + n.plan : ''}`
      }));
    const seededDefault = saved.length === 0 ? [
      {
        id: "PN-SEED-1",
        category: "Nursing Progress Note",
        author: "Sarah Johnson, RN",
        timestamp: "Today, 08:15 AM",
        text: "Morning bedside assessment completed. Patient alert, oriented x3, resting comfortably. Call bell within reach and fall precautions active."
      }
    ] : [];
    return [...saved, ...rpmNotes, ...seededDefault];
  },

  addPatientTaskInline(patientId) {
    const titleEl = document.getElementById("ptNewTaskTitle");
    const priorityEl = document.getElementById("ptNewTaskPriority");
    const catEl = document.getElementById("ptNewTaskCategory");
    const dueEl = document.getElementById("ptNewTaskDue");

    const title = titleEl ? titleEl.value.trim() : "";
    if (!title) {
      App.showToast("Task Required", "Please enter a task description.", "warning");
      return;
    }

    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!p) return;

    const newTask = {
      id: "TSK-" + Date.now().toString().slice(-4),
      hospital: DataStore.getActiveHospital(),
      patientId: p.id,
      patientName: p.name,
      title: title,
      priority: priorityEl ? priorityEl.value : "Medium",
      assignedBy: "Sarah Johnson, RN",
      assignedTo: (data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson") + ", RN",
      dueDate: dueEl && dueEl.value.trim() ? dueEl.value.trim() : "Today, Next Round",
      status: "Pending",
      category: catEl ? catEl.value : "Nursing Care",
      notes: "Added directly from patient workspace.",
      consentRestricted: false,
      startedAt: null,
      completedAt: null
    };

    if (!Array.isArray(data.tasks)) data.tasks = [];
    data.tasks.unshift(newTask);
    DataStore.save(data);
    DataStore.logActivity("Patient Task Created", `Added task "${title}" for ${p.name} (${p.id})`, "task");
    if (window.Navigation) Navigation.updateSidebarBadges();
    App.showToast("Task Added", `New task created for ${p.name}.`, "success");
    this.switchTab("tasks", patientId);
  },

  updatePatientTaskAction(taskId, newStatus, patientId) {
    if (window.TasksModule) {
      if (newStatus === "In Progress") {
        TasksModule.startTask(taskId);
        return;
      }
      if (newStatus === "Completed") {
        TasksModule.openTaskExecutionModal(taskId);
        return;
      }
      if (newStatus === "Accepted") {
        TasksModule.acceptTask(taskId);
        return;
      }
    }
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    task.status = newStatus;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (newStatus === "In Progress") task.startedAt = nowTime;
    if (newStatus === "Completed") task.completedAt = nowTime;

    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[patientId])) data.patientNotes[patientId] = [];
    data.patientNotes[patientId].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: "Task Update",
      author: (data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson") + ", RN",
      timestamp: "Today, " + nowTime,
      text: `Task "${task.title}" marked as ${newStatus}.`
    });

    DataStore.save(data);
    DataStore.logActivity("Task Updated", `${task.title} (${task.patientName}) → ${newStatus}`, "task");
    if (window.Navigation) Navigation.updateSidebarBadges();
    App.showToast("Task Updated", `"${task.title}" is now ${newStatus}.`, "success");
    this.switchTab("tasks", patientId);
  },

  openPatientTaskUpdateModal(taskId, patientId) {
    if (window.TasksModule && typeof TasksModule.openAddTaskNotesModal === "function") {
      TasksModule.openAddTaskNotesModal(taskId);
      return;
    }
    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    App.openModal(
      `Add Task Update — ${task.title}`,
      `
        <div style="font-size: 13px;">
          <div style="background: #F6F7F8; border: 1px solid #E5E7EB; border-radius: 6px; padding: 10px 12px; margin-bottom: 14px;">
            <div><strong>Patient:</strong> ${task.patientName} (${task.patientId})</div>
            <div style="margin-top: 3px;"><strong>Current Notes:</strong> ${task.notes || 'None yet'}</div>
          </div>
          <div class="form-group" style="margin-bottom: 12px;">
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:5px;">Update / Progress Note *</label>
            <textarea id="ptTaskUpdateInput" class="form-control" rows="3" placeholder="Enter bedside observation, patient response, or task progress..."></textarea>
          </div>
          <div class="form-group">
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:5px;">Update Status</label>
            <select id="ptTaskUpdateStatus" class="form-control">
              <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Pending" ${task.status === 'Pending' ? 'selected' : ''}>Pending</option>
            </select>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="PatientsModule.savePatientTaskUpdate('${taskId}', '${patientId}')">Save Update</button>
      `
    );
  },

  savePatientTaskUpdate(taskId, patientId) {
    const noteText = document.getElementById("ptTaskUpdateInput")?.value.trim();
    const statusVal = document.getElementById("ptTaskUpdateStatus")?.value || "In Progress";
    if (!noteText) {
      App.showToast("Note Required", "Please enter an update note.", "warning");
      return;
    }

    const data = DataStore.get();
    const task = (data.tasks || []).find(t => t.id === taskId);
    if (!task) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    task.status = statusVal;
    task.notes = noteText;
    if (statusVal === "Completed") task.completedAt = nowTime;

    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[patientId])) data.patientNotes[patientId] = [];
    data.patientNotes[patientId].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: "Task Update",
      author: (data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson") + ", RN",
      timestamp: "Today, " + nowTime,
      text: `[${task.title} — ${statusVal}] ${noteText}`
    });

    DataStore.save(data);
    DataStore.logActivity("Task Update Added", `Updated "${task.title}" for ${task.patientName}: ${noteText}`, "task");
    if (window.Navigation) Navigation.updateSidebarBadges();
    App.closeModal();
    App.showToast("Update Saved", "Task update saved to patient record.", "success");
    this.switchTab("tasks", patientId);
  },

  savePatientNoteInline(patientId) {
    const cat = document.getElementById("ptNoteCategory")?.value || "Nursing Progress Note";
    const textEl = document.getElementById("ptNoteText");
    const text = textEl ? textEl.value.trim() : "";

    if (!text) {
      App.showToast("Note Required", "Please write a clinical note or update before saving.", "warning");
      return;
    }

    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[patientId])) data.patientNotes[patientId] = [];

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    data.patientNotes[patientId].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: cat,
      author: (data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson") + ", RN",
      timestamp: "Today, " + nowTime,
      text: text
    });

    DataStore.save(data);
    DataStore.logActivity("Patient Note Recorded", `${cat} added for ${p ? p.name : patientId}`, "clinical");
    App.showToast("Note Saved", `${cat} added to ${p ? p.name : 'patient'}'s chart.`, "success");
    this.switchTab("notes", patientId);
  },

  givePatientMedInline(medId, status, patientId) {
    const data = DataStore.get();
    const m = (data.medications || []).find(med => med.id === medId);
    if (!m) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    m.status = status;
    m.administeredTime = nowTime;

    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[patientId])) data.patientNotes[patientId] = [];
    data.patientNotes[patientId].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: "Medication Update",
      author: (data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson") + ", RN",
      timestamp: "Today, " + nowTime,
      text: `Medication ${m.medName} (${m.dosage} ${m.route}) recorded as ${status}.`
    });

    DataStore.save(data);
    DataStore.logActivity(`Medication ${status}`, `${m.medName} (${m.dosage}) marked ${status} for ${m.patientName}`, "medication");
    if (window.Navigation) Navigation.updateSidebarBadges();
    App.showToast("Medication Updated", `${m.medName} recorded as ${status}.`, "success");
    this.switchTab("medications", patientId);
  },

  switchTab(tabName, patientId) {
    this.currentTab = tabName;
    const mainContent = document.getElementById("mainContent");
    this.renderDetail(mainContent, patientId);
    if (window.lucide) lucide.createIcons();
  },

  renderTabContent(tab, p) {
    const isBreakGlass = (localStorage.getItem('medora_breakglass_patient_' + p.id) || sessionStorage.getItem('medora_breakglass_patient_' + p.id)) === 'true';
    const isTaskConsent = sessionStorage.getItem('medora_task_consent_' + p.id) === 'true';

    const normalized = ['demographics', 'allergies', 'admission', 'emergency', 'history'].includes(tab)
      ? 'overview'
      : ['careprogram', 'careplan', 'rpm', 'visits'].includes(tab)
        ? 'careplans'
        : tab;

    switch (normalized) {
      case "overview":
        return `
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px;">
            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title"><i data-lucide="user"></i> Patient &amp; Admission Summary</div>
              </div>
              <div class="portal-card-body">
                <div class="form-row" style="margin-bottom:14px;">
                  <div><span class="secondary-info">Full Name</span><div class="font-semibold">${p.name}</div></div>
                  <div><span class="secondary-info">Age / Sex</span><div class="font-semibold">${p.age} yrs &bull; ${p.gender}</div></div>
                  <div><span class="secondary-info">Blood Group</span><div class="font-semibold">${p.bloodGroup}</div></div>
                </div>
                <div class="form-row" style="margin-bottom:14px;">
                  <div><span class="secondary-info">Ward &amp; Bed</span><div class="font-semibold">${p.ward} &bull; ${p.room}</div></div>
                  <div><span class="secondary-info">Attending Doctor</span><div class="font-semibold">${p.assignedDoctor}</div></div>
                  <div><span class="secondary-info">Admitted</span><div class="font-semibold">${p.admissionDate}</div></div>
                </div>
                <div class="form-row">
                  <div><span class="secondary-info">Facility</span><div class="font-semibold">${p.hospital}</div></div>
                  <div><span class="secondary-info">Emergency Contact</span><div class="font-semibold">+1 (555) 234-7719</div></div>
                </div>
              </div>
            </div>

            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title"><i data-lucide="shield-alert"></i> Diagnosis, Allergies &amp; History</div>
              </div>
              <div class="portal-card-body">
                <div style="margin-bottom:12px;">
                  <span class="secondary-info">Primary Diagnosis</span>
                  <div class="font-semibold" style="margin-top:2px;">${p.primaryDiagnosis}</div>
                </div>
                <div style="margin-bottom:12px;">
                  <span class="secondary-info">Known Allergies</span>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
                    ${(p.allergies && p.allergies.length > 0)
                      ? p.allergies.map(a => `<span class="cm-pill cm-pill-missing"><span class="cm-dot"></span>${a}</span>`).join("")
                      : '<span class="cm-pill cm-pill-verified"><span class="cm-dot"></span>No Known Drug Allergies</span>'}
                  </div>
                </div>
                <div>
                  <span class="secondary-info">Medical History</span>
                  <div style="font-size:12.5px; color:var(--text-secondary); margin-top:3px; line-height:1.5;">
                    ${p.consentRestricted && !isBreakGlass && !isTaskConsent
                      ? '<span style="color:#B45309;">🔒 Detailed history restricted by patient consent directive.</span>'
                      : (p.medicalHistory || 'No prior surgical or chronic history recorded.')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;

      case "tasks": {
        const ptTasks = (DataStore.getFilteredTasks() || []).filter(t => t.patientId === p.id);
        return `
          <!-- QUICK ADD TASK FOR THIS PATIENT -->
          <div class="portal-card" style="margin-bottom: 16px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="plus-circle"></i> Assign / Add New Task for ${p.name}</div>
            </div>
            <div class="portal-card-body">
              <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap: 10px; align-items: end;">
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Task Description *</label>
                  <input type="text" id="ptNewTaskTitle" class="form-control" placeholder="e.g. Recheck BP after 30 mins, change IV dressing...">
                </div>
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Category</label>
                  <select id="ptNewTaskCategory" class="form-control">
                    <option value="Vitals">Vitals</option>
                    <option value="Medication">Medication</option>
                    <option value="Nursing Care">Nursing Care</option>
                    <option value="Wound Care">Wound Care</option>
                    <option value="Assessment">Assessment</option>
                    <option value="Education">Education</option>
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Priority</label>
                  <select id="ptNewTaskPriority" class="form-control">
                    <option value="High">High</option>
                    <option value="Medium" selected>Medium</option>
                    <option value="Normal">Normal</option>
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Due Time</label>
                  <input type="text" id="ptNewTaskDue" class="form-control" value="Today, Next Round">
                </div>
                <button class="btn btn-primary" style="height: 38px; white-space: nowrap;" onclick="PatientsModule.addPatientTaskInline('${p.id}')">
                  <i data-lucide="plus"></i> Add Task
                </button>
              </div>

              ${window.TasksModule && TasksModule.DAILY_COMMON_TASKS ? `
                <div style="margin-top:12px; padding-top:11px; border-top:1px solid #F3F4F6; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
                    <span style="font-size:11.5px; font-weight:600; color:#6B7280; margin-right:2px;">Daily Common Tasks:</span>
                    ${TasksModule.DAILY_COMMON_TASKS.map((preset, idx) => `
                      <button type="button" class="cp-pill" style="font-size:11.5px; padding:4px 10px;" onclick="TasksModule.addDailyCommonTaskForPatient('${p.id}', ${idx})">
                        + ${preset.title}
                      </button>
                    `).join("")}
                  </div>
                  <button type="button" class="btn btn-sm btn-secondary" onclick="TasksModule.addAllDailyCommonTasksForPatient('${p.id}')" style="white-space:nowrap; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                    <i data-lucide="list-plus" style="width:13px; height:13px;"></i> Add All Daily Tasks
                  </button>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- PATIENT TASKS LIST -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="check-square"></i> Tasks &amp; Updates for ${p.name} (${ptTasks.length})</div>
              <span class="secondary-info">Take, update, or complete tasks right here</span>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table">
                  <thead>
                    <tr>
                      <th>Task &amp; Latest Update</th>
                      <th>Category</th>
                      <th>Priority</th>
                      <th>Due</th>
                      <th>Status</th>
                      <th class="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${ptTasks.length === 0 ? `
                      <tr><td colspan="6" style="padding: 28px; text-align: center; color: #6B7280;">No tasks assigned to ${p.name} yet. Use the form above to add one.</td></tr>
                    ` : ptTasks.map(t => `
                      <tr>
                        <td>
                          <div style="font-weight: 600; color: #171717;">${t.title}</div>
                          <div style="font-size: 11.5px; color: #6B7280; margin-top: 2px;">${t.notes || 'No update notes yet.'}</div>
                        </td>
                        <td><span class="cm-doc-pill cm-doc-pending">${t.category || 'Care'}</span></td>
                        <td>
                          <span class="cm-pill ${t.priority === 'High' || t.priority === 'Urgent' ? 'cm-pill-missing' : 'cm-pill-pending'}">
                            <span class="cm-dot"></span>${t.priority || 'Normal'}
                          </span>
                        </td>
                        <td style="white-space: nowrap; font-size: 12px;">${t.dueDate || 'Today'}</td>
                        <td>
                          <span class="cm-pill ${t.status === 'Completed' ? 'cm-pill-verified' : t.status === 'Overdue' ? 'cm-pill-missing' : 'cm-pill-pending'}">
                            <span class="cm-dot"></span>${t.status}
                          </span>
                          ${t.checklist && t.checklist.length > 0 && (t.status === 'In Progress' || t.status === 'Completed') ? `
                            <div style="font-size:10.5px; color:#15803D; font-weight:600; margin-top:2px;">
                              &#10003; ${t.checklist.filter(c => c.done).length}/${t.checklist.length} steps done
                            </div>
                          ` : ''}
                          ${t.completedAt ? `<div style="font-size:10.5px; color:#6B7280; margin-top:2px;">Done ${t.completedAt}</div>` : ''}
                        </td>
                        <td class="text-right" style="white-space: nowrap;">
                          <div style="display: inline-flex; align-items: center; gap: 5px;">
                            ${t.status === 'Pending' ? `
                              <button class="btn btn-sm btn-outline" onclick="TasksModule.acceptTask('${t.id}')" title="Accept Task">
                                <i data-lucide="check" style="width:12px; height:12px; margin-right:3px;"></i> Accept
                              </button>
                              <button class="btn btn-sm btn-primary" onclick="TasksModule.startTask('${t.id}')" title="Start Task & Open Checklist">
                                <i data-lucide="play" style="width:12px; height:12px; margin-right:3px;"></i> Start
                              </button>
                            ` : t.status === 'Accepted' ? `
                              <button class="btn btn-sm btn-primary" onclick="TasksModule.startTask('${t.id}')" title="Start Task & Open Checklist">
                                <i data-lucide="play" style="width:12px; height:12px; margin-right:3px;"></i> Start
                              </button>
                            ` : t.status === 'In Progress' ? `
                              <button class="btn btn-sm btn-primary" onclick="TasksModule.openTaskExecutionModal('${t.id}')" title="Open Patient Task Checklist">
                                <i data-lucide="check-square" style="width:12px; height:12px; margin-right:3px;"></i> Open Task
                              </button>
                            ` : t.status === 'Overdue' ? `
                              <button class="btn btn-sm btn-danger" onclick="TasksModule.startTask('${t.id}')" title="Start Overdue Task Immediately">
                                <i data-lucide="play" style="width:12px; height:12px; margin-right:3px;"></i> Start Now
                              </button>
                            ` : `
                              <button class="btn btn-sm btn-secondary" style="background:#ECFDF5; color:#15803D; border-color:#A7F3D0; font-weight:600;" onclick="TasksModule.openTaskExecutionModal('${t.id}')" title="View Completed Checklist & Details">
                                <i data-lucide="check-check" style="width:12px; height:12px; margin-right:3px;"></i> View Done
                              </button>
                            `}
                            <button class="btn btn-sm btn-secondary" onclick="TasksModule.openAddTaskNotesModal('${t.id}')" title="Add / View Task Notes & Vitals">
                              <i data-lucide="file-text" style="width:12px; height:12px; margin-right:3px;"></i> Notes
                            </button>
                            <button class="btn btn-sm btn-outline" onclick="TasksModule.openUpdateTaskStatusModal('${t.id}')" title="Update Task Status">
                              <i data-lucide="edit-3" style="width:12px; height:12px;"></i>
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
      }

      case "notes": {
        const notes = this.getPatientNotes(p.id);
        return `
          <!-- INLINE CLINICAL NOTE COMPOSER -->
          <div class="portal-card" style="margin-bottom: 16px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="file-pen-line"></i> Write Clinical Note / Bedside Update for ${p.name}</div>
            </div>
            <div class="portal-card-body">
              <div style="display: grid; grid-template-columns: 240px 1fr; gap: 12px; margin-bottom: 10px;">
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Note Category</label>
                  <select id="ptNoteCategory" class="form-control">
                    <option value="Nursing Progress Note">Nursing Progress Note</option>
                    <option value="Task Update">Task Update</option>
                    <option value="Vitals Observation">Vitals Observation</option>
                    <option value="Doctor Communication">Doctor Communication</option>
                    <option value="Patient Education">Patient Education</option>
                    <option value="Shift Handover Note">Shift Handover Note</option>
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Clinical Note / Patient Update *</label>
                  <textarea id="ptNoteText" class="form-control" rows="2" placeholder="Document patient condition, response to medication, task update, or handover details..."></textarea>
                </div>
              </div>
              <div style="display: flex; justify-content: flex-end;">
                <button class="btn btn-primary" onclick="PatientsModule.savePatientNoteInline('${p.id}')">
                  <i data-lucide="save"></i> Save Note to Chart
                </button>
              </div>
            </div>
          </div>

          <!-- CHRONOLOGICAL NOTES & UPDATES FEED -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="history"></i> Patient Notes &amp; Updates Timeline (${notes.length})</div>
            </div>
            <div class="portal-card-body" style="display: flex; flex-direction: column; gap: 12px;">
              ${notes.map(n => `
                <div style="padding: 12px 14px; border: 1px solid #E5E7EB; border-radius: 8px; background: #FAFAFA;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 6px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span class="cm-doc-pill cm-doc-pending" style="background: #E5E7EB; color: #171717;">${n.category}</span>
                      <strong style="font-size: 12.5px; color: #171717;">${n.author}</strong>
                    </div>
                    <span style="font-size: 11.5px; color: #6B7280;">${n.timestamp}</span>
                  </div>
                  <div style="font-size: 13px; color: #374151; line-height: 1.5;">${n.text}</div>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      }

      case "medications": {
        const ptMeds = (DataStore.getFilteredMedications() || []).filter(m => m.patientId === p.id);
        const ptOrders = (DataStore.getFilteredDoctorOrders ? DataStore.getFilteredDoctorOrders() : []).filter(o => o.patientId === p.id);
        return `
          <!-- LATEST VITALS BAR -->
          <div class="portal-card" style="margin-bottom: 16px;">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="heart-pulse"></i> Latest Recorded Vitals (${p.lastVitals ? p.lastVitals.time : 'Recent'})</div>
              <button class="btn btn-sm btn-primary" onclick="Navigation.navigateTo('clinical-care', { tab: 'vitals', patientId: '${p.id}' })">
                <i data-lucide="plus"></i> Record New Vitals
              </button>
            </div>
            <div class="portal-card-body">
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px;">
                <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; color:#6B7280;">Blood Pressure</div>
                  <div style="font-size:16px; font-weight:700; color:#171717;">${p.lastVitals ? p.lastVitals.bp : '--'} <span style="font-size:11px; font-weight:400;">mmHg</span></div>
                </div>
                <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; color:#6B7280;">Heart Rate</div>
                  <div style="font-size:16px; font-weight:700; color:#171717;">${p.lastVitals ? p.lastVitals.pulse : '--'} <span style="font-size:11px; font-weight:400;">bpm</span></div>
                </div>
                <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; color:#6B7280;">SpO2</div>
                  <div style="font-size:16px; font-weight:700; color:#171717;">${p.lastVitals ? p.lastVitals.spo2 : '--'}%</div>
                </div>
                <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; color:#6B7280;">Temperature</div>
                  <div style="font-size:16px; font-weight:700; color:#171717;">${p.lastVitals ? p.lastVitals.temp : '--'}°F</div>
                </div>
                <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; color:#6B7280;">Blood Glucose</div>
                  <div style="font-size:16px; font-weight:700; color:#171717;">${p.lastVitals ? p.lastVitals.glucose : '--'} <span style="font-size:11px; font-weight:400;">mg/dL</span></div>
                </div>
              </div>
            </div>
          </div>

          <!-- MEDICATIONS FOR THIS PATIENT -->
          <div class="portal-card" style="margin-bottom: 16px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="pill"></i> Medications (MAR) for ${p.name}</div>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table">
                  <thead><tr><th>Medication</th><th>Dosage &amp; Route</th><th>Scheduled</th><th>Status</th><th class="text-right">Action</th></tr></thead>
                  <tbody>
                    ${ptMeds.length > 0 ? ptMeds.map(m => `
                      <tr>
                        <td><strong>${m.medName}</strong></td>
                        <td>${m.dosage} &bull; ${m.route}</td>
                        <td>${m.scheduledTime}</td>
                        <td>
                          <span class="cm-pill ${m.status === 'Given' ? 'cm-pill-verified' : m.status === 'Scheduled' ? 'cm-pill-pending' : 'cm-pill-missing'}">
                            <span class="cm-dot"></span>${m.status}
                          </span>
                        </td>
                        <td class="text-right" style="white-space: nowrap;">
                          ${m.status === 'Scheduled' ? `
                            <button class="cm-btn cm-btn-dark" onclick="PatientsModule.givePatientMedInline('${m.id}', 'Given', '${p.id}')">Give Dose</button>
                            <button class="cm-btn" onclick="PatientsModule.givePatientMedInline('${m.id}', 'Missed', '${p.id}')">Hold / Miss</button>
                          ` : `<span style="font-size:11.5px; color:#6B7280;">Recorded ${m.administeredTime || ''}</span>`}
                        </td>
                      </tr>
                    `).join("") : (p.currentMedications || []).map(m => `
                      <tr>
                        <td><strong>${m}</strong></td>
                        <td>Standard Regimen</td>
                        <td>As scheduled</td>
                        <td><span class="cm-pill cm-pill-verified"><span class="cm-dot"></span>Active</span></td>
                        <td class="text-right"><button class="cm-btn" onclick="Navigation.navigateTo('medication-laboratory')">Open MAR</button></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          ${ptOrders.length > 0 ? `
            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title"><i data-lucide="stethoscope"></i> Doctor Orders for ${p.name} (${ptOrders.length})</div>
              </div>
              <div class="portal-card-body p-0">
                <table class="portal-table">
                  <thead><tr><th>Order</th><th>Ordered By</th><th>Priority</th><th>Status</th></tr></thead>
                  <tbody>
                    ${ptOrders.map(o => `
                      <tr>
                        <td><strong>${o.instruction || o.title || o.orderDetails}</strong></td>
                        <td>${o.doctor || p.assignedDoctor}</td>
                        <td>${o.priority || 'Routine'}</td>
                        <td><span class="cm-doc-pill cm-doc-pending">${o.status}</span></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        `;
      }

      case "careplans":
        return `
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; margin-bottom: 16px;">
            <div class="portal-card">
              <div class="portal-card-header">
                <div class="portal-card-title"><i data-lucide="book-heart"></i> Nursing Care Plan &amp; Program</div>
              </div>
              <div class="portal-card-body">
                <div style="margin-bottom:12px;">
                  <strong>${p.careProgram || "Comprehensive Inpatient Care"}</strong>
                  <p style="margin-top:4px; font-size:12.5px; color:var(--text-secondary);">Goal: Stabilize vital parameters, ensure medication adherence, and prepare safe recovery.</p>
                </div>
                <ul style="padding-left:18px; line-height:1.7; font-size:12.5px; color:var(--text-primary);">
                  <li>Measure and chart vital signs every 4 hours.</li>
                  <li>Verify medication tolerance and monitor clinical signs.</li>
                  <li>Provide patient &amp; family diet and follow-up education.</li>
                </ul>
              </div>
            </div>
          </div>

          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="calendar"></i> Prior Visits &amp; Encounters</div>
            </div>
            <div class="portal-card-body p-0">
              <table class="portal-table">
                <thead><tr><th>Visit Date</th><th>Encounter Type</th><th>Department</th><th>Attending Physician</th><th>Outcome</th></tr></thead>
                <tbody>
                  <tr><td>2026-09-14</td><td>Outpatient Follow-up</td><td>${p.department}</td><td>${p.assignedDoctor}</td><td>Routine medication adjustment</td></tr>
                  <tr><td>2026-05-22</td><td>Emergency Room</td><td>Emergency Department</td><td>Dr. Karen White</td><td>Acute episode stabilized</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        `;

      case "labs": {
        const ptLabs = (DataStore.getFilteredLabOrders ? DataStore.getFilteredLabOrders() : []).filter(l => l.patientId === p.id);
        const sharedSection = window.NurseLabFlow && NurseLabFlow.renderPatientLabOrdersSection
          ? NurseLabFlow.renderPatientLabOrdersSection(p)
          : "";
        return `
          ${sharedSection}
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="flask-conical"></i> Lab Reports &amp; Test Results for ${p.name} (${ptLabs.length})</div>
              <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('medication-laboratory', { tab: 'laboratory' })">
                Open All Lab Orders
              </button>
            </div>
            <div class="portal-card-body p-0">
              ${ptLabs.length === 0 ? `
                <div style="padding:32px; text-align:center; color:#6B7280; font-size:13px;">
                  No lab reports or orders on file for <strong>${p.name}</strong> yet.
                </div>
              ` : `
                <div class="table-responsive">
                  <table class="portal-table" style="font-size:12.5px;">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Test / Investigation</th>
                        <th>Sample Type</th>
                        <th>Requested By</th>
                        <th>Result Status</th>
                        <th>Certified</th>
                        <th class="text-right">Report</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${ptLabs.map(l => `
                        <tr style="${l.criticalAlert ? 'background:#FEF2F2;' : ''}">
                          <td><code>${l.id}</code></td>
                          <td>
                            <strong>${l.investigation}</strong>
                            ${l.criticalAlert ? '<span style="color:#DC2626; font-size:11px; font-weight:700; margin-left:4px;">[CRITICAL]</span>' : ''}
                          </td>
                          <td>${l.sampleType || 'Blood'}</td>
                          <td>${l.doctor || p.assignedDoctor}</td>
                          <td>
                            <span class="badge-status ${l.resultStatus === 'Results Available' ? 'status-ready' : 'status-waiting'}">
                              ${l.resultStatus || l.status || 'Pending'}
                            </span>
                          </td>
                          <td>
                            <div style="font-size:12px;">${l.pathologist || 'Lab Desk'}</div>
                            <div class="secondary-info" style="font-size:10.5px;">${l.certifiedAt || l.orderTime || ''}</div>
                          </td>
                          <td class="text-right" style="white-space:nowrap;">
                            <button type="button" class="btn btn-secondary btn-sm" onclick="ClinicalModule.openLabResultModal('${l.id}')" style="display:inline-flex; align-items:center; gap:5px;">
                              <i data-lucide="file-text" style="width:12px; height:12px;"></i> View Report
                            </button>
                            ${l.previousResults && l.previousResults.length > 0 ? `
                              <button type="button" class="btn btn-secondary btn-sm" onclick="ClinicalModule.openCompareResultsModal('${l.id}')" style="margin-left:4px; display:inline-flex; align-items:center; gap:4px;">
                                <i data-lucide="git-compare" style="width:12px; height:12px;"></i> Compare
                              </button>
                            ` : ''}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          </div>
        `;
      }

      case "assessment":
        setTimeout(() => {
          const el = document.getElementById("patientAssessmentContainer");
          if (el && window.ClinicalModule && typeof ClinicalModule.renderAssessment === "function") {
            ClinicalModule.renderAssessment(el, p.id, true);
            if (window.lucide) lucide.createIcons();
          }
        }, 0);
        return `<div id="patientAssessmentContainer"></div>`;

      case "orders":
        setTimeout(() => {
          const el = document.getElementById("patientOrdersContainer");
          if (el && window.ClinicalModule && typeof ClinicalModule.renderDoctorOrders === "function") {
            ClinicalModule.renderDoctorOrders(el, true);
            if (window.lucide) lucide.createIcons();
          }
        }, 0);
        return `<div id="patientOrdersContainer"></div>`;

      case "discharge": {
        const pendingPtTasks = (DataStore.getFilteredTasks() || []).filter(t => t.patientId === p.id && t.status !== "Completed");
        const scheduledPtMeds = (DataStore.getFilteredMedications() || []).filter(m => m.patientId === p.id && m.status === "Scheduled");
        const pendingPtLabs = (window.SharedLabFlow && SharedLabFlow.getOrders)
          ? SharedLabFlow.getOrders().filter(o => o.patientId === p.id && o.orderStatus !== "Published")
          : [];
        const dRec = (DataStore.getFilteredDischarges() || []).find(item => item.patientId === p.id);
        const eduList = dRec ? (dRec.educationChecklist || []) : [];
        const edIncomplete = eduList.filter(e => !e.completed).length;
        const docMissing = (dRec && dRec.dischargeOrders && dRec.dischargeOrders.criteriaMet) ? 0 : 1;
        const notesMissing = (dRec && dRec.dischargeNotes && dRec.dischargeNotes.belongingsReturned) ? 0 : 1;
        const totalBlockers = pendingPtTasks.length + scheduledPtMeds.length + pendingPtLabs.length + edIncomplete + docMissing + notesMissing;
        setTimeout(() => {
          const el = document.getElementById("patientDischargeContainer");
          if (el && window.TasksModule && typeof TasksModule.renderDischarge === "function") {
            TasksModule.renderDischarge(el, p.id);
            if (window.lucide) lucide.createIcons();
          }
        }, 0);
        return `
          <div class="portal-card" style="margin-bottom:14px; border-left:4px solid ${totalBlockers > 0 ? '#D97706' : '#15803D'};">
            <div class="portal-card-body" style="padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <div style="font-weight:700; font-size:13px; color:#111827;">
                  Discharge Readiness Summary &mdash; ${totalBlockers === 0 ? 'Clinically Clear for Final Discharge' : `${totalBlockers} Remaining Readiness Item(s)`}
                </div>
                <div style="font-size:12px; color:#4B5563; margin-top:2px;">
                  Pending Tasks: <strong>${pendingPtTasks.length}</strong> &bull;
                  Due Medications: <strong>${scheduledPtMeds.length}</strong> &bull;
                  Pending Labs: <strong>${pendingPtLabs.length}</strong> &bull;
                  Education Pending: <strong>${edIncomplete}</strong> &bull;
                  Doctor Sign-Off: <strong>${docMissing ? 'Pending' : 'Approved'}</strong> &bull;
                  Belongings/Notes: <strong>${notesMissing ? 'Pending' : 'Complete'}</strong>
                </div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${pendingPtTasks.length > 0 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="PatientsModule.switchTab('tasks', '${p.id}')">Resolve Tasks (${pendingPtTasks.length})</button>` : ''}
                ${scheduledPtMeds.length > 0 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="PatientsModule.switchTab('medications', '${p.id}')">Resolve Meds (${scheduledPtMeds.length})</button>` : ''}
                ${pendingPtLabs.length > 0 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="PatientsModule.switchTab('labs', '${p.id}')">View Labs (${pendingPtLabs.length})</button>` : ''}
              </div>
            </div>
          </div>
          <div id="patientDischargeContainer"></div>
        `;
      }

      default:
        return this.renderTabContent("overview", p);
    }
  },

  requestConsentAccessModal(patientId) {
    App.openModal(
      "Request Patient Consent Access",
      `
      <div style="font-size:13px; line-height:1.5;">
        <p style="margin-bottom:12px;">Submit a clearance request to unlock restricted clinical records for <strong>${patientId}</strong> under nursing clinical protocols.</p>
        <div class="form-group">
          <label>Reason for Clinical Access</label>
          <select id="consentReason" class="form-select">
            <option>Routine Nursing Assessment & Medication Administration</option>
            <option>Critical Vital Monitoring & Urgent Clinical Review</option>
            <option>Pre-procedure Clinical Documentation</option>
          </select>
        </div>
        <div class="form-group">
          <label for="consentNursePin">Nurse Verification PIN</label>
          <input type="password" id="consentNursePin" class="form-control" placeholder="Enter 4-digit clinical PIN (Demo: 1234)">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="PatientsModule.grantTemporaryConsent('${patientId}')">Submit & Unlock Access</button>
      `
    );
  },

  grantTemporaryConsent(patientId) {
    const data = DataStore.get();
    const p = data.patients.find(pt => pt.id === patientId);
    if (p) {
      p.consentRestricted = false;
      DataStore.save(data);
      DataStore.logActivity("Consent Access Granted", `Temporary nursing clinical access granted for patient ${p.name} (${p.id})`, "consent");
      App.closeModal();
      App.showToast("Access Unlocked", `Clinical records for ${p.name} have been unlocked for this session.`, "success");
      const mainContent = document.getElementById("mainContent");
      this.renderDetail(mainContent, patientId);
    }
  },

    requestConsentAccessModal(patientId) {
    if (window.TasksModule && typeof TasksModule.openRequestAccessModal === "function") {
      TasksModule.openRequestAccessModal(patientId);
    } else {
      App.showToast("Consent Request", `Submitting clinical access request for patient ${patientId}...`, "info");
    }
  },

  emergencyBreakGlass(patientId) {
    if (window.TasksModule && typeof TasksModule.openEmergencyBreakGlassModal === "function") {
      TasksModule.openEmergencyBreakGlassModal(patientId);
    } else {
      if (confirm("BREAK-GLASS WARNING:\nYou are initiating an emergency access override. This action will be permanently recorded in the institutional audit log.")) {
        this.grantTemporaryConsent(patientId);
      }
    }
  },

  openNewPatientModal() {
    if (window.TasksModule && typeof TasksModule.openAdmissionFlowModal === "function") {
      TasksModule.openAdmissionFlowModal();
      return;
    }
    const data = DataStore.get();
    const activeHosp = DataStore.getActiveHospital();

    App.openModal(
      "New Inpatient Admission",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div class="form-row">
          <div class="form-group">
            <label>Patient Full Name</label>
            <input type="text" id="newPtName" class="form-control" placeholder="e.g. Anand Mehra">
          </div>
          <div class="form-group">
            <label>Age & Gender</label>
            <div style="display:flex; gap:8px;">
              <input type="number" id="newPtAge" class="form-control" placeholder="Age" style="width:80px;">
              <select id="newPtGender" class="form-select">
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Department / Ward</label>
            <select id="newPtDept" class="form-select">
              <option>General Medicine</option>
              <option>Cardiology</option>
              <option>Orthopedics</option>
              <option>ICU / CCU</option>
            </select>
          </div>
          <div class="form-group">
            <label>Room / Bed Number</label>
            <input type="text" id="newPtRoom" class="form-control" placeholder="e.g. 206-B">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Attending Doctor</label>
            <select id="newPtDoctor" class="form-select">
              ${data.doctors.map(d => `<option value="${d.name}">${d.name} (${d.dept})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Primary Diagnosis</label>
            <input type="text" id="newPtDiag" class="form-control" placeholder="e.g. Acute exacerbation of asthma">
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="PatientsModule.saveNewPatient()">Admit Patient</button>
      `
    );
  },

  saveNewPatient() {
    const name = document.getElementById("newPtName")?.value.trim();
    const age = parseInt(document.getElementById("newPtAge")?.value) || 40;
    const gender = document.getElementById("newPtGender")?.value || "Male";
    const dept = document.getElementById("newPtDept")?.value || "General Medicine";
    const room = document.getElementById("newPtRoom")?.value.trim() || "205-A";
    const doctor = document.getElementById("newPtDoctor")?.value || "Dr. Rajesh Mehta";
    const diag = document.getElementById("newPtDiag")?.value.trim() || "Inpatient Admission";

    if (!name) {
      alert("Please provide the patient name.");
      return;
    }

    const data = DataStore.get();
    const nextIdNum = 1000 + data.patients.length + 1;
    const newId = "PT-" + nextIdNum;

    const newPt = {
      id: newId,
      hospital: DataStore.getActiveHospital(),
      name: name,
      age: age,
      gender: gender,
      bloodGroup: "O+",
      department: dept,
      ward: dept + " Ward",
      room: room,
      assignedDoctorId: "DOC-01",
      assignedDoctor: doctor,
      status: "Waiting",
      queueNo: "Q-" + String(data.patients.length + 1).padStart(2, "0"),
      appointmentTime: "Today",
      admissionDate: new Date().toISOString().split("T")[0],
      primaryDiagnosis: diag,
      allergies: ["No Known Drug Allergies (NKDA)"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: true,
      lastVitals: { bp: "120/80", pulse: 76, temp: 98.6, spo2: 98, resp: 16, glucose: 100, time: "Just now" },
      medicalHistory: "New admission. Detailed history under documentation.",
      currentMedications: ["Admission IV fluids as per order"],
      careProgram: "General Inpatient Care"
    };

    data.patients.unshift(newPt);
    DataStore.save(data);
    DataStore.logActivity("Patient Admitted", `New patient ${name} (${newId}) admitted to ${room} (${dept})`, "admission");

    App.closeModal();
    App.showToast("Patient Admitted", `${name} added to your inpatient roster.`, "success");
    Navigation.navigateTo("patient-detail", { id: newId });
  },

  // =========================================================================
  // PAGE 3A: LIVE PATIENT QUEUE (NUR-P1-003)
  // =========================================================================
  activeQueueTab: "all",

  renderPatientQueue(container, isSubTab = false) {
    if (!container) return;
    const patients = DataStore.getFilteredPatients();
    
    // Sort consistently by queue number
    const sortedQueue = [...patients].sort((a, b) => {
      const numA = parseInt((a.queueNo || "Q-99").replace("Q-", "")) || 99;
      const numB = parseInt((b.queueNo || "Q-99").replace("Q-", "")) || 99;
      return numA - numB;
    });

    // Counts for summary cards and tabs
    const totalCount = sortedQueue.length;
    const waitingCount = sortedQueue.filter(p => p.status === "Waiting").length;
    const vitalsPendingCount = sortedQueue.filter(p => p.vitalsPending || p.status === "Vitals Pending").length;
    const readyCount = sortedQueue.filter(p => p.status === "Ready" || p.status === "Ready for Consultation").length;
    const inConsultCount = sortedQueue.filter(p => p.status === "In Consultation").length;
    const completedCount = sortedQueue.filter(p => p.status === "Completed").length;

    // Filter by active tab
    const filteredQueue = sortedQueue.filter(p => {
      if (this.activeQueueTab === "waiting") return p.status === "Waiting";
      if (this.activeQueueTab === "vitals-pending") return p.vitalsPending || p.status === "Vitals Pending";
      if (this.activeQueueTab === "ready") return p.status === "Ready" || p.status === "Ready for Consultation";
      if (this.activeQueueTab === "in-consult") return p.status === "In Consultation";
      if (this.activeQueueTab === "completed") return p.status === "Completed";
      return true; // "all"
    });

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Patient Queue</h1>
            <p>View today's assigned patients and manage consultation readiness.</p>
          </div>
          <div class="content-header-meta">
            <button class="btn btn-secondary" onclick="PatientsModule.refreshPatientQueue()">
              <i data-lucide="refresh-cw"></i> Refresh Queue
            </button>
            <div class="meta-pill">
              <i data-lucide="activity"></i>
              <span>Current Queue Status: Active Triage</span>
            </div>
          </div>
        </div>
      ` : ''}
          <div class="meta-pill">
            <i data-lucide="activity"></i>
            <span>Current Queue Status: Active Triage</span>
          </div>
        </div>
      </div>


      <!-- QUEUE FILTER TABS & TABLE -->
      <div class="portal-card">
        <div class="filter-tabs">
          <button class="filter-tab-btn ${this.activeQueueTab === 'all' ? 'active' : ''}" onclick="PatientsModule.setQueueTab('all')">
            All Patients (${totalCount})
          </button>
          <button class="filter-tab-btn ${this.activeQueueTab === 'waiting' ? 'active' : ''}" onclick="PatientsModule.setQueueTab('waiting')">
            Waiting (${waitingCount})
          </button>
          <button class="filter-tab-btn ${this.activeQueueTab === 'vitals-pending' ? 'active' : ''}" onclick="PatientsModule.setQueueTab('vitals-pending')">
            Vitals Pending (${vitalsPendingCount})
          </button>
          <button class="filter-tab-btn ${this.activeQueueTab === 'ready' ? 'active' : ''}" onclick="PatientsModule.setQueueTab('ready')">
            Ready (${readyCount})
          </button>
          <button class="filter-tab-btn ${this.activeQueueTab === 'in-consult' ? 'active' : ''}" onclick="PatientsModule.setQueueTab('in-consult')">
            In Consultation (${inConsultCount})
          </button>
          <button class="filter-tab-btn ${this.activeQueueTab === 'completed' ? 'active' : ''}" onclick="PatientsModule.setQueueTab('completed')">
            Completed (${completedCount})
          </button>
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th style="width:75px;">Queue Number</th>
                  <th>Patient Name & ID</th>
                  <th>Appointment Time</th>
                  <th>Assigned Doctor</th>
                  <th>Queue Status</th>
                  <th>Vitals Status</th>
                  <th class="text-right" style="min-width:376px;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredQueue.length === 0 ? `
                  <tr>
                    <td colspan="7" class="text-center" style="padding:32px; color:var(--text-secondary);">
                      No patients in this queue category.
                    </td>
                  </tr>
                ` : filteredQueue.map(p => {
                  const isReady = p.status === 'Ready' || p.status === 'Ready for Consultation';
                  const isInConsult = p.status === 'In Consultation';
                  const isCompleted = p.status === 'Completed';
                  const hasVitalsPending = p.vitalsPending || p.status === 'Vitals Pending';

                  return `
                    <tr>
                      <td>
                        <span class="badge" style="background:#EEEEEE; color:#333333; border:1px solid #DDDDDD; font-weight:700; font-size:12px; padding:4px 8px;">
                          ${p.queueNo || 'Q-00'}
                        </span>
                      </td>
                      <td>
                        <div class="patient-cell">
                          <div class="patient-avatar-sm">${p.name.split(" ").map(n=>n[0]).join("")}</div>
                          <div>
                            <div class="patient-meta-name">
                              <a href="#patient-detail?id=${p.id}" class="text-link" style="font-weight:600; color:var(--text-primary);">${p.name}</a>
                            </div>
                            <div class="patient-meta-sub">ID: <code>${p.id}</code> &bull; Room: ${p.room}</div>
                          </div>
                        </div>
                      </td>
                      <td><strong>${p.appointmentTime || '09:00 AM'}</strong></td>
                      <td>${p.assignedDoctor}</td>
                      <td>
                        <span class="badge-status ${PatientsModule.getStatusClass(p.status)}">
                          ${p.status}
                        </span>
                      </td>
                      <td>
                        <span class="badge-status ${hasVitalsPending ? 'status-vitals-pending' : 'status-ready'}">
                          ${hasVitalsPending ? 'Pending' : 'Recorded'}
                        </span>
                      </td>
                      <td class="text-right" style="min-width:376px;">
                        <div class="queue-actions">
                          ${(!isReady && !isInConsult && !isCompleted) ? `
                            <button class="btn btn-sm btn-success" onclick="PatientsModule.handleMarkReady('${p.id}')" title="Verify readiness for physician consultation">
                              <i data-lucide="check-circle-2"></i> Mark Ready
                            </button>
                          ` : `
                            <div class="queue-slot-empty"></div>
                          `}

                          <button class="btn btn-sm btn-secondary" onclick="PatientsModule.viewConsultationDetails('${p.id}')" title="View consultation clinical details">
                            <i data-lucide="clipboard-list"></i> Details
                          </button>

                          <button class="btn btn-sm btn-outline" onclick="Navigation.navigateTo('vitals', { patientId: '${p.id}' })" title="Record or view vital signs">
                            <i data-lucide="heart-pulse"></i> Vitals
                          </button>

                          <button class="btn btn-sm btn-outline" onclick="PatientsModule.updateQueueStatusModal('${p.id}')" title="Change triage status">
                            <i data-lucide="sliders"></i> Status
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
  },

  setQueueTab(tabName) {
    this.activeQueueTab = tabName;
    const mainContent = document.getElementById("mainContent");
    this.renderPatientQueue(mainContent);
    if (window.lucide) lucide.createIcons();
  },

  refreshPatientQueue() {
    App.showToast("Queue Refreshed", "Live patient consultation queue synchronized.", "info");
    const mainContent = document.getElementById("mainContent");
    this.renderPatientQueue(mainContent);
    if (window.lucide) lucide.createIcons();
  },

  handleMarkReady(patientId) {
    const data = DataStore.get();
    const p = data.patients.find(pt => pt.id === patientId);
    if (!p) return;

    // WORKFLOW RULE: If vitals or assessment are pending, do NOT mark ready without resolving requirements
    if (p.vitalsPending || p.status === "Vitals Pending") {
      App.openModal(
        "Clinical Requirement Pending — Cannot Mark Ready",
        `
        <div style="font-size:13px; line-height:1.5;">
          <div style="background:#FFF5F5; border-left:4px solid var(--danger); padding:12px 14px; border-radius:4px; margin-bottom:14px;">
            <strong style="color:var(--danger); display:flex; align-items:center; gap:6px;">
              <i data-lucide="alert-triangle"></i> Mandatory Clinical Protocol Block (NUR-P1-003)
            </strong>
            <p style="margin-top:4px; color:#5A2B2B;">
              <strong>${p.name} (${p.id})</strong> has vital signs pending check. Hospital policy requires pre-consultation vital signs (BP, Pulse, SpO2, Temperature) to be verified and recorded before clearing the patient for physician consultation.
            </p>
          </div>

          <p style="margin-bottom:8px;">Please choose an action below:</p>
          <ul style="padding-left:18px; color:var(--text-secondary); line-height:1.6;">
            <li>Record patient vital signs immediately to clear this restriction.</li>
            <li>Cancel and maintain current triage queue status.</li>
          </ul>
        </div>
        `,
        `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.closeModal(); Navigation.navigateTo('vitals', { patientId: '${p.id}' });">
          <i data-lucide="heart-pulse"></i> Record Vitals Now
        </button>
        `
      );
      if (window.lucide) lucide.createIcons();
      return;
    }

    // Patient has vitals recorded -> mark ready immediately
    p.status = "Ready for Consultation";
    p.vitalsPending = false;
    DataStore.save(data);
    DataStore.logActivity("Patient Marked Ready", `${p.name} (${p.id}) marked ready for ${p.assignedDoctor} consultation.`, "queue");
    App.showToast("Patient Ready", `${p.name} cleared for consultation.`, "success");
    
    const mainContent = document.getElementById("mainContent");
    this.renderPatientQueue(mainContent);
    if (window.lucide) lucide.createIcons();
  },

  viewConsultationDetails(patientId) {
    const data = DataStore.get();
    const p = data.patients.find(pt => pt.id === patientId);
    if (!p) return;

    App.openModal(
      `Consultation Details — ${p.name} (${p.queueNo})`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; background:var(--app-bg); padding:10px 14px; border-radius:6px;">
          <div>
            <strong style="font-size:14px;">${p.name}</strong> &bull; ${p.age} yrs / ${p.gender} &bull; Blood: ${p.bloodGroup}
            <div class="secondary-info">Patient ID: <code>${p.id}</code> &bull; Location: ${p.ward} / Room ${p.room}</div>
          </div>
          <span class="badge-status ${Dashboard.getStatusClass(p.status)}">${p.status}</span>
        </div>

        <div class="form-row" style="margin-bottom:14px;">
          <div>
            <span class="secondary-info">Assigned Physician:</span>
            <div style="font-weight:600;">${p.assignedDoctor}</div>
          </div>
          <div>
            <span class="secondary-info">Queue Schedule:</span>
            <div style="font-weight:600;">${p.appointmentTime || '09:00 AM'} (Today)</div>
          </div>
          <div>
            <span class="secondary-info">Primary Diagnosis:</span>
            <div style="font-weight:600;">${p.primaryDiagnosis}</div>
          </div>
        </div>

        <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px; background:#FFFFFF;">
          <div style="font-weight:600; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="activity"></i> Pre-Consultation Vitals Snapshot
          </div>
          <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:8px; text-align:center;">
            <div style="background:var(--app-bg); padding:8px; border-radius:4px;">
              <span class="secondary-info">BP (mmHg)</span>
              <div style="font-weight:700; font-size:14px;">${p.lastVitals.bp}</div>
            </div>
            <div style="background:var(--app-bg); padding:8px; border-radius:4px;">
              <span class="secondary-info">Pulse (bpm)</span>
              <div style="font-weight:700; font-size:14px;">${p.lastVitals.pulse}</div>
            </div>
            <div style="background:var(--app-bg); padding:8px; border-radius:4px;">
              <span class="secondary-info">SpO2 (%)</span>
              <div style="font-weight:700; font-size:14px;">${p.lastVitals.spo2}%</div>
            </div>
            <div style="background:var(--app-bg); padding:8px; border-radius:4px;">
              <span class="secondary-info">Temp (°F)</span>
              <div style="font-weight:700; font-size:14px;">${p.lastVitals.temp}</div>
            </div>
          </div>
        </div>

        <div>
          <span class="secondary-info">Active Allergies:</span>
          <div style="margin-top:4px;">
            ${p.allergies.map(a => `<span class="badge" style="background:#FBEFEF; color:var(--danger); margin-right:4px;">${a}</span>`).join("")}
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
      <button class="btn btn-outline" onclick="App.closeModal(); Navigation.navigateTo('patient-detail', { id: '${p.id}' })">
        <i data-lucide="user"></i> View Full Patient Profile
      </button>
      ${(p.status !== 'Ready' && p.status !== 'Ready for Consultation' && p.status !== 'In Consultation' && p.status !== 'Completed') ? `
        <button class="btn btn-success" onclick="App.closeModal(); PatientsModule.handleMarkReady('${p.id}');">
          <i data-lucide="check-circle-2"></i> Mark Ready for Consultation
        </button>
      ` : ''}
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  updateQueueStatusModal(patientId) {
    const data = DataStore.get();
    const p = data.patients.find(pt => pt.id === patientId);
    if (!p) return;

    App.openModal(
      `Update Queue Status — ${p.name}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <p style="margin-bottom:12px;">Modify consultation triage status for <strong>${p.name} (${p.queueNo})</strong>:</p>
        <div class="form-group">
          <label>Select New Workflow Status</label>
          <select id="newQueueStatus" class="form-select">
            <option value="Waiting" ${p.status === 'Waiting' ? 'selected' : ''}>Waiting</option>
            <option value="Vitals Pending" ${p.status === 'Vitals Pending' ? 'selected' : ''}>Vitals Pending</option>
            <option value="Ready for Consultation" ${p.status === 'Ready' || p.status === 'Ready for Consultation' ? 'selected' : ''}>Ready for Consultation</option>
            <option value="In Consultation" ${p.status === 'In Consultation' ? 'selected' : ''}>In Consultation</option>
            <option value="Completed" ${p.status === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
        <div class="form-group" style="margin-top:12px;">
          <label>Nursing Status Note (Optional)</label>
          <input type="text" id="queueStatusNote" class="form-control" placeholder="e.g. Patient escorted to Consultation Room 3">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="PatientsModule.saveQueueStatus('${p.id}')">Save Status</button>
      `
    );
  },

  saveQueueStatus(patientId) {
    const statusSelect = document.getElementById("newQueueStatus");
    if (!statusSelect) return;
    const newStatus = statusSelect.value;
    const note = document.getElementById("queueStatusNote")?.value.trim() || "";

    const data = DataStore.get();
    const p = data.patients.find(pt => pt.id === patientId);
    if (p) {
      p.status = newStatus;
      if (newStatus === "Ready for Consultation" || newStatus === "Ready") {
        p.vitalsPending = false;
      }
      DataStore.save(data);
      DataStore.logActivity("Queue Status Changed", `${p.name} (${p.id}) status set to '${newStatus}'${note ? ' (' + note + ')' : ''}`, "queue");
      App.closeModal();
      App.showToast("Queue Updated", `${p.name} updated to ${newStatus}`, "success");
      const mainContent = document.getElementById("mainContent");
      this.renderPatientQueue(mainContent);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // PAGE 3B: PATIENT APPOINTMENTS (SEPARATE LISTING & HISTORY)
  // =========================================================================
  activeAppointmentTab: "all",

  renderAppointments(container, isSubTab = false) {
    if (!container) return;
    const appointments = DataStore.getFilteredAppointments();

    // Counts for summary cards and tabs
    const totalCount = appointments.length;
    const todayCount = appointments.filter(a => a.date === "2026-11-20" || a.status === "Scheduled" || a.status === "Confirmed").length;
    const upcomingCount = appointments.filter(a => a.status === "Upcoming" || (a.date && a.date > "2026-11-20")).length;
    const pastCount = appointments.filter(a => a.status === "Completed" || (a.date && a.date < "2026-11-20")).length;

    // Filter by active tab
    const filteredAppts = appointments.filter(a => {
      if (this.activeAppointmentTab === "today") return a.date === "2026-11-20" || a.status === "Scheduled" || a.status === "Confirmed";
      if (this.activeAppointmentTab === "upcoming") return a.status === "Upcoming" || (a.date && a.date > "2026-11-20");
      if (this.activeAppointmentTab === "past") return a.status === "Completed" || (a.date && a.date < "2026-11-20");
      return true; // "all"
    });

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Patient Appointments</h1>
            <p>View today's, upcoming and previous assigned patient appointments.</p>
          </div>
          <div class="content-header-meta">
            <button class="btn btn-secondary" onclick="App.showToast('Export Schedule', 'Appointment list exported for clinical roster.', 'info')">
              <i data-lucide="download"></i> Export Schedule
            </button>
          </div>
        </div>
      ` : ''}


      <!-- APPOINTMENT TABS & TABLE -->
      <div class="portal-card">
        <div class="filter-tabs">
          <button class="filter-tab-btn ${this.activeAppointmentTab === 'all' ? 'active' : ''}" onclick="PatientsModule.setAppointmentTab('all')">
            All (${totalCount})
          </button>
          <button class="filter-tab-btn ${this.activeAppointmentTab === 'today' ? 'active' : ''}" onclick="PatientsModule.setAppointmentTab('today')">
            Today (${todayCount})
          </button>
          <button class="filter-tab-btn ${this.activeAppointmentTab === 'upcoming' ? 'active' : ''}" onclick="PatientsModule.setAppointmentTab('upcoming')">
            Upcoming (${upcomingCount})
          </button>
          <button class="filter-tab-btn ${this.activeAppointmentTab === 'past' ? 'active' : ''}" onclick="PatientsModule.setAppointmentTab('past')">
            Past (${pastCount})
          </button>
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th style="width:90px;">Appointment ID</th>
                  <th>Patient Name</th>
                  <th>Appointment Date</th>
                  <th>Appointment Time</th>
                  <th>Assigned Doctor</th>
                  <th>Department</th>
                  <th>Appointment Status</th>
                  <th class="text-right" style="min-width:264px;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filteredAppts.length === 0 ? `
                  <tr>
                    <td colspan="8" class="text-center" style="padding:32px; color:var(--text-secondary);">
                      No appointments found in this category.
                    </td>
                  </tr>
                ` : filteredAppts.map(a => {
                  let statusBadgeClass = "badge-neutral";
                  if (a.status === "Scheduled") statusBadgeClass = "badge-warning";
                  else if (a.status === "Confirmed") statusBadgeClass = "badge-accent";
                  else if (a.status === "Upcoming") statusBadgeClass = "badge-neutral";
                  else if (a.status === "Completed") statusBadgeClass = "badge-success";

                  return `
                    <tr>
                      <td><code>${a.id}</code></td>
                      <td>
                        <div class="patient-cell">
                          <div class="patient-avatar-sm">${a.patientName.split(" ").map(n=>n[0]).join("")}</div>
                          <div>
                            <div class="patient-meta-name">
                              <a href="#patient-detail?id=${a.patientId}" class="text-link" style="font-weight:600; color:var(--text-primary);">${a.patientName}</a>
                            </div>
                            <div class="patient-meta-sub">ID: <code>${a.patientId}</code> &bull; ${a.consultationType}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>${a.date === '2026-11-20' ? 'Today' : a.date}</strong>
                      </td>
                      <td>${a.time}</td>
                      <td>
                        <strong>${a.doctor}</strong><br>
                        <span class="secondary-info">${a.doctorRole || 'Consultant'}</span>
                      </td>
                      <td>${a.department}</td>
                      <td>
                        <span class="badge-status ${Dashboard.getStatusClass(a.status)}">
                          ${a.status}
                        </span>
                      </td>
                      <td class="text-right" style="min-width:264px;">
                        <div class="appt-actions">
                          <button class="btn btn-sm btn-primary" onclick="PatientsModule.openAppointmentDetailsModal('${a.id}')" title="View Appointment Details">
                            <i data-lucide="eye"></i> View
                          </button>
                          <button class="btn btn-sm btn-outline" onclick="Navigation.navigateTo('patient-detail', { id: '${a.patientId}' })" title="View Patient Profile">
                            <i data-lucide="user"></i> Patient
                          </button>
                          <button class="btn btn-sm btn-secondary" onclick="PatientsModule.openAppointmentHistoryModal('${a.id}')" title="View Encounter History">
                            <i data-lucide="history"></i> History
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
  },

  setAppointmentTab(tabName) {
    this.activeAppointmentTab = tabName;
    const mainContent = document.getElementById("mainContent");
    this.renderAppointments(mainContent);
    if (window.lucide) lucide.createIcons();
  },

  openAppointmentDetailsModal(apptId) {
    const data = DataStore.get();
    const a = (data.appointments || []).find(item => item.id === apptId);
    if (!a) return;

    App.openModal(
      `Appointment Details — ${a.id}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--app-bg); padding:12px 14px; border-radius:6px; margin-bottom:14px;">
          <div>
            <div style="font-weight:700; font-size:14px; color:var(--text-primary);">${a.patientName} (${a.patientId})</div>
            <div class="secondary-info">${a.age || 45} yrs / ${a.gender || 'M'} &bull; Department: ${a.department}</div>
          </div>
          <span class="badge-status ${Dashboard.getStatusClass(a.status)}">${a.status}</span>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:14px;">
          <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; background:#FFFFFF;">
            <div class="secondary-info" style="font-weight:600; margin-bottom:4px; text-transform:uppercase; font-size:10.5px;">Schedule Information</div>
            <div><strong>Date:</strong> ${a.date === '2026-11-20' ? 'Today (November 20, 2026)' : a.date}</div>
            <div><strong>Time:</strong> ${a.time}</div>
            <div><strong>Type:</strong> ${a.consultationType}</div>
          </div>

          <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; background:#FFFFFF;">
            <div class="secondary-info" style="font-weight:600; margin-bottom:4px; text-transform:uppercase; font-size:10.5px;">Assigned Physician</div>
            <div><strong>Doctor:</strong> ${a.doctor}</div>
            <div><strong>Role:</strong> ${a.doctorRole || 'Consultant Specialist'}</div>
            <div><strong>Dept:</strong> ${a.department}</div>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <label style="font-weight:600; font-size:12px; color:var(--text-primary); display:block; margin-bottom:4px;">Visit Reason / Chief Clinical Purpose</label>
          <div style="background:#FAFDFB; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; color:var(--text-primary);">
            ${a.reason || 'Routine consultation and specialist assessment.'}
          </div>
        </div>

        <div>
          <label style="font-weight:600; font-size:12px; color:var(--text-primary); display:block; margin-bottom:4px;">Nursing Clinical Preparation & Notes</label>
          <div style="background:#FAFDFB; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; color:var(--text-secondary);">
            ${a.notes || 'Ensure vital signs are charted prior to doctor arrival. Patient files and relevant diagnostic reports prepared.'}
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
      <button class="btn btn-outline" onclick="App.closeModal(); Navigation.navigateTo('patient-detail', { id: '${a.patientId}' })">
        <i data-lucide="user"></i> View Patient Profile
      </button>
      <button class="btn btn-primary" onclick="App.closeModal(); PatientsModule.openDoctorProfileModal('${a.doctor}')">
        <i data-lucide="stethoscope"></i> View Doctor Details
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  openAppointmentHistoryModal(apptId) {
    const data = DataStore.get();
    const a = (data.appointments || []).find(item => item.id === apptId);
    if (!a) return;

    const history = a.history || [
      { date: "2026-10-10", doctor: a.doctor, type: "Initial Consultation", outcome: "Baseline evaluation charted and medication prescribed." }
    ];

    App.openModal(
      `Appointment & Encounter History — ${a.patientName}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <p style="margin-bottom:12px; color:var(--text-secondary);">
          Prior encounters, completed appointments, and clinical discharge summaries for <strong>${a.patientName} (${a.patientId})</strong>:
        </p>
        <div class="table-responsive">
          <table class="portal-table">
            <thead>
              <tr><th>Date</th><th>Attending Doctor</th><th>Encounter Type</th><th>Clinical Outcome</th></tr>
            </thead>
            <tbody>
              ${history.map(h => `
                <tr>
                  <td><strong>${h.date}</strong></td>
                  <td>${h.doctor}</td>
                  <td><span class="badge" style="background:#EDF3F0; color:#2F594D;">${h.type}</span></td>
                  <td>${h.outcome}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close History</button>
      <button class="btn btn-primary" onclick="App.closeModal(); Navigation.navigateTo('patient-detail', { id: '${a.patientId}' })">
        Full Medical Record
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  openDoctorProfileModal(doctorName) {
    const data = DataStore.get();
    const doc = (data.doctors || []).find(d => d.name === doctorName) || {
      name: doctorName,
      spec: "Consultant Physician",
      dept: "Clinical Medicine",
      phone: "+1 (555) 019-2000"
    };

    App.openModal(
      `Attending Physician Profile — ${doc.name}`,
      `
      <div style="font-size:13px; line-height:1.5; text-align:center; padding:10px 0;">
        <div style="width:64px; height:64px; border-radius:50%; background:#D8E5DF; color:#2F594D; font-weight:700; font-size:22px; display:flex; align-items:center; justify-content:center; margin:0 auto 12px;">
          ${doc.name.replace("Dr. ", "").split(" ").map(n=>n[0]).join("")}
        </div>
        <h3 style="font-size:16px; margin-bottom:2px; color:var(--text-primary);">${doc.name}</h3>
        <div style="color:var(--text-secondary); margin-bottom:16px;">${doc.spec} &bull; ${doc.dept}</div>

        <div style="text-align:left; background:var(--app-bg); padding:12px 14px; border-radius:6px;">
          <div style="margin-bottom:8px;"><strong>Hospital:</strong> City General Hospital</div>
          <div style="margin-bottom:8px;"><strong>Department:</strong> ${doc.dept}</div>
          <div><strong>Direct Internal Extension:</strong> ${doc.phone || '+1 (555) 019-2831'}</div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // Fallback alias for backward compatibility
  renderQueue(container, subpage = "queue") {
    if (subpage === "appointments") {
      this.renderAppointments(container);
    } else {
      this.renderPatientQueue(container);
    }
  }
};

// Global export for window object
window.PatientsModule = PatientsModule;
