/**
 * MEDORA IMAGING PORTAL — IMAGING STAFF PROFILE PAGE
 * Matches the MEDORA Doctor & Reception Portal Profile design:
 * Header card with avatar & photo upload, two-column personal/professional info,
 * read-only registration & center fields, and Edit/Save/Cancel workflow.
 * Synchronizes immediately with Settings and Top Navigation Bar.
 */

window.MedoraProfilePage = (function() {
  'use strict';

  let isEditing = false;

  function render(container) {
    const staff = MedoraStore.getStaffProfile();
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    const initials = (staff.name || 'DM').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase();
    const avatarHtml = staff.avatar
      ? `<img src="${staff.avatar}" alt="${esc(staff.name)}" class="staff-photo" style="width:72px; height:72px; border-radius:50%; object-fit:cover; border:2px solid var(--border-color);" />`
      : `<div style="width:72px; height:72px; border-radius:50%; background:#272A28; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700; border:2px solid var(--border-color);">${esc(initials)}</div>`;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">My Profile</h1>
          <p class="page-subtitle">Imaging staff identity, professional registration credentials, and department assignment.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('settings?section=security')">
            ${ic('lock')} Security & MFA
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('settings?section=audit')">
            ${ic('fileText')} Activity Trail
          </button>
          ${!isEditing ? `
            <button type="button" class="btn btn-primary btn-sm" id="btn-edit-profile">
              Edit Profile
            </button>
          ` : ''}
        </div>
      </div>

      <div class="card" style="max-width:880px; padding:24px;">
        <!-- Profile Header Layout -->
        <div style="display:flex; align-items:center; justify-content:space-between; gap:20px; border-bottom:1px solid var(--border-color); padding-bottom:20px; margin-bottom:22px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:18px;">
            <div style="position:relative;">
              ${avatarHtml}
              <input type="file" id="profile-photo-input" accept="image/*" style="display:none;" />
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:18px; font-weight:700; margin:0;">${esc(staff.name)}</h2>
                <span class="badge badge-mint"><span class="badge-dot"></span>${esc(staff.status || 'Verified & Active')}</span>
              </div>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">
                ${esc(staff.designation)} · <strong>${esc(staff.department)}</strong>
              </div>
              <div class="text-mono" style="font-size:12px; color:var(--text-muted); margin-top:3px;">
                Staff ID: ${esc(staff.staffId)} · Reg. No: ${esc(staff.registrationNumber)} · ${esc(staff.assignedCenter)}
              </div>
            </div>
          </div>

          <div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-update-photo">
              ${ic('upload')} Update Photo
            </button>
          </div>
        </div>

        <!-- Two-Column Personal & Professional Information -->
        <form id="imaging-profile-form">
          <h3 style="font-size:14px; font-weight:600; margin-bottom:14px; color:var(--text-primary);">Personal & Contact Information</h3>
          <div class="form-grid" style="margin-bottom:10px;">
            <div class="form-group">
              <label class="form-label">Full Legal Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="prof-name" value="${esc(staff.name)}" ${isEditing ? '' : 'readonly'} required />
            </div>
            <div class="form-group">
              <label class="form-label">Staff ID (Read Only)</label>
              <input type="text" class="form-control text-mono" value="${esc(staff.staffId)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address <span class="required">*</span></label>
              <input type="email" class="form-control" id="prof-email" value="${esc(staff.email)}" ${isEditing ? '' : 'readonly'} required />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Number <span class="required">*</span></label>
              <input type="tel" class="form-control" id="prof-phone" value="${esc(staff.phone)}" ${isEditing ? '' : 'readonly'} required />
            </div>
          </div>

          <h3 style="font-size:14px; font-weight:600; margin:18px 0 14px 0; padding-top:16px; border-top:1px solid var(--border-light); color:var(--text-primary);">Professional Registration & Imaging Center Assignment</h3>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Professional Designation (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.designation)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Registration Number (Read Only)</label>
              <input type="text" class="form-control text-mono" value="${esc(staff.registrationNumber)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Department (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.department)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Imaging Center (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.assignedCenter)}" readonly style="font-weight:600;" />
            </div>
            <div class="form-group">
              <label class="form-label">Working Hours (Read Only)</label>
              <input type="text" class="form-control" value="${esc(staff.workingHours)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Credential Verification Status</label>
              <input type="text" class="form-control" value="Verified by St. Jude Radiology Governance" readonly />
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; padding-top:16px; border-top:1px solid var(--border-light); flex-wrap:wrap; gap:12px;">
            <div class="text-sub">
              Professional registration, designation, and assigned imaging center are protected institutional fields.
            </div>
            ${isEditing ? `
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary" id="btn-cancel-profile">Cancel Changes</button>
                <button type="submit" class="btn btn-primary">${ic('check')} Save Changes</button>
              </div>
            ` : ''}
          </div>
        </form>
      </div>
    `;

    attachListeners(container, staff);
  }

  function attachListeners(container, staff) {
    const editBtn = container.querySelector('#btn-edit-profile');
    if (editBtn) {
      editBtn.onclick = () => {
        isEditing = true;
        render(container);
      };
    }

    const cancelBtn = container.querySelector('#btn-cancel-profile');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        isEditing = false;
        render(container);
      };
    }

    const photoBtn = container.querySelector('#btn-update-photo');
    const photoInput = container.querySelector('#profile-photo-input');
    if (photoBtn && photoInput) {
      photoBtn.onclick = () => photoInput.click();
      photoInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          MedoraStore.updateStaffProfile({ avatar: ev.target.result });
          MedoraStore.addAuditLog({
            category: 'User Activity',
            activity: 'Profile Photo Updated',
            recordId: staff.staffId,
            module: 'Profile',
            details: `Updated staff profile photograph (${file.name}).`
          });
          MedoraComponents.showToast('Profile photo updated across Profile, Settings, and Top Bar.', 'success');
          render(container);
        };
        reader.readAsDataURL(file);
      };
    }

    const form = container.querySelector('#imaging-profile-form');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        if (!isEditing) return;
        const name = container.querySelector('#prof-name').value.trim();
        const email = container.querySelector('#prof-email').value.trim();
        const phone = container.querySelector('#prof-phone').value.trim();
        if (!name || !email || !phone) {
          MedoraComponents.showToast('Please complete all required personal fields.', 'error');
          return;
        }
        MedoraStore.updateStaffProfile({ name, email, phone });
        MedoraStore.addAuditLog({
          category: 'User Activity',
          activity: 'Staff Profile Updated',
          recordId: staff.staffId,
          module: 'Profile',
          details: `Updated authorized personal contact fields (${name}, ${email}, ${phone}).`
        });
        isEditing = false;
        MedoraComponents.showToast('Profile changes saved and synchronized.', 'success');
        render(container);
      };
    }
  }

  return { render };
})();
