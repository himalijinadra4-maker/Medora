/**
 * MEDORA AHP PORTAL — PROFILE MANAGEMENT (AHP-P1-002)
 * Matches Doctor Portal profile layout. Personal info & working hours are editable;
 * verified discipline, registration status & affiliations are protected read-only.
 */

window.ProfilePage = (function() {
  'use strict';

  function render(container) {
    const u = MedoraStore.getCurrentUser();
    const facs = MedoraStore.getAuthorizedFacilities();
    const esc = MedoraComponents.esc;
    const initials = u.fullName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>My Profile</h1>
          <div class="text-sub">Personal details, verified discipline credentials, facility affiliations, and working hours.</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
        <div class="flex items-center gap-4">
          <div style="width:64px; height:64px; border-radius:50%; overflow:hidden; background:#E2E8F0; border:1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:700; color:#1E293B;">
            ${u.photoDataUrl ? `<img src="${u.photoDataUrl}" class="avatar-photo" style="width:100%;height:100%;" alt="" />` : initials}
          </div>
          <div>
            <h2 style="margin:0;">${esc(u.fullName)}, ${esc(u.title)}</h2>
            <div class="text-sub"><span class="text-mono">${esc(u.id)}</span> · <strong>${esc(u.discipline)}</strong> · ${MedoraComponents.renderBadge(u.verificationStatus)}</div>
          </div>
        </div>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          Upload Photo
          <input type="file" id="prof-photo-input" accept="image/*" style="display:none;" />
        </label>
      </div>

      <div class="ahp-grid-equal">
        <div class="card">
          <div class="card-header"><div class="card-title">Personal Information</div></div>
          <form id="prof-personal-form">
            <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" id="pf-name" value="${esc(u.fullName)}" /></div>
            <div class="form-group"><label class="form-label">Professional ID</label><input class="form-control text-mono" value="${esc(u.id)}" readonly /></div>
            <div class="form-group"><label class="form-label">Email</label><input class="form-control" value="${esc(u.email)}" readonly /></div>
            <div class="form-group"><label class="form-label">Phone Number</label><input class="form-control" id="pf-phone" value="${esc(u.phone)}" /></div>
            <button type="submit" class="btn btn-primary btn-sm">Save Personal Info</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Professional Information (Verified)</div></div>
          <div class="form-group"><label class="form-label">Registered Discipline</label><input class="form-control" value="${esc(u.discipline)}" readonly /><div class="form-hint">Controls available clinical assessment templates. Changes require verification.</div></div>
          <div class="form-group"><label class="form-label">Sub-Specialty</label><input class="form-control" value="${esc(u.subSpecialty)}" readonly /></div>
          <div class="form-group"><label class="form-label">Registration Number</label><input class="form-control text-mono" value="${esc(u.registrationNumber)}" readonly /></div>
          <div class="form-group"><label class="form-label">Registration Council &amp; Status</label><div class="flex items-center justify-between" style="padding:7px 10px; background:#F8FAFC; border:1px solid var(--border-color); border-radius:6px;"><span>${esc(u.registrationCouncil)}</span>${MedoraComponents.renderBadge(u.verificationStatus)}</div></div>
        </div>
      </div>

      <div class="ahp-grid-equal">
        <div class="card">
          <div class="card-header"><div class="card-title">Facility Affiliations &amp; Independent Practice</div></div>
          <table class="table" style="margin-bottom:12px;">
            <thead><tr><th>Facility Name</th><th>Role</th><th>Status</th></tr></thead>
            <tbody>${facs.map(f => `<tr><td class="semibold">${esc(f.name)}</td><td>${esc(f.role)}</td><td>${MedoraComponents.renderBadge(f.status)}</td></tr>`).join('')}</tbody>
          </table>
          <div style="padding:10px; background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; font-size:12.5px;">
            <strong>Independent Practice Status:</strong> ${u.independentPracticeAuthorized ? 'Authorized' : 'Not Authorized'}<br/>
            <span class="text-sub">${esc(u.independentPracticeInfo)}</span>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Working Hours</div></div>
          <form id="prof-hours-form">
            <div class="form-group">
              <label class="form-label">Working Days</label>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${days.map(d => `<label style="display:flex; align-items:center; gap:4px; font-size:12px;"><input type="checkbox" class="wh-day" value="${d}" ${(u.workingHours.days || []).includes(d) ? 'checked' : ''} /> ${d}</label>`).join('')}
              </div>
            </div>
            <div class="ahp-form-grid">
              <div class="form-group"><label class="form-label">Start Time</label><input type="time" class="form-control" id="wh-start" value="${esc(u.workingHours.start)}" /></div>
              <div class="form-group"><label class="form-label">End Time</label><input type="time" class="form-control" id="wh-end" value="${esc(u.workingHours.end)}" /></div>
            </div>
            <div class="form-group"><label class="form-label">Availability</label><select class="form-control" id="wh-avail"><option ${u.workingHours.availability === 'Available' ? 'selected' : ''}>Available</option><option ${u.workingHours.availability === 'Limited' ? 'selected' : ''}>Limited</option><option ${u.workingHours.availability === 'On Leave' ? 'selected' : ''}>On Leave</option></select></div>
            <button type="submit" class="btn btn-primary btn-sm">Update Working Hours</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('prof-photo-input').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        MedoraStore.updateProfile({ photoDataUrl: reader.result });
        MedoraComponents.showToast('Profile photo updated.', 'success');
        render(container);
      };
      reader.readAsDataURL(file);
    };

    document.getElementById('prof-personal-form').onsubmit = (e) => {
      e.preventDefault();
      MedoraStore.updateProfile({ fullName: document.getElementById('pf-name').value, phone: document.getElementById('pf-phone').value });
      MedoraComponents.showToast('Personal information updated.', 'success');
      render(container);
    };

    document.getElementById('prof-hours-form').onsubmit = (e) => {
      e.preventDefault();
      const selDays = [];
      document.querySelectorAll('.wh-day:checked').forEach(el => selDays.push(el.value));
      MedoraStore.updateProfile({
        workingHours: { days: selDays, start: document.getElementById('wh-start').value, end: document.getElementById('wh-end').value, availability: document.getElementById('wh-avail').value }
      });
      MedoraComponents.showToast('Working hours updated. Session scheduling validation uses these hours.', 'success');
    };
  }

  return { render };
})();
