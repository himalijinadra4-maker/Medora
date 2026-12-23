/**
 * MEDORA RECEPTION PORTAL — RECEPTIONIST PROFILE (REC-P1-002)
 * Personal information, staff credentials, working shift, photo upload and security affiliations.
 */

window.MedoraProfilePage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const rec = store.getState().receptionist || {};

    const avatarHtml = rec.avatar 
      ? `<img src="${rec.avatar}" alt="${rec.name}" style="width:72px; height:72px; border-radius:50%; object-fit:cover; border:2px solid var(--kpi-blue-border);" />`
      : `<div style="width:72px; height:72px; border-radius:50%; background:var(--sidebar-bg); color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:700; border:2px solid var(--kpi-blue-border);">
          ${rec.name ? rec.name.split(' ').map(n => n[0]).join('') : 'OC'}
        </div>`;

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">My Profile</h1>
          <p class="page-subtitle">Front-desk staff credentials, department assignment and personal details (REC-P1-002).</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.location.hash='#settings?tab=security'">
            ${icons.get('lock')} Security & MFA
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.location.hash='#settings?tab=audit'">
            ${icons.get('fileText')} Activity Log
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraActions.logoutAction()">
            ${icons.get('logOut')} Log Out
          </button>
        </div>
      </div>

      <div class="card" style="max-width:850px;">
        <div style="display:flex; align-items:center; gap:20px; border-bottom:1px solid var(--border-color); padding-bottom:20px; margin-bottom:20px; flex-wrap:wrap;">
          <div style="position:relative;">
            ${avatarHtml}
            <input type="file" id="profile-photo-input" accept="image/*" style="display:none;" />
            <button type="button" id="profile-photo-btn" class="btn btn-secondary btn-sm" style="position:absolute; bottom:-10px; left:50%; transform:translateX(-50%); font-size:10px; padding:2px 6px; white-space:nowrap; border-radius:10px;">
              ${icons.get('upload')} Change
            </button>
          </div>
          <div style="flex:1;">
            <div style="display:flex; align-items:center; gap:10px;">
              <h2 style="font-size:18px; font-weight:700;">${rec.name || 'Olivia Carter'}</h2>
              <span class="badge badge-success"><span class="badge-dot"></span>${rec.status || 'Active Staff'}</span>
            </div>
            <div style="font-size:13px; color:var(--text-secondary); margin-top:2px;">
              ${rec.role || 'Senior Receptionist'} • <strong>${rec.department || 'Patient Access & Front Desk Operations'}</strong>
            </div>
            <div class="text-mono" style="font-size:12px; color:var(--text-muted); margin-top:4px;">
              Staff Identifier: ${rec.staffId || 'REC-2026-014'} • Assigned Facility: ${rec.facilityName || 'St. Jude Medical Center'}
            </div>
          </div>
        </div>

        <form id="profile-edit-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="prof-name" value="${rec.name || ''}" required />
            </div>

            <div class="form-group">
              <label class="form-label">MEDOREA Staff ID (Read Only)</label>
              <input type="text" class="form-control" value="${rec.staffId || ''}" disabled style="background:var(--app-bg); color:var(--text-secondary);" />
            </div>

            <div class="form-group">
              <label class="form-label">Designated Role (Read Only)</label>
              <input type="text" class="form-control" value="${rec.role || ''}" disabled style="background:var(--app-bg); color:var(--text-secondary);" />
            </div>

            <div class="form-group">
              <label class="form-label">Assigned Facility (Read Only)</label>
              <input type="text" class="form-control" value="St. Jude Medical Center" disabled style="background:var(--app-bg); color:var(--heading-color); font-weight:600;" />
            </div>

            <div class="form-group">
              <label class="form-label">Official Staff Email <span class="required">*</span></label>
              <input type="email" class="form-control" id="prof-email" value="${rec.email || ''}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Contact Phone <span class="required">*</span></label>
              <input type="text" class="form-control" id="prof-phone" value="${rec.phone || ''}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Assigned Shift Schedule (Read Only)</label>
              <input type="text" class="form-control" value="${rec.shift || '07:30 AM – 04:30 PM (Morning Shift)'}" disabled style="background:var(--app-bg); color:var(--text-secondary);" />
            </div>

            <div class="form-group">
              <label class="form-label">Hire Date / Service Tenure</label>
              <input type="text" class="form-control" value="${rec.hireDate || '2023-03-15'}" disabled style="background:var(--app-bg); color:var(--text-secondary);" />
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; padding-top:14px; border-top:1px solid var(--border-light);">
            <div style="font-size:12px; color:var(--text-muted);">
              Updates to official staff credentials require administrative HR approval.
            </div>
            <button type="submit" class="btn btn-primary">
              ${icons.get('check')} Save Changes
            </button>
          </div>
        </form>
      </div>
    `;

    container.innerHTML = html;

    // Attach Photo Upload
    const photoBtn = document.getElementById('profile-photo-btn');
    const photoInput = document.getElementById('profile-photo-input');
    if (photoBtn && photoInput) {
      photoBtn.onclick = () => photoInput.click();
      photoInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (re) => {
            rec.avatar = re.target.result;
            store.saveState();
            store.addAuditLog('Staff Governance', 'Upload Profile Picture', `${rec.staffId}`, 'Profile image updated');
            components.showToast('Profile photo uploaded successfully.', 'success');
            render(container);
          };
          reader.readAsDataURL(file);
        }
      };
    }

    const form = document.getElementById('profile-edit-form');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const newName = document.getElementById('prof-name').value;
        const newEmail = document.getElementById('prof-email').value;
        const newPhone = document.getElementById('prof-phone').value;

        rec.name = newName;
        rec.email = newEmail;
        rec.phone = newPhone;

        store.saveState();
        store.addAuditLog('Staff Governance', 'Update Profile Info', `${rec.staffId}`, 'Personal Contact Information Updated');
        components.showToast('Profile information updated successfully.', 'success');
        render(container);
      };
    }
  }

  return { render };
})();
