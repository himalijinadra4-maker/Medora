/**
 * MEDORA IMAGING PORTAL — OPERATIONAL REPORTS MODULE
 * Separate from individual patient diagnostic reports.
 * Implements all 10 required report types via Report Type dropdown, filters,
 * live dataset computation, Generate Report, Print Report, and Export CSV.
 */

window.ReportsPage = (function() {
  'use strict';

  const REPORT_TYPES = [
    { id: 'daily-volume', name: '1. Daily Imaging Volume' },
    { id: 'monthly-volume', name: '2. Monthly Imaging Volume' },
    { id: 'pending-exams', name: '3. Pending Examinations' },
    { id: 'completed-exams', name: '4. Completed Examinations' },
    { id: 'appointment-report', name: '5. Appointment Report' },
    { id: 'technician-workload', name: '6. Technician Workload' },
    { id: 'radiologist-time', name: '7. Radiologist Reporting Time' },
    { id: 'turnaround-time', name: '8. Turnaround Time (TAT)' },
    { id: 'imaging-type-stats', name: '9. Imaging Type Statistics' },
    { id: 'urgent-cases', name: '10. Urgent Case Report' }
  ];

  let selectedType = 'daily-volume';
  let dateRange = 'all';
  let statusFilter = 'all';
  let modalityFilter = 'all';
  let staffFilter = 'all';
  let lastGeneratedRows = [];
  let lastGeneratedHeaders = [];

  function render(container) {
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const staffOptions = [...MedoraData.technicians, ...MedoraData.radiologists.map(r => r.name)];

    const result = buildReportData();
    lastGeneratedHeaders = result.headers;
    lastGeneratedRows = result.rows;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Operational Reports</h1>
          <p class="page-subtitle">Departmental imaging volume, workload, turnaround time, and urgent case analytics calculated from live portal data.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-rep-print">${ic('printer')} Print Report</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-rep-csv">${ic('download')} Export CSV</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header" style="margin-bottom:14px;">
          <div class="card-title">Report Parameters & Filters</div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-rep-generate">${ic('check')} Generate Report</button>
        </div>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Report Type</label>
            <select class="form-control" id="rep-type">
              ${REPORT_TYPES.map(r => `<option value="${r.id}" ${selectedType === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Date Range</label>
            <select class="form-control" id="rep-date">
              <option value="all" ${dateRange === 'all' ? 'selected' : ''}>All Dates (Current Cycle)</option>
              <option value="today" ${dateRange === 'today' ? 'selected' : ''}>Today (${MedoraData.today})</option>
              <option value="yesterday" ${dateRange === 'yesterday' ? 'selected' : ''}>Yesterday (${MedoraData.yesterday})</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Status</label>
            <select class="form-control" id="rep-status">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="Pending Request" ${statusFilter === 'Pending Request' ? 'selected' : ''}>Pending</option>
              <option value="Scheduled" ${statusFilter === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="In Progress" ${statusFilter === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Completed" ${statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Imaging Modality</label>
            <select class="form-control" id="rep-modality">
              <option value="all" ${modalityFilter === 'all' ? 'selected' : ''}>All Modalities</option>
              ${MedoraData.modalities.map(m => `<option value="${m}" ${modalityFilter === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Technician / Radiologist</label>
            <select class="form-control" id="rep-staff">
              <option value="all" ${staffFilter === 'all' ? 'selected' : ''}>All Imaging Staff</option>
              ${staffOptions.map(s => `<option value="${esc(s)}" ${staffFilter === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:14px 18px; border-bottom:1px solid var(--border-light); background:#FAFBFB; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <strong>${esc(result.title)}</strong>
            <div class="text-sub">${esc(result.subtitle)}</div>
          </div>
          <span class="tag-chip">${result.rows.length} Record(s)</span>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>${result.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${result.rows.length === 0 ? `
                <tr><td colspan="${result.headers.length}" style="text-align:center; padding:30px; color:var(--text-secondary);">No matching records for the selected filters.</td></tr>
              ` : result.rows.map(row => `
                <tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    attachListeners(container);
  }

  function buildReportData() {
    const state = MedoraStore.getState();
    let orders = state.imagingOrders || [];
    let apts = state.appointments || [];
    let studies = state.studies || [];

    const interval = (start, end) => {
      if (!start || !end) return 'Timestamps unavailable';
      const minutes = Math.round((Date.parse(end) - Date.parse(start)) / 60000);
      return Number.isFinite(minutes) && minutes >= 0 ? minutes + ' min' : 'Timestamps unavailable';
    };
    const matchDate = (d) => {
      if (dateRange === 'today') return d === MedoraData.today;
      if (dateRange === 'yesterday') return d === MedoraData.yesterday;
      return true;
    };
    const matchModality = (m) => modalityFilter === 'all' || m === modalityFilter;
    const matchStatus = (st) => statusFilter === 'all' || (st || '').toLowerCase().includes(statusFilter.toLowerCase());
    const matchStaff = (person) => staffFilter === 'all' || (person || '').toLowerCase().includes(staffFilter.split('(')[0].trim().toLowerCase());

    orders = orders.filter(o => matchDate(o.orderDate) && matchModality(o.modality) && matchStatus(o.orderStatus));
    apts = apts.filter(a => matchDate(a.date) && matchModality(a.modality) && matchStatus(a.status) && matchStaff(a.technician));
    studies = studies.filter(s => matchDate(s.examDate) && matchModality(s.modality) && (matchStaff(s.technician) || matchStaff(s.radiologist)));

    if (selectedType === 'daily-volume') {
      const grouped = {};
      orders.forEach(o => {
        const key = `${o.orderDate}|${o.modality}`;
        grouped[key] = grouped[key] || { date: o.orderDate, modality: o.modality, total: 0, completed: 0, urgent: 0 };
        grouped[key].total++;
        if (o.orderStatus === 'Completed') grouped[key].completed++;
        if (o.priority === 'Urgent' || o.priority === 'STAT') grouped[key].urgent++;
      });
      return {
        title: 'Daily Imaging Volume Report',
        subtitle: 'Computed by order date and imaging modality',
        headers: ['Date', 'Modality', 'Total Orders', 'Completed Scans', 'Urgent / STAT'],
        rows: Object.values(grouped).map(g => [g.date, g.modality, g.total, g.completed, g.urgent])
      };
    }

    if (selectedType === 'monthly-volume') {
      const grouped = {};
      orders.forEach(o => {
        const month = o.orderDate?.slice(0, 7) || 'Unknown';
        const key = month + '|' + o.modality;
        grouped[key] ||= { month, modality: o.modality, count: 0, completed: 0 };
        grouped[key].count++;
        if (o.orderStatus === 'Completed') grouped[key].completed++;
      });
      return {
        title: 'Monthly Imaging Volume Report',
        subtitle: 'Current monthly utilization across St. Jude modalities',
        headers: ['Month', 'Modality', 'Total Requests', 'Completed', 'Completion Rate'],
        rows: Object.values(grouped).map(g => [g.month, g.modality, g.count, g.completed, `${g.count ? Math.round((g.completed / g.count) * 100) : 0}%`])
      };
    }

    if (selectedType === 'pending-exams') {
      const pend = orders.filter(o => !['Completed', 'Cancelled'].includes(o.orderStatus));
      return {
        title: 'Pending Examinations Report',
        subtitle: 'Requests awaiting scan or currently in progress',
        headers: ['Order ID', 'Patient', 'MRN', 'Examination', 'Modality', 'Priority', 'Order Status'],
        rows: pend.map(o => [o.id, o.patientName, o.mrn, o.examination, o.modality, o.priority, o.orderStatus])
      };
    }

    if (selectedType === 'completed-exams') {
      const comp = studies.filter(s => s.studyStatus === 'Completed Scan');
      return {
        title: 'Completed Examinations Report',
        subtitle: 'Completed imaging acquisitions and report readiness',
        headers: ['Study ID', 'Patient', 'Examination', 'Modality', 'Technician', 'Exam Date', 'Report Status'],
        rows: comp.map(s => [s.id, s.patientName, s.examination, s.modality, s.technician, s.examDate, s.reportStatus])
      };
    }

    if (selectedType === 'appointment-report') {
      return {
        title: 'Imaging Appointment Report',
        subtitle: 'Scheduled, checked-in, completed, and cancelled imaging appointments',
        headers: ['Appointment ID', 'Date & Time', 'Patient', 'Room', 'Technician', 'Check-in Status', 'Appointment Status'],
        rows: apts.map(a => [a.id, `${a.date} ${a.time}`, a.patientName, a.room, a.technician, a.checkInStatus, a.status])
      };
    }

    if (selectedType === 'technician-workload') {
      const map = {};
      apts.forEach(a => {
        map[a.technician] = map[a.technician] || { tech: a.technician, assigned: 0, completed: 0, active: 0 };
        map[a.technician].assigned++;
        if (['Examination Completed', 'Checked-Out'].includes(a.status)) map[a.technician].completed++;
        if (['Examination In Progress', 'Checked-In', 'Verified'].includes(a.status)) map[a.technician].active++;
      });
      return {
        title: 'Technician Workload Report',
        subtitle: 'Assigned examinations and completion counts per radiographer/technologist',
        headers: ['Technician', 'Total Assigned', 'Active / Checked-In', 'Completed'],
        rows: Object.values(map).map(m => [m.tech, m.assigned, m.active, m.completed])
      };
    }

    if (selectedType === 'radiologist-time') {
      return {
        title: 'Radiologist Reporting Time Report',
        subtitle: 'Elapsed time between PACS transfer and report finalization',
        headers: ['Study ID', 'Radiologist', 'Examination', 'Exam Date', 'Report Status', 'Reporting Time'],
        rows: studies.map(s => [
          s.id,
          s.radiologist,
          s.examination,
          s.examDate,
          s.reportStatus,
          interval(s.pacsTransferredAt, s.verifiedDate)
        ])
      };
    }

    if (selectedType === 'turnaround-time') {
      return {
        title: 'Turnaround Time (TAT) Report',
        subtitle: 'End-to-end order-to-scan and scan-to-report operational intervals',
        headers: ['Order ID', 'Patient', 'Modality', 'Priority', 'Order Status', 'Order-to-Scan TAT'],
        rows: orders.map(o => [
          o.id,
          o.patientName,
          o.modality,
          o.priority,
          o.orderStatus,
          interval(o.orderDate && o.orderTime ? o.orderDate + ' ' + o.orderTime : '',
            state.appointments.find(item => item.orderId === o.id && item.examCompletedTime)?.examCompletedTime)
        ])
      };
    }

    if (selectedType === 'imaging-type-stats') {
      const modCounts = {};
      orders.forEach(o => {
        modCounts[o.modality] = (modCounts[o.modality] || 0) + 1;
      });
      const total = orders.length || 1;
      return {
        title: 'Imaging Type Statistics',
        subtitle: 'Distribution of requests across all supported modalities',
        headers: ['Imaging Modality', 'Request Count', 'Share of Volume'],
        rows: Object.keys(modCounts).map(m => [m, modCounts[m], `${Math.round((modCounts[m] / total) * 100)}%`])
      };
    }

    // urgent-cases
    const urg = orders.filter(o => o.priority === 'Urgent' || o.priority === 'STAT');
    return {
      title: 'Urgent Case Report',
      subtitle: 'STAT and Urgent imaging orders requiring prioritized execution',
      headers: ['Order ID', 'Patient', 'MRN', 'Examination', 'Priority', 'Ordering Doctor', 'Order Status'],
      rows: urg.map(o => [o.id, o.patientName, o.mrn, o.examination, o.priority, o.orderingDoctor, o.orderStatus])
    };
  }

  function attachListeners(container) {
    const syncAndRender = () => {
      selectedType = container.querySelector('#rep-type').value;
      dateRange = container.querySelector('#rep-date').value;
      statusFilter = container.querySelector('#rep-status').value;
      modalityFilter = container.querySelector('#rep-modality').value;
      staffFilter = container.querySelector('#rep-staff').value;
      render(container);
    };

    ['#rep-type', '#rep-date', '#rep-status', '#rep-modality', '#rep-staff'].forEach(sel => {
      const el = container.querySelector(sel);
      if (el) el.onchange = syncAndRender;
    });

    const genBtn = container.querySelector('#btn-rep-generate');
    if (genBtn) {
      genBtn.onclick = () => {
        syncAndRender();
        MedoraComponents.showToast('Operational report generated from current dataset.', 'success');
      };
    }

    const printBtn = container.querySelector('#btn-rep-print');
    if (printBtn) printBtn.onclick = () => window.print();

    const csvBtn = container.querySelector('#btn-rep-csv');
    if (csvBtn) {
      csvBtn.onclick = () => {
        const lines = [lastGeneratedHeaders.map(h => `"${String(h).replace(/"/g, '""')}"`).join(',')];
        lastGeneratedRows.forEach(r => lines.push(r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')));
        const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `medora-imaging-${selectedType}-${MedoraData.today}.csv`;
        a.click();
        MedoraComponents.showToast('Operational report exported as CSV.', 'success');
      };
    }
  }

  return { render };
})();
