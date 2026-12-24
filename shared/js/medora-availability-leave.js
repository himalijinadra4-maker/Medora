/**
 * MEDORA-AVAILABILITY-LEAVE.JS — Shared "My Availability & Leave" Module
 *
 * Functional & layout reference: Imaging Portal (leave-settings)
 * Connected to: MedoraBridge ("leaveRequests", "shifts") & MedoraIdentity
 * Rules:
 * - Initial status is ALWAYS "Pending".
 * - No self-approval or self-rejection controls.
 * - Availability (Online/Offline) is synced with the portal top-bar control
 *   and kept strictly separate from leave approval status.
 */
(function (global) {
  'use strict';

  function esc(val) {
    return String(val == null ? '' : val).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function todayIso() {
    return new Date().toISOString().split('T')[0];
  }

  function fmtDate(value) {
    if (!value) return '—';
    try {
      return new Date(value + 'T12:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
      });
    } catch (_e) {
      return value;
    }
  }

  function storageKey(portalId) {
    return 'medora_portal_leave_requests_' + String(portalId || 'default').replace(/[^a-z0-9_-]/gi, '_');
  }

  function readLocal(portalId) {
    try {
      const raw = global.localStorage.getItem(storageKey(portalId));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function writeLocal(portalId, list) {
    try {
      global.localStorage.setItem(storageKey(portalId), JSON.stringify(list));
    } catch (_e) {}
  }

  function resolveLinkedId(portalId, staffId) {
    if (global.MedoraIdentity && typeof global.MedoraIdentity.getLinkedStaffId === 'function') {
      try {
        return global.MedoraIdentity.getLinkedStaffId(portalId, staffId) || staffId;
      } catch (_e) {}
    }
    return staffId;
  }

  function getMergedRequests(portalId, staffId, initialSeed) {
    const linkedId = resolveLinkedId(portalId, staffId);
    const ids = new Set([staffId, linkedId].filter(Boolean));
    const map = new Map();

    // Local portal records
    let local = readLocal(portalId);
    if (!local.length && Array.isArray(initialSeed) && initialSeed.length) {
      local = initialSeed.slice();
      writeLocal(portalId, local);
    }
    local.forEach(function (item) {
      if (item && item.id) map.set(item.id, item);
    });

    // Authoritative HR / MedoraBridge records (if available)
    if (global.MedoraBridge && typeof global.MedoraBridge.list === 'function') {
      try {
        const bridgeList = global.MedoraBridge.list('leaveRequests') || [];
        bridgeList.forEach(function (item) {
          if (!item || !item.id) return;
          const matchStaff = ids.has(item.staffId) || ids.has(item.employeeId) || ids.has(item.linkedStaffId);
          const matchPortal = item.sourcePortal === portalId;
          if (matchStaff || matchPortal) {
            const existing = map.get(item.id) || {};
            map.set(item.id, Object.assign({}, existing, item));
          }
        });
      } catch (_e) {}
    }

    return Array.from(map.values()).sort(function (a, b) {
      return String(b.startDate || '').localeCompare(String(a.startDate || ''));
    });
  }

  function statusBadge(status) {
    const s = String(status || 'Pending');
    if (s === 'Approved') return '<span class="badge badge-success"><span class="badge-dot"></span>Approved</span>';
    if (s === 'Rejected') return '<span class="badge badge-critical"><span class="badge-dot"></span>Rejected</span>';
    return '<span class="badge badge-warning"><span class="badge-dot"></span>Pending</span>';
  }

  function availabilityBadge(status) {
    const isOnline = String(status || 'Online').toLowerCase() !== 'offline';
    return isOnline
      ? '<span class="badge badge-success"><span class="badge-dot"></span>Online</span>'
      : '<span class="badge badge-neutral"><span class="badge-dot"></span>Offline</span>';
  }

  function openApplyModal(opts, onSaved) {
    const existing = document.getElementById('medora-al-modal-overlay');
    if (existing) existing.remove();

    const today = todayIso();
    const overlay = document.createElement('div');
    overlay.id = 'medora-al-modal-overlay';
    overlay.className = 'medora-al-modal-overlay';
    overlay.innerHTML =
      '<div class="medora-al-modal" role="dialog" aria-modal="true" aria-labelledby="medora-al-modal-title">' +
        '<div class="medora-al-modal-header">' +
          '<h3 id="medora-al-modal-title">Apply for Leave</h3>' +
          '<button type="button" class="medora-al-close" id="medora-al-close-btn" aria-label="Close">&times;</button>' +
        '</div>' +
        '<form id="medora-al-form" class="medora-al-modal-body">' +
          '<div class="form-group" style="margin-bottom:12px;">' +
            '<label class="form-label" for="medora-al-type">Leave Type <span class="required">*</span></label>' +
            '<select class="form-control" id="medora-al-type" required>' +
              '<option value="">Select type</option>' +
              '<option value="Annual Leave">Annual Leave</option>' +
              '<option value="Sick Leave">Sick Leave</option>' +
              '<option value="Personal Leave">Personal Leave</option>' +
              '<option value="Emergency Leave">Emergency Leave</option>' +
              '<option value="Other">Other</option>' +
            '</select>' +
          '</div>' +
          '<div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">' +
            '<div class="form-group">' +
              '<label class="form-label" for="medora-al-start">Start Date <span class="required">*</span></label>' +
              '<input class="form-control" id="medora-al-start" type="date" min="' + today + '" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="medora-al-end">End Date <span class="required">*</span></label>' +
              '<input class="form-control" id="medora-al-end" type="date" min="' + today + '" required />' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="medora-al-reason">Reason <span class="required">*</span></label>' +
            '<textarea class="form-control" id="medora-al-reason" rows="3" placeholder="Provide brief reason for leave request..." required></textarea>' +
          '</div>' +
          '<div id="medora-al-error" style="display:none; color:#B91C1C; font-size:12px; margin-top:8px;"></div>' +
        '</form>' +
        '<div class="medora-al-modal-footer">' +
          '<button type="button" class="btn btn-secondary" id="medora-al-cancel-btn">Cancel</button>' +
          '<button type="submit" form="medora-al-form" class="btn btn-primary">Submit Request</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    const close = function () { overlay.remove(); };
    overlay.querySelector('#medora-al-close-btn').onclick = close;
    overlay.querySelector('#medora-al-cancel-btn').onclick = close;
    overlay.onclick = function (e) { if (e.target === overlay) close(); };

    overlay.querySelector('#medora-al-form').onsubmit = function (e) {
      e.preventDefault();
      const errEl = overlay.querySelector('#medora-al-error');
      const type = overlay.querySelector('#medora-al-type').value.trim();
      const startDate = overlay.querySelector('#medora-al-start').value.trim();
      const endDate = overlay.querySelector('#medora-al-end').value.trim();
      const reason = overlay.querySelector('#medora-al-reason').value.trim();

      if (!type || !startDate || !endDate || !reason || startDate < today || endDate < startDate) {
        errEl.style.display = 'block';
        errEl.textContent = 'Enter a valid leave type, date range (start date today or later), and reason.';
        return;
      }

      const existingList = getMergedRequests(opts.portalId, opts.staffId, opts.seedRequests);
      const overlap = existingList.some(function (item) {
        return ['Pending', 'Approved'].includes(item.status) &&
          item.startDate <= endDate && item.endDate >= startDate;
      });
      if (overlap) {
        errEl.style.display = 'block';
        errEl.textContent = 'A Pending or Approved leave request already covers part of this date range.';
        return;
      }

      const linkedStaffId = resolveLinkedId(opts.portalId, opts.staffId);
      const id = 'LEAVE-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const record = {
        id: id,
        staffId: opts.staffId,
        employeeId: linkedStaffId,
        linkedStaffId: linkedStaffId,
        staffName: opts.staffName || 'Staff Member',
        role: opts.role || '',
        department: opts.department || '',
        type: type,
        startDate: startDate,
        endDate: endDate,
        reason: reason,
        status: 'Pending',
        submittedAt: new Date().toISOString(),
        sourcePortal: opts.portalId
      };

      const local = readLocal(opts.portalId);
      local.unshift(record);
      writeLocal(opts.portalId, local);

      if (global.MedoraBridge && typeof global.MedoraBridge.upsert === 'function') {
        try {
          global.MedoraBridge.upsert('leaveRequests', record, opts.portalId);
          if (typeof global.MedoraBridge.notify === 'function') {
            global.MedoraBridge.notify({
              title: 'Leave Request Pending — ' + (opts.staffName || opts.staffId),
              targetPortal: 'hr-payroll',
              sourcePortal: opts.portalId,
              details: type + ' (' + startDate + ' to ' + endDate + ')'
            });
          }
        } catch (_err) {}
      }

      close();
      if (typeof onSaved === 'function') onSaved(record);
    };
  }

  function renderHtml(opts) {
    const portalId = opts.portalId || 'default';
    const staffId = opts.staffId || 'STAFF-001';
    const availability = typeof opts.getAvailability === 'function' ? opts.getAvailability() : (opts.availability || 'Online');
    const workingHours = opts.workingHours || 'Mon–Fri, 08:00 AM – 05:00 PM';
    const requests = getMergedRequests(portalId, staffId, opts.seedRequests);
    const today = todayIso();
    const approved = requests.filter(function (item) {
      return item.status === 'Approved' && item.endDate >= today;
    }).sort(function (a, b) {
      return String(a.startDate).localeCompare(String(b.startDate));
    });

    const approvedHtml = approved.length
      ? '<ul class="leave-approved-list">' + approved.map(function (item) {
          return '<li><strong>' + esc(item.type) + '</strong><span>' +
            esc(fmtDate(item.startDate)) +
            (item.endDate !== item.startDate ? ' – ' + esc(fmtDate(item.endDate)) : '') +
            '</span></li>';
        }).join('') + '</ul>'
      : '<p class="leave-settings-empty text-sub">No upcoming approved leave.</p>';

    const tableHtml = requests.length
      ? '<div class="table-responsive"><table class="table leave-settings-table">' +
          '<thead><tr><th>Leave Type</th><th>Start Date</th><th>End Date</th><th>Status</th></tr></thead>' +
          '<tbody>' + requests.map(function (item) {
            return '<tr>' +
              '<td>' + esc(item.type) + '</td>' +
              '<td>' + esc(fmtDate(item.startDate)) + '</td>' +
              '<td>' + esc(fmtDate(item.endDate)) + '</td>' +
              '<td>' + statusBadge(item.status) + '</td>' +
            '</tr>';
          }).join('') + '</tbody>' +
        '</table></div>'
      : '<p class="leave-settings-empty text-sub">No leave requests submitted.</p>';

    return (
      '<div class="leave-settings" data-medora-al-portal="' + esc(portalId) + '">' +
        '<div class="leave-settings-header">' +
          '<div>' +
            '<h2>My Availability &amp; Leave</h2>' +
            '<p class="text-sub">View your assigned working hours, current portal availability, and leave requests.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="medora-al-apply-btn">Apply for Leave</button>' +
        '</div>' +
        '<dl class="leave-settings-summary">' +
          '<div><dt>Assigned working hours</dt><dd>' + esc(workingHours) + '</dd></div>' +
          '<div><dt>Current portal availability</dt><dd>' + availabilityBadge(availability) + '</dd></div>' +
        '</dl>' +
        '<section class="leave-settings-section">' +
          '<h3>Upcoming approved leave</h3>' +
          approvedHtml +
        '</section>' +
        '<section class="leave-settings-section">' +
          '<h3>My Leave Requests</h3>' +
          tableHtml +
        '</section>' +
      '</div>'
    );
  }

  function mount(container, opts) {
    if (!container) return;
    container.innerHTML = renderHtml(opts);
    const btn = container.querySelector('#medora-al-apply-btn');
    if (btn) {
      btn.onclick = function () {
        openApplyModal(opts, function () {
          mount(container, opts);
        });
      };
    }
  }

  // Global helper for compact 3-dot More Actions dropdown menus
  global.toggleMedoraActionMenu = function (btn, event) {
    if (event) { event.stopPropagation(); }
    const wrap = btn.closest('.medora-action-menu');
    if (!wrap) return;
    const isOpen = wrap.classList.contains('open');
    document.querySelectorAll('.medora-action-menu.open').forEach(function (el) { el.classList.remove('open'); });
    if (!isOpen) wrap.classList.add('open');
  };

  document.addEventListener('click', function () {
    document.querySelectorAll('.medora-action-menu.open').forEach(function (el) { el.classList.remove('open'); });
  });

  global.MedoraAvailabilityLeave = {
    renderHtml: renderHtml,
    mount: mount,
    openApplyModal: openApplyModal,
    getMergedRequests: getMergedRequests,
    syncToBridge: function (portalId, record) {
      if (global.MedoraBridge && typeof global.MedoraBridge.upsert === 'function' && record) {
        try {
          global.MedoraBridge.upsert('leaveRequests', Object.assign({ sourcePortal: portalId, status: 'Pending' }, record), portalId);
        } catch (_e) {}
      }
    }
  };
})(window);
