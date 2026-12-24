/**
 * MEDORA RECEPTION PORTAL — APPOINTMENTS HUB
 * Simplified Appointments Workflow:
 * 1. Today's Appointments (No stats cards, clean table with filters, check-in, reschedule, cancel, view details)
 * 2. Upcoming Appointments (Future appointments only, date & doctor filters, actions)
 * 3. Doctor Availability (Renamed from Doctor Schedules; doctor search bar + integrated Calendar View for slot booking)
 * 4. Care Program Appointments (Chronic care & program reviews, booking & rescheduling)
 */

window.MedoraAppointmentsHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let activeTab = 'today'; // 'today' | 'upcoming' | 'schedules' | 'care-programs' | 'history'
  let appointmentTypeFilter = 'All Types';
  let todayStatusFilter = 'All';
  let upcomingDateFilter = 'All';
  let upcomingDoctorFilter = 'All';
  let historyStatusFilter = 'All';
  let doctorSearchQuery = '';
  let careProgramSearchQuery = '';
  let careProgramStatusFilter = 'All';
  let doctorViewMode = 'slots'; // 'slots' | 'calendar'
  let selectedCalDoctorId = null;
  let selectedCalDate = null;

  function render(container, initialTab = 'today') {
    const store = window.MedoraStore;
    const allAppts = store.getFacilityAppointments();
    const todayDate = new Date().toISOString().split('T')[0];

    const todayAppts = allAppts.filter(a => a.date === todayDate);
    const upcomingAppts = allAppts.filter(a => a.date > todayDate && a.status !== 'Completed' && a.status !== 'Cancelled');
    const historyAppts = allAppts.filter(a => a.date < todayDate || a.status === 'Completed' || a.status === 'Cancelled');

    function matchesType(a) {
      if (appointmentTypeFilter === 'All Types') return true;
      const cat = a.appointmentCategory || 'Doctor Appointment';
      return cat === appointmentTypeFilter;
    }

    function renderTypeFilterSelect(id) {
      return `
        <select class="select-filter" id="${id}" style="height:36px; font-size:12px;">
          <option value="All Types" ${appointmentTypeFilter === 'All Types' ? 'selected' : ''}>All Types</option>
          <option value="Doctor Appointment" ${appointmentTypeFilter === 'Doctor Appointment' ? 'selected' : ''}>Doctor Appointment</option>
          <option value="Laboratory Appointment" ${appointmentTypeFilter === 'Laboratory Appointment' ? 'selected' : ''}>Laboratory Appointment</option>
          <option value="Imaging / Radiology Appointment" ${appointmentTypeFilter === 'Imaging / Radiology Appointment' ? 'selected' : ''}>Imaging / Radiology Appointment</option>
          <option value="Other Department Appointment" ${appointmentTypeFilter === 'Other Department Appointment' ? 'selected' : ''}>Other Department Appointment</option>
        </select>
      `;
    }
    const doctors = store.getFacilityDoctors ? store.getFacilityDoctors() : [];
    const carePrograms = store.getFacilityCarePrograms ? store.getFacilityCarePrograms() : [];

    const tabMapping = {
      'today': 'today',
      'upcoming': 'upcoming',
      'schedules': 'schedules',
      'availability': 'schedules',
      'doctor-availability': 'schedules',
      'doctor-schedules': 'schedules',
      'care-programs': 'care-programs',
      'care-program': 'care-programs',
      'calendar': 'schedules',
      'history': 'history',
      'appointment-history': 'history'
    };

    if (initialTab && tabMapping[initialTab]) {
      activeTab = tabMapping[initialTab];
      if (initialTab === 'calendar') {
        doctorViewMode = 'calendar';
      }
    }

    if (!selectedCalDoctorId && doctors.length) {
      selectedCalDoctorId = doctors[0].id;
    }
    if (!selectedCalDate) {
      selectedCalDate = todayDate;
    }

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Appointments</h1>
            <p class="page-subtitle">Manage daily outpatient schedule, upcoming consultations, doctor availability, care program reviews and appointment history.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-primary" id="hub-btn-book-appointment">
              ${icons.get('plus')} Book Appointment
            </button>
          </div>
        </div>

        <!-- 5 Primary Navigation Tabs -->
        <div class="tabs-header" id="appointments-primary-tabs">
          <button class="tab-btn ${activeTab === 'today' ? 'active' : ''}" data-tab="today">
            Today's Appointments <span class="tab-count">${todayAppts.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'upcoming' ? 'active' : ''}" data-tab="upcoming">
            Upcoming Appointments <span class="tab-count">${upcomingAppts.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'schedules' ? 'active' : ''}" data-tab="schedules">
            Doctor Availability <span class="tab-count">${doctors.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'care-programs' ? 'active' : ''}" data-tab="care-programs">
            Care Program Appointments <span class="tab-count">${carePrograms.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-tab="history">
            Appointment History <span class="tab-count">${historyAppts.length}</span>
          </button>
        </div>

        <!-- Main Hub Content Area -->
        <div class="hub-content" id="appointments-tab-content">
          ${renderActiveTabContent()}
        </div>
      `;

      attachHubEvents();
    }

    function renderActiveTabContent() {
      if (activeTab === 'today') return renderTodayTab();
      if (activeTab === 'upcoming') return renderUpcomingTab();
      if (activeTab === 'schedules') return renderDoctorAvailabilityTab();
      if (activeTab === 'care-programs') return renderCareProgramsTab();
      if (activeTab === 'history') return renderHistoryTab();
      return renderTodayTab();
    }

    // ==========================================
    // 1. TODAY'S APPOINTMENTS TAB
    // ==========================================
    function renderTodayTab() {
      const filteredToday = todayAppts.filter(a => {
        if (!matchesType(a)) return false;
        if (todayStatusFilter === 'All') return true;
        return a.status === todayStatusFilter;
      });

      return `
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:12px;">
            <div class="card-title">
              ${icons.get('appointments')}
              <span>Today's Appointments (${todayDate})</span>
            </div>

            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <label style="font-size:12px; color:#666666; font-weight:500;">Type:</label>
              ${renderTypeFilterSelect('today-type-select')}
              <label style="font-size:12px; color:#666666; font-weight:500;">Status:</label>
              <select class="select-filter" id="today-status-select" style="height:36px; font-size:12px;">
                <option value="All" ${todayStatusFilter === 'All' ? 'selected' : ''}>All Statuses (${todayAppts.length})</option>
                <option value="Scheduled" ${todayStatusFilter === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
                <option value="Confirmed" ${todayStatusFilter === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="Checked-in" ${todayStatusFilter === 'Checked-in' ? 'selected' : ''}>Checked-in</option>
                <option value="Completed" ${todayStatusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient & MRN</th>
                  <th>Type</th>
                  <th>Department & Service</th>
                  <th>Assigned Professional</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${renderTodayRows(filteredToday)}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderTodayRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:32px; color:#666666;">No appointments scheduled for today matching the selected filter.</td></tr>`;
      }

      return records.map(a => {
        const isCheckedIn = a.status === 'Checked-in' || a.status === 'In Consultation' || a.status === 'Completed';
        const cat = a.appointmentCategory || 'Doctor Appointment';
        const svc = a.serviceName || a.type || 'General Consultation';
        const prof = a.doctorName || 'Not Assigned';

        return `
          <tr>
            <td style="white-space:nowrap;">
              <div style="font-weight:700; color:#111111;">${a.time}</div>
              <div style="font-size:11px; color:#777777;">${a.date}</div>
            </td>
            <td>
              <div style="font-weight:600; color:#111111;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
              <div class="text-mono" style="font-size:11px; color:#555555;">${a.mrn || 'MRN-RECORD'}</div>
            </td>
            <td>
              <span class="badge badge-neutral" style="font-size:10.5px;">${cat.replace(' Appointment', '')}</span>
            </td>
            <td>
              <div style="font-weight:500; font-size:12.5px;">${a.department || 'Not Assigned'}</div>
              <div style="font-size:11px; color:#777777;">${svc}</div>
            </td>
            <td style="font-size:12.5px;">${prof}</td>
            <td>${getAppointmentBadge(a.status)}</td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end; gap:6px; flex-wrap:nowrap;">
                ${a.status === 'Scheduled' ? `
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.confirmAppointmentAction('${a.id}')" title="Confirm Appointment">
                    ${icons.get('check')} Confirm
                  </button>
                ` : ''}
                ${!isCheckedIn ? `
                  <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCheckinModal('${a.id}')" title="Check-in Patient">
                    Check-in
                  </button>
                ` : `
                  <span class="badge badge-success" style="font-size:11px;">Checked-in</span>
                `}
                <button class="btn btn-icon-only" onclick="MedoraActions.printPatientSticker('${a.patientId}', '${a.id}')" title="Print / Reprint Sticker">
                  ${icons.get('printer')}
                </button>
                <div class="medora-action-menu">
                  <button type="button" class="medora-action-toggle" onclick="toggleMedoraActionMenu(this, event)" title="More Actions" aria-label="More Actions">&#8942;</button>
                  <div class="medora-action-dropdown">
                    <button type="button" class="medora-action-item" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')">View Details</button>
                    <button type="button" class="medora-action-item" onclick="MedoraActions.openRescheduleModal('${a.id}')">Reschedule</button>
                    <button type="button" class="medora-action-item danger" onclick="MedoraActions.cancelAppointmentAction('${a.id}')">Cancel Appointment</button>
                  </div>
                </div>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // ==========================================
    // 2. UPCOMING APPOINTMENTS TAB
    // ==========================================
    function renderUpcomingTab() {
      let filtered = upcomingAppts.filter(matchesType);

      if (upcomingDoctorFilter !== 'All') {
        filtered = filtered.filter(a => a.doctorId === upcomingDoctorFilter || (a.doctorName && a.doctorName.includes(upcomingDoctorFilter)));
      }
      if (upcomingDateFilter !== 'All') {
        filtered = filtered.filter(a => a.date === upcomingDateFilter);
      }

      // Unique upcoming dates for filter
      const dates = [...new Set(upcomingAppts.map(a => a.date))].sort();

      return `
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:12px;">
            <div class="card-title">
              ${icons.get('appointments')}
              <span>Upcoming Scheduled Appointments (${filtered.length})</span>
            </div>

            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              ${renderTypeFilterSelect('upcoming-type-select')}
              <select class="select-filter" id="upcoming-doctor-select" style="height:36px; font-size:12px;">
                <option value="All" ${upcomingDoctorFilter === 'All' ? 'selected' : ''}>All Doctors</option>
                ${doctors.map(d => `
                  <option value="${d.id}" ${upcomingDoctorFilter === d.id ? 'selected' : ''}>${d.name}</option>
                `).join('')}
              </select>

              <select class="select-filter" id="upcoming-date-select" style="height:36px; font-size:12px;">
                <option value="All" ${upcomingDateFilter === 'All' ? 'selected' : ''}>All Future Dates</option>
                ${dates.map(dt => `
                  <option value="${dt}" ${upcomingDateFilter === dt ? 'selected' : ''}>${dt}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient & MRN</th>
                  <th>Type</th>
                  <th>Department & Service</th>
                  <th>Assigned Professional</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${renderUpcomingRows(filtered)}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderUpcomingRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:32px; color:#666666;">No upcoming future appointments found for the selected filter.</td></tr>`;
      }

      return records.map(a => {
        const cat = a.appointmentCategory || 'Doctor Appointment';
        const svc = a.serviceName || a.type || 'Consultation';
        const prof = a.doctorName || 'Not Assigned';
        return `
        <tr>
          <td>
            <div style="font-weight:700; color:#111111;">${a.date}</div>
            <div style="font-size:11.5px; color:#666666;">${a.time}</div>
          </td>
          <td>
            <div style="font-weight:600; color:#111111;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
            <div class="text-mono" style="font-size:11px; color:#555555;">${a.mrn || 'MRN-RECORD'}</div>
          </td>
          <td><span class="badge badge-neutral" style="font-size:10.5px;">${cat.replace(' Appointment', '')}</span></td>
          <td>
            <div style="font-weight:500; font-size:12.5px;">${a.department || 'Not Assigned'}</div>
            <div style="font-size:11px; color:#777777;">${svc}</div>
          </td>
          <td>${prof}</td>
          <td>${getAppointmentBadge(a.status)}</td>
          <td style="text-align:right;">
            <div class="table-actions" style="justify-content:flex-end;">
              ${a.status === 'Scheduled' ? `
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.confirmAppointmentAction('${a.id}')" title="Confirm Appointment">
                  ${icons.get('check')} Confirm
                </button>
              ` : ''}
              <button class="btn btn-icon-only" onclick="MedoraActions.printPatientSticker('${a.patientId}', '${a.id}')" title="Print / Reprint Sticker">
                ${icons.get('printer')}
              </button>
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')" title="View Details">
                ${icons.get('eye')} Details
              </button>
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openRescheduleModal('${a.id}')" title="Reschedule">
                ${icons.get('clock')} Reschedule
              </button>
              <button class="btn btn-icon-only" onclick="MedoraActions.cancelAppointmentAction('${a.id}')" title="Cancel Appointment">
                ${icons.get('x')}
              </button>
            </div>
          </td>
        </tr>
      `;
      }).join('');
    }

    // ==========================================
    // 3. DOCTOR AVAILABILITY TAB (With Calendar View)
    // ==========================================
    function renderDoctorAvailabilityTab() {
      let filteredDoctors = doctors;
      if (doctorSearchQuery) {
        const q = doctorSearchQuery.toLowerCase();
        filteredDoctors = doctors.filter(d => 
          d.name.toLowerCase().includes(q) || 
          d.department.toLowerCase().includes(q) || 
          (d.specialty && d.specialty.toLowerCase().includes(q))
        );
      }

      return `
        <!-- Search and View-Mode Toggle Bar -->
        <div class="card" style="margin-bottom:18px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div style="flex:1; min-width:280px; position:relative;">
              <div style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#666666;">
                ${icons.get('search')}
              </div>
              <input type="text" 
                     class="form-control" 
                     id="doctor-search-input" 
                     style="height:40px; padding-left:36px; font-size:13px;" 
                     placeholder="Search doctor by name, medical specialty or department..." 
                     value="${doctorSearchQuery}" />
            </div>

            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:6px;">
                <label style="font-size:11.5px; font-weight:600; color:#555555;">Date:</label>
                <input type="date" class="form-control" id="roster-date-select" value="${selectedCalDate}" style="height:34px; width:145px; font-size:12px;" />
              </div>
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openBlockSlotModal()" title="Block consultation slots for clinical reasons">
                ${icons.get('lock')} Block Slot
              </button>
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openHolidayScheduleModal()" title="View upcoming institutional closures and coverage">
                ${icons.get('calendar') || icons.get('appointments')} Holiday Schedule
              </button>

              <!-- View Switcher (Doctor Slot Cards vs Interactive Calendar View) -->
              <div class="btn-group" style="display:inline-flex; border:1px solid #DDDDDD; border-radius:4px; overflow:hidden;">
                <button class="btn btn-sm ${doctorViewMode === 'slots' ? 'btn-primary' : 'btn-secondary'}" id="btn-view-doctor-slots" style="border-radius:0; border:none;">
                  Doctor Roster & Slots
                </button>
                <button class="btn btn-sm ${doctorViewMode === 'calendar' ? 'btn-primary' : 'btn-secondary'}" id="btn-view-doctor-calendar" style="border-radius:0; border:none; border-left:1px solid #DDDDDD;">
                  ${icons.get('appointments')} Calendar View
                </button>
              </div>
            </div>
          </div>

          <!-- Clear 3-State Slot Legend -->
          <div style="display:flex; align-items:center; gap:16px; margin-top:12px; padding-top:10px; border-top:1px solid #EEEEEE; font-size:11.5px; color:#555555; flex-wrap:wrap;">
            <span style="font-weight:600; color:#111111;">Slot Legend (${selectedCalDate}):</span>
            <span style="display:inline-flex; align-items:center; gap:5px;">
              <span style="width:12px; height:12px; border-radius:3px; background:#FFFFFF; border:1.5px solid #16A34A; display:inline-block;"></span> Available (Click to Book)
            </span>
            <span style="display:inline-flex; align-items:center; gap:5px;">
              <span style="width:12px; height:12px; border-radius:3px; background:#FEF3C7; border:1px solid #D97706; display:inline-block;"></span> Booked Slot
            </span>
            <span style="display:inline-flex; align-items:center; gap:5px;">
              <span style="width:12px; height:12px; border-radius:3px; background:#E5E7EB; border:1px dashed #9CA3AF; display:inline-block;"></span> Unavailable / Blocked
            </span>
          </div>
        </div>

        ${doctorViewMode === 'slots' ? renderDoctorSlotsView(filteredDoctors) : renderDoctorCalendarView(filteredDoctors)}
      `;
    }

    function renderDoctorSlotsView(docList) {
      if (!docList.length) {
        return `<div class="card" style="text-align:center; padding:32px; color:#666666;">No clinical doctors matching your search query.</div>`;
      }

      return `
        <div style="display:flex; flex-direction:column; gap:16px;">
          ${docList.map(doc => {
            const slotObjects = store.getDoctorSlotsForDate ? store.getDoctorSlotsForDate(doc.id, selectedCalDate) : [];
            const availCount = slotObjects.filter(s => s.status === 'Available').length;
            const bookedCount = slotObjects.filter(s => s.status === 'Booked').length;
            const unavailCount = slotObjects.filter(s => s.status === 'Unavailable').length;

            return `
              <div class="card" style="margin-bottom:0;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; margin-bottom:14px; padding-bottom:12px; border-bottom:1px solid #EEEEEE;">
                  <div style="display:flex; align-items:center; gap:14px;">
                    <div style="width:46px; height:46px; border-radius:50%; background:var(--sidebar-bg); color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:15px; border:1px solid var(--kpi-blue-border);">
                      ${doc.name.replace('Dr. ', '').split(' ').map(n=>n[0]).join('')}
                    </div>
                    <div>
                      <div style="font-size:15px; font-weight:700; color:#111111;">${doc.name}</div>
                      <div style="font-size:12px; color:#555555; margin-top:2px;">
                        ${doc.specialty || doc.department} • <strong>${doc.department}</strong>
                      </div>
                      <div style="font-size:11.5px; color:#777777; margin-top:2px;">
                        Room: ${doc.room || 'Consulting Room'} • Working Hours: ${doc.hours || '08:00 AM – 04:00 PM'}
                      </div>
                    </div>
                  </div>

                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span class="badge ${doc.status === 'Available' ? 'badge-success' : 'badge-warning'}">
                      <span class="badge-dot"></span>
                      ${doc.status}
                    </span>
                    <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openBlockSlotModal('${doc.id}')" title="Block a consultation slot">
                      Block Slot
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="MedoraActions.openBookAppointmentModal(null, '${doc.id}', null, '${selectedCalDate}')">
                      ${icons.get('plus')} Book Slot
                    </button>
                  </div>
                </div>

                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:6px;">
                    <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#555555;">
                      Slots for ${selectedCalDate}: <span style="color:#15803D;">${availCount} Available</span> · <span style="color:#B45309;">${bookedCount} Booked</span> · <span style="color:#6B7280;">${unavailCount} Unavailable</span>
                    </div>
                    <div style="font-size:11px; color:#777777;">
                      Click any available slot to book immediately
                    </div>
                  </div>

                  <div style="display:flex; flex-wrap:wrap; gap:8px;">
                    ${slotObjects.map(slot => {
                      if (slot.status === 'Booked') {
                        return `
                          <div class="slot-pill slot-booked" style="cursor:not-allowed; padding:6px 12px; background:#FEF3C7; border:1px solid #F59E0B; border-radius:4px; font-size:12px; color:#92400E;" title="Booked${slot.patientName ? ' — ' + slot.patientName : ''}">
                            <strong>${slot.time}</strong> · Booked
                          </div>
                        `;
                      }
                      if (slot.status === 'Unavailable') {
                        return `
                          <div class="slot-pill slot-unavailable" style="cursor:not-allowed; padding:6px 12px; background:#F3F4F6; border:1px dashed #9CA3AF; border-radius:4px; font-size:12px; color:#6B7280; text-decoration:line-through;" title="Unavailable: ${slot.reason || 'Blocked'}">
                            ${icons.get('lock')} ${slot.time} · Unavailable
                          </div>
                        `;
                      }
                      return `
                        <button type="button" 
                                class="slot-pill slot-available" 
                                style="cursor:pointer; padding:6px 12px; background:#FFFFFF; border:1.5px solid #16A34A; border-radius:4px; font-size:12px; font-weight:600; color:#111111;"
                                onclick="MedoraActions.openBookAppointmentModal(null, '${doc.id}', '${slot.time}', '${selectedCalDate}')" 
                                title="Click to book ${slot.time} on ${selectedCalDate}">
                          ${slot.time} · Available
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function renderDoctorCalendarView(docList) {
      const selectedDoc = doctors.find(d => d.id === selectedCalDoctorId) || doctors[0];
      const slotObjects = selectedDoc && store.getDoctorSlotsForDate ? store.getDoctorSlotsForDate(selectedDoc.id, selectedCalDate) : [];
      const availCount = slotObjects.filter(s => s.status === 'Available').length;
      const bookedCount = slotObjects.filter(s => s.status === 'Booked').length;
      const unavailCount = slotObjects.filter(s => s.status === 'Unavailable').length;

      return `
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:12px;">
            <div class="card-title">
              ${icons.get('appointments')}
              <span>Calendar Schedule: ${selectedDoc ? selectedDoc.name : 'Doctor'}</span>
            </div>

            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <select class="select-filter" id="cal-doc-select" style="height:36px; font-size:12px;">
                ${doctors.map(d => `
                  <option value="${d.id}" ${d.id === (selectedDoc ? selectedDoc.id : '') ? 'selected' : ''}>${d.name} (${d.department})</option>
                `).join('')}
              </select>

              <input type="date" class="form-control" id="cal-date-select" value="${selectedCalDate}" style="height:36px; width:150px; font-size:12px;" />
            </div>
          </div>

          <div style="padding:14px; background:#FAFAFA; border-bottom:1px solid #DDDDDD; font-size:12px; color:#444444; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <div>
              <strong>Working Hours:</strong> ${selectedDoc ? selectedDoc.hours || '08:00 AM – 04:00 PM' : '08:00 AM – 04:00 PM'} • 
              <strong>Specialization:</strong> ${selectedDoc ? selectedDoc.specialty || selectedDoc.department : 'General'} • 
              <strong>Room:</strong> ${selectedDoc ? selectedDoc.room || 'Consulting Room' : 'Room 101'}
            </div>
            <div>
              <strong style="color:#15803D;">${availCount} Available</strong> · <strong style="color:#B45309;">${bookedCount} Booked</strong> · <strong style="color:#6B7280;">${unavailCount} Unavailable</strong>
            </div>
          </div>

          <div style="padding: 20px;">
            <h4 style="font-size:13px; font-weight:700; margin-bottom:12px; color:#111111;">
              Dynamic Appointment Slots for ${selectedDoc ? selectedDoc.name : ''} on ${selectedCalDate}
            </h4>
            <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(155px, 1fr)); gap:10px;">
              ${slotObjects.map(slot => {
                if (slot.status === 'Booked') {
                  return `
                    <div style="padding:10px; background:#FEF3C7; border:1px solid #F59E0B; border-radius:4px; text-align:center; font-size:12px; color:#92400E; cursor:not-allowed;">
                      <div style="font-weight:700;">${slot.time}</div>
                      <span class="badge badge-warning" style="font-size:10px; margin-top:4px;">Booked</span>
                      ${slot.patientName ? `<div style="font-size:10.5px; margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${slot.patientName}</div>` : ''}
                    </div>
                  `;
                }
                if (slot.status === 'Unavailable') {
                  return `
                    <div style="padding:10px; background:#F3F4F6; border:1px dashed #9CA3AF; border-radius:4px; text-align:center; font-size:12px; color:#6B7280; cursor:not-allowed;">
                      <div style="font-weight:600; text-decoration:line-through;">${slot.time}</div>
                      <span class="badge badge-neutral" style="font-size:10px; margin-top:4px;">Unavailable</span>
                      <div style="font-size:10px; margin-top:3px;">${slot.reason || 'Blocked'}</div>
                    </div>
                  `;
                }
                return `
                  <div style="padding:10px; background:#FFFFFF; border:1.5px solid #16A34A; border-radius:4px; text-align:center; font-size:12px; color:#111111; cursor:pointer;"
                       onclick="MedoraActions.openBookAppointmentModal(null, '${selectedDoc.id}', '${slot.time}', '${selectedCalDate}')"
                       title="Book ${slot.time} on ${selectedCalDate} for ${selectedDoc.name}">
                    <div style="font-weight:700;">${slot.time}</div>
                    <span class="badge badge-success" style="font-size:10px; margin-top:4px;">Available</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    // ==========================================
    // 4. CARE PROGRAM APPOINTMENTS TAB (REC-P1-027)
    // ==========================================
    function renderCareProgramsTab() {
      const totalEnrolled = carePrograms.length;
      const scheduledReviews = carePrograms.filter(c => (c.status || '').toLowerCase().includes('scheduled')).length;
      const activeEnrolled = carePrograms.filter(c => (c.status || '').toLowerCase().includes('active')).length;
      const pendingFollowup = carePrograms.filter(c => (c.status || '').toLowerCase().includes('pending')).length;

      let filtered = carePrograms;
      if (careProgramStatusFilter !== 'All') {
        filtered = filtered.filter(c => c.status === careProgramStatusFilter);
      }
      if (careProgramSearchQuery) {
        const q = careProgramSearchQuery.toLowerCase();
        filtered = filtered.filter(c => 
          (c.patientName || '').toLowerCase().includes(q) ||
          (c.mrn || '').toLowerCase().includes(q) ||
          (c.programName || '').toLowerCase().includes(q) ||
          (c.coordinator || c.assignedDoctor || '').toLowerCase().includes(q) ||
          (c.stage || '').toLowerCase().includes(q)
        );
      }

      return `
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:12px;">
            <div class="card-title">
              ${icons.get('appointments')}
              <span>Care Program Coordination & Tracking (${filtered.length})</span>
            </div>

            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <input type="text" class="form-control" id="care-program-search-input" value="${careProgramSearchQuery}" placeholder="Search patient, MRN, program..." style="width:220px; height:36px; font-size:12px;" />

              <select class="select-filter" id="care-program-status-select" style="height:36px; font-size:12px;">
                <option value="All" ${careProgramStatusFilter === 'All' ? 'selected' : ''}>All Statuses (${carePrograms.length})</option>
                <option value="Active Enrolled" ${careProgramStatusFilter === 'Active Enrolled' ? 'selected' : ''}>Active Enrolled</option>
                <option value="Scheduled Review" ${careProgramStatusFilter === 'Scheduled Review' ? 'selected' : ''}>Scheduled Review</option>
                <option value="Pending Lab Follow-up" ${careProgramStatusFilter === 'Pending Lab Follow-up' ? 'selected' : ''}>Pending Lab Follow-up</option>
              </select>

              <button class="btn btn-primary btn-sm" onclick="MedoraActions.openBookAppointmentModal(null, null, null, null, 'Care Program Appointment')">
                ${icons.get('plus')} Book Care Program Appointment
              </button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Care Program</th>
                  <th>Assigned Doctor / Coordinator</th>
                  <th>Enrollment Date</th>
                  <th>Next Scheduled Review</th>
                  <th>Program Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${renderCareProgramRows(filtered)}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderCareProgramRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="8" style="text-align:center; padding:32px; color:#666666;">No care program appointments found matching the filter.</td></tr>`;
      }

      return records.map(c => `
        <tr>
          <td>
            <div style="font-weight:600; color:#111111;">${window.MedoraComponents.renderPatientNameLink(c.patientName, c.patientId, c.mrn)}</div>
            <div style="font-size:11px; color:var(--text-secondary);">${c.stage || 'Maintenance Phase'}</div>
          </td>
          <td class="text-mono" style="font-size:12px; color:#555555;">${c.mrn || 'MRN-RECORD'}</td>
          <td>
            <span class="badge badge-neutral" style="font-weight:600;">${c.programName}</span>
          </td>
          <td>${c.coordinator || c.assignedDoctor || 'Care Management Team'}</td>
          <td style="font-size:12px; color:#666666;">${c.enrollmentDate || c.enrolledDate || '2026-01-10'}</td>
          <td>
            <span style="font-size:12px; font-weight:700; color:#111111;">${c.nextReviewDate || 'Scheduled Today'}</span>
          </td>
          <td>
            <span class="badge ${c.status === 'Scheduled Review' || c.status === 'Active Enrolled' ? 'badge-success' : 'badge-warning'}">
              <span class="badge-dot"></span>${c.status || 'Active Enrolled'}
            </span>
          </td>
          <td style="text-align:right;">
            <div class="table-actions" style="justify-content:flex-end; gap:6px;">
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCareProgramDetailsModal('${c.id}')" title="View Enrollment Status & Tracked Appointments">
                ${icons.get('eye')} Details
              </button>
              <button class="btn btn-primary btn-sm" onclick="MedoraActions.openBookAppointmentModal('${c.patientId}', null, null, null, 'Care Program Appointment')" title="Schedule Care Program Appointment">
                ${icons.get('plus')} Schedule
              </button>
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.printCareScheduleSlip('${c.id}')" title="Print Care Program Schedule">
                ${icons.get('printer')} Print Schedule
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }

    // ==========================================
    // 5. APPOINTMENT HISTORY TAB
    // ==========================================
    function renderHistoryTab() {
      let filteredHistory = historyAppts.filter(matchesType);
      if (historyStatusFilter !== 'All') {
        filteredHistory = filteredHistory.filter(a => a.status === historyStatusFilter);
      }

      return `
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:12px;">
            <div class="card-title">
              ${icons.get('clock')}
              <span>Past Appointment History</span>
            </div>

            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <label style="font-size:12px; color:#666666; font-weight:500;">Type:</label>
              ${renderTypeFilterSelect('history-type-select')}
              <label style="font-size:12px; color:#666666; font-weight:500;">Status:</label>
              <select class="select-filter" id="history-status-select" style="height:36px; font-size:12px;">
                <option value="All" ${historyStatusFilter === 'All' ? 'selected' : ''}>All Historical Statuses (${historyAppts.length})</option>
                <option value="Completed" ${historyStatusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
                <option value="Cancelled" ${historyStatusFilter === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                <option value="Rescheduled" ${historyStatusFilter === 'Rescheduled' ? 'selected' : ''}>Rescheduled</option>
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient & MRN</th>
                  <th>Type</th>
                  <th>Department & Service</th>
                  <th>Assigned Professional</th>
                  <th>Final Outcome</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredHistory.length ? filteredHistory.map(a => {
                  const cat = a.appointmentCategory || 'Doctor Appointment';
                  const svc = a.serviceName || a.type || 'Consultation';
                  return `
                  <tr>
                    <td>
                      <div style="font-weight:700; color:#111111;">${a.date}</div>
                      <div style="font-size:11.5px; color:#666666;">${a.time}</div>
                    </td>
                    <td>
                      <div style="font-weight:600; color:#111111;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
                      <div class="text-mono" style="font-size:11px; color:#555555;">${a.mrn || 'MRN-RECORD'}</div>
                    </td>
                    <td><span class="badge badge-neutral" style="font-size:10.5px;">${cat.replace(' Appointment', '')}</span></td>
                    <td>
                      <div style="font-weight:500; font-size:12.5px;">${a.department || 'Not Assigned'}</div>
                      <div style="font-size:11px; color:#777777;">${svc}</div>
                    </td>
                    <td>${a.doctorName || 'Not Assigned'}</td>
                    <td>${getAppointmentBadge(a.status)}</td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="btn btn-icon-only" onclick="MedoraActions.printPatientSticker('${a.patientId}', '${a.id}')" title="Reprint Sticker">
                          ${icons.get('printer')}
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')" title="View Historical Details">
                          ${icons.get('eye')} Details
                        </button>
                        <a href="#patient-profile?id=${a.patientId || ''}" class="btn btn-icon-only" title="View Patient Profile">
                          ${icons.get('user')}
                        </a>
                      </div>
                    </td>
                  </tr>
                `;
                }).join('') : `<tr><td colspan="7" style="text-align:center; padding:32px; color:#666666;">No historical appointment records found matching the filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function getAppointmentBadge(status) {
      switch (status) {
        case 'Checked-in':
        case 'Checked In':
          return `<span class="badge badge-success"><span class="badge-dot"></span>Checked-in</span>`;
        case 'Confirmed':
          return `<span class="badge badge-success">Confirmed</span>`;
        case 'Scheduled':
          return `<span class="badge badge-neutral">Scheduled</span>`;
        case 'Completed':
        case 'Completed Visit':
          return `<span class="badge badge-neutral">Completed</span>`;
        case 'Rescheduled':
          return `<span class="badge badge-warning">Rescheduled</span>`;
        case 'Cancelled':
          return `<span class="badge badge-critical">Cancelled</span>`;
        default:
          return `<span class="badge badge-neutral">${status}</span>`;
      }
    }

    function attachHubEvents() {
      // Primary Tab Click Handlers
      document.querySelectorAll('#appointments-primary-tabs .tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      // Top Book Button
      const bookBtn = document.getElementById('hub-btn-book-appointment');
      if (bookBtn) {
        bookBtn.onclick = () => window.MedoraActions.openBookAppointmentModal();
      }

      // Appointment Type filters (shared across Today, Upcoming, History)
      ['today-type-select', 'upcoming-type-select', 'history-type-select'].forEach(selId => {
        const el = document.getElementById(selId);
        if (el) {
          el.onchange = (e) => {
            appointmentTypeFilter = e.target.value;
            updateView();
          };
        }
      });

      // Today status filter
      const todayFilter = document.getElementById('today-status-select');
      if (todayFilter) {
        todayFilter.onchange = (e) => {
          todayStatusFilter = e.target.value;
          updateView();
        };
      }

      // Upcoming filters
      const upDoc = document.getElementById('upcoming-doctor-select');
      if (upDoc) {
        upDoc.onchange = (e) => {
          upcomingDoctorFilter = e.target.value;
          updateView();
        };
      }
      const upDate = document.getElementById('upcoming-date-select');
      if (upDate) {
        upDate.onchange = (e) => {
          upcomingDateFilter = e.target.value;
          updateView();
        };
      }

      // History status filter
      const histFilter = document.getElementById('history-status-select');
      if (histFilter) {
        histFilter.onchange = (e) => {
          historyStatusFilter = e.target.value;
          updateView();
        };
      }

      // Doctor search
      const docInput = document.getElementById('doctor-search-input');
      if (docInput) {
        docInput.oninput = (e) => {
          doctorSearchQuery = e.target.value;
          const content = document.getElementById('appointments-tab-content');
          if (content) content.innerHTML = renderDoctorAvailabilityTab();
          attachHubEvents();
        };
      }

      // Doctor view switchers
      const btnSlots = document.getElementById('btn-view-doctor-slots');
      if (btnSlots) {
        btnSlots.onclick = () => {
          doctorViewMode = 'slots';
          updateView();
        };
      }
      const btnCal = document.getElementById('btn-view-doctor-calendar');
      if (btnCal) {
        btnCal.onclick = () => {
          doctorViewMode = 'calendar';
          updateView();
        };
      }

      // Roster date picker
      const rosterDate = document.getElementById('roster-date-select');
      if (rosterDate) {
        rosterDate.onchange = (e) => {
          selectedCalDate = e.target.value;
          updateView();
        };
      }

      // Calendar controls
      const calDoc = document.getElementById('cal-doc-select');
      if (calDoc) {
        calDoc.onchange = (e) => {
          selectedCalDoctorId = e.target.value;
          updateView();
        };
      }
      const calDate = document.getElementById('cal-date-select');
      if (calDate) {
        calDate.onchange = (e) => {
          selectedCalDate = e.target.value;
          updateView();
        };
      }

      // Care Program Coordination filters (REC-P1-027)
      const careInput = document.getElementById('care-program-search-input');
      if (careInput) {
        careInput.oninput = (e) => {
          careProgramSearchQuery = e.target.value;
          const content = document.getElementById('appointments-tab-content');
          if (content) content.innerHTML = renderCareProgramsTab();
          attachHubEvents();
        };
      }
      const careStatus = document.getElementById('care-program-status-select');
      if (careStatus) {
        careStatus.onchange = (e) => {
          careProgramStatusFilter = e.target.value;
          const content = document.getElementById('appointments-tab-content');
          if (content) content.innerHTML = renderCareProgramsTab();
          attachHubEvents();
        };
      }
    }

    // Initial render
    updateView();
  }

  return { render };
})();
