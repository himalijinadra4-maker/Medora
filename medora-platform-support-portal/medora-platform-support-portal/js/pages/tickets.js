/**
 * MEDORA PLATFORM SUPPORT PANEL — TICKET MANAGEMENT MODULE (PSUP-P1-003)
 */

window.TicketsPage = (function() {
  'use strict';

  let activeTab = 'all';
  let searchQuery = '';
  let priorityFilter = 'all';

  function render(container, params = {}) {
    if (params.id) {
      renderTicketDetail(container, params.id);
      return;
    }
    if (params.tab) {
      activeTab = params.tab;
    }

    const allTickets = MedoraStore.getTickets();
    const myName = MedoraStore.getProfile().name;

    const counts = {
      all: allTickets.length,
      unassigned: allTickets.filter(t => (t.assignedTo === 'Unassigned' || t.status === 'New') && !['Resolved', 'Closed'].includes(t.status)).length,
      mine: allTickets.filter(t => t.assignedTo.includes(myName) && !['Resolved', 'Closed'].includes(t.status)).length,
      inprogress: allTickets.filter(t => ['In Progress', 'Waiting for User', 'Assigned'].includes(t.status)).length,
      escalated: allTickets.filter(t => t.status === 'Escalated').length,
      resolved: allTickets.filter(t => ['Resolved', 'Closed'].includes(t.status)).length
    };

    const filtered = allTickets.filter(t => {
      if (activeTab === 'unassigned' && ((t.assignedTo !== 'Unassigned' && t.status !== 'New') || ['Resolved', 'Closed'].includes(t.status))) return false;
      if (activeTab === 'mine' && (!t.assignedTo.includes(myName) || ['Resolved', 'Closed'].includes(t.status))) return false;
      if (activeTab === 'inprogress' && !['In Progress', 'Waiting for User', 'Assigned'].includes(t.status)) return false;
      if (activeTab === 'escalated' && t.status !== 'Escalated') return false;
      if (activeTab === 'resolved' && !['Resolved', 'Closed'].includes(t.status)) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!t.id.toLowerCase().includes(q) && !t.title.toLowerCase().includes(q) && !t.reportedBy.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Ticket Management</h1>
          <div class="text-sub" style="margin-top:4px;">Receive, assign, investigate, escalate, resolve and close technical support issues.</div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" onclick="TicketsPage.openCreateModal()">
            ${MedoraComponents.getIcon('plus')} Create Support Ticket
          </button>
        </div>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'all' ? 'active' : ''}" onclick="TicketsPage.setTab('all')">All Tickets <span class="tab-count">${counts.all}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'unassigned' ? 'active' : ''}" onclick="TicketsPage.setTab('unassigned')">Unassigned <span class="tab-count">${counts.unassigned}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'mine' ? 'active' : ''}" onclick="TicketsPage.setTab('mine')">My Tickets <span class="tab-count">${counts.mine}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'inprogress' ? 'active' : ''}" onclick="TicketsPage.setTab('inprogress')">In Progress <span class="tab-count">${counts.inprogress}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'escalated' ? 'active' : ''}" onclick="TicketsPage.setTab('escalated')">Escalated <span class="tab-count">${counts.escalated}</span></button>
        <button type="button" class="tab-btn ${activeTab === 'resolved' ? 'active' : ''}" onclick="TicketsPage.setTab('resolved')">Resolved &amp; Closed <span class="tab-count">${counts.resolved}</span></button>
      </div>

      <div class="filter-bar">
        <input type="text" class="filter-input" value="${searchQuery}" placeholder="Search ticket ID, title, reporter, category..." oninput="TicketsPage.setSearch(this.value)" />
        <select class="filter-select" onchange="TicketsPage.setPriority(this.value)">
          <option value="all">All Priorities</option>
          <option value="Critical" ${priorityFilter === 'Critical' ? 'selected' : ''}>Critical</option>
          <option value="High" ${priorityFilter === 'High' ? 'selected' : ''}>High</option>
          <option value="Medium" ${priorityFilter === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="Low" ${priorityFilter === 'Low' ? 'selected' : ''}>Low</option>
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Issue Title</th>
                <th>Source</th>
                <th>Reported By</th>
                <th>Facility</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Assigned To</th>
                <th>SLA Status</th>
                <th>Ticket Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(t => `
                <tr>
                  <td class="text-mono semibold">${t.id}</td>
                  <td class="truncate" style="max-width:190px;" title="${t.title}">${t.title}</td>
                  <td><span class="tag-chip">${t.source || 'User Reported'}</span></td>
                  <td>${t.reportedBy}</td>
                  <td>${t.facility}</td>
                  <td>${t.category}</td>
                  <td>${MedoraComponents.renderBadge(t.priority)}</td>
                  <td>${t.assignedTo}</td>
                  <td>${MedoraComponents.renderBadge(t.slaStatus)}</td>
                  <td>${MedoraComponents.renderBadge(t.status)}</td>
                  <td style="text-align:right; white-space:nowrap;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${t.id}')">View</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="11" class="text-sub">No tickets match the current filter.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildStatusActions(t) {
    const primary = [];
    const secondary = [];

    if (t.status === 'New') {
      primary.push(`<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.openAssignModal('${t.id}', 'Assign Ticket')">Assign Ticket</button>`);
    } else if (t.status === 'Assigned' || t.status === 'Reopened') {
      primary.push(`<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.changeStatus('${t.id}', 'In Progress', 'Investigation Started')">Start Investigation</button>`);
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.openReassignModal('${t.id}')">Reassign</button>`);
    } else if (t.status === 'In Progress') {
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.openNoteModal('${t.id}')">Add Investigation Note</button>`);
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.openRequestInfoModal('${t.id}')">Request Additional Information</button>`);
      primary.push(`<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.openResolveModal('${t.id}')">Mark as Resolved</button>`);
      secondary.push({ label: 'Add Internal Comment', fn: `TicketsPage.openCommentModal('${t.id}')` });
      secondary.push({ label: 'Send Update to Reporter', fn: `TicketsPage.openReporterUpdateModal('${t.id}')` });
      secondary.push({ label: 'Reassign Ticket', fn: `TicketsPage.openReassignModal('${t.id}')` });
      secondary.push({ label: 'Escalate Ticket', fn: `TicketsPage.openEscalateModal('${t.id}')` });
    } else if (t.status === 'Waiting for User') {
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.viewRequestedInfo('${t.id}')">View Requested Information</button>`);
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.openRecordResponseModal('${t.id}')">Record User Response</button>`);
      primary.push(`<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.changeStatus('${t.id}', 'In Progress', 'Investigation Resumed')">Resume Investigation</button>`);
      secondary.push({ label: 'Send Reminder', fn: `TicketsPage.sendReminder('${t.id}')` });
    } else if (t.status === 'Escalated') {
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.viewEscalationDetails('${t.id}')">View Escalation Details</button>`);
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.openNoteModal('${t.id}')">Add Investigation Note</button>`);
      primary.push(`<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.openResolveModal('${t.id}')">Mark as Resolved</button>`);
      secondary.push({ label: 'Update Progress', fn: `TicketsPage.openReporterUpdateModal('${t.id}')` });
      secondary.push({ label: 'Reassign Ticket', fn: `TicketsPage.openReassignModal('${t.id}')` });
    } else if (t.status === 'Resolved') {
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.viewResolutionDetails('${t.id}')">View Resolution</button>`);
      primary.push(`<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.openCloseModal('${t.id}')">Close Ticket</button>`);
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.changeStatus('${t.id}', 'Reopened', 'Ticket Reopened')">Reopen Ticket</button>`);
    } else if (t.status === 'Closed') {
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="TicketsPage.viewResolutionDetails('${t.id}')">View Details</button>`);
      primary.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('tkt-activity-card').scrollIntoView({behavior:'smooth'})">View Activity History</button>`);
      primary.push(`<button type="button" class="btn btn-outline-dark btn-sm" onclick="TicketsPage.changeStatus('${t.id}', 'Reopened', 'Ticket Reopened')">Reopen Ticket</button>`);
    }

    let moreHtml = '';
    if (secondary.length) {
      moreHtml = `
        <div class="profile-dropdown-wrap" style="position:relative;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('tkt-more-menu').classList.toggle('open')">
            More Actions ${MedoraComponents.getIcon('chevronDown')}
          </button>
          <div class="dropdown-menu" id="tkt-more-menu" style="right:0;">
            ${secondary.map(s => `<button type="button" class="dropdown-item" onclick="document.getElementById('tkt-more-menu').classList.remove('open'); ${s.fn}">${s.label}</button>`).join('')}
          </div>
        </div>
      `;
    }

    return primary.join('') + moreHtml;
  }

  function renderTicketDetail(container, ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    if (!t) {
      container.innerHTML = `<div class="card card-padded"><p>Ticket not found.</p><button class="btn btn-secondary" onclick="MedoraRouter.navigate('tickets')">Back to Tickets</button></div>`;
      return;
    }

    const linkedRefs = [];
    if (t.linkedAlertId) {
      linkedRefs.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="NotificationsPage.viewAlertDetails('${t.linkedAlertId}')">Alert: ${t.linkedAlertId}</button>`);
    }
    if (t.linkedServiceId) {
      linkedRefs.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('system-monitoring')">Service: ${t.linkedServiceId}</button>`);
    }
    if (t.linkedDeviceId) {
      linkedRefs.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('device-management?id=${t.linkedDeviceId}')">Device: ${t.linkedDeviceId}</button>`);
    }

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex; align-items:center; gap:12px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets')">
            ${MedoraComponents.getIcon('chevronLeft')} Back
          </button>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <h1 class="text-mono" style="margin:0;">${t.id}</h1>
              ${MedoraComponents.renderBadge(t.status)}
              ${MedoraComponents.renderBadge(t.priority)}
              ${MedoraComponents.renderBadge('SLA: ' + t.slaStatus)}
              <span class="tag-chip">${t.source || 'User Reported'}</span>
            </div>
            <div class="semibold" style="margin-top:4px; font-size:15px;">${t.title}</div>
          </div>
        </div>
        <div class="page-header-actions">
          ${buildStatusActions(t)}
        </div>
      </div>

      <!-- Ticket Overview, Reporter, Assignment & SLA -->
      <div class="card card-padded" style="margin-bottom:18px;">
        <div class="detail-info-grid-4">
          <div><div class="info-field-label">Reported By</div><div class="info-field-value">${t.reportedBy} (${t.userId})</div></div>
          <div><div class="info-field-label">Created By</div><div class="info-field-value">${t.createdBy || t.reportedBy}</div></div>
          <div><div class="info-field-label">Affected Portal</div><div class="info-field-value">${t.affectedPortal}</div></div>
          <div><div class="info-field-label">Facility</div><div class="info-field-value">${t.facility}</div></div>
          <div><div class="info-field-label">Category</div><div class="info-field-value">${t.category}</div></div>
          <div><div class="info-field-label">Assigned Team</div><div class="info-field-value">${t.assignedTeam || 'Unassigned'}</div></div>
          <div><div class="info-field-label">Assigned Staff</div><div class="info-field-value">${t.assignedTo || 'Unassigned'}</div></div>
          <div><div class="info-field-label">SLA Remaining (Demo Target)</div><div class="info-field-value semibold" style="${t.slaStatus === 'Breached' ? 'color:var(--critical-text);' : ''}">${t.remainingTime}</div></div>
        </div>
        <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border-light); display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div style="flex:1; min-width:260px;">
            <div class="info-field-label">Issue Description</div>
            <div style="margin-top:4px;">${t.description}</div>
          </div>
          <div>
            <div class="info-field-label">Demo SLA Targets</div>
            <div class="text-sub">Response: ${t.responseDeadline} · Resolution: ${t.resolutionDeadline}</div>
          </div>
        </div>
        ${t.attachments.length ? `<div style="margin-top:10px;"><span class="info-field-label">Attachments:</span> ${t.attachments.map(a => `<span class="tag-chip">${a}</span>`).join(' ')}</div>` : ''}
        ${linkedRefs.length ? `<div style="margin-top:10px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><span class="info-field-label">Linked References:</span> ${linkedRefs.join('')}</div>` : ''}
        ${t.resolutionNotes ? `
          <div style="margin-top:14px; padding:12px; background:#F4F4F4; border:1px solid var(--border-color); border-radius:8px;">
            <div class="info-field-label">Resolution Summary</div>
            <div style="margin-top:4px;">${t.resolutionNotes}</div>
            ${t.resolutionDetails && t.resolutionDetails.correctiveAction ? `<div class="text-sub" style="margin-top:4px;"><strong>Corrective Action:</strong> ${t.resolutionDetails.correctiveAction}</div>` : ''}
          </div>
        ` : ''}
      </div>

      <div class="dashboard-grid-2">
        <!-- Investigation Notes, Internal Comments & Communication History -->
        <div class="card card-padded">
          <h3 style="margin-bottom:12px;">Investigation, Internal Notes &amp; Communication</h3>
          <div style="margin-bottom:14px;">
            <div class="info-field-label">Investigation Notes</div>
            ${t.investigationNotes.length ? `<ul style="padding-left:18px; margin-top:4px;">${t.investigationNotes.map(n => `<li style="margin-bottom:4px;">${n}</li>`).join('')}</ul>` : `<div class="text-sub">No investigation notes yet.</div>`}
          </div>
          <div style="margin-bottom:14px; padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-color); border-radius:8px;">
            <div class="info-field-label">Internal Comments (Authorized Support Staff Only)</div>
            ${t.internalComments.length ? `<ul style="padding-left:18px; margin-top:4px;">${t.internalComments.map(c => `<li style="margin-bottom:4px;">${c}</li>`).join('')}</ul>` : `<div class="text-sub">No internal comments.</div>`}
          </div>
          <div>
            <div class="info-field-label">Communication History (Reporter Updates &amp; Info Requests)</div>
            ${t.communicationHistory.length ? `<ul style="padding-left:18px; margin-top:4px;">${t.communicationHistory.map(ch => `<li style="margin-bottom:4px;">${ch}</li>`).join('')}</ul>` : `<div class="text-sub">No reporter communications logged.</div>`}
          </div>
        </div>

        <!-- Activity Timeline (Newest First) -->
        <div class="card card-padded" id="tkt-activity-card">
          <h3 style="margin-bottom:12px;">Activity Timeline (Newest First)</h3>
          <div class="timeline-list">
            ${t.timeline.map(ev => `
              <div class="timeline-item">
                <span class="timeline-dot"></span>
                <div>
                  <div class="semibold">${ev.text}</div>
                  <div class="text-sub">${ev.time} · ${ev.actor}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function populateTeamStaffSelect(teamSelectEl, staffSelectEl, currentStaff = 'Unassigned') {
    const team = teamSelectEl.value;
    const list = team && MedoraData.TEAM_STAFF_MAP[team] ? MedoraData.TEAM_STAFF_MAP[team] : [];
    staffSelectEl.innerHTML = `<option value="Unassigned">Unassigned</option>` +
      list.map(s => `<option value="${s}" ${s === currentStaff ? 'selected' : ''}>${s}</option>`).join('');
  }

  function openCreateModal(prefill = {}) {
    if (prefill.linkedAlertId || prefill.linkedServiceId) {
      const existing = MedoraStore.findActiveTicketByIncident(prefill.linkedAlertId, prefill.linkedServiceId);
      if (existing) {
        MedoraComponents.showToast(`Active ticket ${existing.id} already exists for this incident.`);
        MedoraRouter.navigate(`tickets?id=${existing.id}`);
        return;
      }
    }

    const categories = [
      'Login & Authentication', 'Account Recovery', 'Software Error', 'Device Issue',
      'System Availability', 'Integration Failure', 'Backup & Recovery', 'Security Issue', 'Other Technical Issue'
    ];
    const portals = [
      'All Portals / Platform-Wide', 'Doctor Portal', 'Reception Portal', 'Nurse Portal',
      'Laboratory Portal', 'Pharmacy Portal', 'Billing Portal', 'Compliance Portal'
    ];

    const defaultPortal = prefill.affectedPortal || 'All Portals / Platform-Wide';
    const officer = MedoraStore.getProfile();

    MedoraComponents.openModal({
      title: 'Create Support Ticket',
      size: 'lg',
      bodyHtml: `
        <div class="form-group" id="fg-tkt-title">
          <label class="form-label">Ticket Title <span class="required">*</span></label>
          <input type="text" class="form-control" id="tkt-title" value="${prefill.title || ''}" placeholder="Brief summary of technical issue" />
          <div class="form-error-msg">Ticket title is required.</div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Reported By (Actual Reporter)</label>
            <input type="text" class="form-control" id="tkt-reporter" value="${prefill.reportedBy || ''}" placeholder="e.g. Dr. Sarah Bennett" />
          </div>
          <div class="form-group">
            <label class="form-label">Reporter User ID</label>
            <input type="text" class="form-control text-mono" id="tkt-userid" value="${prefill.userId || ''}" placeholder="e.g. MED-DOC-001" />
          </div>
          <div class="form-group">
            <label class="form-label">Created By (Support Officer)</label>
            <input type="text" class="form-control" value="${officer.name} (${officer.staffId})" readonly disabled />
          </div>
          <div class="form-group">
            <label class="form-label">Facility</label>
            <select class="form-control" id="tkt-facility">
              ${MedoraData.FACILITIES.map(f => `<option value="${f.id}" ${(prefill.facilityId === f.id) ? 'selected' : ''}>${f.id === 'all' ? 'Platform-Wide' : f.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Affected Portal</label>
            <select class="form-control" id="tkt-portal">
              ${portals.map(p => `<option value="${p}" ${defaultPortal === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Issue Category <span class="required">*</span></label>
            <select class="form-control" id="tkt-category">
              ${categories.map(c => `<option value="${c}" ${(prefill.category || 'System Availability') === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Priority <span class="required">*</span></label>
            <select class="form-control" id="tkt-priority">
              ${['Critical', 'High', 'Medium', 'Low'].map(p => `<option value="${p}" ${(prefill.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Team (Optional)</label>
            <select class="form-control" id="tkt-team">
              <option value="">None (Keep as New / Unassigned)</option>
              ${MedoraData.TEAMS.map(tm => `<option value="${tm}">${tm}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Assigned Staff Member (Optional — Filtered by Team)</label>
          <select class="form-control" id="tkt-staff">
            <option value="Unassigned">Unassigned</option>
          </select>
        </div>
        <div class="form-group" id="fg-tkt-desc">
          <label class="form-label">Issue Description <span class="required">*</span></label>
          <textarea class="form-control" id="tkt-desc" placeholder="Describe technical symptoms, error codes, and impact...">${prefill.description || ''}</textarea>
          <div class="form-error-msg">Issue description is required.</div>
        </div>
        <div class="form-group">
          <label class="form-label">Supporting Attachment (Optional)</label>
          <input type="file" class="form-control" id="tkt-attach" style="padding:6px 10px; height:auto;" />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-ticket">Create Ticket</button>
      `,
      onRender: (overlay) => {
        const teamSel = overlay.querySelector('#tkt-team');
        const staffSel = overlay.querySelector('#tkt-staff');
        teamSel.addEventListener('change', () => populateTeamStaffSelect(teamSel, staffSel));

        overlay.querySelector('#btn-submit-ticket').addEventListener('click', () => {
          const title = overlay.querySelector('#tkt-title').value.trim();
          const desc = overlay.querySelector('#tkt-desc').value.trim();
          overlay.querySelector('#fg-tkt-title').classList.toggle('has-error', !title);
          overlay.querySelector('#fg-tkt-desc').classList.toggle('has-error', !desc);
          if (!title || !desc) return;

          const fileEl = overlay.querySelector('#tkt-attach');
          const fileName = fileEl.files && fileEl.files[0] ? fileEl.files[0].name : '';

          const created = MedoraStore.createTicket({
            title,
            source: 'Manually Created',
            reportedBy: overlay.querySelector('#tkt-reporter').value.trim() || officer.name,
            createdBy: `${officer.name} (${officer.staffId})`,
            userId: overlay.querySelector('#tkt-userid').value.trim() || officer.staffId,
            facilityId: overlay.querySelector('#tkt-facility').value,
            affectedPortal: overlay.querySelector('#tkt-portal').value,
            category: overlay.querySelector('#tkt-category').value,
            priority: overlay.querySelector('#tkt-priority').value,
            assignedTeam: teamSel.value,
            assignedTo: staffSel.value,
            description: desc,
            attachment: fileName,
            linkedAlertId: prefill.linkedAlertId || '',
            linkedServiceId: prefill.linkedServiceId || ''
          });
          if (prefill.alertId) {
            MedoraStore.linkAlertToTicket(prefill.alertId, created.id);
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Ticket ${created.id} created (${created.status}).`);
          MedoraRouter.navigate(`tickets?id=${created.id}`);
        });
      }
    });
  }

  function openAssignModal(ticketId, titleLabel) {
    const t = MedoraStore.getTicketById(ticketId);
    MedoraComponents.openModal({
      title: `${titleLabel} — ${t.id}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Assigned Team <span class="required">*</span></label>
          <select class="form-control" id="asg-team">
            ${MedoraData.TEAMS.map(tm => `<option value="${tm}" ${t.assignedTeam === tm ? 'selected' : ''}>${tm}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Assigned Staff Member</label>
          <select class="form-control" id="asg-staff"></select>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-asg">Assign Ticket</button>
      `,
      onRender: (overlay) => {
        const teamSel = overlay.querySelector('#asg-team');
        const staffSel = overlay.querySelector('#asg-staff');
        populateTeamStaffSelect(teamSel, staffSel, t.assignedTo);
        teamSel.addEventListener('change', () => populateTeamStaffSelect(teamSel, staffSel));

        overlay.querySelector('#btn-save-asg').addEventListener('click', () => {
          const team = teamSel.value;
          const staff = staffSel.value;
          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.assignedTeam = team;
            tk.assignedTo = staff;
            if (tk.status === 'New') tk.status = 'Assigned';
            tk.timeline.unshift({ time: stamp, actor, text: `Assigned to ${team} (${staff}).` });
          }, 'Ticket Assignment');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Ticket ${ticketId} assigned to ${team}.`);
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function openReassignModal(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    MedoraComponents.openModal({
      title: `Reassign Ticket — ${t.id}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Assigned Team <span class="required">*</span></label>
          <select class="form-control" id="reasg-team">
            ${MedoraData.TEAMS.map(tm => `<option value="${tm}" ${t.assignedTeam === tm ? 'selected' : ''}>${tm}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Assigned Staff Member</label>
          <select class="form-control" id="reasg-staff"></select>
        </div>
        <div class="form-group" id="fg-reasg-reason">
          <label class="form-label">Reason for Reassignment <span class="required">*</span></label>
          <textarea class="form-control" id="reasg-reason" placeholder="Document why this ticket is being reassigned..."></textarea>
          <div class="form-error-msg">Reason for reassignment is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-reasg">Confirm Reassignment</button>
      `,
      onRender: (overlay) => {
        const teamSel = overlay.querySelector('#reasg-team');
        const staffSel = overlay.querySelector('#reasg-staff');
        populateTeamStaffSelect(teamSel, staffSel, t.assignedTo);
        teamSel.addEventListener('change', () => populateTeamStaffSelect(teamSel, staffSel));

        overlay.querySelector('#btn-save-reasg').addEventListener('click', () => {
          const reason = overlay.querySelector('#reasg-reason').value.trim();
          if (!reason) { overlay.querySelector('#fg-reasg-reason').classList.add('has-error'); return; }
          const newTeam = teamSel.value;
          const newStaff = staffSel.value;

          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            const prev = `${tk.assignedTeam || 'Unassigned'} (${tk.assignedTo || 'Unassigned'})`;
            tk.assignedTeam = newTeam;
            tk.assignedTo = newStaff;
            tk.timeline.unshift({
              time: stamp,
              actor,
              text: `Reassigned from ${prev} to ${newTeam} (${newStaff}). Reason: ${reason}`
            });
          }, 'Ticket Reassignment');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Simulated assignment notification sent to ${newTeam}.`);
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function openNoteModal(ticketId) {
    MedoraComponents.openModal({
      title: `Add Investigation Note — ${ticketId}`,
      bodyHtml: `
        <div class="form-group" id="fg-inv-note">
          <label class="form-label">Investigation Note <span class="required">*</span></label>
          <textarea class="form-control" id="inv-note-text" placeholder="Record technical findings or troubleshooting steps..."></textarea>
          <div class="form-error-msg">Enter an investigation note.</div>
        </div>
        <div class="form-group">
          <label class="form-label">Supporting Attachment (Optional)</label>
          <input type="file" class="form-control" id="inv-note-file" style="padding:6px 10px; height:auto;" />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-note">Add Note</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-note').addEventListener('click', () => {
          const note = overlay.querySelector('#inv-note-text').value.trim();
          if (!note) { overlay.querySelector('#fg-inv-note').classList.add('has-error'); return; }
          const fileEl = overlay.querySelector('#inv-note-file');
          const fileName = fileEl.files && fileEl.files[0] ? fileEl.files[0].name : '';
          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.investigationNotes.unshift(`${stamp} (${actor}): ${note}${fileName ? ` [Attachment: ${fileName}]` : ''}`);
            if (fileName) tk.attachments.push(fileName);
            tk.timeline.unshift({ time: stamp, actor, text: 'Added investigation note (status unchanged).' });
          }, 'Ticket Investigation Note');
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Investigation note recorded.');
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function openCommentModal(ticketId) {
    MedoraComponents.openModal({
      title: `Add Internal Comment — ${ticketId}`,
      bodyHtml: `
        <div class="security-notice">${MedoraComponents.getIcon('lock')}<div>Internal comments are visible only to authorized support staff.</div></div>
        <div class="form-group" id="fg-int-cmt">
          <label class="form-label">Internal Comment <span class="required">*</span></label>
          <textarea class="form-control" id="int-cmt-text" placeholder="Internal engineering or coordination note..."></textarea>
          <div class="form-error-msg">Enter an internal comment.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-cmt">Save Comment</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-cmt').addEventListener('click', () => {
          const cmt = overlay.querySelector('#int-cmt-text').value.trim();
          if (!cmt) { overlay.querySelector('#fg-int-cmt').classList.add('has-error'); return; }
          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.internalComments.unshift(`${stamp} (${actor}): ${cmt}`);
            tk.timeline.unshift({ time: stamp, actor, text: 'Added internal support comment.' });
          }, 'Ticket Internal Comment');
          MedoraComponents.closeModal();
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function openReporterUpdateModal(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    MedoraComponents.openModal({
      title: `Send Update to Reporter — ${ticketId}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Recipient</label>
          <input type="text" class="form-control" value="${t.reportedBy} (${t.userId})" readonly disabled />
        </div>
        <div class="form-group" id="fg-rep-upd">
          <label class="form-label">Update Message <span class="required">*</span></label>
          <textarea class="form-control" id="rep-upd-text" placeholder="Provide progress update to reporter..."></textarea>
          <div class="form-error-msg">Message is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-send-upd">Send Update</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-send-upd').addEventListener('click', () => {
          const msg = overlay.querySelector('#rep-upd-text').value.trim();
          if (!msg) { overlay.querySelector('#fg-rep-upd').classList.add('has-error'); return; }
          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.communicationHistory.unshift(`${stamp} — Update sent to ${tk.reportedBy} by ${actor}: ${msg}`);
            tk.timeline.unshift({ time: stamp, actor, text: `Sent progress update to ${tk.reportedBy}.` });
          }, 'Reporter Update Sent');
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Update sent to reporter.');
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function openRequestInfoModal(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    MedoraComponents.openModal({
      title: `Request Additional Information — ${ticketId}`,
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Ticket Reference</label>
            <input type="text" class="form-control text-mono" value="${t.id}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Request To</label>
            <input type="text" class="form-control" id="req-info-to" value="${t.reportedBy} (${t.userId})" readonly />
          </div>
        </div>
        <div class="form-group" id="fg-req-info">
          <label class="form-label">Information Required <span class="required">*</span></label>
          <textarea class="form-control" id="req-info-text" placeholder="Specify the details, screenshots, or confirmation required from the reporter..."></textarea>
          <div class="form-error-msg">Please specify the information required.</div>
        </div>
        <div class="form-group">
          <label class="form-label">Supporting Attachment (Optional)</label>
          <input type="file" class="form-control" id="req-info-file" style="padding:6px 10px; height:auto;" />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-send-req">Send Request</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-send-req').addEventListener('click', () => {
          const info = overlay.querySelector('#req-info-text').value.trim();
          if (!info) { overlay.querySelector('#fg-req-info').classList.add('has-error'); return; }
          const fileEl = overlay.querySelector('#req-info-file');
          const fileName = fileEl.files && fileEl.files[0] ? fileEl.files[0].name : '';

          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.status = 'Waiting for User';
            tk.requestedInfo = tk.requestedInfo || [];
            tk.requestedInfo.unshift({ date: stamp, to: tk.reportedBy, text: info, attachment: fileName });
            tk.communicationHistory.unshift(`${stamp} — Information requested from ${tk.reportedBy}: ${info}${fileName ? ` [Attachment: ${fileName}]` : ''}`);
            tk.timeline.unshift({ time: stamp, actor, text: `Requested additional information from ${tk.reportedBy}; status set to Waiting for User.` });
          }, 'Information Requested');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Information request sent; ${ticketId} is Waiting for User.`);
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function viewRequestedInfo(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    const items = (t.requestedInfo && t.requestedInfo.length)
      ? t.requestedInfo.map(r => `<div style="padding:10px; border:1px solid var(--border-color); border-radius:8px; margin-bottom:8px;"><div class="semibold">${r.date} · To: ${r.to}</div><div style="margin-top:4px;">${r.text}</div></div>`).join('')
      : '<div class="text-sub">No information requests recorded.</div>';
    MedoraComponents.openModal({
      title: `Requested Information — ${ticketId}`,
      bodyHtml: items,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openRecordResponseModal(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    MedoraComponents.openModal({
      title: `Record User Response — ${ticketId}`,
      bodyHtml: `
        <div class="form-group" id="fg-usr-resp">
          <label class="form-label">Response from ${t.reportedBy} <span class="required">*</span></label>
          <textarea class="form-control" id="usr-resp-text" placeholder="Enter the user's reply or provided diagnostics..."></textarea>
          <div class="form-error-msg">User response is required.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-resp">Save Response</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-resp').addEventListener('click', () => {
          const resp = overlay.querySelector('#usr-resp-text').value.trim();
          if (!resp) { overlay.querySelector('#fg-usr-resp').classList.add('has-error'); return; }
          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.userResponses = tk.userResponses || [];
            tk.userResponses.unshift({ date: stamp, text: resp });
            tk.communicationHistory.unshift(`${stamp} — Response recorded from ${tk.reportedBy}: ${resp}`);
            tk.timeline.unshift({ time: stamp, actor, text: `Recorded user response from ${tk.reportedBy}.` });
          }, 'User Response Recorded');
          MedoraComponents.closeModal();
          MedoraComponents.showToast('User response recorded.');
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function sendReminder(ticketId) {
    MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
      tk.communicationHistory.unshift(`${stamp} — Reminder sent to ${tk.reportedBy} regarding pending information.`);
      tk.timeline.unshift({ time: stamp, actor, text: `Sent follow-up reminder to ${tk.reportedBy}.` });
    }, 'Reminder Sent');
    MedoraComponents.showToast('Follow-up reminder sent (Simulated).');
    renderTicketDetail(document.getElementById('page-content'), ticketId);
  }

  function openEscalateModal(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    MedoraComponents.openModal({
      title: `Escalate Ticket — ${ticketId}`,
      bodyHtml: `
        <div class="form-group" id="fg-esc-reason">
          <label class="form-label">Escalation Reason <span class="required">*</span></label>
          <input type="text" class="form-control" id="esc-reason" placeholder="Why does this require specialist escalation?" />
          <div class="form-error-msg">Escalation reason is required.</div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Target Team</label>
            <select class="form-control" id="esc-team">
              ${MedoraData.TEAMS.map(tm => `<option value="${tm}" ${tm === 'Integration Team' ? 'selected' : ''}>${tm}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Staff Member</label>
            <select class="form-control" id="esc-staff"></select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Priority</label>
          <select class="form-control" id="esc-priority">
            <option value="Critical" ${t.priority === 'Critical' ? 'selected' : ''}>Critical</option>
            <option value="High" ${t.priority === 'High' ? 'selected' : ''}>High</option>
            <option value="Medium">Medium</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Additional Notes (Optional)</label>
          <textarea class="form-control" id="esc-notes" placeholder="Context for receiving team..."></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-esc">Escalate Ticket</button>
      `,
      onRender: (overlay) => {
        const teamSel = overlay.querySelector('#esc-team');
        const staffSel = overlay.querySelector('#esc-staff');
        populateTeamStaffSelect(teamSel, staffSel);
        teamSel.addEventListener('change', () => populateTeamStaffSelect(teamSel, staffSel));

        overlay.querySelector('#btn-confirm-esc').addEventListener('click', () => {
          const reason = overlay.querySelector('#esc-reason').value.trim();
          if (!reason) { overlay.querySelector('#fg-esc-reason').classList.add('has-error'); return; }
          const team = teamSel.value;
          const staff = staffSel.value;
          const priority = overlay.querySelector('#esc-priority').value;
          const notes = overlay.querySelector('#esc-notes').value.trim();

          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.status = 'Escalated';
            tk.assignedTeam = team;
            tk.assignedTo = staff;
            tk.priority = priority;
            tk.escalationDetails = { reason, targetTeam: team, assignedStaff: staff, priority, notes };
            tk.internalComments.unshift(`${stamp} (${actor}): Escalated to ${team}: ${reason}${notes ? ' — ' + notes : ''}`);
            tk.timeline.unshift({ time: stamp, actor, text: `Escalated to ${team} (${staff}). Reason: ${reason}` });
          }, 'Ticket Escalation');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Ticket ${ticketId} escalated.`);
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function viewEscalationDetails(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    const ed = t.escalationDetails || { reason: 'Escalated to specialist team', targetTeam: t.assignedTeam, assignedStaff: t.assignedTo, priority: t.priority, notes: '' };
    MedoraComponents.openModal({
      title: `Escalation Details — ${ticketId}`,
      bodyHtml: `
        <div class="detail-info-grid" style="margin-bottom:12px;">
          <div><div class="info-field-label">Target Team</div><div class="semibold">${ed.targetTeam}</div></div>
          <div><div class="info-field-label">Assigned Staff</div><div class="semibold">${ed.assignedStaff}</div></div>
          <div><div class="info-field-label">Priority</div><div>${MedoraComponents.renderBadge(ed.priority)}</div></div>
        </div>
        <div class="info-field-label">Escalation Reason</div>
        <p style="margin:4px 0 10px 0;">${ed.reason}</p>
        ${ed.notes ? `<div class="info-field-label">Additional Notes</div><p style="margin-top:4px;">${ed.notes}</p>` : ''}
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openResolveModal(ticketId) {
    MedoraComponents.openModal({
      title: `Mark as Resolved — ${ticketId}`,
      bodyHtml: `
        <div class="form-group" id="fg-res-summary">
          <label class="form-label">Resolution Summary <span class="required">*</span></label>
          <textarea class="form-control" id="res-summary" placeholder="Summarize the root cause and verified fix..."></textarea>
          <div class="form-error-msg">Resolution summary is required.</div>
        </div>
        <div class="form-group" id="fg-res-action">
          <label class="form-label">Corrective Action Taken <span class="required">*</span></label>
          <textarea class="form-control" id="res-action" placeholder="Describe the corrective steps performed..."></textarea>
          <div class="form-error-msg">Corrective action is required.</div>
        </div>
        <div class="form-group">
          <label class="form-label">Supporting Attachment (Optional)</label>
          <input type="file" class="form-control" id="res-file" style="padding:6px 10px; height:auto;" />
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer;">
          <input type="checkbox" id="chk-res-confirm" /> I confirm the technical resolution has been verified.
        </label>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-resolve" disabled>Mark as Resolved</button>
      `,
      onRender: (overlay) => {
        const chk = overlay.querySelector('#chk-res-confirm');
        const btn = overlay.querySelector('#btn-confirm-resolve');
        chk.addEventListener('change', () => { btn.disabled = !chk.checked; });

        btn.addEventListener('click', () => {
          const summary = overlay.querySelector('#res-summary').value.trim();
          const action = overlay.querySelector('#res-action').value.trim();
          overlay.querySelector('#fg-res-summary').classList.toggle('has-error', !summary);
          overlay.querySelector('#fg-res-action').classList.toggle('has-error', !action);
          if (!summary || !action) return;

          const fileEl = overlay.querySelector('#res-file');
          const fileName = fileEl.files && fileEl.files[0] ? fileEl.files[0].name : '';

          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.status = 'Resolved';
            tk.resolutionNotes = summary;
            tk.resolutionDetails = { summary, correctiveAction: action, attachment: fileName };
            if (fileName) tk.attachments.push(fileName);
            tk.slaStatus = tk.slaStatus === 'Breached' ? 'Breached' : 'Met';
            tk.remainingTime = 'Completed';
            tk.timeline.unshift({ time: stamp, actor, text: `Marked as Resolved: ${summary}` });
          }, 'Ticket Resolution');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Ticket ${ticketId} marked as Resolved.`);
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function viewResolutionDetails(ticketId) {
    const t = MedoraStore.getTicketById(ticketId);
    const rd = t.resolutionDetails || { summary: t.resolutionNotes || 'No summary recorded.', correctiveAction: '' };
    MedoraComponents.openModal({
      title: `Resolution Details — ${ticketId}`,
      bodyHtml: `
        <div class="info-field-label">Resolution Summary</div>
        <p style="margin:4px 0 12px 0;">${rd.summary}</p>
        ${rd.correctiveAction ? `<div class="info-field-label">Corrective Action Taken</div><p style="margin-top:4px;">${rd.correctiveAction}</p>` : ''}
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openCloseModal(ticketId) {
    MedoraComponents.openModal({
      title: `Close Ticket — ${ticketId}`,
      bodyHtml: `
        <p style="margin-bottom:12px;">Confirm that the resolution has been verified and no further technical action is required.</p>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; cursor:pointer;">
          <input type="checkbox" id="chk-close-confirm" /> I confirm the resolution is verified and ready for closure.
        </label>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-close" disabled>Close Ticket</button>
      `,
      onRender: (overlay) => {
        const chk = overlay.querySelector('#chk-close-confirm');
        const btn = overlay.querySelector('#btn-confirm-close');
        chk.addEventListener('change', () => { btn.disabled = !chk.checked; });
        btn.addEventListener('click', () => {
          MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
            tk.status = 'Closed';
            tk.timeline.unshift({ time: stamp, actor, text: 'Ticket closed after resolution confirmation.' });
          }, 'Ticket Closure');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Ticket ${ticketId} closed.`);
          renderTicketDetail(document.getElementById('page-content'), ticketId);
        });
      }
    });
  }

  function changeStatus(ticketId, newStatus, auditLabel) {
    MedoraStore.updateTicket(ticketId, (tk, stamp, actor) => {
      tk.status = newStatus;
      tk.timeline.unshift({ time: stamp, actor, text: `${auditLabel} (status: ${newStatus}).` });
    }, auditLabel);
    MedoraComponents.showToast(`Ticket ${ticketId} updated to ${newStatus}.`);
    renderTicketDetail(document.getElementById('page-content'), ticketId);
  }

  return {
    render,
    openCreateModal,
    openAssignModal,
    openReassignModal,
    openNoteModal,
    openCommentModal,
    openReporterUpdateModal,
    openRequestInfoModal,
    viewRequestedInfo,
    openRecordResponseModal,
    sendReminder,
    openEscalateModal,
    viewEscalationDetails,
    openResolveModal,
    viewResolutionDetails,
    openCloseModal,
    changeStatus,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); },
    setSearch: (q) => { searchQuery = q; render(document.getElementById('page-content')); },
    setPriority: (p) => { priorityFilter = p; render(document.getElementById('page-content')); }
  };
})();
