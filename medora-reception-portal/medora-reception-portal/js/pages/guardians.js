/**
 * MEDORA RECEPTION PORTAL — GUARDIAN MANAGEMENT MODULE (REC-P1-026)
 * Capabilities:
 * 1. Register Guardian (Intake form with Ghana Card, relationship, address, supporting document scan)
 * 2. Link Guardian (Link registered guardian to minor/dependent patient records with proxy scope)
 * 3. Verify Guardian Documents (Inspection & verification checklist of parental proof or court order)
 * 4. View Guardian Information (Comprehensive legal authority profile, linked patients, certified documents)
 */

window.MedoraGuardiansPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let searchQuery = '';
  let statusFilter = 'all';

  function render(container) {
    const store = window.MedoraStore;
    const allGuardians = store.getFacilityGuardians ? store.getFacilityGuardians() : [];

    const registered = allGuardians.length;
    const verified = allGuardians.filter(g => (g.idStatus === 'Verified') || (g.status && g.status.includes('Verified') && !g.status.includes('Pending'))).length;
    const pendingDocs = allGuardians.filter(g => (g.idStatus && g.idStatus.includes('Pending')) || (g.status && g.status.includes('Pending'))).length;
    const linkedPatientsCount = new Set(allGuardians.map(g => g.patientId || g.linkedPatientId).filter(Boolean)).size;

    function updateView() {
      // Filter logic
      let filtered = allGuardians.filter(g => {
        if (statusFilter !== 'all') {
          const isVer = (g.idStatus === 'Verified') || (g.status && g.status.includes('Verified') && !g.status.includes('Pending'));
          if (statusFilter === 'verified' && !isVer) return false;
          if (statusFilter === 'pending' && isVer) return false;
        }

        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const gName = (g.guardianName || g.name || '').toLowerCase();
          const pName = (g.patientName || g.linkedPatientName || '').toLowerCase();
          const mrn = (g.mrn || '').toLowerCase();
          const phone = (g.phone || '').toLowerCase();
          const rel = (g.relationship || '').toLowerCase();
          if (!gName.includes(q) && !pName.includes(q) && !mrn.includes(q) && !phone.includes(q) && !rel.includes(q)) return false;
        }

        return true;
      });

      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Guardian Management</h1>
            <p class="page-subtitle">Register and verify legal guardians, healthcare proxies and parental authorities linked to dependent patient accounts.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-primary" id="btn-register-guardian">
              ${icons.get('plus')} Register Guardian
            </button>
          </div>
        </div>

        <!-- Main Guardian Registry Card -->
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:12px;">
            <div>
              <div class="card-title">
                ${icons.get('guardians')}
                <span>Verified Legal Guardian Registry</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Linked directly to Patient Master Index and authorized for treatment consent
              </div>
            </div>

            <!-- Search & Status Filter Controls -->
            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
              <input type="text" class="form-control" id="guardian-search-input" 
                     placeholder="Search guardian, patient, MRN, phone..." 
                     value="${searchQuery}" style="width:240px; height:34px; font-size:12px;" />
              
              <select class="form-control" id="guardian-status-filter" style="width:160px; height:34px; font-size:12px;">
                <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                <option value="verified" ${statusFilter === 'verified' ? 'selected' : ''}>Verified Valid</option>
                <option value="pending" ${statusFilter === 'pending' ? 'selected' : ''}>Pending Verification</option>
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Guardian Name</th>
                  <th>Linked Dependent Patient</th>
                  <th>Relationship</th>
                  <th>Contact Phone</th>
                  <th>Identity / Status</th>
                  <th>Document Verification</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${renderGuardianRows(filtered)}
              </tbody>
            </table>
          </div>
        </div>
      `;

      attachEvents();
    }

    function renderGuardianRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">No legal guardians match the search/filter criteria.</td></tr>`;
      }

      return records.map(g => {
        const guardianName = g.guardianName || g.name || 'Designated Guardian';
        const linkedName = g.patientName || g.linkedPatientName || 'Patient';
        const linkedId = g.patientId || g.linkedPatientId || 'MRN-LINKED';
        const mrn = g.mrn || linkedId;
        const status = g.status || g.idStatus || 'Active Guardian';
        const isVerified = (g.idStatus === 'Verified') || (status.toLowerCase().includes('verified') && !status.toLowerCase().includes('pending'));
        const docVer = g.docVerification || g.legalDocType || 'Legal Verification Document';

        return `
          <tr>
            <td>
              <div style="font-weight:600; color:var(--text-primary);">${guardianName}</div>
              <div style="font-size:11px; color:var(--text-secondary);">${g.email || 'No email registered'}</div>
            </td>
            <td>
              <div style="font-weight:600; color:var(--text-primary);">${window.MedoraComponents.renderPatientNameLink(linkedName, linkedId, mrn)}</div>
              <div class="text-mono" style="font-size:11px; color:var(--text-muted);">${mrn}</div>
            </td>
            <td><strong>${g.relationship}</strong></td>
            <td style="font-size:12px;">${g.phone}</td>
            <td>
              <span class="badge ${isVerified ? 'badge-success' : 'badge-warning'}">
                ${isVerified ? '<span class="badge-dot"></span>' : ''}${isVerified ? 'Verified Valid' : 'Pending Verification'}
              </span>
            </td>
            <td style="font-size:11.5px; color:#555555;">
              <div>${docVer}</div>
              <div class="text-mono" style="font-size:10.5px; color:var(--text-muted);">${g.documentRef || 'DOC-LEGAL-CERT.pdf'}</div>
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end; gap:6px;">
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewGuardianModal('${g.id}')" title="View Guardian Information Profile">
                  View Info
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openLinkGuardianModal('${g.id}')" title="Link to Another Dependent Patient">
                  Link Patient
                </button>
                <button class="btn ${!isVerified ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="MedoraActions.openVerifyGuardianDocModal('${g.id}')" title="Verify Guardian Legal Documents">
                  ${icons.get('shieldCheck')} Verify Docs
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    function attachEvents() {
      const regBtn = container.querySelector('#btn-register-guardian');
      if (regBtn) {
        regBtn.onclick = () => window.MedoraActions.openRegisterGuardianModal();
      }

      const searchInput = container.querySelector('#guardian-search-input');
      if (searchInput) {
        searchInput.oninput = (e) => {
          searchQuery = e.target.value;
          updateView();
        };
      }

      const statusSelect = container.querySelector('#guardian-status-filter');
      if (statusSelect) {
        statusSelect.onchange = (e) => {
          statusFilter = e.target.value;
          updateView();
        };
      }
    }

    updateView();
  }

  return { render };
})();
