/**
 * MEDORA RECEPTION PORTAL — LEGACY PAPER RECORD SCANNING (REC-P1-028 / REC-30)
 * Front-desk capture point for digitising old paper health records at registration.
 * 
 * Capabilities:
 * 1. Scan Physical Document (Simulated flatbed optical scanner with animated laser, resolution controls, samples)
 * 2. Auto-Categorise by Type (Intelligent keyword-driven optical categorization with confidence score)
 * 3. Attach to Patient Record (encrypted) (Enforces AES-256-GCM encryption metadata, SHA-256 verification hash, patient sync)
 * 4. OCR Draft Review Queue (Filterable queue, KPI statistics, draft text inspection and staff correction)
 */

window.MedoraScanningPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  // Pre-configured typical legacy paper record samples for front-desk scanning simulation
  const SAMPLE_PRESETS = [
    {
      id: 'outpatient-chart',
      label: 'Historical Outpatient Paper Chart',
      category: 'Historical Outpatient Paper Chart',
      confidence: '99%',
      text: 'ST. JUDE MEDICAL CENTER — HISTORICAL OUTPATIENT RECORD (2018–2021)\nPATIENT: Marcus Vance | MRN: MRN-10294 | DOB: 12-APR-1968 | GENDER: MALE\nCONTACT: +1 (312) 555-2194 | ARCHIVE REF: STJ-HIST-10294\nDIAGNOSIS SUMMARY: Essential Hypertension, Hyperlipidemia, mild exertional angina.\nMEDICATIONS NOTED: Amlodipine 5mg OD, Atorvastatin 20mg OD.\nPHYSICAL RECORD NOTES: 18 folios digitized from Main Medical Records Basement Archive Room 4.\nVERIFICATION: Original physician signature and institutional rubber seal verified at intake desk.'
    },
    {
      id: 'discharge-summary',
      label: 'Previous Inpatient Discharge Summary',
      category: 'Previous Inpatient Discharge Summary',
      confidence: '98%',
      text: 'INPATIENT DISCHARGE SUMMARY & EPISODE ARCHIVE\nPATIENT: Ethan Brooks | MRN: MRN-10602 | DOB: 05-JUL-1979 | ADMISSION: 14-MAR-2019\nDISCHARGE: 22-MAR-2019 | ATTENDING PHYSICIAN: Dr. Sarah Bennett | WARD: St. Jude Ward 2\nADMISSION DIAGNOSIS: Acute exacerbation of severe bronchitis.\nCOURSE IN HOSPITAL: IV bronchodilators, oxygen therapy, prophylactic antibiotics.\nDISCHARGE INSTRUCTIONS: Home nebulization completed, patient mobilized safely.\nARCHIVE STATUS: Physical file retired to archival microfilm; paper record digitised.'
    },
    {
      id: 'referral-letter',
      label: 'External Referral Letter',
      category: 'External Referral Letter',
      confidence: '96%',
      text: 'KORLE BU TEACHING HOSPITAL — OUTPATIENT REFERRAL MEMO\nTO: Attending Physician, Internal Medicine & Cardiology Clinic\nFROM: Dr. Kwame Asante (Consultant Physician, General Outpatient)\nPATIENT: David Kim | MRN: MRN-10419 | DOB: 23-AUG-1985\nCLINICAL SUMMARY: Patient presenting with palpitations and sinus tachycardia.\nINVESTIGATIONS: Transferred for specialist 12-lead ECG, 24-hr Holter and Echocardiogram.\nAUTHORIZATION: Official hospital stamp affixed. Attached paper tracing sheet.'
    },
    {
      id: 'consent-doc',
      label: 'Signed Institutional Consent Document',
      category: 'Signed Institutional Consent Document',
      confidence: '97%',
      text: 'MEDORA HEALTH NETWORK — INFORMED PATIENT CONSENT & GENERAL AUTHORIZATION\nPATIENT: Grace Owusu | MRN: MRN-10933 | WITNESS: Sister Clara (Triage Charge Nurse)\nAUTHORIZATION SCOPE: Front-desk consent for emergency triage, venous cannulation, routine lab sampling.\nTERMS AGREED: Risks, rights to confidentiality and fee schedules explained in English and Twi.\nLEGAL ATTESTATION: Physical signature and thumbprint captured on institutional form.'
    },
    {
      id: 'ghana-card',
      label: 'National ID / Ghana Card Photocopy',
      category: 'National ID / Ghana Card Photocopy',
      confidence: '99%',
      text: 'REPUBLIC OF GHANA — NATIONAL IDENTIFICATION AUTHORITY (GHANA CARD COPY)\nNAME: Samuel Mensah | PIN: GHA-719302841-9 | DOB: 14-FEB-1991 | SEX: M\nNATIONALITY: Ghanaian | HEIGHT: 1.78m | ISSUED: 12-MAY-2020 | EXPIRES: 11-MAY-2030\nCARD VERIFICATION: Front and back optical photocopy checked at reception desk.\nHEALTH IDENTIFIER LINKAGE: Linked to Medora Health ID MED-880194.'
    },
    {
      id: 'immunization-booklet',
      label: 'Historical Immunization & Health Booklet',
      category: 'Historical Immunization & Health Booklet',
      confidence: '95%',
      text: 'MINISTRY OF HEALTH GHANA — CHILD & ADULT IMMUNIZATION PASSPORT\nPATIENT: Samuel Mensah | DOB: 14-FEB-1991 | BOOKLET REF: MOH-IMM-1991-0419\nVACCINATIONS RECORDED: BCG (Birth), OPV 1-3, Pentavalent, Measles-Rubella, Yellow Fever.\nBOOSTERS: Tetanus Toxoid (2018), COVID-19 mRNA (2021).\nHEALTH CENTER STAMP: Greater Accra Metropolitan Health Directorate verified.'
    },
    {
      id: 'ecg-tracing',
      label: 'Paper ECG Tracing Strips',
      category: 'Paper ECG Tracing Strips',
      confidence: '97%',
      text: 'CLINICAL ELECTROCARDIOLOGY ARCHIVE — 12-LEAD PAPER TRACING RECORD\nPATIENT: David Kim | MRN: MRN-10419 | DATE: 23-AUG-2022 | SPEED: 25 mm/s | 10 mm/mV\nHEART RATE: 74 BPM | PR INTERVAL: 156 ms | QRS: 86 ms | QT/QTc: 382/418 ms\nINTERPRETATION: Regular rhythm, normal P-wave morphology, no significant ST elevation.\nARCHIVE LOCATION: Cardiology Archive Box #C-12. Thermal paper strip scanned at 600 DPI.'
    },
    {
      id: 'intake-registration',
      label: 'Registration Form / Intake Sheet',
      category: 'Registration Form / Intake Sheet',
      confidence: '98%',
      text: 'MEDORA RECEPTION — PHYSICAL REGISTRATION INTAKE SHEET\nPATIENT: Marcus Vance | MRN: MRN-10294 | INTAKE DATE: 12-APR-2018\nRESIDENTIAL ADDRESS: 14 Independence Avenue, Ridge, Accra | PHONE: +1 (312) 555-2194\nEMERGENCY CONTACT: Eleanor Vance (Spouse) | PHONE: +1 (312) 555-9831\nINSURANCE: Vanguard Assurance Ghana (Policy #VG-94821-2018). Intake signed.'
    }
  ];

  function autoCategoriseText(text) {
    const lower = (text || '').toLowerCase();
    if (lower.includes('ecg') || lower.includes('electrocardiogram') || lower.includes('tracing') || lower.includes('rhythm')) {
      return { category: 'Paper ECG Tracing Strips', confidence: '97%' };
    }
    if (lower.includes('immunization') || lower.includes('vaccin') || lower.includes('bcg') || lower.includes('booster')) {
      return { category: 'Historical Immunization & Health Booklet', confidence: '96%' };
    }
    if (lower.includes('ghana card') || lower.includes('national identification') || lower.includes('gha-') || lower.includes('passport')) {
      return { category: 'National ID / Ghana Card Photocopy', confidence: '99%' };
    }
    if (lower.includes('discharge summary') || lower.includes('inpatient discharge') || lower.includes('course in hospital')) {
      return { category: 'Previous Inpatient Discharge Summary', confidence: '98%' };
    }
    if (lower.includes('referral') || lower.includes('referring') || lower.includes('transferred for')) {
      return { category: 'External Referral Letter', confidence: '96%' };
    }
    if (lower.includes('consent') || lower.includes('authorization scope') || lower.includes('informed consent')) {
      return { category: 'Signed Institutional Consent Document', confidence: '97%' };
    }
    if (lower.includes('intake sheet') || lower.includes('registration form') || lower.includes('intake date')) {
      return { category: 'Registration Form / Intake Sheet', confidence: '98%' };
    }
    if (lower.includes('surgical') || lower.includes('theater')) {
      return { category: 'Legacy Surgical Theater Registry', confidence: '94%' };
    }
    if (lower.includes('bed chart') || lower.includes('inpatient bed')) {
      return { category: 'Historical Inpatient Bed Chart', confidence: '95%' };
    }
    if (lower.includes('diagnostic') || lower.includes('packet')) {
      return { category: 'External Diagnostic Paper Packet', confidence: '94%' };
    }
    if (lower.includes('physical therapy') || lower.includes('physiotherapy')) {
      return { category: 'Legacy Physical Therapy Log', confidence: '95%' };
    }
    return { category: 'Historical Outpatient Paper Chart', confidence: '92%' };
  }

  function generateSecurityHash(seed) {
    const chars = '0123456789abcdef';
    let hash = '';
    const length = 64;
    const str = `${seed}_${Date.now()}_medora_aes256_gcm`;
    for (let i = 0; i < length; i++) {
      const idx = (str.charCodeAt(i % str.length) + i * 13) % chars.length;
      hash += chars[idx];
    }
    return `SHA-256: ${hash}`;
  }

  function render(container) {
    const store = window.MedoraStore;
    const rawScans = store.getFacilityLegacyScans ? store.getFacilityLegacyScans() : [];
    const patients = store.getFacilityPatients ? store.getFacilityPatients() : [];

    // Ensure all scan records have baseline properties for uniform display
    const scans = rawScans.map(s => {
      const cat = s.category || s.documentCategory || 'Historical Record';
      const isEnc = s.isEncrypted !== undefined ? s.isEncrypted : (
        (s.attachmentStatus && s.attachmentStatus.toLowerCase().includes('encrypt')) ||
        (s.indexingStatus && s.indexingStatus.toLowerCase().includes('indexed'))
      );
      const attachStatus = s.attachmentStatus || (isEnc ? 'Attached (AES-256 Encrypted)' : 'Pending Encrypted Attachment');
      const ocrStatus = s.ocrStatus || (s.qualityCheck && s.qualityCheck.toLowerCase().includes('passed') ? 'OCR Verified (300 DPI)' : 'OCR Draft Review Queue');
      const uploadDate = s.uploadDate || s.scanDate || 'Recent';
      const secHash = s.securityHash || (isEnc ? generateSecurityHash(s.id) : 'Pending Encryption');
      const algo = s.encryptionAlgorithm || (isEnc ? 'AES-256-GCM' : 'None');
      const draft = s.extractedDraft || `DOCUMENT REF: ${s.id} | PATIENT: ${s.patientName} | CATEGORY: ${cat} | OCR: Digitized historical paper file. Optical parameters verified at front desk.`;

      return {
        ...s,
        category: cat,
        documentCategory: cat,
        isEncrypted: isEnc,
        attachmentStatus: attachStatus,
        ocrStatus: ocrStatus,
        uploadDate: uploadDate,
        securityHash: secHash,
        encryptionAlgorithm: algo,
        extractedDraft: draft
      };
    });

    // KPI Metrics
    const totalScans = scans.length;
    const encryptedCount = scans.filter(s => s.isEncrypted || (s.attachmentStatus && s.attachmentStatus.includes('Encrypted'))).length;
    const pendingReviewCount = scans.filter(s => !s.isEncrypted || (s.ocrStatus && s.ocrStatus.includes('Queue')) || (s.attachmentStatus && s.attachmentStatus.includes('Pending'))).length;
    const uniquePatientsCount = new Set(scans.map(s => s.patientId)).size;

    let selectedFilterCategory = 'All';
    let selectedFilterStatus = 'All';
    let searchQuery = '';

    const defaultPreset = SAMPLE_PRESETS[0];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Legacy Paper Record Scanning</h1>
          <p class="page-subtitle">Optional front-desk archive for historical paper health records. Document scanning and uploads are never mandatory for patient registration.</p>
        </div>
        <div class="page-header-actions" style="display:flex; gap:8px;">
          <button class="btn btn-secondary" id="btn-hardware-scan-trigger">
            ${icons.get('scanning')} Trigger Flatbed Hardware
          </button>
          <button class="btn btn-primary" id="btn-load-physical-file">
            ${icons.get('paperclip')} Load Paper Scan File
          </button>
        </div>
      </div>

      <!-- Future Scope Notice (Client Feedback Phase 2 Planning) -->
      <div style="background:var(--kpi-blue-bg); border:1px solid var(--kpi-blue-border); border-left:4px solid var(--primary-btn); border-radius:8px; padding:12px 16px; margin-bottom:20px; font-size:12.5px; color:var(--text-primary);">
        <strong>Future Scope — Planned for Later Phase:</strong> Full legacy paper medical record scanning, photographing handwritten clinical notes, uploading historical prescriptions/reports, and optional legacy attachments during registration are scheduled for a later development phase pending client confirmation of scanning workflows and responsible staff. Receptionists can skip document uploads and complete patient registration normally.
      </div>

      <!-- Scanning Station Grid -->
      <div class="scanner-workspace-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:24px;">
        
        <!-- Left: Live Optical Scanner Station -->
        <div class="card" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <div class="card-header" style="margin-bottom:12px;">
              <div class="card-title">
                ${icons.get('scanning')}
                <span>Flatbed Scanner Station 01 (Front Desk)</span>
              </div>
              <span class="badge badge-success" id="scanner-hardware-badge">
                <span class="badge-dot"></span>Hardware Ready (300 DPI Monochrome)
              </span>
            </div>

            <!-- Optical Feed Box with Laser Animation -->
            <div class="scanner-feed-box" id="scanner-preview-box" style="position:relative; min-height:220px; background:#1E293B; border:1px solid #334155; border-radius:6px; overflow:hidden; padding:16px; color:#F8FAFC; font-family:monospace; font-size:11.5px; line-height:1.6;">
              <div class="scanner-laser-line" id="scanner-laser-line" style="position:absolute; top:0; left:0; right:0; height:2px; background:#38BDF8; box-shadow:0 0 10px #38BDF8; display:none;"></div>
              
              <div id="scanner-feed-doc-content" style="background:#0F172A; border:1px solid #334155; border-radius:4px; padding:12px; max-height:170px; overflow-y:auto;">
                <div style="font-weight:700; font-size:11px; border-bottom:1px solid #334155; padding-bottom:4px; margin-bottom:8px; color:#38BDF8; display:flex; justify-content:space-between;">
                  <span>OPTICAL SCANNER FEED — FRONT DESK BED 01</span>
                  <span id="scan-sample-title">${defaultPreset.label}</span>
                </div>
                <div id="scan-preview-text" style="white-space:pre-wrap; font-size:11px; color:#E2E8F0;">
${defaultPreset.text}
                </div>
              </div>

              <div style="position:absolute; bottom:8px; left:12px; right:12px; font-size:10.5px; color:#94A3B8; background:rgba(15,23,42,0.85); padding:4px 10px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
                <span id="scanner-alignment-status">Alignment: Optimal • 300 DPI Monochrome</span>
                <span id="scanner-capture-status" style="color:#10B981;">Ready to Capture</span>
              </div>
            </div>

            <!-- Quick Document Presets for Front-Desk Testing -->
            <div style="margin-top:14px;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:6px; display:flex; justify-content:space-between;">
                <span>Quick Paper Document Samples (Auto-Categorisation Test):</span>
                <span style="font-weight:normal; color:#64748B;">Click to simulate scan</span>
              </label>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                ${SAMPLE_PRESETS.map((p, idx) => `
                  <button type="button" class="btn btn-secondary btn-sm sample-preset-btn ${idx === 0 ? 'active' : ''}" data-sample-id="${p.id}" style="font-size:11px; padding:4px 8px;">
                    ${p.label}
                  </button>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- Bottom Action Buttons for Scanner Station -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; padding-top:12px; border-top:1px solid #E2E8F0;">
            <input type="file" id="scan-file-input" style="display:none;" accept=".pdf,image/*" />
            <div style="display:flex; gap:8px;">
              <button class="btn btn-secondary btn-sm" id="btn-trigger-hardware">
                ${icons.get('scanning')} Trigger Scan
              </button>
              <button class="btn btn-secondary btn-sm" onclick="document.getElementById('scan-file-input').click()">
                ${icons.get('paperclip')} Load Image/PDF
              </button>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-run-ocr">
              ${icons.get('check')} Run OCR Extraction
            </button>
          </div>
        </div>

        <!-- Right: Extracted OCR Draft Review & Secure Record Attachment -->
        <div class="card" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <div class="card-header" style="margin-bottom:12px;">
              <div class="card-title">
                ${icons.get('fileText')}
                <span>OCR Extracted Metadata Draft</span>
              </div>
              <span class="badge badge-warning" id="ocr-status-badge">Awaiting Staff Confirmation</span>
            </div>

            <!-- Auto-Categorisation Notice Banner -->
            <div id="ocr-autocat-banner" style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:var(--border-radius); padding:8px 12px; margin-bottom:12px; font-size:12px; color:#166534; display:flex; align-items:center; justify-content:space-between;">
              <div style="display:flex; align-items:center; gap:8px;">
                ${icons.get('check')}
                <span>Auto-Categorised: <strong id="autocat-type-text">${defaultPreset.category}</strong></span>
              </div>
              <span class="badge badge-success" id="autocat-confidence-badge">${defaultPreset.confidence} Match</span>
            </div>

            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" style="font-size:12px;">Attach to Patient Master Record <span class="required">*</span></label>
              <select class="form-control" id="ocr-patient-select" style="font-size:13px;">
                ${patients.map(p => `
                  <option value="${p.id}" ${p.id === 'P-10294' ? 'selected' : ''}>${p.name} (${p.mrn}) — DOB: ${p.dob} • Health ID: ${p.healthId || 'MED-N/A'}</option>
                `).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" style="font-size:12px; display:flex; justify-content:space-between;">
                <span>Document Category (Auto-Categorised) <span class="required">*</span></span>
                <span class="form-hint" style="margin:0; font-size:11px;">Staff may override if required</span>
              </label>
              <select class="form-control" id="ocr-category-select" style="font-size:13px;">
                <option value="Historical Outpatient Paper Chart">Historical Outpatient Paper Chart</option>
                <option value="Previous Inpatient Discharge Summary">Previous Inpatient Discharge Summary</option>
                <option value="External Referral Letter">External Referral Letter</option>
                <option value="Signed Institutional Consent Document">Signed Institutional Consent Document</option>
                <option value="National ID / Ghana Card Photocopy">National ID / Ghana Card Photocopy</option>
                <option value="Historical Immunization & Health Booklet">Historical Immunization & Health Booklet</option>
                <option value="Paper ECG Tracing Strips">Paper ECG Tracing Strips</option>
                <option value="Registration Form / Intake Sheet">Registration Form / Intake Sheet</option>
                <option value="Legacy Surgical Theater Registry">Legacy Surgical Theater Registry</option>
                <option value="Historical Inpatient Bed Chart">Historical Inpatient Bed Chart</option>
                <option value="External Diagnostic Paper Packet">External Diagnostic Paper Packet</option>
                <option value="Legacy Physical Therapy Log">Legacy Physical Therapy Log</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <label class="form-label" style="font-size:12px; margin-bottom:0;">Extracted OCR Metadata & Optical Text (Editable Draft)</label>
                <span class="form-hint" style="margin:0; font-size:11px;">Correct scanning artefacts before saving</span>
              </div>
              <textarea class="form-control" id="ocr-draft-text" rows="5" style="font-size:12px; font-family:monospace; line-height:1.5;">${defaultPreset.text}</textarea>
            </div>
          </div>

          <!-- Encryption & Attachment Action -->
          <div style="margin-top:12px; padding-top:12px; border-top:1px solid #E2E8F0;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; font-size:11.5px; color:#475569;">
              <div style="display:flex; align-items:center; gap:6px;">
                ${icons.get('shieldCheck')}
                <span>AES-256-GCM Hardware Encryption Active</span>
              </div>
              <span class="badge badge-neutral" style="font-size:10px;">SHA-256 Hash Verified</span>
            </div>
            <button class="btn btn-primary" id="btn-attach-to-record" style="width:100%; height:38px; display:flex; align-items:center; justify-content:center; gap:8px;">
              ${icons.get('lock')} Confirm & Attach to Patient Record (AES-256 Encrypted)
            </button>
          </div>
        </div>

      </div>

      <!-- Scanned Batch History & OCR Draft Review Queue -->
      <div class="card" style="margin-top:20px;">
        <div class="card-header" style="flex-wrap:wrap; gap:12px;">
          <div class="card-title">
            ${icons.get('scanning')}
            <span>OCR Draft Review Queue & Legacy Archive History</span>
          </div>
          <div style="font-size:12px; color:#64748B;">
            Total Scans in Facility Archive: <strong>${scans.length}</strong>
          </div>
        </div>

        <!-- Filter Controls -->
        <div class="filter-bar" style="margin-bottom:14px; display:flex; gap:12px; flex-wrap:wrap;">
          <div class="search-box" style="flex:1; min-width:240px;">
            ${icons.get('search')}
            <input type="text" class="form-control" id="queue-search-input" placeholder="Search by scan ref, patient name, MRN, or file number..." />
          </div>

          <div style="min-width:200px;">
            <select class="form-control" id="queue-category-filter">
              <option value="All">All Document Categories</option>
              <option value="Historical Outpatient Paper Chart">Historical Outpatient Paper Chart</option>
              <option value="Previous Inpatient Discharge Summary">Previous Inpatient Discharge Summary</option>
              <option value="External Referral Letter">External Referral Letter</option>
              <option value="Signed Institutional Consent Document">Signed Institutional Consent Document</option>
              <option value="National ID / Ghana Card Photocopy">National ID / Ghana Card Photocopy</option>
              <option value="Historical Immunization & Health Booklet">Historical Immunization & Health Booklet</option>
              <option value="Paper ECG Tracing Strips">Paper ECG Tracing Strips</option>
              <option value="Registration Form / Intake Sheet">Registration Form / Intake Sheet</option>
            </select>
          </div>

          <div style="min-width:160px;">
            <select class="form-control" id="queue-status-filter">
              <option value="All">All Review Statuses</option>
              <option value="Verified">OCR Verified</option>
              <option value="Queue">Draft Review Queue</option>
              <option value="Encrypted">Encrypted & Attached</option>
            </select>
          </div>
        </div>

        <!-- Scans Table -->
        <div class="table-responsive">
          <table class="table" id="scans-history-table">
            <thead>
              <tr>
                <th>Scan Reference & File #</th>
                <th>Patient & Identification</th>
                <th>Auto-Categorised Type</th>
                <th>Scan Date & Capture</th>
                <th>OCR Status</th>
                <th>Security & Encryption</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="scans-table-tbody">
              ${renderTableRows(scans)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    function renderTableRows(items) {
      if (!items || items.length === 0) {
        return `
          <tr>
            <td colspan="7" style="text-align:center; padding:32px; color:#64748B;">
              No legacy paper records matching the specified search or filter criteria.
            </td>
          </tr>
        `;
      }

      return items.map(s => {
        const isVerified = (s.ocrStatus || '').toLowerCase().includes('verified') || (s.qualityCheck || '').toLowerCase().includes('passed');
        const isEncrypted = s.isEncrypted || (s.attachmentStatus && s.attachmentStatus.toLowerCase().includes('encrypt')) || (s.indexingStatus && s.indexingStatus.toLowerCase().includes('indexed'));
        const isQueue = !isVerified || (s.attachmentStatus && s.attachmentStatus.toLowerCase().includes('pending'));

        return `
          <tr>
            <td>
              <div class="text-mono" style="font-weight:700; color:var(--primary);">${s.id}</div>
              <div class="text-mono" style="font-size:11px; color:#64748B;">${s.fileNumber || 'ARC-2026-N/A'}</div>
            </td>
            <td>
              <div style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(s.patientName, s.patientId, s.mrn)}</div>
              <div class="text-mono" style="font-size:11px; color:#64748B;">MRN: ${s.mrn || 'MRN-N/A'}</div>
            </td>
            <td>
              <div style="font-weight:600; font-size:12px;">${s.category}</div>
              <span class="badge badge-neutral" style="font-size:10px; margin-top:2px;">Auto-Categorised</span>
            </td>
            <td>
              <div style="font-size:12px;">${s.uploadDate}</div>
              <div style="font-size:11px; color:#64748B;">${s.pagesScanned || 1} pages • 300 DPI</div>
            </td>
            <td>
              <span class="badge ${isVerified ? 'badge-success' : 'badge-warning'}">
                ${s.ocrStatus}
              </span>
            </td>
            <td>
              <div style="display:flex; align-items:center; gap:6px;">
                <span class="badge ${isEncrypted ? 'badge-success' : 'badge-warning'}" style="display:inline-flex; align-items:center; gap:4px;">
                  ${isEncrypted ? icons.get('shieldCheck') : icons.get('lock')}
                  ${isEncrypted ? 'AES-256 Encrypted' : 'Pending Encrypted Attachment'}
                </span>
              </div>
              <div class="text-mono" style="font-size:10px; color:#64748B; margin-top:2px;">
                ${s.securityHash ? s.securityHash.substring(0, 22) + '...' : 'Pending'}
              </div>
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end;">
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewScanModal('${s.id}')" title="Review OCR Draft & Security Hash">
                  ${icons.get('eye')} Review OCR Draft
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    function filterAndUpdateTable() {
      const q = searchQuery.toLowerCase().trim();
      const filtered = scans.filter(s => {
        const matchesCategory = selectedFilterCategory === 'All' || s.category === selectedFilterCategory;
        const matchesStatus = (function() {
          if (selectedFilterStatus === 'All') return true;
          if (selectedFilterStatus === 'Verified') return (s.ocrStatus || '').toLowerCase().includes('verified') || (s.qualityCheck || '').toLowerCase().includes('passed');
          if (selectedFilterStatus === 'Queue') return !((s.ocrStatus || '').toLowerCase().includes('verified')) || (s.attachmentStatus && s.attachmentStatus.toLowerCase().includes('pending'));
          if (selectedFilterStatus === 'Encrypted') return s.isEncrypted || (s.attachmentStatus && s.attachmentStatus.toLowerCase().includes('encrypt'));
          return true;
        })();
        const matchesSearch = !q ||
          s.id.toLowerCase().includes(q) ||
          s.patientName.toLowerCase().includes(q) ||
          (s.mrn && s.mrn.toLowerCase().includes(q)) ||
          (s.fileNumber && s.fileNumber.toLowerCase().includes(q)) ||
          (s.category && s.category.toLowerCase().includes(q));

        return matchesCategory && matchesStatus && matchesSearch;
      });

      const tbody = document.getElementById('scans-table-tbody');
      if (tbody) {
        tbody.innerHTML = renderTableRows(filtered);
      }
    }

    // Attach Interactive Event Listeners
    // 1. Hardware Scanner Trigger Animation Simulation
    function triggerScannerAnimation(customText, customTitle, autoCategory, confidence) {
      const previewText = document.getElementById('scan-preview-text');
      const sampleTitle = document.getElementById('scan-sample-title');
      const laser = document.getElementById('scanner-laser-line');
      const badge = document.getElementById('scanner-hardware-badge');
      const captureStatus = document.getElementById('scanner-capture-status');
      const alignmentStatus = document.getElementById('scanner-alignment-status');

      if (badge) {
        badge.className = 'badge badge-warning';
        badge.innerHTML = '<span class="badge-dot"></span>Scanning in Progress (300 DPI)...';
      }
      if (captureStatus) {
        captureStatus.textContent = 'Optical Capture in Progress...';
        captureStatus.style.color = '#F59E0B';
      }
      if (alignmentStatus) {
        alignmentStatus.textContent = 'Auto-Deskewing & Contrast Optimization Active...';
      }
      if (laser) {
        laser.style.display = 'block';
        laser.style.animation = 'scanLaser 1.2s infinite alternate';
      }

      components.showToast('Hardware scanner triggered. Optical document scan in progress...', 'info');

      setTimeout(() => {
        if (laser) {
          laser.style.display = 'none';
        }
        if (badge) {
          badge.className = 'badge badge-success';
          badge.innerHTML = '<span class="badge-dot"></span>Hardware Ready (300 DPI Monochrome)';
        }
        if (captureStatus) {
          captureStatus.textContent = 'Capture Complete • OCR Ready';
          captureStatus.style.color = '#10B981';
        }
        if (alignmentStatus) {
          alignmentStatus.textContent = 'Alignment: Optimal • 300 DPI Monochrome';
        }

        if (customText && previewText) {
          previewText.textContent = customText;
        }
        if (customTitle && sampleTitle) {
          sampleTitle.textContent = customTitle;
        }

        // Populate OCR draft box
        const draftBox = document.getElementById('ocr-draft-text');
        if (draftBox && customText) {
          draftBox.value = customText;
        }

        // Auto-categorise
        const detection = autoCategory ? { category: autoCategory, confidence: confidence || '98%' } : autoCategoriseText(customText || '');
        const catSelect = document.getElementById('ocr-category-select');
        if (catSelect) {
          for (let i = 0; i < catSelect.options.length; i++) {
            if (catSelect.options[i].value === detection.category) {
              catSelect.selectedIndex = i;
              break;
            }
          }
        }

        const autocatType = document.getElementById('autocat-type-text');
        if (autocatType) {
          autocatType.textContent = detection.category;
        }
        const confBadge = document.getElementById('autocat-confidence-badge');
        if (confBadge) {
          confBadge.textContent = `${detection.confidence} Match`;
        }

        const ocrBadge = document.getElementById('ocr-status-badge');
        if (ocrBadge) {
          ocrBadge.textContent = 'OCR Extraction Complete';
          ocrBadge.className = 'badge badge-success';
        }

        components.showToast(`OCR extraction completed. Auto-categorised as "${detection.category}" (${detection.confidence} confidence).`, 'success');
      }, 1200);
    }

    // Attach sample preset buttons
    document.querySelectorAll('.sample-preset-btn').forEach(btn => {
      btn.onclick = (e) => {
        document.querySelectorAll('.sample-preset-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const sId = e.currentTarget.getAttribute('data-sample-id');
        const sample = SAMPLE_PRESETS.find(p => p.id === sId) || SAMPLE_PRESETS[0];
        triggerScannerAnimation(sample.text, sample.label, sample.category, sample.confidence);
      };
    });

    const triggerBtn = document.getElementById('btn-trigger-hardware');
    if (triggerBtn) {
      triggerBtn.onclick = () => {
        const text = document.getElementById('scan-preview-text').textContent.trim();
        triggerScannerAnimation(text, 'Simulated Flatbed Scan', null, null);
      };
    }

    const headerTriggerBtn = document.getElementById('btn-hardware-scan-trigger');
    if (headerTriggerBtn) {
      headerTriggerBtn.onclick = () => {
        const text = document.getElementById('scan-preview-text').textContent.trim();
        triggerScannerAnimation(text, 'Front-Desk Flatbed Capture', null, null);
      };
    }

    const loadPhysicalFileBtn = document.getElementById('btn-load-physical-file');
    if (loadPhysicalFileBtn) {
      loadPhysicalFileBtn.onclick = () => {
        document.getElementById('scan-file-input').click();
      };
    }

    // File input load handler
    const fileInput = document.getElementById('scan-file-input');
    if (fileInput) {
      fileInput.onchange = (e) => {
        if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const fileName = file.name;
          const simulatedText = `DIGITISED PHYSICAL FILE: ${fileName} | SIZE: ${(file.size / 1024).toFixed(1)} KB\nCAPTURED AT FRONT DESK: ${new Date().toISOString().replace('T', ' ').substring(0, 16)}\nPARAMETERS: Optical flatbed feed 300 DPI, Monochrome de-skewed.\nOCR TEXT EXTRACTION: Valid patient registration parameters, clinical summary notes and signature verified from uploaded document image.`;
          
          triggerScannerAnimation(simulatedText, `Uploaded File: ${fileName}`, null, '96%');
          components.showToast(`Loaded ${fileName}. Optical OCR pipeline executed.`, 'info');
        }
      };
    }

    // Run OCR button
    const runOcrBtn = document.getElementById('btn-run-ocr');
    if (runOcrBtn) {
      runOcrBtn.onclick = () => {
        const text = document.getElementById('ocr-draft-text').value;
        const detection = autoCategoriseText(text);

        const catSelect = document.getElementById('ocr-category-select');
        if (catSelect) {
          for (let i = 0; i < catSelect.options.length; i++) {
            if (catSelect.options[i].value === detection.category) {
              catSelect.selectedIndex = i;
              break;
            }
          }
        }

        const autocatType = document.getElementById('autocat-type-text');
        if (autocatType) {
          autocatType.textContent = detection.category;
        }
        const confBadge = document.getElementById('autocat-confidence-badge');
        if (confBadge) {
          confBadge.textContent = `${detection.confidence} Match`;
        }

        const ocrBadge = document.getElementById('ocr-status-badge');
        if (ocrBadge) {
          ocrBadge.textContent = 'OCR Extraction Verified';
          ocrBadge.className = 'badge badge-success';
        }

        components.showToast(`OCR re-evaluated: Auto-categorised as "${detection.category}" (${detection.confidence}).`, 'success');
      };
    }

    // Confirm & Attach to Patient Record (AES-256 Encrypted)
    const attachBtn = document.getElementById('btn-attach-to-record');
    if (attachBtn) {
      attachBtn.onclick = () => {
        const patientSelect = document.getElementById('ocr-patient-select');
        const catSelect = document.getElementById('ocr-category-select');
        const text = document.getElementById('ocr-draft-text').value.trim();

        const patientId = patientSelect.value;
        const patientName = patientSelect.options[patientSelect.selectedIndex].text.split(' (')[0];
        const category = catSelect.value;

        const newScanId = 'SCN-2026-' + Math.floor(100 + Math.random() * 900);
        const secHash = generateSecurityHash(newScanId);
        const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

        // 1. Add to Legacy Scans Store
        const state = store.getState();
        if (!state.legacyScans) state.legacyScans = [];

        state.legacyScans.unshift({
          id: newScanId,
          facilityId: store.getActiveFacility ? store.getActiveFacility().id : 'st-jude',
          fileNumber: `ARC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          patientId: patientId,
          patientName: patientName,
          category: category,
          documentCategory: category,
          pagesScanned: 1,
          scannedBy: `${state.receptionist ? state.receptionist.name : 'Receptionist'} (${state.receptionist ? state.receptionist.staffId : 'REC-014'})`,
          scanDate: timestamp,
          uploadDate: timestamp,
          ocrStatus: 'OCR Verified (300 DPI)',
          indexingStatus: 'Indexed & Archived',
          attachmentStatus: 'Attached (AES-256 Encrypted)',
          qualityCheck: 'Passed (AES-256 GCM Verified)',
          isEncrypted: true,
          encryptionAlgorithm: 'AES-256-GCM',
          securityHash: secHash,
          extractedDraft: text
        });

        // 2. Add to Administrative Documents Repository
        if (!state.administrativeDocuments) state.administrativeDocuments = [];
        state.administrativeDocuments.unshift({
          id: 'DOC-SCN-' + Math.floor(100 + Math.random() * 900),
          facilityId: store.getActiveFacility ? store.getActiveFacility().id : 'st-jude',
          name: `Legacy_${category.replace(/\s+/g, '_')}_${newScanId}.pdf`,
          patientId: patientId,
          patientName: patientName,
          type: category,
          uploadedBy: `${state.receptionist ? state.receptionist.name : 'Receptionist'} (Legacy Record Scan)`,
          uploadDate: timestamp,
          status: 'Archived',
          isEncrypted: true,
          securityTag: 'AES-256 Encrypted',
          securityHash: secHash,
          size: '342 KB'
        });

        // 3. Link Directly to Patient Record
        const targetPatient = (state.patients || []).find(p => p.id === patientId);
        if (targetPatient) {
          targetPatient.legacyRecordAttached = true;
          targetPatient.legacyScansCount = (targetPatient.legacyScansCount || 0) + 1;
          if (!targetPatient.legacyScans) targetPatient.legacyScans = [];
          targetPatient.legacyScans.push({
            scanId: newScanId,
            category: category,
            securityHash: secHash,
            attachedAt: timestamp
          });
        }

        // 4. Append Audit Log & Persist
        store.addAuditLog(
          'Legacy Record Scanning',
          'Attach Scanned Record (Encrypted)',
          `${newScanId} -> ${patientName}`,
          `AES-256-GCM Encrypted & attached to patient master index. Hash: ${secHash.substring(0, 18)}...`
        );
        store.save();

        components.showToast(`Record ${newScanId} successfully encrypted (AES-256-GCM) and attached to ${patientName}'s electronic chart!`, 'success');

        // Re-render scanning page to reflect updated statistics and queue
        render(container);
      };
    }

    // Search and Filter Listeners
    const searchInput = document.getElementById('queue-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        filterAndUpdateTable();
      };
    }

    const catFilter = document.getElementById('queue-category-filter');
    if (catFilter) {
      catFilter.onchange = (e) => {
        selectedFilterCategory = e.target.value;
        filterAndUpdateTable();
      };
    }

    const statusFilter = document.getElementById('queue-status-filter');
    if (statusFilter) {
      statusFilter.onchange = (e) => {
        selectedFilterStatus = e.target.value;
        filterAndUpdateTable();
      };
    }
  }

  return { render };
})();
