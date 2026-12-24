/**
 * MEDORA BILLING PORTAL — SETTINGS & PREFERENCES (BILL-P1-015, BILL-P1-021, BILL-P1-022, BILL-P1-023)
 * Exact structural match to MEDORA Doctor, Reception & Imaging Portal Settings:
 * Top Staff Profile Summary Card + Two-column Settings & Governance layout.
 */

window.SettingsPage = (function() {
  'use strict';

  let activeSection = 'profile'; // 'profile' | 'notifications' | 'security' | 'language' | 'audit' | 'users' | 'billing-config'
  let auditSearch = '';
  let auditCategory = 'all';

  
  function render(container, params = {}) {
    if (params && params.section) activeSection = params.section;
    const staff = MedoraStore.getStaffProfile();
    const settings = MedoraStore.getState().settings;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    const initials = (staff.name || 'JM').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase();
    const avatarHtml = staff.avatar
      ? `<img src="${staff.avatar}" alt="${esc(staff.name)}" class="staff-photo" style="width:64px; height:64px; border-radius:50%; object-fit:cover; border:2px solid var(--border-color);" />`
      : `<div style="width:64px; height:64px; border-radius:50%; background:#272A28; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700;">${esc(initials)}</div>`;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Settings & Preferences</h1>
          <p class="page-subtitle">Billing staff credentials, financial notification preferences, authentication security, preferences and audit trail.</p>
        </div>
      </div>

      <!-- Staff Profile Summary Card -->
      <div class="card" style="margin-bottom:24px; padding:20px 24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
          <div style="display:flex; align-items:center; gap:18px;">
            ${avatarHtml}
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:18px; margin:0;">${esc(staff.name)}</h2>
                <span class="badge badge-mint"><span class="badge-dot"></span>${esc(staff.status || 'Verified & Active')}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                ${esc(staff.designation)} · Staff ID: <span class="text-mono semibold" style="color:var(--text-primary);">${esc(staff.staffId)}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Department: <strong>${esc(staff.department)}</strong> · Assigned Facility: <strong>${esc(staff.assignedCenter)}</strong>
              </div>
            </div>
          </div>
          <div>
            <input type="file" id="settings-photo-input" accept="image/*" style="display:none;" />
            <button type="button" class="btn btn-secondary btn-sm" id="btn-settings-photo">${ic('upload')} Update Photo</button>
          </div>
        </div>
      </div>

      <!-- Two-Column Settings Layout -->
      <div style="display:grid; grid-template-columns:280px 1fr; gap:24px; align-items:start;">
        <div class="card" style="padding:8px 0; overflow:hidden;">
          <div style="padding:8px 16px; font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em;">
            Settings & Governance
          </div>

          <div class="settings-nav-item ${activeSection === 'profile' ? 'active' : ''}" onclick="SettingsPage.switchSection('profile')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('user')} <span>Profile Settings</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>
          <div class="settings-nav-item ${activeSection === 'shifts' ? 'active' : ''}" onclick="SettingsPage.switchSection('shifts')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('calendar') || ic('clock')} <span>Shift Details</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>
          <div class="settings-nav-item ${activeSection === 'leave' ? 'active' : ''}" onclick="SettingsPage.switchSection('leave')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('clock')} <span>Leave &amp; Holidays</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>
          <div class="settings-nav-item ${activeSection === 'attendance' ? 'active' : ''}" onclick="SettingsPage.switchSection('attendance')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('clock')} <span>My Attendance</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>
          <div class="settings-nav-item ${activeSection === 'payslips' ? 'active' : ''}" onclick="SettingsPage.switchSection('payslips')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('invoices')} <span>My Payslips</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'notifications' ? 'active' : ''}" onclick="SettingsPage.switchSection('notifications')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('bell')} <span>Notification Preferences</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'language' ? 'active' : ''}" onclick="SettingsPage.switchSection('language')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('settings')} <span>Language &amp; Preferences</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'security' ? 'active' : ''}" onclick="SettingsPage.switchSection('security')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('lock')} <span>Security &amp; Password</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          <div class="settings-nav-item ${activeSection === 'audit' ? 'active' : ''}" onclick="SettingsPage.switchSection('audit')">
            <span style="display:flex; align-items:center; gap:10px;">${ic('shield')} <span>Audit Log</span></span>
            <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
          </div>

          ${staff.permissions.canManageUsers ? `
            <div class="settings-nav-item ${activeSection === 'users' ? 'active' : ''}" onclick="SettingsPage.switchSection('users')">
              <span style="display:flex; align-items:center; gap:10px;">${ic('patients')} <span>User Management</span></span>
              <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
            </div>
          ` : ''}

          ${staff.permissions.canEditBillingConfig ? `
            <div class="settings-nav-item ${activeSection === 'billing-config' ? 'active' : ''}" onclick="SettingsPage.switchSection('billing-config')">
              <span style="display:flex; align-items:center; gap:10px;">${ic('invoices')} <span>Billing Configuration</span></span>
              <span style="color:var(--text-muted);">${ic('chevronRight')}</span>
            </div>
          ` : ''}

          <div style="border-top:1px solid var(--border-light); margin:8px 0;"></div>

          <div class="settings-nav-item" onclick="MedoraApp.logout()" style="color:var(--critical);">
            <span style="display:flex; align-items:center; gap:10px;">${ic('logOut')} <strong>Sign Out of MEDORA</strong></span>
          </div>
        </div>

        <div class="card" style="padding:24px;">
          ${renderSectionBody(staff, settings)}
        </div>
      </div>
    `;

    attachListeners(container, staff, settings);
  }

  function switchSection(section) {
    activeSection = section;
    MedoraRouter.navigate(`settings?section=${section}`);
  }

  function renderSectionBody(staff, settings) {
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const hrUser = {
      name: staff.name || 'James Miller',
      accountId: staff.staffId || staff.employeeId || staff.id || '',
      staffId: staff.staffId || staff.employeeId || staff.id || '',
      employeeId: staff.employeeId || staff.staffId || staff.id || '',
      role: staff.role || staff.designation || 'Billing Officer',
      department: staff.department || 'Billing & Finance',
      email: staff.email || '',
      phone: staff.phone || '',
      shift: staff.workingHours || staff.shift || '08:00 AM – 05:00 PM',
      hospital: staff.assignedCenter || (state.facility && state.facility.name) || 'St. Jude Medical Center',
      currency: 'GHS'
    };

    // Ensure James Miller's demo account (BILL-2026-018) is explicitly linked & seeded once in MedoraBridge
    // Preserves warnings for genuinely unlinked accounts or explicitly unlinked records.
    if (
      hrUser.accountId === 'BILL-2026-018' &&
      window.MedoraBridge &&
      window.MedoraIdentity &&
      typeof window.MedoraIdentity.linkAccount === 'function'
    ) {
      try {
        const existingLink = window.MedoraIdentity.listLinks().find(
          l => l && l.portal === 'medora-billing-portal' && l.portalAccountId === 'BILL-2026-018'
        );
        if (!existingLink || existingLink.status !== 'Unlinked') {
          const hrEmpId = 'EMP-BILL018';
          if (!window.MedoraBridge.findById('employees', hrEmpId)) {
            window.MedoraBridge.upsert('employees', {
              id: hrEmpId,
              employeeId: hrEmpId,
              portalAccountId: 'BILL-2026-018',
              name: hrUser.name,
              role: hrUser.role,
              designation: staff.designation || 'Billing Officer',
              department: hrUser.department,
              email: hrUser.email,
              phone: hrUser.phone,
              facility: hrUser.hospital,
              shift: hrUser.shift,
              status: 'Active',
              demoSeed: true,
              dataClassification: 'Prototype Demo Data'
            }, 'medora-billing-portal');
          }
          if (!existingLink) {
            window.MedoraIdentity.linkAccount({
              portal: 'medora-billing-portal',
              portalAccountId: 'BILL-2026-018',
              hrEmployeeId: hrEmpId,
              role: hrUser.role,
              linkedBy: 'Billing Demo Seed'
            });
          }
          const rel = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().split('T')[0]; };
          if (!window.MedoraBridge.list('shifts').some(s => s && s.staffId === hrEmpId)) {
            [
              { o: 0, n: 'Day Shift', s: '08:00', e: '17:00' },
              { o: 1, n: 'Morning Billing Desk', s: '07:30', e: '16:30' },
              { o: 2, n: 'Day Shift', s: '08:00', e: '17:00' },
              { o: 4, n: 'Cash Reconciliation Shift', s: '09:00', e: '18:00' },
              { o: 5, n: 'Day Shift', s: '08:00', e: '17:00' }
            ].forEach((t, i) => {
              window.MedoraBridge.upsert('shifts', {
                id: `SHF-BILL018-${i + 1}`,
                staffId: hrEmpId,
                staffName: hrUser.name,
                date: rel(t.o),
                shiftName: t.n,
                shift: t.n,
                start: t.s,
                end: t.e,
                timings: `${t.s} – ${t.e}`,
                department: `${hrUser.department} · ${hrUser.hospital}`,
                status: 'Published',
                demoSeed: true
              }, 'medora-billing-portal');
            });
          }
          if (!window.MedoraBridge.list('leaveRequests').some(l => l && l.staffId === hrEmpId)) {
            [
              { id: 'LV-BILL018-1', type: 'Annual Leave', s: -20, e: -18, hd: false, st: 'Approved', r: 'Scheduled family leave (Demo)' },
              { id: 'LV-BILL018-2', type: 'Sick Leave', s: -6, e: -6, hd: true, st: 'Approved', r: 'Dental checkup (Demo)' },
              { id: 'LV-BILL018-3', type: 'Annual Leave', s: 12, e: 14, hd: false, st: 'Pending Approval', r: 'Planned personal travel (Demo)' },
              { id: 'LV-BILL018-4', type: 'Emergency Leave', s: -35, e: -34, hd: false, st: 'Rejected', r: 'Month-end billing close period (Demo)' }
            ].forEach(l => {
              window.MedoraBridge.upsert('leaveRequests', {
                id: l.id, staffId: hrEmpId, staffName: hrUser.name, department: hrUser.department,
                leaveType: l.type, type: l.type, startDate: rel(l.s), endDate: rel(l.e),
                halfDay: l.hd, reason: l.r, status: l.st, origin: 'medora-billing-portal', demoSeed: true
              }, 'medora-billing-portal');
            });
          }
          if (!window.MedoraBridge.list('attendanceRecords').some(a => a && a.staffId === hrEmpId)) {
            [
              { o: -1, sh: 'Day Shift', ci: '07:55 AM', co: '05:06 PM', st: 'Present' },
              { o: -2, sh: 'Morning Billing Desk', ci: '07:29 AM', co: '04:34 PM', st: 'Present' },
              { o: -3, sh: 'Day Shift', ci: '08:17 AM', co: '05:11 PM', st: 'Late' },
              { o: -4, sh: 'Cash Reconciliation Shift', ci: '08:56 AM', co: '06:04 PM', st: 'Present' },
              { o: -5, sh: 'Day Shift', ci: '07:58 AM', co: '05:02 PM', st: 'Present' }
            ].forEach((a, i) => {
              window.MedoraBridge.upsert('attendanceRecords', {
                id: `ATT-BILL018-${i + 1}`, staffId: hrEmpId, staffName: hrUser.name,
                date: rel(a.o), shift: a.sh, checkIn: a.ci, checkOut: a.co,
                attendanceStatus: a.st, verificationStatus: a.st, demoSeed: true
              }, 'medora-billing-portal');
            });
          }
          if (!window.MedoraBridge.list('payslips').some(p => p && p.staffId === hrEmpId)) {
            [1, 2, 3].forEach((mAgo, i) => {
              const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - mAgo);
              const period = d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
              const gross = i === 0 ? 7150 : 6800;
              const ded = Math.round(gross * 0.145 * 100) / 100;
              const net = Math.round((gross - ded) * 100) / 100;
              window.MedoraBridge.upsert('payslips', {
                id: `PAY-BILL018-${mAgo}`, staffId: hrEmpId, staffName: hrUser.name,
                department: hrUser.department, role: hrUser.role, periodLabel: period, period,
                currency: 'GHS', grossEarnings: gross, totalDeductions: ded, netPay: net,
                earnings: [{ label: 'Basic Salary', amount: 6800 }, ...(i === 0 ? [{ label: 'Month-End Allowance', amount: 350 }] : [])],
                deductions: [{ label: 'Statutory Deductions (Demo)', amount: ded }],
                status: i === 0 ? 'Finalized' : 'Paid', demoSeed: true
              }, 'medora-billing-portal');
            });
          }
        }
      } catch (_e) {}
    }

    if (['shifts', 'leave', 'attendance', 'payslips'].includes(activeSection) && window.MedoraSettingsV2 && typeof window.MedoraSettingsV2.renderPanel === 'function') {
      return window.MedoraSettingsV2.renderPanel(activeSection, hrUser, {
        portal: 'medora-billing-portal',
        onRefresh: () => SettingsPage.switchSection(activeSection)
      });
    }
    if (activeSection === 'leave') {
      return StaffSettings.leaveHtml();
    }
    if (activeSection === 'profile') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Billing Staff Profile & Credentials</h3>
              <div class="text-sub">Authorized personal contact fields are editable; institutional role and facility assignments are read-only.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-set-profile">Save Changes</button>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Full Legal Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="set-name" value="${esc(staff.name)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Staff ID (Read Only)</label>
              <input type="text" class="form-control text-mono" value="${esc(staff.staffId)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Designation (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.designation)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Role (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.role)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Email <span class="required">*</span></label>
              <input type="email" class="form-control" id="set-email" value="${esc(staff.email)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Number <span class="required">*</span></label>
              <input type="tel" class="form-control" id="set-phone" value="${esc(staff.phone)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Department (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.department)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Facility (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.assignedCenter)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Account Status (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.status)}" readonly />
            </div>
          </div>
          <div id="staff-activity"></div>
        </div>
      `;
    }

    if (activeSection === 'notifications') {
      const items = [
        { id: 'pref-pay-rec', key: 'notifyPaymentReceived', title: 'Payment Received Notifications', desc: 'Alert when payments are recorded across Billing or Reception.' },
        { id: 'pref-out-pay', key: 'notifyOutstandingPayment', title: 'Outstanding Payment Alerts', desc: 'Notify when invoices become overdue or require follow-up.' },
        { id: 'pref-ref-req', key: 'notifyRefundRequests', title: 'Refund Request Notifications', desc: 'Alert on new refund requests and payout processing.' },
        { id: 'pref-disc-app', key: 'notifyDiscountApprovals', title: 'Financial Approval Notifications', desc: 'Alert when discount, refund, or claim approvals require action.' },
        { id: 'pref-ins-clm', key: 'notifyInsuranceClaims', title: 'Insurance Claim Updates', desc: 'Notify when insurance claims are approved, rejected, or settled.' },
        { id: 'pref-fail-pay', key: 'notifyFailedPayments', title: 'Failed Payment Alerts', desc: 'Immediate alert when a payment transaction fails validation.' }
      ];

      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Account & Notifications</h3>
              <div class="text-sub">Configure financial and operational notification preferences.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-notifs">Save Preferences</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            ${items.map(it => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; gap:12px;">
                <div>
                  <strong style="font-size:13px;">${it.title}</strong>
                  <div class="text-sub">${it.desc}</div>
                </div>
                <label class="switch">
                  <input type="checkbox" id="${it.id}" ${settings[it.key] ? 'checked' : ''} />
                  <span class="slider"></span>
                </label>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (activeSection === 'security') {
      return `
        <div>
          <div style="margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <h3 style="font-size:16px; margin:0 0 2px 0;">Security & Authentication</h3>
            <div class="text-sub">Password management, Multi-Factor Authentication (MFA), and active workstation sessions.</div>
          </div>

          <div class="card" style="padding:16px; background:#FAFBFB; margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <strong style="font-size:13.5px;">Multi-Factor Authentication (MFA)</strong>
                <div class="text-sub">6-digit OTP verification enforced at login (simulated demonstration gateway).</div>
              </div>
              <span class="badge badge-mint">MFA Enabled</span>
            </div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:16px;">
            <h4 style="font-size:14px; margin:0 0 12px 0;">Change Password</h4>
            <form id="sec-change-pwd-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Current Password</label>
                  <input type="password" class="form-control" id="sec-cur-pwd" required />
                </div>
                <div class="form-group">
                  <label class="form-label">New Password (min 8 chars)</label>
                  <input type="password" class="form-control" id="sec-new-pwd" minlength="8" required />
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Update Password</button>
            </form>
          </div>

          <div class="card" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h4 style="font-size:14px; margin:0;">Active Sessions</h4>
              <button type="button" class="btn btn-outline-danger btn-sm" onclick="MedoraApp.logout()">Logout Current Session</button>
            </div>
            <div style="font-size:12.5px; color:var(--text-secondary);">
              <strong>Current Workstation:</strong> St. Jude Billing Console · ${esc(staff.staffId)} · Status: <span class="badge badge-mint">Active</span>
            </div>
          </div>
        </div>
      `;
    }

    if (activeSection === 'language') {
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">Language & Preferences</h3>
              <div class="text-sub">Configure display language, date format, and time format.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-lang">Save Preferences</button>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Display Language</label>
              <select class="form-control" id="pref-lang">
                <option value="English (US / Ghana)" ${settings.language === 'English (US / Ghana)' ? 'selected' : ''}>English (US / Ghana)</option>
                <option value="English (UK)" ${settings.language === 'English (UK)' ? 'selected' : ''}>English (UK)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Date Format</label>
              <select class="form-control" id="pref-date">
                <option value="YYYY-MM-DD" ${settings.dateFormat === 'YYYY-MM-DD' ? 'selected' : ''}>YYYY-MM-DD</option>
                <option value="DD/MM/YYYY" ${settings.dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>DD/MM/YYYY</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Time Format</label>
              <select class="form-control" id="pref-time">
                <option value="12-Hour (AM/PM)" ${settings.timeFormat === '12-Hour (AM/PM)' ? 'selected' : ''}>12-Hour (AM/PM)</option>
                <option value="24-Hour" ${settings.timeFormat === '24-Hour' ? 'selected' : ''}>24-Hour</option>
              </select>
            </div>
          </div>
        </div>
      `;
    }

    if (activeSection === 'audit') {
      const logs = state.auditLogs.filter(l => {
        if (auditCategory !== 'all' && l.category !== auditCategory) return false;
        const q = auditSearch.toLowerCase().trim();
        if (q && !l.action.toLowerCase().includes(q) && !l.description.toLowerCase().includes(q) && !l.relatedRecord.toLowerCase().includes(q)) return false;
        return true;
      });
      return `
        <div>
          <div style="margin-bottom:14px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <h3 style="font-size:16px; margin:0 0 2px 0;">Audit & Activity Trail (Read-Only)</h3>
            <div class="text-sub">Append-only financial & authentication activity log. Immutable production audit storage requires backend implementation.</div>
          </div>
          <div class="filter-bar">
            <input type="text" class="form-control" id="aud-search" placeholder="Search action, record ID, description..." value="${esc(auditSearch)}" style="max-width:280px;" />
            <select class="form-control" id="aud-cat" style="width:auto;">
              <option value="all">All Categories</option>
              <option value="Invoice Creation" ${auditCategory === 'Invoice Creation' ? 'selected' : ''}>Invoice Creation</option>
              <option value="Invoice Modification" ${auditCategory === 'Invoice Modification' ? 'selected' : ''}>Invoice Modification</option>
              <option value="Payment Collection" ${auditCategory === 'Payment Collection' ? 'selected' : ''}>Payment Collection</option>
              <option value="Refund Processing" ${auditCategory === 'Refund Processing' ? 'selected' : ''}>Refund Processing</option>
              <option value="Discount Approval" ${auditCategory === 'Discount Approval' ? 'selected' : ''}>Discount Approval</option>
              <option value="User Login" ${auditCategory === 'User Login' ? 'selected' : ''}>User Login</option>
              <option value="Financial Activity" ${auditCategory === 'Financial Activity' ? 'selected' : ''}>Financial Activity</option>
            </select>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Activity ID</th><th>User / Role</th><th>Action</th><th>Record</th><th>Timestamp</th><th>Description</th><th>View</th></tr></thead>
              <tbody>
                ${logs.map(l => `
                  <tr>
                    <td class="text-mono">${esc(l.id)}</td>
                    <td><strong>${esc(l.user)}</strong><br/><span class="text-sub">${esc(l.role)}</span></td>
                    <td>${esc(l.action)}</td>
                    <td class="text-mono">${esc(l.relatedRecord)}</td>
                    <td class="text-sub">${esc(l.timestamp)}</td>
                    <td>${esc(l.description)}</td>
                    <td><button type="button" class="btn btn-secondary btn-sm" title="View Audit Event Details" onclick="SettingsPage.openAuditDetailModal('${l.id}')">${MedoraComponents.getIcon('eye')}</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (activeSection === 'users') {
      const ic = MedoraComponents.getIcon;
      return `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div>
              <h3 style="font-size:16px; margin:0 0 2px 0;">User Management (Authorized Finance Admin)</h3>
              <div class="text-sub">Manage billing portal users, role assignments, and permissions. Ordinary staff cannot elevate their own permissions.</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-user">+ Create Billing User</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Staff Name</th><th>Staff ID</th><th>Facility</th><th>Department</th><th>Role</th><th>Status</th><th>Last Activity</th><th>Actions</th></tr></thead>
              <tbody>
                ${state.billingUsers.map(u => `
                  <tr>
                    <td><strong>${esc(u.name)}</strong></td>
                    <td class="text-mono">${esc(u.staffId)}</td>
                    <td>${esc(u.facility)}</td>
                    <td>${esc(u.department)}</td>
                    <td>${esc(u.role)}</td>
                    <td>${MedoraComponents.renderBadge(u.status)}</td>
                    <td class="text-sub">${esc(u.lastActivity)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn btn-secondary btn-sm" title="View User Details" onclick="SettingsPage.openUserDetailModal('${u.id}')">${ic('eye')}</button>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsPage.openManageUserModal('${u.id}')">Manage</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // Billing Configuration & Tax Management (BILL-P1-015 & BILL-P1-023)
    const cfg = state.billingConfig;
    const pricing = state.facilityServicePricing['st-jude'] || [];
    const payMethods = cfg.paymentMethodConfig || [];
    const canEditCfg = staff.permissions.canEditBillingConfig;
    return `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
          <div>
            <h3 style="font-size:16px; margin:0 0 2px 0;">Billing Configuration & Tax Management</h3>
            <div class="text-sub">Number series, currency, financial year, configurable tax rules, payment methods, and read-only facility service pricing.</div>
          </div>
          ${canEditCfg ? `<button type="button" class="btn btn-primary btn-sm" id="btn-save-bcfg">Save Configuration</button>` : `<span class="badge badge-neutral">Read-Only</span>`}
        </div>

        <div class="form-grid" style="margin-bottom:20px;">
          <div class="form-group"><label class="form-label">Invoice Number Series</label><input type="text" class="form-control text-mono" id="cfg-inv-pre" value="${esc(cfg.invoicePrefix)}" ${!canEditCfg ? 'readonly' : ''} /></div>
          <div class="form-group"><label class="form-label">Receipt Number Series</label><input type="text" class="form-control text-mono" id="cfg-rcp-pre" value="${esc(cfg.receiptPrefix)}" ${!canEditCfg ? 'readonly' : ''} /></div>
          <div class="form-group"><label class="form-label">Currency</label><input type="text" class="form-control" id="cfg-curr" value="${esc(cfg.currency)}" readonly /></div>
          <div class="form-group"><label class="form-label">Financial Year</label><input type="text" class="form-control" id="cfg-fy" value="${esc(cfg.financialYear)}" ${!canEditCfg ? 'readonly' : ''} /></div>
          <div class="form-group"><label class="form-label">Tax Enabled</label><select class="form-control" id="cfg-tax-en" ${!canEditCfg ? 'disabled' : ''}><option value="false" ${!cfg.taxEnabled ? 'selected' : ''}>Disabled (0%)</option><option value="true" ${cfg.taxEnabled ? 'selected' : ''}>Enabled</option></select></div>
          <div class="form-group"><label class="form-label">Configurable Tax / VAT Rate (%)</label><input type="number" step="0.1" min="0" class="form-control" id="cfg-tax-rate" value="${cfg.taxRatePercent}" ${!canEditCfg ? 'readonly' : ''} /></div>
        </div>

        <h4 style="font-size:13.5px; font-weight:600; margin-bottom:8px;">Payment Method Configuration (St. Jude Medical Center)</h4>
        <div class="table-responsive" style="margin-bottom:20px; border:1px solid var(--border-light); border-radius:6px;">
          <table class="table">
            <thead><tr><th>Payment Method</th><th>Reference Required</th><th>Status</th><th>Enabled</th></tr></thead>
            <tbody>
              ${payMethods.map((pm, idx) => `
                <tr>
                  <td><strong>${esc(pm.method)}</strong></td>
                  <td>${pm.refRequired ? 'Required' : 'Optional'}</td>
                  <td>${MedoraComponents.renderBadge(pm.enabled ? 'Active' : 'Inactive')}</td>
                  <td>
                    <label class="switch">
                      <input type="checkbox" class="cfg-pm-toggle" data-idx="${idx}" ${pm.enabled ? 'checked' : ''} ${!canEditCfg ? 'disabled' : ''} />
                      <span class="slider"></span>
                    </label>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h4>Facility Bank Accounts</h4>
        ${BillingWorkspace.table(['Bank', 'Account holder', 'Masked account', 'Branch', 'Status'],
          MedoraStore.getFacilityRecords(cfg.bankAccounts).map(a => [a.bank, a.holder, a.maskedNumber, a.branch, a.active ? 'Active' : 'Inactive'].map(esc)))}
        <h4>Authorized Counters</h4>
        ${BillingWorkspace.table(['Counter', 'Department', 'Drawer', 'Staff ID'],
          MedoraStore.getFacilityRecords(MedoraData.counters).map(c => [c.name, c.department, c.drawerId, c.staffId || 'Unassigned'].map(esc)))}
        <h4 style="font-size:13.5px; font-weight:600; margin-bottom:8px;">Facility Service Pricing — St. Jude Medical Center (Read-Only for Billing Staff)</h4>
        <div class="table-responsive" style="max-height:260px; overflow-y:auto; border:1px solid var(--border-light); border-radius:6px;">
          <table class="table">
            <thead><tr><th>Code</th><th>Category</th><th>Service Description</th><th>Department</th><th class="text-right">Configured Price</th></tr></thead>
            <tbody>
              ${pricing.map(p => `<tr><td class="text-mono">${esc(p.code)}</td><td>${esc(p.category)}</td><td>${esc(p.description)}</td><td>${esc(p.department)}</td><td class="text-right amount-cell">${fmt(p.price)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function attachListeners(container, staff, settings) {
    const activity = container.querySelector('#staff-activity');
    if (activity) StaffSettings.renderActivity(activity);
    if (activeSection === 'leave') StaffSettings.bindLeave(container, new URLSearchParams(window.location.hash.split('?')[1]).get('requestId'));
    const photoBtn = container.querySelector('#btn-settings-photo');
    const photoInp = container.querySelector('#settings-photo-input');
    if (photoBtn && photoInp) {
      photoBtn.onclick = () => photoInp.click();
      photoInp.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          MedoraStore.updateStaffProfile({ avatar: ev.target.result });
          MedoraComponents.showToast('Profile photo updated.', 'success');
          render(container);
        };
        reader.readAsDataURL(file);
      };
    }

    const saveProf = container.querySelector('#btn-save-set-profile');
    if (saveProf) {
      saveProf.onclick = () => {
        const name = container.querySelector('#set-name').value.trim();
        const email = container.querySelector('#set-email').value.trim();
        const phone = container.querySelector('#set-phone').value.trim();
        if (!name || !email || !phone) { MedoraComponents.showToast('Name, email, and contact number are required.', 'warning'); return; }
        MedoraStore.updateStaffProfile({ name, email, phone });
        MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Profile Updated', relatedRecord: staff.staffId, description: 'Updated billing staff contact information.' });
        MedoraComponents.showToast('Profile changes saved.', 'success');
        render(container);
      };
    }

    const saveNotifs = container.querySelector('#btn-save-notifs');
    if (saveNotifs) {
      saveNotifs.onclick = () => {
        settings.notifyPaymentReceived = container.querySelector('#pref-pay-rec').checked;
        settings.notifyOutstandingPayment = container.querySelector('#pref-out-pay').checked;
        settings.notifyRefundRequests = container.querySelector('#pref-ref-req').checked;
        settings.notifyDiscountApprovals = container.querySelector('#pref-disc-app').checked;
        settings.notifyInsuranceClaims = container.querySelector('#pref-ins-clm').checked;
        settings.notifyFailedPayments = container.querySelector('#pref-fail-pay').checked;
        MedoraStore.saveState();
        MedoraComponents.showToast('Notification preferences saved.', 'success');
      };
    }

    const pwdForm = container.querySelector('#sec-change-pwd-form');
    if (pwdForm) {
      pwdForm.onsubmit = (e) => {
        e.preventDefault();
        MedoraStore.addAuditLog({ category: 'User Login', action: 'Password Changed', relatedRecord: staff.staffId, description: 'Updated workstation password (Demo).' });
        MedoraComponents.showToast('Password updated (demonstration).', 'success');
        pwdForm.reset();
      };
    }

    const saveLang = container.querySelector('#btn-save-lang');
    if (saveLang) {
      saveLang.onclick = () => {
        settings.language = container.querySelector('#pref-lang').value;
        settings.dateFormat = container.querySelector('#pref-date').value;
        settings.timeFormat = container.querySelector('#pref-time').value;
        MedoraStore.saveState();
        MedoraComponents.showToast('Display preferences saved.', 'success');
      };
    }

    const audSearch = container.querySelector('#aud-search');
    if (audSearch) audSearch.oninput = (e) => { auditSearch = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    const audCat = container.querySelector('#aud-cat');
    if (audCat) audCat.onchange = (e) => { auditCategory = e.target.value; render(container); };

    const addUserBtn = container.querySelector('#btn-add-user');
    if (addUserBtn) {
      addUserBtn.onclick = () => {
        MedoraComponents.openModal({
          title: 'Create Billing Portal User',
          size: 'lg',
          bodyHtml: `
            <form id="form-new-buser">
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Full Name <span class="required">*</span></label><input type="text" class="form-control" id="bu-name" required /></div>
                <div class="form-group"><label class="form-label">Staff ID <span class="required">*</span></label><input type="text" class="form-control text-mono" id="bu-id" value="BILL-2026-0${Math.floor(20 + Math.random() * 70)}" required /></div>
              </div>
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Email <span class="required">*</span></label><input type="email" class="form-control" id="bu-email" placeholder="staff@stjude-health.org" required /></div>
                <div class="form-group"><label class="form-label">Contact Number <span class="required">*</span></label><input type="tel" class="form-control" id="bu-phone" placeholder="+233 24 555 0199" required /></div>
              </div>
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Assigned Facility</label><input type="text" class="form-control" value="St. Jude Medical Center" readonly /></div>
                <div class="form-group"><label class="form-label">Department</label><input type="text" class="form-control" id="bu-dept" value="Billing & Finance" /></div>
              </div>
              <div class="form-grid">
                <div class="form-group" style="margin-bottom:0;"><label class="form-label">Assigned Role</label><select class="form-control" id="bu-role"><option value="Billing Officer">Billing Officer</option><option value="Cashier">Cashier</option><option value="Finance Manager / Approver">Finance Manager / Approver</option></select></div>
                <div class="form-group" style="margin-bottom:0;"><label class="form-label">Account Status</label><select class="form-control" id="bu-status"><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
              </div>
            </form>
          `,
          footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-bu">Create User</button>`,
          onRender: (overlay) => {
            overlay.querySelector('#btn-save-bu').onclick = () => {
              const name = overlay.querySelector('#bu-name').value.trim();
              const staffId = overlay.querySelector('#bu-id').value.trim();
              const email = overlay.querySelector('#bu-email').value.trim();
              const phone = overlay.querySelector('#bu-phone').value.trim();
              const dept = overlay.querySelector('#bu-dept').value.trim();
              const role = overlay.querySelector('#bu-role').value;
              const status = overlay.querySelector('#bu-status').value;
              if (!name || !staffId || !email || !phone) { MedoraComponents.showToast('Complete all required fields.', 'warning'); return; }
              if (MedoraStore.getState().billingUsers.some(u => u.staffId.toLowerCase() === staffId.toLowerCase() || (u.email || '').toLowerCase() === email.toLowerCase())) {
                MedoraComponents.showToast('Duplicate Staff ID or email prevented.', 'error');
                return;
              }
              MedoraStore.getState().billingUsers.unshift({
                id: 'USR-' + String(MedoraStore.getState().billingUsers.length + 1).padStart(2, '0'),
                name, staffId, email, phone, facility: 'St. Jude Medical Center', department: dept, role, status, lastActivity: 'Just created',
                permissions: ['View Patient Billing', 'Generate Invoices', 'Record Payments', 'Issue Receipts']
              });
              MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Billing User Created', relatedRecord: staffId, description: `Created user ${name} (${role}).` });
              MedoraStore.saveState();
              MedoraComponents.closeModal();
              MedoraComponents.showToast(`User ${name} created.`, 'success');
              render(container);
            };
          }
        });
      };
    }

    const saveBcfg = container.querySelector('#btn-save-bcfg');
    if (saveBcfg) {
      saveBcfg.onclick = () => {
        if (!MedoraStore.getStaffProfile().permissions.canEditBillingConfig) return;
        const cfg = MedoraStore.getState().billingConfig;
        cfg.invoicePrefix = container.querySelector('#cfg-inv-pre').value.trim() || 'INV-2026-';
        cfg.receiptPrefix = container.querySelector('#cfg-rcp-pre').value.trim() || 'RCP-2026-';
        cfg.financialYear = container.querySelector('#cfg-fy').value.trim();
        cfg.taxEnabled = container.querySelector('#cfg-tax-en').value === 'true';
        cfg.taxRatePercent = parseFloat(container.querySelector('#cfg-tax-rate').value) || 0;

        if (Array.isArray(cfg.paymentMethodConfig)) {
          container.querySelectorAll('.cfg-pm-toggle').forEach(cb => {
            const idx = parseInt(cb.dataset.idx, 10);
            if (cfg.paymentMethodConfig[idx]) cfg.paymentMethodConfig[idx].enabled = cb.checked;
          });
          const fac = MedoraData.facilities.find(f => f.id === MedoraStore.getState().activeFacilityId);
          if (fac) {
            fac.enabledPaymentMethods = cfg.paymentMethodConfig.filter(pm => pm.enabled).map(pm => pm.method);
          }
        }

        MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Billing Configuration Updated', relatedRecord: 'CONFIG', description: `Updated billing config (Currency: ${cfg.currency}, Tax: ${cfg.taxEnabled ? cfg.taxRatePercent + '%' : 'Disabled'}).` });
        MedoraStore.notify('config-updated');
        MedoraComponents.showToast('Billing configuration saved.', 'success');
        render(container);
      };
    }
  }

  function openAuditDetailModal(auditId) {
    const l = MedoraStore.getState().auditLogs.find(x => x.id === auditId);
    if (!l) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Audit Event — ${esc(l.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Audit Reference:</strong> <span class="text-mono">${esc(l.id)}</span></div>
          <div><strong>Action:</strong> ${esc(l.action)} (${esc(l.category)})</div>
          <div><strong>Performed By:</strong> ${esc(l.user)} (${esc(l.role)})</div>
          <div><strong>Facility:</strong> ${esc(l.facility)}</div>
          <div><strong>Related Record:</strong> <span class="text-mono">${esc(l.relatedRecord)}</span></div>
          <div><strong>Date & Time:</strong> ${esc(l.timestamp)}</div>
          <div><strong>Description:</strong> ${esc(l.description)}</div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openUserDetailModal(userId) {
    const u = MedoraStore.getState().billingUsers.find(x => x.id === userId);
    if (!u) return;
    const esc = MedoraComponents.escapeHtml;
    MedoraComponents.openModal({
      title: `Staff Details — ${esc(u.name)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Name:</strong> ${esc(u.name)}</div>
          <div><strong>Staff ID:</strong> <span class="text-mono">${esc(u.staffId)}</span></div>
          <div><strong>Email:</strong> ${esc(u.email || '-')}</div>
          <div><strong>Contact:</strong> ${esc(u.phone || '-')}</div>
          <div><strong>Facility:</strong> ${esc(u.facility)} · <strong>Dept:</strong> ${esc(u.department)}</div>
          <div><strong>Role:</strong> ${esc(u.role)} · <strong>Status:</strong> ${MedoraComponents.renderBadge(u.status)}</div>
          <div><strong>Last Activity:</strong> ${esc(u.lastActivity)}</div>
          <div style="margin-top:8px;"><strong>Assigned Permissions:</strong><br/>${(u.permissions || []).map(p => `<span class="tag-chip" style="margin-top:4px;">${esc(p)}</span>`).join('')}</div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openManageUserModal(userId) {
    const u = MedoraStore.getState().billingUsers.find(x => x.id === userId);
    if (!u) return;
    const currentStaff = MedoraStore.getStaffProfile();
    const esc = MedoraComponents.escapeHtml;
    if (u.staffId === currentStaff.staffId) {
      MedoraComponents.showToast('Users cannot elevate or modify their own role/permissions.', 'warning');
      return;
    }
    MedoraComponents.openModal({
      title: `Manage Role & Status — ${esc(u.name)}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Assigned Role</label>
          <select class="form-control" id="mu-role">
            <option value="Billing Officer" ${u.role === 'Billing Officer' ? 'selected' : ''}>Billing Officer</option>
            <option value="Cashier" ${u.role === 'Cashier' ? 'selected' : ''}>Cashier</option>
            <option value="Finance Manager / Approver" ${u.role === 'Finance Manager / Approver' ? 'selected' : ''}>Finance Manager / Approver</option>
            <option value="Reception Cashier (Limited)" ${u.role === 'Reception Cashier (Limited)' ? 'selected' : ''}>Reception Cashier (Limited)</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Account Status</label>
          <select class="form-control" id="mu-status">
            <option value="Active" ${u.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Inactive" ${u.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-mu">Save Changes</button>`,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-mu').onclick = () => {
          u.role = overlay.querySelector('#mu-role').value;
          u.status = overlay.querySelector('#mu-status').value;
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Role / Account Updated', relatedRecord: u.staffId, description: `Updated ${u.name} role to ${u.role} (${u.status}).` });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Updated ${u.name}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  return { render, switchSection, openAuditDetailModal, openUserDetailModal, openManageUserModal };
})();
