/**
 * MEDORA RECEPTION PORTAL — BUSINESS ACTIONS & MODALS MANAGER
 * Full interactive forms, validations, duplicate detection, checklists,
 * Ghana Card simulation, and official slip/PDF generators.
 */

window.MedoraActions = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  const UPLOAD_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;

  function escapeActionHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatUploadSize(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function validateUploadedDocFile(file) {
    if (!file) return { valid: false, error: 'No file selected.' };
    const maxBytes = 5 * 1024 * 1024; // 5 MB
    const allowedExts = ['jpg', 'jpeg', 'png', 'pdf'];
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    const name = file.name || '';
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    const mime = (file.type || '').toLowerCase();

    if (!allowedExts.includes(ext) && !allowedMimes.includes(mime)) {
      return {
        valid: false,
        error: `Unsupported file type ("${name}"). Please upload a JPG, JPEG, PNG, or PDF file.`
      };
    }
    if (file.size > maxBytes) {
      return {
        valid: false,
        error: `File "${name}" (${formatUploadSize(file.size)}) exceeds the 5 MB maximum size limit.`
      };
    }
    return { valid: true, error: '' };
  }

  function showSecondaryModal({ title, bodyHtml, footerHtml, sizeClass = 'modal-lg' }) {
    let overlay = document.getElementById('medora-secondary-modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'medora-secondary-modal-overlay';
      overlay.className = 'modal-overlay';
      overlay.style.zIndex = '1200';
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      <div class="modal-box ${sizeClass}">
        <div class="modal-header">
          <div class="modal-title">${title}</div>
          <button type="button" class="modal-close-btn" id="secondary-modal-close-btn" title="Close">
            ${icons.get('x')}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;

    overlay.classList.add('active');
    const closeBtn = document.getElementById('secondary-modal-close-btn');
    if (closeBtn) closeBtn.onclick = closeSecondaryModal;
    overlay.onclick = (e) => {
      if (e.target === overlay) closeSecondaryModal();
    };
  }

  function closeSecondaryModal() {
    const overlay = document.getElementById('medora-secondary-modal-overlay');
    if (overlay) overlay.classList.remove('active');
  }

  function openUploadedDocumentPreview(title, filesInput) {
    const files = Array.isArray(filesInput) ? filesInput.filter(Boolean) : (filesInput ? [filesInput] : []);
    if (!files.length) {
      components.showToast('No document file available to preview.', 'warning');
      return;
    }

    const pagesHtml = files.map((file, idx) => {
      const name = escapeActionHtml(file.name || `Document ${idx + 1}`);
      const sizeLabel = escapeActionHtml(file.sizeLabel || '');
      const isPdf = (file.type || '').toLowerCase().includes('pdf') || (file.name || '').toLowerCase().endsWith('.pdf');
      const hasData = !!file.dataUrl;

      let mediaHtml = '';
      if (!hasData) {
        mediaHtml = `
          <div class="reg-preview-fallback">
            ${icons.get('fileText')}
            <div><strong>${name}</strong></div>
            <div style="font-size:12px; color:var(--text-secondary);">File metadata stored on record. Re-upload to inspect binary preview.</div>
          </div>
        `;
      } else if (isPdf) {
        mediaHtml = `
          <div class="reg-pdf-preview-box">
            <iframe src="${file.dataUrl}" title="${name}" class="reg-pdf-iframe"></iframe>
            <div style="margin-top:8px; display:flex; justify-content:flex-end;">
              <a href="${file.dataUrl}" download="${name}" class="btn btn-secondary btn-sm">
                ${icons.get('download')} Download PDF Copy
              </a>
            </div>
          </div>
        `;
      } else {
        mediaHtml = `
          <div class="reg-img-preview-box">
            <img src="${file.dataUrl}" alt="${name}" class="reg-preview-img" />
          </div>
        `;
      }

      return `
        <div class="reg-preview-page">
          <div class="reg-preview-page-header">
            <span><strong>${files.length > 1 ? `Page ${idx + 1}: ` : ''}${name}</strong></span>
            ${sizeLabel ? `<span class="text-mono" style="font-size:11px; color:var(--text-secondary);">${sizeLabel}</span>` : ''}
          </div>
          ${mediaHtml}
        </div>
      `;
    }).join('');

    showSecondaryModal({
      title: escapeActionHtml(title),
      sizeClass: 'modal-lg',
      bodyHtml: `<div style="display:flex; flex-direction:column; gap:16px;">${pagesHtml}</div>`,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraActions.closeSecondaryModal()">Close Preview</button>`
    });
  }

  function getBlankOutpatientConsentFormHtml() {
    const questions = [
      'Has the purpose of the consultation been explained to you?',
      'Do you consent to routine medical consultation and examination?',
      'Do you consent to routine vital signs assessment?',
      'Have you provided relevant medical history and known allergy information?',
      'Have you been given an opportunity to ask questions?',
      'Have your questions been answered satisfactorily?',
      'Do you voluntarily agree to the consultation and routine assessment described above?'
    ];

    return `
      <div class="a4-consent-sheet" id="a4-blank-consent-sheet">
        <!-- Hospital Header -->
        <div class="a4-consent-header">
          <div class="a4-consent-brand">MEDORA</div>
          <div class="a4-consent-hospital">St. Jude Medical Center</div>
          <div class="a4-consent-title">General Outpatient Treatment &amp; Consultation Consent Form</div>
        </div>

        <!-- Patient Information -->
        <div class="a4-consent-section">
          <div class="a4-section-heading">1. Patient Information</div>
          <table class="a4-info-grid">
            <tr>
              <td class="a4-field-cell" colspan="2">
                <span class="a4-field-label">Patient Full Name:</span>
                <span class="a4-write-line"></span>
              </td>
            </tr>
            <tr>
              <td class="a4-field-cell">
                <span class="a4-field-label">Patient ID / MRN (if available):</span>
                <span class="a4-write-line"></span>
              </td>
              <td class="a4-field-cell">
                <span class="a4-field-label">Date:</span>
                <span class="a4-write-line"></span>
              </td>
            </tr>
            <tr>
              <td class="a4-field-cell">
                <span class="a4-field-label">Date of Birth:</span>
                <span class="a4-write-line"></span>
              </td>
              <td class="a4-field-cell">
                <span class="a4-field-label">Age:</span>
                <span class="a4-write-line a4-write-short"></span>
                <span class="a4-field-label" style="margin-left:14px;">Gender:</span>
                <span class="a4-write-line a4-write-short"></span>
              </td>
            </tr>
            <tr>
              <td class="a4-field-cell">
                <span class="a4-field-label">Contact Number:</span>
                <span class="a4-write-line"></span>
              </td>
              <td class="a4-field-cell">
                <span class="a4-field-label">Ghana Card Number:</span>
                <span class="a4-write-line"></span>
              </td>
            </tr>
          </table>
        </div>

        <!-- Consent Questions & Declarations -->
        <div class="a4-consent-section">
          <div class="a4-section-heading">2. Consent Questions &amp; Patient Declarations</div>
          <p class="a4-helper-text">Please tick (✓) <strong>Yes</strong> or <strong>No</strong> for each question below before signing.</p>
          <table class="a4-questions-table">
            <thead>
              <tr>
                <th style="width:6%;">#</th>
                <th style="width:74%;">Consent Question</th>
                <th style="width:10%; text-align:center;">Yes</th>
                <th style="width:10%; text-align:center;">No</th>
              </tr>
            </thead>
            <tbody>
              ${questions.map((q, idx) => `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td>${q}</td>
                  <td style="text-align:center;"><span class="a4-checkbox"></span></td>
                  <td style="text-align:center;"><span class="a4-checkbox"></span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="a4-notes-box">
            <div class="a4-field-label" style="margin-bottom:6px;">Patient Notes / Allergies / Clarifications (Optional):</div>
            <div class="a4-blank-write-row"></div>
            <div class="a4-blank-write-row"></div>
          </div>

          <div class="a4-declaration-box">
            <strong>Voluntary Consent Declaration:</strong> I confirm that I voluntarily provide my informed consent for the general outpatient medical consultation, physical examination, and routine vital signs assessment described above at St. Jude Medical Center. I understand that I may ask questions or withdraw consent at any time. <strong>Separate, specific written consent must be obtained for surgical, invasive, anesthetic, or other procedures requiring additional authorization.</strong>
          </div>
        </div>

        <!-- Physical Signature Section -->
        <div class="a4-consent-section">
          <div class="a4-section-heading">3. Physical Signatures &amp; Witness Confirmation</div>
          <table class="a4-sig-table">
            <tr>
              <td style="width:38%;">
                <div class="a4-sig-label">Patient Name</div>
                <div class="a4-sig-line"></div>
              </td>
              <td style="width:38%;">
                <div class="a4-sig-label">Patient Signature</div>
                <div class="a4-sig-line"></div>
              </td>
              <td style="width:24%;">
                <div class="a4-sig-label">Date &amp; Time</div>
                <div class="a4-sig-line"></div>
              </td>
            </tr>
            <tr>
              <td>
                <div class="a4-sig-label">Parent / Legal Guardian Name (if applicable)</div>
                <div class="a4-sig-line"></div>
              </td>
              <td>
                <div class="a4-sig-label">Relationship to Patient</div>
                <div class="a4-sig-line"></div>
              </td>
              <td>
                <div class="a4-sig-label">Parent / Legal Guardian Signature</div>
                <div class="a4-sig-line"></div>
              </td>
            </tr>
            <tr>
              <td>
                <div class="a4-sig-label">Receptionist / Witness Name</div>
                <div class="a4-sig-line"></div>
              </td>
              <td colspan="2">
                <div class="a4-sig-label">Receptionist / Witness Signature</div>
                <div class="a4-sig-line"></div>
              </td>
            </tr>
          </table>
        </div>

        <div class="a4-consent-footer">
          MEDORA Healthcare Platform · St. Jude Medical Center · Demonstration consent template — requires formal hospital clinical governance approval before live clinical use.
        </div>
      </div>
    `;
  }

  function printBlankOutpatientConsentForm() {
    const formHtml = getBlankOutpatientConsentFormHtml();
    const printWin = window.open('', '_blank', 'width=850,height=1050');
    if (!printWin) {
      components.showToast('Pop-up blocked. Please allow pop-ups to print only the consent form.', 'warning');
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>St. Jude Medical Center — General Outpatient Consent Form</title>
        <style>
          @page { size: A4; margin: 12mm; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Inter', Arial, Helvetica, sans-serif; color: #000000; background: #FFFFFF; font-size: 11pt; line-height: 1.4; }
          .a4-consent-sheet { width: 100%; max-width: 190mm; margin: 0 auto; color: #000000; background: #FFFFFF; }
          .a4-consent-header { text-align: center; border-bottom: 2px solid #000000; padding-bottom: 10px; margin-bottom: 14px; }
          .a4-consent-brand { font-size: 11pt; font-weight: 700; letter-spacing: 2px; }
          .a4-consent-hospital { font-size: 15pt; font-weight: 700; margin-top: 2px; }
          .a4-consent-title { font-size: 12pt; font-weight: 600; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.4px; }
          .a4-consent-section { margin-bottom: 14px; }
          .a4-section-heading { font-size: 10.5pt; font-weight: 700; text-transform: uppercase; border-bottom: 1px solid #000000; padding-bottom: 3px; margin-bottom: 8px; }
          .a4-info-grid { width: 100%; border-collapse: collapse; }
          .a4-field-cell { padding: 7px 6px 7px 0; vertical-align: bottom; font-size: 10pt; width: 50%; }
          .a4-field-label { font-weight: 600; font-size: 9.5pt; white-space: nowrap; }
          .a4-write-line { display: inline-block; border-bottom: 1px solid #000000; min-width: 140px; width: 62%; height: 14px; margin-left: 6px; vertical-align: bottom; }
          .a4-write-short { min-width: 55px; width: 22%; }
          .a4-helper-text { font-size: 9.5pt; margin-bottom: 6px; }
          .a4-questions-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 9.8pt; }
          .a4-questions-table th, .a4-questions-table td { border: 1px solid #000000; padding: 6px 8px; text-align: left; }
          .a4-questions-table th { background: #F2F2F2; font-weight: 700; font-size: 9.5pt; }
          .a4-checkbox { display: inline-block; width: 13px; height: 13px; border: 1.5px solid #000000; vertical-align: middle; }
          .a4-notes-box { border: 1px solid #000000; padding: 8px 10px; margin-bottom: 10px; }
          .a4-blank-write-row { border-bottom: 1px dotted #333333; height: 20px; margin-top: 4px; }
          .a4-declaration-box { border: 1px solid #000000; background: #FAFAFA; padding: 8px 10px; font-size: 9.3pt; line-height: 1.45; }
          .a4-sig-table { width: 100%; border-collapse: collapse; }
          .a4-sig-table td { padding: 10px 10px 8px 0; vertical-align: bottom; }
          .a4-sig-label { font-size: 9pt; font-weight: 600; margin-bottom: 18px; }
          .a4-sig-line { border-bottom: 1px solid #000000; width: 100%; height: 1px; }
          .a4-consent-footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #666666; font-size: 8.5pt; text-align: center; color: #333333; }
        </style>
      </head>
      <body>
        ${formHtml}
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 150);
          };
        </script>
      </body>
      </html>
    `);
    printWin.document.close();
  }

  function downloadBlankOutpatientConsentPDF() {
    // Pure JavaScript A4 PDF 1.4 generator (595 x 842 pt) — zero external dependencies
    function pdfEscape(text) {
      return String(text || '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    }

    const cmds = [];
    const text = (x, y, str, size = 10, bold = false) => {
      cmds.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${pdfEscape(str)}) Tj ET`);
    };
    const line = (x1, y1, x2, y2, width = 0.7) => {
      cmds.push(`${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
    };
    const rect = (x, y, w, h, width = 0.7) => {
      cmds.push(`${width} w ${x} ${y} ${w} ${h} re S`);
    };

    // Header
    text(268, 804, 'MEDORA', 11, true);
    text(218, 786, 'St. Jude Medical Center', 15, true);
    text(132, 768, 'GENERAL OUTPATIENT TREATMENT & CONSULTATION CONSENT FORM', 10.5, true);
    line(42, 758, 553, 758, 1.4);

    // Section 1: Patient Information
    text(42, 738, '1. PATIENT INFORMATION', 10, true);
    line(42, 733, 553, 733, 0.8);

    text(42, 712, 'Patient Full Name:', 9.5, true);
    line(134, 710, 553, 710);

    text(42, 688, 'Patient ID / MRN (if available):', 9.5, true);
    line(185, 686, 360, 686);
    text(372, 688, 'Date:', 9.5, true);
    line(402, 686, 553, 686);

    text(42, 664, 'Date of Birth:', 9.5, true);
    line(110, 662, 260, 662);
    text(274, 664, 'Age:', 9.5, true);
    line(300, 662, 375, 662);
    text(390, 664, 'Gender:', 9.5, true);
    line(432, 662, 553, 662);

    text(42, 640, 'Contact Number:', 9.5, true);
    line(125, 638, 295, 638);
    text(310, 640, 'Ghana Card Number:', 9.5, true);
    line(412, 638, 553, 638);

    // Section 2: Consent Questions & Declarations
    text(42, 610, '2. CONSENT QUESTIONS & DECLARATIONS', 10, true);
    line(42, 605, 553, 605, 0.8);
    text(42, 590, 'Please tick Yes or No for each question below:', 9, false);

    // Table Header
    rect(42, 566, 511, 18, 0.8);
    text(48, 572, '#', 9, true);
    text(72, 572, 'Consent Question', 9, true);
    text(470, 572, 'Yes', 9, true);
    text(516, 572, 'No', 9, true);

    const questions = [
      '1. Has the purpose of the consultation been explained to you?',
      '2. Do you consent to routine medical consultation and examination?',
      '3. Do you consent to routine vital signs assessment?',
      '4. Have you provided relevant medical history and known allergy information?',
      '5. Have you been given an opportunity to ask questions?',
      '6. Have your questions been answered satisfactorily?',
      '7. Do you voluntarily agree to the consultation and routine assessment above?'
    ];

    let rowY = 542;
    questions.forEach((q, idx) => {
      rect(42, rowY, 511, 24, 0.6);
      text(48, rowY + 8, String(idx + 1), 9, false);
      text(72, rowY + 8, q.slice(3), 9, false);
      rect(473, rowY + 6, 11, 11, 0.8);
      rect(517, rowY + 6, 11, 11, 0.8);
      rowY -= 24;
    });

    // Blank Notes Area
    rect(42, 344, 511, 46, 0.6);
    text(48, 376, 'Additional Patient Notes / Allergies / Clarifications (Optional):', 8.5, true);
    line(48, 362, 545, 362, 0.4);
    line(48, 350, 545, 350, 0.4);

    // Declaration Box
    rect(42, 280, 511, 56, 0.8);
    text(48, 322, 'VOLUNTARY CONSENT DECLARATION:', 9, true);
    text(48, 309, 'I confirm that I voluntarily provide consent for the general outpatient consultation and routine assessment', 8.8, false);
    text(48, 297, 'described above at St. Jude Medical Center. Separate written consent must be obtained for any invasive,', 8.8, false);
    text(48, 286, 'surgical, anesthetic, or specialized procedures requiring additional authorization.', 8.8, false);

    // Section 3: Physical Signatures
    text(42, 256, '3. PHYSICAL SIGNATURES & WITNESS CONFIRMATION', 10, true);
    line(42, 251, 553, 251, 0.8);

    text(42, 232, 'Patient Name:', 9, true);
    line(42, 210, 220, 210);
    text(238, 232, 'Patient Signature:', 9, true);
    line(238, 210, 415, 210);
    text(432, 232, 'Date & Time:', 9, true);
    line(432, 210, 553, 210);

    text(42, 186, 'Parent / Legal Guardian Name (if applicable):', 9, true);
    line(42, 164, 220, 164);
    text(238, 186, 'Relationship to Patient:', 9, true);
    line(238, 164, 385, 164);
    text(402, 186, 'Guardian Signature:', 9, true);
    line(402, 164, 553, 164);

    text(42, 138, 'Receptionist / Witness Name:', 9, true);
    line(42, 116, 260, 116);
    text(282, 138, 'Receptionist / Witness Signature:', 9, true);
    line(282, 116, 553, 116);

    // Footer
    line(42, 72, 553, 72, 0.5);
    text(62, 58, 'MEDORA Reception Portal - St. Jude Medical Center (Demonstration Template - Requires Hospital Approval)', 8, false);

    const streamContent = cmds.join('\n');
    const objects = [
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj\n',
      `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj\n`,
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
      '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach(obj => {
      offsets.push(pdf.length);
      pdf += obj;
    });
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'MEDORA_General_Outpatient_Consent_Form_Blank.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    components.showToast('Blank General Outpatient Consent Form PDF downloaded.', 'success');
  }

  function openBlankOutpatientConsentPreview() {
    showSecondaryModal({
      title: 'Blank General Outpatient Treatment & Consultation Consent Form',
      sizeClass: 'modal-xl',
      bodyHtml: `
        <div class="a4-preview-wrapper">
          ${getBlankOutpatientConsentFormHtml()}
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraActions.closeSecondaryModal()">Close</button>
        <button type="button" class="btn btn-secondary" onclick="MedoraActions.downloadBlankOutpatientConsentPDF()">
          ${icons.get('download')} Download Blank PDF
        </button>
        <button type="button" class="btn btn-primary" onclick="MedoraActions.printBlankOutpatientConsentForm()">
          ${icons.get('printer')} Print Form
        </button>
      `
    });
  }

  function openPatientProfile(patientIdentifier, fallbackName = '') {
    const store = window.MedoraStore;
    const allPatients = (store && store.getState && store.getState().patients) ? store.getState().patients : [];
    let resolved = null;

    if (patientIdentifier) {
      const key = String(patientIdentifier).trim().toLowerCase();
      resolved = allPatients.find(p =>
        (p.id && p.id.toLowerCase() === key) ||
        (p.mrn && p.mrn.toLowerCase() === key) ||
        (p.name && p.name.toLowerCase() === key)
      );
    }
    if (!resolved && fallbackName) {
      const nameKey = String(fallbackName).trim().toLowerCase();
      resolved = allPatients.find(p => p.name && p.name.toLowerCase() === nameKey);
    }

    const currentHash = window.location.hash || '#dashboard';
    if (!currentHash.startsWith('#patient-profile')) {
      window._medoraPatientReturnHash = currentHash;
    }

    const targetParam = resolved
      ? encodeURIComponent(resolved.id)
      : encodeURIComponent(patientIdentifier || fallbackName || '');
    window.location.hash = `#patient-profile?id=${targetParam}`;
  }

  // --- 1. PATIENT REGISTRATION MODAL ---
  function openRegisterPatientModal() {
    const store = window.MedoraStore;
    const activeFac = store.getActiveFacility();
    const tempSuffix = Math.floor(10000 + Math.random() * 90000);
    const tempMrn = 'MRN-' + tempSuffix;
    const tempHealthId = 'MID-GH-' + Math.floor(100000 + Math.random() * 900000);

    const bodyHtml = `
      <form id="modal-patient-reg-form">
        <!-- System Generated Permanent Identifiers Display -->
        <div style="background:#F5F5F5; padding:10px 14px; border-radius:var(--border-radius); border:1px solid #DDDDDD; display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
          <div>
            <span style="font-size:11px; text-transform:uppercase; color:#666666; font-weight:600;">System Generated Identifiers (St. Jude Medical Center)</span>
            <div style="display:flex; gap:12px; margin-top:2px; align-items:center;">
              <span style="font-weight:700; font-size:13px; font-family:monospace; color:#111111;">MRN: <span id="reg-preview-mrn">${tempMrn}</span></span>
              <span style="color:#CCCCCC;">|</span>
              <span style="font-weight:700; font-size:13px; font-family:monospace; color:#111111;">Health ID: <span id="reg-preview-healthid">${tempHealthId}</span></span>
            </div>
          </div>
          <span class="badge badge-success" style="font-size:10.5px;">Dual Identifiers Auto-Allocated</span>
        </div>

        <!-- Real-time Duplicate Patient Detection Warning Banner -->
        <div id="reg-duplicate-banner" style="display:none; background:#FFF; border:2px solid #111111; padding:12px 14px; border-radius:4px; margin-bottom:14px;">
          <div style="display:flex; align-items:center; gap:8px; font-weight:700; color:#111111; font-size:13px; margin-bottom:4px;">
            ${icons.get('alertTriangle')}
            <span>POTENTIAL DUPLICATE RECORD DETECTED</span>
          </div>
          <div id="reg-duplicate-details" style="font-size:12px; color:#333333; margin-bottom:10px; line-height:1.4;"></div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-dup-view-profile">View Existing Profile</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-dup-use-existing">Use Existing Patient</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-dup-review-compare">Review Potential Duplicate</button>
          </div>
        </div>

        <!-- Section 1: Registration Category -->
        <div style="background:#F5F5F5; padding:12px 14px; border-radius:var(--border-radius); border:1px solid var(--border-color); margin-bottom:16px;">
          <div style="font-weight:600; font-size:12.5px; margin-bottom:8px;">Registration Category</div>
          <div style="display:flex; flex-wrap:wrap; gap:16px; font-size:12.5px;">
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="regType" value="Standard" checked /> Standard Patient
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="regType" value="No Phone" /> No Phone
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="regType" value="Anonymous" /> Emergency Rapid Triage
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="regType" value="Care Program" /> Care Program Intake
            </label>
          </div>
        </div>

        <!-- Section 1B: Care Program Details (Conditional) -->
        <div id="reg-care-program-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border-radius:var(--border-radius); border:1px solid #DDDDDD; margin-bottom:16px;">
          <div class="registration-section-header" style="margin-top:0;">
            ${icons.get('appointments')} Care Program Enrollment Details
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Select Care Program <span class="required">*</span></label>
              <select class="form-control" id="reg-care-program-select">
                <option value="Maternal & Child Health">Maternal & Child Health Care (MCH)</option>
                <option value="Hypertension & Diabetes">Hypertension & Diabetes Management</option>
                <option value="Wellness & Preventive Care">Wellness & Preventive Care Program</option>
                <option value="Oncology Supportive Care">Oncology Supportive Care</option>
                <option value="Sickle Cell Comprehensive Care">Sickle Cell Comprehensive Care</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Program Benefit Tier</label>
              <select class="form-control" id="reg-care-tier">
                <option value="Tier 1 - Standard Subsidy">Tier 1 — Standard Subsidy (Consultations covered)</option>
                <option value="Tier 2 - Comprehensive">Tier 2 — Comprehensive (Full Labs & Consults)</option>
                <option value="Tier 3 - VIP Healthcare">Tier 3 — VIP Healthcare (All inclusive)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Program Physician</label>
              <select class="form-control" id="reg-care-physician">
                <option value="Dr. Michael Owusu">Dr. Michael Owusu (Cardiology / Internal Medicine)</option>
                <option value="Dr. Abena Mensah">Dr. Abena Mensah (Pediatrics & Maternal)</option>
                <option value="Dr. Kwame Antwi">Dr. Kwame Antwi (Family Medicine)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Enrollment Note / Referral Reason</label>
              <input type="text" class="form-control" id="reg-care-note" placeholder="e.g. Enrolled for regular hypertension tracking" />
            </div>
          </div>
        </div>

        <!-- Section 2: Personal Information -->
        <div class="registration-section-header">
          ${icons.get('user')} 1. Personal & Contact Information
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">First Name <span class="required" id="reg-first-name-req">*</span></label>
            <input type="text" class="form-control" id="reg-first-name" placeholder="e.g. Kwame" required />
          </div>

          <div class="form-group">
            <label class="form-label">Last Name <span class="required" id="reg-last-name-req">*</span></label>
            <input type="text" class="form-control" id="reg-last-name" placeholder="e.g. Mensah" required />
          </div>

          <div class="form-group">
            <label class="form-label">Date of Birth <span class="required">*</span></label>
            <input type="date" class="form-control" id="reg-dob" value="1988-06-15" required />
          </div>

          <div class="form-group">
            <label class="form-label">Gender <span class="required">*</span></label>
            <select class="form-control" id="reg-gender">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other / Non-binary</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" id="reg-phone-label">Mobile Phone Number <span class="required" id="reg-phone-req">*</span></label>
            <input type="text" class="form-control" id="reg-phone" placeholder="+1 (312) 555-0199 or +233 24 555 0199" required />
          </div>

          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" class="form-control" id="reg-email" placeholder="patient@example.com" />
          </div>

          <div class="form-group" style="grid-column:1 / -1;">
            <label class="form-label">Residential Address</label>
            <input type="text" class="form-control" id="reg-address" placeholder="Residential house address / street name" />
          </div>

          <div class="form-group">
            <label class="form-label">Blood Group (Admin Authorized)</label>
            <select class="form-control" id="reg-blood-group">
              <option value="O+">O Positive (O+)</option>
              <option value="O-">O Negative (O-)</option>
              <option value="A+">A Positive (A+)</option>
              <option value="A-">A Negative (A-)</option>
              <option value="B+">B Positive (B+)</option>
              <option value="B-">B Negative (B-)</option>
              <option value="AB+">AB Positive (AB+)</option>
              <option value="AB-">AB Negative (AB-)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Patient Photograph</label>
            <div style="display:flex; align-items:center; gap:10px;">
              <input type="file" class="form-control" id="reg-photo-file" accept="image/*" style="flex:1;" />
              <div id="reg-photo-preview" style="width:36px; height:36px; border-radius:4px; border:1px solid var(--border-color); background:#EEEEEE; display:flex; align-items:center; justify-content:center; overflow:hidden; font-size:10px; color:#888888;">Photo</div>
            </div>
            <div class="form-hint">Processed in monochrome wireframe compliance.</div>
          </div>
        </div>

        <!-- Section 3: Identity & Ghana Card Verification -->
        <div class="registration-section-header">
          ${icons.get('identity')} 2. Identity Verification & Ghana Card Integration
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">National ID / Ghana Card Number</label>
            <input type="text" class="form-control" id="reg-ghana-card" placeholder="e.g. GHA-719284019-2" />
            <div class="form-hint">National Identity Register checksum lookup protocol.</div>
          </div>

          <div class="form-group" style="display:flex; flex-direction:column; justify-content:center;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;">
              <input type="checkbox" id="reg-verify-ghana-check" checked />
              <span>Simulate Live Ghana Card Biometric Verification</span>
            </label>
            <div class="form-hint">Verifies biometric card checksum on registration.</div>
          </div>
        </div>

        <!-- Upload Ghana Card / Identity Document -->
        <div class="reg-upload-panel" id="reg-ghana-upload-panel">
          <div class="reg-upload-panel-header">
            <div>
              <label class="form-label" style="margin-bottom:2px;">Upload Ghana Card / Identity Document</label>
              <div class="form-hint" style="margin-top:0;">
                Upload scanned Ghana Card, photograph, or identity document (Front &amp; Back supported · JPG, JPEG, PNG, PDF · max 5 MB). Uploading does not automatically verify identity.
              </div>
            </div>
          </div>

          <div class="reg-upload-dual-grid">
            <!-- Front Side -->
            <div class="reg-upload-slot" id="reg-ghana-front-slot">
              <div class="reg-upload-slot-top">
                <span class="reg-upload-slot-title">Ghana Card — Front Side</span>
                <span class="badge badge-neutral" id="reg-ghana-front-badge">Not Uploaded</span>
              </div>
              <input type="file" id="reg-ghana-front-input" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" style="display:none;" />
              <div class="reg-upload-slot-body" id="reg-ghana-front-display">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-ghana-front">
                  ${UPLOAD_ICON_SVG} Upload File
                </button>
                <span class="reg-upload-placeholder">Scanned front card, photo, or full PDF</span>
              </div>
              <div class="reg-upload-error" id="reg-ghana-front-error" style="display:none;"></div>
            </div>

            <!-- Back Side -->
            <div class="reg-upload-slot" id="reg-ghana-back-slot">
              <div class="reg-upload-slot-top">
                <span class="reg-upload-slot-title">Ghana Card — Back Side <span style="font-weight:400; color:var(--text-muted);">(Optional)</span></span>
                <span class="badge badge-neutral" id="reg-ghana-back-badge">Not Uploaded</span>
              </div>
              <input type="file" id="reg-ghana-back-input" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" style="display:none;" />
              <div class="reg-upload-slot-body" id="reg-ghana-back-display">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-ghana-back">
                  ${UPLOAD_ICON_SVG} Upload File
                </button>
                <span class="reg-upload-placeholder">Reverse side of Ghana Card</span>
              </div>
              <div class="reg-upload-error" id="reg-ghana-back-error" style="display:none;"></div>
            </div>
          </div>
        </div>

        <!-- Section 4: Emergency Contact -->
        <div class="registration-section-header">
          ${icons.get('phone')} 3. Emergency Contact Information
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Emergency Contact Name <span class="required" id="reg-emer-name-req">*</span></label>
            <input type="text" class="form-control" id="reg-emer-name" placeholder="Full name of emergency contact" required />
          </div>

          <div class="form-group">
            <label class="form-label">Relationship <span class="required" id="reg-emer-rel-req">*</span></label>
            <input type="text" class="form-control" id="reg-emer-rel" placeholder="e.g. Spouse / Mother / Brother" required />
          </div>

          <div class="form-group">
            <label class="form-label">Emergency Contact Phone <span class="required" id="reg-emer-phone-req">*</span></label>
            <input type="text" class="form-control" id="reg-emer-phone" placeholder="Emergency contact phone number" required />
          </div>
        </div>

        <!-- Separate Guardian Management Section (Conditional) -->
        <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:4px; padding:12px 14px; margin: 14px 0;">
          <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;">
            <input type="checkbox" id="reg-has-guardian-toggle" />
            <span>Patient is a minor (&lt;18y) or requires a designated legal guardian</span>
          </label>
          <div id="reg-guardian-fields" style="display:none; margin-top:12px;" class="form-grid">
            <div class="form-group">
              <label class="form-label">Designated Guardian Name</label>
              <input type="text" class="form-control" id="reg-guardian-name" placeholder="Legal guardian / caregiver name" />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Relationship</label>
              <input type="text" class="form-control" id="reg-guardian-rel" placeholder="e.g. Parent / Legal Custodian" />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Contact Phone</label>
              <input type="text" class="form-control" id="reg-guardian-phone" placeholder="Guardian phone number" />
            </div>
          </div>
        </div>

        <!-- Section 5: Insurance & Billing Coverage -->
        <div class="registration-section-header">
          ${icons.get('fileText')} 4. Insurance & Billing Coverage
        </div>
        <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:4px; padding:12px 14px; margin-bottom:14px;">
          <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600; margin-bottom:0;">
            <input type="checkbox" id="reg-self-pay-toggle" checked />
            <span>Self-Pay / Direct Deposit (No Insurance Billing Required)</span>
          </label>

          <div id="reg-insurance-fields" style="display:none; margin-top:14px;" class="form-grid">
            <div class="form-group">
              <label class="form-label">Insurance Provider</label>
              <select class="form-control" id="reg-ins-provider">
                <option value="National Health Insurance (NHIS)">National Health Insurance (NHIS)</option>
                <option value="MedCare Gold">MedCare Gold Private</option>
                <option value="Premier Health Ghana">Premier Health Ghana</option>
                <option value="Private Health Blue">Private Health Blue</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Policy / Membership Number</label>
              <input type="text" class="form-control" id="reg-ins-policy" placeholder="e.g. POL-908214" />
            </div>

            <div class="form-group">
              <label class="form-label">Coverage Tier</label>
              <select class="form-control" id="reg-ins-tier">
                <option value="Comprehensive Outpatient">Comprehensive Outpatient</option>
                <option value="Standard Inpatient & Consult">Standard Inpatient & Consult</option>
                <option value="Basic Care Only">Basic Care Only</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Insurance Expiry Date</label>
              <input type="date" class="form-control" id="reg-ins-expiry" value="2027-12-31" />
            </div>
          </div>
        </div>

        <!-- Section 6: Consent Documentation -->
        <div class="registration-section-header">
          ${icons.get('check')} 5. Treatment Consent Documentation
        </div>
        <div class="reg-consent-panel">
          <!-- Step A: View / Print Blank Consent Form -->
          <div class="reg-consent-top-row">
            <div>
              <div style="font-size:12.5px; font-weight:600; color:var(--text-primary);">General Outpatient Treatment &amp; Consultation Consent</div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                Print the blank form for manual completion &amp; physical patient signature, then scan or photograph and upload below.
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-view-blank-consent-form">
              ${icons.get('fileText')} View Blank Consent Form
            </button>
          </div>

          <!-- Step B: Upload Completed & Signed Consent Form -->
          <div class="reg-consent-upload-box">
            <div class="reg-upload-slot-top">
              <label class="form-label" style="margin-bottom:0;">Upload Completed &amp; Signed Consent Form</label>
              <span class="badge badge-warning" id="reg-consent-status-badge">Pending Consent</span>
            </div>
            <div class="form-hint" style="margin-top:2px; margin-bottom:10px;">
              Supports PDF, JPG, JPEG and PNG (max 5 MB per file). Select multiple files or add additional pages if the signed form spans more than one page.
            </div>
            <input type="file" id="reg-signed-consent-input" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple style="display:none;" />
            <div id="reg-signed-consent-display" class="reg-upload-slot-body">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-signed-consent">
                ${UPLOAD_ICON_SVG} Upload File
              </button>
              <span class="reg-upload-placeholder">No signed consent document uploaded yet</span>
            </div>
            <div class="reg-upload-error" id="reg-signed-consent-error" style="display:none;"></div>
          </div>

          <!-- Step C: Manual Consent Confirmation Checkbox (Unchecked by default; enabled only after upload) -->
          <div class="reg-consent-confirm-box" id="reg-consent-confirm-box">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;" id="reg-consent-checkbox-label">
              <input type="checkbox" id="reg-consent-signed" disabled />
              <span>Signed General Outpatient Treatment Consent Received &amp; Archived</span>
            </label>
            <div id="reg-consent-confirm-hint" style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">
              Upload and review the physically signed consent document above before confirming. If not yet provided, registration records consent as Pending.
            </div>
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-submit-patient-reg">
        ${icons.get('check')} Verify & Complete Registration
      </button>
    `;

    components.showModal({
      title: 'New Patient Intake & Master Registration',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-xl'
    });

    // Dynamic Category Handling
    const regTypeRadios = document.querySelectorAll('input[name="regType"]');
    const careFields = document.getElementById('reg-care-program-fields');
    regTypeRadios.forEach(radio => {
      radio.onchange = () => {
        const selected = document.querySelector('input[name="regType"]:checked').value;
        const phoneInput = document.getElementById('reg-phone');
        const phoneReq = document.getElementById('reg-phone-req');
        const emerName = document.getElementById('reg-emer-name');
        const emerRel = document.getElementById('reg-emer-rel');
        const emerPhone = document.getElementById('reg-emer-phone');
        const firstName = document.getElementById('reg-first-name');
        const lastName = document.getElementById('reg-last-name');

        if (careFields) {
          careFields.style.display = selected === 'Care Program' ? 'block' : 'none';
        }

        if (selected === 'No Phone') {
          phoneInput.required = false;
          phoneInput.value = '';
          phoneInput.placeholder = 'No Phone / Contact via Guardian/Relative';
          if (phoneReq) phoneReq.style.display = 'none';
          emerName.required = true;
          emerRel.required = true;
          emerPhone.required = true;
        } else if (selected === 'Anonymous') {
          if (!firstName.value || firstName.value === 'Kwame') firstName.value = 'Anonymous';
          if (!lastName.value || lastName.value === 'Mensah') lastName.value = 'Triage ' + Math.floor(100 + Math.random() * 900);
          phoneInput.required = false;
          phoneInput.value = '';
          phoneInput.placeholder = 'Anonymous / Not Provided';
          if (phoneReq) phoneReq.style.display = 'none';
          emerName.required = false;
          emerRel.required = false;
          emerPhone.required = false;
          emerName.value = 'Emergency Triage Desk';
          emerRel.value = 'Facility Proxy';
          emerPhone.value = 'Internal Desk';
        } else {
          phoneInput.required = true;
          phoneInput.placeholder = '+1 (312) 555-0199 or +233 24 555 0199';
          if (phoneReq) phoneReq.style.display = 'inline';
          emerName.required = true;
          emerRel.required = true;
          emerPhone.required = true;
        }
      };
    });

    // Self-pay toggle
    const selfPayToggle = document.getElementById('reg-self-pay-toggle');
    const insFields = document.getElementById('reg-insurance-fields');
    if (selfPayToggle && insFields) {
      selfPayToggle.onchange = () => {
        insFields.style.display = selfPayToggle.checked ? 'none' : 'grid';
      };
    }

    // Guardian toggle
    const guardianToggle = document.getElementById('reg-has-guardian-toggle');
    const guardianFields = document.getElementById('reg-guardian-fields');
    if (guardianToggle && guardianFields) {
      guardianToggle.onchange = () => {
        guardianFields.style.display = guardianToggle.checked ? 'grid' : 'none';
      };
    }

    // Real-time duplicate patient detection
    let currentMatchedDuplicate = null;
    function checkRealtimeDuplicate() {
      const regTypeRadio = document.querySelector('input[name="regType"]:checked');
      const regType = regTypeRadio ? regTypeRadio.value : 'Standard';
      if (regType === 'Anonymous') {
        hideDuplicateBanner();
        return;
      }

      const fName = (document.getElementById('reg-first-name') ? document.getElementById('reg-first-name').value : '').trim();
      const lName = (document.getElementById('reg-last-name') ? document.getElementById('reg-last-name').value : '').trim();
      const fullName = `${fName} ${lName}`.trim();
      const dob = document.getElementById('reg-dob') ? document.getElementById('reg-dob').value : '';
      const phone = document.getElementById('reg-phone') ? document.getElementById('reg-phone').value.trim() : '';
      const card = document.getElementById('reg-ghana-card') ? document.getElementById('reg-ghana-card').value.trim() : '';
      const email = document.getElementById('reg-email') ? document.getElementById('reg-email').value.trim() : '';

      if (!fullName && !phone && !card) {
        hideDuplicateBanner();
        return;
      }

      const matches = store.checkDuplicatePatient({
        name: fullName,
        dob,
        phone,
        ghanaCardId: card,
        email
      });

      if (matches.length > 0) {
        showDuplicateBanner(matches[0]);
      } else {
        hideDuplicateBanner();
      }
    }

    function showDuplicateBanner(dup) {
      currentMatchedDuplicate = dup;
      const banner = document.getElementById('reg-duplicate-banner');
      const details = document.getElementById('reg-duplicate-details');
      if (banner && details) {
        details.innerHTML = `
          <strong>Matched Record:</strong> ${dup.name} (MRN: <strong>${dup.mrn}</strong>, Health ID: <strong>${dup.healthId}</strong>) • Phone: ${dup.phone} • DOB: ${dup.dob}<br/>
          <span style="font-weight:600; color:#111111;">Match Criteria:</span> ${dup.matchReason}
        `;
        banner.style.display = 'block';

        // Wire 3 buttons
        const btnView = document.getElementById('btn-dup-view-profile');
        const btnUse = document.getElementById('btn-dup-use-existing');
        const btnCompare = document.getElementById('btn-dup-review-compare');

        if (btnView) {
          btnView.onclick = () => {
            components.closeModal();
            location.hash = `#patient-profile?id=${dup.id}`;
          };
        }
        if (btnUse) {
          btnUse.onclick = () => {
            components.closeModal();
            window.MedoraActions.openBookForPatient(dup.id);
            components.showToast(`Selected existing patient ${dup.name} (${dup.mrn}) for appointment booking.`, 'info');
          };
        }
        if (btnCompare) {
          btnCompare.onclick = () => {
            const fName = (document.getElementById('reg-first-name') ? document.getElementById('reg-first-name').value : '').trim();
            const lName = (document.getElementById('reg-last-name') ? document.getElementById('reg-last-name').value : '').trim();
            openDuplicateComparisonModal(null, {
              newPatient: {
                name: `${fName} ${lName}`.trim() || 'New Applicant',
                dob: document.getElementById('reg-dob').value,
                phone: document.getElementById('reg-phone').value,
                ghanaCard: document.getElementById('reg-ghana-card').value,
                gender: document.getElementById('reg-gender').value,
                address: document.getElementById('reg-address').value
              },
              existingPatient: dup
            });
          };
        }
      }
    }

    function hideDuplicateBanner() {
      currentMatchedDuplicate = null;
      const banner = document.getElementById('reg-duplicate-banner');
      if (banner) banner.style.display = 'none';
    }

    // Attach input listeners for duplicate detection
    ['reg-first-name', 'reg-last-name', 'reg-dob', 'reg-phone', 'reg-ghana-card', 'reg-email'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', checkRealtimeDuplicate);
        el.addEventListener('change', checkRealtimeDuplicate);
      }
    });

    // Photo Preview
    const photoInput = document.getElementById('reg-photo-file');
    if (photoInput) {
      photoInput.onchange = (e) => {
        if (e.target.files && e.target.files[0]) {
          const reader = new FileReader();
          reader.onload = (evt) => {
            const preview = document.getElementById('reg-photo-preview');
            if (preview) {
              preview.innerHTML = `<img src="${evt.target.result}" style="width:100%; height:100%; object-fit:cover; filter:grayscale(100%);" />`;
            }
          };
          reader.readAsDataURL(e.target.files[0]);
        }
      };
    }

    // --- Section 2: Ghana Card / Identity Document Upload (Front & Back) ---
    const ghanaCardDocsState = { front: null, back: null };

    function renderGhanaCardSlot(side) {
      const displayEl = document.getElementById(`reg-ghana-${side}-display`);
      const badgeEl = document.getElementById(`reg-ghana-${side}-badge`);
      const errorEl = document.getElementById(`reg-ghana-${side}-error`);
      const inputEl = document.getElementById(`reg-ghana-${side}-input`);
      const doc = ghanaCardDocsState[side];
      if (!displayEl || !badgeEl) return;

      if (!doc) {
        badgeEl.className = 'badge badge-neutral';
        badgeEl.textContent = 'Not Uploaded';
        displayEl.innerHTML = `
          <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-ghana-${side}">
            ${UPLOAD_ICON_SVG} Upload File
          </button>
          <span class="reg-upload-placeholder">${side === 'front' ? 'Scanned front card, photo, or full PDF' : 'Reverse side of Ghana Card'}</span>
        `;
        const upBtn = document.getElementById(`btn-upload-ghana-${side}`);
        if (upBtn && inputEl) {
          upBtn.onclick = () => {
            inputEl.value = '';
            inputEl.click();
          };
        }
      } else {
        badgeEl.className = 'badge badge-mint';
        badgeEl.textContent = 'Uploaded';
        displayEl.innerHTML = `
          <div class="reg-uploaded-file-row">
            <div class="reg-uploaded-file-info">
              ${icons.get('fileText')}
              <span class="reg-uploaded-filename" title="${escapeActionHtml(doc.name)}">${escapeActionHtml(doc.name)}</span>
              <span class="reg-uploaded-filesize">${escapeActionHtml(doc.sizeLabel)}</span>
            </div>
            <div class="reg-uploaded-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-view-ghana-${side}">View</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-replace-ghana-${side}">Replace</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-remove-ghana-${side}">Remove</button>
            </div>
          </div>
        `;
        const viewBtn = document.getElementById(`btn-view-ghana-${side}`);
        const replaceBtn = document.getElementById(`btn-replace-ghana-${side}`);
        const removeBtn = document.getElementById(`btn-remove-ghana-${side}`);

        if (viewBtn) {
          viewBtn.onclick = () => openUploadedDocumentPreview(
            `Ghana Card / Identity Document (${side === 'front' ? 'Front Side' : 'Back Side'})`,
            doc
          );
        }
        if (replaceBtn && inputEl) {
          replaceBtn.onclick = () => {
            inputEl.value = '';
            inputEl.click();
          };
        }
        if (removeBtn) {
          removeBtn.onclick = () => {
            ghanaCardDocsState[side] = null;
            if (errorEl) errorEl.style.display = 'none';
            renderGhanaCardSlot(side);
            components.showToast(`Ghana Card (${side}) document removed.`, 'info');
          };
        }
      }
    }

    ['front', 'back'].forEach(side => {
      const inputEl = document.getElementById(`reg-ghana-${side}-input`);
      const errorEl = document.getElementById(`reg-ghana-${side}-error`);
      renderGhanaCardSlot(side);

      if (inputEl) {
        inputEl.onchange = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const validation = validateUploadedDocFile(file);
          if (!validation.valid) {
            if (errorEl) {
              errorEl.textContent = validation.error;
              errorEl.style.display = 'block';
            }
            components.showToast(validation.error, 'warning');
            return;
          }
          if (errorEl) errorEl.style.display = 'none';

          const reader = new FileReader();
          reader.onload = (evt) => {
            ghanaCardDocsState[side] = {
              name: file.name,
              type: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
              size: file.size,
              sizeLabel: formatUploadSize(file.size),
              side: side === 'front' ? 'Front' : 'Back',
              dataUrl: evt.target.result,
              uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            renderGhanaCardSlot(side);
            components.showToast(`Ghana Card (${side}) uploaded: ${file.name}`, 'success');
          };
          reader.readAsDataURL(file);
        };
      }
    });

    // --- Section 5: Treatment Consent Documentation (View Blank, Upload Signed, Confirm) ---
    const signedConsentDocsState = [];
    let consentUploadMode = 'replace'; // 'replace' | 'append'

    const btnBlankConsent = document.getElementById('btn-view-blank-consent-form');
    if (btnBlankConsent) {
      btnBlankConsent.onclick = () => openBlankOutpatientConsentPreview();
    }

    function updateConsentConfirmationState() {
      const checkbox = document.getElementById('reg-consent-signed');
      const badgeEl = document.getElementById('reg-consent-status-badge');
      const hintEl = document.getElementById('reg-consent-confirm-hint');
      const labelEl = document.getElementById('reg-consent-checkbox-label');
      const hasFiles = signedConsentDocsState.length > 0;

      if (checkbox) {
        if (!hasFiles) {
          checkbox.checked = false;
          checkbox.disabled = true;
        } else {
          checkbox.disabled = false;
        }
      }

      if (labelEl) {
        labelEl.style.opacity = hasFiles ? '1' : '0.65';
        labelEl.style.cursor = hasFiles ? 'pointer' : 'not-allowed';
      }

      if (badgeEl) {
        if (!hasFiles) {
          badgeEl.className = 'badge badge-warning';
          badgeEl.textContent = 'Pending Consent';
        } else if (checkbox && checkbox.checked) {
          badgeEl.className = 'badge badge-success';
          badgeEl.textContent = 'Signed Consent Received & Archived';
        } else {
          badgeEl.className = 'badge badge-neutral';
          badgeEl.textContent = 'Document Uploaded — Awaiting Confirmation';
        }
      }

      if (hintEl) {
        if (!hasFiles) {
          hintEl.textContent = 'Upload and review the physically signed consent document above before confirming. If not yet provided, registration records consent as Pending.';
        } else if (checkbox && checkbox.checked) {
          hintEl.textContent = 'Signed General Outpatient Treatment Consent has been uploaded, reviewed, and confirmed for archiving against this patient record.';
        } else {
          hintEl.textContent = 'Document uploaded. Click "View Document" to verify signatures, then check the box above to confirm valid consent.';
        }
      }
    }

    function renderSignedConsentSection() {
      const displayEl = document.getElementById('reg-signed-consent-display');
      const inputEl = document.getElementById('reg-signed-consent-input');
      const errorEl = document.getElementById('reg-signed-consent-error');
      if (!displayEl) return;

      if (signedConsentDocsState.length === 0) {
        displayEl.innerHTML = `
          <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-signed-consent">
            ${UPLOAD_ICON_SVG} Upload File
          </button>
          <span class="reg-upload-placeholder">No signed consent document uploaded yet</span>
        `;
        const uploadBtn = document.getElementById('btn-upload-signed-consent');
        if (uploadBtn && inputEl) {
          uploadBtn.onclick = () => {
            consentUploadMode = 'replace';
            inputEl.value = '';
            inputEl.click();
          };
        }
      } else {
        const pageSummary = signedConsentDocsState.length === 1
          ? signedConsentDocsState[0].name
          : `${signedConsentDocsState[0].name} (+${signedConsentDocsState.length - 1} more ${signedConsentDocsState.length - 1 === 1 ? 'page' : 'pages'})`;

        displayEl.innerHTML = `
          <div class="reg-uploaded-file-row" style="width:100%;">
            <div class="reg-uploaded-file-info">
              ${icons.get('fileText')}
              <div>
                <div class="reg-uploaded-filename" title="${escapeActionHtml(signedConsentDocsState.map(f => f.name).join(', '))}">
                  ${escapeActionHtml(pageSummary)}
                </div>
                <div style="font-size:11px; color:var(--text-secondary);">
                  ${signedConsentDocsState.length} ${signedConsentDocsState.length === 1 ? 'file / page' : 'files / pages'} uploaded · Ready for receptionist review
                </div>
              </div>
            </div>
            <div class="reg-uploaded-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-view-signed-consent">View Document</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-add-consent-page">+ Add Page</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-replace-signed-consent">Replace Document</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-remove-signed-consent">Remove Document</button>
            </div>
          </div>
        `;

        const viewBtn = document.getElementById('btn-view-signed-consent');
        const addBtn = document.getElementById('btn-add-consent-page');
        const replaceBtn = document.getElementById('btn-replace-signed-consent');
        const removeBtn = document.getElementById('btn-remove-signed-consent');

        if (viewBtn) {
          viewBtn.onclick = () => openUploadedDocumentPreview(
            'Completed & Signed General Outpatient Consent Form',
            signedConsentDocsState
          );
        }
        if (addBtn && inputEl) {
          addBtn.onclick = () => {
            consentUploadMode = 'append';
            inputEl.value = '';
            inputEl.click();
          };
        }
        if (replaceBtn && inputEl) {
          replaceBtn.onclick = () => {
            consentUploadMode = 'replace';
            inputEl.value = '';
            inputEl.click();
          };
        }
        if (removeBtn) {
          removeBtn.onclick = () => {
            signedConsentDocsState.length = 0;
            if (errorEl) errorEl.style.display = 'none';
            renderSignedConsentSection();
            updateConsentConfirmationState();
            components.showToast('Signed consent document removed. Consent status reset to Pending Consent.', 'info');
          };
        }
      }

      updateConsentConfirmationState();
    }

    const signedConsentInput = document.getElementById('reg-signed-consent-input');
    const signedConsentError = document.getElementById('reg-signed-consent-error');
    const consentCheckbox = document.getElementById('reg-consent-signed');

    if (consentCheckbox) {
      consentCheckbox.onchange = () => {
        if (consentCheckbox.checked && signedConsentDocsState.length === 0) {
          consentCheckbox.checked = false;
          components.showToast('Please upload and review the signed consent document before confirming.', 'warning');
        }
        updateConsentConfirmationState();
      };
    }

    if (signedConsentInput) {
      signedConsentInput.onchange = (e) => {
        const selectedFiles = Array.from(e.target.files || []);
        if (!selectedFiles.length) return;

        for (const file of selectedFiles) {
          const validation = validateUploadedDocFile(file);
          if (!validation.valid) {
            if (signedConsentError) {
              signedConsentError.textContent = validation.error;
              signedConsentError.style.display = 'block';
            }
            components.showToast(validation.error, 'warning');
            return;
          }
        }
        if (signedConsentError) signedConsentError.style.display = 'none';

        if (consentUploadMode === 'replace') {
          signedConsentDocsState.length = 0;
          // Replacing resets manual confirmation so receptionist must review the new file
          if (consentCheckbox) consentCheckbox.checked = false;
        }

        let loadedCount = 0;
        selectedFiles.forEach(file => {
          const reader = new FileReader();
          reader.onload = (evt) => {
            signedConsentDocsState.push({
              name: file.name,
              type: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
              size: file.size,
              sizeLabel: formatUploadSize(file.size),
              dataUrl: evt.target.result,
              uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
            loadedCount++;
            if (loadedCount === selectedFiles.length) {
              renderSignedConsentSection();
              components.showToast(
                `${selectedFiles.length} signed consent ${selectedFiles.length === 1 ? 'file' : 'files'} uploaded. Please review and confirm.`,
                'success'
              );
            }
          };
          reader.readAsDataURL(file);
        });
      };
    }

    renderSignedConsentSection();

    // Submit handler
    document.getElementById('btn-submit-patient-reg').onclick = () => {
      const form = document.getElementById('modal-patient-reg-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const firstName = document.getElementById('reg-first-name').value.trim();
      const lastName = document.getElementById('reg-last-name').value.trim();
      const fullName = `${firstName} ${lastName}`.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const ghanaCard = document.getElementById('reg-ghana-card').value.trim();
      const verifyGhanaCard = document.getElementById('reg-verify-ghana-check') ? document.getElementById('reg-verify-ghana-check').checked : false;
      const dob = document.getElementById('reg-dob').value;
      const regTypeRadio = document.querySelector('input[name="regType"]:checked');
      const regType = regTypeRadio ? regTypeRadio.value : 'Standard';

      // Duplicate Check Algorithm (skip if Anonymous)
      if (regType !== 'Anonymous' && currentMatchedDuplicate) {
        components.closeModal();
        openDuplicateComparisonModal(null, {
          newPatient: {
            name: fullName,
            dob,
            phone,
            ghanaCard,
            gender: document.getElementById('reg-gender').value,
            address: document.getElementById('reg-address').value
          },
          existingPatient: currentMatchedDuplicate
        });
        return;
      }

      // Safe creation
      const facilityId = 'st-jude';
      const guardianToggleChecked = document.getElementById('reg-has-guardian-toggle') ? document.getElementById('reg-has-guardian-toggle').checked : false;
      const guardianName = guardianToggleChecked && document.getElementById('reg-guardian-name') ? document.getElementById('reg-guardian-name').value.trim() : '';
      const guardianRel = guardianToggleChecked && document.getElementById('reg-guardian-rel') ? document.getElementById('reg-guardian-rel').value.trim() : '';
      const guardianPhone = guardianToggleChecked && document.getElementById('reg-guardian-phone') ? document.getElementById('reg-guardian-phone').value.trim() : '';

      const isSelfPay = document.getElementById('reg-self-pay-toggle') ? document.getElementById('reg-self-pay-toggle').checked : true;
      const insuranceProvider = isSelfPay ? 'Self-Pay / Direct Deposit' : (document.getElementById('reg-ins-provider') ? document.getElementById('reg-ins-provider').value : 'Self-Pay');
      const policyNumber = isSelfPay ? 'N/A' : (document.getElementById('reg-ins-policy') ? document.getElementById('reg-ins-policy').value : '');
      const insuranceExpiry = isSelfPay ? 'N/A' : (document.getElementById('reg-ins-expiry') ? document.getElementById('reg-ins-expiry').value : '');

      const isCareProg = regType === 'Care Program';
      const careProgramName = isCareProg && document.getElementById('reg-care-program-select') ? document.getElementById('reg-care-program-select').value : null;

      const consentConfirmed = !!(
        signedConsentDocsState.length > 0 &&
        document.getElementById('reg-consent-signed') &&
        document.getElementById('reg-consent-signed').checked
      );

      const newPatient = store.registerPatient({
        firstName,
        lastName,
        dob,
        gender: document.getElementById('reg-gender').value,
        phone: (regType === 'No Phone' && !phone) ? 'No Phone Provided' : phone,
        email: document.getElementById('reg-email').value,
        address: document.getElementById('reg-address').value,
        bloodGroup: document.getElementById('reg-blood-group').value,
        ghanaCardId: ghanaCard,
        verifyGhanaCard,
        ghanaCardDocuments: {
          front: ghanaCardDocsState.front ? { ...ghanaCardDocsState.front } : null,
          back: ghanaCardDocsState.back ? { ...ghanaCardDocsState.back } : null
        },
        signedConsentDocuments: signedConsentDocsState.map(f => ({ ...f })),
        emergencyContactName: document.getElementById('reg-emer-name').value,
        emergencyRelationship: document.getElementById('reg-emer-rel').value,
        emergencyPhone: document.getElementById('reg-emer-phone').value,
        guardianName,
        guardianRelationship: guardianRel,
        guardianPhone,
        facilityId,
        insuranceProvider,
        policyNumber,
        insuranceExpiry,
        consentSigned: consentConfirmed,
        regType,
        careProgramEnrolled: isCareProg,
        careProgramName
      });

      // If enrolled in care program, also create care program record
      if (isCareProg && careProgramName) {
        if (!store.getState().carePrograms) store.getState().carePrograms = [];
        store.getState().carePrograms.unshift({
          id: 'CP-' + Math.floor(1000 + Math.random() * 9000),
          patientId: newPatient.id,
          patientName: newPatient.name,
          mrn: newPatient.mrn,
          programName: careProgramName,
          tier: document.getElementById('reg-care-tier') ? document.getElementById('reg-care-tier').value : 'Tier 1 - Standard Subsidy',
          assignedDoctor: document.getElementById('reg-care-physician') ? document.getElementById('reg-care-physician').value : 'Dr. Michael Owusu',
          enrolledDate: new Date().toISOString().split('T')[0],
          status: 'Active',
          facilityId: 'st-jude'
        });
        store.save();
      }

      components.closeModal();
      components.showToast(`Patient ${newPatient.name} successfully registered with MRN: ${newPatient.mrn}!`, 'success');

      // Refresh view to display new patient in table and dashboard statistics immediately
      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }

      // Trigger automatic printable slip preview
      setTimeout(() => {
        printRegistrationSlip(newPatient.id);
      }, 350);
    };
  }

  // --- 1B. CONVERT ANONYMOUS PATIENT TO FULL PATIENT ---
  function openConvertAnonymousModal(patientId = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const targetPatient = patientId 
      ? patients.find(p => p.id === patientId)
      : (patients.find(p => p.regType === 'Anonymous') || patients[0]);

    if (!targetPatient) {
      components.showToast('No patient record found to convert.', 'warning');
      return;
    }

    components.showModal({
      title: 'Convert Anonymous Patient to Full Patient Registration',
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:10px 14px; margin-bottom:14px; font-size:12.5px;">
          <div>Converting: <strong>${targetPatient.name}</strong> • Current MRN: <span class="text-mono"><strong>${targetPatient.mrn}</strong></span></div>
          <div style="color:var(--text-secondary); font-size:11.5px; margin-top:2px;">
            Upgrade this temporary/anonymous identity to a permanent MEDORA health record with verified demographic details.
          </div>
        </div>

        <form id="modal-convert-anon-form">
          <div class="form-grid">
            <div class="form-group" style="grid-column: 1 / -1;">
              <label class="form-label">Full Legal Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="anon-conv-name" placeholder="First Name and Surname" required />
            </div>

            <div class="form-group">
              <label class="form-label">Date of Birth <span class="required">*</span></label>
              <input type="date" class="form-control" id="anon-conv-dob" value="1990-01-01" required />
            </div>

            <div class="form-group">
              <label class="form-label">Gender <span class="required">*</span></label>
              <select class="form-control" id="anon-conv-gender">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Official Contact Phone <span class="required">*</span></label>
              <input type="tel" class="form-control" id="anon-conv-phone" placeholder="+1 (555) 000-0000" required />
            </div>

            <div class="form-group">
              <label class="form-label">National ID / Ghana Card / SSN <span class="required">*</span></label>
              <input type="text" class="form-control" id="anon-conv-natid" placeholder="GHA-000000000-0" required />
            </div>

            <div class="form-group" style="grid-column: 1 / -1;">
              <label class="form-label">Residential Address</label>
              <input type="text" class="form-control" id="anon-conv-address" placeholder="Residential street, city, region" />
            </div>

            <div class="form-group">
              <label class="form-label">Emergency Contact Name</label>
              <input type="text" class="form-control" id="anon-conv-emer-name" placeholder="Contact person name" />
            </div>

            <div class="form-group">
              <label class="form-label">Emergency Contact Phone</label>
              <input type="tel" class="form-control" id="anon-conv-emer-phone" placeholder="Emergency phone" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-convert-anon">
          ${icons.get('check')} Complete Conversion
        </button>
      `
    });

    document.getElementById('btn-confirm-convert-anon').onclick = () => {
      const name = document.getElementById('anon-conv-name').value.trim();
      const phone = document.getElementById('anon-conv-phone').value.trim();
      const dob = document.getElementById('anon-conv-dob').value;
      const gender = document.getElementById('anon-conv-gender').value;
      const natId = document.getElementById('anon-conv-natid').value.trim();
      const address = document.getElementById('anon-conv-address').value.trim();
      const emerName = document.getElementById('anon-conv-emer-name').value.trim();
      const emerPhone = document.getElementById('anon-conv-emer-phone').value.trim();

      if (!name || !phone || !natId) {
        components.showToast('Please provide patient name, contact phone and National ID.', 'error');
        return;
      }

      const birthYear = new Date(dob).getFullYear();
      const age = new Date().getFullYear() - birthYear;

      targetPatient.name = name;
      targetPatient.phone = phone;
      targetPatient.dob = dob;
      targetPatient.age = age > 0 ? age : targetPatient.age;
      targetPatient.gender = gender;
      targetPatient.regType = 'Standard';
      targetPatient.identityStatus = 'Verified';
      targetPatient.ghanaCardId = natId;
      if (address) targetPatient.address = address;
      if (emerName) targetPatient.emergencyContact = emerName;
      if (emerPhone) targetPatient.emergencyPhone = emerPhone;

      const idRecords = store.getState().identityRecords || [];
      const idRec = idRecords.find(r => r.patientId === targetPatient.id);
      if (idRec) {
        idRec.patientName = name;
        idRec.verificationStatus = 'Verified';
        idRec.idType = 'National ID Card';
        idRec.idNumber = natId;
        idRec.verifiedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
      }

      store.saveState();
      store.addAuditLog('Patient Identity', 'Convert Anonymous Patient', `${targetPatient.mrn} -> ${name}`, 'Upgraded to full standard registration with verified National ID');
      components.closeModal();
      components.showToast(`Anonymous record upgraded! ${name} is now fully registered.`, 'success');

      window.MedoraRouter.navigate();
    };
  }

  // --- 2. DUPLICATE COMPARISON MODAL ---
  function openDuplicateComparisonModal(dupAlertId, directPairData = null) {
    const store = window.MedoraStore;
    let patientA, patientB, alertTitle = 'Possible Duplicate Record Match (98%)';

    if (directPairData) {
      patientA = directPairData.newPatient;
      patientB = directPairData.existingPatient;
    } else {
      // Find from duplicateRecords or identityRecords
      const dupAlert = (store.getState().duplicateRecords || []).find(d => d.id === dupAlertId) ||
                       (store.getState().identityRecords || []).find(i => i.id === dupAlertId);
      if (dupAlert && dupAlert.patientA && dupAlert.patientB) {
        patientA = dupAlert.patientA;
        patientB = dupAlert.patientB;
        alertTitle = `${dupAlert.conflictingParameters || dupAlert.notes} (${dupAlert.matchMetric || dupAlert.riskScore || '96% Match'})`;
      } else if (dupAlert) {
        patientA = store.getState().patients.find(p => p.id === dupAlert.patientId) || store.getState().patients[0];
        patientB = store.getState().patients[1] || store.getState().patients[0];
        alertTitle = `${dupAlert.notes || 'Demographic overlap detected'}`;
      } else {
        patientA = store.getState().patients[0];
        patientB = store.getState().patients[1] || store.getState().patients[0];
      }
    }

    const bodyHtml = `
      <div style="background:#E5E5E5; border:1px solid #BBBBBB; border-radius:var(--border-radius); padding:12px; margin-bottom:16px; font-size:12.5px; color:#111111; display:flex; align-items:center; gap:10px;">
        ${icons.get('alertTriangle')}
        <span><strong>PERMITTED DEMOGRAPHIC COMPARISON:</strong> Clinical data and diagnostic records are strictly segregated. Reception staff may only compare permitted administrative demographics before logging a merge request for Clinical Records Supervisor sign-off.</span>
      </div>

      <div class="duplicate-comparison-grid">
        <!-- Record A -->
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px;">
          <div class="duplicate-col-title" style="color:var(--text-primary); font-weight:700; margin-bottom:12px; font-size:13px; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
            Record A (Candidate / Flagged Intake)
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Full Name:</span>
            <span class="duplicate-diff-val" style="font-weight:600;">${patientA.name}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Medical Record Number (MRN):</span>
            <span class="duplicate-diff-val text-mono" style="font-weight:600;">${patientA.mrn || 'MRN-NEW'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">MEDORA Health ID:</span>
            <span class="duplicate-diff-val text-mono" style="font-weight:600; color:#303030;">${patientA.healthId || 'MID-GH-829410'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Date of Birth:</span>
            <span class="duplicate-diff-val" style="font-weight:600;">${patientA.dob || '1985-04-12'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Gender:</span>
            <span class="duplicate-diff-val">${patientA.gender || 'Male'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Phone Number:</span>
            <span class="duplicate-diff-val" style="color:#111111; font-weight:700;">${patientA.phone || '+1 (312) 555-0143'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">National ID / Ghana Card:</span>
            <span class="duplicate-diff-val" style="color:#111111; font-weight:700;">${patientA.ghanaCard || patientA.ghanaCardId || 'GHA-718294012-3'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Residential Address:</span>
            <span class="duplicate-diff-val">${patientA.address || '14 Ridge Road, Cantonments, Accra'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Emergency Contact:</span>
            <span class="duplicate-diff-val">${patientA.emergencyContact ? (patientA.emergencyContact.name || patientA.emergencyContact) : 'Family Member'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Registration Date:</span>
            <span class="duplicate-diff-val">${patientA.regDate || '2024-03-15'}</span>
          </div>
        </div>

        <!-- Record B -->
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px;">
          <div class="duplicate-col-title" style="color:#111111; font-weight:700; margin-bottom:12px; font-size:13px; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
            Record B (Primary Master Record in System)
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Full Name:</span>
            <span class="duplicate-diff-val" style="font-weight:600;">${patientB.name}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Medical Record Number (MRN):</span>
            <span class="duplicate-diff-val text-mono" style="font-weight:600;">${patientB.mrn || 'MRN-MASTER'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">MEDORA Health ID:</span>
            <span class="duplicate-diff-val text-mono" style="font-weight:600; color:#111111;">${patientB.healthId || 'MID-GH-829419'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Date of Birth:</span>
            <span class="duplicate-diff-val" style="font-weight:600;">${patientB.dob || '1985-04-12'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Gender:</span>
            <span class="duplicate-diff-val">${patientB.gender || 'Male'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Phone Number:</span>
            <span class="duplicate-diff-val" style="color:#111111; font-weight:700;">${patientB.phone}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">National ID / Ghana Card:</span>
            <span class="duplicate-diff-val" style="color:#111111; font-weight:700;">${patientB.ghanaCard || patientB.ghanaCardId || 'GHA-718294012-3'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Residential Address:</span>
            <span class="duplicate-diff-val">${patientB.address || '14 Ridge Rd, Cantonments, Accra'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #DDDDDD; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Emergency Contact:</span>
            <span class="duplicate-diff-val">${patientB.emergencyContact ? (patientB.emergencyContact.name || patientB.emergencyContact) : 'Family Member'}</span>
          </div>
          <div class="duplicate-diff-row" style="display:flex; justify-content:space-between; padding:6px 0; font-size:12px;">
            <span class="duplicate-diff-label" style="color:var(--text-secondary);">Registration Date:</span>
            <span class="duplicate-diff-val">${patientB.regDate || '2026-11-18'}</span>
          </div>
        </div>
      </div>

      <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-top:14px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
        ${icons.get('shieldCheck')}
        <span><strong>POLICY NOTICE:</strong> Reception staff cannot merge records automatically. Submitting this request sends an administrative merge packet to the Clinical Records Supervisor for formal sign-off.</span>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      <button class="btn btn-primary" id="btn-confirm-dup-merge">
        ${icons.get('identity')} Request Administrative Merge
      </button>
    `;

    components.showModal({
      title: 'Duplicate Patient Record Comparison (Permitted Demographics)',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-dup-merge').onclick = () => {
      components.closeModal();
      openRequestMergeModal(dupAlertId);
    };
  }

  // --- 3. BOOK APPOINTMENT MODAL ---
  function openBookAppointmentModal(prePatientId = null, preDocId = null, preSlot = null, preDate = null, preType = 'General Consultation') {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();
    const departments = store.getFacilityDepartments ? store.getFacilityDepartments() : [];
    const todayDate = preDate || new Date().toISOString().split('T')[0];

    const initialPatientId = prePatientId || (patients.length ? patients[0].id : null);
    const initialPatient = patients.find(p => p.id === initialPatientId) || patients[0];
    const hasConsent = initialPatient && (initialPatient.consentSigned || initialPatient.consentStatus === 'Verified');

    // Auto-suggest doctor for initial department
    const initialDept = doctors.length ? doctors[0].department : 'General Practice';
    const suggestedDoc = preDocId ? doctors.find(d => d.id === preDocId) : store.suggestAvailableDoctor(initialDept);

    const bodyHtml = `
      <form id="modal-book-appt-form">
        <!-- Patient Selector with MRN and Health ID -->
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="book-patient-select" required>
            ${patients.map(p => `
              <option value="${p.id}" ${initialPatientId === p.id ? 'selected' : ''}>
                ${p.name} (${p.mrn}) — Health ID: ${p.healthId || 'MID-PENDING'}
              </option>
            `).join('')}
          </select>
        </div>

        <!-- Real-time Consent Status Check -->
        <div id="book-consent-banner" style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:4px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span style="font-size:12px; font-weight:600; color:#111111;">Patient Service Consent:</span>
            <span id="book-consent-status-badge" class="badge ${hasConsent ? 'badge-success' : 'badge-warning'}" style="margin-left:6px;">
              ${hasConsent ? 'Valid Consent on File' : 'Missing Consent'}
            </span>
          </div>
          <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; margin:0;">
            <input type="checkbox" id="book-consent-checkbox" ${hasConsent ? 'checked' : ''} />
            <span>Consent Received for this Service</span>
          </label>
        </div>

        <!-- Consultation Type Selector -->
        <div class="form-group">
          <label class="form-label">Consultation Type <span class="required">*</span></label>
          <select class="form-control" id="book-type-select" required>
            <option value="General Consultation" ${preType.includes('General') ? 'selected' : ''}>General Consultation (Outpatient Clinic)</option>
            <option value="Teleconsultation" ${preType.includes('Teleconsultation') ? 'selected' : ''}>Teleconsultation Appointment (Virtual / Remote Video Call)</option>
            <option value="Care Program Appointment" ${preType.includes('Care Program') ? 'selected' : ''}>Care Program Appointment (Chronic Disease / Maternal)</option>
            <option value="Home Visit" ${preType.includes('Home') ? 'selected' : ''}>Home Visit (Outreach Clinical Care)</option>
            <option value="Follow-up Consultation" ${preType.includes('Follow-up') ? 'selected' : ''}>Follow-up Consultation (Review & Post-Op)</option>
          </select>
        </div>

        <div id="dynamic-tele-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;">
          <div style="font-weight:600; font-size:12.5px; margin-bottom:8px;">Teleconsultation Platform Details</div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Telehealth Channel</label>
              <select class="form-control" id="book-tele-channel">
                <option value="Medora Secure Live Video Link">Medora Secure Live Video Link</option>
                <option value="WhatsApp Clinical Video">WhatsApp Clinical Video Call</option>
                <option value="Telephone Voice Consultation">Telephone Voice Consultation</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Patient Contact For Video Link</label>
              <input type="text" class="form-control" id="book-tele-contact" value="${initialPatient ? (initialPatient.phone || initialPatient.email) : ''}" placeholder="Phone or email for video link" />
            </div>
          </div>
        </div>

        <!-- Dynamic Consultation Type Conditional Fields -->
        <div id="dynamic-care-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;">
          <div style="font-weight:600; font-size:12.5px; margin-bottom:8px;">Care Program Details</div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Care Program Name</label>
              <select class="form-control" id="book-care-program-name">
                <option value="Hypertension & Diabetes Management">Hypertension & Diabetes Management</option>
                <option value="Maternal & Child Health Care">Maternal & Child Health Care</option>
                <option value="Wellness & Preventive Care">Wellness & Preventive Care</option>
                <option value="Oncology Supportive Care">Oncology Supportive Care</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Review Milestone</label>
              <select class="form-control" id="book-care-milestone">
                <option value="Monthly Routine Vitals Review">Monthly Routine Vitals Review</option>
                <option value="Quarterly Medication Adjustment">Quarterly Medication Adjustment</option>
                <option value="Biannual Comprehensive Evaluation">Biannual Comprehensive Evaluation</option>
              </select>
            </div>
          </div>
        </div>

        <div id="dynamic-home-visit-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;">
          <div style="font-weight:600; font-size:12.5px; margin-bottom:8px;">Home Visit Logistics</div>
          <div class="form-grid">
            <div class="form-group" style="grid-column: 1 / -1;">
              <label class="form-label">Patient Home Address / Location Landmark <span class="required">*</span></label>
              <input type="text" class="form-control" id="book-home-address" value="${initialPatient ? initialPatient.address : ''}" placeholder="House number, street, nearby landmark" />
            </div>
            <div class="form-group">
              <label class="form-label">On-site Contact Person</label>
              <input type="text" class="form-control" id="book-home-contact-name" placeholder="e.g. Caregiver or Guardian Name" />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Phone</label>
              <input type="text" class="form-control" id="book-home-contact-phone" value="${initialPatient ? initialPatient.phone : ''}" placeholder="+233 24 555 0199" />
            </div>
          </div>
        </div>

        <div id="dynamic-followup-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;">
          <div style="font-weight:600; font-size:12.5px; margin-bottom:8px;">Follow-up Scheduling Context</div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Previous Consultation Reference</label>
              <input type="text" class="form-control" id="book-followup-ref" placeholder="e.g. Initial Cardiology Consult on 2026-11-10" />
            </div>
            <div class="form-group">
              <label class="form-label">Clinical Follow-up Interval</label>
              <select class="form-control" id="book-followup-interval">
                <option value="1 Week Post-Treatment">1 Week Post-Treatment</option>
                <option value="2 Weeks Post-Procedure">2 Weeks Post-Procedure</option>
                <option value="1 Month Routine Follow-up">1 Month Routine Follow-up</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Department and Doctor with Automatic Suggestion -->
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Department <span class="required">*</span></label>
            <select class="form-control" id="book-dept-select">
              <option value="All">All Departments</option>
              ${departments.map(d => `<option value="${d.name}">${d.name}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <label class="form-label" style="margin-bottom:2px;">Consulting Doctor <span class="required">*</span></label>
              <span id="book-suggested-doctor-badge" style="font-size:10.5px; color:#555555; font-weight:600;"></span>
            </div>
            <select class="form-control" id="book-doctor-select" required>
              ${doctors.map(d => `
                <option value="${d.id}" data-dept="${d.department}" ${(suggestedDoc && suggestedDoc.id === d.id) ? 'selected' : ''}>
                  ${d.name} (${d.department}) — ${d.availabilityStatus || 'Available'}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Appointment Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="book-date-input" value="${todayDate}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Available Time Slot <span class="required">*</span></label>
            <select class="form-control" id="book-slot-select" required>
              <option value="08:30 AM">08:30 AM</option>
              <option value="09:00 AM">09:00 AM</option>
              <option value="09:30 AM">09:30 AM</option>
              <option value="10:00 AM">10:00 AM</option>
              <option value="10:30 AM">10:30 AM</option>
              <option value="11:00 AM">11:00 AM</option>
              <option value="11:30 AM">11:30 AM</option>
              <option value="01:30 PM">01:30 PM</option>
              <option value="02:00 PM">02:00 PM</option>
              <option value="02:30 PM">02:30 PM</option>
              <option value="03:00 PM">03:00 PM</option>
              <option value="03:30 PM">03:30 PM</option>
            </select>
            <div id="slot-availability-hint" style="font-size:11px; color:#666666; margin-top:3px;">Select date and doctor to verify slot.</div>
          </div>

          <div class="form-group" style="grid-column: 1 / -1;">
            <label class="form-label">Reason for Consultation / Intake Notes <span class="required">*</span></label>
            <input type="text" class="form-control" id="book-reason-input" placeholder="e.g. Routine consultation, chronic hypertension check, post-reduction follow-up" required />
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-booking">
        ${icons.get('check')} Confirm & Book Slot
      </button>
    `;

    components.showModal({
      title: 'Book Consultation Appointment',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    // Update dynamic consultation type sections
    const typeSelect = document.getElementById('book-type-select');
    const teleDiv = document.getElementById('dynamic-tele-fields');
    const careDiv = document.getElementById('dynamic-care-fields');
    const homeDiv = document.getElementById('dynamic-home-visit-fields');
    const followDiv = document.getElementById('dynamic-followup-fields');

    function updateTypeFields() {
      const val = typeSelect.value;
      if (teleDiv) teleDiv.style.display = val === 'Teleconsultation' ? 'block' : 'none';
      if (careDiv) careDiv.style.display = val === 'Care Program Appointment' ? 'block' : 'none';
      if (homeDiv) homeDiv.style.display = val === 'Home Visit' ? 'block' : 'none';
      if (followDiv) followDiv.style.display = val === 'Follow-up Consultation' ? 'block' : 'none';
    }
    if (typeSelect) {
      typeSelect.onchange = updateTypeFields;
      updateTypeFields();
    }

    // Patient change: update consent status
    const patSelect = document.getElementById('book-patient-select');
    if (patSelect) {
      patSelect.onchange = () => {
        const p = patients.find(pt => pt.id === patSelect.value);
        if (p) {
          const hasC = p.consentSigned || p.consentStatus === 'Verified';
          const badge = document.getElementById('book-consent-status-badge');
          const cb = document.getElementById('book-consent-checkbox');
          if (badge) {
            badge.className = `badge ${hasC ? 'badge-success' : 'badge-warning'}`;
            badge.textContent = hasC ? 'Valid Consent on File' : 'Missing Consent';
          }
          if (cb) cb.checked = !!hasC;
          const homeAddr = document.getElementById('book-home-address');
          if (homeAddr && p.address) homeAddr.value = p.address;
        }
      };
    }

    // Department change: auto suggest doctor
    const deptSelect = document.getElementById('book-dept-select');
    const docSelect = document.getElementById('book-doctor-select');
    const docBadge = document.getElementById('book-suggested-doctor-badge');

    function updateDoctorSuggestion() {
      const dept = deptSelect ? deptSelect.value : 'All';
      const autoDoc = store.suggestAvailableDoctor(dept === 'All' ? '' : dept);
      if (autoDoc && docSelect) {
        docSelect.value = autoDoc.id;
        if (docBadge) {
          docBadge.textContent = `Suggested: ${autoDoc.name} (${autoDoc.availabilityStatus || 'Available'})`;
        }
      }
      updateSlotAvailability();
    }

    if (deptSelect) {
      deptSelect.onchange = updateDoctorSuggestion;
    }
    if (docSelect) {
      docSelect.onchange = () => {
        if (docBadge) docBadge.textContent = '';
        updateSlotAvailability();
      };
    }

    // Slot availability check to prevent double booking
    const dateInput = document.getElementById('book-date-input');
    const slotSelect = document.getElementById('book-slot-select');
    const slotHint = document.getElementById('slot-availability-hint');

    function updateSlotAvailability() {
      const dId = docSelect ? docSelect.value : null;
      const dateVal = dateInput ? dateInput.value : null;
      if (!dId || !dateVal) return;

      const appts = store.getFacilityAppointments();
      const bookedOnDate = appts.filter(a => a.doctorId === dId && a.date === dateVal && a.status !== 'Cancelled').map(a => a.time);
      const doc = doctors.find(d => d.id === dId);
      if (doc && doc.bookedSlots && dateVal === todayDate) {
        doc.bookedSlots.forEach(s => {
          if (!bookedOnDate.includes(s)) bookedOnDate.push(s);
        });
      }

      Array.from(slotSelect.options).forEach(opt => {
        const isBooked = bookedOnDate.includes(opt.value);
        if (isBooked) {
          opt.disabled = true;
          opt.text = `${opt.value} (Booked / Unavailable)`;
        } else {
          opt.disabled = false;
          opt.text = opt.value;
        }
      });

      if (slotSelect.selectedOptions[0] && slotSelect.selectedOptions[0].disabled) {
        const firstAvailable = Array.from(slotSelect.options).find(o => !o.disabled);
        if (firstAvailable) slotSelect.value = firstAvailable.value;
      }

      if (slotHint) {
        const availableCount = Array.from(slotSelect.options).filter(o => !o.disabled).length;
        slotHint.textContent = `${availableCount} slots available for ${doc ? doc.name : 'selected doctor'} on ${dateVal}.`;
      }
    }

    if (dateInput) dateInput.onchange = updateSlotAvailability;
    if (preSlot && slotSelect) slotSelect.value = preSlot;
    updateSlotAvailability();

    // Confirm booking
    document.getElementById('btn-confirm-booking').onclick = () => {
      const patientId = document.getElementById('book-patient-select').value;
      const doctorId = document.getElementById('book-doctor-select').value;
      const date = document.getElementById('book-date-input').value;
      const time = document.getElementById('book-slot-select').value;
      const type = document.getElementById('book-type-select').value;
      const reason = document.getElementById('book-reason-input').value.trim();
      const consentGiven = document.getElementById('book-consent-checkbox') ? document.getElementById('book-consent-checkbox').checked : false;

      if (!patientId || !doctorId || !date || !time) {
        components.showToast('Please fill all mandatory fields.', 'error');
        return;
      }

      let extraNotes = '';
      if (type === 'Teleconsultation') {
        const channel = document.getElementById('book-tele-channel') ? document.getElementById('book-tele-channel').value : 'Medora Live Video Link';
        const teleContact = document.getElementById('book-tele-contact') ? document.getElementById('book-tele-contact').value : '';
        extraNotes = `[Teleconsultation: ${channel} | Contact: ${teleContact}]`;
      } else if (type === 'Care Program Appointment') {
        const prog = document.getElementById('book-care-program-name') ? document.getElementById('book-care-program-name').value : '';
        const mile = document.getElementById('book-care-milestone') ? document.getElementById('book-care-milestone').value : '';
        extraNotes = `[${prog} — ${mile}]`;
      } else if (type === 'Home Visit') {
        const addr = document.getElementById('book-home-address') ? document.getElementById('book-home-address').value : '';
        const cName = document.getElementById('book-home-contact-name') ? document.getElementById('book-home-contact-name').value : '';
        const cPhone = document.getElementById('book-home-contact-phone') ? document.getElementById('book-home-contact-phone').value : '';
        extraNotes = `[Home Visit: ${addr} | Contact: ${cName} ${cPhone}]`;
      } else if (type === 'Follow-up Consultation') {
        const fRef = document.getElementById('book-followup-ref') ? document.getElementById('book-followup-ref').value : '';
        extraNotes = `[Follow-up Ref: ${fRef}]`;
      }

      try {
        const appt = store.bookAppointment({
          patientId,
          doctorId,
          date,
          time,
          type,
          notes: `${reason} ${extraNotes}`.trim(),
          consentSigned: consentGiven
        });

        // If consent was recorded, update patient record
        if (consentGiven) {
          store.updatePatient(patientId, { consentSigned: true, consentStatus: 'Verified' });
        }

        components.closeModal();
        components.showToast(`Appointment ${appt.id} confirmed for ${appt.patientName} at ${appt.time}!`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) {
          window.MedoraRouter.refresh();
        }
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  // --- APPOINTMENT DETAILS MODAL ---
  function openAppointmentDetailsModal(apptId) {
    const store = window.MedoraStore;
    const appt = store.getState().appointments.find(a => a.id === apptId);
    if (!appt) return;
    const patient = store.getState().patients.find(p => p.id === appt.patientId) || {};

    components.showModal({
      title: `Appointment Details — ${appt.id}`,
      bodyHtml: `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#F5F5F5; padding:12px 14px; border-radius:var(--border-radius); margin-bottom:14px; border:1px solid var(--border-color);">
          <div>
            <div style="font-size:16px; font-weight:700;">${appt.patientName}</div>
            <div class="text-mono" style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              MRN: ${appt.mrn || patient.mrn || 'N/A'} • Health ID: ${patient.healthId || 'N/A'} • Phone: ${patient.phone || 'N/A'}
            </div>
          </div>
          <span class="badge ${appt.status === 'Checked-in' || appt.status === 'Confirmed' ? 'badge-success' : (appt.status === 'Cancelled' ? 'badge-critical' : 'badge-neutral')}">
            ${appt.status}
          </span>
        </div>

        <div class="form-grid" style="font-size:13px; gap:12px; margin-bottom:14px;">
          <div>
            <span style="color:var(--text-secondary);">Consulting Doctor:</span>
            <div style="font-weight:600;">${appt.doctorName}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Department:</span>
            <div style="font-weight:600;">${appt.department}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Appointment Date:</span>
            <div style="font-weight:600;">${appt.date}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Time Slot:</span>
            <div style="font-weight:600;">${appt.time}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Consultation Type:</span>
            <div style="font-weight:600;">${appt.type}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Healthcare Facility:</span>
            <div style="font-weight:600;">${store.getActiveFacility().name}</div>
          </div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:10px 12px; margin-bottom:14px;">
          <div style="font-size:11.5px; font-weight:600; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">Intake / Administrative Notes</div>
          <div style="font-size:13px; color:var(--text-primary);">${appt.notes || 'Routine consultation booked per patient access protocols.'}</div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${appt.status !== 'Checked-in' && appt.status !== 'Completed Visit' ? `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openCheckinModal('${appt.id}');">
            Proceed to Check-in
          </button>
        ` : ''}
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraActions.openRescheduleModal('${appt.id}');">
          Reschedule
        </button>
      `,
      sizeClass: 'modal-md'
    });
  }

  // --- QUEUE DETAILS MODAL ---
  function openQueueDetailsModal(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token);
    if (!qItem) return;
    const patient = store.getState().patients.find(p => p.id === qItem.patientId) || {};

    components.showModal({
      title: `Queue Ticket Details — ${qItem.token}`,
      bodyHtml: `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#F5F5F5; padding:14px; border-radius:var(--border-radius); margin-bottom:14px; border:1px solid var(--border-color);">
          <div>
            <div style="font-size:18px; font-weight:800; letter-spacing:0.04em;">${qItem.token}</div>
            <div style="font-size:14px; font-weight:600; margin-top:2px;">${qItem.patientName}</div>
            <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">MRN: ${patient.mrn || 'MRN-RECORD'} • Health ID: ${patient.healthId || 'MID-GH-829410'}</div>
          </div>
          <div style="text-align:right;">
            <span class="badge ${qItem.priority === 'Emergency' ? 'badge-critical' : (qItem.priority === 'Priority' ? 'badge-warning' : 'badge-neutral')}">
              ${qItem.priority}
            </span>
            <div style="margin-top:6px;">
              <span class="badge ${qItem.status === 'Serving' ? 'badge-success' : 'badge-warning'}">
                ${qItem.status}
              </span>
            </div>
          </div>
        </div>

        <div class="form-grid" style="font-size:13px; gap:12px; margin-bottom:14px;">
          <div>
            <span style="color:var(--text-secondary);">Department:</span>
            <div style="font-weight:600;">${qItem.department}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Assigned Doctor:</span>
            <div style="font-weight:600;">${qItem.doctorName}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Arrival Time:</span>
            <div style="font-weight:600;">${qItem.arrivalTime}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Current Waiting Duration:</span>
            <div style="font-weight:600;">${qItem.waitingDuration}</div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraActions.printQueueSlip('${qItem.token}');">
          Print Slip
        </button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.callSpecificPatient('${qItem.token}');">
          Call Patient
        </button>
      `
    });
  }

  // --- QUEUE HISTORY DETAILS MODAL ---
  function openQueueHistoryDetailsModal(historyId) {
    const store = window.MedoraStore;
    const historyList = store.getFacilityQueueHistory ? store.getFacilityQueueHistory() : [];
    const item = historyList.find(h => h.id === historyId) || historyList[0];
    if (!item) return;

    components.showModal({
      title: `Visit Historical Record — ${item.token}`,
      bodyHtml: `
        <div style="background:#F5F5F5; padding:14px; border-radius:var(--border-radius); border:1px solid var(--border-color); margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:17px; font-weight:800;">${item.token} — ${item.patientName}</div>
            <div class="text-mono" style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              MRN: ${item.mrn} • Date: ${item.date} • Facility: ${store.getActiveFacility().name}
            </div>
          </div>
          <span class="badge badge-success">${item.status || item.finalStatus}</span>
        </div>

        <div class="form-grid" style="font-size:13px; gap:12px; margin-bottom:14px;">
          <div>
            <span style="color:var(--text-secondary);">Department:</span>
            <div style="font-weight:600;">${item.department}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Consulting Doctor:</span>
            <div style="font-weight:600;">${item.doctorName}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Arrival Time:</span>
            <div style="font-weight:600;">${item.arrivalTime}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Consultation Start:</span>
            <div style="font-weight:600;">${item.consultationTime}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Check-out Timestamp:</span>
            <div style="font-weight:600;">${item.checkoutTime}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Total Waiting Duration:</span>
            <div style="font-weight:600;">${item.waitingDuration}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Total Visit Duration:</span>
            <div style="font-weight:600;">${item.totalDuration}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Billing Clearance:</span>
            <div style="font-weight:600;">${item.billingStatus || 'Cleared (Verified)'}</div>
          </div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:10px 12px;">
          <div style="font-size:11.5px; font-weight:600; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">Final Clinical / Administrative Outcome</div>
          <div style="font-size:13px; color:var(--text-primary);">${item.finalStatus}</div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraComponents.showToast('Visit summary receipt generated.', 'success');">
          Print Summary
        </button>
      `
    });
  }

  // --- CARE PROGRAM DETAILS MODAL (REC-P1-027) ---
  function openCareProgramDetailsModal(programId) {
    const store = window.MedoraStore;
    const programs = store.getFacilityCarePrograms ? store.getFacilityCarePrograms() : (store.getState().carePrograms || []);
    const prog = programs.find(p => p.id === programId || p.programRef === programId || p.patientId === programId) || programs[0];
    if (!prog) return;

    const patient = (store.getState().patients || []).find(p => p.id === prog.patientId || p.mrn === prog.mrn) || {};
    const appts = (store.getFacilityAppointments ? store.getFacilityAppointments() : (store.getState().appointments || []))
      .filter(a => a.patientId === prog.patientId);
    const careAppts = appts.filter(a => a.type === 'Care Program Appointment' || (a.notes && a.notes.includes(prog.programName)) || a.status !== 'Cancelled');

    components.showModal({
      title: `Care Program Enrollment & Tracking — ${prog.id || 'CP-TRACK'}`,
      sizeClass: 'modal-lg',
      bodyHtml: `
        <div style="background:#F5F5F5; padding:14px; border-radius:var(--border-radius); border:1px solid var(--border-color); margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:16px; font-weight:700;">${prog.patientName}</div>
            <div style="font-size:13px; font-weight:600; color:var(--text-primary); margin-top:2px;">${prog.programName}</div>
            <div class="text-mono" style="font-size:11px; color:var(--text-secondary); margin-top:2px;">
              MRN: ${prog.mrn || patient.mrn || 'N/A'} • Health ID: ${patient.healthId || 'MID-GH-829410'} • Enrolled: ${prog.enrollmentDate || prog.enrolledDate || '2026-01-10'}
            </div>
          </div>
          <span class="badge badge-success"><span class="badge-dot"></span>${prog.status || 'Active Enrolled'}</span>
        </div>

        <div class="form-grid" style="font-size:13px; gap:12px; margin-bottom:14px;">
          <div>
            <span style="color:var(--text-secondary); font-size:11.5px; text-transform:uppercase; font-weight:600;">Care Coordinator:</span>
            <div style="font-weight:600; margin-top:2px;">${prog.coordinator || prog.assignedDoctor || 'Care Management Team'}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary); font-size:11.5px; text-transform:uppercase; font-weight:600;">Program Track Stage:</span>
            <div style="font-weight:600; margin-top:2px;">${prog.stage || 'Maintenance Protocol'}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary); font-size:11.5px; text-transform:uppercase; font-weight:600;">Next Scheduled Review:</span>
            <div style="font-weight:700; color:var(--text-primary); margin-top:2px;">${prog.nextReviewDate || 'Scheduled Today'}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary); font-size:11.5px; text-transform:uppercase; font-weight:600;">Healthcare Facility:</span>
            <div style="font-weight:600; margin-top:2px;">${store.getActiveFacility().name}</div>
          </div>
        </div>

        <!-- Tracked Care Program Appointments Section -->
        <div style="margin-top:14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12.5px; margin-bottom:8px; color:var(--text-primary); text-transform:uppercase; letter-spacing:0.5px;">
            Tracked Care Program Appointments (${careAppts.length})
          </div>
          ${careAppts.length ? `
            <div class="table-responsive" style="max-height:180px; overflow-y:auto; border:1px solid var(--border-color); border-radius:4px;">
              <table class="table" style="font-size:12px; margin-bottom:0;">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Doctor / Coordinator</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${careAppts.map(a => `
                    <tr>
                      <td><strong>${a.date}</strong> at ${a.time}</td>
                      <td>${a.doctorName}</td>
                      <td><span class="badge badge-neutral" style="font-size:10.5px;">${a.type}</span></td>
                      <td>
                        <span class="badge ${a.status === 'Checked-in' || a.status === 'Confirmed' ? 'badge-success' : (a.status === 'Cancelled' ? 'badge-critical' : 'badge-neutral')}">
                          ${a.status}
                        </span>
                      </td>
                      <td style="text-align:right;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); MedoraActions.openRescheduleModal('${a.id}')" title="Reschedule Appointment">
                          ${icons.get('clock')} Reschedule
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div style="background:#F9FAFB; border:1px dashed var(--border-color); border-radius:4px; padding:12px; text-align:center; font-size:12px; color:var(--text-secondary);">
              No active consultation appointments scheduled yet for this care program. Click below to schedule a review.
            </div>
          `}
        </div>

        <div style="background:#EEEEEE; padding:10px 12px; border-radius:var(--border-radius); font-size:12px; color:#555555;">
          <strong>Reception Administrative Note:</strong> Clinical endpoints and customized medication titration plans are restricted to the attending physician and care coordinator.
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraActions.printCareScheduleSlip('${prog.id}')">
          ${icons.get('printer')} Print Care Schedule
        </button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openBookAppointmentModal('${prog.patientId}', null, null, null, 'Care Program Appointment')">
          ${icons.get('plus')} Schedule Review Appointment
        </button>
      `
    });
  }

  // --- 4. RESCHEDULE MODAL ---
  function openRescheduleModal(apptId) {
    const store = window.MedoraStore;
    const appt = store.getState().appointments.find(a => a.id === apptId);
    if (!appt) return;

    const bodyHtml = `
      <div>
        <div style="font-size:13px; margin-bottom:14px;">
          Rescheduling consultation for <strong>${appt.patientName}</strong> (${appt.id}) with <strong>${appt.doctorName}</strong>.
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">New Appointment Date</label>
            <input type="date" class="form-control" id="resched-date" value="${appt.date}" required />
          </div>
          <div class="form-group">
            <label class="form-label">New Time Slot</label>
            <select class="form-control" id="resched-time">
              <option value="09:00 AM">09:00 AM</option>
              <option value="10:00 AM">10:00 AM</option>
              <option value="11:30 AM">11:30 AM</option>
              <option value="01:30 PM">01:30 PM</option>
              <option value="03:00 PM">03:00 PM</option>
            </select>
          </div>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-resched">
        ${icons.get('clock')} Confirm Reschedule
      </button>
    `;

    components.showModal({
      title: 'Reschedule Appointment',
      bodyHtml,
      footerHtml
    });

    document.getElementById('btn-confirm-resched').onclick = () => {
      const newDate = document.getElementById('resched-date').value;
      const newTime = document.getElementById('resched-time').value;
      store.rescheduleAppointment(apptId, newDate, newTime);
      components.closeModal();
      components.showToast(`Appointment rescheduled to ${newDate} at ${newTime}`, 'success');
    };
  }

  // --- 5. CHECK-IN VERIFICATION CHECKLIST MODAL ---
  function openCheckinModal(apptId) {
    const store = window.MedoraStore;
    const appt = store.getState().appointments.find(a => a.id === apptId);
    if (!appt) return;

    if (appt.status === 'Checked-in' || appt.status === 'In Consultation' || appt.status === 'Consultation Finished' || appt.status === 'Completed Visit') {
      components.showToast(`Patient ${appt.patientName} is already checked in for this visit.`, 'info');
      return;
    }

    const patient = store.getState().patients.find(p => p.id === appt.patientId) || {};
    const hasConsentRestrictions = (patient.consentRestrictions && patient.consentRestrictions.length > 0) || (patient.consentStatus === 'Restricted');

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:18px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:15px; font-weight:700;">${appt.patientName}</div>
              <div class="text-mono" style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                ${patient.mrn || appt.mrn} • ${patient.healthId || 'MID-GH-829410'}
              </div>
            </div>
            <span class="badge badge-neutral">${appt.time}</span>
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:8px;">
            Consultation with <strong>${appt.doctorName}</strong> (${appt.department})
          </div>
          ${hasConsentRestrictions ? `
            <div style="margin-top:10px; padding:8px 12px; background:#EFF6FF; border:1px solid #BFDBFE; border-radius:4px; font-size:11.5px; color:#1E40AF; display:flex; align-items:center; gap:8px;">
              <span class="badge badge-info" style="font-size:10px;">Consent Protected</span>
              <span>Active Patient Privacy Restrictions Enforced. Sensitive clinical categories masked as <strong>[Restricted Service]</strong>.</span>
            </div>
          ` : ''}
        </div>

        <div style="font-weight:700; font-size:13px; margin-bottom:10px; color:var(--text-primary);">
          Pre-Consultation Reception Verification Checklist
        </div>

        <div style="display:flex; flex-direction:column; gap:10px;">
          <label style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
            <input type="checkbox" id="chk-appointment-verified" checked style="width:18px; height:18px;" />
            <div>
              <div style="font-weight:600; font-size:12.5px;">Appointment Details & Doctor Roster Verified</div>
              <div style="font-size:11px; color:var(--text-secondary);">Slot confirmed on doctor daily consultation schedule.</div>
            </div>
          </label>

          <label style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
            <input type="checkbox" id="chk-identity-verified" ${patient.identityStatus === 'Verified' ? 'checked' : ''} style="width:18px; height:18px;" />
            <div>
              <div style="font-weight:600; font-size:12.5px;">Patient Identity Verified (Ghana Card / National ID)</div>
              <div style="font-size:11px; color:var(--text-secondary);">${patient.ghanaCardId || 'Physical ID presentation inspected at reception desk'}</div>
            </div>
          </label>

          <label style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
            <input type="checkbox" id="chk-healthid-matched" checked style="width:18px; height:18px;" />
            <div>
              <div style="font-weight:600; font-size:12.5px;">MEDORA Health ID Matched with Master Index</div>
              <div style="font-size:11px; color:var(--text-secondary);">${patient.healthId || 'MID-GH-829410'} confirmed active.</div>
            </div>
          </label>

          <label style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); cursor:pointer;">
            <input type="checkbox" id="chk-consent-verified" ${patient.consentStatus === 'Verified' || hasConsentRestrictions ? 'checked' : ''} style="width:18px; height:18px;" />
            <div>
              <div style="font-weight:600; font-size:12.5px;">Institutional General Healthcare Consent Validated</div>
              <div style="font-size:11px; color:var(--text-secondary);">${hasConsentRestrictions ? 'Active privacy directive attached. Masking applied.' : 'Authorizes outpatient clinical intake and records management.'}</div>
            </div>
          </label>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-complete-checkin">
        ${icons.get('check')} Complete Check-in & Print Visit Token
      </button>
    `;

    components.showModal({
      title: 'Patient Arrival Verification & Check-in',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-complete-checkin').onclick = () => {
      const idChecked = document.getElementById('chk-identity-verified').checked;
      const consentChecked = document.getElementById('chk-consent-verified').checked;

      if (!idChecked || !consentChecked) {
        components.showToast('Warning: Missing identity or consent documentation must be flagged.', 'warning');
      }

      store.completeCheckin(apptId);
      components.closeModal();
      components.showToast(`Check-in completed for ${appt.patientName}! Added to lounge queue.`, 'success');

      // Print visit token
      setTimeout(() => {
        printVisitTokenSlip(apptId);
      }, 300);
    };
  }

  // --- 6. REGISTER WALK-IN MODAL ---
  function openRegisterWalkinModal() {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();

    const bodyHtml = `
      <form id="modal-walkin-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="walkin-patient-select" required>
            ${patients.map(p => `
              <option value="${p.id}" data-name="${p.name}">
                ${p.name} (${p.mrn}) — Health ID: ${p.healthId}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Target Department <span class="required">*</span></label>
            <select class="form-control" id="walkin-dept-select" required>
              <option value="General Medicine">General Medicine</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="Neurology">Neurology</option>
              <option value="Gynecology & Obstetrics">Gynecology & Obstetrics</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Assign Available Doctor</label>
            <select class="form-control" id="walkin-doc-select">
              ${doctors.map(d => `
                <option value="${d.id}">${d.name} (${d.department})</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Front-Desk Triage Priority <span class="required">*</span></label>
            <select class="form-control" id="walkin-prio-select">
              <option value="Routine">Routine Walk-in</option>
              <option value="Priority">Priority / Urgent Attention</option>
              <option value="Emergency">Emergency (Immediate Room Placement)</option>
            </select>
            <div class="form-hint">Emergency priority reflects an administrative flag, not an automated clinical diagnosis.</div>
          </div>

          <div class="form-group" style="display:flex; flex-direction:column; justify-content:center;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;">
              <input type="checkbox" id="walkin-care-program" />
              <span>Care Program Walk-in Visit</span>
            </label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Administrative Reason for Visit <span class="required">*</span></label>
          <input type="text" class="form-control" id="walkin-reason" placeholder="e.g. Acute migraine with visual aura, blood pressure spike..." required />
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-submit-walkin">
        ${icons.get('check')} Issue Token & Queue Patient
      </button>
    `;

    components.showModal({
      title: 'Register Front-Desk Walk-in Patient',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-submit-walkin').onclick = () => {
      const patientSelect = document.getElementById('walkin-patient-select');
      const patientId = patientSelect.value;
      const patientName = patientSelect.options[patientSelect.selectedIndex].getAttribute('data-name');
      const department = document.getElementById('walkin-dept-select').value;
      const doctorId = document.getElementById('walkin-doc-select').value;
      const priority = document.getElementById('walkin-prio-select').value;
      const reason = document.getElementById('walkin-reason').value.trim();
      const careProgramWalkin = document.getElementById('walkin-care-program').checked;

      if (!reason) {
        components.showToast('Please state administrative reason for visit.', 'error');
        return;
      }

      const walkin = store.registerWalkin({
        patientId,
        patientName,
        department,
        doctorId,
        priority,
        reason,
        careProgramWalkin
      });

      components.closeModal();
      components.showToast(`Token ${walkin.token} issued to ${walkin.patientName}!`, 'success');

      // Print queue token slip
      setTimeout(() => {
        printQueueSlip(walkin.token);
      }, 300);
    };
  }

  // --- 7. CALL NEXT PATIENT ACTION ---
  function handleCallNextPatient() {
    const store = window.MedoraStore;
    const next = store.callNextPatient();
    if (!next) {
      components.showToast('No eligible waiting patients in queue.', 'warning');
      return;
    }
    const room = next.room || 'Consulting Room 1';
    components.showToast(`Now Calling: Token ${next.token} (${next.patientName}) to ${room} with ${next.doctorName || 'Doctor'}!`, 'info');
    if (window.MedoraRouter && window.MedoraRouter.refresh) {
      window.MedoraRouter.refresh();
    }
  }

  function callSpecificPatient(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token);
    const docName = qItem ? qItem.doctorName : 'Attending Physician';
    const room = (qItem && qItem.room) ? qItem.room : 'Consulting Room 1';
    store.updateQueueStatus(token, 'Serving');
    components.showToast(`Now Calling: Token ${token} (${qItem ? qItem.patientName : 'Patient'}) to ${room} with ${docName}!`, 'info');
    if (window.MedoraRouter && window.MedoraRouter.refresh) {
      window.MedoraRouter.refresh();
    }
  }

  // --- 8. ADMISSIONS MODAL ---
  function openCreateAdmissionModal(isEmergency = false) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();
    const departments = store.getFacilityDepartments ? store.getFacilityDepartments() : [];
    const wards = store.getState().wardsData || [];

    let availableBedsHtml = '';
    wards.forEach(w => {
      const wName = w.wardName || w.name;
      const beds = w.beds || [];
      beds.forEach(b => {
        if (b.status === 'Available') {
          availableBedsHtml += `<option value="${wName}|${b.room || 'Room 1'}|${b.bed}">${wName} — ${b.room || 'Room 1'} (${b.bed})</option>`;
        }
      });
    });

    if (!availableBedsHtml) {
      availableBedsHtml = `
        <option value="Ward A — Male Medical/Surgical|Room 1|Bed 5">Ward A — Male Medical/Surgical — Room 1 (Bed 5)</option>
        <option value="Ward B — Female Medical/Surgical|Room 2|Bed 3">Ward B — Female Medical/Surgical — Room 2 (Bed 3)</option>
        <option value="Ward C — Acute Observation|Room 1|Bed 2">Ward C — Acute Observation — Room 1 (Bed 2)</option>
      `;
    }

    const bodyHtml = `
      <form id="modal-admission-form">
        <!-- Admission Mode -->
        <div style="background:#F5F5F5; padding:12px 14px; border-radius:var(--border-radius); border:1px solid #DDDDDD; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-weight:600; font-size:12.5px;">Admission Intake Mode</span>
            <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; font-weight:600;">
              <input type="checkbox" id="adm-emergency-toggle" ${isEmergency ? 'checked' : ''} />
              <span>Rapid Emergency / Unconscious Patient Intake</span>
            </label>
          </div>
        </div>

        <!-- Patient Selection with MRN and Health ID -->
        <div class="form-group" id="adm-standard-patient-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="adm-patient-select" required>
            ${patients.map(p => {
              const enrolledProg = (store.getState().carePrograms || []).find(cp => cp.patientId === p.id && cp.status === 'Active');
              const progName = enrolledProg ? enrolledProg.programName : (p.careProgram || 'None');
              const emerContact = p.emergencyContact || 'Verified Next of Kin (+233 24 555 2195)';
              return `
                <option value="${p.id}" data-name="${p.name}" data-mrn="${p.mrn}" data-phone="${p.phone}" data-careprog="${progName}" data-emergency="${emerContact}">
                  ${p.name} (${p.mrn}) — Health ID: ${p.healthId || 'MID-PENDING'} ${progName !== 'None' ? `[${progName}]` : ''}
                </option>
              `;
            }).join('')}
          </select>
        </div>

        <div id="adm-patient-context-card" style="background:#F9FAFB; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div style="font-size:12px; color:var(--text-secondary);">
              Care Program Enrollment Status: <strong id="adm-careprog-display" style="color:var(--text-primary);">None</strong>
            </div>
            <span class="badge badge-info" id="adm-careprog-badge" style="display:none; font-size:10px;">Enrolled</span>
          </div>
        </div>

        <div class="form-group" id="adm-emergency-patient-group" style="display:none;">
          <label class="form-label">Emergency Patient Identifier <span class="required">*</span></label>
          <input type="text" class="form-control" id="adm-emergency-patient-name" value="Emergency Triage Patient (Unconscious)" />
          <div class="form-hint">Rapid emergency admission allocates bed immediately. Full demographic file can be linked once patient stabilizes.</div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Admission Category <span class="required">*</span></label>
            <select class="form-control" id="adm-type-select" required>
              <option value="Planned Inpatient Admission">Planned Inpatient Admission</option>
              <option value="Emergency & Acute Observation" ${isEmergency ? 'selected' : ''}>Emergency & Acute Observation</option>
              <option value="Elective Surgical Inpatient">Elective Surgical Inpatient</option>
              <option value="Day Care Observation">Day Care Observation</option>
              <option value="Care Program Maternal / Chronic Admission">Care Program Maternal / Chronic Admission</option>
              <option value="Inter-Facility Transfer">Inter-Facility Transfer</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Admitting Department <span class="required">*</span></label>
            <select class="form-control" id="adm-dept-select">
              <option value="Internal Medicine">Internal Medicine</option>
              <option value="Surgery">General Surgery</option>
              <option value="Emergency & Trauma">Emergency & Trauma</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="Obstetrics & Gynecology">Obstetrics & Gynecology</option>
              <option value="Cardiology">Cardiology</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Attending / Admitting Doctor</label>
            <select class="form-control" id="adm-doctor-select">
              ${doctors.map(d => `
                <option value="${d.id}">${d.name} (${d.department})</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Available Ward & Bed Allocation <span class="required">*</span></label>
            <select class="form-control" id="adm-bed-select" required>
              ${availableBedsHtml}
            </select>
            <div class="form-hint">Only unoccupied, sanitized beds are displayed.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Expected Duration of Stay</label>
            <select class="form-control" id="adm-duration-select">
              <option value="24 Hours (Observation)">24 Hours (Observation)</option>
              <option value="2–3 Days">2–3 Days</option>
              <option value="4–7 Days">4–7 Days</option>
              <option value="Extended Stay (&gt;1 Week)">Extended Stay (>1 Week)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Designated Legal Guardian / Emergency Contact <span class="required">*</span></label>
            <input type="text" class="form-control" id="adm-guardian" placeholder="e.g. Eleanor Vance (Spouse) - +233 24 555 2195" value="Eleanor Vance (Spouse) - +233 24 555 2195" required />
          </div>

          <div class="form-group" style="display:flex; flex-direction:column; justify-content:center;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; font-weight:600; margin-top:20px;">
              <input type="checkbox" id="adm-emergency-verified" checked style="width:16px; height:16px;" />
              <span>Emergency Contact Verified at Front Desk</span>
            </label>
            <div class="form-hint" style="margin-left:24px;">Phone reachability and next-of-kin relationship confirmed.</div>
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-admission">
        ${icons.get('check')} Create Admission & Assign Bed
      </button>
    `;

    components.showModal({
      title: 'Inpatient Admission Request & Bed Assignment',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    const emerToggle = document.getElementById('adm-emergency-toggle');
    const stdGrp = document.getElementById('adm-standard-patient-group');
    const emerGrp = document.getElementById('adm-emergency-patient-group');
    const typeSelect = document.getElementById('adm-type-select');
    const patSelect = document.getElementById('adm-patient-select');

    function updatePatientAdmissionContext() {
      if (!patSelect || patSelect.selectedIndex < 0) return;
      const opt = patSelect.options[patSelect.selectedIndex];
      const careProg = opt.getAttribute('data-careprog') || 'None';
      const emerContact = opt.getAttribute('data-emergency') || 'Verified Next of Kin';
      const cpDisplay = document.getElementById('adm-careprog-display');
      const cpBadge = document.getElementById('adm-careprog-badge');
      const guardianInput = document.getElementById('adm-guardian');
      if (cpDisplay) cpDisplay.textContent = careProg !== 'None' ? careProg : 'Standard Inpatient (Not Enrolled)';
      if (cpBadge) cpBadge.style.display = careProg !== 'None' ? 'inline-flex' : 'none';
      if (guardianInput && !guardianInput.dataset.userEdited) guardianInput.value = emerContact;
    }

    if (patSelect) {
      patSelect.onchange = updatePatientAdmissionContext;
      updatePatientAdmissionContext();
    }

    const guardianInputEl = document.getElementById('adm-guardian');
    if (guardianInputEl) {
      guardianInputEl.oninput = () => { guardianInputEl.dataset.userEdited = 'true'; };
    }

    if (emerToggle) {
      emerToggle.onchange = () => {
        const isEm = emerToggle.checked;
        if (stdGrp) stdGrp.style.display = isEm ? 'none' : 'block';
        if (emerGrp) emerGrp.style.display = isEm ? 'block' : 'none';
        const ctxCard = document.getElementById('adm-patient-context-card');
        if (ctxCard) ctxCard.style.display = isEm ? 'none' : 'block';
        if (typeSelect && isEm) typeSelect.value = 'Emergency & Acute Observation';
      };
      if (isEmergency) emerToggle.dispatchEvent(new Event('change'));
    }

    document.getElementById('btn-confirm-admission').onclick = () => {
      const isEm = emerToggle ? emerToggle.checked : false;
      let patientId, patientName, careProgram;

      if (isEm) {
        patientId = 'P-EMER-' + Math.floor(100 + Math.random() * 900);
        patientName = (document.getElementById('adm-emergency-patient-name') ? document.getElementById('adm-emergency-patient-name').value.trim() : 'Emergency Triage Patient') || 'Emergency Triage Patient';
        careProgram = 'Emergency Intake';
      } else {
        const patientSelect = document.getElementById('adm-patient-select');
        patientId = patientSelect.value;
        const opt = patientSelect.options[patientSelect.selectedIndex];
        patientName = opt.getAttribute('data-name');
        careProgram = opt.getAttribute('data-careprog') || 'None';
      }

      const type = document.getElementById('adm-type-select').value;
      const bedValRaw = document.getElementById('adm-bed-select').value;
      const bedVal = bedValRaw.includes('|') ? bedValRaw.split('|') : ['Ward A — Male Medical/Surgical', 'Room 1', bedValRaw];
      const guardian = document.getElementById('adm-guardian').value;
      const emergencyContactVerified = document.getElementById('adm-emergency-verified') ? document.getElementById('adm-emergency-verified').checked : true;
      const doctorSelect = document.getElementById('adm-doctor-select');
      const doctorName = doctorSelect ? doctorSelect.options[doctorSelect.selectedIndex].text : 'Attending Physician';

      try {
        const newAdm = store.createAdmissionRequest({
          patientId,
          patientName,
          type,
          ward: bedVal[0],
          room: bedVal[1],
          bed: bedVal[2],
          guardian: guardian || 'Admitted via Front Desk',
          careProgram,
          emergencyContactVerified,
          doctorName
        });
        components.closeModal();
        components.showToast(`Admission ${newAdm.id} confirmed! ${bedVal[2]} in ${bedVal[0]} allocated to ${patientName}.`, 'success');

        if (window.MedoraRouter && window.MedoraRouter.refresh) {
          window.MedoraRouter.refresh();
        }

        printAdmissionSlip(newAdm.id);
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openTransferBedModal(admissionId) {
    const store = window.MedoraStore;
    const adm = store.getState().admissions.find(a => a.id === admissionId);
    if (!adm) return;

    const wards = store.getState().wardsData;
    let availableBedsHtml = '';
    wards.forEach(w => {
      w.beds.forEach(b => {
        if (b.status === 'Available') {
          availableBedsHtml += `<option value="${w.wardName}|${b.room}|${b.bed}">${w.wardName} — ${b.room} (${b.bed})</option>`;
        }
      });
    });

    const bodyHtml = `
      <div>
        <div style="font-size:13px; margin-bottom:12px;">
          Transferring <strong>${adm.patientName}</strong> (${adm.id}) from current location: <strong>${adm.ward} / ${adm.bed}</strong>.
        </div>
        <div class="form-group">
          <label class="form-label">Select Destination Ward & Bed <span class="required">*</span></label>
          <select class="form-control" id="transfer-bed-select">
            ${availableBedsHtml}
          </select>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-transfer">
        ${icons.get('arrowRight')} Complete Bed Transfer
      </button>
    `;

    components.showModal({
      title: 'Patient Inpatient Bed Transfer',
      bodyHtml,
      footerHtml
    });

    document.getElementById('btn-confirm-transfer').onclick = () => {
      const bedVal = document.getElementById('transfer-bed-select').value.split('|');
      store.transferBed(admissionId, bedVal[0], bedVal[1], bedVal[2]);
      components.closeModal();
      components.showToast(`Patient successfully transferred to ${bedVal[0]} — ${bedVal[2]}!`, 'success');
    };
  }

  function coordinateDischargeAction(admissionId) {
    const store = window.MedoraStore;
    const adm = store.getState().admissions.find(a => a.id === admissionId);
    if (!adm) return;

    adm.status = 'Discharged';
    adm.dischargeCoordination = 'Discharged & Clearance Completed';
    // Release bed
    store.getState().wardsData.forEach(w => {
      const b = (w.beds || []).find(b => b.bed === adm.bed);
      if (b) {
        b.status = 'Available';
        delete b.patientName;
      }
    });
    store.saveState();
    store.addAuditLog('Admissions', 'Discharge Coordination', `${adm.id} (${adm.patientName})`, 'Administrative clearance complete. Patient discharged and bed vacated.');
    components.showToast(`Patient ${adm.patientName} discharged successfully. Bed ${adm.bed} vacated.`, 'success');
    window.MedoraRouter.navigate();
  }

  // --- 9. RECEIVE REFERRAL MODAL ---
  function openReceiveReferralModal() {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();

    const bodyHtml = `
      <form id="modal-referral-form">
        <div class="form-group">
          <label class="form-label">Referred Patient <span class="required">*</span></label>
          <select class="form-control" id="ref-patient-select" required>
            ${patients.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.mrn}) — Health ID: ${p.healthId || 'MID-PENDING'}</option>`).join('')}
          </select>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Referring Facility / Hospital <span class="required">*</span></label>
            <input type="text" class="form-control" id="ref-facility-input" placeholder="e.g. Korle-Bu Regional Clinic / Lakeview Health" required />
          </div>

          <div class="form-group">
            <label class="form-label">Referring Physician Name</label>
            <input type="text" class="form-control" id="ref-doctor-input" placeholder="e.g. Dr. Kwesi Appiah" />
          </div>

          <div class="form-group">
            <label class="form-label">Target Specialty Department <span class="required">*</span></label>
            <select class="form-control" id="ref-dept-select">
              <option value="General Medicine">General Medicine</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="Neurology">Neurology</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Referral Document Reference / Proof #</label>
            <input type="text" class="form-control" id="ref-doc-proof" placeholder="e.g. REF-DOC-2026-891" value="REF-DOC-2026-${Math.floor(100+Math.random()*900)}" />
          </div>

          <div class="form-group" style="grid-column: 1 / -1;">
            <label class="form-label">Upload Referral Letter (PDF / Scan Proof)</label>
            <input type="file" class="form-control" id="ref-file-input" accept=".pdf,image/*" />
            <div class="form-hint">Physical referral letter archived into patient administrative documents.</div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Administrative Intake Notes</label>
          <textarea class="form-control" id="ref-notes-input" placeholder="Administrative coordination notes..." rows="2"></textarea>
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-referral">
        ${icons.get('check')} Log Referral Intake
      </button>
    `;

    components.showModal({
      title: 'Inbound Patient Referral Intake',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-referral').onclick = () => {
      const pSel = document.getElementById('ref-patient-select');
      const patientId = pSel.value;
      const patientName = pSel.options[pSel.selectedIndex].getAttribute('data-name');
      const referringFacility = document.getElementById('ref-facility-input').value;
      const referringDoctor = document.getElementById('ref-doctor-input').value;
      const referredDepartment = document.getElementById('ref-dept-select').value;
      const notes = document.getElementById('ref-notes-input').value;

      if (!referringFacility) {
        components.showToast('Please state referring facility.', 'error');
        return;
      }

      const newRef = store.receiveReferral({
        patientId,
        patientName,
        referringFacility,
        referringDoctor,
        referredDepartment,
        notes
      });

      // Design & Safety Note: Must always generate a PDF letter, even if the referral isn't completed digitally.
      store.getState().administrativeDocuments.unshift({
        id: 'DOC-REF-' + Math.floor(100 + Math.random() * 900),
        name: `Referral_Letter_${newRef.id}_${patientName.replace(/\s+/g, '_')}.pdf`,
        patientId,
        patientName,
        type: 'Referral Letter',
        uploadedBy: `${store.getState().receptionist.name} (Referral Desk)`,
        uploadDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'Active'
      });

      components.closeModal();
      components.showToast(`Referral ${newRef.id} logged & official PDF letter generated!`, 'success');
      printReferralLetter(newRef.id);
      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }
    };
  }

  // --- 10. GENERATE INVOICE & RECEIVE PAYMENT MODAL ---
  function openGenerateInvoiceModal(preselectedType = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const isRegFee = preselectedType && (preselectedType.toLowerCase().includes('reg') || preselectedType === 'registration');

    const bodyHtml = `
      <form id="modal-invoice-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="inv-patient-select" required>
            ${patients.map(p => `<option value="${p.id}" data-name="${p.name}" data-mrn="${p.mrn}">${p.name} (${p.mrn}) — Health ID: ${p.healthId || 'MID-PENDING'}</option>`).join('')}
          </select>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Billing Type <span class="required">*</span></label>
            <select class="form-control" id="inv-type-select" required>
              <option value="General Consultation Billing" ${!isRegFee ? 'selected' : ''}>General Consultation Billing (GHS 250.00)</option>
              <option value="New Patient Registration Fee" ${isRegFee ? 'selected' : ''}>New Patient Registration Fee (GHS 50.00)</option>
              <option value="Care Program Billing">Care Program Billing (GHS 450.00)</option>
              <option value="Subscription Billing">Subscription Membership Billing (GHS 600.00)</option>
              <option value="Package Billing">Package Bundle Billing (GHS 850.00)</option>
              <option value="Admission Billing">Inpatient Admission Billing (GHS 1,200.00)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Base Service Fee (GHS) <span class="required">*</span></label>
            <input type="number" class="form-control" id="inv-amount-input" value="${isRegFee ? '50.00' : '250.00'}" step="0.01" required readonly style="background:#F5F5F5;" />
            <div class="form-hint" id="inv-price-hint">${isRegFee ? 'Standard institutional intake and record indexing fee.' : 'Standard outpatient physician fee & vitals assessment.'}</div>
          </div>
        </div>

        <!-- Authorized Discount Section (REC-P1-014) -->
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; padding:12px 14px; border-radius:4px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12.5px; margin-bottom:8px; color:#1E293B;">Apply Authorized Discount</div>
          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Discount Tier / Privilege</label>
              <select class="form-control" id="inv-discount-type">
                <option value="none">Standard Rate (0% Discount)</option>
                <option value="10">Senior Citizen Privilege (10% Off)</option>
                <option value="15">Hospital Staff / Dependent Courtesy (15% Off)</option>
                <option value="20">Indigent / Compassionate Waiver (20% Off)</option>
                <option value="100">Full Exemption Waiver (100% Free)</option>
                <option value="custom">Custom Flat Deduction (GHS)</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Authorization / Approver Note</label>
              <input type="text" class="form-control" id="inv-discount-note" placeholder="e.g. Approved by Medical Director / Revenue Head" />
            </div>
          </div>
          <div class="form-group" id="inv-custom-discount-wrap" style="display:none; margin-top:10px; margin-bottom:0;">
            <label class="form-label">Custom Discount Amount (GHS)</label>
            <input type="number" class="form-control" id="inv-custom-discount-input" value="0.00" min="0" step="0.01" />
          </div>

          <!-- Live Breakdown Calculation -->
          <div id="inv-live-summary" style="margin-top:10px; padding-top:10px; border-top:1px dashed #CBD5E1; display:flex; justify-content:space-between; align-items:center; font-size:12px;">
            <div>Base: <span id="lbl-base">GHS ${isRegFee ? '50.00' : '250.00'}</span> | Discount: <span id="lbl-disc" style="color:#DC2626;">- GHS 0.00</span></div>
            <div style="font-size:13px; font-weight:700; color:#111827;">Net Payable: <span id="lbl-net" style="color:var(--primary);">GHS ${isRegFee ? '50.00' : '250.00'}</span></div>
          </div>
        </div>

        <!-- Dynamic Context Details -->
        <div id="inv-care-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;" class="form-grid">
          <div class="form-group">
            <label class="form-label">Care Program Name</label>
            <input type="text" class="form-control" id="inv-care-name" value="Hypertension & Diabetes Management" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Covered Services</label>
            <input type="text" class="form-control" value="Consultations & Routine Vitals Included" readonly />
          </div>
        </div>

        <div id="inv-sub-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;" class="form-grid">
          <div class="form-group">
            <label class="form-label">Subscription Plan</label>
            <select class="form-control" id="inv-sub-plan">
              <option value="Annual Family Primary Care">Annual Family Primary Care</option>
              <option value="Senior Executive Wellness">Senior Executive Wellness</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Billing Cycle</label>
            <input type="text" class="form-control" value="Quarterly Recurring Settlement" readonly />
          </div>
        </div>

        <div id="inv-pkg-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;" class="form-grid">
          <div class="form-group">
            <label class="form-label">Package Name</label>
            <select class="form-control" id="inv-pkg-name">
              <option value="Comprehensive Executive Health Checkup">Comprehensive Executive Health Checkup</option>
              <option value="Maternal Antenatal 9-Month Bundle">Maternal Antenatal 9-Month Bundle</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Bundle Inclusions</label>
            <input type="text" class="form-control" value="Consults, Labs, ECG & Diagnostic Ultrasound" readonly />
          </div>
        </div>

        <div id="inv-adm-fields" style="display:none; background:#F5F5F5; padding:12px 14px; border:1px solid #DDDDDD; border-radius:4px; margin-bottom:14px;" class="form-grid">
          <div class="form-group">
            <label class="form-label">Admission Deposit Component</label>
            <input type="text" class="form-control" value="Room Deposit + Nursing Surcharge" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Ward Placement</label>
            <input type="text" class="form-control" value="General Medical / Observation Ward" readonly />
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Payment Mode <span class="required">*</span></label>
            <select class="form-control" id="inv-method-select">
              <option value="Cash">Cash (Front Desk Till)</option>
              <option value="Mobile Money (MoMo GHS)">Mobile Money (MTN / Telecel MoMo)</option>
              <option value="Credit Card">Credit / Debit Card Terminal</option>
              <option value="Pending Later Settlement">Pending Later Settlement (Post-Consultation)</option>
            </select>
          </div>

          <div class="form-group" style="display:flex; flex-direction:column; justify-content:center;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;">
              <input type="checkbox" id="inv-paid-check" checked />
              <span>Full Payment Collected at Desk Now</span>
            </label>
            <div class="form-hint">Uncheck if patient will settle at checkout.</div>
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-submit-invoice">
        ${icons.get('check')} Generate & Issue Official Receipt
      </button>
    `;

    components.showModal({
      title: 'Generate Front-Desk Patient Invoice',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    const typeSelect = document.getElementById('inv-type-select');
    const amtInput = document.getElementById('inv-amount-input');
    const hint = document.getElementById('inv-price-hint');
    const careDiv = document.getElementById('inv-care-fields');
    const subDiv = document.getElementById('inv-sub-fields');
    const pkgDiv = document.getElementById('inv-pkg-fields');
    const admDiv = document.getElementById('inv-adm-fields');

    const discType = document.getElementById('inv-discount-type');
    const discCustomWrap = document.getElementById('inv-custom-discount-wrap');
    const discCustomInput = document.getElementById('inv-custom-discount-input');
    const lblBase = document.getElementById('lbl-base');
    const lblDisc = document.getElementById('lbl-disc');
    const lblNet = document.getElementById('lbl-net');

    function calculateFinancials() {
      const baseAmt = parseFloat(amtInput.value) || 0;
      let discVal = 0;
      const dType = discType.value;

      if (dType === '10') discVal = baseAmt * 0.10;
      else if (dType === '15') discVal = baseAmt * 0.15;
      else if (dType === '20') discVal = baseAmt * 0.20;
      else if (dType === '100') discVal = baseAmt;
      else if (dType === 'custom') discVal = parseFloat(discCustomInput.value) || 0;

      discVal = Math.min(baseAmt, Math.max(0, discVal));
      const net = Math.max(0, baseAmt - discVal);

      lblBase.textContent = `GHS ${baseAmt.toFixed(2)}`;
      lblDisc.textContent = `- GHS ${discVal.toFixed(2)}`;
      lblNet.textContent = `GHS ${net.toFixed(2)}`;

      return { baseAmt, discVal, net };
    }

    function updateBillingTypeUI() {
      const val = typeSelect.value;
      if (careDiv) careDiv.style.display = val === 'Care Program Billing' ? 'grid' : 'none';
      if (subDiv) subDiv.style.display = val === 'Subscription Billing' ? 'grid' : 'none';
      if (pkgDiv) pkgDiv.style.display = val === 'Package Billing' ? 'grid' : 'none';
      if (admDiv) admDiv.style.display = val === 'Admission Billing' ? 'grid' : 'none';

      if (val === 'Care Program Billing') {
        amtInput.value = '450.00';
        hint.textContent = 'Care Program subsidized chronic health package.';
      } else if (val === 'Subscription Billing') {
        amtInput.value = '600.00';
        hint.textContent = 'Quarterly comprehensive family health membership.';
      } else if (val === 'Package Billing') {
        amtInput.value = '850.00';
        hint.textContent = 'Multi-service bundled clinical package.';
      } else if (val === 'Admission Billing') {
        amtInput.value = '1200.00';
        hint.textContent = 'Inpatient ward admission deposit and room reservation.';
      } else if (val === 'New Patient Registration Fee') {
        amtInput.value = '50.00';
        hint.textContent = 'Standard institutional intake and record indexing fee.';
      } else {
        amtInput.value = '250.00';
        hint.textContent = 'Standard outpatient physician fee & vitals assessment.';
      }

      calculateFinancials();
    }

    if (typeSelect) {
      typeSelect.onchange = updateBillingTypeUI;
    }

    if (discType) {
      discType.onchange = () => {
        if (discCustomWrap) {
          discCustomWrap.style.display = discType.value === 'custom' ? 'block' : 'none';
        }
        calculateFinancials();
      };
    }

    if (discCustomInput) {
      discCustomInput.oninput = calculateFinancials;
    }

    document.getElementById('btn-submit-invoice').onclick = () => {
      const pSel = document.getElementById('inv-patient-select');
      const patientId = pSel.value;
      const patientName = pSel.options[pSel.selectedIndex].getAttribute('data-name');
      const mrn = pSel.options[pSel.selectedIndex].getAttribute('data-mrn');
      const billingType = document.getElementById('inv-type-select').value;
      const paymentMethod = document.getElementById('inv-method-select').value;
      const paidImmediate = document.getElementById('inv-paid-check').checked;

      const { baseAmt, discVal } = calculateFinancials();
      const discNote = document.getElementById('inv-discount-note').value.trim();

      const newInv = store.generateInvoice({
        patientId,
        patientName,
        mrn,
        billingType,
        amount: baseAmt,
        discountAmount: discVal,
        discountReason: discNote || (discVal > 0 ? 'Authorized Discount' : ''),
        paymentMethod: paidImmediate ? paymentMethod : 'Pending Settlement',
        paidImmediate
      });

      components.closeModal();
      components.showToast(`Invoice ${newInv.id} issued for GHS ${newInv.totalAmount.toFixed(2)} (${newInv.status})!`, 'success');

      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }

      if (paidImmediate) {
        printReceiptSlip(newInv.id);
      } else {
        printInvoiceSlip(newInv.id);
      }
    };
  }

  function openReceivePaymentModal(invoiceId) {
    const store = window.MedoraStore;
    const inv = store.getState().invoices.find(i => i.id === invoiceId);
    if (!inv) return;

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:16px;">
          <div style="font-weight:700; font-size:14px;">${inv.patientName} (${inv.id})</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">${inv.billingType} • Date: ${inv.date}</div>
          <div style="font-size:18px; font-weight:700; color:var(--critical-text); margin-top:8px;">
            Outstanding Due: GHS ${inv.outstandingAmount.toFixed(2)}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Payment Method <span class="required">*</span></label>
          <select class="form-control" id="pay-method-select">
            <option value="Cash">Cash (Front Desk Till)</option>
            <option value="Mobile Money (MoMo GHS)">Mobile Money (MTN / Telecel MoMo)</option>
            <option value="Credit Card">Credit / Debit Card Terminal</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Amount Received (GHS) <span class="required">*</span></label>
          <input type="number" class="form-control" id="pay-amount-input" value="${inv.outstandingAmount.toFixed(2)}" step="0.01" required />
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-payment">
        ${icons.get('check')} Record Payment & Print Receipt
      </button>
    `;

    components.showModal({
      title: 'Receive Patient Payment',
      bodyHtml,
      footerHtml
    });

    document.getElementById('btn-confirm-payment').onclick = () => {
      const method = document.getElementById('pay-method-select').value;
      const amt = document.getElementById('pay-amount-input').value;
      store.receivePayment(invoiceId, method, amt);
      components.closeModal();
      components.showToast('Payment recorded successfully. Issuing official receipt.', 'success');
      printReceiptSlip(invoiceId);
      if (window.MedoraRouter) window.MedoraRouter.refresh();
    };
  }

  function openCareProgramPaymentModal(billingId) {
    const store = window.MedoraStore;
    const item = (store.getState().careProgramBilling || []).find(b => b.id === billingId);
    if (!item) return;

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:16px;">
          <div style="font-weight:700; font-size:14px;">${item.patientName} (${item.mrn})</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">${item.programName} • Cycle: ${item.cycle}</div>
          <div style="font-size:18px; font-weight:700; margin-top:8px;">
            Copay Amount: GHS ${item.amount.toFixed(2)}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Payment Method <span class="required">*</span></label>
          <select class="form-control" id="cp-pay-method-select">
            <option value="Cash">Cash (Front Desk Till)</option>
            <option value="Mobile Money (MoMo GHS)">Mobile Money (MTN / Telecel MoMo)</option>
            <option value="Credit Card">Credit / Debit Card Terminal</option>
            <option value="Insurance Copay">Insurance Pre-Auth Copay</option>
          </select>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-cp-payment">
        ${icons.get('check')} Process Copay & Issue Receipt
      </button>
    `;

    components.showModal({
      title: 'Process Care Program Copay',
      bodyHtml,
      footerHtml
    });

    document.getElementById('btn-confirm-cp-payment').onclick = () => {
      const method = document.getElementById('cp-pay-method-select').value;
      store.recordCareProgramPayment(billingId, method);
      components.closeModal();
      components.showToast(`Care program payment recorded for ${item.patientName}`, 'success');
      if (window.MedoraRouter) window.MedoraRouter.refresh();
    };
  }

  function openPackagePaymentModal(packageId) {
    const store = window.MedoraStore;
    const item = (store.getState().packageBilling || []).find(p => p.id === packageId);
    if (!item) return;

    const outstanding = Math.max(0, item.totalCost - (item.paidAmount || 0));

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:16px;">
          <div style="font-weight:700; font-size:14px;">${item.packageName}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Patient: ${item.patientName} (${item.mrn}) • ${item.sessions}</div>
          <div style="font-size:16px; font-weight:700; margin-top:8px;">
            Total Price: GHS ${item.totalCost.toFixed(2)} | Outstanding: GHS ${outstanding.toFixed(2)}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Payment Method <span class="required">*</span></label>
          <select class="form-control" id="pkg-pay-method-select">
            <option value="Cash">Cash (Front Desk Till)</option>
            <option value="Mobile Money (MoMo GHS)">Mobile Money (MTN / Telecel MoMo)</option>
            <option value="Credit Card">Credit / Debit Card Terminal</option>
            <option value="Bank Transfer">Direct Bank Transfer</option>
          </select>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-pkg-payment">
        ${icons.get('check')} Settle Package Balance
      </button>
    `;

    components.showModal({
      title: 'Package Settle Payment',
      bodyHtml,
      footerHtml
    });

    document.getElementById('btn-confirm-pkg-payment').onclick = () => {
      const method = document.getElementById('pkg-pay-method-select').value;
      store.recordPackagePayment(packageId, method);
      components.closeModal();
      components.showToast(`Package payment settled for ${item.packageName}`, 'success');
      if (window.MedoraRouter) window.MedoraRouter.refresh();
    };
  }

  function openSubscriptionPaymentModal(subId) {
    const store = window.MedoraStore;
    const item = (store.getState().subscriptionBilling || []).find(s => s.id === subId);
    if (!item) return;

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:16px;">
          <div style="font-weight:700; font-size:14px;">${item.planName} (${item.tier})</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Subscriber: ${item.patientName} (${item.mrn})</div>
          <div style="font-size:16px; font-weight:700; margin-top:8px;">
            Monthly Renewal Fee: GHS ${item.monthlyFee.toFixed(2)}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Payment Mode <span class="required">*</span></label>
          <select class="form-control" id="sub-pay-method-select">
            <option value="Mobile Money (MoMo GHS)">Mobile Money (MTN / Telecel MoMo)</option>
            <option value="Credit Card">Credit / Debit Card on File</option>
            <option value="Cash">Cash at Desk</option>
          </select>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-sub-payment">
        ${icons.get('check')} Settle Subscription
      </button>
    `;

    components.showModal({
      title: 'Renew Healthcare Subscription',
      bodyHtml,
      footerHtml
    });

    document.getElementById('btn-confirm-sub-payment').onclick = () => {
      const method = document.getElementById('sub-pay-method-select').value;
      store.recordSubscriptionPayment(subId, method);
      components.closeModal();
      components.showToast(`Subscription renewed for ${item.patientName}`, 'success');
      if (window.MedoraRouter) window.MedoraRouter.refresh();
    };
  }

  // --- PRINTABLE SLIPS & OFFICIAL RECEIPTS ---
  function printRegistrationSlip(patientId) {
    const store = window.MedoraStore;
    const patient = store.getState().patients.find(p => p.id === patientId) || store.getState().patients[0];
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">${fac.address} • Tel: ${fac.phone}</div>
          <div class="slip-title">Official Patient Registration Slip</div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:14px; font-size:12px;">
          <div><strong>Date:</strong> 20-Nov-2026</div>
          <div><strong>Registrar:</strong> ${store.getState().receptionist.name} (${store.getState().receptionist.staffId})</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val">${patient.name}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Medical Record Number (MRN):</span>
          <span class="slip-val text-mono">${patient.mrn}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">MEDORA Health ID:</span>
          <span class="slip-val text-mono">${patient.healthId}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Date of Birth & Age:</span>
          <span class="slip-val">${patient.dob} (${patient.age} yrs / ${patient.gender})</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Contact Phone:</span>
          <span class="slip-val">${patient.phone}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">National ID / Ghana Card:</span>
          <span class="slip-val">${patient.ghanaCardId || 'Pending Verification'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Insurance Provider:</span>
          <span class="slip-val">${patient.insurance.provider} (${patient.insurance.policyNumber})</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Emergency Contact:</span>
          <span class="slip-val">${patient.emergencyContact.name} (${patient.emergencyContact.relationship}) • ${patient.emergencyContact.phone}</span>
        </div>

        <div style="margin-top:16px; border:1px solid #DDDDDD; border-radius:6px; padding:10px; display:flex; align-items:center; justify-content:space-between;">
          <div style="font-size:11px; color:#777777;">
            <div><strong>Registration Status:</strong> Verified Active Intake</div>
            <div>Present this slip at consulting rooms and clinical dispatch bays.</div>
          </div>
          <div style="width:50px; height:50px; border:1px solid #DDDDDD; display:flex; align-items:center; justify-content:center; font-family:monospace; font-size:9px; background:#F5F5F5;">
            QR-CODE
          </div>
        </div>

        <div class="slip-footer">
          MEDORA Healthcare Ecosystem • Patient Master Index Validated
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printVisitTokenSlip(apptId) {
    const store = window.MedoraStore;
    const appt = store.getState().appointments.find(a => a.id === apptId) || store.getState().appointments[0];
    const fac = store.getActiveFacility();
    const qItem = store.getState().queue.find(q => q.patientId === appt.patientId) || {};
    const token = qItem.token || ('T-' + (appt.id ? appt.id.replace('APT-', '') : '101'));

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div class="slip-title">Patient Arrival Visit Token</div>
        </div>

        <div style="text-align:center; padding:12px; background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; margin-bottom:14px;">
          <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.08em; color:#777777;">Waiting Token Number</div>
          <div style="font-size:34px; font-weight:700; color:#111111; font-family:monospace;">${token}</div>
          <div style="font-size:12px; font-weight:600; color:#111111;">Arrival Verified at Front Desk</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient:</span>
          <span class="slip-val">${appt.patientName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">MRN:</span>
          <span class="slip-val text-mono">${appt.mrn || 'MRN-RECORD'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Doctor:</span>
          <span class="slip-val">${appt.doctorName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Department:</span>
          <span class="slip-val">${appt.department}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Scheduled Time:</span>
          <span class="slip-val">${appt.date} at ${appt.time}</span>
        </div>

        <div class="slip-footer">
          Please be seated in Lounge Waiting Bay 1. Doctor will call your token shortly.
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printQueueSlip(token) {
    const store = window.MedoraStore;
    const item = store.getState().queue.find(q => q.token === token) || { token, patientName: 'Walk-in Patient', department: 'General Medicine' };
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip" style="max-width:360px;">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div class="slip-title">Front-Desk Triage Token</div>
        </div>

        <div style="text-align:center; padding:16px 10px; background:#F5F5F5; border:2px solid #111111; border-radius:8px; margin-bottom:14px;">
          <div style="font-size:11px; text-transform:uppercase; font-weight:600;">Queue Token</div>
          <div style="font-size:42px; font-weight:800; font-family:monospace; line-height:1.1; margin:4px 0;">${item.token}</div>
          <div style="font-size:13px; font-weight:600;">${item.department}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient:</span>
          <span class="slip-val">${item.patientName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Time Issued:</span>
          <span class="slip-val">20-Nov-2026 ${new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
        </div>

        <div class="slip-footer">
          Watch the digital displays in the patient lounge for your token call.
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printReceiptSlip(invoiceId) {
    const store = window.MedoraStore;
    const inv = store.getState().invoices.find(i => i.id === invoiceId) || store.getState().invoices[0];
    const fac = store.getActiveFacility();
    const hasDiscount = inv.discountAmount && inv.discountAmount > 0;

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">Patient Financial Accounts • Cashier Desk</div>
          <div class="slip-title">Official Payment Receipt</div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:12px;">
          <div><strong>Receipt Ref:</strong> REC-${inv.id.replace('INV-', '')}</div>
          <div><strong>Date:</strong> ${inv.date}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val">${inv.patientName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">MRN:</span>
          <span class="slip-val text-mono">${inv.mrn}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Billing Type / Service:</span>
          <span class="slip-val">${inv.billingType}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Payment Method:</span>
          <span class="slip-val">${inv.paymentMethod}</span>
        </div>
        ${hasDiscount ? `
        <div class="slip-row">
          <span class="slip-label">Base Fee:</span>
          <span class="slip-val">GHS ${(inv.subtotalAmount || (inv.totalAmount + inv.discountAmount)).toFixed(2)}</span>
        </div>
        <div class="slip-row" style="color:#DC2626;">
          <span class="slip-label">Authorized Discount:</span>
          <span class="slip-val">- GHS ${inv.discountAmount.toFixed(2)} (${inv.discountReason || 'Authorized'})</span>
        </div>
        ` : ''}

        <div class="slip-total-box">
          <span>Amount Paid:</span>
          <span>GHS ${inv.paidAmount.toFixed(2)}</span>
        </div>

        <div style="font-size:11.5px; color:#777777; margin-top:8px; display:flex; justify-content:space-between;">
          <span>Remaining Balance:</span>
          <span>GHS ${inv.outstandingAmount.toFixed(2)}</span>
        </div>

        <div class="slip-footer">
          Cashier: ${store.getState().receptionist.name} (${store.getState().receptionist.staffId}) • Thank you for choosing MEDORA Healthcare.
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printInvoiceSlip(invoiceId) {
    const store = window.MedoraStore;
    const inv = store.getState().invoices.find(i => i.id === invoiceId) || store.getState().invoices[0];
    const fac = store.getActiveFacility();
    const hasDiscount = inv.discountAmount && inv.discountAmount > 0;

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div class="slip-title">Patient Fee Invoice</div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:12px;">
          <div><strong>Invoice #:</strong> ${inv.id}</div>
          <div><strong>Date:</strong> ${inv.date}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Billed To:</span>
          <span class="slip-val">${inv.patientName} (${inv.mrn})</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Service Fee:</span>
          <span class="slip-val">${inv.billingType}</span>
        </div>
        ${hasDiscount ? `
        <div class="slip-row">
          <span class="slip-label">Base Service Rate:</span>
          <span class="slip-val">GHS ${(inv.subtotalAmount || (inv.totalAmount + inv.discountAmount)).toFixed(2)}</span>
        </div>
        <div class="slip-row" style="color:#DC2626;">
          <span class="slip-label">Authorized Discount:</span>
          <span class="slip-val">- GHS ${inv.discountAmount.toFixed(2)} (${inv.discountReason || 'Authorized'})</span>
        </div>
        ` : ''}

        <div class="slip-total-box">
          <span>Total Payable:</span>
          <span>GHS ${inv.totalAmount.toFixed(2)}</span>
        </div>

        <div class="slip-footer">
          Please settle at any hospital cashier desk or via Mobile Money to Till 88201.
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printAdmissionSlip(admissionId) {
    const store = window.MedoraStore;
    const adm = store.getState().admissions.find(a => a.id === admissionId) || store.getState().admissions[0];
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div class="slip-title">Inpatient Admission Authorization Form</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Admission ID:</span>
          <span class="slip-val text-mono">${adm.id}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val">${adm.patientName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Admission Category:</span>
          <span class="slip-val">${adm.type}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Assigned Ward:</span>
          <span class="slip-val">${adm.ward}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Room & Bed:</span>
          <span class="slip-val">${adm.room} — ${adm.bed}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Care Program Enrollment:</span>
          <span class="slip-val">${adm.careProgram || 'Standard Inpatient (Not Enrolled)'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Guardian / Emergency Contact:</span>
          <span class="slip-val">${adm.guardian} (${adm.emergencyContactVerified !== false ? 'Verified' : 'Pending Verification'})</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Admission Timestamp:</span>
          <span class="slip-val">${adm.admissionDate}</span>
        </div>

        <div class="slip-footer">
          Issued by Central Patient Access & Admissions Desk • St. Jude Medical Center
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printReferralLetter(refId) {
    const store = window.MedoraStore;
    const ref = store.getState().referrals.find(r => r.id === refId) || store.getState().referrals[0];
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip" style="max-width:600px;">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">Patient Access & Referral Coordination Center</div>
          <div class="slip-title">Patient Referral Transfer Intake Document</div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:14px; font-size:12px;">
          <div><strong>Referral ID:</strong> ${ref.id}</div>
          <div><strong>Intake Date:</strong> ${ref.receivedDate}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val">${ref.patientName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Originating Healthcare Facility:</span>
          <span class="slip-val">${ref.referringFacility}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Referring Medical Officer:</span>
          <span class="slip-val">${ref.referringDoctor}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Target Specialty Clinic:</span>
          <span class="slip-val">${ref.referredDepartment}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Scheduled Appointment Status:</span>
          <span class="slip-val">${ref.appointmentStatus}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Administrative Notes:</span>
          <span class="slip-val">${ref.administrativeNotes}</span>
        </div>

        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px; margin-top:16px; font-size:11.5px; color:#777777;">
          <strong>Clinical Diagnosis Protected:</strong> Medical treatment notes and diagnostic test results contained in the originating physician's sealed referral packet are confidential and forwarded directly to the consulting specialist.
        </div>

        <div class="slip-footer">
          Authenticated by Olivia Carter (REC-2026-014) • Front Desk Referral Desk
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function downloadReferralPDF(refId) {
    components.showToast(`Generating official PDF for Referral ${refId}...`, 'info');
    setTimeout(() => {
      printReferralLetter(refId);
    }, 400);
  }

  function printLabSlip(bookingId) {
    const store = window.MedoraStore;
    const lab = store.getState().labAppointments.find(l => l.bookingId === bookingId) || store.getState().labAppointments[0];
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">Clinical Pathology & Phlebotomy Access Services</div>
          <div class="slip-title">Official Laboratory Request & Collection Form</div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:12px;">
          <div><strong>Booking ID:</strong> ${lab.bookingId}</div>
          <div><strong>Request Ref:</strong> ${lab.authRequestRef || lab.requestRef}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val">${lab.patientName}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">MRN:</span>
          <span class="slip-val text-mono">${lab.mrn}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Medora Health ID:</span>
          <span class="slip-val text-mono">${lab.healthId || 'MID-GH-ONFILE'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Appointment Time:</span>
          <span class="slip-val">${lab.appointmentDate}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Collection Mode:</span>
          <span class="slip-val"><strong>${lab.collectionType}</strong></span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Collection Location / Address:</span>
          <span class="slip-val">${lab.collectionLocation}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Ordering Physician:</span>
          <span class="slip-val">${lab.orderingDoctor || 'Attending Physician'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Preparation & Fasting Protocol:</span>
          <span class="slip-val">${lab.prepNotice || lab.note || 'Standard protocol verified.'}</span>
        </div>

        <div style="background:#F5F5F5; border:1px solid #DDD; padding:10px; border-radius:4px; margin-top:14px; font-size:11px; color:#555;">
          <strong>Diagnostic Privacy Notice:</strong> Laboratory test results, diagnostic interpretations, and pathology numbers are confidential medical records masked from administrative desks and transmitted securely to the ordering clinician.
        </div>

        <div class="slip-footer">
          Authenticated by Central Reception Desk (${store.getState().receptionist.name}) • Present this request form at specimen intake.
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printCareScheduleSlip(progRef) {
    const store = window.MedoraStore;
    const prog = (store.getState().carePrograms || []).find(p => p.id === progRef || p.programRef === progRef || p.patientId === progRef) || (store.getState().carePrograms || [])[0];
    if (!prog) return;
    const fac = store.getActiveFacility() || { name: 'St. Jude Medical Center' };
    const patient = (store.getState().patients || []).find(p => p.id === prog.patientId || p.mrn === prog.mrn) || {};
    const appts = (store.getFacilityAppointments ? store.getFacilityAppointments() : (store.getState().appointments || []))
      .filter(a => a.patientId === prog.patientId && (a.type === 'Care Program Appointment' || (a.notes && a.notes.includes(prog.programName)) || a.status !== 'Cancelled'));

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">Institutional Care Management & Chronic Disease Coordination</div>
          <div class="slip-title">Official Care Program Enrollment & Schedule Slip</div>
        </div>

        <div style="text-align:center; padding:10px; background:#F5F5F5; border-radius:4px; margin-bottom:12px;">
          <div style="font-size:11px; text-transform:uppercase; color:#666; font-weight:600;">Care Program Cohort</div>
          <div style="font-size:16px; font-weight:700; color:#111;">${prog.programName}</div>
          <div style="font-size:12px; font-weight:600; color:var(--primary, #0D9488); margin-top:2px;">Track: ${prog.stage || 'Maintenance Phase'} • Status: ${prog.status || 'Active Enrolled'}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Program Reference:</span>
          <span class="slip-val text-mono"><strong>${prog.id || prog.programRef || 'CP-101'}</strong></span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Patient Full Name:</span>
          <span class="slip-val"><strong>${prog.patientName}</strong></span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Medical Record Number (MRN):</span>
          <span class="slip-val text-mono">${prog.mrn || patient.mrn || 'N/A'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Medora Health ID:</span>
          <span class="slip-val text-mono">${patient.healthId || 'MID-GH-829410'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Enrollment Date:</span>
          <span class="slip-val">${prog.enrollmentDate || prog.enrolledDate || 'N/A'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Care Coordinator / Clinician:</span>
          <span class="slip-val">${prog.coordinator || prog.assignedDoctor || 'Care Management Team'}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Next Scheduled Review:</span>
          <span class="slip-val" style="font-weight:700;">${prog.nextReviewDate || 'Scheduled Today'}</span>
        </div>

        ${appts.length > 0 ? `
          <div style="margin-top:14px; border-top:1px dashed #DDDDDD; padding-top:10px;">
            <div style="font-weight:700; font-size:11.5px; text-transform:uppercase; color:#444444; margin-bottom:6px;">Scheduled Review Consultations:</div>
            ${appts.map(a => `
              <div style="display:flex; justify-content:space-between; font-size:11.5px; padding:3px 0;">
                <span>• ${a.date} at ${a.time} (${a.doctorName})</span>
                <span style="font-weight:600;">${a.status}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div style="margin-top:14px; padding:8px 10px; background:#FAFAFA; border:1px solid #E5E7EB; border-radius:4px; font-size:11px; color:#555555;">
          <strong>Front Desk Guidance:</strong> Please present this schedule slip at reception check-in desk for priority arrival verification and care pathway token generation.
        </div>

        <div class="slip-footer">
          Care journey schedule coordinated by Patient Access Desk • Authenticated by ${store.getState().receptionist ? store.getState().receptionist.name : 'Front Desk Operations'}
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function printConsentForm(consentId) {
    components.showToast('Generating official blank institutional consent template...', 'info');
    const store = window.MedoraStore;
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div class="slip-title">Institutional Patient Consent & Authorization</div>
        </div>

        <p style="font-size:12.5px; line-height:1.6; margin-bottom:14px;">
          I hereby grant consent to ${fac.name} to perform routine medical examinations, diagnostic assessments, and administrative healthcare records processing in accordance with national healthcare privacy standards.
        </p>

        <div style="margin-top:30px; display:flex; justify-content:space-between; border-top:1px dashed #DDDDDD; padding-top:14px; font-size:12px;">
          <div>
            <div>Patient / Guardian Signature: _______________________</div>
            <div style="margin-top:4px; color:#777777;">Date: 20-Nov-2026</div>
          </div>
          <div>
            <div>Witness / Receptionist: Olivia Carter (REC-2026-014)</div>
            <div style="margin-top:4px; color:#777777;">Front Desk Operations</div>
          </div>
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  // Quick action helpers
  function openBookForPatient(patientId) {
    openBookAppointmentModal(patientId);
  }

  function openBookForDoctor(doctorId) {
    openBookAppointmentModal(null, doctorId);
  }

  function openBookSlotModal(doctorId, slot) {
    openBookAppointmentModal(null, doctorId, slot);
  }

  function openBookForDepartment(deptName) {
    openBookAppointmentModal(null, null);
  }

  function openEditPatientModal(patientId) {
    const store = window.MedoraStore;
    const patient = store.getState().patients.find(p => p.id === patientId);
    if (!patient) return;

    const emer = patient.emergencyContact || {};
    const ins = patient.insurance || {};

    const bodyHtml = `
      <form id="edit-patient-form">
        <!-- Read-Only Permanent Identifiers -->
        <div style="background:#F5F5F5; padding:10px 14px; border-radius:var(--border-radius); border:1px solid #DDDDDD; display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
          <div>
            <span style="font-size:11px; text-transform:uppercase; color:#666666; font-weight:600;">Permanent Identifiers (Read-Only)</span>
            <div style="display:flex; gap:12px; margin-top:2px; align-items:center;">
              <span style="font-weight:700; font-size:13px; font-family:monospace; color:#111111;">MRN: ${patient.mrn}</span>
              <span style="color:#CCCCCC;">|</span>
              <span style="font-weight:700; font-size:13px; font-family:monospace; color:#111111;">Health ID: ${patient.healthId || 'MID-GH-829104'}</span>
            </div>
          </div>
          <span class="badge badge-neutral" style="font-size:10.5px;">Immutable System ID</span>
        </div>

        <div class="registration-section-header" style="margin-top:0;">
          ${icons.get('user')} Personal & Contact Information
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Full Patient Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="edit-p-name" value="${patient.name}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Mobile Phone Number <span class="required">*</span></label>
            <input type="text" class="form-control" id="edit-p-phone" value="${patient.phone || ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" class="form-control" id="edit-p-email" value="${patient.email || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Residential Address</label>
            <input type="text" class="form-control" id="edit-p-address" value="${patient.address || ''}" />
          </div>
        </div>

        <div class="registration-section-header">
          ${icons.get('phone')} Emergency Contact
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Emergency Contact Name</label>
            <input type="text" class="form-control" id="edit-p-emer-name" value="${emer.name || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Relationship</label>
            <input type="text" class="form-control" id="edit-p-emer-rel" value="${emer.relationship || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Emergency Phone</label>
            <input type="text" class="form-control" id="edit-p-emer-phone" value="${emer.phone || ''}" />
          </div>
        </div>

        <div class="registration-section-header">
          ${icons.get('fileText')} Insurance & Coverage
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Insurance Provider</label>
            <input type="text" class="form-control" id="edit-p-ins-provider" value="${ins.provider || patient.insuranceProvider || 'Self-Pay / Direct Deposit'}" />
          </div>
          <div class="form-group">
            <label class="form-label">Policy / Member ID</label>
            <input type="text" class="form-control" id="edit-p-ins-policy" value="${ins.policyNumber || patient.policyNumber || 'N/A'}" />
          </div>
        </div>
      </form>
    `;

    components.showModal({
      title: `Edit Administrative Profile — ${patient.name}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-edit-patient">Save Demographic Changes</button>
      `,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-save-edit-patient').onclick = () => {
      const name = document.getElementById('edit-p-name').value.trim();
      const phone = document.getElementById('edit-p-phone').value.trim();
      const email = document.getElementById('edit-p-email').value.trim();
      const address = document.getElementById('edit-p-address').value.trim();
      const emerName = document.getElementById('edit-p-emer-name').value.trim();
      const emerRel = document.getElementById('edit-p-emer-rel').value.trim();
      const emerPhone = document.getElementById('edit-p-emer-phone').value.trim();
      const insProvider = document.getElementById('edit-p-ins-provider').value.trim();
      const insPolicy = document.getElementById('edit-p-ins-policy').value.trim();

      if (!name) {
        components.showToast('Patient name is required.', 'error');
        return;
      }

      store.updatePatient(patientId, {
        name,
        phone,
        email,
        address,
        emergencyContact: {
          name: emerName,
          relationship: emerRel,
          phone: emerPhone
        },
        insurance: {
          ...patient.insurance,
          provider: insProvider,
          policyNumber: insPolicy
        }
      });

      components.closeModal();
      components.showToast(`Administrative details updated for ${name}.`, 'success');

      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }
    };
  }

  function openScheduleReferralModal(refId) {
    const store = window.MedoraStore;
    const ref = store.getState().referrals.find(r => r.id === refId);
    if (!ref) return;

    const allDoctors = store.getFacilityDoctors();
    const deptDoctors = allDoctors.filter(d => d.department === ref.referredDepartment);
    const candidateDoctors = deptDoctors.length ? deptDoctors : allDoctors;
    const today = new Date().toISOString().substring(0, 10);

    const bodyHtml = `
      <form id="schedule-referral-form">
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; padding:12px 14px; border-radius:4px; margin-bottom:14px; font-size:12.5px;">
          <div><strong>Referral Intake Reference:</strong> <span class="text-mono">${ref.id}</span></div>
          <div style="margin-top:2px;">Referred Patient: <strong>${ref.patientName}</strong> (${ref.patientId || 'MRN on file'})</div>
          <div style="margin-top:2px;">Originating Clinic: <strong>${ref.referringFacility}</strong> • Referring: <strong>${ref.referringDoctor || 'Medical Officer'}</strong></div>
          <div style="margin-top:2px;">Target Specialty Department: <span class="badge badge-neutral">${ref.referredDepartment}</span></div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Consulting Specialist <span class="required">*</span></label>
            <select class="form-control" id="ref-schedule-doctor" required>
              ${candidateDoctors.map(d => `<option value="${d.id}" data-name="${d.name}">${d.name} (${d.department}) — Availability: ${d.status || 'Active'}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Appointment Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="ref-schedule-date" value="${today}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Time Slot <span class="required">*</span></label>
            <select class="form-control" id="ref-schedule-time" required>
              <option value="09:00 AM">09:00 AM - 09:30 AM</option>
              <option value="10:00 AM" selected>10:00 AM - 10:30 AM</option>
              <option value="11:30 AM">11:30 AM - 12:00 PM</option>
              <option value="02:00 PM">02:00 PM - 02:30 PM</option>
              <option value="03:30 PM">03:30 PM - 04:00 PM</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Consultation Channel</label>
            <select class="form-control" id="ref-schedule-type">
              <option value="Specialist Referral Consultation">In-Person Specialist Consultation</option>
              <option value="Teleconsultation Review">Teleconsultation Multi-Disciplinary Review</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Specialist Handover & Coordination Notes</label>
          <textarea class="form-control" id="ref-schedule-notes" rows="2" placeholder="Notes for consulting physician regarding external referral packet...">${ref.administrativeNotes || ''}</textarea>
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-confirm-schedule-ref">
        ${icons.get('check')} Confirm & Generate PDF Letter
      </button>
    `;

    components.showModal({
      title: 'Schedule Referred Appointment',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-schedule-ref').onclick = () => {
      const docSel = document.getElementById('ref-schedule-doctor');
      const docId = docSel.value;
      const docName = docSel.options[docSel.selectedIndex].getAttribute('data-name');
      const date = document.getElementById('ref-schedule-date').value;
      const time = document.getElementById('ref-schedule-time').value;
      const type = document.getElementById('ref-schedule-type').value;
      const notes = document.getElementById('ref-schedule-notes').value;

      if (!date) {
        components.showToast('Please select an appointment date.', 'error');
        return;
      }

      // 1. Create Appointment
      const newAppt = store.bookAppointment({
        patientId: ref.patientId,
        patientName: ref.patientName,
        doctorId: docId,
        doctorName: docName,
        department: ref.referredDepartment,
        date,
        time,
        type,
        notes: `Referred from ${ref.referringFacility} (${ref.id}). ${notes}`
      });

      // 2. Update Referral record
      ref.appointmentStatus = 'Scheduled';
      ref.status = 'Scheduled';
      ref.scheduledDate = date;
      ref.scheduledTime = time;
      ref.scheduledDoctor = docName;
      ref.appointmentId = newAppt.id;
      ref.administrativeNotes = notes;

      store.addAuditLog('Referral Coordination', 'Schedule Referred Appointment', `${ref.id} (${ref.patientName})`, `Booked with ${docName} on ${date}`);
      store.save();

      components.closeModal();
      components.showToast(`Referred appointment confirmed (${newAppt.id})! Generating updated PDF letter...`, 'success');
      printReferralLetter(ref.id);

      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }
    };
  }

  function openUpdateReferralStatusModal(refId) {
    const store = window.MedoraStore;
    const ref = store.getState().referrals.find(r => r.id === refId);
    if (!ref) return;

    const currentStatus = ref.status || ref.appointmentStatus || 'Received';

    components.showModal({
      title: `Track & Update Referral Status — ${ref.id}`,
      bodyHtml: `
        <div>
          <div style="background:#F8FAFC; border:1px solid #E2E8F0; padding:12px; border-radius:4px; margin-bottom:14px; font-size:12.5px;">
            <div>Patient: <strong>${ref.patientName}</strong> • Facility: <strong>${ref.referringFacility}</strong></div>
            <div style="margin-top:2px;">Specialty Department: <strong>${ref.referredDepartment}</strong></div>
          </div>
          <div class="form-group">
            <label class="form-label">Current Pipeline Status</label>
            <select class="form-control" id="ref-status-select">
              <option value="Pending Scheduling" ${currentStatus === 'Pending Scheduling' ? 'selected' : ''}>Pending Scheduling</option>
              <option value="Scheduled" ${currentStatus === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="In Consultation" ${currentStatus === 'In Consultation' ? 'selected' : ''}>In Consultation</option>
              <option value="Completed" ${currentStatus === 'Completed' ? 'selected' : ''}>Completed (Seen by Specialist)</option>
              <option value="Transferred" ${currentStatus === 'Transferred' ? 'selected' : ''}>Transferred / Rerouted</option>
              <option value="Cancelled" ${currentStatus === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Tracking / Coordination Note</label>
            <textarea class="form-control" id="ref-tracking-note" rows="2" placeholder="Record tracking progress, communication with referring center, or specialist feedback...">${ref.administrativeNotes || ''}</textarea>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-ref-status">
          ${icons.get('check')} Update Status
        </button>
      `
    });

    document.getElementById('btn-save-ref-status').onclick = () => {
      const newStatus = document.getElementById('ref-status-select').value;
      const note = document.getElementById('ref-tracking-note').value;

      ref.status = newStatus;
      ref.appointmentStatus = newStatus;
      ref.administrativeNotes = note;

      store.addAuditLog('Referral Coordination', 'Track Referral Status', `${ref.id} (${ref.patientName})`, `Status: ${newStatus}`);
      store.save();

      components.closeModal();
      components.showToast(`Referral ${ref.id} updated to ${newStatus}.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }
    };
  }

  function openAssignDoctorModal(walkinId) {
    const store = window.MedoraStore;
    const wlk = store.getState().walkins.find(w => w.id === walkinId || w.token === walkinId);
    if (!wlk) return;

    const doctors = store.getFacilityDoctors();
    const bodyHtml = `
      <div class="form-group">
        <label class="form-label">Select Doctor for Token ${wlk.token} (${wlk.patientName})</label>
        <select class="form-control" id="reassign-doc-select">
          ${doctors.map(d => `<option value="${d.id}" data-name="${d.name}">${d.name} (${d.department})</option>`).join('')}
        </select>
      </div>
    `;

    components.showModal({
      title: 'Assign Doctor to Walk-in',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-reassign">Assign Doctor</button>
      `
    });

    document.getElementById('btn-confirm-reassign').onclick = () => {
      const docSel = document.getElementById('reassign-doc-select');
      const docId = docSel.value;
      const docName = docSel.options[docSel.selectedIndex].getAttribute('data-name');
      wlk.doctorId = docId;
      wlk.doctorName = docName;
      const qItem = store.getState().queue.find(q => q.token === wlk.token);
      if (qItem) {
        qItem.doctorId = docId;
        qItem.doctorName = docName;
      }
      store.addAuditLog('Walk-in Management', 'Reassign Doctor', `Token ${wlk.token}`, `Assigned to ${docName}`);
      components.closeModal();
      components.showToast(`Doctor ${docName} assigned to Token ${wlk.token}`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
        window.MedoraRouter.navigate();
      }
    };
  }

  function markWalkinCompleted(walkinId) {
    const store = window.MedoraStore;
    const wlk = store.getState().walkins.find(w => w.id === walkinId || w.token === walkinId);
    if (wlk) {
      wlk.status = 'Completed';
      store.updateQueueStatus(wlk.token, 'Completed');
      components.showToast(`Walk-in visit ${wlk.token} marked as completed!`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
        window.MedoraRouter.navigate();
      }
    }
  }

  function cancelAppointmentAction(apptId) {
    const store = window.MedoraStore;
    store.cancelAppointment(apptId, 'Front Desk Request');
    components.showToast(`Appointment ${apptId} has been cancelled. Slot released.`, 'warning');
    if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
      window.MedoraRouter.navigate();
    }
  }

  function confirmAppointmentAction(apptId) {
    const store = window.MedoraStore;
    store.confirmAppointment(apptId);
    components.showToast(`Appointment ${apptId} has been confirmed!`, 'success');
    if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
      window.MedoraRouter.navigate();
    }
  }

  function viewDoctorAvailabilityModal(doctorId) {
    const store = window.MedoraStore;
    const doc = store.getState().doctors.find(d => d.id === doctorId) || store.getFacilityDoctors()[0];
    if (!doc) return;

    const allSlots = doc.slots || ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '01:30 PM', '02:00 PM', '02:30 PM'];
    const booked = doc.bookedSlots || [];
    const availCount = allSlots.length - booked.length;

    const bodyHtml = `
      <div style="margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div>
            <h3 style="font-size:16px; font-weight:700; margin:0;">${doc.name}</h3>
            <p style="font-size:12.5px; color:var(--text-secondary); margin:2px 0 0 0;">${doc.specialty || doc.department} • ${doc.department}</p>
          </div>
          <span class="badge ${doc.status === 'Available' ? 'badge-success' : 'badge-warning'}">
            ${doc.status}
          </span>
        </div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:4px; padding:10px 12px; font-size:12px;">
          <div><strong>Consulting Room:</strong> ${doc.room || 'Suite 101'}</div>
          <div><strong>Consultation Hours:</strong> ${doc.hours || '08:00 AM – 04:00 PM'}</div>
          <div style="margin-top:4px;"><strong>Availability:</strong> ${availCount} of ${allSlots.length} consultation slots open</div>
        </div>
      </div>

      <div style="font-weight:700; font-size:12px; text-transform:uppercase; margin-bottom:8px; color:var(--text-secondary);">
        Consultation Time Slots
      </div>
      <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;">
        ${allSlots.map(slot => {
          const isBooked = booked.includes(slot);
          return `
            <div style="border:1px solid ${isBooked ? '#CCCCCC' : '#DDDDDD'}; background:${isBooked ? '#EEEEEE' : '#FFFFFF'}; padding:8px 10px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; font-weight:600; color:${isBooked ? '#777777' : '#111111'};">${slot}</span>
              ${isBooked ? `
                <span class="badge badge-neutral" style="font-size:10px;">Booked</span>
              ` : `
                <button class="btn btn-primary btn-sm" style="font-size:11px; padding:2px 8px;" onclick="MedoraComponents.closeModal(); MedoraActions.openBookSlotModal('${doc.id}', '${slot}');">
                  Book Slot
                </button>
              `}
            </div>
          `;
        }).join('')}
      </div>
    `;

    components.showModal({
      title: `Doctor Availability — ${doc.name}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openBookAppointmentModal(null, '${doc.id}');">Book Consultation</button>
      `
    });
  }

  function prioritizeEmergencyAction(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token);
    const patName = qItem ? qItem.patientName : 'Patient';
    store.updateQueuePriority(token, 'Emergency');
    components.showToast(`Token ${token} (${patName}) escalated to EMERGENCY priority. Moved to front of queue!`, 'warning');
    if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
      window.MedoraRouter.navigate();
    }
  }

  function openAssignPriorityModal(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token) || {};
    const currentPrio = qItem.priority || 'Routine';

    const bodyHtml = `
      <div class="form-group">
        <label class="form-label">Triage Priority for Token <strong>${token}</strong> (${qItem.patientName || 'Patient'})</label>
        <select class="form-control" id="select-new-priority">
          <option value="Routine" ${currentPrio === 'Routine' ? 'selected' : ''}>Routine Intake (Standard Waiting List)</option>
          <option value="Priority" ${currentPrio === 'Priority' || currentPrio === 'Urgent' ? 'selected' : ''}>Priority Attention (Accelerated Queue)</option>
          <option value="Emergency" ${currentPrio === 'Emergency' ? 'selected' : ''}>Emergency Triage (Immediate Clinical Attention)</option>
        </select>
        <div class="form-hint" style="margin-top:8px;">Emergency priority reflects an administrative flag for front-desk triage and nursing coordination.</div>
      </div>
      ${currentPrio !== 'Emergency' ? `
        <div style="margin-top:14px; padding:12px; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; display:flex; align-items:center; justify-content:space-between;">
          <div>
            <div style="font-weight:600; font-size:12.5px; color:#991B1B;">Immediate Emergency Triage</div>
            <div style="font-size:11px; color:#B91C1C;">Escalates patient directly to top of doctor queue.</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" style="background:#DC2626; border-color:#DC2626; color:#FFFFFF;" id="btn-escalate-emergency">
            Set Emergency
          </button>
        </div>
      ` : ''}
    `;

    components.showModal({
      title: `Assign Queue Priority — ${token}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-priority">Update Priority</button>
      `
    });

    const escalateBtn = document.getElementById('btn-escalate-emergency');
    if (escalateBtn) {
      escalateBtn.onclick = () => {
        components.closeModal();
        prioritizeEmergencyAction(token);
      };
    }

    document.getElementById('btn-save-priority').onclick = () => {
      const newPrio = document.getElementById('select-new-priority').value;
      store.updateQueuePriority(token, newPrio);
      components.closeModal();
      components.showToast(`Token ${token} priority updated to ${newPrio}.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
        window.MedoraRouter.navigate();
      }
    };
  }

  function markNotificationReadAction(id) {
    window.MedoraStore.markNotificationRead(id);
    window.MedoraComponents.showToast('Notification marked as read.', 'success');
    if (window.MedoraRouter && window.MedoraRouter.navigate) {
      window.MedoraRouter.navigate();
    }
  }

  function acknowledgeAlertAction(id) {
    window.MedoraStore.acknowledgeAlert(id);
    window.MedoraComponents.showToast('Alert acknowledged & recorded to audit log.', 'success');
    if (window.MedoraRouter && window.MedoraRouter.navigate) {
      window.MedoraRouter.navigate();
    }
  }

  function openNotificationDetailsModal(id) {
    const store = window.MedoraStore;
    const notifs = store.getFacilityNotifications ? store.getFacilityNotifications() : [];
    const notif = notifs.find(n => n.id === id) || (store.getState().notifications || []).find(n => n.id === id);
    if (!notif) return;

    const patients = store.getState().patients || [];
    const consentRecords = store.getFacilityConsentRecords ? store.getFacilityConsentRecords() : [];
    const patient = patients.find(p => p.id === notif.patientId || p.mrn === notif.mrn);
    const consent = consentRecords.find(c => c.patientId === notif.patientId || c.mrn === notif.mrn);
    const isRestricted = (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
                         (consent && (consent.status === 'Restricted' || consent.privacyRestricted)) ||
                         notif.privacyRestricted;

    const displayTitle = isRestricted ? '[Restricted Category — Active Consent Restriction]' : notif.title;
    const displayDesc = isRestricted ? '[Restricted Category — Clinical details masked per active patient privacy preferences]' : notif.desc;
    const displayPatientName = isRestricted ? '[Restricted Patient — Consent Masked]' : (notif.patientName || (patient ? patient.name : 'Not Applicable'));

    components.showModal({
      title: `Notification Details — ${notif.id}`,
      bodyHtml: `
        ${isRestricted ? `
          <div style="background:#FEF3C7; border:1px solid #FCD34D; border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12px; color:#92400E; display:flex; align-items:center; gap:8px;">
            ${icons.get('shieldCheck')}
            <span><strong>ACTIVE PATIENT CONSENT RESTRICTION:</strong> This notification references a patient with active privacy restrictions. Sensitive clinical categories and patient identifiers are masked in compliance with healthcare data protection policies.</span>
          </div>
        ` : ''}

        <div style="background:#F9FAFB; padding:12px 14px; border-radius:6px; border:1px solid #E5E7EB; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-weight:700; font-size:14px; color:#111827;">${displayTitle}</div>
              <div style="font-size:12px; color:#6B7280; margin-top:3px;">${notif.time} • Alert ID: <strong class="text-mono">${notif.id}</strong></div>
            </div>
            <div>
              <span class="badge ${notif.priority === 'Critical' || notif.type === 'Priority Alert' ? 'badge-critical' : notif.priority === 'High' ? 'badge-warning' : 'badge-neutral'}">
                ${notif.priority || notif.type || 'Operational'}
              </span>
            </div>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Category</label>
            <input type="text" class="form-control" value="${isRestricted ? '[Restricted Category]' : (notif.category || notif.type || 'General')}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Urgency Routing Rule</label>
            <input type="text" class="form-control" value="${notif.priority || 'Routine Priority'}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Associated Patient</label>
            <input type="text" class="form-control" value="${displayPatientName}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Read / Acknowledged Status</label>
            <input type="text" class="form-control" value="${notif.read ? 'Read' : 'Unread'} • ${notif.acknowledged ? 'Acknowledged' : 'Pending Acknowledgment'}" readonly style="background:#EEEEEE;" />
          </div>
        </div>

        <div style="background:#FAFAFA; border:1px solid #E5E7EB; border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; line-height:1.5; color:#374151;">
          <strong>Alert Detail:</strong><br/>
          ${displayDesc}
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!notif.read ? `
          <button class="btn btn-secondary" onclick="MedoraActions.markNotificationReadAction('${notif.id}'); MedoraComponents.closeModal();">
            ${icons.get('check')} Mark as Read
          </button>
        ` : ''}
        ${!notif.acknowledged && (notif.priority === 'Critical' || notif.type === 'Priority Alert') ? `
          <button class="btn btn-danger" onclick="MedoraActions.acknowledgeAlertAction('${notif.id}'); MedoraComponents.closeModal();">
            Acknowledge Alert
          </button>
        ` : ''}
        ${notif.relatedRoute ? `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); location.hash='#${notif.relatedRoute}';">
            View Related Record ${icons.get('arrowRight')}
          </button>
        ` : ''}
      `
    });
  }

  function openAuditDetailsModal(id) {
    const store = window.MedoraStore;
    const logs = store.getFacilityAuditLogs ? store.getFacilityAuditLogs() : [];
    const log = logs.find(l => l.id === id) || (store.getState().auditLogs || []).find(l => l.id === id);
    if (!log) return;

    components.showModal({
      title: `Audit Ledger Entry — ${log.id}`,
      bodyHtml: `
        <div style="background:#F9FAFB; padding:12px 14px; border-radius:6px; border:1px solid #E5E7EB; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:700; font-size:14px; color:#111827;">${log.action}</div>
              <div style="font-size:12px; color:#6B7280; margin-top:2px;">Event ID: <strong class="text-mono">${log.id}</strong> • Module: <strong>${log.module}</strong></div>
            </div>
            <div>
              <span class="badge ${log.outcome.toLowerCase().includes('success') || log.outcome.toLowerCase().includes('auth') || log.outcome.toLowerCase().includes('check') ? 'badge-success' : 'badge-neutral'}">
                ${log.outcome}
              </span>
            </div>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Timestamp (UTC / Local)</label>
            <input type="text" class="form-control text-mono" value="${log.timestamp}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Staff Actor</label>
            <input type="text" class="form-control" value="${log.staffName}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Station Terminal IP</label>
            <input type="text" class="form-control text-mono" value="192.168.1.14 (Front Desk Station 1)" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Record Reference</label>
            <input type="text" class="form-control text-mono" value="${log.recordRef}" readonly style="background:#EEEEEE;" />
          </div>
        </div>

        <div style="background:#F3F4F6; border:1px solid #D1D5DB; border-radius:6px; padding:10px 14px; font-size:11.5px; color:#4B5563;">
          <strong>Cryptographic Integrity Seal:</strong> <span class="text-mono">SHA256:${Math.abs(log.id.split('').reduce((a,b)=>{a=((a<<5)-a)+b.charCodeAt(0);return a&a},0)).toString(16).padStart(16, '0')}</span><br/>
          <strong>Governance Note:</strong> This audit ledger entry is read-only, append-only, and permanently immutable under St. Jude Medical Center compliance governance. No edit or delete operations are permitted.
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function updateQueueStatusAction(token, status) {
    window.MedoraStore.updateQueueStatus(token, status);
    window.MedoraComponents.showToast(`Token ${token} updated to ${status}.`, 'success');
    if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
      window.MedoraRouter.navigate();
    }
  }

  function openTransferQueueModal(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token);
    const doctors = store.getFacilityDoctors();
    const departments = store.getFacilityDepartments ? store.getFacilityDepartments() : [];

    const bodyHtml = `
      <form id="transfer-queue-form">
        <div style="background:#F5F5F5; padding:10px 14px; border-radius:4px; border:1px solid #DDDDDD; margin-bottom:14px;">
          <div style="font-weight:700; font-size:13px; color:#111111;">
            Transfer Token ${token} — ${qItem ? qItem.patientName : 'Patient'}
          </div>
          <div style="font-size:11.5px; color:#666666; margin-top:2px;">
            Current Queue: <strong>${qItem ? qItem.department : 'General'}</strong> • Assigned: ${qItem ? qItem.doctorName : 'Physician'}
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Destination Department / Queue <span class="required">*</span></label>
            <select class="form-control" id="transfer-queue-dept" required>
              <option value="General Outpatient">General Outpatient Clinic</option>
              <option value="Cardiology">Cardiology Specialty Clinic</option>
              <option value="Internal Medicine">Internal Medicine</option>
              <option value="Pediatrics">Pediatrics Clinic</option>
              <option value="Laboratory Services">Laboratory / Specimen Intake</option>
              <option value="Diagnostic Imaging">Diagnostic Imaging / X-Ray</option>
              <option value="Emergency & Observation">Emergency & Observation Triage</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Transfer Priority Level</label>
            <select class="form-control" id="transfer-queue-priority">
              <option value="Routine">Routine / Normal Queue Order</option>
              <option value="Priority">Priority (Next in line)</option>
              <option value="Emergency">Emergency / Immediate Triage</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Destination Doctor (Optional)</label>
            <select class="form-control" id="transfer-queue-doctor">
              <option value="">Auto-Assign Next Available Doctor</option>
              ${doctors.map(d => `
                <option value="${d.id}">${d.name} (${d.department})</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Transfer Reason <span class="required">*</span></label>
            <select class="form-control" id="transfer-queue-reason" required>
              <option value="Clinical Referral to Specialty">Clinical Referral to Specialty Clinic</option>
              <option value="Doctor Delayed / Schedule Change">Doctor Delayed / Schedule Change</option>
              <option value="Emergency Priority Escalation">Emergency Priority Escalation</option>
              <option value="Diagnostic / Laboratory Triage">Diagnostic / Laboratory Triage</option>
              <option value="Patient Request">Patient Request / Department Re-assignment</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-top:10px;">
          <label class="form-label">Receptionist Transfer Note</label>
          <input type="text" class="form-control" id="transfer-queue-note" placeholder="Optional notes for receiving nurse or clinician" />
        </div>
      </form>
    `;

    components.showModal({
      title: 'Transfer Patient to Another Queue',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-transfer-queue">
          ${icons.get('check')} Confirm Transfer
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-transfer-queue').onclick = () => {
      const dept = document.getElementById('transfer-queue-dept').value;
      const priority = document.getElementById('transfer-queue-priority').value;
      const docId = document.getElementById('transfer-queue-doctor').value;
      const reason = document.getElementById('transfer-queue-reason').value;
      const note = document.getElementById('transfer-queue-note').value.trim();

      const fullReason = note ? `${reason} — ${note}` : reason;
      store.transferQueue(token, dept, docId, fullReason, priority);
      components.closeModal();
      components.showToast(`Token ${token} transferred to ${dept} (${priority} Priority).`, 'success');

      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }
    };
  }

  function openCheckoutModal(apptId) {
    const store = window.MedoraStore;
    const appt = store.getState().appointments.find(a => a.id === apptId);
    if (!appt) return;
    const patient = store.getState().patients.find(p => p.id === appt.patientId) || {};
    const hasConsentRestrictions = (patient.consentRestrictions && patient.consentRestrictions.length > 0) || (patient.consentStatus === 'Restricted');

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:14px;">
          <div style="font-size:15px; font-weight:700;">${appt.patientName}</div>
          <div class="text-mono" style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Appointment Ref: ${appt.id} • ${appt.department} • Consulting Doctor: ${appt.doctorName}
          </div>
          ${hasConsentRestrictions ? `
            <div style="margin-top:10px; padding:8px 12px; background:#EFF6FF; border:1px solid #BFDBFE; border-radius:4px; font-size:11.5px; color:#1E40AF; display:flex; align-items:center; gap:8px;">
              <span class="badge badge-info" style="font-size:10px;">Consent Protected</span>
              <span>Active Privacy Restrictions Enforced. Category details masked as <strong>[Restricted Service]</strong>.</span>
            </div>
          ` : ''}
        </div>

        <div style="font-weight:700; font-size:13px; margin-bottom:10px; color:var(--text-primary);">
          Post-Consultation Departure Clearance Checklist
        </div>

        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          <div style="padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:600; font-size:12.5px;">Patient Identity Verification (Departure)</div>
              <div style="font-size:11px; color:var(--text-secondary);">${patient.ghanaCardId ? `Ghana Card: ${patient.ghanaCardId}` : 'Physical Identification'} • Health ID: ${patient.healthId || 'MID-GH-829410'} confirmed</div>
            </div>
            <span class="badge ${patient.identityStatus === 'Verified' ? 'badge-success' : 'badge-neutral'}">
              ${patient.identityStatus === 'Verified' ? 'Identity Verified' : 'Verified at Intake'}
            </span>
          </div>

          <div style="padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:600; font-size:12.5px;">Consent Status & Data Governance</div>
              <div style="font-size:11px; color:var(--text-secondary);">
                ${hasConsentRestrictions ? 'Active consent restrictions enforced — Clinical details masked as [Restricted Service]' : 'Outpatient clinical consent verified valid'}
              </div>
            </div>
            <span class="badge ${hasConsentRestrictions ? 'badge-warning' : 'badge-success'}">
              ${hasConsentRestrictions ? 'Consent Restricted (Protected)' : 'Consent Verified'}
            </span>
          </div>

          <div style="padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:600; font-size:12.5px;">Consultation Completion Status</div>
              <div style="font-size:11px; color:var(--text-secondary);">Clinical review finalized by ${appt.doctorName}</div>
            </div>
            <span class="badge badge-success">Completed</span>
          </div>

          <div style="padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:600; font-size:12.5px;">Billing & Co-Pay Clearance</div>
              <div style="font-size:11px; color:var(--text-secondary);">Consultation charges verified and settled</div>
            </div>
            <span class="badge badge-success">Cleared</span>
          </div>

          <div style="padding:10px 12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:600; font-size:12.5px;">Pharmacy & Lab Coordination</div>
              <div style="font-size:11px; color:var(--text-secondary);">Prescription guidance provided / specimen collected</div>
            </div>
            <span class="badge badge-neutral">Coordinated</span>
          </div>
        </div>
      </div>
    `;

    components.showModal({
      title: 'Complete Patient Visit Check-out',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-checkout">
          ${icons.get('check')} Finalize Check-out & Archive
        </button>
      `
    });

    document.getElementById('btn-confirm-checkout').onclick = () => {
      store.completeCheckout(apptId);
      components.closeModal();
      components.showToast(`Visit check-out finalized for ${appt.patientName}. Transferred to Queue History.`, 'success');
      window.MedoraRouter.navigate();
    };
  }

  function openBlockSlotModal(preselectedDocId = null, preselectedSlot = null) {
    const store = window.MedoraStore;
    const doctors = store.getFacilityDoctors();
    const defaultDoc = preselectedDocId ? doctors.find(d => d.id === preselectedDocId) || doctors[0] : doctors[0];

    const bodyHtml = `
      <form id="block-slot-form">
        <div style="background:#FFFBEB; border:1px solid #FCD34D; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:14px; display:flex; align-items:center; gap:8px;">
          <span class="badge badge-warning" style="font-size:10px;">Authorized Access</span>
          <span style="font-size:12px; color:#92400E;">Front-desk slot blocking prevents patient booking and holds consultation slots for emergency coverage or clinical conferences.</span>
        </div>

        <div class="form-group">
          <label class="form-label">Doctor Roster <span class="required">*</span></label>
          <select class="form-control" id="block-doc-select" required>
            ${doctors.map(d => `<option value="${d.id}" ${d.id === (defaultDoc ? defaultDoc.id : '') ? 'selected' : ''}>${d.name} (${d.department})</option>`).join('')}
          </select>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Consultation Slot to Block <span class="required">*</span></label>
            <select class="form-control" id="block-slot-select" required>
              <!-- Populated dynamically -->
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Effective Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="block-slot-date" value="${new Date().toISOString().split('T')[0]}" required />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Administrative Reason for Block <span class="required">*</span></label>
          <select class="form-control" id="block-reason-select" style="margin-bottom:8px;">
            <option value="Institutional Clinical Review / Grand Rounds">Institutional Clinical Review / Grand Rounds</option>
            <option value="Emergency Surgical Coverage">Emergency Surgical Coverage</option>
            <option value="Physician Academic & Training Leave">Physician Academic & Training Leave</option>
            <option value="Administrative Meeting / Department Committee">Administrative Meeting / Department Committee</option>
            <option value="Held for Urgent Triage Referral">Held for Urgent Triage Referral</option>
            <option value="Other">Other (Custom Specification)</option>
          </select>
          <input type="text" class="form-control" id="block-reason-custom" placeholder="Specify custom reason..." style="display:none;" />
        </div>
      </form>
    `;

    components.showModal({
      title: 'Block Doctor Consultation Slot (Authorized Clearance)',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-block-slot">
          ${icons.get('lock')} Confirm Authorized Block
        </button>
      `
    });

    const docSel = document.getElementById('block-doc-select');
    const slotSel = document.getElementById('block-slot-select');
    const reasonSel = document.getElementById('block-reason-select');
    const customReasonInput = document.getElementById('block-reason-custom');

    if (reasonSel) {
      reasonSel.onchange = () => {
        customReasonInput.style.display = reasonSel.value === 'Other' ? 'block' : 'none';
      };
    }

    function populateSlots() {
      if (!docSel || !slotSel) return;
      const docId = docSel.value;
      const doc = doctors.find(d => d.id === docId);
      const allSlots = (doc && doc.slots) ? doc.slots : ['08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM'];
      const booked = (doc && doc.bookedSlots) ? doc.bookedSlots : [];
      const avail = allSlots.filter(s => !booked.includes(s));
      slotSel.innerHTML = (avail.length > 0 ? avail : allSlots).map(s => `
        <option value="${s}" ${s === preselectedSlot ? 'selected' : ''}>${s} ${booked.includes(s) ? '(Already Booked/Blocked)' : '(Available)'}</option>
      `).join('');
    }

    if (docSel) {
      docSel.onchange = populateSlots;
      populateSlots();
    }

    const confirmBtn = document.getElementById('btn-confirm-block-slot');
    if (confirmBtn) {
      confirmBtn.onclick = () => {
        const docId = docSel.value;
        const doc = doctors.find(d => d.id === docId);
        const slot = slotSel.value;
        const reason = reasonSel.value === 'Other' ? (customReasonInput.value.trim() || 'Administrative Block') : reasonSel.value;

        store.blockDoctorSlot(docId, slot, reason);
        components.closeModal();
        components.showToast(`Consultation slot ${slot} for ${doc ? doc.name : 'Doctor'} blocked successfully.`, 'warning');

        if (window.MedoraRouter && window.MedoraRouter.refresh) {
          window.MedoraRouter.refresh();
        }
      };
    }
  }

  function openHolidayScheduleModal() {
    const store = window.MedoraStore;
    const fac = store.getActiveFacility();
    const doctors = store.getFacilityDoctors();

    const holidays = [
      { date: '2026-01-01', name: "New Year's Day", type: 'Public Statutory Holiday', policy: 'Emergency & Urgent Inpatient Care Only (Outpatient Closed)' },
      { date: '2026-03-06', name: 'Independence Day', type: 'National Holiday', policy: 'Half-Day Morning Emergency Outpatient (08:00 AM – 12:00 PM)' },
      { date: '2026-04-03', name: 'Good Friday', type: 'Religious Holiday', policy: 'Emergency Services 24/7; Routine Clinics Rescheduled' },
      { date: '2026-04-06', name: 'Easter Monday', type: 'Public Holiday', policy: 'Reduced Consultant Roster; Urgent Access Active' },
      { date: '2026-05-01', name: "Workers' Day / May Day", type: 'Public Holiday', policy: 'Inpatient Wards & Acute Triage Active; Elective Suspended' },
      { date: '2026-12-25', name: 'Christmas Day', type: 'Public Holiday', policy: 'Holiday On-Call Specialist Coverage Only' }
    ];

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; padding:12px 14px; border-radius:var(--border-radius); border:1px solid #DDDDDD; margin-bottom:16px;">
          <div style="font-weight:700; font-size:13.5px; color:#111111;">
            ${fac.name} — Institutional Holiday & Doctor Coverage Schedule
          </div>
          <div style="font-size:12px; color:#666666; margin-top:2px;">
            Calendar of statutory closures, reduced outpatient operating hours, and specialist on-call allocations.
          </div>
        </div>

        <div style="font-weight:700; font-size:12.5px; margin-bottom:10px; color:#111111; text-transform:uppercase; letter-spacing:0.04em;">
          Upcoming Facility Holiday Closures
        </div>

        <div class="table-responsive" style="margin-bottom:20px;">
          <table class="table" style="font-size:12px;">
            <thead>
              <tr>
                <th>Date</th>
                <th>Holiday Observance</th>
                <th>Classification</th>
                <th>Clinical Operating Policy</th>
              </tr>
            </thead>
            <tbody>
              ${holidays.map(h => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${h.date}</td>
                  <td style="font-weight:600; color:#111111;">${h.name}</td>
                  <td><span class="badge badge-neutral" style="font-size:10.5px;">${h.type}</span></td>
                  <td style="color:#555555; font-size:11.5px;">${h.policy}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div style="font-weight:700; font-size:12.5px; margin-bottom:10px; color:#111111; text-transform:uppercase; letter-spacing:0.04em;">
          Specialist On-Call & Holiday Coverage Roster
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
          ${doctors.map((d, i) => `
            <div style="background:#FFFFFF; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px;">
              <div style="font-weight:700; font-size:13px; color:#111111;">${d.name}</div>
              <div style="font-size:11px; color:#666666;">${d.department}</div>
              <div style="margin-top:6px; display:flex; align-items:center; justify-content:space-between;">
                <span class="badge ${i % 2 === 0 ? 'badge-success' : 'badge-warning'}" style="font-size:10px;">
                  ${i % 2 === 0 ? 'Primary On-Call' : 'Secondary Backup'}
                </span>
                <span style="font-size:11px; color:#777777;">Room ${d.room ? d.room.replace('Consulting Room ', '') : '1'}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    components.showModal({
      title: 'Facility Holiday & On-Call Coverage Schedule',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.showToast('Holiday coverage roster printed.', 'info'); MedoraComponents.closeModal();">
          ${icons.get('printer')} Print Holiday Notice
        </button>
      `,
      sizeClass: 'modal-lg'
    });
  }

  function openDepartmentDoctorsModal(deptId) {
    const store = window.MedoraStore;
    const dept = store.getState().departments.find(d => d.id === deptId) || {};
    const facilityDoctors = store.getFacilityDoctors();
    const docs = facilityDoctors.filter(d =>
      (d.department && dept.name && (d.department.toLowerCase().includes(dept.name.toLowerCase()) || dept.name.toLowerCase().includes(d.department.toLowerCase())))
    );

    function renderDoctorCards(list, isFiltered) {
      if (list.length === 0) {
        return `
          <div style="text-align:center; padding:24px; color:var(--text-secondary);">
            ${isFiltered ? 'No matching physicians found' : 'No physicians currently assigned to this department roster.'}
          </div>
        `;
      }
      return list.map(d => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; border:1px solid var(--border-color); border-radius:var(--border-radius); background:#FFFFFF;">
          <div>
            <div style="font-weight:700; font-size:13px;">${d.name}</div>
            <div style="font-size:12px; color:var(--text-secondary);">${d.specialty || d.department} • Room: ${d.room || 'Consulting Room'}</div>
            <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">Consulting Hours: ${d.hours || '08:00 AM – 04:00 PM'}</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); MedoraActions.openBookForDoctor('${d.id}')">
            Book Slot
          </button>
        </div>
      `).join('');
    }

    components.showModal({
      title: `Physicians Assigned — ${dept.name || 'Department'}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div class="dept-doc-search-wrap">
            <span class="dept-doc-search-icon">${icons.get('search')}</span>
            <input type="text"
                   class="form-control dept-doc-search-input"
                   id="dept-doctors-search-input"
                   placeholder="Search doctor by name or specialty..."
                   autocomplete="off" />
            <button type="button"
                    class="dept-doc-search-clear"
                    id="dept-doctors-search-clear"
                    title="Clear search"
                    style="display:none;">
              ${icons.get('x')}
            </button>
          </div>
          <div id="dept-doctors-list" style="display:flex; flex-direction:column; gap:12px;">
            ${renderDoctorCards(docs, false)}
          </div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
    });

    const searchInput = document.getElementById('dept-doctors-search-input');
    const clearBtn = document.getElementById('dept-doctors-search-clear');
    const listEl = document.getElementById('dept-doctors-list');

    function applyFilter() {
      if (!searchInput || !listEl) return;
      const query = searchInput.value.trim().toLowerCase();
      if (clearBtn) {
        clearBtn.style.display = query ? 'inline-flex' : 'none';
      }
      if (!query) {
        listEl.innerHTML = renderDoctorCards(docs, false);
        return;
      }
      const matched = docs.filter(d =>
        (d.name || '').toLowerCase().includes(query) ||
        (d.specialty || '').toLowerCase().includes(query)
      );
      listEl.innerHTML = renderDoctorCards(matched, true);
    }

    if (searchInput) {
      searchInput.oninput = applyFilter;
    }
    if (clearBtn && searchInput) {
      clearBtn.onclick = () => {
        searchInput.value = '';
        applyFilter();
        searchInput.focus();
      };
    }
  }

  // --- LABORATORY COORDINATION ACTIONS ---
  function openBookLabModal(preselectedType = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();
    const todayDate = new Date().toISOString().substring(0, 10);
    const isHomeDefault = preselectedType && (preselectedType.toLowerCase().includes('home') || preselectedType === 'home');

    components.showModal({
      title: isHomeDefault ? 'Book Home Collection Lab Appointment' : 'Book Laboratory Appointment',
      sizeClass: 'modal-lg',
      bodyHtml: `
        <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:16px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
          ${icons.get('shieldCheck')}
          <span><strong>DIAGNOSTIC PRIVACY ENFORCED:</strong> Reception staff coordinate collection scheduling only. Laboratory test results, pathology reports, and abnormal diagnostic values are masked from front-desk access.</span>
        </div>

        <form id="modal-book-lab-form">
          <div class="form-group">
            <label class="form-label">Patient Name <span class="required">*</span></label>
            <select class="form-control" id="lab-p-select" required>
              ${patients.map(p => `<option value="${p.id}" data-name="${p.name}" data-mrn="${p.mrn}" data-healthid="${p.healthId || 'MID-GH-ONFILE'}" data-address="${p.address || ''}" data-phone="${p.phone || ''}">${p.name} (${p.mrn}) — Health ID: ${p.healthId || 'MID-GH-PENDING'}</option>`).join('')}
            </select>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Authorized Request Reference <span class="required">*</span></label>
              <input type="text" class="form-control" id="lab-req-ref" value="LR-2026-${Math.floor(1000 + Math.random() * 9000)}" required />
              <div class="form-hint">Physician order reference from clinical EHR.</div>
            </div>

            <div class="form-group">
              <label class="form-label">Ordering Physician</label>
              <select class="form-control" id="lab-doc-select">
                ${doctors.map(d => `<option value="${d.name}">${d.name} (${d.department})</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Collection Mode / Type <span class="required">*</span></label>
              <select class="form-control" id="lab-col-type" required>
                <option value="Phlebotomy / Venipuncture" ${!isHomeDefault ? 'selected' : ''}>Facility Phlebotomy / Venipuncture (Blood Draw)</option>
                <option value="Home Collection Appointment" ${isHomeDefault ? 'selected' : ''}>Home Collection Appointment (Mobile Dispatch)</option>
                <option value="Fasting Blood Glucose">Fasting Blood Glucose Panel</option>
                <option value="Point-of-Care Capillary Blood">Point-of-Care Capillary Blood</option>
                <option value="Urine Specimen Collection">Urine Specimen Collection</option>
                <option value="STAT Cardiac Venipuncture">STAT Cardiac Venipuncture</option>
              </select>
            </div>

            <div class="form-group" id="lab-col-loc-group">
              <label class="form-label">Facility Collection Location</label>
              <select class="form-control" id="lab-col-loc">
                <option value="Phlebotomy Room 1">Phlebotomy Room 1</option>
                <option value="Phlebotomy Room 2" selected>Phlebotomy Room 2</option>
                <option value="Main Diagnostic Lab (Bay 2)">Main Diagnostic Lab (Bay 2)</option>
                <option value="Rapid Diagnostic Suite">Rapid Diagnostic Suite</option>
                <option value="STAT Trauma Lab Bay">STAT Trauma Lab Bay</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Appointment Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="lab-date" value="${todayDate}" required />
            </div>

            <div class="form-group">
              <label class="form-label">Appointment Time <span class="required">*</span></label>
              <select class="form-control" id="lab-time" required>
                <option>08:30 AM</option>
                <option>09:15 AM</option>
                <option>10:00 AM</option>
                <option>10:45 AM</option>
                <option>11:30 AM</option>
                <option>01:30 PM</option>
                <option>02:15 PM</option>
                <option>03:00 PM</option>
                <option>03:45 PM</option>
              </select>
            </div>
          </div>

          <!-- Home Collection Dedicated Dispatch Section -->
          <div id="lab-home-section" style="background:#F8FAFC; border:1px solid #E2E8F0; padding:12px 14px; border-radius:4px; margin-bottom:14px; display:${isHomeDefault ? 'block' : 'none'};">
            <div style="font-weight:700; font-size:12.5px; margin-bottom:8px; color:#1E293B;">Home Collection Dispatch Details</div>
            <div class="form-grid">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Patient Home Address / Landmark <span class="required">*</span></label>
                <input type="text" class="form-control" id="lab-home-address" value="${patients[0] ? (patients[0].address || '') : ''}" placeholder="Street, house number, landmark..." />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Contact Phone for Phlebotomist <span class="required">*</span></label>
                <input type="text" class="form-control" id="lab-home-phone" value="${patients[0] ? (patients[0].phone || '') : ''}" />
              </div>
              <div class="form-group" style="grid-column:1 / -1; margin-top:8px; margin-bottom:0;">
                <label class="form-label">Assigned Mobile Phlebotomist</label>
                <select class="form-control" id="lab-home-phleb">
                  <option value="Phleb. Kwabena Darko (Mobile Unit 1)">Phleb. Kwabena Darko (Mobile Unit 1 — Motorbike Cold-Chain Box)</option>
                  <option value="Phleb. Sarah Mensah (Mobile Unit 2)">Phleb. Sarah Mensah (Mobile Unit 2 — Diagnostic Van Kit)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Administrative Preparation Instruction</label>
            <input type="text" class="form-control" id="lab-prep-note" placeholder="e.g. 10-hour overnight fasting confirmed. Water permitted." value="Standard fasting protocol verified at front desk." />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-lab-booking">
          ${icons.get('check')} Book & Print Request Form
        </button>
      `
    });

    const colTypeSelect = document.getElementById('lab-col-type');
    const homeSection = document.getElementById('lab-home-section');
    const locGroup = document.getElementById('lab-col-loc-group');
    const pSelect = document.getElementById('lab-p-select');

    function toggleHomeUI() {
      const isHome = colTypeSelect.value.toLowerCase().includes('home');
      if (homeSection) homeSection.style.display = isHome ? 'block' : 'none';
      if (locGroup) locGroup.style.display = isHome ? 'none' : 'block';
    }

    if (colTypeSelect) {
      colTypeSelect.onchange = toggleHomeUI;
    }

    if (pSelect) {
      pSelect.onchange = () => {
        const opt = pSelect.options[pSelect.selectedIndex];
        const addr = opt.getAttribute('data-address');
        const ph = opt.getAttribute('data-phone');
        const addrInput = document.getElementById('lab-home-address');
        const phInput = document.getElementById('lab-home-phone');
        if (addrInput && addr) addrInput.value = addr;
        if (phInput && ph) phInput.value = ph;
      };
    }

    document.getElementById('btn-save-lab-booking').onclick = () => {
      const pSel = document.getElementById('lab-p-select');
      const opt = pSel.options[pSel.selectedIndex];
      const patientId = pSel.value;
      const patientName = opt.getAttribute('data-name');
      const mrn = opt.getAttribute('data-mrn');
      const healthId = opt.getAttribute('data-healthid');
      const authRequestRef = document.getElementById('lab-req-ref').value;
      const doctor = document.getElementById('lab-doc-select').value;
      const collectionType = document.getElementById('lab-col-type').value;
      const isHome = collectionType.toLowerCase().includes('home');
      const collectionLocation = isHome 
        ? (document.getElementById('lab-home-address').value || 'Patient Residence (Mobile Phlebotomist)')
        : document.getElementById('lab-col-loc').value;
      const homeAddress = isHome ? document.getElementById('lab-home-address').value : '';
      const contactPhone = isHome ? document.getElementById('lab-home-phone').value : '';
      const date = document.getElementById('lab-date').value;
      const time = document.getElementById('lab-time').value;
      const note = document.getElementById('lab-prep-note').value;

      const lab = store.bookLabAppointment({
        patientId,
        patientName,
        mrn,
        healthId,
        authRequestRef,
        doctor,
        collectionType,
        collectionLocation,
        isHomeCollection: isHome,
        homeAddress,
        contactPhone,
        date,
        time,
        note
      });

      components.closeModal();
      components.showToast(`Lab appointment ${lab.bookingId} booked for ${lab.patientName}!`, 'success');

      if (window.location.hash.includes('#laboratory')) {
        window.MedoraRouter.navigate('laboratory');
      }

      setTimeout(() => {
        printLabSlip(lab.bookingId);
      }, 300);
    };
  }

  function openViewLabDetailsModal(bookingId) {
    const store = window.MedoraStore;
    const lab = (store.getState().labAppointments || []).find(l => l.bookingId === bookingId || l.id === bookingId) || {};
    const patientName = lab.patientName || 'Patient';
    const mrn = lab.mrn || 'MRN-RECORD';
    const healthId = lab.healthId || 'MID-GH-829410';
    const reqRef = lab.requestRef || lab.authRequestRef || 'LR-2026-8910';
    const apptDate = lab.appointmentDate || 'Today';
    const colType = lab.collectionType || 'Phlebotomy / Venipuncture';
    const colLoc = lab.collectionLocation || lab.room || 'Phlebotomy Room 2';
    const doctor = lab.orderingDoctor || 'Attending Physician';
    const status = lab.status || 'Scheduled';
    const prep = lab.prepNotice || lab.note || 'Collection token printed. Check fasting requirement.';

    components.showModal({
      title: `Laboratory Appointment Details — ${lab.bookingId || bookingId}`,
      sizeClass: 'modal-lg',
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:16px; margin-bottom:18px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:16px; font-weight:700;">${patientName}</div>
              <div class="text-mono" style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                ${mrn} • ${healthId}
              </div>
            </div>
            <span class="badge ${status === 'Completed' || status === 'Sample Collected' ? 'badge-success' : 'badge-warning'}">
              ${status}
            </span>
          </div>
        </div>

        <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:16px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
          ${icons.get('shieldCheck')}
          <span><strong>DIAGNOSTIC RESULTS MASKED:</strong> Reception staff do not have access to laboratory findings, blood chemistry numbers, or clinical interpretations. Access is restricted to certified pathology staff.</span>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; font-size:12.5px;">
          <div style="padding:10px; border:1px solid var(--border-color); border-radius:var(--border-radius);">
            <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600;">Booking ID</div>
            <div class="text-mono" style="font-weight:700; margin-top:3px;">${lab.bookingId || bookingId}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-color); border-radius:var(--border-radius);">
            <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600;">Request Reference</div>
            <div class="text-mono" style="font-weight:700; margin-top:3px;">${reqRef}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-color); border-radius:var(--border-radius);">
            <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600;">Appointment Date & Time</div>
            <div style="font-weight:600; margin-top:3px;">${apptDate}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-color); border-radius:var(--border-radius);">
            <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600;">Collection Type</div>
            <div style="font-weight:600; margin-top:3px;">${colType}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-color); border-radius:var(--border-radius);">
            <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600;">Collection Location</div>
            <div style="font-weight:600; margin-top:3px;">${colLoc}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-color); border-radius:var(--border-radius);">
            <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600;">Ordering Physician</div>
            <div style="font-weight:600; margin-top:3px;">${doctor}</div>
          </div>
        </div>

        <div style="margin-top:14px; padding:12px; border:1px solid var(--border-color); border-radius:var(--border-radius); font-size:12.5px;">
          <div style="color:var(--text-secondary); font-size:11px; text-transform:uppercase; font-weight:600; margin-bottom:4px;">Preparation & Intake Protocol</div>
          <div>${prep}</div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraActions.openRescheduleLabModal('${lab.bookingId || bookingId}')">
          Reschedule Slot
        </button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.printLabSlip('${lab.bookingId || bookingId}')">
          ${icons.get('printer')} Print Request Form
        </button>
      `
    });
  }

  function openRescheduleLabModal(bookingId) {
    const store = window.MedoraStore;
    const lab = (store.getState().labAppointments || []).find(l => l.bookingId === bookingId || l.id === bookingId) || {};
    const todayDate = new Date().toISOString().substring(0, 10);

    components.showModal({
      title: `Reschedule Laboratory Slot — ${lab.bookingId || bookingId}`,
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:12px; margin-bottom:16px;">
          <div style="font-weight:700;">${lab.patientName || 'Patient'}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Current Slot: <strong>${lab.appointmentDate || 'Today 08:30 AM'}</strong> (${lab.collectionType || 'Phlebotomy'})
          </div>
        </div>

        <form id="modal-reschedule-lab-form">
          <div class="form-group">
            <label class="form-label">New Appointment Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="resched-lab-date" value="${todayDate}" required />
          </div>

          <div class="form-group">
            <label class="form-label">New Appointment Time <span class="required">*</span></label>
            <select class="form-control" id="resched-lab-time" required>
              <option>08:30 AM</option>
              <option>09:15 AM</option>
              <option>10:00 AM</option>
              <option>11:00 AM</option>
              <option>01:30 PM</option>
              <option>02:30 PM</option>
              <option>03:15 PM</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Administrative Reason for Rescheduling</label>
            <input type="text" class="form-control" id="resched-lab-reason" placeholder="e.g. Patient fasting constraint / clinician schedule change" value="Patient requested morning slot adjustment." />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-lab-reschedule">
          ${icons.get('check')} Confirm Reschedule
        </button>
      `
    });

    document.getElementById('btn-save-lab-reschedule').onclick = () => {
      const newDate = document.getElementById('resched-lab-date').value;
      const newTime = document.getElementById('resched-lab-time').value;

      store.rescheduleLabAppointment(bookingId, newDate, newTime);
      components.closeModal();
      components.showToast(`Lab appointment ${bookingId} rescheduled to ${newDate} ${newTime}!`, 'success');

      if (window.location.hash.includes('#laboratory')) {
        window.MedoraRouter.navigate('laboratory');
      }
    };
  }

  function openLabStatusModal(bookingId) {
    const store = window.MedoraStore;
    const lab = (store.getState().labAppointments || []).find(l => l.bookingId === bookingId || l.id === bookingId) || {};
    const status = lab.status || 'Scheduled';
    const isCompleted = status === 'Completed';
    const isSampleCollected = status === 'Sample Collected' || isCompleted;

    components.showModal({
      title: `Laboratory Appointment Workflow — ${lab.bookingId || bookingId}`,
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:12px; margin-bottom:18px;">
          <div style="font-weight:700;">${lab.patientName || 'Patient'} (${lab.mrn || 'MRN-RECORD'})</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Order Ref: <span class="text-mono">${lab.requestRef || lab.authRequestRef || 'LR-2026'}</span> • Room: ${lab.collectionLocation || lab.room || 'Phlebotomy Room 2'}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; gap:12px; align-items:flex-start;">
            <div style="width:24px; height:24px; border-radius:50%; background:#EEEEEE; color:#111111; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px;">✓</div>
            <div>
              <div style="font-weight:600; font-size:13px;">1. Authorized Laboratory Request Issued</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">Physician order entered into clinical EHR and authorized.</div>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:flex-start;">
            <div style="width:24px; height:24px; border-radius:50%; background:#EEEEEE; color:#111111; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px;">✓</div>
            <div>
              <div style="font-weight:600; font-size:13px;">2. Front-Desk Appointment Scheduled</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">Phlebotomy token issued for ${lab.appointmentDate || 'Today'}.</div>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:flex-start;">
            <div style="width:24px; height:24px; border-radius:50%; background:${isSampleCollected ? '#EEEEEE' : '#F0F0F0'}; color:${isSampleCollected ? '#111111' : '#444444'}; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px;">
              ${isSampleCollected ? '✓' : '3'}
            </div>
            <div>
              <div style="font-weight:600; font-size:13px;">3. Specimen Collection (Phlebotomy Intake)</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">
                ${isSampleCollected ? 'Specimen draw finalized. Sample barcoded and prepped.' : 'Patient in phlebotomy queue awaiting specimen draw.'}
              </div>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:flex-start;">
            <div style="width:24px; height:24px; border-radius:50%; background:${isCompleted ? '#EEEEEE' : '#EEEEEE'}; color:${isCompleted ? '#111111' : '#777777'}; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px;">
              ${isCompleted ? '✓' : '4'}
            </div>
            <div>
              <div style="font-weight:600; font-size:13px;">4. Laboratory Transfer & Diagnostic Execution</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">
                Specimen received by automated pathology lab. (Diagnostic results masked from reception).
              </div>
            </div>
          </div>
        </div>

        <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-top:16px; font-size:12px; color:#555555;">
          <strong>Access Governance:</strong> Diagnostic findings, flags and abnormal laboratory values are strictly restricted to clinical portal access.
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function printPharmacyRoutingSlip(orderId) {
    const store = window.MedoraStore;
    const orders = (store && store.getFacilityPharmacyOrders) ? store.getFacilityPharmacyOrders() : [];
    const order = orders.find(o => o.id === orderId || o.rxRef === orderId || o.orderRef === orderId) || orders[0];
    if (!order) return;
    const fac = (store && store.getActiveFacility) ? store.getActiveFacility() : { name: 'St. Jude Medical Center' };
    const receptionist = (store && store.getState && store.getState().receptionist) ? store.getState().receptionist.name : 'Front Desk';

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">Outpatient & Inpatient Pharmacy Services</div>
          <div class="slip-title">Patient Pharmacy Guidance & Routing Token</div>
        </div>

        <div style="text-align:center; padding:12px; background:#F5F5F5; border-radius:4px; margin-bottom:12px;">
          <div style="font-size:11px; text-transform:uppercase; color:#666; font-weight:600;">Dispensing Window / Counter</div>
          <div style="font-size:18px; font-weight:700; color:#111;">${order.assignedPharmacy || order.pharmacyLocation || 'Main Dispensary (Counter 3)'}</div>
          <div style="font-size:12px; font-weight:600; color:var(--primary, #0D9488); margin-top:4px;">Token: ${order.token || order.rxRef}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val"><strong>${order.patientName}</strong></span>
        </div>
        <div class="slip-row">
          <span class="slip-label">MRN:</span>
          <span class="slip-val text-mono">${order.mrn}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Prescription Ref:</span>
          <span class="slip-val text-mono">${order.rxRef}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Medication Status:</span>
          <span class="slip-val"><strong>${order.processingStatus}</strong> (${order.pickupStatus})</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Payment Clearance:</span>
          <span class="slip-val"><strong>${order.paymentStatus}</strong></span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Routing Guidance:</span>
          <span class="slip-val">${order.notes || 'Proceed to designated counter with this routing slip.'}</span>
        </div>

        <div style="background:#FAFAFA; border:1px solid #DDD; padding:8px 10px; border-radius:4px; margin-top:12px; font-size:11px; color:#666;">
          <strong>Instructions for Patient:</strong> Please present this token and a valid ID to the dispensing pharmacist at the indicated counter.
        </div>

        <div class="slip-footer">
          Issued by Front Desk Reception (${receptionist}) • ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        </div>
      </div>
    `;

    components.printSlip(slipHtml);
  }

  function guidePatientToPharmacy(orderId) {
    const store = window.MedoraStore;
    const orders = (store && store.getFacilityPharmacyOrders) ? store.getFacilityPharmacyOrders() : [];
    const order = orders.find(o => o.id === orderId || o.rxRef === orderId || o.orderRef === orderId) || orders[0];
    if (!order) return;

    const isPaid = (order.paymentStatus || '').toLowerCase().includes('paid');
    const isReady = (order.processingStatus || '').toLowerCase().includes('ready');
    const location = order.assignedPharmacy || order.pharmacyLocation || 'Main Dispensary (Counter 3)';
    const token = order.token || order.rxRef;

    components.showModal({
      title: 'Guide Patient to Pharmacy',
      bodyHtml: `
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:12px 16px; margin-bottom:16px;">
          <div style="font-size:11px; text-transform:uppercase; font-weight:700; color:#166534; letter-spacing:0.5px;">Designated Dispensing Window</div>
          <div style="font-size:17px; font-weight:700; color:#14532D; margin-top:2px;">
            ${location}
          </div>
          <div style="font-size:12px; color:#15803D; margin-top:4px;">
            Routing Token: <strong class="text-mono">${token}</strong>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Patient</label>
            <div style="font-weight:600; font-size:13px;">${order.patientName}</div>
            <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${order.mrn}</div>
          </div>
          <div class="form-group">
            <label class="form-label">Prescription Reference</label>
            <div class="text-mono" style="font-weight:600; font-size:13px;">${order.rxRef}</div>
            <div style="font-size:11px; color:var(--text-secondary);">Outpatient Pharmacy Dispatch</div>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Prescription Status</label>
            <div>
              <span class="badge ${isReady ? 'badge-success' : 'badge-warning'}">
                <span class="badge-dot"></span>
                ${order.processingStatus} (${order.pickupStatus})
              </span>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Payment Clearance</label>
            <div>
              <span class="badge ${isPaid ? 'badge-success' : 'badge-critical'}">
                ${order.paymentStatus}
              </span>
            </div>
          </div>
        </div>

        <div style="background:#FAFAFA; border:1px solid #E5E7EB; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12px; color:#374151; margin-bottom:6px;">Verbal Instructions for Front-Desk Staff:</div>
          <ol style="margin:0; padding-left:18px; font-size:12px; line-height:1.6; color:#4B5563;">
            <li>Direct patient to <strong>${location}</strong>.</li>
            <li>Instruct patient to present Token <strong>${token}</strong> or Hospital MRN to the pharmacist.</li>
            ${isPaid
              ? '<li>Confirm payment is cleared. Patient can collect sealed medications without further fee.</li>'
              : '<li style="color:#DC2626; font-weight:600;">ALERT: Payment is pending cashier settlement. Advise patient to clear bill at Cashier Window before collecting medication.</li>'
            }
          </ol>
        </div>

        ${order.notes ? `
          <div style="font-size:12px; color:#6B7280; font-style:italic;">
            Note: ${order.notes}
          </div>
        ` : ''}
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraActions.printPharmacyRoutingSlip('${order.id || order.rxRef}')">
          ${icons.get('printer')} Print Routing Slip
        </button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraComponents.showToast('Patient guided to ${location.replace(/'/g, "\\'")}', 'success')">
          Guidance Completed
        </button>
      `
    });
  }

  function checkPharmacyOrderStatus(orderId) {
    const store = window.MedoraStore;
    const orders = (store && store.getFacilityPharmacyOrders) ? store.getFacilityPharmacyOrders() : [];
    const order = orders.find(o => o.id === orderId || o.rxRef === orderId || o.orderRef === orderId) || orders[0];
    if (!order) return;

    const isReady = (order.processingStatus || '').toLowerCase().includes('ready');
    const isCompleted = (order.processingStatus || '').toLowerCase().includes('completed') || (order.pickupStatus || '').toLowerCase().includes('collected');

    components.showModal({
      title: `Prescription Status (Status Only) — ${order.rxRef}`,
      bodyHtml: `
        <!-- Strict Status-Only Notice -->
        <div style="background:#F3F4F6; border:1px solid #D1D5DB; border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12px; color:#374151; display:flex; align-items:center; gap:8px;">
          ${icons.get('shieldCheck')}
          <span><strong>RECEPTION PRIVACY POLICY:</strong> Front-desk staff have access to preparation and pickup statuses only. Clinical drug regimens, dosages, formulations, and active ingredients are restricted to licensed pharmacy personnel.</span>
        </div>

        <div style="background:#F9FAFB; padding:12px 14px; border-radius:6px; border:1px solid #E5E7EB; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-weight:700; font-size:14px; color:#111827;">${order.patientName}</div>
              <div style="font-size:12px; color:#6B7280; margin-top:2px;">MRN: <strong class="text-mono">${order.mrn}</strong></div>
            </div>
            <div style="text-align:right;">
              <span class="badge ${isCompleted ? 'badge-neutral' : isReady ? 'badge-success' : 'badge-warning'}">
                <span class="badge-dot"></span>
                ${order.processingStatus}
              </span>
            </div>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Prescription Reference</label>
            <input type="text" class="form-control text-mono" value="${order.rxRef}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Routing / Pickup Token</label>
            <input type="text" class="form-control text-mono" value="${order.token || 'RX-STD'}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Pharmacy Location</label>
            <input type="text" class="form-control" value="${order.assignedPharmacy || order.pharmacyLocation || 'Main Dispensary'}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Pickup Clearance Status</label>
            <input type="text" class="form-control" value="${order.pickupStatus || 'Awaiting Collection'}" readonly style="background:#EEEEEE;" />
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Pharmacist Verification</label>
            <input type="text" class="form-control" value="Verified & Packaged by Licensed Pharmacist" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Payment Clearance</label>
            <input type="text" class="form-control" value="${order.paymentStatus || 'Paid'}" readonly style="background:#EEEEEE;" />
          </div>
        </div>

        ${order.notes ? `
          <div style="background:#FAFAFA; border:1px solid #E5E7EB; border-radius:4px; padding:10px 12px; font-size:12px; color:#4B5563;">
            <strong>Dispense Dispatch Notes:</strong> ${order.notes}
          </div>
        ` : ''}
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraActions.viewPharmacyPaymentStatus('${order.id || order.rxRef}')">
          ${icons.get('billing')} Check Payment Status
        </button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.guidePatientToPharmacy('${order.id || order.rxRef}')">
          ${icons.get('arrowRight')} Guide Patient
        </button>
      `
    });
  }

  function viewPrescriptionStatus(orderId) {
    checkPharmacyOrderStatus(orderId);
  }

  function viewPharmacyPaymentStatus(orderId) {
    const store = window.MedoraStore;
    const orders = (store && store.getFacilityPharmacyOrders) ? store.getFacilityPharmacyOrders() : [];
    const order = orders.find(o => o.id === orderId || o.rxRef === orderId || o.orderRef === orderId) || orders[0];
    if (!order) return;

    const isPaid = (order.paymentStatus || '').toLowerCase().includes('paid');

    components.showModal({
      title: `Pharmacy Payment Status — ${order.rxRef}`,
      bodyHtml: `
        <div style="background:#F9FAFB; padding:12px 14px; border-radius:6px; border:1px solid #E5E7EB; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:700; font-size:14px; color:#111827;">${order.patientName}</div>
              <div style="font-size:12px; color:#6B7280; margin-top:2px;">MRN: <strong class="text-mono">${order.mrn}</strong></div>
            </div>
            <div>
              <span class="badge ${isPaid ? 'badge-success' : 'badge-critical'}" style="font-size:12px; padding:4px 10px;">
                ${isPaid ? `${icons.get('check')} PAID / CLEARED` : `${icons.get('alertTriangle')} PAYMENT PENDING`}
              </span>
            </div>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label">Prescription Reference</label>
            <input type="text" class="form-control text-mono" value="${order.rxRef}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Pharmacy Window</label>
            <input type="text" class="form-control" value="${order.assignedPharmacy || order.pharmacyLocation || 'Main Dispensary'}" readonly style="background:#EEEEEE;" />
          </div>
          <div class="form-group">
            <label class="form-label">Billing Clearance Status</label>
            <input type="text" class="form-control" value="${isPaid ? 'Cleared by Cashier — Ready for Dispense' : 'Action Required: Cashier Settlement Needed'}" readonly style="background:#EEEEEE; font-weight:600; color:${isPaid ? '#15803D' : '#B91C1C'};" />
          </div>
          <div class="form-group">
            <label class="form-label">Prescription Processing</label>
            <input type="text" class="form-control" value="${order.processingStatus} (${order.pickupStatus})" readonly style="background:#EEEEEE;" />
          </div>
        </div>

        <div style="background:${isPaid ? '#F0FDF4' : '#FEF2F2'}; border:1px solid ${isPaid ? '#BBF7D0' : '#FECACA'}; border-radius:6px; padding:12px 14px; font-size:12.5px; line-height:1.5; color:${isPaid ? '#166534' : '#991B1B'};">
          ${isPaid
            ? '<strong>Billing Verified:</strong> Payment for this prescription order has been settled or covered under verified insurance scheme. Patient may proceed directly to the pharmacy counter with their pickup token.'
            : '<strong>Settlement Required:</strong> This prescription order has an outstanding balance or co-pay that must be settled at the Cashier / Billing station before the pharmacist can authorize medication release.'
          }
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!isPaid ? `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('billing')">
            ${icons.get('billing')} Go to Billing Desk
          </button>
        ` : `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.guidePatientToPharmacy('${order.id || order.rxRef}')">
            ${icons.get('arrowRight')} Guide Patient
          </button>
        `}
      `
    });
  }

  function openCareProgramModal(progRef) {
    openBookAppointmentModal();
  }

  // --- PATIENT IDENTITY ACTIONS ---
  function openVerifyIdentityModal(patientId) {
    const store = window.MedoraStore;
    const patient = store.getState().patients.find(p => p.id === patientId) ||
                    store.getState().patients.find(p => p.mrn === patientId) ||
                    store.getState().patients[0];
    if (!patient) return;

    components.showModal({
      title: 'Simulate Ghana Card Biometric Verification',
      bodyHtml: `
        <div style="font-size:13px; margin-bottom:14px; line-height:1.5;">
          Initiating live simulated biometric query with National Identification Authority (NIA) / Ghana Card Register API for <strong>${patient.name}</strong>.
        </div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); padding:14px; border-radius:var(--border-radius); font-size:12px;">
          <div style="margin-bottom:6px;"><strong>Patient Name:</strong> ${patient.name}</div>
          <div style="margin-bottom:6px;"><strong>Medical Record Number:</strong> <span class="text-mono">${patient.mrn}</span></div>
          <div style="margin-bottom:6px;"><strong>National ID / Ghana Card:</strong> <span class="text-mono" style="font-weight:700; color:#303030;">${patient.ghanaCardId || 'GHA-718294012-3'}</span></div>
          <div style="margin-bottom:6px;"><strong>Match Status:</strong> <span style="color:#111111; font-weight:700;">100% Biometric & Facial Cryptographic Match</span></div>
          <div><strong>NIR Transaction Hash:</strong> <span class="text-mono" style="font-size:11px;">98f4-219e-a002-8821-ghana-nir</span></div>
        </div>
        <div style="margin-top:12px; font-size:12px; color:var(--text-secondary);">
          Confirming updates patient identity status to <strong>Verified</strong> across all modules and appends an entry to the audit log.
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-ghana-id">
          ${icons.get('shieldCheck')} Authenticate Ghana Card
        </button>
      `
    });

    document.getElementById('btn-confirm-ghana-id').onclick = () => {
      store.verifyPatientIdentity(patient.id);
      components.closeModal();
      components.showToast(`Ghana Card identity verified successfully for ${patient.name}!`, 'success');

      if (window.location.hash.includes('#identity')) {
        window.MedoraRouter.navigate('identity');
      }
    };
  }

  function openViewIdentityDetailsModal(recordId) {
    const store = window.MedoraStore;
    const rec = (store.getState().identityRecords || []).find(i => i.id === recordId || i.patientId === recordId) || {};
    const patientName = rec.patientName || 'Patient';
    const mrn = rec.mrn || 'MRN-RECORD';
    const healthId = rec.healthId || 'MID-GH-829410';
    const idRef = rec.identityRef || rec.idNumber || 'GHA-718294012-3';
    const method = rec.verificationMethod || rec.idType || 'Ghana Card (Biometric NIR)';
    const status = rec.verificationStatus || rec.status || 'Verified';
    const verifiedBy = rec.verifiedBy || 'Olivia Carter (REC-014)';
    const dateVerified = rec.dateVerified || '2026-11-20 09:18 AM';

    components.showModal({
      title: `Identity Verification Credential — ${rec.id || recordId}`,
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:16px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:16px; font-weight:700;">${patientName}</div>
              <div class="text-mono" style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                ${mrn} • ${healthId}
              </div>
            </div>
            <span class="badge ${status === 'Verified' ? 'badge-success' : 'badge-warning'}">
              ${status}
            </span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Identity Reference:</span>
            <span class="text-mono" style="font-weight:700;">${idRef}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Verification Method:</span>
            <span style="font-weight:600;">${method}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">National Registry Hash:</span>
            <span class="text-mono" style="font-size:11.5px; color:#111111;">NIR-GH-SHA256-829104819</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Verified Date & Time:</span>
            <span>${dateVerified}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Authorized Verifier:</span>
            <span>${verifiedBy}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0;">
            <span style="color:var(--text-secondary);">Master Patient Index Status:</span>
            <span style="color:#111111; font-weight:600;">Active & Synchronized</span>
          </div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openVerifyHealthIdModal(recordId) {
    const store = window.MedoraStore;
    const rec = (store.getState().identityRecords || []).find(i => i.id === recordId || i.patientId === recordId) ||
                (store.getState().patients || []).find(p => p.id === recordId || p.mrn === recordId) || {};
    const patientName = rec.patientName || rec.name || 'Marcus Vance';
    const mrn = rec.mrn || 'MRN-10294';
    const healthId = rec.healthId || 'MID-GH-829410';
    const facName = store.getActiveFacility() ? store.getActiveFacility().name : 'St. Jude Medical Center';

    components.showModal({
      title: 'Verify MEDORA Health ID (National MPI Registry)',
      bodyHtml: `
        <div style="font-size:13px; margin-bottom:14px; line-height:1.5;">
          Validating MEDORA Master Patient Index unique identifier for <strong>${patientName}</strong> against national digital health directory.
        </div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); padding:16px; border-radius:var(--border-radius); font-size:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid var(--border-color);">
            <div>
              <span style="font-size:11px; text-transform:uppercase; color:var(--text-secondary); font-weight:600;">Medora Health ID</span>
              <div class="text-mono" style="font-size:16px; font-weight:700; color:var(--text-primary);">${healthId}</div>
            </div>
            <span class="badge badge-mint"><span class="badge-dot"></span>Active & Validated</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12px;">
            <div><strong>Patient Name:</strong> ${patientName}</div>
            <div><strong>Facility MRN:</strong> <span class="text-mono">${mrn}</span></div>
            <div><strong>Allocating Authority:</strong> MoH Ghana / HIE</div>
            <div><strong>Assigned Facility:</strong> ${facName}</div>
            <div><strong>MPI Unique Hash:</strong> <span class="text-mono" style="font-size:11px;">HIE-GH-SHA256-829410</span></div>
            <div><strong>Uniqueness Status:</strong> <span style="color:var(--success); font-weight:600;">Verified Unique (Zero Clashes)</span></div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:10px; padding:10px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:var(--border-radius); font-size:12px; color:#166534;">
          ${icons.get('check')}
          <span>This MEDORA Health ID is active, unique, and synchronized with the Ministry of Health National Master Patient Index.</span>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" id="btn-confirm-health-id-verified">
          ${icons.get('shieldCheck')} Verify & Re-sync Health ID
        </button>
      `
    });

    document.getElementById('btn-confirm-health-id-verified').onclick = () => {
      const patient = store.getState().patients.find(p => p.id === (rec.patientId || rec.id) || p.mrn === rec.mrn);
      if (patient) {
        patient.healthIdVerified = true;
      }
      if (rec.verificationStatus && rec.verificationStatus.includes('Health ID')) {
        rec.verificationStatus = 'Verified';
      }
      store.addAuditLog('Patient Identity', 'Verify Medora Health ID', `${patientName} (${healthId})`, 'Medora Health ID verified active and unique in National MPI');
      store.save();
      components.closeModal();
      components.showToast(`MEDORA Health ID (${healthId}) verified unique and synchronized with National MPI!`, 'success');
      const container = document.getElementById('page-content-scroll');
      if (container && window.MedoraIdentityPage) {
        window.MedoraIdentityPage.render(container);
      }
    };
  }

  function openRequestMergeModal(dupId) {
    const store = window.MedoraStore;
    const dup = (store.getState().duplicateRecords || []).find(d => d.id === dupId) ||
                (store.getState().duplicateRecords || [])[0] || {};
    
    const sourceDup = dup.conflictingName ? `${dup.conflictingName} (${dup.conflictingMrn || 'Duplicate'})` : (dup.duplicateWith || 'Flagged Duplicate');
    const targetMaster = `${dup.patientName || 'Primary Master'} (${dup.mrn || 'MRN-MASTER'})`;

    components.showModal({
      title: 'Request Patient Record Merge (Supervisor Authorization)',
      sizeClass: 'modal-lg',
      bodyHtml: `
        <div style="background:#F0F0F0; border:1px solid #E5E5E5; border-radius:var(--border-radius); padding:12px; margin-bottom:16px; font-size:12.5px; color:#444444; display:flex; align-items:center; gap:10px;">
          ${icons.get('alertTriangle')}
          <span><strong>RECEPTION ACCESS CONTROL:</strong> Front desk receptionists cannot merge records automatically. This action submits a formal merge packet to the Clinical Records Supervisor for administrative sign-off.</span>
        </div>

        <form id="modal-merge-req-form">
          <div class="form-group">
            <label class="form-label">Source Duplicate Record (Will be retired upon supervisor sign-off)</label>
            <input type="text" class="form-control" id="merge-source-input" value="${sourceDup}" readonly style="background:#F5F5F5; font-weight:600; color:#111111;" />
          </div>

          <div class="form-group">
            <label class="form-label">Target Primary Master Record (Retains master encounter history)</label>
            <input type="text" class="form-control" id="merge-target-input" value="${targetMaster}" readonly style="background:#F5F5F5; font-weight:600; color:#111111;" />
          </div>

          <div class="form-group">
            <label class="form-label">Administrative Note for Records Supervisor <span class="required">*</span></label>
            <textarea class="form-control" id="merge-reason-input" rows="3" required placeholder="Explain why duplicate exists and summarize demographic match evidence...">Duplicate created during emergency triage intake with abbreviated name format. Verified identical Ghana Card NIR hash and matching contact number.</textarea>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px; margin-top:12px;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px;">
              <input type="checkbox" id="chk-merge-demo-checked" checked />
              <span>Demographic parameters compared side-by-side (Name, DOB, Phone, Address, Ghana Card)</span>
            </label>
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px;">
              <input type="checkbox" id="chk-merge-supervisor-ack" checked />
              <span>I confirm this merge request will route to Clinical Records Supervisor queue for authorization</span>
            </label>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-merge-req">
          ${icons.get('identity')} Submit Merge Request
        </button>
      `
    });

    document.getElementById('btn-submit-merge-req').onclick = () => {
      const reason = document.getElementById('merge-reason-input').value.trim();
      if (!reason) {
        components.showToast('Please provide an administrative note for the supervisor.', 'error');
        return;
      }

      store.submitMergeRequest({
        sourceDuplicate: sourceDup,
        targetMaster: targetMaster,
        reason: reason,
        dupId: dup.id
      });

      components.closeModal();
      components.showToast('Administrative merge request logged for supervisor sign-off.', 'success');

      if (window.location.hash.includes('#identity')) {
        window.MedoraRouter.navigate('identity');
      }
    };
  }

  function openViewMergeStatusModal(mergeId) {
    const store = window.MedoraStore;
    const merge = (store.getState().mergeRequests || []).find(m => m.id === mergeId) || {};
    const isApproved = merge.status === 'Authorized & Merged';

    components.showModal({
      title: `Merge Request Status — ${merge.id || mergeId}`,
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:16px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="text-mono" style="font-weight:700; font-size:14px;">${merge.id || mergeId}</span>
            <span class="badge ${isApproved ? 'badge-success' : 'badge-warning'}">
              ${merge.status || 'Pending Supervisor Sign-off'}
            </span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Source Duplicate:</span>
            <span style="font-weight:600; color:#111111;">${merge.sourceDuplicate || 'Duplicate Record'}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Target Primary Master:</span>
            <span style="font-weight:600; color:#111111;">${merge.targetMaster || 'Primary Master'}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Submitted By:</span>
            <span>${merge.submittedBy || 'Receptionist'}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color);">
            <span style="color:var(--text-secondary);">Submission Timestamp:</span>
            <span>${merge.submissionDate || 'Recent'}</span>
          </div>
          <div style="padding:10px 0; border-bottom:1px solid var(--border-color);">
            <div style="color:var(--text-secondary); margin-bottom:4px;">Administrative Reason:</div>
            <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:8px 10px;">
              ${merge.reason || 'Demographic overlap detected.'}
            </div>
          </div>
          <div style="padding:10px 0;">
            <div style="color:var(--text-secondary); margin-bottom:4px;">Supervisor Queue Status:</div>
            <div style="font-size:12px; color:#555555;">
              ${merge.notes || 'Awaiting Clinical Records Supervisor review & Master Patient Index unification.'}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!isApproved ? `
          <button class="btn btn-primary" id="btn-authorize-merge">
            ${icons.get('check')} Authorize & Merge Under One Identity
          </button>
        ` : ''}
      `
    });

    const authBtn = document.getElementById('btn-authorize-merge');
    if (authBtn) {
      authBtn.onclick = () => {
        merge.status = 'Authorized & Merged';
        merge.authorizedBy = store.getState().receptionist ? `${store.getState().receptionist.name} (Supervisor Sign-off)` : 'Dr. Kwame Antwi (Records Supervisor)';
        merge.authorizationDate = new Date().toISOString().replace('T', ' ').substring(0, 16);
        merge.notes = 'Approved by Clinical Records Supervisor. Duplicate record retired and unified under Primary Master identity.';
        
        // Update corresponding duplicate record if found
        const dup = (store.getState().duplicateRecords || []).find(d => 
          (d.id === merge.dupId) ||
          (merge.sourceDuplicate && (merge.sourceDuplicate.includes(d.conflictingName) || merge.sourceDuplicate.includes(d.duplicateWith)))
        );
        if (dup) {
          dup.status = 'Merged & Retired';
        }

        store.addAuditLog('Patient Identity', 'Authorize & Merge Records', `${merge.id}: ${merge.sourceDuplicate} -> ${merge.targetMaster}`, 'Records Unified Under Master Identity');
        store.save();
        components.closeModal();
        components.showToast(`Merge Request ${merge.id} authorized! Duplicate record retired and merged under one master identity.`, 'success');

        const container = document.getElementById('page-content-scroll');
        if (window.MedoraIdentityPage && container) {
          window.MedoraIdentityPage.render(container, 'merges');
        }
      };
    }
  }

  function openUploadConsentModal(consentId) {
    components.showModal({
      title: 'Upload Signed Patient Consent Form',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Select Consent Document (PDF / Scan)</label>
          <input type="file" class="form-control" id="consent-file-upload" accept=".pdf,image/*" />
        </div>
        <div class="form-group">
          <label class="form-label">Verification Witness</label>
          <input type="text" class="form-control" value="Olivia Carter (Senior Receptionist)" disabled style="background:#EEEEEE;" />
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-consent-upload">Confirm & Save Consent</button>
      `
    });

    document.getElementById('btn-save-consent-upload').onclick = () => {
      components.closeModal();
      components.showToast('Consent form uploaded & recorded. Status updated to Verified.', 'success');
    };
  }

  function openRequestMissingConsentModal(consentId) {
    components.showToast('Missing consent request logged. Printed form prepared for patient signature.', 'info');
    printConsentForm(consentId);
  }

  function openRegisterGuardianModal(prePatientId = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();

    components.showModal({
      title: 'Register Legal Guardian or Healthcare Proxy',
      sizeClass: 'modal-lg',
      bodyHtml: `
        <form id="form-register-guardian" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label class="form-label">Linked Dependent Patient <span class="required">*</span></label>
            <select class="form-control" id="grd-patient-select" required>
              ${patients.map(p => `<option value="${p.id}" ${prePatientId === p.id ? 'selected' : ''}>${p.name} (${p.mrn}) · DOB: ${p.dob || 'N/A'}</option>`).join('')}
            </select>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Guardian Full Legal Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="grd-name" placeholder="Full legal name of guardian / proxy" required />
            </div>
            <div class="form-group">
              <label class="form-label">National ID / Ghana Card Number <span class="required">*</span></label>
              <input type="text" class="form-control" id="grd-national-id" placeholder="GHA-718294012-3" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Legal Relationship to Patient <span class="required">*</span></label>
              <select class="form-control" id="grd-rel" required>
                <option value="Mother">Mother</option>
                <option value="Father">Father</option>
                <option value="Legal Guardian">Court-Appointed Legal Guardian</option>
                <option value="Medical Power of Attorney">Medical Power of Attorney</option>
                <option value="Healthcare Proxy">Healthcare Proxy</option>
                <option value="Spouse & Healthcare Representative">Spouse & Healthcare Representative</option>
                <option value="Next of Kin / Relative">Next of Kin / Relative</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Contact Phone Number <span class="required">*</span></label>
              <input type="text" class="form-control" id="grd-phone" placeholder="+233 24 555 0199" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Email Address</label>
              <input type="email" class="form-control" id="grd-email" placeholder="guardian@example.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Residential Address <span class="required">*</span></label>
              <input type="text" class="form-control" id="grd-address" placeholder="14 Cantonments Road, Accra" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Supporting Legal Document Type <span class="required">*</span></label>
              <select class="form-control" id="grd-doc-type" required>
                <option value="Birth Certificate (Proof of Parentage)">Birth Certificate (Proof of Parentage)</option>
                <option value="Court Guardianship Order">Court Guardianship Order</option>
                <option value="Medical Power of Attorney">Medical Power of Attorney</option>
                <option value="Statutory Declaration / Affidavit">Statutory Declaration / Affidavit</option>
                <option value="Emergency Designee Proxy Form">Emergency Designee Proxy Form</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Document Verification Status</label>
              <select class="form-control" id="grd-doc-status">
                <option value="Verified">Verified Valid (Inspected & Authenticated)</option>
                <option value="Pending">Pending Document Verification</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Supporting Document Scan (PDF / Image)</label>
            <div style="border: 2px dashed var(--border-color); border-radius: 6px; padding: 14px; text-align: center; background: #FAFBFB; cursor: pointer;" onclick="document.getElementById('grd-file-input').click()">
              <input type="file" id="grd-file-input" style="display:none;" onchange="document.getElementById('grd-file-name').textContent = this.files[0] ? this.files[0].name : 'Guardian_Legal_Proof.pdf'" />
              <div style="color:var(--text-secondary); margin-bottom:2px;">${icons.get('documents')}</div>
              <div style="font-size:12px; font-weight:600;">Attach Certified Copy of Guardianship Certification</div>
              <div style="font-size:11px; color:var(--text-muted); margin-top:2px;" id="grd-file-name">Selected: Guardian_Legal_Certification.pdf</div>
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-guardian">Register & Link Guardian</button>
      `
    });

    document.getElementById('btn-save-guardian').onclick = () => {
      const pSel = document.getElementById('grd-patient-select');
      const patientId = pSel.value;
      const patient = patients.find(p => p.id === patientId) || { id: patientId, name: pSel.options[pSel.selectedIndex].text, mrn: 'MRN-NEW' };
      const name = document.getElementById('grd-name').value.trim();
      const nationalId = document.getElementById('grd-national-id').value.trim() || 'GHA-718294012-3';
      const relationship = document.getElementById('grd-rel').value;
      const phone = document.getElementById('grd-phone').value.trim();
      const email = document.getElementById('grd-email').value.trim() || 'guardian@example.com';
      const address = document.getElementById('grd-address').value.trim() || 'Accra, Ghana';
      const docType = document.getElementById('grd-doc-type').value;
      const isVerified = document.getElementById('grd-doc-status').value === 'Verified';

      if (!name || !phone) {
        components.showToast('Please provide guardian name and phone number.', 'warning');
        return;
      }

      const newId = 'GRD-' + Math.floor(100 + Math.random() * 900);
      const newGuardian = {
        id: newId,
        facilityId: store.getState().activeFacilityId || 'st-jude',
        guardianName: name,
        name: name,
        nationalId: nationalId,
        patientId: patient.id,
        patientName: patient.name,
        mrn: patient.mrn,
        linkedPatientId: patient.id,
        linkedPatientName: patient.name,
        relationship: relationship,
        phone: phone,
        email: email,
        address: address,
        legalDocType: docType,
        docVerification: isVerified ? 'Verified (National ID & Legal Certification)' : 'Pending Verification',
        documentRef: `DOC-${newId}-GuardianshipProof.pdf`,
        status: isVerified ? 'Active & Verified Valid' : 'Pending Verification',
        idStatus: isVerified ? 'Verified' : 'Pending',
        verificationDate: isVerified ? new Date().toISOString().split('T')[0] : null,
        verifiedBy: isVerified ? (store.getState().receptionist ? store.getState().receptionist.name : 'Olivia Carter') : null
      };

      if (!store.getState().guardians) store.getState().guardians = [];
      store.getState().guardians.unshift(newGuardian);

      // Synchronize with patient record
      const fullPatient = store.getState().patients.find(p => p.id === patient.id || p.mrn === patient.mrn);
      if (fullPatient) {
        fullPatient.guardianName = name;
        fullPatient.guardianRelationship = relationship;
        fullPatient.guardianPhone = phone;
        fullPatient.guardianId = newId;
        fullPatient.guardianVerified = isVerified;
        fullPatient.guardianStatus = isVerified ? 'Verified' : 'Pending Verification';
      }

      store.save();
      store.addAuditLog('Guardian Management', 'Register Guardian', `${name} -> ${patient.name}`, 'Guardian registered and linked to patient record');
      components.closeModal();
      components.showToast(`Guardian ${name} successfully registered and linked to ${patient.name}!`, 'success');

      const container = document.getElementById('patients-tab-content') || document.getElementById('page-content-scroll') || document.getElementById('main-content');
      if (container && window.MedoraGuardiansPage && document.getElementById('tbl-guardians-body')) {
        window.MedoraGuardiansPage.render(container);
      } else if (container && window.MedoraPatientProfilePage && window.location.hash.includes('patient-profile')) {
        const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
        const currentPid = urlParams.get('id');
        if (currentPid) window.MedoraPatientProfilePage.render(container, currentPid);
      }
    };
  }

  function openLinkGuardianModal(guardianId) {
    const store = window.MedoraStore;
    const guardians = store.getFacilityGuardians();
    const g = guardians.find(item => item.id === guardianId) || guardians[0];
    if (!g) return;

    const patients = store.getFacilityPatients();

    components.showModal({
      title: `Link Guardian — ${g.guardianName || g.name}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:14px; color:var(--text-primary);">${g.guardianName || g.name}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            National ID: <strong class="text-mono">${g.nationalId || 'GHA-718294012-3'}</strong> · Phone: <strong>${g.phone}</strong>
          </div>
        </div>

        <form id="form-link-guardian" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label class="form-label">Select Dependent Patient to Link <span class="required">*</span></label>
            <select class="form-control" id="link-patient-select" required>
              ${patients.map(p => `
                <option value="${p.id}" ${p.id !== (g.patientId || g.linkedPatientId) ? '' : 'disabled'}>
                  ${p.name} (${p.mrn}) · DOB: ${p.dob || 'N/A'} ${p.id === (g.patientId || g.linkedPatientId) ? '(Already Linked)' : ''}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Legal Relationship for this Dependent <span class="required">*</span></label>
            <select class="form-control" id="link-rel-select" required>
              <option value="${g.relationship || 'Mother'}" selected>${g.relationship || 'Mother'} (Primary)</option>
              <option value="Mother">Mother</option>
              <option value="Father">Father</option>
              <option value="Legal Guardian">Court-Appointed Legal Guardian</option>
              <option value="Medical Power of Attorney">Medical Power of Attorney</option>
              <option value="Healthcare Proxy">Healthcare Proxy</option>
              <option value="Next of Kin / Sibling">Next of Kin / Sibling</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Proxy Representation Scope</label>
            <select class="form-control" id="link-scope-select">
              <option value="Full Medical Consent & Financial Responsibility" selected>Full Medical Consent & Financial Responsibility</option>
              <option value="Emergency Medical Decisions Only">Emergency Medical Decisions Only</option>
              <option value="Care Coordination & Appointment Booking">Care Coordination & Appointment Booking</option>
            </select>
          </div>

          <div style="padding:10px 12px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; font-size:12px; color:#166534;">
            ${icons.get('check')}
            <span>Linking authorizes this guardian to provide consent and coordinate appointments for the selected dependent patient in accordance with hospital policy.</span>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-link-guardian">Confirm & Link Patient</button>
      `
    });

    document.getElementById('btn-confirm-link-guardian').onclick = () => {
      const pSel = document.getElementById('link-patient-select');
      const targetPatient = patients.find(p => p.id === pSel.value) || patients[0];
      const rel = document.getElementById('link-rel-select').value;
      const scope = document.getElementById('link-scope-select').value;

      g.patientId = targetPatient.id;
      g.patientName = targetPatient.name;
      g.mrn = targetPatient.mrn;
      g.linkedPatientId = targetPatient.id;
      g.linkedPatientName = targetPatient.name;
      g.relationship = rel;
      g.proxyScope = scope;

      // Synchronize with patient record
      const fullPatient = store.getState().patients.find(p => p.id === targetPatient.id || p.mrn === targetPatient.mrn);
      if (fullPatient) {
        fullPatient.guardianName = g.guardianName || g.name;
        fullPatient.guardianRelationship = rel;
        fullPatient.guardianPhone = g.phone;
        fullPatient.guardianId = g.id;
        const isVer = (g.idStatus === 'Verified') || (g.status && g.status.toLowerCase().includes('verified') && !g.status.toLowerCase().includes('pending'));
        fullPatient.guardianVerified = isVer;
        fullPatient.guardianStatus = isVer ? 'Verified' : 'Pending Verification';
      }

      store.save();
      store.addAuditLog('Guardian Management', 'Link Guardian', `${g.guardianName || g.name} -> ${targetPatient.name} (${targetPatient.mrn})`, `Linked as ${rel} (${scope})`);
      components.closeModal();
      components.showToast(`Guardian ${g.guardianName || g.name} successfully linked to ${targetPatient.name}!`, 'success');

      const container = document.getElementById('patients-tab-content') || document.getElementById('page-content-scroll') || document.getElementById('main-content');
      if (container && window.MedoraGuardiansPage && document.getElementById('tbl-guardians-body')) {
        window.MedoraGuardiansPage.render(container);
      } else if (container && window.MedoraPatientProfilePage && window.location.hash.includes('patient-profile')) {
        const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
        const currentPid = urlParams.get('id');
        if (currentPid) window.MedoraPatientProfilePage.render(container, currentPid);
      }
    };
  }

  function openVerifyGuardianDocModal(guardianId) {
    const store = window.MedoraStore;
    const guardians = store.getFacilityGuardians();
    const g = guardians.find(item => item.id === guardianId) || guardians[0];
    if (!g) return;

    components.showModal({
      title: `Verify Guardian Documents — ${g.guardianName || g.name}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:15px; font-weight:700;">${g.guardianName || g.name}</div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Relationship: <strong>${g.relationship}</strong> to <strong>${g.patientName || g.linkedPatientName}</strong> (${g.mrn || 'MRN-LINKED'})
              </div>
            </div>
            <span class="badge ${g.status && g.status.includes('Active') ? 'badge-mint' : 'badge-warning'}">
              ${g.status || 'Active Guardian'}
            </span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; font-size:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-light);">
            <span style="color:var(--text-secondary);">Supporting Document Type:</span>
            <strong>${g.legalDocType || 'Court Guardianship Order / Parental Certification'}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-light);">
            <span style="color:var(--text-secondary);">Attached File Reference:</span>
            <span class="text-mono" style="font-weight:600;">${g.documentRef || 'DOC-GRD-LEGAL-CERT.pdf'}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-light);">
            <span style="color:var(--text-secondary);">National ID / Ghana Card:</span>
            <span class="text-mono" style="font-weight:700;">${g.nationalId || 'GHA-718294012-3'}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-light);">
            <span style="color:var(--text-secondary);">Current Verification Status:</span>
            <span style="font-weight:600; color:var(--success);">${g.docVerification || 'Verified (National ID & Proof of Guardianship)'}</span>
          </div>
        </div>

        <div style="background:#F5F5F5; padding:12px; border-radius:6px; font-size:12px; margin-bottom:14px;">
          <div style="font-weight:600; margin-bottom:6px;">Verification Checklist:</div>
          <label style="display:flex; align-items:center; gap:8px; margin-bottom:4px; cursor:pointer;">
            <input type="checkbox" checked id="chk-g-id" />
            <span>Guardian identity verified against Ghana Card / NIR register</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; margin-bottom:4px; cursor:pointer;">
            <input type="checkbox" checked id="chk-g-doc" />
            <span>Certified proof of parental responsibility or legal power of attorney confirmed</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
            <input type="checkbox" checked id="chk-g-link" />
            <span>Authority linked to dependent patient account for treatment authorizations</span>
          </label>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" id="btn-confirm-verify-guardian-doc">
          ${icons.get('shieldCheck')} Verify & Authorize Documents
        </button>
      `
    });

    document.getElementById('btn-confirm-verify-guardian-doc').onclick = () => {
      g.status = 'Active & Verified Valid';
      g.idStatus = 'Verified';
      g.docVerification = 'Verified Valid (Legal Certification Confirmed)';
      g.verificationDate = new Date().toISOString().split('T')[0];
      g.verifiedBy = store.getState().receptionist ? store.getState().receptionist.name : 'Olivia Carter (REC-014)';

      // Synchronize with linked patient record
      const linkedPid = g.patientId || g.linkedPatientId;
      const fullPatient = store.getState().patients.find(p => p.id === linkedPid || p.mrn === g.mrn);
      if (fullPatient) {
        fullPatient.guardianName = g.guardianName || g.name;
        fullPatient.guardianRelationship = g.relationship;
        fullPatient.guardianPhone = g.phone;
        fullPatient.guardianId = g.id;
        fullPatient.guardianVerified = true;
        fullPatient.guardianStatus = 'Verified';
      }

      store.save();
      store.addAuditLog('Guardian Management', 'Verify Guardian Documents', `${g.guardianName || g.name} (${g.id})`, 'Supporting documents verified valid');
      components.closeModal();
      components.showToast(`Supporting legal documents verified and authorized for ${g.guardianName || g.name}!`, 'success');

      const container = document.getElementById('patients-tab-content') || document.getElementById('page-content-scroll') || document.getElementById('main-content');
      if (container && window.MedoraGuardiansPage && document.getElementById('tbl-guardians-body')) {
        window.MedoraGuardiansPage.render(container);
      } else if (container && window.MedoraPatientProfilePage && window.location.hash.includes('patient-profile')) {
        const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
        const currentPid = urlParams.get('id');
        if (currentPid) window.MedoraPatientProfilePage.render(container, currentPid);
      }
    };
  }

  function openViewGuardianModal(guardianId) {
    const store = window.MedoraStore;
    const guardians = store.getFacilityGuardians();
    const g = guardians.find(item => item.id === guardianId) || guardians[0];
    if (!g) return;

    const isVerified = (g.idStatus === 'Verified') || (g.status && g.status.toLowerCase().includes('verified') && !g.status.toLowerCase().includes('pending'));

    components.showModal({
      title: `Guardian Information Profile — ${g.id}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:16px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="display:flex; align-items:center; gap:12px;">
              ${components.renderAvatar(g.guardianName || g.name, 36)}
              <div>
                <div style="font-size:16px; font-weight:700; color:var(--text-primary);">${g.guardianName || g.name}</div>
                <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                  Guardian ID: <span class="text-mono" style="font-weight:600;">${g.id}</span> · Relationship: <strong>${g.relationship}</strong>
                </div>
              </div>
            </div>
            <span class="badge ${isVerified ? 'badge-mint' : 'badge-warning'}">
              <span class="badge-dot"></span>${isVerified ? (g.status || 'Active & Verified Valid') : 'Pending Verification'}
            </span>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
          <div style="padding:10px; border:1px solid var(--border-light); border-radius:6px; background:#fff;">
            <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Contact Phone</div>
            <div style="font-size:13px; font-weight:600; margin-top:2px;">${g.phone}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-light); border-radius:6px; background:#fff;">
            <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Email Address</div>
            <div style="font-size:13px; margin-top:2px;">${g.email || 'No email registered'}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-light); border-radius:6px; background:#fff;">
            <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">National ID (Ghana Card)</div>
            <div class="text-mono" style="font-size:13px; font-weight:600; margin-top:2px;">${g.nationalId || 'GHA-718294012-3'}</div>
          </div>
          <div style="padding:10px; border:1px solid var(--border-light); border-radius:6px; background:#fff;">
            <div style="font-size:11px; font-weight:600; color:var(--text-muted); text-transform:uppercase;">Residential Address</div>
            <div style="font-size:12px; margin-top:2px;">${g.address || 'Accra, Ghana'}</div>
          </div>
        </div>

        <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px; background:#fff;">
          <div style="font-size:12px; font-weight:600; margin-bottom:8px;">Linked Dependent Patient Account</div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:600; font-size:13.5px;">${g.patientName || g.linkedPatientName}</div>
              <div class="text-mono" style="font-size:11.5px; color:var(--text-secondary);">${g.mrn || 'MRN-LINKED'}</div>
            </div>
            <a href="#patient-profile?id=${g.patientId || g.linkedPatientId}" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal()">
              View Patient Chart
            </a>
          </div>
        </div>

        <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; background:#FAFBFB;">
          <div style="font-size:12px; font-weight:600; margin-bottom:6px;">Supporting Legal Document Certification</div>
          <div style="display:flex; justify-content:space-between; font-size:12px;">
            <span>Document: <strong>${g.legalDocType || 'Parental Verification'}</strong></span>
            <span class="badge ${isVerified ? 'badge-mint' : 'badge-warning'}">${g.docVerification || (isVerified ? 'Verified Valid' : 'Pending Verification')}</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
            File: <span class="text-mono">${g.documentRef || 'DOC-GRD-LEGAL-CERT.pdf'}</span> · Verifier: <strong>${isVerified ? (g.verifiedBy || 'Olivia Carter (REC-014)') : 'Pending Document Review'}</strong>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!isVerified ? `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openVerifyGuardianDocModal('${g.id}')">
            ${icons.get('shieldCheck')} Verify Supporting Documents
          </button>
        ` : ''}
        <button class="btn ${isVerified ? 'btn-primary' : 'btn-secondary'}" onclick="MedoraComponents.closeModal(); MedoraActions.openLinkGuardianModal('${g.id}')">
          Link Another Patient
        </button>
      `
    });
  }

  function openUploadDocModal(prePatientId = null, preCategory = 'Registration Form') {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();

    components.showModal({
      title: 'Upload Administrative Document',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="doc-upload-patient">
            ${patients.map(p => `<option value="${p.id}" ${prePatientId === p.id ? 'selected' : ''}>${p.name} (${p.mrn})</option>`).join('')}
          </select>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Document Category <span class="required">*</span></label>
            <select class="form-control" id="doc-upload-category">
              <option value="Referral Letter" ${preCategory === 'Referral Letter' ? 'selected' : ''}>Upload Referral Letter</option>
              <option value="Identity Proof" ${preCategory === 'Identity Proof' ? 'selected' : ''}>Upload ID Proof (Ghana Card / Passport)</option>
              <option value="Insurance Card" ${preCategory === 'Insurance Card' ? 'selected' : ''}>Upload Insurance Card</option>
              <option value="Consent Form" ${preCategory === 'Consent Form' ? 'selected' : ''}>Upload Consent Forms</option>
              <option value="Registration Form" ${preCategory === 'Registration Form' ? 'selected' : ''}>Registration Form</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Select File (PDF / Image) <span class="required">*</span></label>
            <input type="file" class="form-control" id="doc-upload-file" accept=".pdf,image/*" required />
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-uploaded-doc">Upload & Archive</button>
      `
    });

    document.getElementById('btn-save-uploaded-doc').onclick = () => {
      const pSel = document.getElementById('doc-upload-patient');
      const patientId = pSel.value;
      const patientName = pSel.options[pSel.selectedIndex].text.split(' (')[0];
      const category = document.getElementById('doc-upload-category').value;

      store.getState().administrativeDocuments.unshift({
        id: 'DOC-ADM-' + Math.floor(100 + Math.random() * 900),
        name: `Upload_${category.replace(/\s+/g, '_')}_${patientName.replace(/\s+/g, '_')}.pdf`,
        patientId,
        patientName,
        type: category,
        uploadedBy: `${store.getState().receptionist.name} (Front Desk)`,
        uploadDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'Active'
      });

      store.addAuditLog('Document Management', 'Upload Document', `${category} (${patientName})`, 'Archived');
      components.closeModal();
      components.showToast('Document uploaded and archived successfully.', 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }
    };
  }

  function openPrintRegistrationFormModal() {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();

    components.showModal({
      title: 'Print Registration Forms',
      bodyHtml: `
        <div>
          <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:14px;">
            Print an official patient registration intake slip for a registered patient, or print a blank front-desk intake form for walk-in arrivals.
          </p>
          <div class="form-group">
            <label class="form-label">Form Type</label>
            <select class="form-control" id="reg-form-mode-select">
              <option value="patient">Completed Registration Slip (Select Patient)</option>
              <option value="blank">Blank Intake & Consent Form (Walk-in Desk)</option>
            </select>
          </div>
          <div class="form-group" id="reg-form-patient-group">
            <label class="form-label">Select Patient</label>
            <select class="form-control" id="reg-form-patient-select">
              ${patients.map(p => `<option value="${p.id}">${p.name} (${p.mrn}) — Health ID: ${p.healthId || 'Pending'}</option>`).join('')}
            </select>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-do-print-reg-form">
          ${icons.get('printer')} Print Form
        </button>
      `
    });

    const modeSel = document.getElementById('reg-form-mode-select');
    const patGroup = document.getElementById('reg-form-patient-group');
    if (modeSel && patGroup) {
      modeSel.onchange = () => {
        patGroup.style.display = modeSel.value === 'blank' ? 'none' : 'block';
      };
    }

    document.getElementById('btn-do-print-reg-form').onclick = () => {
      const mode = document.getElementById('reg-form-mode-select').value;
      components.closeModal();
      if (mode === 'blank') {
        printBlankRegistrationForm();
      } else {
        const pid = document.getElementById('reg-form-patient-select').value;
        printRegistrationSlip(pid);
      }
    };
  }

  function printBlankRegistrationForm() {
    const store = window.MedoraStore;
    const fac = store.getActiveFacility();
    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">${fac.address} • Tel: ${fac.phone}</div>
          <div class="slip-title">Official Patient Registration & Consent Intake Form</div>
        </div>
        <div style="margin:14px 0; font-size:12px; line-height:1.8;">
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Full Legal Name: _____________________________________________</div>
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Date of Birth: _______________ Gender: [ ] M  [ ] F  [ ] Other</div>
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Ghana Card / National ID: ____________________________________</div>
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Mobile Phone: ________________ Email: _______________________</div>
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Residential Address: _________________________________________</div>
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Emergency Contact: ___________________ Relationship: __________ Phone: ______________</div>
          <div style="border-bottom:1px dashed #CCC; margin-bottom:8px;">Insurance Provider & Policy #: _______________________________</div>
        </div>
        <div style="font-size:11px; color:#555; margin-top:14px; border:1px solid #DDD; padding:8px; border-radius:4px;">
          <strong>PATIENT DATA CONSENT:</strong> I hereby authorize MEDORA Healthcare to create and maintain my electronic administrative and health records for the purpose of medical care and treatment.
          <div style="margin-top:20px;">Patient / Guardian Signature: _______________________  Date: ______________</div>
        </div>
      </div>
    `;
    components.printSlip(slipHtml);
  }

  function openViewDocumentModal(docId) {
    const store = window.MedoraStore;
    const doc = store.getState().administrativeDocuments.find(d => d.id === docId);
    if (!doc) return;

    const patient = store.getState().patients.find(p => p.id === doc.patientId);
    const consent = (store.getState().consentRecords || []).find(c => c.patientId === doc.patientId);
    const isConsentRestricted = (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
                                (consent && (consent.status === 'Restricted' || consent.privacyRestricted));

    if (isConsentRestricted && (doc.type === 'Referral Letter' || doc.consentRestricted)) {
      components.showModal({
        title: `Restricted Document — Consent Protected`,
        bodyHtml: `
          <div style="background:#FFFBEB; border:1px solid #FCD34D; border-radius:var(--border-radius); padding:20px; text-align:center;">
            <div style="margin-bottom:10px; color:#D97706;">${icons.get('shieldCheck')}</div>
            <div style="font-weight:700; font-size:14px; color:#92400E;">Active Patient Consent Restriction Enforced</div>
            <div style="font-size:12.5px; color:#78350F; margin-top:6px; line-height:1.5;">
              The patient <strong>${doc.patientName} (${doc.patientId})</strong> has an active privacy consent restriction. Detailed clinical and referral attachments in this category are masked in compliance with patient safety protocols.
            </div>
            <div style="margin-top:14px;">
              <span class="badge badge-warning">Category Masked: ${doc.type}</span>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        `
      });
      return;
    }

    components.showModal({
      title: `Document Preview — ${doc.name}`,
      bodyHtml: `
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:20px; text-align:center; min-height:220px; display:flex; flex-direction:column; justify-content:center; align-items:center;">
          <div style="margin-bottom:10px; color:var(--text-secondary);">${icons.get('fileText')}</div>
          <div style="font-weight:700; font-size:14px;">${doc.name}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
            Patient: ${doc.patientName} (${doc.patientId}) • Category: ${doc.type}
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
            Uploaded by ${doc.uploadedBy} on ${doc.uploadDate}
          </div>
          <div style="margin-top:16px; font-size:11px; background:#EEEEEE; color:#111111; padding:4px 10px; border-radius:4px;">
            Digital Signature Validated • Verified Administrative Document
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraActions.downloadDocumentAction('${doc.id}')">Download</button>
      `
    });
  }

  function downloadDocumentAction(docId) {
    components.showToast('Downloading document file to local station...', 'info');
  }

  function printDocumentAction(docId) {
    components.showToast('Document dispatched to local front-desk printer.', 'info');
  }

  function openViewScanModal(scanId) {
    const store = window.MedoraStore;
    const scan = store.getState().legacyScans.find(s => s.id === scanId);
    if (!scan) return;

    const cat = scan.category || scan.documentCategory || 'Historical Outpatient Paper Chart';
    const draftText = scan.extractedDraft || `DOCUMENT REF: ${scan.id} | PATIENT: ${scan.patientName} | FILE: ${scan.fileNumber || 'N/A'} | OCR: [Digitized historical paper chart — text extraction complete]`;
    const isEncrypted = scan.isEncrypted !== undefined ? scan.isEncrypted : (
      (scan.attachmentStatus && scan.attachmentStatus.toLowerCase().includes('encrypt')) ||
      (scan.indexingStatus && scan.indexingStatus.toLowerCase().includes('indexed'))
    );
    const secHash = scan.securityHash || 'SHA-256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069';
    const algo = scan.encryptionAlgorithm || (isEncrypted ? 'AES-256-GCM' : 'None');

    components.showModal({
      title: `OCR Draft Review & Security Verification — ${scan.id}`,
      bodyHtml: `
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:var(--border-radius); padding:12px 14px; margin-bottom:14px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px;">
            <div><strong>Patient:</strong> ${scan.patientName} <span class="text-mono" style="color:#64748B;">(${scan.mrn || 'MRN-N/A'})</span></div>
            <div><strong>Archive File #:</strong> <span class="text-mono">${scan.fileNumber || 'ARC-2026-N/A'}</span></div>
            <div><strong>Document Type:</strong> ${cat}</div>
            <div><strong>Scanned By:</strong> ${scan.scannedBy || 'Reception Desk'}</div>
            <div><strong>Scan Timestamp:</strong> ${scan.scanDate || scan.uploadDate || 'Recent'}</div>
            <div><strong>Pages Scanned:</strong> ${scan.pagesScanned || 1} page(s) • 300 DPI</div>
          </div>
        </div>

        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:14px; font-size:12px; color:#166534; display:flex; align-items:center; justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:8px;">
            ${icons.get('shieldCheck')}
            <div>
              <strong>Encryption Integrity:</strong> ${isEncrypted ? `Encrypted with ${algo}` : 'Pending AES-256 Encryption'}
              <div class="text-mono" style="font-size:11px; color:#15803D; word-break:break-all; margin-top:2px;">Security Hash: ${secHash}</div>
            </div>
          </div>
          <span class="badge ${isEncrypted ? 'badge-success' : 'badge-warning'}">${isEncrypted ? 'Encrypted' : 'Draft'}</span>
        </div>

        <div class="form-group">
          <label class="form-label">Auto-Categorised Document Type</label>
          <select class="form-control" id="modal-ocr-category">
            <option value="Historical Outpatient Paper Chart" ${cat.includes('Outpatient') ? 'selected' : ''}>Historical Outpatient Paper Chart</option>
            <option value="Previous Inpatient Discharge Summary" ${cat.includes('Discharge') ? 'selected' : ''}>Previous Inpatient Discharge Summary</option>
            <option value="External Referral Letter" ${cat.includes('Referral') ? 'selected' : ''}>External Referral Letter</option>
            <option value="Signed Institutional Consent Document" ${cat.includes('Consent') ? 'selected' : ''}>Signed Institutional Consent Document</option>
            <option value="National ID / Ghana Card Photocopy" ${cat.includes('Ghana') || cat.includes('Identity') || cat.includes('National ID') ? 'selected' : ''}>National ID / Ghana Card Photocopy</option>
            <option value="Historical Immunization & Health Booklet" ${cat.includes('Immunization') || cat.includes('Vaccination') ? 'selected' : ''}>Historical Immunization & Health Booklet</option>
            <option value="Paper ECG Tracing Strips" ${cat.includes('ECG') ? 'selected' : ''}>Paper ECG Tracing Strips</option>
            <option value="Registration Form / Intake Sheet" ${cat.includes('Registration') || cat.includes('Intake') ? 'selected' : ''}>Registration Form / Intake Sheet</option>
            <option value="Legacy Surgical Theater Registry" ${cat.includes('Surgical') ? 'selected' : ''}>Legacy Surgical Theater Registry</option>
            <option value="Historical Inpatient Bed Chart" ${cat.includes('Bed Chart') ? 'selected' : ''}>Historical Inpatient Bed Chart</option>
            <option value="External Diagnostic Paper Packet" ${cat.includes('Diagnostic') ? 'selected' : ''}>External Diagnostic Paper Packet</option>
            <option value="Legacy Physical Therapy Log" ${cat.includes('Physical Therapy') ? 'selected' : ''}>Legacy Physical Therapy Log</option>
          </select>
        </div>

        <div class="form-group">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <label class="form-label" style="margin-bottom:0;">Extracted OCR Metadata & Optical Text (Editable Draft)</label>
            <span class="form-hint" style="margin:0; font-size:11px;">Staff may correct scanning artefacts before saving</span>
          </div>
          <textarea class="form-control" id="modal-ocr-draft-text" rows="6" style="font-size:12px; font-family:monospace; line-height:1.5;">${draftText}</textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-ocr-draft-modal">
          ${icons.get('check')} Save OCR Draft & Category Edits
        </button>
      `
    });

    const saveBtn = document.getElementById('btn-save-ocr-draft-modal');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const newCat = document.getElementById('modal-ocr-category').value;
        const newText = document.getElementById('modal-ocr-draft-text').value;

        scan.category = newCat;
        scan.documentCategory = newCat;
        scan.extractedDraft = newText;
        scan.ocrStatus = 'OCR Verified (Staff Edited)';
        scan.qualityCheck = 'Passed (Staff Reviewed)';

        store.addAuditLog('Legacy Record Scanning', 'Update OCR Draft', `${scan.id} (${scan.patientName})`, `Updated category to ${newCat} and saved edited OCR draft.`);
        store.save();

        components.closeModal();
        components.showToast(`OCR draft edits for ${scan.id} saved successfully!`, 'success');

        // Re-render scanning view if active
        const scanContainer = document.getElementById('patients-tab-content');
        if (scanContainer && window.MedoraScanningPage) {
          window.MedoraScanningPage.render(scanContainer);
        }
      };
    }
  }

  function openNewConversationModal() {
    const store = window.MedoraStore;
    const staffByDept = {
      'Doctors': [
        { name: 'Dr. Sarah Bennett', role: 'Attending Physician (General Medicine)', dept: 'General Internal Medicine' },
        { name: 'Dr. Robert Chen', role: 'Cardiology Specialist', dept: 'Cardiology' },
        { name: 'Dr. Michael Taylor', role: 'Orthopedic Surgeon', dept: 'Orthopedics' },
        { name: 'Dr. Kwame Boateng', role: 'Family Medicine Lead', dept: 'Family Practice' }
      ],
      'Nurses': [
        { name: 'Triage Nurse Station (Sister Clara)', role: 'Triage Sister / Charge Nurse', dept: 'Triage & Nursing' },
        { name: 'Nurse Brenda Miller', role: 'Outpatient Clinical Nurse', dept: 'Outpatient Nursing' },
        { name: 'Staff Nurse Kofi Arthur', role: 'Emergency Nursing Desk', dept: 'Emergency Care' }
      ],
      'Laboratory': [
        { name: 'Central Diagnostic Laboratory (Samuel Owusu)', role: 'Chief Medical Technologist', dept: 'Pathology & Diagnostics' },
        { name: 'Phlebotomy Station Window 1', role: 'Specimen Draw Coordinator', dept: 'Phlebotomy Bay' }
      ],
      'Pharmacy': [
        { name: 'Outpatient Pharmacy Desk (Counter 3)', role: 'Dispensing Pharmacist Lead', dept: 'Pharmacy Services' },
        { name: 'George Lamptey (Clinical Pharmacist)', role: 'Inpatient Drug Verification', dept: 'Inpatient Dispensary' }
      ],
      'Billing Department': [
        { name: 'Central Cashier & Billing (Window 1)', role: 'Cashier Desk Officer', dept: 'Patient Accounts' },
        { name: 'Linda Osei (Billing Supervisor)', role: 'Revenue Cycle Supervisor', dept: 'Finance & Patient Accounts' },
        { name: 'NHIS Insurance Desk', role: 'Claims Adjudication Officer', dept: 'Insurance Verification' }
      ]
    };

    components.showModal({
      title: 'Start Secure Department Communication',
      bodyHtml: `
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12px; color:#166534; display:flex; align-items:center; gap:8px;">
          ${icons.get('shieldCheck')}
          <span><strong>ENCRYPTED CLINICAL CHANNEL:</strong> Inter-departmental communication is logged with complete audit trail for patient confidentiality compliance.</span>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Target Channel / Department <span style="color:#DC2626;">*</span></label>
          <select class="form-control" id="new-msg-dept" style="font-weight:600;">
            <option value="Doctors">Secure Chat with Doctors</option>
            <option value="Nurses">Secure Chat with Nurses</option>
            <option value="Laboratory">Secure Chat with Laboratory</option>
            <option value="Pharmacy">Secure Chat with Pharmacy</option>
            <option value="Billing Department">Secure Chat with Billing Department</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Select Staff Recipient <span style="color:#DC2626;">*</span></label>
          <select class="form-control" id="new-msg-recipient">
            <!-- Populated dynamically -->
          </select>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Subject / Patient Reference</label>
          <input type="text" class="form-control" id="new-msg-subject" placeholder="e.g. Urgent intake status, co-pay query, bed assignment..." />
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label class="form-label">Initial Message <span style="color:#DC2626;">*</span></label>
          <textarea class="form-control" id="new-msg-text" rows="3" placeholder="Write administrative message to department staff..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-send-new-conv">
          ${icons.get('send')} Open Secure Channel
        </button>
      `
    });

    const deptSelect = document.getElementById('new-msg-dept');
    const recipSelect = document.getElementById('new-msg-recipient');

    function updateRecipients() {
      if (!deptSelect || !recipSelect) return;
      const deptKey = deptSelect.value;
      const staffList = staffByDept[deptKey] || staffByDept['Doctors'];
      recipSelect.innerHTML = staffList.map(s => `
        <option value="${s.name}" data-role="${s.role}" data-dept="${s.dept}">${s.name} (${s.role})</option>
      `).join('');
    }

    if (deptSelect) {
      deptSelect.onchange = updateRecipients;
      updateRecipients();
    }

    const sendBtn = document.getElementById('btn-send-new-conv');
    if (sendBtn) {
      sendBtn.onclick = () => {
        const textInput = document.getElementById('new-msg-text');
        const text = textInput ? textInput.value.trim() : '';
        if (!text) {
          components.showToast('Please enter an initial message before sending.', 'warning');
          return;
        }

        const selectedOption = recipSelect.options[recipSelect.selectedIndex];
        const contactName = selectedOption.value;
        const role = selectedOption.getAttribute('data-role');
        const department = selectedOption.getAttribute('data-dept');
        const channel = deptSelect.value;
        const subject = document.getElementById('new-msg-subject') ? document.getElementById('new-msg-subject').value.trim() : '';
        const fullMessage = subject ? `[${subject}] ${text}` : text;

        let category = 'Doctors';
        if (channel.includes('Nurse')) category = 'Nursing';
        else if (channel.includes('Lab')) category = 'Laboratory';
        else if (channel.includes('Pharm')) category = 'Pharmacy';
        else if (channel.includes('Bill')) category = 'Billing';

        if (store && store.createConversation) {
          const newConv = store.createConversation({
            contactName,
            role,
            department,
            category,
            initialMessage: fullMessage
          });
          components.closeModal();
          components.showToast(`Secure communication channel opened with ${contactName}.`, 'success');
          if (window.MedoraRouter && window.MedoraRouter.navigate) {
            window.MedoraRouter.navigate('messages');
          }
        } else {
          components.closeModal();
          components.showToast('Message sent! Conversation created.', 'success');
        }
      };
    }
  }

  function logoutAction() {
    const store = window.MedoraStore;
    store.logout();
    window.location.hash = '#login';
    if (window.MedoraComponents && window.MedoraComponents.showToast) {
      window.MedoraComponents.showToast('You have been logged out of the Reception Portal.', 'neutral');
    }
    if (window.MedoraRouter && window.MedoraRouter.renderAppShell) {
      window.MedoraRouter.navigate();
    }
  }

  function handleSupportTicketSubmit() {
    const cat = document.getElementById('support-category');
    const urgency = document.getElementById('support-urgency');
    const desc = document.getElementById('support-description');
    const ticketId = 'TKT-' + Math.floor(1000 + Math.random() * 9000);
    components.showToast(`Support Ticket ${ticketId} logged successfully. IT on standby.`, 'success');
    if (desc) desc.value = '';
  }

  function exportReportsCSV() {
    const store = window.MedoraStore;
    const invs = store.getFacilityInvoices();
    components.exportCSV(`Medora-Operational-Reports-${new Date().toISOString().split('T')[0]}.csv`, invs);
  }

  function openAlertSpecificAction(id, type) {
    const t = (type || '').toLowerCase();
    if (t.includes('identity')) window.location.hash = '#identity';
    else if (t.includes('consent')) window.location.hash = '#consent';
    else if (t.includes('referral')) window.location.hash = '#referrals';
    else if (t.includes('admission')) window.location.hash = '#admissions';
    else if (t.includes('payment') || t.includes('billing')) window.location.hash = '#billing';
    else window.location.hash = '#notifications';
  }

  function markNotificationRead(id) {
    markNotificationReadAction(id);
  }

  return {
    openRegisterPatientModal,
    openConvertAnonymousModal,
    openDuplicateComparisonModal,
    openBookAppointmentModal,
    openRescheduleModal,
    openCheckinModal,
    openCheckoutModal,
    openRegisterWalkinModal,
    handleCallNextPatient,
    callSpecificPatient,
    openCreateAdmissionModal,
    openTransferBedModal,
    coordinateDischargeAction,
    openReceiveReferralModal,
    openGenerateInvoiceModal,
    openReceivePaymentModal,
    openCareProgramPaymentModal,
    openPackagePaymentModal,
    openSubscriptionPaymentModal,
    printRegistrationSlip,
    printVisitTokenSlip,
    printQueueSlip,
    printReceiptSlip,
    printInvoiceSlip,
    printAdmissionSlip,
    printReferralLetter,
    downloadReferralPDF,
    printLabSlip,
    printCareScheduleSlip,
    printConsentForm,
    openBookForPatient,
    openBookForDoctor,
    openBookSlotModal,
    openBookForDepartment,
    openEditPatientModal,
    openScheduleReferralModal,
    openUpdateReferralStatusModal,
    openAssignDoctorModal,
    markWalkinCompleted,
    cancelAppointmentAction,
    confirmAppointmentAction,
    viewDoctorAvailabilityModal,
    prioritizeEmergencyAction,
    openAssignPriorityModal,
    markNotificationReadAction,
    acknowledgeAlertAction,
    openNotificationDetailsModal,
    openAuditDetailsModal,
    updateQueueStatusAction,
    openTransferQueueModal,
    openBlockSlotModal,
    openHolidayScheduleModal,
    openDepartmentDoctorsModal,
    openBookLabModal,
    openViewLabDetailsModal,
    openRescheduleLabModal,
    openLabStatusModal,
    guidePatientToPharmacy,
    checkPharmacyOrderStatus,
    viewPrescriptionStatus,
    viewPharmacyPaymentStatus,
    printPharmacyRoutingSlip,
    openCareProgramModal,
    openAppointmentDetailsModal,
    openQueueDetailsModal,
    openQueueHistoryDetailsModal,
    openCareProgramDetailsModal,
    openVerifyIdentityModal,
    openViewIdentityDetailsModal,
    openRequestMergeModal,
    openSubmitMergeModal: openRequestMergeModal,
    openVerifyHealthIdModal,
    openViewMergeStatusModal,
    openUploadConsentModal,
    openRequestMissingConsentModal,
    openRegisterGuardianModal,
    openLinkGuardianModal,
    openVerifyGuardianDocModal,
    openViewGuardianModal,
    openUploadDocModal,
    openPrintRegistrationFormModal,
    printBlankRegistrationForm,
    openViewDocumentModal,
    downloadDocumentAction,
    printDocumentAction,
    openViewScanModal,
    openNewConversationModal,
    logoutAction,
    handleSupportTicketSubmit,
    exportReportsCSV,
    openAlertSpecificAction,
    markNotificationRead,
    openPatientProfile,
    openUploadedDocumentPreview,
    openBlankOutpatientConsentPreview,
    printBlankOutpatientConsentForm,
    downloadBlankOutpatientConsentPDF,
    closeSecondaryModal
  };
})();
