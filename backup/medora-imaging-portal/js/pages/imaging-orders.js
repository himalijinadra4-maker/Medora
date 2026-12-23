/**
 * MEDORA IMAGING PORTAL — IMAGING ORDERS MODULE
 * Displays and manages physician-ordered imaging requests (read-only clinical parameters).
 * Status-based actions:
 * - Pending Request: View Details, Schedule Appointment (only if no active appointment), Clarify Order
 * - Scheduled: View Details, View Appointment, Clarify Order (when clarification required)
 * - Awaiting Scan / In Progress: View Details, View Appointment
 * - Completed: View Details, View Report (only if authorized Verified Report exists)
 * - Cancelled: View Details
 */

window.ImagingOrdersPage = (function() {
  'use strict';

  let activeTab = 'all'; // 'all' | 'pending' | 'scheduled' | 'in-progress' | 'completed' | 'urgent'
  let pendingFilter = '';
  let searchTerm = '';
  let modalityFilter = 'all';
  let priorityFilter = 'all';
  let statusFilter = 'all';
  let doctorFilter = 'all';
  let dateRangeFilter = 'all';

  function getActiveAppointmentForOrder(order) {
    const apts = MedoraStore.getState().appointments || [];
    return apts.find(a => (a.orderId === order.id || a.id === order.appointmentId) && a.status !== 'Cancelled') || null;
  }

  function hasAuthorizedReport(order, consent) {
    if (!consent || !consent.isAuthorized) return null;
    const studies = MedoraStore.getState().studies || [];
    const study = studies.find(s => s.orderId === order.id && s.reportStatus === 'Verified Report' && s.reportId);
    return study || null;
  }

  function render(container, params = {}) {
    if (params && params.orderId) {
      renderOrderDetails(container, params.orderId);
      return;
    }
    if (params && params.preserveFilters) {
      // Preserve active user filters during in-page tab/filter interactions
    } else if (params && (params.tab || params.date || params.priority)) {
      activeTab = ['authorization', 'verification', 'clarification'].includes(params.tab) ? 'pending' : params.tab === 'urgent' ? 'all' : params.tab || 'all';
      pendingFilter = activeTab === 'pending' && params.tab !== 'pending' ? params.tab : '';
      searchTerm = '';
      modalityFilter = 'all';
      priorityFilter = params.priority || (params.tab === 'urgent' ? 'urgent' : 'all');
      statusFilter = 'all';
      doctorFilter = 'all';
      dateRangeFilter = params.date || 'all';
    } else {
      activeTab = 'all';
      pendingFilter = '';
      searchTerm = '';
      modalityFilter = 'all';
      priorityFilter = 'all';
      statusFilter = 'all';
      doctorFilter = 'all';
      dateRangeFilter = 'all';
    }

    const state = MedoraStore.getState();
    const orders = state.imagingOrders || [];
    const doctors = MedoraData.orderingDoctors || [];
    const localToday = MedoraData.getRelDate ? MedoraData.getRelDate(0) : MedoraData.today;
    const localYesterday = MedoraData.getRelDate ? MedoraData.getRelDate(-1) : MedoraData.yesterday;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    let filtered = orders.filter(o => {
      if (activeTab === 'incoming' && (o.orderStatus !== 'Pending Request' || o.receivedAt || !['Not Required', 'Authorized'].includes(ImagingWorkflow.authorization(o)))) return false;
      if (activeTab === 'pending' && pendingFilter === 'authorization' && ImagingWorkflow.authorization(o) !== 'Pending') return false;
      if (activeTab === 'pending' && pendingFilter === 'verification' && (!o.receivedAt || o.verificationStatus === 'Verified')) return false;
      if (activeTab === 'pending' && pendingFilter === 'clarification' && !o.clarificationRequired) return false;
      if (activeTab === 'pending' && o.orderStatus !== 'Pending Request') return false;
      if (activeTab === 'scheduled' && o.orderStatus !== 'Scheduled' && o.orderStatus !== 'Awaiting Scan') return false;
      if (activeTab === 'in-progress' && o.orderStatus !== 'In Progress') return false;
      if (activeTab === 'completed' && o.orderStatus !== 'Completed') return false;
      if (activeTab === 'urgent' && o.priority !== 'Urgent' && o.priority !== 'STAT') return false;

      if (modalityFilter !== 'all' && o.modality !== modalityFilter) return false;
      if (priorityFilter === 'urgent' ? !['Urgent', 'STAT'].includes(o.priority) : priorityFilter !== 'all' && o.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && ImagingWorkflow.orderLifecycle(o) !== statusFilter) return false;
      if (doctorFilter !== 'all' && o.orderingDoctor !== doctorFilter) return false;
      if (dateRangeFilter === 'today' && o.orderDate !== localToday) return false;
      if (dateRangeFilter === 'yesterday' && o.orderDate !== localYesterday) return false;

      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const match =
          o.id.toLowerCase().includes(q) ||
          o.patientName.toLowerCase().includes(q) ||
          o.mrn.toLowerCase().includes(q) ||
          o.examination.toLowerCase().includes(q) ||
          o.orderingDoctor.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Imaging Orders</h1>
          <p class="page-subtitle">Doctor orders and nurse requests. Review clinical authorization, receive orders, and verify them for scheduling.</p>
        </div>

      </div>

      <div class="tabs-header">
        ${[["all","All Orders"],["incoming","Incoming Orders"],["pending","Pending Requests"],["scheduled","Scheduled"],["completed","Completed"]].map(([id,label]) =>
          `<button type="button" class="tab-btn ${activeTab === id ? "active" : ""}" data-otab="${id}">${label}</button>`).join("")}
      </div>
      ${activeTab === "pending" ? `<div class="tabs-header" aria-label="Pending requests">
        ${[["","All Pending"],["authorization","Pending Authorization"],["verification","Pending Verification"],["clarification","Pending Clarification"]].map(([id,label]) =>
          `<button type="button" class="tab-btn ${pendingFilter === id ? "active" : ""}" data-pending-order="${id}">${label}</button>`).join("")}
      </div>` : ""}

      <div class="card" style="margin-bottom:18px; padding:14px 18px;">
        <div class="filter-bar" style="margin-bottom:0;">
          <div class="search-input-wrapper" style="min-width:250px;">
            <span class="search-icon">${ic('search')}</span>
            <input type="text" class="form-control" id="orders-search-input" placeholder="Search Order ID, patient, MRN, exam or doctor..." value="${esc(searchTerm)}" />
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <select class="form-control" id="orders-modality-filter" style="width:auto; min-width:135px; height:36px;">
              <option value="all" ${modalityFilter === 'all' ? 'selected' : ''}>All Modalities</option>
              ${MedoraData.modalities.map(m => `<option value="${m}" ${modalityFilter === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
            <select class="form-control" id="orders-priority-filter" style="width:auto; min-width:115px; height:36px;">
                <option value="urgent" ${priorityFilter === "urgent" ? "selected" : ""}>Urgent and STAT</option>
              <option value="all" ${priorityFilter === 'all' ? 'selected' : ''}>All Priorities</option>
              <option value="STAT" ${priorityFilter === 'STAT' ? 'selected' : ''}>STAT</option>
              <option value="Urgent" ${priorityFilter === 'Urgent' ? 'selected' : ''}>Urgent</option>
              <option value="Routine" ${priorityFilter === 'Routine' ? 'selected' : ''}>Routine</option>
            </select>
            <select class="form-control" id="orders-status-filter" style="width:auto; min-width:135px; height:36px;">
                ${[['all','All Statuses'], ...['Ordered','Authorized','Received','Scheduled','Patient Arrived','In Progress','Scan Completed','Ready for Reporting','Reporting','Final Report','Cancelled'].map(label => [label,label])].map(([value,label]) => `<option value="${value}" ${statusFilter === value ? 'selected' : ''}>${label}</option>`).join('')}
              </select>
            <select class="form-control" id="orders-date-filter" style="width:auto; min-width:120px; height:36px;">
              <option value="all" ${dateRangeFilter === 'all' ? 'selected' : ''}>All Dates</option>
              <option value="today" ${dateRangeFilter === 'today' ? 'selected' : ''}>Today</option>
              <option value="yesterday" ${dateRangeFilter === 'yesterday' ? 'selected' : ''}>Yesterday</option>
            </select>
            <select class="form-control" id="orders-doctor-filter" style="width:auto; min-width:145px; height:36px;">
              <option value="all" ${doctorFilter === 'all' ? 'selected' : ''}>All Ordering Doctors</option>
              ${doctors.map(d => `<option value="${d.name}" ${doctorFilter === d.name ? 'selected' : ''}>${d.name}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient Name / MRN</th>
                <th>Requested Examination</th>
                <th>Ordering Doctor</th>
                <th>Order Date</th>
                <th>Priority</th>
                <th>Consent Status</th>
                <th>Order Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No imaging orders match your active filters.</td></tr>
              ` : filtered.map(o => {
                const consent = MedoraStore.getPatientConsentState(o.patientId);
                return `
                  <tr>
                    <td class="text-mono semibold" style="font-size:11.5px;">${esc(o.id)}</td>
                    <td>
                      ${MedoraComponents.renderPatientNameLink(o.patientName, o.patientId)}
                      <div class="text-sub">${esc(o.mrn)}</div>
                    </td>
                    <td style="max-width:165px;">
                      <div class="semibold">${esc(o.examination)}</div>
                      <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:2px;">
                        <span class="tag-chip" style="font-size:10px;">${esc(o.modality)}</span>
                        <span class="tag-chip" style="font-size:10px;">${o.encounterType === 'IPD' ? 'IPD' : 'OPD'}</span>
                        ${o.isEmergency ? `<span class="badge badge-warning" style="font-size:9.5px;">Emergency</span>` : ''}
                      </div>
                    </td>
                    <td>${esc(o.orderingDoctor)}</td>
                    <td style="white-space:nowrap;">${esc(o.orderDate)} · ${esc(o.orderTime)}</td>
                    <td>${MedoraComponents.renderBadge(o.priority)}</td>
                    <td>${MedoraComponents.renderBadge(consent.status)}</td>
                    <td>${MedoraComponents.renderBadge(ImagingWorkflow.orderLifecycle(o))}</td>
                    <td style="text-align:right;">${renderOrderActions(o, consent)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    attachListListeners(container);
  }

  function renderOrderActions(o, consent) {
    const activeApt = getActiveAppointmentForOrder(o);
    const authorizedStudy = hasAuthorizedReport(o, consent);
    const buttons = [
      `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-orders?orderId=${o.id}')">View Details</button>`
    ];

    if (o.orderStatus === 'Pending Request') {
      if (!activeApt && ImagingWorkflow.canSchedule(o)) {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?scheduleOrder=${o.id}')">Schedule Appointment</button>`);
      } else if (activeApt) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${activeApt.id}')">View Appointment</button>`);
      }
      buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="ImagingOrdersPage.openClarifyModal('${o.id}')">Clarify Order</button>`);
    } else if (o.orderStatus === 'Scheduled') {
      if (activeApt) {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${activeApt.id}')">View Appointment</button>`);
      } else {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?scheduleOrder=${o.id}')">Schedule Appointment</button>`);
      }
      if (!consent.isAuthorized || o.clarificationRequired) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="ImagingOrdersPage.openClarifyModal('${o.id}')">Clarify Order</button>`);
      }
    } else if (o.orderStatus === 'Awaiting Scan' || o.orderStatus === 'In Progress') {
      if (activeApt) {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${activeApt.id}')">View Appointment</button>`);
      }
    } else if (o.orderStatus === 'Completed') {
      if (authorizedStudy) {
        buttons.push(`<button type="button" class="btn btn-mint btn-sm" onclick="ImagingWorkflow.viewFinalReport('${authorizedStudy.id}')">View Report</button>`);
      }
    }
    if (o.orderStatus === 'Pending Request' && ['Not Required', 'Authorized'].includes(ImagingWorkflow.authorization(o))) {
      if (!o.receivedAt) buttons.push(`<button class="btn btn-secondary btn-sm" onclick="ImagingWorkflow.receiveOrder('${o.id}')">Receive Order</button>`);
      else if (o.verificationStatus !== 'Verified') buttons.push(`<button class="btn btn-secondary btn-sm" onclick="ImagingWorkflow.verifyOrder('${o.id}')">Verify Order</button>`);
    }

    return `<div class="table-actions" style="justify-content:flex-end;">${buttons.join('')}</div>`;
  }

  function attachListListeners(container) {
    container.querySelectorAll('[data-otab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-otab');
        pendingFilter = '';
        render(container, { preserveFilters: true });
      };
    });

    container.querySelectorAll('[data-pending-order]').forEach(btn => {
      btn.onclick = () => { pendingFilter = btn.dataset.pendingOrder; render(container, { preserveFilters: true }); };
    });

    const searchInp = container.querySelector('#orders-search-input');
    if (searchInp) {
      searchInp.oninput = (e) => {
        searchTerm = e.target.value;
        render(container, { preserveFilters: true });
      };
    }

    const bindSelect = (id, setter) => {
      const el = container.querySelector(id);
      if (el) el.onchange = (e) => { setter(e.target.value); render(container, { preserveFilters: true }); };
    };
    bindSelect('#orders-modality-filter', v => { modalityFilter = v; });
    bindSelect('#orders-priority-filter', v => { priorityFilter = v; });
    bindSelect('#orders-status-filter', v => { statusFilter = v; });
    bindSelect('#orders-date-filter', v => { dateRangeFilter = v; });
    bindSelect('#orders-doctor-filter', v => { doctorFilter = v; });
  }

  function renderOrderDetails(container, orderId) {
    const state = MedoraStore.getState();
    const order = (state.imagingOrders || []).find(o => o.id === orderId);
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;

    if (!order) {
      container.innerHTML = `
        <div class="card" style="padding:36px; text-align:center;">
          <h3>Imaging Order Not Found</h3>
          <button type="button" class="btn btn-primary" style="margin-top:12px;" onclick="MedoraRouter.navigate('imaging-orders')">Back to Imaging Orders</button>
        </div>
      `;
      return;
    }

    const patient = (state.patients || []).find(p => p.id === order.patientId) || { id: order.patientId, name: order.patientName, mrn: order.mrn, age: null, gender: 'Unknown' };
    const consent = MedoraStore.getPatientConsentState(order.patientId);
    const historyAuthorized = MedoraStore.hasClinicalAccess(order, 'Relevant Clinical History');
    const previousReportsAuthorized = MedoraStore.hasClinicalAccess(order, 'Previous Imaging Reports');
    const previousStudiesAuthorized = MedoraStore.hasClinicalAccess(order, 'Previous Imaging Studies');
    const allergyAuthorized = consent.isAuthorized || MedoraStore.hasClinicalAccess(order, 'Allergies');
    if (historyAuthorized || previousReportsAuthorized || previousStudiesAuthorized || (!consent.isAuthorized && allergyAuthorized)) {
      MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Authorized Clinical Record Viewed',
        recordId: order.id, module: 'Imaging Orders', details: 'Scoped access used for ' +
          [historyAuthorized && 'Relevant Clinical History', previousReportsAuthorized && 'Previous Imaging Reports',
            previousStudiesAuthorized && 'Previous Imaging Studies', !consent.isAuthorized && allergyAuthorized && 'Allergies'].filter(Boolean).join(', ') });
    }
    const extAccess = MedoraStore.getExternalImagingAccess(order.patientId);
    const activeApt = getActiveAppointmentForOrder(order);
    const admission = MedoraStore.getAdmissionForOrder(order);
    const study = (state.studies || []).find(s => s.orderId === order.id) || null;
    const verif = (state.verifications || {})[order.id] || null;
    const docMeta = (MedoraData.orderingDoctors || []).find(d => d.name === order.orderingDoctor) || {};
    const authorizedStudy = hasAuthorizedReport(order, consent);
    const prevStudies = (state.studies || []).filter(s => s.patientId === order.patientId && s.reportStatus === 'Verified Report');
    const prevHistory = patient.lastImagingHistory || [];
    const encounterLabel = order.encounterType === 'IPD' ? 'Inpatient — IPD' : 'Outpatient — OPD';
    const verifLabel = verif ? verif.status : 'Pending Verification';

    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.goBack('imaging-orders')">
          ${ic('chevronLeft')} ${esc(MedoraRouter.getPreviousRouteLabel('Back to Imaging Orders'))}
        </button>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${order.orderStatus !== 'Completed' && order.orderStatus !== 'Cancelled' ? `
            <button type="button" class="btn btn-secondary btn-sm" onclick="ImagingOrdersPage.openClarifyModal('${order.id}')">
              ${ic('messages-alerts')} Clarify Order
            </button>
          ` : ''}
          ${activeApt ? `
            <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${activeApt.id}')">
              ${ic('appointments')} View Appointment (${esc(activeApt.id)})
            </button>
          ` : (ImagingWorkflow.canSchedule(order) ? `
            <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?scheduleOrder=${order.id}')">
              ${ic('appointments')} Schedule Appointment
            </button>
          ` : '')}
          ${study ? `
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-reports?studyId=${study.id}&mode=exam')">
              ${ic('imaging-reports')} View Examination
            </button>
          ` : ''}
          ${order.orderStatus === 'Completed' && authorizedStudy ? `
            <button type="button" class="btn btn-mint btn-sm" onclick="ImagingWorkflow.viewFinalReport('${authorizedStudy.id}')">
              ${ic('fileText')} View Report
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Patient Information Header Card (Aligned with MEDORA Doctor Portal) -->
      <div class="card" style="margin-bottom:20px; padding:18px 22px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:16px;">
            ${MedoraComponents.renderAvatar(patient.name || order.patientName, null, 54)}
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h1 style="font-size:20px; margin:0; font-weight:700;">${MedoraComponents.renderPatientNameLink(order.patientName, order.patientId)}</h1>
                <span class="text-mono" style="font-size:12.5px; font-weight:600; color:var(--text-primary); background:#F3F4F6; padding:2px 8px; border-radius:4px;">${esc(order.mrn)}</span>
                <span class="tag-chip" style="font-size:11px; background:#EEF3F0; color:var(--text-primary); font-weight:600;">${esc(encounterLabel)}</span>
                ${order.isEmergency || patient.isEmergencyTemp ? '<span class="badge badge-warning" style="font-size:11px;">Emergency / Temp ID</span>' : ''}
                ${MedoraComponents.renderBadge(verifLabel)}
                ${MedoraComponents.renderBadge(order.priority)}
              </div>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:6px; line-height:1.5;">
                ${MedoraComponents.renderPatientIdsBadgeLine(patient)} ·
                ${esc(MedoraComponents.formatPatientAgeDob(patient))} ·
                Gender: <strong>${esc(patient.gender || 'Unknown')}</strong> ·
                Contact: <strong>${!consent.isAuthorized ? 'Masked (Restricted Consent)' : esc(patient.phone || 'Unavailable')}</strong> ·
                Hospital: <strong>${esc(patient.facility || 'St. Jude Medical Center')}</strong>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; text-transform:uppercase; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Consent &amp; Order Status</div>
            <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
              ${MedoraComponents.renderBadge(consent.status)}
              ${MedoraComponents.renderBadge(ImagingWorkflow.orderLifecycle(order))}
            </div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">Order: <span class="text-mono semibold">${esc(order.id)}</span></div>
          </div>
        </div>
      </div>

      ${!consent.isAuthorized ? `
        <div class="masked-data-notice" style="margin-bottom:18px; background:${consent.isRestricted || consent.isExpired ? 'var(--critical-bg)' : 'var(--warning-bg)'}; border-color:${consent.isRestricted || consent.isExpired ? '#FECACA' : '#FDE68A'}; color:${consent.isRestricted || consent.isExpired ? 'var(--critical-text)' : 'var(--warning-text)'};">
          <span><strong>Consent Notice (${esc(consent.status)}):</strong> Protected clinical history, allergies, and prior reports are restricted until authorized by the patient.</span>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consent-management')">Open Consent Management</button>
        </div>
      ` : ''}

      <div class="patient-overview-grid">
        <!-- 1. Imaging Order Information -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('imaging-orders')} Imaging Order Information</div>
            <span class="tag-chip">Read-Only Physician Order</span>
          </div>
          <div style="font-size:12.5px; line-height:1.8;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
              <div><strong>Imaging Order ID:</strong> <span class="text-mono">${esc(order.id)}</span></div>
              <div><strong>Encounter:</strong> ${esc(order.encounterId)}</div><div><strong>Request Source:</strong> ${esc(order.requestSource || "Doctor Portal")} · ${esc(order.requestingNurse || order.orderingDoctor)}</div><div><strong>Authorization:</strong> ${esc(ImagingWorkflow.authorization(order))} · ${esc(order.authorizedAt || "—")}</div><div><strong>Order Verification:</strong> ${esc(order.verificationStatus || "Pending")} · ${esc(order.verifiedBy || "—")} · ${esc(order.verifiedAt || "—")}</div><div><strong>Order Status:</strong> ${MedoraComponents.renderBadge(ImagingWorkflow.orderLifecycle(order))}</div>
              <div><strong>Requested Exam:</strong> ${esc(order.examination)}</div>
              <div><strong>Modality / Region:</strong> ${esc(order.modality)} · ${esc(order.bodyRegion)}</div>
              <div><strong>Ordering Doctor:</strong> ${esc(order.orderingDoctor)}</div>
              <div><strong>Ordering Dept:</strong> ${esc(docMeta.department || 'Referring Clinical Dept')}</div>
              <div><strong>Order Date &amp; Time:</strong> ${esc(order.orderDate)} ${esc(order.orderTime || '')}</div>
              <div><strong>Priority:</strong> ${MedoraComponents.renderBadge(order.priority)}</div>
            </div>
            <div style="margin-top:8px;"><strong>Clinical Indication:</strong> ${!consent.isAuthorized ? `<span class="clinical-restricted-mask">Masked — Restricted Consent</span>` : esc(order.clinicalIndication)}</div>
            ${order.specialInstructions ? `<div style="margin-top:4px;"><strong>Special Instructions:</strong> ${esc(order.specialInstructions)}</div>` : ''}
          </div>
        </div>

        <!-- 2. Relevant Clinical & Safety Information -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('shield')} Relevant Clinical &amp; Safety Information</div>
            ${MedoraComponents.renderBadge(consent.status)}
          </div>
          <div style="font-size:12.5px; line-height:1.8;">
            <div><button type="button" class="btn btn-secondary btn-sm" onclick="ImagingWorkflow.requestClinicalAccess('${order.id}')">Request Clinical Access</button></div>
            <div><strong>Relevant Medical History:</strong> ${!historyAuthorized ? `<span class="clinical-restricted-mask">Masked — scoped clinical access required</span>` : esc(order.relevantMedicalInfo || patient.medicalSummary || 'Not Available')}</div>
            <div><strong>Relevant Allergies:</strong>
              ${!allergyAuthorized
                ? `<span class="clinical-restricted-mask">Masked — Scoped access required</span>`
                : `<span style="color:${(order.sharedAllergies || '').toLowerCase().includes('contrast') ? 'var(--critical)' : 'var(--text-primary)'}; font-weight:600;">${esc(order.sharedAllergies || (patient.allergies || []).join(', ') || 'Not Available')}</span>`
              }
            </div>
            <div><strong>Contrast Requirement:</strong> <span class="semibold">${esc(order.contrastRequired || 'None')}</span></div>
            <div><strong>Clinical Precautions:</strong> ${esc(consent.isAuthorized && patient.pregnancyStatus ? `Pregnancy Check: ${patient.pregnancyStatus}` : 'Standard Radiation / Contrast Safety Protocol')}</div>
            <div style="margin-top:6px; padding:8px 10px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              <strong>Patient Preparation Requirements:</strong> ${esc(order.preparationInstructions || 'Follow standard modality preparation.')}
            </div>
          </div>
        </div>

        <!-- 3. Appointment & Examination Information -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('appointments')} Appointment &amp; Examination Information</div>
            ${activeApt ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${activeApt.id}')">Open Appointment</button>` : ''}
          </div>
          <div style="font-size:12.5px; line-height:1.8;">
            ${activeApt ? `
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                <div><strong>Appointment ID:</strong> <span class="text-mono">${esc(activeApt.id)}</span></div>
                <div><strong>Date &amp; Time:</strong> ${esc(activeApt.date)} at ${esc(activeApt.time)}</div>
                <div><strong>Imaging Room:</strong> ${esc(activeApt.room)}</div>
                <div><strong>Assigned Technician:</strong> ${esc(activeApt.technician)}</div>
                <div><strong>Assigned Radiologist:</strong> ${esc((study && study.radiologist) || 'Pending Assignment')}</div>
                <div><strong>Check-in Status:</strong> ${MedoraComponents.renderBadge(activeApt.checkInStatus)}</div>
                <div><strong>Verification Status:</strong> ${MedoraComponents.renderBadge(verifLabel)}</div>
                <div><strong>Examination Status:</strong> ${MedoraComponents.renderBadge((study && study.studyStatus) || activeApt.status)}</div>
              </div>
            ` : `<div class="text-sub">No active imaging appointment linked to this order yet.</div>`}
          </div>
        </div>

        ${order.encounterType === 'IPD' ? `
          <!-- 4. Inpatient Admission Information (Read-Only, IPD Only) -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">${ic('user')} Inpatient Admission Information</div>
              <span class="tag-chip">Read-Only</span>
            </div>
            <div style="font-size:12.5px; line-height:1.8;">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                <div><strong>Admission ID:</strong> <span class="text-mono semibold">${esc(order.admissionId || (admission && admission.id) || '—')}</span></div>
                <div><strong>Admission Date:</strong> ${esc((admission && admission.admissionDate) || '—')}</div>
                <div><strong>Ward:</strong> ${esc((admission && admission.ward) || '—')}</div>
                <div><strong>Room:</strong> ${esc((admission && admission.room) || '—')}</div>
                <div><strong>Bed:</strong> ${esc((admission && admission.bed) || '—')}</div>
                <div><strong>Assigned Doctor:</strong> ${esc(order.orderingDoctor)}</div>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="card">
          <div class="card-header"><div class="card-title">${ic('clock')} Previous Imaging History & Reports</div></div>
          ${!previousReportsAuthorized && !previousStudiesAuthorized ? `
            <div class="masked-data-notice"><span>Prior imaging history and reports require scoped clinical access.</span></div>
          ` : `
            <div>
              ${prevHistory.length === 0 && prevStudies.length === 0 ? `<div class="text-sub">No prior imaging history or reports recorded.</div>` : `
                ${prevHistory.map(h => `
                  <div style="padding:7px 0; border-bottom:1px solid var(--border-light); font-size:12px;">
                    <div class="semibold">${esc(h.exam)} <span class="tag-chip">${esc(h.modality)}</span></div>
                    <div class="text-sub">${esc(h.date)} · ${esc(previousReportsAuthorized ? h.result : 'Report result restricted')} (<span class="text-mono">${esc(previousReportsAuthorized ? h.reportId : '—')}</span>)</div>
                  </div>
                `).join('')}
                ${prevStudies.map(s => `
                  <div style="padding:7px 0; border-bottom:1px solid var(--border-light); font-size:12px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                      <div class="semibold">${esc(s.examination)}</div>
                      <div class="text-sub">${esc(s.examDate)} · <span class="text-mono">${esc(previousReportsAuthorized ? s.reportId : '—')}</span> · Verified</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('imaging-reports?studyId=${s.id}&mode=report')">View Report</button>
                  </div>
                `).join('')}
              `}
              ${extAccess.totalExternalCount > 0 ? (
                extAccess.isExternalAuthorized ? `
                  <div style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border-color);">
                    <div class="semibold" style="font-size:12px; margin-bottom:4px;">Authorized External Imaging Records (${esc(extAccess.homeFacilityName)})</div>
                    ${extAccess.authorizedRecords.map(r => `
                      <div style="padding:6px 0; font-size:12px;">
                        <div class="semibold">${esc(r.examination)} <span class="tag-chip">${esc(r.modality)}</span></div>
                        <div class="text-sub">${esc(r.examDate)} · ${esc(r.reportId)} · ${esc(r.impression)}</div>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div class="masked-data-notice" style="margin-top:10px;">
                    <span>${esc(extAccess.restrictedNotice)}</span>
                  </div>
                `
              ) : ''}
            </div>
          `}
        </div>

        <div class="card overview-span-2">
          <div class="card-header"><div class="card-title">${ic('clock')} Order Activity History</div></div>
          <div>
            ${(order.activityHistory || []).map(h => `
              <div style="padding:8px 0; border-bottom:1px solid var(--border-light); font-size:12px;">
                <div class="semibold">${esc(h.event)}</div>
                <div class="text-sub">${esc(h.actor)} · ${esc(h.time)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function openClarifyModal(orderId) {
    if (MedoraStore.isTechnician()) return;
    const order = (MedoraStore.getState().imagingOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const esc = MedoraComponents.escapeHtml;

    MedoraComponents.openModal({
      title: `Clarify Imaging Order — ${order.id}`,
      size: 'lg',
      bodyHtml: `
        <form id="clarify-order-form">
          <div class="form-grid" style="margin-bottom:4px;">
            <div class="form-group">
              <label class="form-label">Patient Name & MRN</label>
              <input type="text" class="form-control" value="${esc(order.patientName)} (${esc(order.mrn)})" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Imaging Order ID</label>
              <input type="text" class="form-control text-mono" value="${esc(order.id)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Ordering Doctor</label>
              <input type="text" class="form-control" value="${esc(order.orderingDoctor)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Requested Examination (Read-Only)</label>
              <input type="text" class="form-control" value="${esc(order.examination)} (${esc(order.modality)})" readonly />
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Clarification Reason <span class="required">*</span></label>
              <select class="form-control" id="clarify-reason" required>
                <option value="Contrast Protocol / Renal Safety Clarification">Contrast Protocol / Renal Safety Clarification</option>
                <option value="Clinical Indication / Body Region Confirmation">Clinical Indication / Body Region Confirmation</option>
                <option value="Pregnancy / Modality Safety Check">Pregnancy / Modality Safety Check</option>
                <option value="Allergy Precaution / Alternative Modality">Allergy Precaution / Alternative Modality</option>
                <option value="Consent / Authorization Clarification">Consent / Authorization Clarification</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Additional Clinical Information Required</label>
              <input type="text" class="form-control" id="clarify-extra-info" placeholder="e.g. Latest serum creatinine/eGFR, laterality, implant details" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Message / Notes to Ordering Doctor <span class="required">*</span></label>
            <textarea class="form-control" id="clarify-message" rows="3" placeholder="Enter clarification questions for the ordering physician..." required></textarea>
          </div>
          <div class="form-hint">Imaging staff cannot directly modify the physician's order. This request is routed to Messages & Alerts (Simulated Doctor Communication).</div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-send-clarification">${MedoraComponents.getIcon('send')} Send Clarification Request</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-send-clarification').onclick = () => {
          const reason = overlay.querySelector('#clarify-reason').value;
          const extra = overlay.querySelector('#clarify-extra-info').value.trim();
          const msg = overlay.querySelector('#clarify-message').value.trim();
          if (!msg) {
            MedoraComponents.showToast('Please enter a clarification message or notes.', 'warning');
            return;
          }
          const combined = extra ? `${msg} | Required Info: ${extra}` : msg;
          order.clarificationRequired = true;
          MedoraStore.sendClarificationToDoctor(order.orderingDoctor, order.id, order.patientName, reason, combined);
          MedoraStore.addNotification({
            type: 'Doctor Message',
            title: `Order Clarification Sent (${order.id})`,
            message: `Sent to ${order.orderingDoctor}: ${reason}`,
            route: 'messages-alerts'
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Clarification request sent to ${order.orderingDoctor} and logged in Messages & Alerts (Simulated).`, 'success');
          const c = document.getElementById('page-content');
          if (c) {
            if (window.location.hash.includes('orderId=')) renderOrderDetails(c, order.id);
            else render(c);
          }
        };
      }
    });
  }

  return { render, openClarifyModal };
})();
