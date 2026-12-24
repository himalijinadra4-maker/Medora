window.StaffSettings = (() => {
  const store = MedoraStore;
  const components = MedoraComponents;
  const esc = components.escapeHtml;

  function timestamp(value) {
    return value ? new Intl.DateTimeFormat('en-GB', { timeZone: MedoraData.staffSchedulingDemo.timeZone,
      dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(value)) : '—';
  }

  function renderActivity(target) {
    const activity = store.getStaffActivity();
    const { schedule } = store.getLeaveConfiguration();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const minutes = Math.floor(activity.duration / 60000);
    const fields = {
      'Assigned Working Days': schedule ? schedule.days.map(day => dayNames[day]).join(', ') : 'Not Configured',
      'Assigned Working Hours': schedule?.hours || 'Not Configured',
      'Current Status': activity.status,
      'Today’s First Login': timestamp(activity.firstLogin),
      'Online Since': timestamp(activity.onlineSince),
      'Last Offline': timestamp(activity.lastOffline),
      'Last Login': timestamp(activity.lastLogin),
      'Last Logout': timestamp(activity.lastLogout),
      'Total Online Duration Today': `${Math.floor(minutes / 60)}h ${minutes % 60}m`
    };
    target.innerHTML = `<h3>Working Hours &amp; Activity</h3>
      <p class="form-hint">${esc(activity.timeZone)} · Demo scheduling configuration · Availability history only</p>
      <dl class="form-grid ledger-detail-fields">${Object.entries(fields).map(([key, value]) =>
        `<div><dt class="form-label">${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <details><summary>Activity history</summary>${BillingWorkspace.table(['Event', 'Facility local time'],
        activity.events.slice().reverse().map(event => [esc(event.kind), esc(timestamp(event.at))]))}</details>`;
  }

  function visibleRequests() {
    const staff = store.getStaffProfile();
    return store.getState().leaveRequests.filter(r => r.facilityId === staff.facilityId &&
      (r.staffId === staff.staffId || r.approverId === staff.staffId));
  }

  function leaveHtml() {
    const staff = store.getStaffProfile();
    const requests = visibleRequests();
    const own = requests.filter(r => r.staffId === staff.staffId);
    const config = store.getLeaveConfiguration();
    const balance = store.getLeaveBalance();
    const formatDate = value => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value));
    const upcoming = own.filter(r => r.status === 'Approved' && r.to >= MedoraData.today)
      .sort((a, b) => a.from.localeCompare(b.from));
    const assigned = requests.filter(r => r.staffId !== staff.staffId);
    const requestTable = (list, showStaff = false) => BillingWorkspace.table(
      [...(showStaff ? ['Staff'] : []), 'Leave Type', 'Start Date', 'End Date', 'Status'],
      list.map(r => [...(showStaff ? [esc(r.staffName)] : []),
        `<button class="leave-request-link" type="button" title="View request details" data-leave-action="details" data-id="${esc(r.id)}">${esc(r.type)}</button>`,
        esc(formatDate(r.from)), esc(formatDate(r.to)), r.status === 'Pending Approval'
          ? '<span class="badge badge-warning"><span class="badge-dot"></span>Pending Approval</span>' : components.renderBadge(r.status)]));
    return `<section class="staff-leave-view">
      <div class="page-header"><div class="page-title-group"><h3>My Availability &amp; Leave</h3>
      <p class="text-sub">View your working hours and track your leave requests.</p></div>
      <button type="button" class="btn btn-primary btn-sm" data-leave-action="new" ${config.schedule && config.approver ? '' : 'disabled'}>Apply for Leave</button></div>
      <div class="form-grid staff-leave-summary">
        <div><span class="text-sub">Assigned working hours</span><strong>${esc(config.schedule?.hours || 'Not configured')}</strong></div>
        <div><span class="text-sub">Current portal availability</span><div id="staff-leave-availability">${components.renderBadge(store.getOnlineStatus())}</div></div>
      </div>
      <h4>Upcoming approved leave</h4>
      ${upcoming.length ? requestTable(upcoming) : '<p class="staff-leave-empty text-sub">No upcoming approved leave.</p>'}
      <h4>My leave requests</h4>
      ${requestTable(own)}
      ${balance === null ? '' : `<p class="text-sub staff-leave-balance">Available leave balance: ${balance} days</p>`}
      ${assigned.length ? `<h4>Assigned leave requests</h4>${requestTable(assigned, true)}` : ''}
    </section>`;
  }

  function finish(result, message) {
    if (!result.ok) return components.showToast(result.error, 'error');
    components.closeModal();
    components.showToast(message, 'success');
    MedoraRouter.navigate('settings?section=leave');
  }

  function bindLeave(container, requestId) {
    container.querySelectorAll('[data-leave-action]').forEach(button => {
      button.onclick = () => {
        if (button.dataset.leaveAction === 'new') return openRequest();
        const request = visibleRequests().find(r => r.id === button.dataset.id);
        if (request) openDetails(request);
      };
    });
    const request = visibleRequests().find(r => r.id === requestId);
    if (request) openDetails(request);
  }

  function openRequest() {
    const staff = store.getStaffProfile();
    const config = store.getLeaveConfiguration();
    const readOnly = { 'Staff Name': staff.name, 'Staff ID': staff.staffId, Department: staff.department,
      'Assigned Facility': staff.assignedCenter, 'Assigned Approver': config.approver?.name };
    components.openModal({
      title: 'Request Leave',
      bodyHtml: `<form id="staff-leave-form" class="form-grid">
        ${Object.entries(readOnly).map(([label, value]) => `<label>${esc(label)}<input class="form-control" value="${esc(value || '—')}" readonly></label>`).join('')}
        <label>Leave Type <select name="type" class="form-control" required><option value="">Select leave type</option>
          ${config.leaveTypes.map(type => `<option>${esc(type)}</option>`).join('')}</select></label>
        <label>From Date <input name="from" type="date" class="form-control" required></label>
        <label>To Date <input name="to" type="date" class="form-control" required></label>
        <label>Day Length <select name="portion" class="form-control"><option>Full Day</option>
          ${config.halfDay ? '<option>Half Day</option>' : ''}</select></label>
        <label>Total Leave Days <input name="days" class="form-control" readonly></label>
        <label>Reason for Leave <textarea name="reason" class="form-control" rows="3" required></textarea></label>
      </form>`,
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" form="staff-leave-form">Submit Leave Request</button>',
      onRender: overlay => {
        const form = overlay.querySelector('form');
        const { from, to, portion, days } = form.elements;
        form.oninput = () => {
          to.min = from.value;
          days.value = store.leaveDays(from.value, to.value, portion.value) || '';
        };
        form.onsubmit = event => {
          event.preventDefault();
          const data = Object.fromEntries(new FormData(form));
          const result = store.requestLeave(data);
          if (result && window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
            try {
              const staff = store.getStaffProfile() || {};
              const sid = staff.staffId || staff.employeeId || 'BILL-001';
              window.MedoraBridge.upsert('leaveRequests', {
                id: result.id || ('LEAVE-' + Date.now().toString(36).toUpperCase()),
                staffId: sid,
                employeeId: sid,
                staffName: staff.name || 'Billing Officer',
                role: staff.role || 'Billing Officer',
                department: 'Billing & Revenue',
                type: data.type || result.type || 'Annual Leave',
                startDate: data.from || result.from || '',
                endDate: data.to || result.to || '',
                reason: data.reason || result.reason || '',
                status: 'Pending',
                sourcePortal: 'medora-billing-portal'
              }, 'medora-billing-portal');
              if (typeof window.MedoraBridge.notify === 'function') {
                window.MedoraBridge.notify({ title: 'Leave Request Pending — ' + (staff.name || sid), targetPortal: 'hr-payroll', sourcePortal: 'medora-billing-portal', details: `${data.type || 'Leave'} (${data.from || ''} to ${data.to || ''})` });
              }
            } catch (_e) {}
          }
          finish(result, 'Leave request submitted for review.');
        };
      }
    });
  }

  function openDetails(request) {
    const staff = store.getStaffProfile();
    const canDecide = request.status === 'Pending Approval' && request.staffId !== staff.staffId && request.approverId === staff.staffId;
    const canCancel = request.status === 'Pending Approval' && request.staffId === staff.staffId;
    const fields = { Staff: `${request.staffName} · ${request.staffId}`, Department: request.department, Type: request.type,
      From: request.from, To: request.to, Days: request.totalDays, Requested: timestamp(request.requestedAt),
      Approver: request.approverName, Status: request.status, Reason: request.reason, 'Decision Reason': request.decisionReason || '—' };
    components.openModal({
      title: `Leave Request ${request.id}`,
      bodyHtml: `<dl class="form-grid ledger-detail-fields">${Object.entries(fields).map(([key, value]) =>
        `<div><dt class="form-label">${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
        ${canDecide ? '<label>Decision Reason <textarea id="leave-decision-reason" class="form-control" required></textarea></label>' : ''}`,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${canCancel ? '<button type="button" class="btn btn-secondary" id="leave-cancel-request">Cancel Request</button>' : ''}
        ${canDecide ? '<button type="button" class="btn btn-secondary" data-leave-decision="Rejected">Reject</button><button type="button" class="btn btn-primary" data-leave-decision="Approved">Approve</button>' : ''}`,
      onRender: overlay => {
        const cancel = overlay.querySelector('#leave-cancel-request');
        if (cancel) cancel.onclick = () => components.confirmDialog('Cancel Leave Request', `Cancel ${esc(request.id)}?`, 'Cancel Request',
          () => finish(store.updateLeave(request.id, 'Cancelled'), 'Leave request cancelled.'));
        overlay.querySelectorAll('[data-leave-decision]').forEach(button => {
          button.onclick = () => finish(store.updateLeave(request.id, button.dataset.leaveDecision,
            overlay.querySelector('#leave-decision-reason').value), `Leave ${button.dataset.leaveDecision.toLowerCase()}.`);
        });
      }
    });
  }

  return { renderActivity, leaveHtml, bindLeave };
})();
