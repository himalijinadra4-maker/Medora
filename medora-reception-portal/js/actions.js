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
          <div class="a4-consent-brand"><img src="assets/logo/medorea-logo.png" alt="MEDOREA" style="height:28px; width:auto; object-fit:contain; display:inline-block; vertical-align:middle;" /></div>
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
  function openRegisterPatientModal(options = {}) {
    const store = window.MedoraStore;
    const activeFac = store.getActiveFacility();
    const tempSuffix = Math.floor(10000 + Math.random() * 90000);
    const tempMrn = 'ST-' + tempSuffix;
    const tempHealthId = 'MID-GH-' + Math.floor(100000 + Math.random() * 900000);
    const returnToWalkin = !!(options && options.returnToWalkin);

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
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:8px;">
              <label class="form-label" style="margin-bottom:0;">Age / Date of Birth <span class="required">*</span></label>
              <div class="segmented-toggle" id="reg-age-dob-toggle" style="display:inline-flex; border:1px solid var(--border-color); border-radius:6px; overflow:hidden; background:var(--app-bg);">
                <button type="button" class="btn-seg-age active" data-mode="dob" id="btn-mode-dob" style="padding:3px 10px; font-size:11px; font-weight:600; border:none; cursor:pointer; background:#007BBF; color:#FFFFFF;">Date of Birth</button>
                <button type="button" class="btn-seg-age" data-mode="estimated" id="btn-mode-age" style="padding:3px 10px; font-size:11px; font-weight:600; border:none; border-left:1px solid var(--border-color); cursor:pointer; background:transparent; color:var(--heading-color);">Age</button>
              </div>
            </div>

            <!-- Date of Birth Mode -->
            <div id="reg-dob-wrapper">
              <div style="display:flex; gap:8px; align-items:center;">
                <input type="date" class="form-control" id="reg-dob" value="1988-06-15" required style="flex:1;" />
                <span class="badge badge-success" id="reg-dob-calc-age" style="white-space:nowrap; font-size:11px; padding:6px 10px;">Age: 38 yrs</span>
              </div>
              <div class="form-hint">Verified Date of Birth — age is calculated automatically.</div>
            </div>

            <!-- Manual Age Mode -->
            <div id="reg-manual-age-wrapper" style="display:none;">
              <div style="display:flex; gap:8px; align-items:center;">
                <input type="number" class="form-control" id="reg-age-value" min="0" max="130" placeholder="Enter age (e.g. 42)" style="flex:1;" />
                <select class="form-control" id="reg-age-unit" style="width:115px;">
                  <option value="Years">Years</option>
                  <option value="Months">Months</option>
                  <option value="Days">Days</option>
                </select>
              </div>
              <div class="form-hint" style="color:#B45309;">
                <strong>Estimated Age:</strong> Exact Date of Birth will NOT be fabricated or required.
              </div>
            </div>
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

    // Age vs Date of Birth Segmented Toggle
    let ageInputMode = 'dob';
    const btnModeDob = document.getElementById('btn-mode-dob');
    const btnModeAge = document.getElementById('btn-mode-age');
    const dobWrap = document.getElementById('reg-dob-wrapper');
    const ageWrap = document.getElementById('reg-manual-age-wrapper');
    const dobInputEl = document.getElementById('reg-dob');
    const dobCalcBadge = document.getElementById('reg-dob-calc-age');
    const ageValueEl = document.getElementById('reg-age-value');

    function updateCalculatedAgeDisplay() {
      if (!dobInputEl || !dobCalcBadge) return;
      const calc = store.calculateAgeFromDob ? store.calculateAgeFromDob(dobInputEl.value) : null;
      dobCalcBadge.textContent = calc ? `Age: ${calc.display}` : 'Select DOB';
    }

    function setAgeDobMode(mode) {
      ageInputMode = mode === 'estimated' ? 'estimated' : 'dob';
      const isDob = ageInputMode === 'dob';
      if (dobWrap) dobWrap.style.display = isDob ? 'block' : 'none';
      if (ageWrap) ageWrap.style.display = isDob ? 'none' : 'block';
      if (dobInputEl) dobInputEl.required = isDob;
      if (ageValueEl) ageValueEl.required = !isDob;
      if (btnModeDob) {
        btnModeDob.style.background = isDob ? '#007BBF' : 'transparent';
        btnModeDob.style.color = isDob ? '#FFFFFF' : '#0A3858';
        btnModeDob.classList.toggle('active', isDob);
      }
      if (btnModeAge) {
        btnModeAge.style.background = !isDob ? '#007BBF' : 'transparent';
        btnModeAge.style.color = !isDob ? '#FFFFFF' : '#0A3858';
        btnModeAge.classList.toggle('active', !isDob);
      }
      if (isDob) updateCalculatedAgeDisplay();
    }

    if (btnModeDob) btnModeDob.onclick = () => setAgeDobMode('dob');
    if (btnModeAge) btnModeAge.onclick = () => setAgeDobMode('estimated');
    if (dobInputEl) {
      dobInputEl.addEventListener('change', updateCalculatedAgeDisplay);
      updateCalculatedAgeDisplay();
    }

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
      const dob = ageInputMode === 'dob' ? document.getElementById('reg-dob').value : null;
      const ageValue = ageInputMode === 'estimated' && document.getElementById('reg-age-value') ? document.getElementById('reg-age-value').value : null;
      const ageUnit = ageInputMode === 'estimated' && document.getElementById('reg-age-unit') ? document.getElementById('reg-age-unit').value : 'Years';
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
        ageInputMode,
        ageValue,
        ageUnit,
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
      components.showToast(`Patient ${newPatient.name} successfully registered!`, 'success');

      // Refresh view to display new patient in table and dashboard statistics immediately
      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
      }

      if (returnToWalkin) {
        setTimeout(() => {
          openRegisterWalkinModal(newPatient.id);
        }, 200);
        return;
      }

      // Show Registration Successful modal with Print Patient Sticker, Book Appointment, View Patient Profile
      setTimeout(() => {
        openRegistrationSuccessModal(newPatient);
      }, 150);
    };
  }

  function openRegistrationSuccessModal(patient) {
    if (!patient) return;
    const patId = patient.hospitalPatientId || patient.id || 'N/A';
    const mrn = patient.mrn || 'N/A';
    components.showModal({
      title: 'Registration Successful',
      bodyHtml: `
        <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:18px; text-align:center; margin-bottom:16px;">
          <div style="display:inline-flex; align-items:center; justify-content:center; width:44px; height:44px; border-radius:50%; background:#111111; color:#FFFFFF; margin-bottom:10px;">
            ${icons.get('check')}
          </div>
          <div style="font-size:17px; font-weight:700; color:#111111; margin-bottom:4px;">Registration Successful</div>
          <div style="font-size:12.5px; color:#555555;">Patient record has been saved to the active registry.</div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:13px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:6px; padding:14px;">
          <div style="grid-column:1 / -1;">
            <div style="font-size:11px; color:#666666; text-transform:uppercase; font-weight:600;">Patient Name</div>
            <div style="font-size:15px; font-weight:700; color:#111111;">${escapeActionHtml(patient.name)}</div>
          </div>
          <div>
            <div style="font-size:11px; color:#666666; text-transform:uppercase; font-weight:600;">Generated Patient ID</div>
            <div class="text-mono" style="font-weight:700; color:#111111;">${escapeActionHtml(patId)}</div>
          </div>
          <div>
            <div style="font-size:11px; color:#666666; text-transform:uppercase; font-weight:600;">MRN</div>
            <div class="text-mono" style="font-weight:700; color:#111111;">${escapeActionHtml(mrn)}</div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraActions.printPatientSticker('${patient.id}')">
          ${icons.get('printer')} Print Patient Sticker
        </button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openBookAppointmentModal('${patient.id}');">
          ${icons.get('appointments')} Book Appointment
        </button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); window.location.hash='#patient-profile?id=${encodeURIComponent(patient.id)}';">
          ${icons.get('eye')} View Patient Profile
        </button>
      `,
      sizeClass: 'modal-md'
    });
  }

  // --- 1A-2. EMERGENCY PATIENT REGISTRATION (TEMP-2026-xxx, Zero Mandatory Identity Fields) ---
  function openEmergencyRegistrationModal() {
    const store = window.MedoraStore;
    const previewTempId = store.generateNextTempPatientId ? store.generateNextTempPatientId() : 'TEMP-2026-004';
    const now = new Date();
    const defaultArrival = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const receptionist = store.getState().receptionist || { name: 'Olivia Carter', staffId: 'REC-014' };

    const bodyHtml = `
      <form id="modal-emergency-reg-form">
        <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; padding:12px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:#991B1B; font-weight:700;">Auto-Generated Temporary Patient ID</div>
            <div class="text-mono" style="font-size:16px; font-weight:700; color:#111111; margin-top:2px;" id="emer-temp-id-preview">${previewTempId}</div>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <span class="badge badge-warning"><span class="badge-dot"></span>Identity: Pending Verification</span>
          </div>
        </div>

        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:#333333;">
          <strong>Unidentified / Emergency Intake Policy:</strong> No personal identity, phone, Ghana Card, DOB, address, guardian, or Medora ID fields are required. Emergency care proceeds immediately; identity can be updated or linked later under <em>Patient Identity</em>.
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Patient Name <span style="font-weight:400; color:var(--text-muted);">(Optional — leave blank if unknown)</span></label>
            <input type="text" class="form-control" id="emer-reg-name" placeholder="Leave blank for 'Unknown Emergency Patient'" />
          </div>

          <div class="form-group">
            <label class="form-label">Gender <span style="font-weight:400; color:var(--text-muted);">(Optional)</span></label>
            <select class="form-control" id="emer-reg-gender">
              <option value="Unknown">Unknown / Not Determined</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Estimated Age <span style="font-weight:400; color:var(--text-muted);">(Optional)</span></label>
            <div style="display:flex; gap:8px;">
              <input type="number" class="form-control" id="emer-reg-age" min="0" max="130" placeholder="e.g. 35" style="flex:1;" />
              <select class="form-control" id="emer-reg-age-unit" style="width:110px;">
                <option value="Years">Years</option>
                <option value="Months">Months</option>
                <option value="Days">Days</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Emergency Arrival Date & Time</label>
            <input type="text" class="form-control" id="emer-reg-arrival" value="${defaultArrival}" />
          </div>

          <div class="form-group" style="grid-column:1 / -1;">
            <label class="form-label">Reason for Emergency Registration / Arrival</label>
            <input type="text" class="form-control" id="emer-reg-reason" placeholder="e.g. Road traffic accident, unconscious arrival, acute chest pain..." />
          </div>

          <div class="form-group">
            <label class="form-label">Guardian Name <span style="font-weight:400; color:var(--text-muted);">(If available)</span></label>
            <input type="text" class="form-control" id="emer-reg-guardian-name" placeholder="Optional" />
          </div>

          <div class="form-group">
            <label class="form-label">Guardian Relationship <span style="font-weight:400; color:var(--text-muted);">(If available)</span></label>
            <input type="text" class="form-control" id="emer-reg-guardian-rel" placeholder="e.g. Spouse, Parent, Bystander" />
          </div>

          <div class="form-group">
            <label class="form-label">Guardian Contact Number <span style="font-weight:400; color:var(--text-muted);">(If available)</span></label>
            <input type="text" class="form-control" id="emer-reg-guardian-phone" placeholder="Optional" />
          </div>

          <div class="form-group">
            <label class="form-label">Emergency Contact Details <span style="font-weight:400; color:var(--text-muted);">(If available)</span></label>
            <input type="text" class="form-control" id="emer-reg-contact" placeholder="Name / Phone (optional)" />
          </div>

          <div class="form-group" style="grid-column:1 / -1;">
            <label class="form-label">Optional Intake Notes</label>
            <textarea class="form-control" id="emer-reg-notes" rows="2" placeholder="Ambulance handover notes, identifying belongings, physical description (optional)..."></textarea>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:1px solid var(--border-light); font-size:11.5px; color:var(--text-secondary);">
          <span>Responsible Receptionist: <strong>${receptionist.name} (${receptionist.staffId})</strong></span>
          <span>Facility: <strong>St. Jude Medical Center</strong></span>
        </div>
      </form>
    `;

    components.showModal({
      title: 'Emergency Patient Registration (Temporary ID)',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-emergency-reg">
          ${icons.get('alertTriangle')} Register Emergency Patient
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-submit-emergency-reg').onclick = () => {
      const emerPatient = store.registerEmergencyPatient({
        name: document.getElementById('emer-reg-name').value,
        gender: document.getElementById('emer-reg-gender').value,
        estimatedAge: document.getElementById('emer-reg-age').value,
        estimatedAgeUnit: document.getElementById('emer-reg-age-unit').value,
        arrivalDateTime: document.getElementById('emer-reg-arrival').value,
        reason: document.getElementById('emer-reg-reason').value,
        guardianName: document.getElementById('emer-reg-guardian-name').value,
        guardianRelationship: document.getElementById('emer-reg-guardian-rel').value,
        guardianPhone: document.getElementById('emer-reg-guardian-phone').value,
        emergencyContactPhone: document.getElementById('emer-reg-contact').value,
        notes: document.getElementById('emer-reg-notes').value
      });

      components.showToast(`Emergency patient registered with Temporary ID ${emerPatient.tempPatientId}!`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();

      // Show post-registration quick action confirmation dialog
      components.showModal({
        title: `Emergency Patient Registered — ${emerPatient.tempPatientId}`,
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:14px;">
            <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <div>
                  <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:600;">Generated Temporary Patient ID</div>
                  <div class="text-mono" style="font-size:18px; font-weight:700; color:#111111;">${emerPatient.tempPatientId}</div>
                </div>
                <span class="badge badge-warning"><span class="badge-dot"></span>Pending Verification</span>
              </div>
              <div style="margin-top:10px; font-size:12.5px; color:#333333; line-height:1.6;">
                <div><strong>Patient Label:</strong> ${escapeActionHtml(emerPatient.name)}</div>
                <div><strong>Arrival:</strong> ${escapeActionHtml(emerPatient.arrivalDateTime)} · <strong>Registered By:</strong> ${escapeActionHtml(emerPatient.registeredBy)}</div>
                <div><strong>Reason:</strong> ${escapeActionHtml(emerPatient.emergencyReason)}</div>
              </div>
            </div>
            <div style="font-size:12px; color:var(--text-secondary);">
              Proceed directly to the emergency queue or inpatient admission workflow without waiting for full identity verification or digital consent.
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
          <button class="btn btn-secondary" id="btn-emer-to-queue">Proceed to Emergency Queue</button>
          <button class="btn btn-primary" id="btn-emer-to-admission">Proceed to Emergency Admission</button>
        `
      });

      document.getElementById('btn-emer-to-queue').onclick = () => {
        try {
          const doc = store.suggestAvailableDoctor('General Medicine');
          const tok = store.generateQueueToken({
            patientId: emerPatient.id,
            patientName: emerPatient.name,
            mrn: emerPatient.tempPatientId,
            doctorId: doc ? doc.id : 'DOC-101',
            department: doc ? doc.department : 'General Medicine',
            priority: 'Emergency',
            reason: emerPatient.emergencyReason
          });
          components.closeModal();
          components.showToast(`Emergency Queue Token ${tok.token} issued for ${emerPatient.tempPatientId}!`, 'success');
          window.location.hash = '#queue';
        } catch (err) {
          components.showToast(err.message, 'error');
        }
      };

      document.getElementById('btn-emer-to-admission').onclick = () => {
        components.closeModal();
        openCreateAdmissionModal(true, emerPatient.id);
      };
    };
  }

  // --- 1A-3. REGISTER EXISTING MEDORA PATIENT AT ST. JUDE MEDICAL CENTER ---
  function openRegisterExistingMedoraModal() {
    const store = window.MedoraStore;
    let fetchedLookup = null;

    const bodyHtml = `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px; color:#333333;">
          <strong>Cross-Facility Medora Registration (St. Jude Medical Center):</strong> Retrieve authorized master demographic details using a patient's Universal Medora ID and assign a local St. Jude Hospital Patient ID (<span class="text-mono">ST-xxxxx</span>). Medical records from other hospitals are <strong>never</strong> automatically exposed.
        </div>

        <div style="display:flex; gap:8px; align-items:flex-end;">
          <div class="form-group" style="flex:1; margin-bottom:0;">
            <label class="form-label">Step 1: Enter Existing Universal Medora ID <span class="required">*</span></label>
            <input type="text" class="form-control text-mono" id="existing-medora-id-input" placeholder="e.g. MED-PAT-009 or MED-PAT-001" />
          </div>
          <button type="button" class="btn btn-primary" id="btn-fetch-medora-patient" style="height:38px;">
            ${icons.get('search')} Fetch Patient
          </button>
        </div>

        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; font-size:11.5px; color:var(--text-secondary);">
          <span>Demo IDs:</span>
          <button type="button" class="btn btn-secondary btn-sm medora-sample-chip" data-id="MED-PAT-009" style="padding:2px 8px; font-size:11px;">MED-PAT-009 (Mercy General)</button>
          <button type="button" class="btn btn-secondary btn-sm medora-sample-chip" data-id="MED-PAT-010" style="padding:2px 8px; font-size:11px;">MED-PAT-010 (Korle-Bu)</button>
          <button type="button" class="btn btn-secondary btn-sm medora-sample-chip" data-id="MED-PAT-001" style="padding:2px 8px; font-size:11px;">MED-PAT-001 (Already at St. Jude)</button>
          <button type="button" class="btn btn-secondary btn-sm medora-sample-chip" data-id="MED-PAT-999" style="padding:2px 8px; font-size:11px;">MED-PAT-999 (Not Found)</button>
        </div>

        <div id="existing-medora-result-area"></div>
      </div>
    `;

    components.showModal({
      title: 'Register Existing Medora Patient at St. Jude Medical Center',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" id="btn-confirm-existing-medora" disabled style="opacity:0.5;">
          ${icons.get('check')} Register at St. Jude Medical Center
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const inputEl = document.getElementById('existing-medora-id-input');
    const fetchBtn = document.getElementById('btn-fetch-medora-patient');
    const resultArea = document.getElementById('existing-medora-result-area');
    const confirmBtn = document.getElementById('btn-confirm-existing-medora');

    function setConfirmEnabled(enabled) {
      if (!confirmBtn) return;
      confirmBtn.disabled = !enabled;
      confirmBtn.style.opacity = enabled ? '1' : '0.5';
    }

    function runLookup() {
      const q = (inputEl ? inputEl.value : '').trim();
      fetchedLookup = store.lookupUniversalMedoraPatient(q);
      setConfirmEnabled(false);

      if (!fetchedLookup.found) {
        resultArea.innerHTML = `
          <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; padding:14px;">
            <div style="font-weight:700; color:#991B1B; font-size:13px; margin-bottom:4px;">Medora ID Not Found</div>
            <div style="font-size:12px; color:#7F1D1D; margin-bottom:10px;">
              No patient record was found matching Universal Medora ID <strong class="text-mono">${escapeActionHtml(q || '(blank)')}</strong>. Please check the ID and retry, or register as a new patient.
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-medora-retry">Retry Lookup</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-medora-go-new">Proceed to New Patient Registration</button>
            </div>
          </div>
        `;
        document.getElementById('btn-medora-retry').onclick = () => {
          inputEl.focus();
          inputEl.select();
        };
        document.getElementById('btn-medora-go-new').onclick = () => {
          components.closeModal();
          openRegisterPatientModal();
        };
        return;
      }

      const rec = fetchedLookup.record;
      const assocHtml = (rec.facilityAssociations || []).map(f =>
        `<span class="badge badge-neutral" style="margin-right:4px;">${escapeActionHtml(f.facilityName)} (${escapeActionHtml(f.facilityPatientId)})</span>`
      ).join('') || 'None Listed';

      if (fetchedLookup.alreadyRegisteredLocally) {
        const localP = fetchedLookup.localPatient;
        resultArea.innerHTML = `
          <div style="background:#FEF3C7; border:1px solid #FCD34D; border-radius:6px; padding:14px;">
            <div style="font-weight:700; color:#92400E; font-size:13px; margin-bottom:4px;">Patient Already Registered at St. Jude Medical Center</div>
            <div style="font-size:12px; color:#78350F; margin-bottom:10px;">
              <strong>${escapeActionHtml(localP.name)}</strong> (<span class="text-mono">${escapeActionHtml(rec.medoraId)}</span>) already has an active record at this hospital with Hospital Patient ID <strong class="text-mono">${escapeActionHtml(localP.hospitalPatientId || localP.mrn)}</strong>. Duplicate local registration is prevented.
            </div>
            <div style="font-size:11.5px; color:#555; margin-bottom:10px;">
              <strong>Known Facility Associations:</strong> ${assocHtml}
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-open-existing-local-record">
              ${icons.get('eye')} Open Existing Patient Record
            </button>
          </div>
        `;
        document.getElementById('btn-open-existing-local-record').onclick = () => {
          components.closeModal();
          window.location.hash = `#patient-profile?id=${localP.id}`;
        };
        return;
      }

      // Eligible to register at St. Jude Medical Center
      resultArea.innerHTML = `
        <div style="border:1px solid #DDDDDD; border-radius:6px; overflow:hidden;">
          <div style="background:#F5F5F5; padding:10px 14px; border-bottom:1px solid #DDDDDD; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-weight:700; font-size:13px;">Retrieved Authorized Patient Identity</span>
            <span class="badge badge-success"><span class="badge-dot"></span>${escapeActionHtml(rec.identityStatus || 'Verified')}</span>
          </div>
          <div style="padding:14px; display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px;">
            <div><span style="color:var(--text-secondary); font-size:11px; display:block;">Patient Name</span><strong>${escapeActionHtml(rec.name)}</strong></div>
            <div><span style="color:var(--text-secondary); font-size:11px; display:block;">Universal Medora ID (Unchanged)</span><strong class="text-mono">${escapeActionHtml(rec.medoraId)}</strong></div>
            <div><span style="color:var(--text-secondary); font-size:11px; display:block;">Date of Birth / Age</span><strong>${rec.dob ? `${escapeActionHtml(rec.dob)} (${rec.age} yrs)` : `${escapeActionHtml(rec.ageDisplay || (rec.age + ' yrs (Estimated)'))}`}</strong></div>
            <div><span style="color:var(--text-secondary); font-size:11px; display:block;">Gender</span><strong>${escapeActionHtml(rec.gender)}</strong></div>
            <div><span style="color:var(--text-secondary); font-size:11px; display:block;">Permitted Contact Details</span><strong>${escapeActionHtml(rec.phone || 'Restricted')}</strong></div>
            <div><span style="color:var(--text-secondary); font-size:11px; display:block;">Permitted Facility Associations</span>${assocHtml}</div>
          </div>
          <div style="padding:10px 14px; background:#EFF6FF; border-top:1px solid #BFDBFE; font-size:11.5px; color:#1E40AF;">
            <strong>Privacy Guard:</strong> Clinical diagnoses, notes, labs, and prescriptions from other hospitals are strictly isolated and NOT exposed here. Registering will assign a new local St. Jude Medical Center Patient ID (<span class="text-mono">ST-xxxxx</span>).
          </div>
          <div style="padding:10px 14px; background:#FAFAFA; border-top:1px solid #EEEEEE;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; font-weight:600;">
              <input type="checkbox" id="chk-verify-existing-medora" />
              <span>I have verified the patient's identity in person and confirmed the details above.</span>
            </label>
          </div>
        </div>
      `;

      const verifyChk = document.getElementById('chk-verify-existing-medora');
      if (verifyChk) {
        verifyChk.onchange = () => setConfirmEnabled(verifyChk.checked);
      }
    }

    if (fetchBtn) fetchBtn.onclick = runLookup;
    if (inputEl) {
      inputEl.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runLookup();
        }
      };
    }

    document.querySelectorAll('.medora-sample-chip').forEach(btn => {
      btn.onclick = () => {
        if (inputEl) inputEl.value = btn.getAttribute('data-id');
        runLookup();
      };
    });

    if (confirmBtn) {
      confirmBtn.onclick = () => {
        if (!fetchedLookup || !fetchedLookup.found || fetchedLookup.alreadyRegisteredLocally) return;
        const res = store.registerExistingMedoraPatient(fetchedLookup.record.medoraId);
        if (res.error) {
          components.showToast(res.error, 'error');
          return;
        }
        if (res.duplicate) {
          components.showToast('Patient is already registered at St. Jude Medical Center.', 'warning');
          return;
        }
        const p = res.patient;
        components.closeModal();
        components.showToast(`${p.name} registered at St. Jude Medical Center! Hospital ID: ${p.hospitalPatientId} · Universal Medora ID: ${p.medoraId}`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      };
    }
  }

  // --- 1A-4. UPDATE TEMPORARY PATIENT DETAILS (No Existing Medora Account Confirmed) ---
  function openUpdateTemporaryPatientModal(patientId) {
    const store = window.MedoraStore;
    const p = store.getFacilityPatients().find(x => x.id === patientId || x.tempPatientId === patientId || x.mrn === patientId);
    if (!p) {
      components.showToast('Temporary patient record not found.', 'error');
      return;
    }

    const bodyHtml = `
      <form id="modal-update-temp-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:13px;">Updating Temporary Record: <span class="text-mono">${escapeActionHtml(p.tempPatientId || p.mrn)}</span></div>
          <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
            Current Label: ${escapeActionHtml(p.name)} · Arrival: ${escapeActionHtml(p.arrivalDateTime || p.regDate)}. Temporary ID will be retained as a historical reference, and all emergency, admission, queue, and billing records will be preserved.
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Verified First Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="utp-first-name" placeholder="e.g. Kofi" required />
          </div>
          <div class="form-group">
            <label class="form-label">Verified Last Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="utp-last-name" placeholder="e.g. Mensah" required />
          </div>

          <div class="form-group">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="form-label" style="margin-bottom:0;">Date of Birth / Age</label>
              <div style="display:inline-flex; border:1px solid var(--border-color); border-radius:6px; overflow:hidden;">
                <button type="button" id="utp-mode-dob" style="padding:2px 8px; font-size:11px; font-weight:600; border:none; cursor:pointer; background:#007BBF; color:#FFF;">DOB</button>
                <button type="button" id="utp-mode-age" style="padding:2px 8px; font-size:11px; font-weight:600; border:none; border-left:1px solid var(--border-color); cursor:pointer; background:var(--app-bg); color:var(--heading-color);">Age</button>
              </div>
            </div>
            <div id="utp-dob-wrap">
              <input type="date" class="form-control" id="utp-dob" value="1985-05-15" />
            </div>
            <div id="utp-age-wrap" style="display:none;">
              <div style="display:flex; gap:6px;">
                <input type="number" class="form-control" id="utp-age-val" min="0" max="130" value="${p.ageValue || ''}" placeholder="Estimated age" style="flex:1;" />
                <select class="form-control" id="utp-age-unit" style="width:100px;">
                  <option value="Years" ${p.ageUnit === 'Years' ? 'selected' : ''}>Years</option>
                  <option value="Months" ${p.ageUnit === 'Months' ? 'selected' : ''}>Months</option>
                  <option value="Days" ${p.ageUnit === 'Days' ? 'selected' : ''}>Days</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Gender</label>
            <select class="form-control" id="utp-gender">
              <option value="Male" ${p.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Female" ${p.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Other" ${p.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Phone Number</label>
            <input type="text" class="form-control" id="utp-phone" placeholder="+233 24 555 0199" />
          </div>
          <div class="form-group">
            <label class="form-label">National ID / Ghana Card</label>
            <input type="text" class="form-control" id="utp-ghana-card" placeholder="e.g. GHA-719284019-2" />
          </div>
          <div class="form-group" style="grid-column:1 / -1;">
            <label class="form-label">Residential Address</label>
            <input type="text" class="form-control" id="utp-address" placeholder="Street address / city" />
          </div>
          <div class="form-group">
            <label class="form-label">Emergency Contact Name</label>
            <input type="text" class="form-control" id="utp-emer-name" placeholder="Next of kin name" />
          </div>
          <div class="form-group">
            <label class="form-label">Emergency Contact Phone</label>
            <input type="text" class="form-control" id="utp-emer-phone" placeholder="Next of kin phone" />
          </div>
        </div>
      </form>
    `;

    components.showModal({
      title: `Update Patient Details — ${p.tempPatientId || p.mrn}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-temp-details">
          ${icons.get('check')} Save Verified Details
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    let utpMode = 'dob';
    const bDob = document.getElementById('utp-mode-dob');
    const bAge = document.getElementById('utp-mode-age');
    const wDob = document.getElementById('utp-dob-wrap');
    const wAge = document.getElementById('utp-age-wrap');
    bDob.onclick = () => {
      utpMode = 'dob';
      wDob.style.display = 'block';
      wAge.style.display = 'none';
      bDob.style.background = '#007BBF'; bDob.style.color = '#FFF';
      bAge.style.background = '#F4F7FA'; bAge.style.color = '#0A3858';
    };
    bAge.onclick = () => {
      utpMode = 'estimated';
      wDob.style.display = 'none';
      wAge.style.display = 'block';
      bAge.style.background = '#007BBF'; bAge.style.color = '#FFF';
      bDob.style.background = '#F4F7FA'; bDob.style.color = '#0A3858';
    };

    document.getElementById('btn-save-temp-details').onclick = () => {
      const form = document.getElementById('modal-update-temp-form');
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const updated = store.updateTemporaryPatientDetails(p.id, {
        firstName: document.getElementById('utp-first-name').value.trim(),
        lastName: document.getElementById('utp-last-name').value.trim(),
        ageInputMode: utpMode,
        dob: utpMode === 'dob' ? document.getElementById('utp-dob').value : null,
        ageValue: utpMode === 'estimated' ? document.getElementById('utp-age-val').value : null,
        ageUnit: utpMode === 'estimated' ? document.getElementById('utp-age-unit').value : 'Years',
        gender: document.getElementById('utp-gender').value,
        phone: document.getElementById('utp-phone').value,
        ghanaCardId: document.getElementById('utp-ghana-card').value,
        address: document.getElementById('utp-address').value,
        emergencyContactName: document.getElementById('utp-emer-name').value,
        emergencyPhone: document.getElementById('utp-emer-phone').value
      });
      components.closeModal();
      components.showToast(`Temporary patient updated to ${updated.name} (${updated.hospitalPatientId} / ${updated.medoraId}). Historical ID retained.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
    };
  }

  // --- 1A-5. LINK TEMPORARY EMERGENCY PATIENT TO EXISTING MEDORA ID (Side-by-Side Verification) ---
  function openLinkTemporaryToMedoraModal(tempPatientId) {
    const store = window.MedoraStore;
    const tempP = store.getFacilityPatients().find(x => x.id === tempPatientId || x.tempPatientId === tempPatientId || x.mrn === tempPatientId);
    if (!tempP || !tempP.isTemporary) {
      components.showToast('Temporary emergency patient record not found.', 'error');
      return;
    }

    let retrieved = null;

    const bodyHtml = `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div style="background:#FEF3C7; border:1px solid #FCD34D; border-radius:6px; padding:10px 14px; font-size:12px; color:#92400E;">
          <strong>Identity Linking Safety Policy:</strong> Records are NEVER merged automatically based on name similarity alone. Fetch the exact existing Universal Medora ID, verify all demographic fields side-by-side, and explicitly confirm. All emergency, admission, queue, billing, and audit records will be preserved with <span class="text-mono">${escapeActionHtml(tempP.tempPatientId || tempP.mrn)}</span> retained as a historical reference.
        </div>

        <div style="display:flex; gap:8px; align-items:flex-end;">
          <div class="form-group" style="flex:1; margin-bottom:0;">
            <label class="form-label">Existing Universal Medora ID <span class="required">*</span></label>
            <input type="text" class="form-control text-mono" id="link-medora-id-input" placeholder="e.g. MED-PAT-001 or MED-PAT-011" />
          </div>
          <button type="button" class="btn btn-primary" id="btn-fetch-link-medora" style="height:38px;">
            ${icons.get('search')} Search / Fetch Patient
          </button>
        </div>

        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; font-size:11.5px; color:var(--text-secondary);">
          <span>Sample Medora IDs:</span>
          <button type="button" class="btn btn-secondary btn-sm link-sample-chip" data-id="MED-PAT-011" style="padding:2px 8px; font-size:11px;">MED-PAT-011 (Ibrahim Sulemana)</button>
          <button type="button" class="btn btn-secondary btn-sm link-sample-chip" data-id="MED-PAT-012" style="padding:2px 8px; font-size:11px;">MED-PAT-012 (Priscilla Mensah)</button>
          <button type="button" class="btn btn-secondary btn-sm link-sample-chip" data-id="MED-PAT-001" style="padding:2px 8px; font-size:11px;">MED-PAT-001 (Marcus Vance)</button>
        </div>

        <div id="link-side-by-side-container">
          <div style="padding:18px; text-align:center; border:1px dashed #CCCCCC; border-radius:6px; font-size:12px; color:var(--text-secondary);">
            Enter an existing Medora ID and click <strong>Search / Fetch Patient</strong> to begin side-by-side identity verification.
          </div>
        </div>

        <div style="font-size:11px; color:var(--text-muted);">
          <em>Note: Final production cross-facility identity linking & reconciliation rules remain configurable pending client confirmation.</em>
        </div>
      </div>
    `;

    components.showModal({
      title: `Link Temporary Patient (${tempP.tempPatientId || tempP.mrn}) to Existing Medora ID`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-link-medora" disabled style="opacity:0.5;">
          ${icons.get('check')} Confirm Identity Link
        </button>
      `,
      sizeClass: 'modal-xl'
    });

    const idInput = document.getElementById('link-medora-id-input');
    const fetchBtn = document.getElementById('btn-fetch-link-medora');
    const containerEl = document.getElementById('link-side-by-side-container');
    const confirmBtn = document.getElementById('btn-confirm-link-medora');

    function setConfirm(ok) {
      confirmBtn.disabled = !ok;
      confirmBtn.style.opacity = ok ? '1' : '0.5';
    }

    function runFetch() {
      const q = (idInput.value || '').trim();
      const lookup = store.lookupUniversalMedoraPatient(q);
      retrieved = null;
      setConfirm(false);

      if (!lookup.found) {
        containerEl.innerHTML = `
          <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; padding:14px; font-size:12.5px; color:#991B1B;">
            <strong>No Medora Patient Found:</strong> Could not find Universal Medora ID <span class="text-mono">${escapeActionHtml(q)}</span>. Verify the ID or use <em>Update Patient Details</em> instead.
          </div>
        `;
        return;
      }

      retrieved = lookup.record;
      const genderMismatch = tempP.gender && tempP.gender !== 'Unknown' && retrieved.gender && tempP.gender !== retrieved.gender;

      containerEl.innerHTML = `
        ${genderMismatch ? `
          <div style="background:#FEF2F2; border:1px solid #DC2626; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#991B1B;">
            <strong>WARNING — Demographic Mismatch Detected:</strong> Recorded temporary gender (<strong>${escapeActionHtml(tempP.gender)}</strong>) differs from retrieved Medora patient gender (<strong>${escapeActionHtml(retrieved.gender)}</strong>). Verify carefully before linking!
          </div>
        ` : ''}

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:12px;">
          <div style="border:1px solid #DDDDDD; border-radius:6px; padding:14px; background:#FAFAFA;">
            <div style="font-size:11px; text-transform:uppercase; font-weight:700; color:#B45309; margin-bottom:8px;">Temporary Emergency Record (Source)</div>
            <div style="font-size:13px; font-weight:700; margin-bottom:6px;">${escapeActionHtml(tempP.name)}</div>
            <div style="font-size:12px; line-height:1.7;">
              <div><strong>Temp ID:</strong> <span class="text-mono">${escapeActionHtml(tempP.tempPatientId || tempP.mrn)}</span></div>
              <div><strong>Estimated Age:</strong> ${escapeActionHtml(store.formatPatientAge(tempP))}</div>
              <div><strong>Gender:</strong> ${escapeActionHtml(tempP.gender || 'Unknown')}</div>
              <div><strong>Arrival:</strong> ${escapeActionHtml(tempP.arrivalDateTime || tempP.regDate)}</div>
              <div><strong>Reason:</strong> ${escapeActionHtml(tempP.emergencyReason || 'Emergency Intake')}</div>
              <div><strong>Status:</strong> <span class="badge badge-warning">${escapeActionHtml(tempP.identityStatus)}</span></div>
            </div>
          </div>

          <div style="border:2px solid var(--primary-btn); border-radius:8px; padding:14px; background:#FFFFFF;">
            <div style="font-size:11px; text-transform:uppercase; font-weight:700; color:#15803D; margin-bottom:8px;">Retrieved Existing Medora Patient (Target)</div>
            <div style="font-size:13px; font-weight:700; margin-bottom:6px;">${escapeActionHtml(retrieved.name)}</div>
            <div style="font-size:12px; line-height:1.7;">
              <div><strong>Universal Medora ID:</strong> <span class="text-mono">${escapeActionHtml(retrieved.medoraId)}</span></div>
              <div><strong>DOB / Age:</strong> ${retrieved.dob ? `${escapeActionHtml(retrieved.dob)} (${retrieved.age} yrs)` : escapeActionHtml(retrieved.ageDisplay || 'Estimated')}</div>
              <div><strong>Gender:</strong> ${escapeActionHtml(retrieved.gender)}</div>
              <div><strong>Contact:</strong> ${escapeActionHtml(retrieved.phone || 'On File')}</div>
              <div><strong>Ghana Card:</strong> <span class="text-mono">${escapeActionHtml(retrieved.ghanaCardId || 'On File')}</span></div>
              <div><strong>Identity Status:</strong> <span class="badge badge-success">${escapeActionHtml(retrieved.identityStatus || 'Verified')}</span></div>
            </div>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:10px;">
          <label class="form-label">Identity Verification Notes <span class="required">*</span></label>
          <input type="text" class="form-control" id="link-verification-notes" placeholder="e.g. Confirmed via family presentation of Ghana Card & matching medical history" />
        </div>

        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; font-weight:600; padding:10px 12px; background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px;">
          <input type="checkbox" id="chk-confirm-side-by-side" />
          <span>I confirm I have verified this patient's identity side-by-side and approve linking <span class="text-mono">${escapeActionHtml(tempP.tempPatientId || tempP.mrn)}</span> to <span class="text-mono">${escapeActionHtml(retrieved.medoraId)}</span>.</span>
        </label>
      `;

      const chk = document.getElementById('chk-confirm-side-by-side');
      if (chk) chk.onchange = () => setConfirm(chk.checked);
    }

    fetchBtn.onclick = runFetch;
    idInput.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); runFetch(); } };
    document.querySelectorAll('.link-sample-chip').forEach(btn => {
      btn.onclick = () => {
        idInput.value = btn.getAttribute('data-id');
        runFetch();
      };
    });

    confirmBtn.onclick = () => {
      if (!retrieved) return;
      const notes = (document.getElementById('link-verification-notes') ? document.getElementById('link-verification-notes').value : '').trim();
      const res = store.linkTemporaryToExistingMedora(tempP.id, retrieved.medoraId, notes);
      if (res.error) {
        components.showToast(res.error, 'error');
        return;
      }
      components.closeModal();
      components.showToast(`Linked ${res.historicalTempId} to ${res.targetPatient.name} (${res.targetPatient.medoraId}). All records preserved and historical Temp ID retained.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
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
            <span class="duplicate-diff-val text-mono" style="font-weight:600; color:var(--heading-color);">${patientA.healthId || 'MID-GH-829410'}</span>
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

  function formatPatientDob(rawDob) {
    if (!rawDob) return 'Unknown';
    const s = String(rawDob).trim();
    if (!s || ['unknown', 'n/a', 'na', 'null', 'undefined', 'pending'].includes(s.toLowerCase())) return 'Unknown';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T12:00:00Z') : new Date(s);
    if (Number.isNaN(d.getTime())) return 'Unknown';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${day} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }

  // --- 3. BOOK APPOINTMENT MODAL (4 Appointment Types) ---
  function openBookAppointmentModal(prePatientId = null, preDocId = null, preSlot = null, preDate = null, preType = 'General Consultation', preCategory = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();
    const departments = store.getFacilityDepartments ? store.getFacilityDepartments() : [];
    const todayDate = preDate || new Date().toISOString().split('T')[0];

    const APPT_CATEGORIES = [
      { id: 'Doctor Appointment', label: 'Doctor Appointment', desc: 'OPD consultation, teleconsultation, follow-up or care program review', icon: 'users' },
      { id: 'Laboratory Appointment', label: 'Laboratory Appointment', desc: 'Sample collection & test scheduling linked to existing lab orders', icon: 'activity' },
      { id: 'Imaging / Radiology Appointment', label: 'Imaging / Radiology Appointment', desc: 'X-ray, CT Scan, MRI, Ultrasound & diagnostic exam scheduling', icon: 'eye' },
      { id: 'Other Department Appointment', label: 'Other Department Appointment', desc: 'Allied health, physiotherapy, dietetics or other department services', icon: 'layers' }
    ];

    const LAB_TESTS = (() => {
      const defaults = [
        'Complete Blood Count (CBC)',
        'Basic Metabolic Panel (BMP)',
        'Comprehensive Metabolic Panel (CMP)',
        'Lipid Profile',
        'HbA1c (Glycated Hemoglobin)',
        'Thyroid Function Panel (TSH/T3/T4)',
        'Urinalysis (Routine)',
        'Blood Culture & Sensitivity',
        'Liver Function Test (LFT)',
        'Renal Function Test (RFT)'
      ];
      const existing = store.getFacilityLabAppointments ? store.getFacilityLabAppointments() : [];
      const fromExisting = existing.map(x => x.testName || x.test || x.service).filter(Boolean);
      return [...new Set([...fromExisting, ...defaults])];
    })();

    const IMAGING_EXAMS = {
      'X-ray': ['Chest X-ray (PA/Lateral)', 'Abdominal X-ray', 'Spine X-ray', 'Extremity X-ray', 'Pelvis X-ray'],
      'CT Scan': ['CT Head (Non-Contrast)', 'CT Chest', 'CT Abdomen & Pelvis', 'CT Spine', 'CT Angiography'],
      'MRI': ['MRI Brain', 'MRI Cervical/Lumbar Spine', 'MRI Knee', 'MRI Abdomen', 'MRI Shoulder'],
      'Ultrasound': ['Abdominal Ultrasound', 'Pelvic Ultrasound', 'Obstetric Ultrasound', 'Thyroid Ultrasound', 'Doppler Ultrasound'],
      'Other': ['Mammography', 'DEXA Bone Density Scan', 'Fluoroscopy Study', 'Other Modality Exam']
    };

    const DEPT_SERVICES = {
      'Physiotherapy': ['Physical Therapy Assessment', 'Mobility Rehabilitation Session', 'Post-Op Therapy Follow-up'],
      'Dietetics & Nutrition': ['Nutritional Assessment', 'Diabetic Diet Counseling', 'Weight Management Review'],
      'Cardiology': ['ECG / EKG Recording', 'Cardiac Rehabilitation', 'Echocardiogram Scheduling'],
      'Orthopedics': ['Cast / Splint Review', 'Mobility Fitting', 'Rehabilitation Check'],
      'Pediatrics': ['Immunization Visit', 'Growth & Development Check', 'Child Nutrition Counseling'],
      'Neurology': ['EEG Scheduling', 'Neuro-Rehab Consultation'],
      'General Medicine': ['Wound Dressing & Nursing Care', 'Routine Vitals Check', 'Health Screening'],
      'Default': ['Department Assessment', 'Follow-up Service', 'Specialist Referral Visit']
    };

    const TIME_SLOTS = [
      '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
      '11:00 AM', '11:30 AM', '12:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
      '03:00 PM', '03:30 PM', '04:00 PM'
    ];

    let selectedCategory = preCategory || (preDocId || preSlot ? 'Doctor Appointment' : null);
    let selectedPatientId = prePatientId || '';

    function renderCategoryPicker() {
      const bodyHtml = `
        <div>
          <p style="font-size:13px; color:#555555; margin:0 0 14px 0;">Select the appointment category to open its scheduling form.</p>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            ${APPT_CATEGORIES.map(c => `
              <button type="button" class="appt-type-choice-btn" data-category="${c.id}"
                style="text-align:left; background:#FFFFFF; border:1px solid #D1D5DB; border-radius:8px; padding:16px; cursor:pointer; display:flex; flex-direction:column; gap:6px; transition:all 0.15s ease;">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                  <span style="font-size:14px; font-weight:700; color:#111111;">${c.label}</span>
                  <span style="color:#374151;">${icons.get(c.icon) || icons.get('appointments')}</span>
                </div>
                <span style="font-size:12px; color:#6B7280; line-height:1.4;">${c.desc}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
      components.showModal({
        title: 'Book Appointment',
        bodyHtml,
        footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>`,
        sizeClass: 'modal-lg'
      });
      document.querySelectorAll('.appt-type-choice-btn').forEach(btn => {
        btn.onmouseenter = () => { btn.style.borderColor = '#111111'; btn.style.background = '#F9FAFB'; };
        btn.onmouseleave = () => { btn.style.borderColor = '#D1D5DB'; btn.style.background = '#FFFFFF'; };
        btn.onclick = () => {
          selectedCategory = btn.getAttribute('data-category');
          renderBookingForm(selectedCategory);
        };
      });
    }

    function renderPatientDetailsHtml(p) {
      if (!p) {
        return `<div style="font-size:12px; color:#6B7280;">Search and select an existing registered patient above.</div>`;
      }
      const patId = p.hospitalPatientId || p.id;
      const hasConsent = p.consentSigned || p.consentStatus === 'Verified';
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12.5px;">
          <div>
            <div style="font-weight:700; color:#111111;">${escapeActionHtml(p.name)}</div>
            <div class="text-mono" style="font-size:11.5px; color:#555555; margin-top:2px;">
              Patient ID: ${escapeActionHtml(patId)} • MRN: ${escapeActionHtml(p.mrn || 'N/A')} • Phone: ${escapeActionHtml(p.phone || 'N/A')}
            </div>
          </div>
          <span class="badge ${hasConsent ? 'badge-success' : 'badge-warning'}">
            ${hasConsent ? 'Consent Active' : (p.consentStatus || 'Pending Consent')}
          </span>
        </div>
      `;
    }

    function renderBookingForm(category) {
      const initialPat = selectedPatientId ? patients.find(p => p.id === selectedPatientId) : null;
      const docInitial = preDocId ? doctors.find(d => d.id === preDocId) : null;
      const initialDept = docInitial ? docInitial.department : (departments.length ? departments[0].name : 'General Medicine');
      const deptNames = [...new Set([...departments.map(d => d.name), ...doctors.map(d => d.department), 'Physiotherapy', 'Dietetics & Nutrition'])].filter(Boolean);

      let typeSpecificHtml = '';

      if (category === 'Doctor Appointment') {
        typeSpecificHtml = `
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="book-dept-select" required>
                ${deptNames.map(d => `<option value="${escapeActionHtml(d)}" ${d === initialDept ? 'selected' : ''}>${escapeActionHtml(d)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Doctor <span class="required">*</span></label>
              <select class="form-control" id="book-doctor-select" required></select>
              <div id="book-doc-hint" style="font-size:11px; color:#666666; margin-top:3px;">Filtered by selected department & availability.</div>
            </div>
            <div class="form-group">
              <label class="form-label">Consultation Type <span class="required">*</span></label>
              <select class="form-control" id="book-consult-type">
                <option value="General Consultation" ${preType.includes('General') ? 'selected' : ''}>General Consultation</option>
                <option value="Follow-up Consultation" ${preType.includes('Follow-up') ? 'selected' : ''}>Follow-up Consultation</option>
                <option value="Teleconsultation" ${preType.includes('Teleconsultation') ? 'selected' : ''}>Teleconsultation</option>
                <option value="Care Program Appointment" ${preType.includes('Care Program') ? 'selected' : ''}>Care Program Appointment</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Reason for Visit <span style="font-weight:400; color:#6B7280;">(Optional)</span></label>
              <input type="text" class="form-control" id="book-reason-input" placeholder="Leave blank or enter brief visit reason" value="" />
            </div>
          </div>
        `;
      } else if (category === 'Laboratory Appointment') {
        typeSpecificHtml = `
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#374151;">
            <strong>Scheduling Only:</strong> Reception staff schedule collection slots only and cannot prescribe laboratory tests or create clinical orders.
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Laboratory Test Selection <span class="required">*</span></label>
              <select class="form-control" id="book-lab-test" required>
                <option value="">-- Select test to schedule --</option>
                ${LAB_TESTS.map(t => `<option value="${escapeActionHtml(t)}">${escapeActionHtml(t)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Existing Lab Order / Reference <span style="font-weight:400; color:#6B7280;">(Where required)</span></label>
              <input type="text" class="form-control" id="book-order-ref" placeholder="e.g. LAB-2026-001 (leave blank if none)" value="" />
            </div>
            <div class="form-group">
              <label class="form-label">Referring Doctor <span style="font-weight:400; color:#6B7280;">(If applicable)</span></label>
              <select class="form-control" id="book-ref-doctor">
                <option value="">Not Assigned</option>
                ${doctors.map(d => `<option value="${d.id}">${escapeActionHtml(d.name)} (${escapeActionHtml(d.department)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Additional Instructions <span style="font-weight:400; color:#6B7280;">(Optional)</span></label>
              <input type="text" class="form-control" id="book-extra-instructions" placeholder="Optional scheduling note (e.g. fasting slot)" value="" />
            </div>
          </div>
        `;
      } else if (category === 'Imaging / Radiology Appointment') {
        typeSpecificHtml = `
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#374151;">
            <strong>Scheduling Only:</strong> Appointments route to the Imaging Portal scheduling queue (not directly to the Radiologist reporting worklist).
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Modality <span class="required">*</span></label>
              <select class="form-control" id="book-imaging-modality" required>
                ${Object.keys(IMAGING_EXAMS).map(m => `<option value="${m}">${m}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Examination <span class="required">*</span></label>
              <select class="form-control" id="book-imaging-exam" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">Existing Imaging Order / Reference <span style="font-weight:400; color:#6B7280;">(Where required)</span></label>
              <input type="text" class="form-control" id="book-order-ref" placeholder="e.g. IMG-2026-001 (leave blank if none)" value="" />
            </div>
            <div class="form-group">
              <label class="form-label">Referring Doctor <span style="font-weight:400; color:#6B7280;">(If applicable)</span></label>
              <select class="form-control" id="book-ref-doctor">
                <option value="">Not Assigned</option>
                ${doctors.map(d => `<option value="${d.id}">${escapeActionHtml(d.name)} (${escapeActionHtml(d.department)})</option>`).join('')}
              </select>
            </div>
          </div>
        `;
      } else {
        typeSpecificHtml = `
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="book-other-dept" required>
                ${deptNames.map(d => `<option value="${escapeActionHtml(d)}">${escapeActionHtml(d)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Service <span class="required">*</span></label>
              <select class="form-control" id="book-other-service" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Professional <span style="font-weight:400; color:#6B7280;">(Where applicable)</span></label>
              <select class="form-control" id="book-other-prof">
                <option value="">Not Assigned</option>
                ${doctors.map(d => `<option value="${d.id}">${escapeActionHtml(d.name)} (${escapeActionHtml(d.department)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Referral Reference <span style="font-weight:400; color:#6B7280;">(Where required)</span></label>
              <input type="text" class="form-control" id="book-referral-ref" placeholder="Leave blank if not required" value="" />
            </div>
            <div class="form-group" style="grid-column:1 / -1;">
              <label class="form-label">Reason for Visit <span style="font-weight:400; color:#6B7280;">(Optional)</span></label>
              <input type="text" class="form-control" id="book-reason-input" placeholder="Leave blank or enter brief administrative reason" value="" />
            </div>
          </div>
        `;
      }

      const bodyHtml = `
        <form id="modal-book-appt-form">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid #E5E7EB;">
            <span class="badge badge-neutral" style="font-size:12px; font-weight:700;">${escapeActionHtml(category)}</span>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-change-appt-category">Change Type</button>
          </div>

          <!-- Common Fields: Patient Search & Selected Patient Display -->
          <div class="form-group">
            <label class="form-label">Search Existing Registered Patient <span class="required">*</span></label>
            <input type="text" class="form-control" id="book-patient-search" placeholder="Search by Name, Patient ID or MRN..." style="margin-bottom:8px;" />
            <select class="form-control" id="book-patient-select" required>
              <option value="">-- Select Registered Patient --</option>
              ${patients.map(p => `
                <option value="${p.id}" ${selectedPatientId === p.id ? 'selected' : ''}>
                  ${escapeActionHtml(p.name)} — ID: ${escapeActionHtml(p.hospitalPatientId || p.id)} | MRN: ${escapeActionHtml(p.mrn || 'N/A')}
                </option>
              `).join('')}
            </select>
          </div>
          <div id="book-patient-info-card" style="background:#FAFAFA; border:1px solid #E5E7EB; border-radius:6px; padding:10px 14px; margin-bottom:14px;">
            ${renderPatientDetailsHtml(initialPat)}
          </div>

          <!-- Type-Specific Fields -->
          ${typeSpecificHtml}

          <!-- Common Fields: Date & Available Time Slot -->
          <div class="form-grid" style="margin-top:4px;">
            <div class="form-group">
              <label class="form-label">Appointment Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="book-date-input" value="${todayDate}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Available Time Slot <span class="required">*</span></label>
              <select class="form-control" id="book-slot-select" required>
                ${TIME_SLOTS.map(t => `<option value="${t}" ${preSlot === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
              <div id="slot-availability-hint" style="font-size:11px; color:#666666; margin-top:3px;">Select a date and slot.</div>
            </div>
          </div>
        </form>
      `;

      components.showModal({
        title: `Book Appointment — ${category}`,
        bodyHtml,
        footerHtml: `
          <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
          <button class="btn btn-primary" id="btn-confirm-booking">
            ${icons.get('check')} Confirm Booking
          </button>
        `,
        sizeClass: 'modal-lg'
      });

      const changeBtn = document.getElementById('btn-change-appt-category');
      if (changeBtn) changeBtn.onclick = renderCategoryPicker;

      // Live patient search (Name, Patient ID, MRN)
      const searchInput = document.getElementById('book-patient-search');
      const patSelect = document.getElementById('book-patient-select');
      const patInfo = document.getElementById('book-patient-info-card');

      function refreshPatCard() {
        selectedPatientId = patSelect.value;
        const p = patients.find(pt => pt.id === selectedPatientId) || null;
        if (patInfo) patInfo.innerHTML = renderPatientDetailsHtml(p);
      }

      if (searchInput && patSelect) {
        searchInput.oninput = () => {
          const q = searchInput.value.trim().toLowerCase();
          const filtered = !q ? patients : patients.filter(p =>
            String(p.name || '').toLowerCase().includes(q) ||
            String(p.id || '').toLowerCase().includes(q) ||
            String(p.hospitalPatientId || '').toLowerCase().includes(q) ||
            String(p.mrn || '').toLowerCase().includes(q)
          );
          patSelect.innerHTML = `<option value="">-- Select Registered Patient (${filtered.length}) --</option>` +
            filtered.map(p => `
              <option value="${p.id}" ${selectedPatientId === p.id ? 'selected' : ''}>
                ${escapeActionHtml(p.name)} — ID: ${escapeActionHtml(p.hospitalPatientId || p.id)} | MRN: ${escapeActionHtml(p.mrn || 'N/A')}
              </option>
            `).join('');
          if (filtered.length === 1) patSelect.value = filtered[0].id;
          refreshPatCard();
        };
      }
      if (patSelect) patSelect.onchange = refreshPatCard;

      const dateInput = document.getElementById('book-date-input');
      const slotSelect = document.getElementById('book-slot-select');
      const slotHint = document.getElementById('slot-availability-hint');

      function updateDoctorSlots() {
        const docSel = document.getElementById('book-doctor-select');
        const dateVal = dateInput ? dateInput.value : '';
        if (!docSel || !slotSelect || !dateVal) return;
        const dId = docSel.value;
        if (!dId) return;
        const slotObjects = store.getDoctorSlotsForDate ? store.getDoctorSlotsForDate(dId, dateVal) : [];
        if (slotObjects.length) {
          slotSelect.innerHTML = slotObjects.map(s => {
            if (s.status === 'Booked') return `<option value="${s.time}" disabled>${s.time} — Booked</option>`;
            if (s.status === 'Unavailable') return `<option value="${s.time}" disabled>${s.time} — Unavailable</option>`;
            return `<option value="${s.time}">${s.time} (Available)</option>`;
          }).join('');
          if (preSlot && slotObjects.some(s => s.time === preSlot && s.status === 'Available')) {
            slotSelect.value = preSlot;
          } else {
            const first = slotObjects.find(s => s.status === 'Available');
            if (first) slotSelect.value = first.time;
          }
          if (slotHint) {
            const avail = slotObjects.filter(s => s.status === 'Available').length;
            const booked = slotObjects.filter(s => s.status === 'Booked').length;
            slotHint.textContent = `${avail} available, ${booked} booked on ${dateVal}.`;
          }
        }
      }

      if (category === 'Doctor Appointment') {
        const deptSel = document.getElementById('book-dept-select');
        const docSel = document.getElementById('book-doctor-select');
        const docHint = document.getElementById('book-doc-hint');

        function filterDoctors() {
          const dept = deptSel.value;
          const matching = doctors.filter(d => d.department === dept);
          const list = matching.length ? matching : doctors;
          docSel.innerHTML = list.map(d => `
            <option value="${d.id}" ${(docInitial && docInitial.id === d.id) ? 'selected' : ''}>
              ${escapeActionHtml(d.name)} — ${escapeActionHtml(d.availabilityStatus || 'Available')}
            </option>
          `).join('');
          if (docHint) {
            docHint.textContent = matching.length
              ? `${matching.length} doctor(s) in ${dept}.`
              : `No doctor strictly mapped to ${dept}; showing available doctors.`;
          }
          updateDoctorSlots();
        }
        deptSel.onchange = filterDoctors;
        docSel.onchange = updateDoctorSlots;
        if (dateInput) dateInput.onchange = updateDoctorSlots;
        filterDoctors();
      } else if (category === 'Imaging / Radiology Appointment') {
        const modSel = document.getElementById('book-imaging-modality');
        const examSel = document.getElementById('book-imaging-exam');
        function fillExams() {
          const mod = modSel.value;
          const list = IMAGING_EXAMS[mod] || IMAGING_EXAMS['Other'];
          examSel.innerHTML = list.map(e => `<option value="${escapeActionHtml(e)}">${escapeActionHtml(e)}</option>`).join('');
        }
        modSel.onchange = fillExams;
        fillExams();
        if (slotHint) slotHint.textContent = 'Select an available imaging scheduling slot.';
      } else if (category === 'Other Department Appointment') {
        const deptSel = document.getElementById('book-other-dept');
        const svcSel = document.getElementById('book-other-service');
        function fillServices() {
          const dept = deptSel.value;
          const list = DEPT_SERVICES[dept] || DEPT_SERVICES['Default'];
          svcSel.innerHTML = list.map(s => `<option value="${escapeActionHtml(s)}">${escapeActionHtml(s)}</option>`).join('');
        }
        deptSel.onchange = fillServices;
        fillServices();
        if (slotHint) slotHint.textContent = 'Select an available department slot.';
      } else {
        if (slotHint) slotHint.textContent = 'Select an available laboratory collection slot.';
      }

      document.getElementById('btn-confirm-booking').onclick = () => {
        const patientId = patSelect.value;
        const date = dateInput.value;
        const time = slotSelect.value;
        if (!patientId || !date || !time) {
          components.showToast('Please select a registered patient, date, and available time slot.', 'error');
          return;
        }

        const payload = {
          patientId,
          date,
          time,
          appointmentCategory: category
        };

        if (category === 'Doctor Appointment') {
          const docId = document.getElementById('book-doctor-select').value;
          if (!docId) {
            components.showToast('Please select a doctor.', 'error');
            return;
          }
          payload.doctorId = docId;
          payload.department = document.getElementById('book-dept-select').value;
          payload.type = document.getElementById('book-consult-type').value;
          payload.serviceName = payload.type;
          payload.notes = document.getElementById('book-reason-input').value.trim();
        } else if (category === 'Laboratory Appointment') {
          const test = document.getElementById('book-lab-test').value;
          if (!test) {
            components.showToast('Please select a laboratory test.', 'error');
            return;
          }
          const refDocId = document.getElementById('book-ref-doctor').value;
          const refDoc = refDocId ? doctors.find(d => d.id === refDocId) : null;
          payload.department = 'Laboratory';
          payload.type = 'Laboratory Appointment';
          payload.serviceName = test;
          payload.doctorId = null; // Never assign a random doctor
          payload.orderReference = document.getElementById('book-order-ref').value.trim();
          payload.referringDoctor = refDoc ? refDoc.name : '';
          payload.notes = document.getElementById('book-extra-instructions').value.trim();
        } else if (category === 'Imaging / Radiology Appointment') {
          const modality = document.getElementById('book-imaging-modality').value;
          const exam = document.getElementById('book-imaging-exam').value;
          const refDocId = document.getElementById('book-ref-doctor').value;
          const refDoc = refDocId ? doctors.find(d => d.id === refDocId) : null;
          payload.department = 'Imaging & Radiology';
          payload.type = 'Imaging / Radiology Appointment';
          payload.modality = modality;
          payload.serviceName = `${modality} — ${exam}`;
          payload.doctorId = null; // Scheduled to Imaging Portal, never random doctor
          payload.orderReference = document.getElementById('book-order-ref').value.trim();
          payload.referringDoctor = refDoc ? refDoc.name : '';
          payload.notes = '';
        } else {
          const dept = document.getElementById('book-other-dept').value;
          const svc = document.getElementById('book-other-service').value;
          const profId = document.getElementById('book-other-prof').value;
          payload.department = dept;
          payload.type = 'Other Department Appointment';
          payload.serviceName = svc;
          payload.doctorId = profId || null;
          payload.referralReference = document.getElementById('book-referral-ref').value.trim();
          payload.notes = document.getElementById('book-reason-input').value.trim();
        }

        try {
          const appt = store.bookAppointment(payload);
          components.showToast(`Appointment ${appt.id} booked for ${appt.patientName}!`, 'success');
          if (window.MedoraRouter && window.MedoraRouter.refresh) {
            window.MedoraRouter.refresh();
          }
          const confirmedPat = store.getState().patients.find(p => p.id === appt.patientId) || {};
          const confirmedDob = formatPatientDob(confirmedPat.dob);
          components.showModal({
            title: 'Appointment Confirmed',
            bodyHtml: `
              <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:14px; font-size:13px;">
                <div style="font-weight:700; font-size:15px; margin-bottom:6px;">${escapeActionHtml(appt.patientName)}</div>
                <div class="text-mono" style="font-size:11.5px; color:#555555; margin-bottom:4px;">
                  Appointment ID: ${escapeActionHtml(appt.id)} • MRN: ${escapeActionHtml(appt.mrn || 'N/A')}
                </div>
                <div style="font-size:12px; color:#444444; margin-bottom:10px;">
                  <strong>Date of Birth (DOB):</strong> ${escapeActionHtml(confirmedDob)}
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                  <div><span style="color:#666666;">Type:</span> <strong>${escapeActionHtml(appt.appointmentCategory)}</strong></div>
                  <div><span style="color:#666666;">Department:</span> <strong>${escapeActionHtml(appt.department)}</strong></div>
                  <div><span style="color:#666666;">Service:</span> <strong>${escapeActionHtml(appt.serviceName || appt.type)}</strong></div>
                  <div><span style="color:#666666;">Assigned:</span> <strong>${escapeActionHtml(appt.doctorName || 'Not Assigned')}</strong></div>
                  <div><span style="color:#666666;">Date & Time:</span> <strong>${escapeActionHtml(appt.date)} · ${escapeActionHtml(appt.time)}</strong></div>
                  ${appt.orderReference ? `<div><span style="color:#666666;">Order Ref:</span> <strong class="text-mono">${escapeActionHtml(appt.orderReference)}</strong></div>` : ''}
                </div>
              </div>
            `,
            footerHtml: `
              <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Done</button>
              <button class="btn btn-secondary" onclick="MedoraActions.printPatientSticker('${appt.patientId}', '${appt.id}')">
                ${icons.get('printer')} Print Updated Sticker
              </button>
              <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openAppointmentDetailsModal('${appt.id}');">
                View Details
              </button>
            `,
            sizeClass: 'modal-md'
          });
        } catch (err) {
          components.showToast(err.message, 'error');
        }
      };
    }

    if (selectedCategory) {
      renderBookingForm(selectedCategory);
    } else {
      renderCategoryPicker();
    }
  }

  // --- APPOINTMENT DETAILS MODAL ---
  function openAppointmentDetailsModal(apptId) {
    const store = window.MedoraStore;
    const appt = store.getState().appointments.find(a => a.id === apptId);
    if (!appt) return;
    const patient = store.getState().patients.find(p => p.id === appt.patientId) || {};
    const billingInfo = store.getConsultationBillingInfo ? store.getConsultationBillingInfo(appt.id) : null;
    const payStatus = billingInfo ? billingInfo.paymentStatus : 'Pending';
    const payBadge = payStatus === 'Paid' ? 'badge-success' : (payStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');

    components.showModal({
      title: `Appointment Details — ${appt.id}`,
      bodyHtml: `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#F5F5F5; padding:12px 14px; border-radius:var(--border-radius); margin-bottom:14px; border:1px solid var(--border-color);">
          <div>
            <div style="font-size:16px; font-weight:700;">${escapeActionHtml(appt.patientName)}</div>
            <div class="text-mono" style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              Hospital ID: ${escapeActionHtml(patient.hospitalPatientId || appt.mrn || 'N/A')} • Medora ID: ${escapeActionHtml(patient.medoraId || 'Pending')} • Phone: ${escapeActionHtml(patient.phone || 'N/A')}
            </div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">
              <strong>Date of Birth (DOB):</strong> ${escapeActionHtml(formatPatientDob(patient.dob))}
            </div>
          </div>
          <span class="badge ${appt.status === 'Checked-in' || appt.status === 'Confirmed' ? 'badge-success' : (appt.status === 'Cancelled' ? 'badge-critical' : 'badge-neutral')}">
            ${escapeActionHtml(appt.status)}
          </span>
        </div>

        <div class="form-grid" style="font-size:13px; gap:12px; margin-bottom:14px;">
          <div>
            <span style="color:var(--text-secondary);">Consulting Doctor:</span>
            <div style="font-weight:600;">${escapeActionHtml(appt.doctorName)}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Department:</span>
            <div style="font-weight:600;">${escapeActionHtml(appt.department)}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Appointment Date:</span>
            <div style="font-weight:600;">${escapeActionHtml(appt.date)}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Time Slot:</span>
            <div style="font-weight:600;">${escapeActionHtml(appt.time)}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Consultation Type:</span>
            <div style="font-weight:600;">${escapeActionHtml(appt.type)}</div>
          </div>
          <div>
            <span style="color:var(--text-secondary);">Encounter ID / Facility:</span>
            <div style="font-weight:600;"><span class="text-mono">${escapeActionHtml(appt.encounterId || 'ENC-' + appt.id)}</span> · ${escapeActionHtml(store.getActiveFacility().name)}</div>
          </div>
        </div>

        <!-- Compact Outpatient Consultation Billing & Payment Information -->
        ${billingInfo ? `
          <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:12px 14px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div style="font-size:11.5px; font-weight:700; color:#111111; text-transform:uppercase;">Outpatient Consultation Billing (OPD)</div>
              <span class="badge ${payBadge}">${escapeActionHtml(payStatus)}</span>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px 12px; font-size:12px; margin-bottom:10px;">
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Consultation Fee</div>
                <div class="text-mono" style="font-weight:700;">GHS ${billingInfo.consultationFee.toFixed(2)}</div>
              </div>
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Invoice Reference</div>
                <div class="text-mono" style="font-weight:600;">${billingInfo.invoiceId || 'Not Generated'}</div>
              </div>
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Amount Paid / Balance</div>
                <div class="text-mono" style="font-weight:600;">GHS ${billingInfo.paidAmount.toFixed(2)} / <strong style="color:${billingInfo.outstandingBalance > 0 ? '#B91C1C' : '#15803D'};">GHS ${billingInfo.outstandingBalance.toFixed(2)}</strong></div>
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${!billingInfo.invoice ? `
                <button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openGenerateConsultationBillModal('${appt.id}')">
                  Generate Consultation Bill
                </button>
              ` : `
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewBillModal('${billingInfo.invoice.id}')">
                  View Bill
                </button>
                ${billingInfo.outstandingBalance > 0 ? `
                  <button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${billingInfo.invoice.id}')">
                    Record Payment
                  </button>
                ` : ''}
                ${billingInfo.paidAmount > 0 ? `
                  <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewReceiptModal('${billingInfo.invoice.id}')">
                    View Receipt
                  </button>
                ` : ''}
              `}
            </div>
          </div>
        ` : ''}

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:10px 12px; margin-bottom:14px;">
          <div style="font-size:11.5px; font-weight:600; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">Intake / Administrative Notes</div>
          <div style="font-size:13px; color:var(--text-primary);">${escapeActionHtml(appt.notes || 'Routine consultation booked per patient access protocols.')}</div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraActions.printPatientSticker('${appt.patientId}', '${appt.id}')">
          ${icons.get('printer')} Print / Reprint Sticker
        </button>
        ${appt.status !== 'Checked-in' && appt.status !== 'Completed Visit' && appt.status !== 'Cancelled' ? `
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
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-size:11px; text-transform:uppercase; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">Current Appointment Information</div>
          <div style="font-size:13.5px; font-weight:700;">${escapeActionHtml(appt.patientName)} (<span class="text-mono">${appt.id}</span>)</div>
          <div style="font-size:12px; color:#444444; margin-top:3px;">
            Doctor: <strong>${escapeActionHtml(appt.doctorName)}</strong> (${escapeActionHtml(appt.department)}) · Type: ${escapeActionHtml(appt.type || 'Consultation')}
          </div>
          <div style="font-size:12px; color:#B45309; margin-top:3px;">
            Currently Booked Slot: <strong>${appt.date} at ${appt.time}</strong> (will be released upon successful reschedule)
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">New Appointment Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="resched-date" value="${appt.date}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Select New Available Time Slot <span class="required">*</span></label>
            <select class="form-control" id="resched-time"></select>
            <div id="resched-slot-hint" class="form-hint"></div>
          </div>
        </div>

        <div class="form-group" style="margin-top:8px;">
          <label class="form-label">Reschedule Reason (Optional)</label>
          <input type="text" class="form-control" id="resched-reason" placeholder="e.g. Patient requested later time" />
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
      footerHtml,
      sizeClass: 'modal-lg'
    });

    const dateInp = document.getElementById('resched-date');
    const timeSel = document.getElementById('resched-time');
    const hintEl = document.getElementById('resched-slot-hint');

    function populateReschedSlots() {
      const targetDate = dateInp.value;
      const slots = store.getDoctorSlotsForDate ? store.getDoctorSlotsForDate(appt.doctorId, targetDate) : [];
      timeSel.innerHTML = slots.map(s => {
        const isCurrentSame = (targetDate === appt.date && s.time === appt.time);
        if (isCurrentSame) {
          return `<option value="${s.time}" disabled>${s.time} — Current Slot</option>`;
        }
        if (s.status === 'Booked') {
          return `<option value="${s.time}" disabled>${s.time} — Booked</option>`;
        }
        if (s.status === 'Unavailable') {
          return `<option value="${s.time}" disabled>${s.time} — Unavailable (${s.reason || 'Blocked'})</option>`;
        }
        return `<option value="${s.time}">${s.time} (Available)</option>`;
      }).join('');

      const firstAvail = Array.from(timeSel.options).find(o => !o.disabled);
      if (firstAvail) timeSel.value = firstAvail.value;
      if (hintEl) {
        const availCount = Array.from(timeSel.options).filter(o => !o.disabled).length;
        hintEl.textContent = `${availCount} available slots for ${appt.doctorName} on ${targetDate}.`;
      }
    }

    dateInp.onchange = populateReschedSlots;
    populateReschedSlots();

    document.getElementById('btn-confirm-resched').onclick = () => {
      const newDate = dateInp.value;
      const newTime = timeSel.value;
      const reason = document.getElementById('resched-reason').value.trim();
      if (!newDate || !newTime || (timeSel.selectedOptions[0] && timeSel.selectedOptions[0].disabled)) {
        components.showToast('Please choose an available time slot.', 'error');
        return;
      }
      try {
        store.rescheduleAppointment(apptId, newDate, newTime, reason);
        components.closeModal();
        components.showToast(`Appointment rescheduled to ${newDate} at ${newTime}. Previous slot (${appt.date} ${appt.time}) released.`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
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

  // --- 6. REGISTER WALK-IN MODAL (Search Registered Patient + Redirect if Unregistered) ---
  function openRegisterWalkinModal(preselectedPatientId = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();
    const currentTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const bodyHtml = `
      <form id="modal-walkin-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span style="font-size:12px; color:#333333;">Search an existing registered patient below. Unregistered walk-in?</span>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-walkin-register-first">
            ${icons.get('plus')} Register Patient First &rarr;
          </button>
        </div>

        <div class="form-group">
          <label class="form-label">Search Registered Patient</label>
          <input type="text" class="form-control" id="walkin-patient-search" placeholder="Filter by Name, Hospital ID / MRN, Medora ID, Temp ID or Phone..." />
        </div>

        <div class="form-group">
          <label class="form-label">Select Registered Patient <span class="required">*</span></label>
          <select class="form-control" id="walkin-patient-select" required>
            ${patients.map(p => `
              <option value="${p.id}" data-name="${p.name}" ${preselectedPatientId === p.id ? 'selected' : ''}>
                ${p.name} (${p.hospitalPatientId || p.mrn}) — ${p.medoraId || p.tempPatientId || p.healthId}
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
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Assigned Doctor <span class="required">*</span></label>
            <select class="form-control" id="walkin-doc-select" required>
              ${doctors.map(d => `
                <option value="${d.id}" data-dept="${d.department}">${d.name} (${d.department})</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Arrival Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="walkin-arrival-time" value="${currentTimeStr}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Administrative Queue Priority <span class="required">*</span></label>
            <select class="form-control" id="walkin-prio-select">
              <option value="Normal">Normal</option>
              <option value="Priority">Priority</option>
              <option value="Emergency">Emergency</option>
            </select>
            <div class="form-hint">Administrative queue priority only — not clinical triage.</div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Visit Reason <span class="required">*</span></label>
          <input type="text" class="form-control" id="walkin-reason" placeholder="e.g. Fever & fatigue, blood pressure follow-up, acute sprain..." required />
        </div>

        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; font-weight:500;">
          <input type="checkbox" id="walkin-care-program" />
          <span>Care Program Walk-in Visit</span>
        </label>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-submit-walkin">
        ${icons.get('check')} Generate Queue Token &amp; Add to Live Queue
      </button>
    `;

    components.showModal({
      title: 'Walk-in Patient Registration',
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-lg'
    });

    // Redirect unregistered walk-in to Patients & Registration without duplicating the form
    const regFirstBtn = document.getElementById('btn-walkin-register-first');
    if (regFirstBtn) {
      regFirstBtn.onclick = () => {
        components.closeModal();
        window.location.hash = '#patients';
        setTimeout(() => {
          openRegisterPatientModal({ returnToWalkin: true });
        }, 120);
      };
    }

    // Live search filter on registered patients
    const searchInp = document.getElementById('walkin-patient-search');
    const patSel = document.getElementById('walkin-patient-select');
    if (searchInp && patSel) {
      searchInp.oninput = (e) => {
        const q = e.target.value.trim().toLowerCase();
        const filtered = patients.filter(p =>
          !q ||
          (p.name || '').toLowerCase().includes(q) ||
          (p.mrn || '').toLowerCase().includes(q) ||
          (p.hospitalPatientId || '').toLowerCase().includes(q) ||
          (p.medoraId || '').toLowerCase().includes(q) ||
          (p.tempPatientId || '').toLowerCase().includes(q) ||
          (p.phone || '').toLowerCase().includes(q)
        );
        patSel.innerHTML = filtered.length
          ? filtered.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.hospitalPatientId || p.mrn}) — ${p.medoraId || p.tempPatientId || p.healthId}</option>`).join('')
          : `<option value="">No matching registered patient — click 'Register Patient First'</option>`;
      };
    }

    // Sync department -> matching doctor
    const deptSel = document.getElementById('walkin-dept-select');
    const docSel = document.getElementById('walkin-doc-select');
    if (deptSel && docSel) {
      deptSel.onchange = () => {
        const match = doctors.find(d => d.department === deptSel.value);
        if (match) docSel.value = match.id;
      };
    }

    document.getElementById('btn-submit-walkin').onclick = () => {
      const patientId = patSel.value;
      if (!patientId) {
        components.showToast('Please select a registered patient or register them first.', 'error');
        return;
      }
      const patientName = patSel.options[patSel.selectedIndex].getAttribute('data-name');
      const department = deptSel.value;
      const doctorId = docSel.value;
      const arrivalTime = document.getElementById('walkin-arrival-time').value.trim();
      const priority = document.getElementById('walkin-prio-select').value;
      const reason = document.getElementById('walkin-reason').value.trim();
      const careProgramWalkin = document.getElementById('walkin-care-program').checked;

      if (!reason) {
        components.showToast('Please enter the visit reason.', 'error');
        return;
      }

      try {
        const walkin = store.registerWalkin({
          patientId,
          patientName,
          department,
          doctorId,
          arrivalTime,
          priority,
          reason,
          careProgramWalkin
        });

        components.closeModal();
        components.showToast(`Queue Token ${walkin.token} generated for ${walkin.patientName} (${walkin.doctorName})!`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
        setTimeout(() => printQueueSlip(walkin.token), 300);
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  // --- 6B. GENERATE QUEUE TOKEN MODAL ---
  function openGenerateTokenModal() {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();

    components.showModal({
      title: 'Generate Queue Token',
      bodyHtml: `
        <form id="modal-gen-token-form">
          <div class="form-group">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="gt-patient-select" required>
              ${patients.map(p => `<option value="${p.id}">${p.name} (${p.hospitalPatientId || p.mrn})</option>`).join('')}
            </select>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Assigned Doctor <span class="required">*</span></label>
              <select class="form-control" id="gt-doctor-select" required>
                ${doctors.map(d => `<option value="${d.id}" data-dept="${d.department}">${d.name} (${d.department})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Administrative Queue Priority</label>
              <select class="form-control" id="gt-priority-select">
                <option value="Normal">Normal</option>
                <option value="Priority">Priority</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Visit Reason (Optional)</label>
            <input type="text" class="form-control" id="gt-reason-input" placeholder="e.g. Scheduled check-in, follow-up review..." />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-gen-token">Generate Unique Token</button>
      `
    });

    document.getElementById('btn-confirm-gen-token').onclick = () => {
      const pId = document.getElementById('gt-patient-select').value;
      const dSel = document.getElementById('gt-doctor-select');
      const docId = dSel.value;
      const dept = dSel.options[dSel.selectedIndex].getAttribute('data-dept');
      const prio = document.getElementById('gt-priority-select').value;
      const reason = document.getElementById('gt-reason-input').value.trim();

      try {
        const entry = store.generateQueueToken({
          patientId: pId,
          doctorId: docId,
          department: dept,
          priority: prio,
          reason
        });
        components.closeModal();
        components.showToast(`Unique Queue Token ${entry.token} generated for ${entry.patientName} (${entry.doctorName})!`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  // --- 7. CALL NEXT PATIENT & CALL SPECIFIC PATIENT (Enforces 1 Active Consultation Per Doctor) ---
  function handleCallNextPatient(doctorId = null) {
    const store = window.MedoraStore;
    const res = store.callNextPatient(doctorId);
    if (!res || !res.called) {
      components.showToast((res && res.reason) || 'No eligible waiting patients in queue.', 'warning');
      return;
    }
    const next = res.called;
    const room = next.room || 'Consulting Room';
    components.showToast(`Now Calling: Token ${next.token} (${next.patientName}) to ${room} with ${next.doctorName}!`, 'info');
    if (window.MedoraRouter && window.MedoraRouter.refresh) {
      window.MedoraRouter.refresh();
    }
  }

  function callSpecificPatient(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token);
    const res = store.updateQueueStatus(token, 'Called');
    if (res && res.blocked) {
      components.showToast(res.error, 'warning');
      return;
    }
    const docName = qItem ? qItem.doctorName : 'Attending Physician';
    const room = (qItem && qItem.room) ? qItem.room : 'Consulting Room';
    components.showToast(`Now Calling: Token ${token} (${qItem ? qItem.patientName : 'Patient'}) to ${room} with ${docName}!`, 'info');
    if (window.MedoraRouter && window.MedoraRouter.refresh) {
      window.MedoraRouter.refresh();
    }
  }

  // --- 8. ADMISSIONS, BED ALLOCATION, TRANSFER & DISCHARGE MODALS ---
  function updateBedStatusAction(wardName, bedNumber, newStatus) {
    const store = window.MedoraStore;
    try {
      store.updateBedStatus(wardName, bedNumber, newStatus);
      components.showToast(`Bed ${bedNumber} (${wardName}) status updated to ${newStatus}.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
    } catch (err) {
      components.showToast(err.message, 'error');
    }
  }

  function openCreateAdmissionModal(isEmergency = false, prePatientId = null, preBedValue = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const doctors = store.getFacilityDoctors();
    const wards = store.getFacilityWardsData ? store.getFacilityWardsData() : [];
    const now = new Date();
    const defaultDateTime = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const availableBeds = [];
    wards.forEach(w => {
      const wName = w.wardName || w.name;
      (w.beds || []).forEach(b => {
        if (b.status === 'Available') {
          availableBeds.push({
            value: `${wName}|${b.room || 'Room 1'}|${b.bed}`,
            ward: wName,
            category: b.category || w.category || 'General Ward',
            room: b.room || 'Room 1',
            bed: b.bed,
            dailyRate: parseFloat(b.dailyRate) || parseFloat(w.dailyRate) || 180.00
          });
        }
      });
    });

    const bodyHtml = `
      <form id="modal-admission-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12px; color:#333333;">
          <strong>Administrative Admission Record:</strong> Record admission details based on the authorized clinical admission decision. Only <strong>Available</strong> beds are selectable to prevent double allocation.
        </div>

        <div class="form-grid" style="margin-bottom:12px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Admission Type <span class="required">*</span></label>
            <select class="form-control" id="adm-type-select" required>
              <option value="Planned" ${!isEmergency ? 'selected' : ''}>Planned Admission</option>
              <option value="Emergency" ${isEmergency ? 'selected' : ''}>Emergency Admission</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Admission Date &amp; Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="adm-datetime-input" value="${defaultDateTime}" required />
          </div>
        </div>

        <!-- Patient Source Mode -->
        <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <label class="form-label" style="margin-bottom:0;">Patient Selection (Registered or Temporary Emergency ID)</label>
            <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; font-weight:600;">
              <input type="checkbox" id="adm-quick-temp-toggle" />
              <span>Create New Unidentified Emergency Temp ID on Admission</span>
            </label>
          </div>

          <div id="adm-existing-patient-wrap">
            <select class="form-control" id="adm-patient-select">
              ${patients.map(p => `
                <option value="${p.id}" data-name="${p.name}" data-temp="${p.isTemporary ? '1' : '0'}" ${prePatientId === p.id ? 'selected' : ''}>
                  ${p.name} (${p.hospitalPatientId || p.mrn}) ${p.isTemporary ? '[Temporary Emergency ID]' : (p.medoraId ? '— ' + p.medoraId : '')}
                </option>
              `).join('')}
            </select>
          </div>

          <div id="adm-quick-temp-wrap" style="display:none; margin-top:8px;">
            <div class="form-grid">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Temporary Patient Label (Optional)</label>
                <input type="text" class="form-control" id="adm-temp-name" placeholder="Leave blank for 'Unknown Emergency Patient'" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Emergency Reason (Optional)</label>
                <input type="text" class="form-control" id="adm-temp-reason" placeholder="e.g. Trauma / Unconscious emergency arrival" />
              </div>
            </div>
            <div class="form-hint">Auto-generates unique <span class="text-mono">${store.generateNextTempPatientId ? store.generateNextTempPatientId() : 'TEMP-2026-xxx'}</span> with Pending Verification status. No personal details required!</div>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Admitting Doctor <span class="required">*</span></label>
            <select class="form-control" id="adm-doctor-select" required>
              ${doctors.map(d => `<option value="${d.id}" data-dept="${d.department}">${d.name} (${d.department})</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Department <span class="required">*</span></label>
            <input type="text" class="form-control" id="adm-dept-input" value="${doctors[0] ? doctors[0].department : 'General Medicine'}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Ward / Room Category Filter</label>
            <select class="form-control" id="adm-ward-category-filter">
              <option value="all">All Categories</option>
              <option value="General Ward">General Ward (GHS 180/day)</option>
              <option value="Semi-Private Rooms">Semi-Private Rooms (GHS 320/day)</option>
              <option value="Private Rooms">Private Rooms (GHS 550/day)</option>
              <option value="Emergency / Observation">Emergency / Observation (GHS 280/day)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Available Bed Allocation <span class="required">*</span></label>
            <select class="form-control" id="adm-bed-select" required>
              ${availableBeds.length
                ? availableBeds.map(b => `<option value="${b.value}" data-cat="${b.category}" ${preBedValue === b.value ? 'selected' : ''}>${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
                : `<option value="">No available beds — release or clean a bed first</option>`}
            </select>
            <div class="form-hint">Daily rates are read-only (configured by Facility Administrator).</div>
          </div>

          <div class="form-group">
            <label class="form-label">Expected Admission Duration</label>
            <select class="form-control" id="adm-duration-select">
              <option value="24 Hours (Observation)">24 Hours (Observation)</option>
              <option value="2–3 Days" selected>2–3 Days</option>
              <option value="4–7 Days">4–7 Days</option>
              <option value="Extended Stay (>1 Week)">Extended Stay (&gt;1 Week)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Guardian / Emergency Contact <span id="adm-guardian-opt" style="font-weight:400; color:var(--text-muted);">(Optional for Emergency)</span></label>
            <input type="text" class="form-control" id="adm-guardian" placeholder="Name, relationship & phone (if available)" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Administrative Notes (Optional)</label>
          <textarea class="form-control" id="adm-notes" rows="2" placeholder="Optional administrative admission notes..."></textarea>
        </div>
      </form>
    `;

    components.showModal({
      title: isEmergency ? 'Emergency Inpatient Admission & Bed Allocation' : 'Add Inpatient Admission & Bed Allocation',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-admission">
          ${icons.get('check')} Confirm Admission &amp; Allocate Bed
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const docSel = document.getElementById('adm-doctor-select');
    const deptInp = document.getElementById('adm-dept-input');
    const catFilter = document.getElementById('adm-ward-category-filter');
    const bedSel = document.getElementById('adm-bed-select');
    const quickTempChk = document.getElementById('adm-quick-temp-toggle');
    const existWrap = document.getElementById('adm-existing-patient-wrap');
    const tempWrap = document.getElementById('adm-quick-temp-wrap');
    const typeSel = document.getElementById('adm-type-select');

    if (docSel && deptInp) {
      docSel.onchange = () => {
        const opt = docSel.options[docSel.selectedIndex];
        if (opt) deptInp.value = opt.getAttribute('data-dept') || 'General Medicine';
      };
    }

    if (catFilter && bedSel) {
      catFilter.onchange = () => {
        const chosenCat = catFilter.value;
        const filtered = availableBeds.filter(b => chosenCat === 'all' || b.category === chosenCat);
        bedSel.innerHTML = filtered.length
          ? filtered.map(b => `<option value="${b.value}" data-cat="${b.category}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
          : `<option value="">No available beds in ${chosenCat}</option>`;
      };
    }

    if (quickTempChk) {
      quickTempChk.onchange = () => {
        const isNewTemp = quickTempChk.checked;
        existWrap.style.display = isNewTemp ? 'none' : 'block';
        tempWrap.style.display = isNewTemp ? 'block' : 'none';
        if (isNewTemp && typeSel) typeSel.value = 'Emergency';
      };
    }

    document.getElementById('btn-confirm-admission').onclick = () => {
      const bedValRaw = bedSel.value;
      if (!bedValRaw || !bedValRaw.includes('|')) {
        components.showToast('Please select an Available bed to allocate.', 'error');
        return;
      }

      let patientId, patientName, isTemporary = false;
      if (quickTempChk && quickTempChk.checked) {
        const createdTemp = store.registerEmergencyPatient({
          name: document.getElementById('adm-temp-name').value,
          reason: document.getElementById('adm-temp-reason').value || 'Emergency Inpatient Admission'
        });
        patientId = createdTemp.id;
        patientName = createdTemp.name;
        isTemporary = true;
      } else {
        const patSel = document.getElementById('adm-patient-select');
        const opt = patSel.options[patSel.selectedIndex];
        patientId = patSel.value;
        patientName = opt.getAttribute('data-name');
        isTemporary = opt.getAttribute('data-temp') === '1';
      }

      const bedParts = bedValRaw.split('|');
      const docOpt = docSel.options[docSel.selectedIndex];

      try {
        const newAdm = store.createAdmissionRequest({
          patientId,
          patientName,
          isTemporary,
          type: typeSel.value,
          admissionDateTime: document.getElementById('adm-datetime-input').value.trim(),
          doctorId: docSel.value,
          doctorName: docOpt ? docOpt.text.split(' (')[0] : 'Attending Physician',
          department: deptInp.value.trim(),
          ward: bedParts[0],
          room: bedParts[1],
          bed: bedParts[2],
          expectedDuration: document.getElementById('adm-duration-select').value,
          guardian: document.getElementById('adm-guardian').value.trim(),
          notes: document.getElementById('adm-notes').value.trim()
        });

        components.closeModal();
        components.showToast(`Admission ${newAdm.id} confirmed! Bed ${newAdm.bed} (${newAdm.ward}) allocated to ${newAdm.patientName}.`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openTransferBedModal(admissionId) {
    const store = window.MedoraStore;
    const adm = store.getState().admissions.find(a => a.id === admissionId);
    if (!adm) return;

    const wards = store.getFacilityWardsData ? store.getFacilityWardsData() : [];
    const now = new Date();
    const defaultTransferStamp = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const availableBeds = [];
    wards.forEach(w => {
      const wName = w.wardName || w.name;
      (w.beds || []).forEach(b => {
        if (b.status === 'Available') {
          availableBeds.push({
            value: `${wName}|${b.room || 'Room 1'}|${b.bed}`,
            ward: wName,
            category: b.category || w.category || 'General Ward',
            room: b.room || 'Room 1',
            bed: b.bed,
            dailyRate: parseFloat(b.dailyRate) || parseFloat(w.dailyRate) || 180.00
          });
        }
      });
    });

    const bodyHtml = `
      <form id="modal-transfer-bed-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:13.5px;">${escapeActionHtml(adm.patientName)} (<span class="text-mono">${adm.id}</span>)</div>
          <div style="font-size:12px; color:#444444; margin-top:4px;">
            Current Ward: <strong>${escapeActionHtml(adm.ward)}</strong> · Current Bed: <strong class="text-mono">${escapeActionHtml(adm.bed)}</strong> (${escapeActionHtml(adm.wardCategory || 'General Ward')})
          </div>
          <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">
            Previous bed will be marked <strong>Cleaning</strong> for housekeeping turnover, transfer history will be preserved, and separate daily bed occupancy rates will be reflected in Inpatient Billing.
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Destination Ward / Category Filter</label>
            <select class="form-control" id="trf-ward-filter">
              <option value="all">All Available Wards</option>
              <option value="General Ward">General Ward (GHS 180/day)</option>
              <option value="Semi-Private Rooms">Semi-Private Rooms (GHS 320/day)</option>
              <option value="Private Rooms">Private Rooms (GHS 550/day)</option>
              <option value="Emergency / Observation">Emergency / Observation (GHS 280/day)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Destination Available Bed <span class="required">*</span></label>
            <select class="form-control" id="transfer-bed-select" required>
              ${availableBeds.length
                ? availableBeds.map(b => `<option value="${b.value}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
                : `<option value="">No available beds currently open</option>`}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Transfer Date &amp; Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="trf-datetime" value="${defaultTransferStamp}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Transfer Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="trf-reason" placeholder="e.g. Patient/family upgrade to Private Room, step-down care..." required />
          </div>
        </div>
      </form>
    `;

    components.showModal({
      title: `Record Patient Ward / Bed Transfer — ${adm.id}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-transfer">
          ${icons.get('arrowRight')} Confirm Transfer
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const wfSel = document.getElementById('trf-ward-filter');
    const bedSel = document.getElementById('transfer-bed-select');
    if (wfSel && bedSel) {
      wfSel.onchange = () => {
        const chosen = wfSel.value;
        const filtered = availableBeds.filter(b => chosen === 'all' || b.category === chosen);
        bedSel.innerHTML = filtered.length
          ? filtered.map(b => `<option value="${b.value}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
          : `<option value="">No available beds in ${chosen}</option>`;
      };
    }

    document.getElementById('btn-confirm-transfer').onclick = () => {
      const raw = bedSel.value;
      const reason = document.getElementById('trf-reason').value.trim();
      const dt = document.getElementById('trf-datetime').value.trim();
      if (!raw || !raw.includes('|')) {
        components.showToast('Please select an Available destination bed.', 'error');
        return;
      }
      if (!reason) {
        components.showToast('Please enter the transfer reason.', 'error');
        return;
      }
      const parts = raw.split('|');
      try {
        store.transferBed(admissionId, parts[0], parts[1], parts[2], reason, dt);
        components.closeModal();
        components.showToast(`${adm.patientName} transferred to ${parts[0]} (${parts[2]}). Previous bed set to Cleaning and inpatient billing updated.`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  // --- 8A. CONNECTED DOCTOR PORTAL ADMISSION, TRANSFER & DISCHARGE COORDINATION MODALS ---
  function openProcessAdmissionRequestModal(requestId) {
    const store = window.MedoraStore;
    const req = (store.getFacilityAdmissionRequests ? store.getFacilityAdmissionRequests() : []).find(r => r.id === requestId);
    if (!req) {
      components.showToast('Admission request record not found.', 'error');
      return;
    }
    if (req.status !== 'Pending') {
      components.showToast(`Admission request ${req.id} has already been processed (${req.status}).`, 'info');
      return;
    }

    const patient = (store.getState().patients || []).find(p => p.id === req.patientId || p.mrn === req.mrn);
    const wards = store.getFacilityWardsData ? store.getFacilityWardsData() : [];
    const now = new Date();
    const defaultDateTime = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const availableBeds = [];
    wards.forEach(w => {
      const wName = w.wardName || w.name;
      (w.beds || []).forEach(b => {
        if (b.status === 'Available') {
          availableBeds.push({
            value: `${wName}|${b.room || 'Room 1'}|${b.bed}`,
            ward: wName,
            category: b.category || w.category || 'General Ward',
            room: b.room || 'Room 1',
            bed: b.bed,
            dailyRate: parseFloat(b.dailyRate) || parseFloat(w.dailyRate) || 180.00
          });
        }
      });
    });

    const recCat = req.recommendedWardCategory || 'all';
    const hasRecCatBeds = recCat !== 'all' && availableBeds.some(b => b.category === recCat);
    const initialCat = hasRecCatBeds ? recCat : 'all';
    const initialBeds = availableBeds.filter(b => initialCat === 'all' || b.category === initialCat);
    const defaultGuardian = patient
      ? (patient.guardianName
          ? `${patient.guardianName} (${patient.guardianRelationship || 'Guardian'} - ${patient.guardianPhone || 'N/A'})`
          : (patient.emergencyContact ? `${patient.emergencyContact.name || ''} (${patient.emergencyContact.relationship || 'Emergency Contact'} - ${patient.emergencyContact.phone || 'N/A'})` : ''))
      : '';

    const bodyHtml = `
      <form id="modal-process-adm-req-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:8px;">
            <div>
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary);">Doctor Portal Admission Request (Read-Only Clinical Order)</div>
              <div style="font-size:14px; font-weight:700; margin-top:2px;">
                ${escapeActionHtml(req.patientName)}
                <span class="text-mono" style="font-size:12px; font-weight:600; color:var(--text-secondary);">(${escapeActionHtml(req.hospitalPatientId || req.mrn)})</span>
              </div>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <span class="badge ${req.admissionType === 'Emergency' ? 'badge-critical' : 'badge-neutral'}">${escapeActionHtml(req.admissionType)}</span>
              <span class="badge badge-warning">${escapeActionHtml(req.status)}</span>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; font-size:12px; border-top:1px solid #E5E5E5; padding-top:8px;">
            <div><span style="color:var(--text-secondary);">Request ID:</span> <strong class="text-mono">${escapeActionHtml(req.id)}</strong></div>
            <div><span style="color:var(--text-secondary);">Request Date/Time:</span> <strong>${escapeActionHtml(req.requestDateTime)}</strong></div>
            <div><span style="color:var(--text-secondary);">Universal Medora ID:</span> <strong class="text-mono">${escapeActionHtml(req.medoraId || (patient && patient.medoraId) || 'Not Linked')}</strong></div>
            <div><span style="color:var(--text-secondary);">Requesting Doctor:</span> <strong>${escapeActionHtml(req.requestingDoctorName || req.requestingDoctor || 'Attending Doctor')}</strong> (${escapeActionHtml(req.department)})</div>
            <div><span style="color:var(--text-secondary);">Recommended Ward:</span> <strong>${escapeActionHtml(req.recommendedWard)}</strong></div>
            <div><span style="color:var(--text-secondary);">Expected Stay:</span> <strong>${escapeActionHtml(req.expectedDuration || req.expectedStay || '2–3 Days')}</strong></div>
          </div>
          <div style="font-size:12px; margin-top:8px; padding-top:8px; border-top:1px solid #E5E5E5;">
            <span style="color:var(--text-secondary);">Clinical Reason for Admission:</span>
            <div style="font-weight:600; color:#111111; margin-top:2px;">${escapeActionHtml(req.clinicalReason)}</div>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Ward / Room Category Filter</label>
            <select class="form-control" id="proc-adm-cat-filter">
              <option value="all" ${initialCat === 'all' ? 'selected' : ''}>All Available Categories</option>
              <option value="General Ward" ${initialCat === 'General Ward' ? 'selected' : ''}>General Ward (GHS 180/day)</option>
              <option value="Semi-Private Rooms" ${initialCat === 'Semi-Private Rooms' ? 'selected' : ''}>Semi-Private Rooms (GHS 320/day)</option>
              <option value="Private Rooms" ${initialCat === 'Private Rooms' ? 'selected' : ''}>Private Rooms (GHS 550/day)</option>
              <option value="Emergency / Observation" ${initialCat === 'Emergency / Observation' ? 'selected' : ''}>Emergency / Observation (GHS 280/day)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Select Available Bed <span class="required">*</span></label>
            <select class="form-control" id="proc-adm-bed-select" required>
              ${initialBeds.length
                ? initialBeds.map(b => `<option value="${b.value}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
                : `<option value="">No available beds in selected category</option>`}
            </select>
            <div class="form-hint">Only <strong>Available</strong> beds are selectable to prevent double allocation. Daily rates are read-only.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Admission Date &amp; Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="proc-adm-datetime" value="${defaultDateTime}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Expected Stay Duration</label>
            <input type="text" class="form-control" id="proc-adm-duration" value="${escapeActionHtml(req.expectedDuration || req.expectedStay || '2–3 Days')}" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Guardian / Emergency Contact</label>
          <input type="text" class="form-control" id="proc-adm-guardian" value="${escapeActionHtml(defaultGuardian)}" placeholder="Name, relationship & phone (if available)" />
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Administrative Admission Notes (Optional)</label>
          <textarea class="form-control" id="proc-adm-notes" rows="2" placeholder="Optional front-desk administrative notes...">${escapeActionHtml(req.clinicalNotes || '')}</textarea>
        </div>
      </form>
    `;

    components.showModal({
      title: `Process Doctor Admission Request — ${req.id}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-proc-adm-req">
          ${icons.get('check')} Confirm Admission &amp; Assign Bed
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const catSel = document.getElementById('proc-adm-cat-filter');
    const bedSel = document.getElementById('proc-adm-bed-select');
    if (catSel && bedSel) {
      catSel.onchange = () => {
        const chosen = catSel.value;
        const filtered = availableBeds.filter(b => chosen === 'all' || b.category === chosen);
        bedSel.innerHTML = filtered.length
          ? filtered.map(b => `<option value="${b.value}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
          : `<option value="">No available beds in ${chosen}</option>`;
      };
    }

    document.getElementById('btn-confirm-proc-adm-req').onclick = () => {
      const rawBed = bedSel ? bedSel.value : '';
      if (!rawBed || !rawBed.includes('|')) {
        components.showToast('Please select an Available bed to allocate.', 'error');
        return;
      }
      const parts = rawBed.split('|');
      try {
        const result = store.processAdmissionRequest(req.id, {
          ward: parts[0],
          room: parts[1],
          bed: parts[2],
          admissionDateTime: document.getElementById('proc-adm-datetime').value.trim(),
          expectedDuration: document.getElementById('proc-adm-duration').value.trim() || req.expectedDuration || req.expectedStay,
          guardian: document.getElementById('proc-adm-guardian').value.trim(),
          notes: document.getElementById('proc-adm-notes').value.trim()
        });
        components.closeModal();
        components.showToast(`Request ${req.id} admitted as ${result.admission.id}. Bed ${parts[2]} (${parts[0]}) assigned and shared record updated.`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openProcessTransferRequestModal(transferReqId) {
    const store = window.MedoraStore;
    const req = (store.getFacilityTransferRequests ? store.getFacilityTransferRequests() : []).find(r => r.id === transferReqId);
    if (!req) {
      components.showToast('Transfer request not found.', 'error');
      return;
    }
    if (req.status !== 'Pending') {
      components.showToast(`Transfer request ${req.id} is already ${req.status}.`, 'info');
      return;
    }

    const adm = (store.getState().admissions || []).find(a => a.id === req.admissionId);
    if (!adm) {
      components.showToast(`Linked admission ${req.admissionId} not found.`, 'error');
      return;
    }

    const wards = store.getFacilityWardsData ? store.getFacilityWardsData() : [];
    const now = new Date();
    const defaultStamp = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const availableBeds = [];
    wards.forEach(w => {
      const wName = w.wardName || w.name;
      (w.beds || []).forEach(b => {
        if (b.status === 'Available' && !(wName === adm.ward && b.bed === adm.bed)) {
          availableBeds.push({
            value: `${wName}|${b.room || 'Room 1'}|${b.bed}`,
            ward: wName,
            category: b.category || w.category || 'General Ward',
            room: b.room || 'Room 1',
            bed: b.bed,
            dailyRate: parseFloat(b.dailyRate) || parseFloat(w.dailyRate) || 180.00
          });
        }
      });
    });

    const recCat = req.recommendedDestinationCategory || 'all';
    const hasRecBeds = recCat !== 'all' && availableBeds.some(b => b.category === recCat);
    const initialCat = hasRecBeds ? recCat : 'all';
    const initialBeds = availableBeds.filter(b => initialCat === 'all' || b.category === initialCat);

    const bodyHtml = `
      <form id="modal-proc-transfer-req-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:8px;">
            <div>
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary);">Doctor Portal Patient Transfer Request</div>
              <div style="font-size:14px; font-weight:700; margin-top:2px;">
                ${escapeActionHtml(req.patientName)} (<span class="text-mono">${escapeActionHtml(req.admissionId)}</span>)
              </div>
            </div>
            <span class="badge badge-warning">${escapeActionHtml(req.status)}</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; font-size:12px; border-top:1px solid #E5E5E5; padding-top:8px;">
            <div><span style="color:var(--text-secondary);">Transfer Request ID:</span> <strong class="text-mono">${escapeActionHtml(req.id)}</strong></div>
            <div><span style="color:var(--text-secondary);">Request Date/Time:</span> <strong>${escapeActionHtml(req.requestDateTime)}</strong></div>
            <div><span style="color:var(--text-secondary);">Current Location:</span> <strong>${escapeActionHtml(adm.ward)} · ${escapeActionHtml(adm.room || 'Room 1')} · <span class="text-mono">${escapeActionHtml(adm.bed)}</span></strong></div>
            <div><span style="color:var(--text-secondary);">Requesting Doctor:</span> <strong>${escapeActionHtml(req.requestingDoctorName || req.requestingDoctor || 'Attending Doctor')}</strong></div>
            <div style="grid-column:span 2;"><span style="color:var(--text-secondary);">Recommended Destination:</span> <strong>${escapeActionHtml(req.recommendedDestinationWard)}</strong></div>
            <div style="grid-column:span 2;"><span style="color:var(--text-secondary);">Transfer Reason:</span> <strong>${escapeActionHtml(req.transferReason)}</strong></div>
          </div>
          <div style="font-size:11px; color:var(--text-secondary); margin-top:8px; padding-top:6px; border-top:1px solid #E5E5E5;">
            Confirming preserves original Admission ID <strong>${escapeActionHtml(req.admissionId)}</strong>, sets previous bed <strong>${escapeActionHtml(adm.bed)}</strong> to <strong>Cleaning</strong>, records transfer history, and updates separate bed occupancy periods for Final Discharge Billing.
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Destination Ward Category Filter</label>
            <select class="form-control" id="proc-trf-cat-filter">
              <option value="all" ${initialCat === 'all' ? 'selected' : ''}>All Available Categories</option>
              <option value="General Ward" ${initialCat === 'General Ward' ? 'selected' : ''}>General Ward (GHS 180/day)</option>
              <option value="Semi-Private Rooms" ${initialCat === 'Semi-Private Rooms' ? 'selected' : ''}>Semi-Private Rooms (GHS 320/day)</option>
              <option value="Private Rooms" ${initialCat === 'Private Rooms' ? 'selected' : ''}>Private Rooms (GHS 550/day)</option>
              <option value="Emergency / Observation" ${initialCat === 'Emergency / Observation' ? 'selected' : ''}>Emergency / Observation (GHS 280/day)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Eligible Available Destination Bed <span class="required">*</span></label>
            <select class="form-control" id="proc-trf-bed-select" required>
              ${initialBeds.length
                ? initialBeds.map(b => `<option value="${b.value}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
                : `<option value="">No available beds in selected category</option>`}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Transfer Date &amp; Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="proc-trf-datetime" value="${defaultStamp}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Administrative Notes (Optional)</label>
            <input type="text" class="form-control" id="proc-trf-notes" placeholder="Optional handover or escort note..." />
          </div>
        </div>
      </form>
    `;

    components.showModal({
      title: `Process Doctor Transfer Request — ${req.id}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-proc-trf-req">
          ${icons.get('arrowRight')} Confirm Patient Transfer
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const catSel = document.getElementById('proc-trf-cat-filter');
    const bedSel = document.getElementById('proc-trf-bed-select');
    if (catSel && bedSel) {
      catSel.onchange = () => {
        const chosen = catSel.value;
        const filtered = availableBeds.filter(b => chosen === 'all' || b.category === chosen);
        bedSel.innerHTML = filtered.length
          ? filtered.map(b => `<option value="${b.value}">${b.bed} — ${b.ward} (${b.room}) · GHS ${b.dailyRate.toFixed(2)}/day</option>`).join('')
          : `<option value="">No available beds in ${chosen}</option>`;
      };
    }

    document.getElementById('btn-confirm-proc-trf-req').onclick = () => {
      const rawBed = bedSel ? bedSel.value : '';
      if (!rawBed || !rawBed.includes('|')) {
        components.showToast('Please select an eligible Available destination bed.', 'error');
        return;
      }
      const parts = rawBed.split('|');
      const dt = document.getElementById('proc-trf-datetime').value.trim();
      const notes = document.getElementById('proc-trf-notes').value.trim();
      try {
        store.processTransferRequest(req.id, parts[0], parts[1], parts[2], dt, notes);
        components.closeModal();
        components.showToast(`Transfer ${req.id} completed for ${req.patientName} (${req.admissionId}) to ${parts[0]} / ${parts[2]}. Billing occupancy updated.`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openViewDischargeSummaryModal(admissionId) {
    const store = window.MedoraStore;
    const adm = (store.getState().admissions || []).find(a => a.id === admissionId);
    if (!adm) return;
    const patient = (store.getState().patients || []).find(p => p.id === adm.patientId || p.mrn === adm.mrn);
    const summary = adm.clinicalDischargeSummary;
    const isPrivacyRestricted = (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
                                (summary && summary.accessAuthorized === false);

    if (!summary) {
      components.showModal({
        title: `Clinical Discharge Summary — ${adm.id}`,
        bodyHtml: `
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:16px; text-align:center;">
            <div style="font-weight:700; font-size:14px; margin-bottom:6px;">No Doctor Clinical Discharge Summary Recorded Yet</div>
            <div style="font-size:12.5px; color:var(--text-secondary); line-height:1.5;">
              Admission <strong class="text-mono">${escapeActionHtml(adm.id)}</strong> for <strong>${escapeActionHtml(adm.patientName)}</strong> is currently <strong>${escapeActionHtml(store.getCanonicalDischargeStatus(adm))}</strong>.
              Clinical discharge authorization and summary authoring must be completed by the attending doctor in the Doctor Portal.
            </div>
          </div>
        `,
        footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
      });
      return;
    }

    const bodyHtml = `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div style="background:#F5F5F5; border:1px solid #CCCCCC; border-radius:6px; padding:10px 14px; font-size:12px; color:#222222; display:flex; align-items:flex-start; gap:8px;">
          ${icons.get('shieldCheck')}
          <div>
            <strong>Read-Only Clinical Discharge Summary (Doctor Portal Record):</strong>
            Reception staff cannot modify clinical diagnoses, discharge medications, treatment summaries, or clinical instructions. Visibility is governed by authorized patient access permissions.
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px;">
          <div><span style="color:var(--text-secondary);">Summary Reference:</span> <strong class="text-mono">${escapeActionHtml(summary.summaryRef || 'DCS-REF')}</strong></div>
          <div><span style="color:var(--text-secondary);">Admission ID:</span> <strong class="text-mono">${escapeActionHtml(adm.id)}</strong></div>
          <div><span style="color:var(--text-secondary);">Patient Name:</span> <strong>${escapeActionHtml(adm.patientName)}</strong></div>
          <div><span style="color:var(--text-secondary);">Hospital Patient ID:</span> <strong class="text-mono">${escapeActionHtml(adm.hospitalPatientId || adm.mrn)}</strong></div>
          <div><span style="color:var(--text-secondary);">Universal Medora ID:</span> <strong class="text-mono">${escapeActionHtml((patient && patient.medoraId) || 'Not Linked / Temporary')}</strong></div>
          <div><span style="color:var(--text-secondary);">Proposed Discharge Date:</span> <strong>${escapeActionHtml(summary.proposedDischargeDate || adm.proposedDischargeDate || '—')}</strong></div>
          <div><span style="color:var(--text-secondary);">Approving Doctor:</span> <strong>${escapeActionHtml(summary.approvedBy || adm.dischargeAuthorizedBy || adm.doctorName)}</strong> ${summary.approverRole ? '(' + escapeActionHtml(summary.approverRole) + ')' : ''}</div>
          <div><span style="color:var(--text-secondary);">Approval Date &amp; Time:</span> <strong>${escapeActionHtml(summary.approvedAt || adm.dischargeAuthorizedAt || '—')}</strong></div>
        </div>

        ${isPrivacyRestricted ? `
          <div style="background:#F5F5F5; border:1px solid #CCCCCC; border-radius:6px; padding:18px; text-align:center;">
            <div style="font-weight:700; font-size:13.5px; color:#111111;">Clinical Details Masked — Active Consent / Access Restriction</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:6px;">
              Authorized clinical discharge approval metadata is confirmed above, but detailed clinical diagnoses, medications, and instructions are restricted under patient privacy permissions.
            </div>
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div style="border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; background:#FFFFFF;">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:4px;">Clinical Discharge Diagnosis (Read-Only)</div>
              <div style="font-size:12.5px; color:#111111; font-weight:600;">${escapeActionHtml(summary.dischargeDiagnosis)}</div>
            </div>

            <div style="border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; background:#FFFFFF;">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:4px;">Hospital Treatment Summary / Clinical Course (Read-Only)</div>
              <div style="font-size:12.5px; color:#222222; line-height:1.5;">${escapeActionHtml(summary.clinicalCourse)}</div>
            </div>

            <div style="border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; background:#FFFFFF;">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:4px;">Discharge Medications Prescribed by Doctor (Read-Only)</div>
              ${Array.isArray(summary.dischargeMedications) && summary.dischargeMedications.length > 0 ? `
                <ul style="margin:4px 0 0 18px; padding:0; font-size:12.5px; color:#222222; line-height:1.5;">
                  ${summary.dischargeMedications.map(m => `<li>${escapeActionHtml(m)}</li>`).join('')}
                </ul>
              ` : `<div style="font-size:12px; color:var(--text-secondary);">No discharge medications listed.</div>`}
            </div>

            <div style="border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; background:#FFFFFF;">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:4px;">Clinical Follow-Up &amp; Care Instructions (Read-Only)</div>
              <div style="font-size:12.5px; color:#222222; line-height:1.5;">${escapeActionHtml(summary.followUpInstructions)}</div>
            </div>
          </div>
        `}
      </div>
    `;

    components.showModal({
      title: `Read-Only Clinical Discharge Summary — ${adm.id}`,
      bodyHtml,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`,
      sizeClass: 'modal-lg'
    });
  }

  function openProcessDischargeModal(admissionId) {
    const store = window.MedoraStore;
    const adm = (store.getState().admissions || []).find(a => a.id === admissionId);
    if (!adm) {
      components.showToast('Admission record not found.', 'error');
      return;
    }

    if (!adm.clinicalDischargeAuthorized) {
      components.showToast('Cannot process discharge: clinical discharge approval from the attending doctor is required first. Receptionists cannot approve clinical discharge.', 'warning');
      return;
    }

    // Move Discharge Approved -> Administrative Processing and consolidate Final Discharge Bill
    const currentStatus = store.getCanonicalDischargeStatus(adm);
    if (currentStatus === 'Discharge Approved' && store.beginAdministrativeDischarge) {
      try {
        store.beginAdministrativeDischarge(admissionId);
      } catch (err) {
        components.showToast(err.message, 'error');
        return;
      }
    }

    const inv = store.syncAdmissionInvoice ? store.syncAdmissionInvoice(admissionId, true) : null;
    const bill = store.calculateAdmissionBill ? store.calculateAdmissionBill(admissionId) : null;
    const patient = (store.getState().patients || []).find(p => p.id === adm.patientId || p.mrn === adm.mrn);
    const summary = adm.clinicalDischargeSummary || {};
    const statusAfter = store.getCanonicalDischargeStatus(adm);
    const payBadge = bill && bill.paymentStatus === 'Paid' ? 'badge-success' : (bill && bill.paymentStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');

    const bodyHtml = `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <!-- Administrative Coordination Notice -->
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; font-size:12px; color:#222222; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <strong>Administrative Discharge Workflow:</strong> Clinical clearance has been approved by the attending doctor. Review auto-populated admission details, inspect the consolidated Final Discharge Bill, record any payment, and complete administrative discharge.
          </div>
          <span class="badge ${statusAfter === 'Discharged' ? 'badge-neutral' : 'badge-warning'}">${escapeActionHtml(statusAfter)}</span>
        </div>

        <!-- Auto-Populated Patient, Admission & Doctor Approval Grid -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px; display:flex; flex-direction:column; gap:5px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:2px;">Patient &amp; Admission Record</div>
            <div><span style="color:var(--text-secondary);">Patient Name:</span> <strong>${escapeActionHtml(adm.patientName)}</strong></div>
            <div><span style="color:var(--text-secondary);">Universal Medora ID:</span> <strong class="text-mono">${escapeActionHtml((patient && patient.medoraId) || 'Not Linked / Temporary')}</strong></div>
            <div><span style="color:var(--text-secondary);">Hospital-Specific Patient ID:</span> <strong class="text-mono">${escapeActionHtml(adm.hospitalPatientId || (patient && patient.hospitalPatientId) || adm.mrn)}</strong></div>
            <div><span style="color:var(--text-secondary);">Admission ID:</span> <strong class="text-mono">${escapeActionHtml(adm.id)}</strong></div>
            <div><span style="color:var(--text-secondary);">Admission Date &amp; Time:</span> <strong>${escapeActionHtml(adm.admissionDate)}</strong></div>
            <div><span style="color:var(--text-secondary);">Assigned Doctor:</span> <strong>${escapeActionHtml(adm.doctorName)}</strong> (${escapeActionHtml(adm.department)})</div>
          </div>

          <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px; display:flex; flex-direction:column; gap:5px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:2px;">Bed Stay &amp; Doctor Discharge Approval</div>
            <div><span style="color:var(--text-secondary);">Current Ward / Room / Bed:</span> <strong>${escapeActionHtml(adm.ward)} · ${escapeActionHtml(adm.room || 'Room 1')} · <span class="text-mono">${escapeActionHtml(adm.bed)}</span></strong></div>
            <div><span style="color:var(--text-secondary);">Recorded Stay Duration:</span> <strong>${bill ? bill.totalStayDays : 1} billable day(s)</strong> ${(adm.transferHistory && adm.transferHistory.length > 0) ? `(${adm.transferHistory.length} transfer(s) recorded)` : ''}</div>
            <div><span style="color:var(--text-secondary);">Doctor Discharge Approval Status:</span> <span class="badge badge-success" style="font-size:10.5px;">Approved by Attending Doctor</span></div>
            <div><span style="color:var(--text-secondary);">Approving Doctor:</span> <strong>${escapeActionHtml(adm.dischargeAuthorizedBy || summary.approvedBy || adm.doctorName)}</strong></div>
            <div><span style="color:var(--text-secondary);">Approval Date &amp; Time:</span> <strong>${escapeActionHtml(adm.dischargeAuthorizedAt || summary.approvedAt || '—')}</strong></div>
            <div><span style="color:var(--text-secondary);">Proposed Discharge Date:</span> <strong>${escapeActionHtml(adm.proposedDischargeDate || summary.proposedDischargeDate || '—')}</strong></div>
          </div>
        </div>

        <!-- Read-Only Clinical Discharge Summary Bar -->
        <div style="background:#FFFFFF; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-size:12px;">
            <strong>Doctor Clinical Discharge Summary (${escapeActionHtml(summary.summaryRef || 'Doctor Record')}):</strong>
            <span style="color:var(--text-secondary);">Strictly read-only for receptionists; diagnoses, medications, and instructions are doctor-controlled.</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDischargeSummaryModal('${adm.id}')">
            ${icons.get('fileText')} View Discharge Summary
          </button>
        </div>

        <!-- Consolidated Final Discharge Bill Section -->
        ${bill ? `
          <div style="border:1px solid #DDDDDD; border-radius:6px; overflow:hidden;">
            <div style="background:#F5F5F5; padding:10px 14px; border-bottom:1px solid #DDDDDD; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <div style="font-weight:700; font-size:13px;">Consolidated Final Discharge Bill — <span class="text-mono">${escapeActionHtml(bill.invoiceId)}</span></div>
                <div style="font-size:11px; color:var(--text-secondary);">Includes multi-ward bed occupancy periods, consultations, procedures, lab &amp; radiology. Facility prices are read-only.</div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${adm.id}')">${bill.isFinalized ? 'View Final Bill' : 'Generate Final Bill'}</button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.printDischargeBill('${adm.id}')">${icons.get('printer')} Print Invoice</button>
                ${bill.paymentsRecorded > 0 && inv ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewReceiptModal('${inv.id}')">View Receipt</button>` : ''}
                ${bill.outstandingBalance > 0 && inv ? `
                  <button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${inv.id}')">Record Payment</button>
                ` : ''}
              </div>
            </div>

            <div class="table-responsive" style="max-height:190px; overflow-y:auto;">
              <table class="table" style="margin-bottom:0; font-size:12px;">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Recorded Service / Bed Period</th>
                    <th>Qty / Days</th>
                    <th>Unit Price</th>
                    <th style="text-align:right;">Amount (GHS)</th>
                  </tr>
                </thead>
                <tbody>
                  ${bill.allLineItems.map(item => `
                    <tr>
                      <td><span class="badge badge-neutral" style="font-size:10px;">${escapeActionHtml(item.category)}</span></td>
                      <td>${escapeActionHtml(item.description)}</td>
                      <td>${escapeActionHtml(item.qty)}</td>
                      <td class="text-mono">GHS ${parseFloat(item.unitPrice).toFixed(2)}</td>
                      <td class="text-mono" style="text-align:right; font-weight:600;">GHS ${parseFloat(item.amount).toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; padding:10px 14px; background:#FAFAFA; border-top:1px solid #DDDDDD; font-size:12px;">
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Total Charges</div>
                <div class="text-mono" style="font-weight:700; font-size:14px;">GHS ${bill.totalCharges.toFixed(2)}</div>
              </div>
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Payments Recorded</div>
                <div class="text-mono" style="font-weight:700; font-size:14px; color:#15803D;">GHS ${bill.paymentsRecorded.toFixed(2)}</div>
              </div>
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Outstanding Balance</div>
                <div class="text-mono" style="font-weight:700; font-size:14px; color:${bill.outstandingBalance > 0 ? '#B91C1C' : '#15803D'};">GHS ${bill.outstandingBalance.toFixed(2)}</div>
              </div>
              <div>
                <div style="color:var(--text-secondary); font-size:11px;">Payment Status</div>
                <div style="margin-top:2px;"><span class="badge ${payBadge}">${escapeActionHtml(bill.paymentStatus)}</span></div>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    components.showModal({
      title: `Process Administrative Discharge — ${adm.id}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); if(window.MedoraRouter) window.MedoraRouter.refresh();">Close</button>
        ${statusAfter !== 'Discharged' ? `
          <button class="btn btn-primary" onclick="MedoraActions.openCompleteDischargeConfirmModal('${adm.id}')">
            ${icons.get('check')} Complete Discharge
          </button>
        ` : ''}
      `,
      sizeClass: 'modal-xl'
    });
  }

  function openCompleteDischargeConfirmModal(admissionId) {
    const store = window.MedoraStore;
    const adm = (store.getState().admissions || []).find(a => a.id === admissionId);
    if (!adm) return;
    if (!adm.clinicalDischargeAuthorized) {
      components.showToast('Cannot discharge: authorized clinical discharge approval from the attending doctor is required first.', 'warning');
      return;
    }
    if (store.getCanonicalDischargeStatus(adm) === 'Discharged') {
      components.showToast(`Admission ${adm.id} has already been discharged.`, 'info');
      return;
    }

    const inv = store.syncAdmissionInvoice ? store.syncAdmissionInvoice(admissionId, true) : null;
    const bill = store.calculateAdmissionBill ? store.calculateAdmissionBill(admissionId) : null;
    const receptionist = store.getState().receptionist || { name: 'Olivia Carter', staffId: 'REC-014' };
    const now = new Date();
    const defaultDischargeTime = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const hasBalance = bill && bill.outstandingBalance > 0;
    const payBadge = bill && bill.paymentStatus === 'Paid' ? 'badge-success' : (bill && bill.paymentStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');

    components.showModal({
      title: `Confirm Administrative Discharge — ${adm.id}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px; display:grid; grid-template-columns:1fr 1fr; gap:8px 14px;">
            <div><span style="color:var(--text-secondary);">Patient Name:</span> <strong>${escapeActionHtml(adm.patientName)}</strong></div>
            <div><span style="color:var(--text-secondary);">Admission ID:</span> <strong class="text-mono">${escapeActionHtml(adm.id)}</strong></div>
            <div style="grid-column:span 2;"><span style="color:var(--text-secondary);">Doctor Approval Status:</span> <span class="badge badge-success" style="font-size:10.5px;">Approved</span> by <strong>${escapeActionHtml(adm.dischargeAuthorizedBy || adm.doctorName)}</strong> (${escapeActionHtml(adm.dischargeAuthorizedAt || 'Confirmed')})</div>
            <div><span style="color:var(--text-secondary);">Final Invoice Ref:</span> <strong class="text-mono">${escapeActionHtml(bill ? bill.invoiceId : (inv ? inv.id : 'N/A'))}</strong></div>
            <div><span style="color:var(--text-secondary);">Payment Status:</span> <span class="badge ${payBadge}" style="font-size:10.5px;">${escapeActionHtml(bill ? bill.paymentStatus : 'Unpaid')}</span> (Bal: <strong class="text-mono">GHS ${bill ? bill.outstandingBalance.toFixed(2) : '0.00'}</strong>)</div>
            <div><span style="color:var(--text-secondary);">Current Bed:</span> <strong>${escapeActionHtml(adm.ward)} · ${escapeActionHtml(adm.room || 'Room 1')} · <span class="text-mono">${escapeActionHtml(adm.bed)}</span></strong></div>
            <div><span style="color:var(--text-secondary);">Responsible Receptionist:</span> <strong>${escapeActionHtml(receptionist.name)} (${escapeActionHtml(receptionist.staffId || 'REC-014')})</strong></div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Actual Discharge Date &amp; Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="adm-discharge-datetime" value="${defaultDischargeTime}" required />
          </div>

          ${hasBalance ? `
            <div style="background:var(--kpi-blue-bg); border:1px solid var(--kpi-blue-border); border-left:3px solid var(--primary-btn); border-radius:6px; padding:10px 12px; font-size:12px; color:var(--text-primary);">
              <strong>Outstanding Balance Policy Notice:</strong> Completing discharge will <strong>not</strong> block a medically approved discharge and will <strong>not</strong> automatically mark invoice <span class="text-mono">${escapeActionHtml(bill.invoiceId)}</span> as Paid. The remaining balance of <strong class="text-mono">GHS ${bill.outstandingBalance.toFixed(2)}</strong> will remain preserved as <strong>${escapeActionHtml(bill.paymentStatus)}</strong> for administrative billing follow-up.
            </div>
          ` : ''}

          <div style="font-size:11.5px; color:var(--text-secondary); line-height:1.45;">
            Upon confirmation: discharge status updates to <strong>Discharged</strong>, actual discharge timestamp and receptionist are logged, bed <strong class="text-mono">${escapeActionHtml(adm.bed)}</strong> moves to <strong>Cleaning</strong> turnover, dashboard counts refresh, and admission, clinical summary, and billing history are permanently preserved.
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-secondary" onclick="MedoraActions.openFinalDischargeBillModal('${adm.id}')">View Final Bill</button>
        <button class="btn btn-primary" id="btn-confirm-admin-discharge">${icons.get('check')} Confirm Complete Discharge</button>
      `,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-admin-discharge').onclick = () => {
      const dt = document.getElementById('adm-discharge-datetime').value.trim();
      if (!dt) {
        components.showToast('Please enter the actual discharge date and time.', 'warning');
        return;
      }
      try {
        store.completeAdministrativeDischarge(admissionId, dt);
        components.closeModal();
        const balNote = hasBalance ? ` Invoice ${bill.invoiceId} remains ${bill.paymentStatus} (GHS ${bill.outstandingBalance.toFixed(2)} balance preserved).` : '';
        components.showToast(`Administrative discharge completed for ${adm.patientName} (${adm.id}). Bed ${adm.bed} moved to Cleaning.${balNote}`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openAdministrativeDischargeModal(admissionId) {
    openCompleteDischargeConfirmModal(admissionId);
  }

  function coordinateDischargeAction(admissionId) {
    openProcessDischargeModal(admissionId);
  }

  // --- 8B. CONSOLIDATED FINAL DISCHARGE BILL, INPATIENT BILLING DETAILS & OPD CONSULTATION BILLING ---
  function openFinalDischargeBillModal(admissionId) {
    const store = window.MedoraStore;
    const admRecord = (store.getState().admissions || []).find(a => a.id === admissionId);
    if (!admRecord) {
      components.showToast('Admission record not found.', 'error');
      return;
    }

    let inv = null;
    if (admRecord.clinicalDischargeAuthorized && store.generateFinalDischargeBill) {
      const gen = store.generateFinalDischargeBill(admissionId);
      inv = gen.invoice;
    } else if (store.syncAdmissionInvoice) {
      inv = store.syncAdmissionInvoice(admissionId, false);
    }

    const bill = store.calculateAdmissionBill ? store.calculateAdmissionBill(admissionId) : null;
    if (!bill) {
      components.showToast('Unable to calculate admission bill.', 'error');
      return;
    }

    const isAlreadyDischarged = store.getCanonicalDischargeStatus && store.getCanonicalDischargeStatus(admRecord) === 'Discharged';
    const statusBadgeClass = bill.paymentStatus === 'Paid' ? 'badge-success' : (bill.paymentStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');

    components.showModal({
      title: `${bill.isFinalized ? 'Consolidated Final Discharge Bill' : 'Inpatient Running Bill (Unfinalized)'} — ${bill.invoiceId}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <!-- Patient and Admission Information -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px;">
            <div>
              <div><strong>Patient Name:</strong> ${escapeActionHtml(bill.patientName)}</div>
              <div><strong>Universal Medora ID:</strong> <span class="text-mono">${escapeActionHtml(bill.medoraId || 'Pending / Temporary')}</span></div>
              <div><strong>Hospital-Specific Patient ID:</strong> <span class="text-mono">${escapeActionHtml(bill.hospitalPatientId)}</span></div>
              <div><strong>Assigned Doctor:</strong> ${escapeActionHtml(bill.assignedDoctor)}</div>
            </div>
            <div>
              <div><strong>Invoice Reference:</strong> <span class="text-mono">${escapeActionHtml(bill.invoiceId)}</span></div>
              <div><strong>Admission ID:</strong> <span class="text-mono">${escapeActionHtml(bill.admissionId)}</span></div>
              <div><strong>Ward / Room / Bed:</strong> ${escapeActionHtml(bill.ward)} · ${escapeActionHtml(bill.room)} · <span class="text-mono">${escapeActionHtml(bill.bed)}</span></div>
              <div><strong>Stay:</strong> ${escapeActionHtml(bill.admissionDate)} &rarr; ${escapeActionHtml(bill.dischargeDate)} (${bill.totalStayDays} billable day${bill.totalStayDays === 1 ? '' : 's'})</div>
            </div>
          </div>

          <!-- Itemized Charges -->
          <div class="table-responsive" style="border:1px solid #DDDDDD; border-radius:6px;">
            <table class="table" style="margin-bottom:0;">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Service Description / Occupancy Period</th>
                  <th>Date / Period</th>
                  <th>Qty / Duration</th>
                  <th>Unit Price (Read-Only)</th>
                  <th style="text-align:right;">Amount (GHS)</th>
                </tr>
              </thead>
              <tbody>
                ${bill.allLineItems.map(item => `
                  <tr>
                    <td><span class="badge badge-neutral" style="font-size:10.5px;">${escapeActionHtml(item.category)}</span></td>
                    <td style="font-size:12px;">${escapeActionHtml(item.description)}</td>
                    <td style="font-size:11.5px; color:var(--text-secondary); white-space:nowrap;">${escapeActionHtml(item.serviceDateTime || item.date || 'Occupancy Period')}</td>
                    <td style="font-size:12px; white-space:nowrap;">${escapeActionHtml(item.qty)}</td>
                    <td class="text-mono" style="font-size:12px;">GHS ${parseFloat(item.unitPrice).toFixed(2)}</td>
                    <td class="text-mono" style="font-weight:600; text-align:right;">GHS ${parseFloat(item.amount).toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- Category Billing Summary -->
          <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:8px; background:#FFFFFF; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; font-size:11.5px;">
            <div><div style="color:var(--text-secondary);">Bed Charges</div><div class="text-mono" style="font-weight:700;">GHS ${bill.bedChargesTotal.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary);">Consultations</div><div class="text-mono" style="font-weight:700;">GHS ${(bill.consultationChargesTotal || 0).toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary);">Diagnostics (Lab/Rad)</div><div class="text-mono" style="font-weight:700;">GHS ${(bill.diagnosticChargesTotal || 0).toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary);">Procedures</div><div class="text-mono" style="font-weight:700;">GHS ${(bill.procedureChargesTotal || 0).toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary);">Other Charges</div><div class="text-mono" style="font-weight:700;">GHS ${(bill.otherChargesTotal || 0).toFixed(2)}</div></div>
          </div>

          <!-- Totals & Payment Status -->
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:10px; background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px;">
            <div>
              <div style="color:var(--text-secondary); font-size:11px;">Total Invoice Amount</div>
              <div class="text-mono" style="font-size:15px; font-weight:700;">GHS ${bill.totalCharges.toFixed(2)}</div>
            </div>
            <div>
              <div style="color:var(--text-secondary); font-size:11px;">Previously Recorded Payments</div>
              <div class="text-mono" style="font-size:15px; font-weight:700; color:#15803D;">GHS ${bill.paymentsRecorded.toFixed(2)}</div>
            </div>
            <div>
              <div style="color:var(--text-secondary); font-size:11px;">Outstanding Balance</div>
              <div class="text-mono" style="font-size:15px; font-weight:700; color:${bill.outstandingBalance > 0 ? '#B91C1C' : '#15803D'};">GHS ${bill.outstandingBalance.toFixed(2)}</div>
            </div>
            <div>
              <div style="color:var(--text-secondary); font-size:11px;">Payment Status</div>
              <div style="margin-top:3px;"><span class="badge ${statusBadgeClass}">${bill.paymentStatus}</span></div>
            </div>
          </div>

          <div style="font-size:11px; color:var(--text-secondary);">
            <strong>Pricing &amp; Billing Policy:</strong> ${escapeActionHtml(bill.policyNote)} Previously paid outpatient consultation charges are preserved separately and NOT duplicated here. Only completed/billable inpatient services are billed.
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!isAlreadyDischarged ? `<button class="btn btn-secondary" onclick="MedoraActions.openAddInpatientServiceModal('${bill.admissionId}')">+ Record Inpatient Service</button>` : ''}
        <button class="btn btn-secondary" onclick="MedoraActions.printDischargeBill('${bill.admissionId}')">${icons.get('printer')} Print Invoice</button>
        ${bill.paymentsRecorded > 0 && inv ? `<button class="btn btn-secondary" onclick="MedoraActions.openViewReceiptModal('${inv.id}')">View Receipt</button>` : ''}
        ${bill.outstandingBalance > 0 && inv ? `
          <button class="btn btn-primary" onclick="MedoraActions.openReceivePaymentModal('${inv.id}')">${icons.get('check')} Record Payment</button>
        ` : ''}
      `,
      sizeClass: 'modal-xl'
    });
  }

  function openInpatientBillingDetailsModal(admissionId) {
    const store = window.MedoraStore;
    const adm = (store.getState().admissions || []).find(a => a.id === admissionId);
    if (!adm) {
      components.showToast('Inpatient admission record not found.', 'error');
      return;
    }
    const inv = store.syncAdmissionInvoice ? store.syncAdmissionInvoice(admissionId, false) : null;
    const bill = store.calculateAdmissionBill ? store.calculateAdmissionBill(admissionId) : null;
    if (!bill) return;

    const canonStatus = store.getCanonicalDischargeStatus ? store.getCanonicalDischargeStatus(adm) : adm.status;
    const isDischarged = canonStatus === 'Discharged';
    const isApproved = adm.clinicalDischargeAuthorized;
    const payBadge = bill.paymentStatus === 'Paid' ? 'badge-success' : (bill.paymentStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');

    components.showModal({
      title: `Inpatient Billing Account — ${adm.id} (${bill.invoiceId})`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px;">
            <div>
              <div><strong>Patient Name:</strong> ${escapeActionHtml(bill.patientName)}</div>
              <div><strong>Hospital Patient ID:</strong> <span class="text-mono">${escapeActionHtml(bill.hospitalPatientId)}</span></div>
              <div><strong>Universal Medora ID:</strong> <span class="text-mono">${escapeActionHtml(bill.medoraId || 'Pending / Temporary')}</span></div>
              <div><strong>Assigned Doctor:</strong> ${escapeActionHtml(bill.assignedDoctor)}</div>
              ${adm.sourceEncounterId ? `<div style="margin-top:3px; color:var(--text-secondary);"><strong>Originating OPD Encounter:</strong> <span class="text-mono">${escapeActionHtml(adm.sourceEncounterId)}</span> (OPD fee preserved separately)</div>` : ''}
            </div>
            <div>
              <div><strong>Admission ID:</strong> <span class="text-mono">${escapeActionHtml(adm.id)}</span> · <span class="badge badge-neutral" style="font-size:10px;">${escapeActionHtml(canonStatus)}</span></div>
              <div><strong>Admission Date:</strong> ${escapeActionHtml(adm.admissionDate)}</div>
              <div><strong>Current Location:</strong> ${escapeActionHtml(adm.ward)} · ${escapeActionHtml(adm.room || 'Room 1')} · <span class="text-mono">${escapeActionHtml(adm.bed)}</span></div>
              <div><strong>Configured Daily Bed Rate:</strong> <span class="text-mono">GHS ${bill.currentDailyBedRate.toFixed(2)}/day</span> (Read-Only)</div>
              <div><strong>Account State:</strong> <strong>${bill.isFinalized ? 'Final Discharge Bill Generated' : 'Active Open Inpatient Account (Not Finalized)'}</strong></div>
            </div>
          </div>

          <!-- Bed Occupancy Periods (Multi-Ward Transfer History) -->
          <div>
            <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Bed &amp; Room Occupancy Charge History (${bill.bedPeriods.length} Period${bill.bedPeriods.length === 1 ? '' : 's'})</div>
            <div class="table-responsive" style="border:1px solid #DDDDDD; border-radius:6px;">
              <table class="table" style="margin-bottom:0; font-size:12px;">
                <thead>
                  <tr>
                    <th>Ward / Room Category</th>
                    <th>Bed</th>
                    <th>Occupancy Start</th>
                    <th>Occupancy End</th>
                    <th>Days</th>
                    <th>Daily Rate (Read-Only)</th>
                    <th style="text-align:right;">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${bill.bedPeriods.map(p => {
                    const days = Math.max(1, parseInt(p.billableDays, 10) || 1);
                    const rate = parseFloat(p.dailyRate) || 180;
                    return `
                      <tr>
                        <td>${escapeActionHtml(p.ward)} <span style="color:var(--text-secondary);">(${escapeActionHtml(p.category)})</span></td>
                        <td class="text-mono" style="font-weight:600;">${escapeActionHtml(p.bed)}</td>
                        <td>${escapeActionHtml(p.startDate)}</td>
                        <td>${p.endDate ? escapeActionHtml(p.endDate) : '<span class="badge badge-neutral" style="font-size:10px;">Active</span>'}</td>
                        <td>${days}d</td>
                        <td class="text-mono">GHS ${rate.toFixed(2)}</td>
                        <td class="text-mono" style="text-align:right; font-weight:600;">GHS ${(days * rate).toFixed(2)}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Inpatient Services (Distinguishing Completed/Billable vs Ordered vs Cancelled) -->
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <div style="font-size:12px; font-weight:700;">Recorded Inpatient Services (${bill.allRecordedServices.length})</div>
              <span style="font-size:11px; color:var(--text-secondary);">Ordered &amp; Cancelled services are tracked but NOT charged until Completed.</span>
            </div>
            <div class="table-responsive" style="border:1px solid #DDDDDD; border-radius:6px;">
              <table class="table" style="margin-bottom:0; font-size:12px;">
                <thead>
                  <tr>
                    <th>Service Ref</th>
                    <th>Description</th>
                    <th>Date &amp; Time</th>
                    <th>Service Status</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th style="text-align:right;">Billed Amount</th>
                    ${!isDischarged ? `<th style="text-align:right;">Action</th>` : ''}
                  </tr>
                </thead>
                <tbody>
                  ${bill.allRecordedServices.length === 0 ? `
                    <tr><td colspan="${isDischarged ? 7 : 8}" style="text-align:center; padding:16px; color:var(--text-secondary);">No inpatient services recorded yet.</td></tr>
                  ` : bill.allRecordedServices.map(s => {
                    const stBadge = s.isBillable ? 'badge-success' : (s.serviceStatus === 'Ordered' ? 'badge-warning' : 'badge-neutral');
                    return `
                      <tr>
                        <td class="text-mono" style="font-size:11px;">${escapeActionHtml(s.serviceRecordId)}</td>
                        <td><span class="badge badge-neutral" style="font-size:10px; margin-right:4px;">${escapeActionHtml(s.category)}</span>${escapeActionHtml(s.description)}</td>
                        <td style="font-size:11px; white-space:nowrap;">${escapeActionHtml(s.serviceDateTime)}</td>
                        <td><span class="badge ${stBadge}" style="font-size:10.5px;">${escapeActionHtml(s.serviceStatus)}</span></td>
                        <td>${escapeActionHtml(s.qty)}</td>
                        <td class="text-mono">GHS ${parseFloat(s.unitPrice).toFixed(2)}</td>
                        <td class="text-mono" style="text-align:right; font-weight:600;">${s.isBillable ? 'GHS ' + parseFloat(s.amount).toFixed(2) : '<span style="color:var(--text-muted);">GHS 0.00 (Unbilled)</span>'}</td>
                        ${!isDischarged ? `
                          <td style="text-align:right; white-space:nowrap;">
                            ${s.serviceStatus === 'Ordered' ? `
                              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.updateInpatientServiceStatusAction('${adm.id}', '${escapeActionHtml(s.serviceRecordId)}', 'Completed')">Mark Completed</button>
                              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.updateInpatientServiceStatusAction('${adm.id}', '${escapeActionHtml(s.serviceRecordId)}', 'Cancelled')">Cancel</button>
                            ` : '<span style="font-size:11px; color:var(--text-muted);">—</span>'}
                          </td>
                        ` : ''}
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Accumulated Totals -->
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; font-size:12px;">
            <div><div style="color:var(--text-secondary); font-size:11px;">Total Accumulated</div><div class="text-mono" style="font-weight:700; font-size:14px;">GHS ${bill.totalCharges.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary); font-size:11px;">Recorded Payments</div><div class="text-mono" style="font-weight:700; font-size:14px; color:#15803D;">GHS ${bill.paymentsRecorded.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary); font-size:11px;">Outstanding Balance</div><div class="text-mono" style="font-weight:700; font-size:14px; color:${bill.outstandingBalance > 0 ? '#B91C1C' : '#15803D'};">GHS ${bill.outstandingBalance.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary); font-size:11px;">Billing Status</div><div style="margin-top:2px;"><span class="badge ${payBadge}">${escapeActionHtml(bill.paymentStatus)}</span></div></div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!isDischarged ? `<button class="btn btn-secondary" onclick="MedoraActions.openAddInpatientServiceModal('${adm.id}')">+ Record Inpatient Service</button>` : ''}
        ${bill.outstandingBalance > 0 && inv ? `<button class="btn btn-secondary" onclick="MedoraActions.openReceivePaymentModal('${inv.id}')">Record Payment</button>` : ''}
        ${(isApproved || isDischarged) ? `
          <button class="btn btn-primary" onclick="MedoraActions.openFinalDischargeBillModal('${adm.id}')">
            ${bill.isFinalized ? 'View Final Discharge Bill' : 'Generate Final Discharge Bill'}
          </button>
        ` : ''}
      `,
      sizeClass: 'modal-xl'
    });
  }

  function updateInpatientServiceStatusAction(admissionId, serviceRecordId, newStatus) {
    const store = window.MedoraStore;
    try {
      store.updateInpatientServiceStatus(admissionId, serviceRecordId, newStatus);
      components.showToast(`Service ${serviceRecordId} marked as ${newStatus}. Inpatient billing updated.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      openInpatientBillingDetailsModal(admissionId);
    } catch (err) {
      components.showToast(err.message, 'error');
    }
  }

  function openGenerateConsultationBillModal(apptOrWalkinId) {
    const store = window.MedoraStore;
    const info = store.getConsultationBillingInfo ? store.getConsultationBillingInfo(apptOrWalkinId) : null;
    if (!info) {
      components.showToast('Consultation record not found.', 'error');
      return;
    }

    // Duplicate prevention: open existing invoice instead of generating another
    if (info.invoice) {
      components.showToast(`Invoice ${info.invoice.id} already exists for ${info.recordId}. Opening existing invoice.`, 'info');
      openViewBillModal(info.invoice.id);
      return;
    }

    const pricing = store.getFacilityPricingCatalog ? store.getFacilityPricingCatalog() : { configuredPaymentMethods: ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer'] };
    const methods = pricing.configuredPaymentMethods || ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer'];

    components.showModal({
      title: `Generate OPD Consultation Bill — ${info.recordId}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px; display:grid; grid-template-columns:1fr 1fr; gap:8px 14px;">
            <div><span style="color:var(--text-secondary);">Patient Name:</span> <strong>${escapeActionHtml(info.patientName)}</strong></div>
            <div><span style="color:var(--text-secondary);">Hospital Patient ID:</span> <strong class="text-mono">${escapeActionHtml(info.hospitalPatientId)}</strong></div>
            <div><span style="color:var(--text-secondary);">Universal Medora ID:</span> <strong class="text-mono">${escapeActionHtml(info.medoraId || 'Pending / Temporary')}</strong></div>
            <div><span style="color:var(--text-secondary);">Appointment / Encounter:</span> <strong class="text-mono">${escapeActionHtml(info.recordId)} / ${escapeActionHtml(info.encounterId)}</strong></div>
            <div><span style="color:var(--text-secondary);">Assigned Doctor:</span> <strong>${escapeActionHtml(info.doctorName)}</strong> (${escapeActionHtml(info.department)})</div>
            <div><span style="color:var(--text-secondary);">Appointment Date &amp; Time:</span> <strong>${escapeActionHtml(info.appointmentDateTime)}</strong></div>
          </div>

          <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Facility-Configured Consultation Fee (Read-Only)</div>
              <div style="font-size:13px; font-weight:600; margin-top:2px;">${escapeActionHtml(info.consultationType)} — ${escapeActionHtml(info.configuredService.description)} (<span class="text-mono">${escapeActionHtml(info.configuredService.code)}</span>)</div>
            </div>
            <div class="text-mono" style="font-size:18px; font-weight:700;">GHS ${info.consultationFee.toFixed(2)}</div>
          </div>

          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Configured Payment Method</label>
              <select class="form-control" id="opd-bill-method">
                ${methods.map(m => `<option value="${m}">${m}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:center;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;">
                <input type="checkbox" id="opd-bill-paid-now" />
                <span>Collect Full Consultation Fee Immediately</span>
              </label>
              <div class="form-hint">Leave unchecked to generate a Pending invoice and collect later.</div>
            </div>
          </div>

          <div style="font-size:11px; color:var(--text-secondary);">
            <strong>Doctor Portal Visibility (Demo Schema):</strong> Consultation fee &amp; payment status will be exposed read-only in the shared consultation data structure. Rescheduling or check-in will not create duplicate charges.
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-opd-consult-bill">${icons.get('check')} Generate Consultation Bill</button>
      `,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-opd-consult-bill').onclick = () => {
      try {
        const method = document.getElementById('opd-bill-method').value;
        const paidNow = document.getElementById('opd-bill-paid-now').checked;
        const res = store.generateConsultationBill(info.recordId, { paymentMethod: method, paidImmediate: paidNow });
        components.showToast(`OPD Consultation Invoice ${res.invoice.id} generated (GHS ${res.invoice.totalAmount.toFixed(2)} — ${res.invoice.status}).`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
        openViewBillModal(res.invoice.id);
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openViewBillModal(invoiceId) {
    const store = window.MedoraStore;
    const inv = (store.getState().invoices || []).find(i => i.id === invoiceId);
    if (!inv) {
      components.showToast('Invoice record not found.', 'error');
      return;
    }
    if (inv.billingCategory === 'Inpatient' && inv.admissionId) {
      openFinalDischargeBillModal(inv.admissionId);
      return;
    }
    const total = parseFloat(inv.totalAmount) || 0;
    const paid = parseFloat(inv.paidAmount) || 0;
    const bal = Math.max(0, total - paid);
    const badgeClass = inv.status === 'Paid' ? 'badge-success' : (inv.status === 'Partially Paid' ? 'badge-warning' : 'badge-critical');
    const items = Array.isArray(inv.lineItems) && inv.lineItems.length ? inv.lineItems : [{ category: 'Outpatient', description: inv.billingType, qty: 1, unitPrice: total, amount: total }];

    components.showModal({
      title: `OPD Consultation Invoice — ${inv.id}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 14px; background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px;">
            <div>
              <div><strong>Patient Name:</strong> ${escapeActionHtml(inv.patientName)}</div>
              <div><strong>Hospital Patient ID:</strong> <span class="text-mono">${escapeActionHtml(inv.hospitalPatientId || inv.mrn)}</span></div>
              <div><strong>Universal Medora ID:</strong> <span class="text-mono">${escapeActionHtml(inv.medoraId || 'Pending')}</span></div>
            </div>
            <div>
              <div><strong>Invoice Reference:</strong> <span class="text-mono">${escapeActionHtml(inv.id)}</span> · <span class="badge badge-neutral" style="font-size:10px;">OPD</span></div>
              ${inv.appointmentId ? `<div><strong>Appointment / Encounter:</strong> <span class="text-mono">${escapeActionHtml(inv.appointmentId)}</span>${inv.encounterId ? ' / <span class="text-mono">' + escapeActionHtml(inv.encounterId) + '</span>' : ''}</div>` : ''}
              ${inv.doctorName ? `<div><strong>Assigned Doctor:</strong> ${escapeActionHtml(inv.doctorName)}</div>` : ''}
              <div><strong>Issued:</strong> ${escapeActionHtml(inv.dateIssued || inv.date)}</div>
            </div>
          </div>

          <div class="table-responsive" style="border:1px solid #DDDDDD; border-radius:6px;">
            <table class="table" style="margin-bottom:0; font-size:12px;">
              <thead><tr><th>Service Description</th><th>Qty</th><th>Configured Price</th><th style="text-align:right;">Amount (GHS)</th></tr></thead>
              <tbody>
                ${items.map(it => `
                  <tr>
                    <td>${escapeActionHtml(it.description)}</td>
                    <td>${escapeActionHtml(it.qty || 1)}</td>
                    <td class="text-mono">GHS ${parseFloat(it.unitPrice || it.amount || 0).toFixed(2)}</td>
                    <td class="text-mono" style="text-align:right; font-weight:600;">GHS ${parseFloat(it.amount || it.unitPrice || 0).toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; font-size:12px;">
            <div><div style="color:var(--text-secondary); font-size:11px;">Total Amount</div><div class="text-mono" style="font-weight:700; font-size:14px;">GHS ${total.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary); font-size:11px;">Paid Amount</div><div class="text-mono" style="font-weight:700; font-size:14px; color:#15803D;">GHS ${paid.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary); font-size:11px;">Outstanding</div><div class="text-mono" style="font-weight:700; font-size:14px; color:${bal > 0 ? '#B91C1C' : '#15803D'};">GHS ${bal.toFixed(2)}</div></div>
            <div><div style="color:var(--text-secondary); font-size:11px;">Payment Status</div><div style="margin-top:2px;"><span class="badge ${badgeClass}">${escapeActionHtml(inv.status === 'Unpaid' ? 'Pending' : inv.status)}</span></div></div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraActions.printInvoiceSlip('${inv.id}')">${icons.get('printer')} Print Invoice</button>
        ${paid > 0 ? `<button class="btn btn-secondary" onclick="MedoraActions.openViewReceiptModal('${inv.id}')">View Receipt</button>` : ''}
        ${bal > 0 ? `<button class="btn btn-primary" onclick="MedoraActions.openReceivePaymentModal('${inv.id}')">${icons.get('check')} Record Payment</button>` : ''}
      `,
      sizeClass: 'modal-lg'
    });
  }

  function openViewReceiptModal(invoiceId) {
    const store = window.MedoraStore;
    const inv = (store.getState().invoices || []).find(i => i.id === invoiceId);
    if (!inv) {
      components.showToast('Receipt record not found.', 'error');
      return;
    }
    const total = parseFloat(inv.totalAmount) || 0;
    const paid = parseFloat(inv.paidAmount) || 0;
    const bal = Math.max(0, total - paid);
    const catCode = inv.billingCategory === 'Inpatient' ? 'IPD' : 'OPD';
    const history = Array.isArray(inv.paymentHistory) && inv.paymentHistory.length
      ? inv.paymentHistory
      : (paid > 0 ? [{ reference: inv.paymentReference || 'PAY-RECORDED', receiptNumber: inv.receiptNumber || `REC-${inv.id.replace('INV-', '')}`, date: inv.paymentDate || inv.date, amount: paid, method: inv.paymentMethod || 'Cash', serviceDepartment: inv.serviceDepartment || 'General Medicine', collectingCounter: inv.collectingCounter || 'Reception Counter 1 (OPD Front Desk)', shiftId: inv.shiftId || 'SHF-2026-AM-01', recordedBy: inv.recordedBy || inv.cashier || 'Sarah Boateng (CSH-2026-004)' }] : []);

    if (paid <= 0 || history.length === 0) {
      components.showToast('No confirmed payment recorded for this invoice. Receipts are generated only after successful payment confirmation.', 'warning');
      return;
    }

    const latestReceiptNo = (history[0] && history[0].receiptNumber) || inv.receiptNumber || `REC-${inv.id.replace('INV-', '')}`;

    components.showModal({
      title: `Official Payment Receipt — ${latestReceiptNo}`,
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; font-size:12px; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;">
            <div><span style="color:var(--text-secondary);">Receipt Number:</span> <strong class="text-mono">${escapeActionHtml(latestReceiptNo)}</strong></div>
            <div><span style="color:var(--text-secondary);">Invoice Reference:</span> <strong class="text-mono">${escapeActionHtml(inv.id)}</strong> <span class="badge badge-neutral" style="font-size:10px;">${catCode}</span></div>
            <div><span style="color:var(--text-secondary);">Patient Name:</span> <strong>${escapeActionHtml(inv.patientName)}</strong></div>
            <div><span style="color:var(--text-secondary);">Patient ID / MRN:</span> <strong class="text-mono">${escapeActionHtml(inv.patientId)} · ${escapeActionHtml(inv.mrn)}</strong></div>
            <div><span style="color:var(--text-secondary);">Service Department:</span> <strong>${escapeActionHtml(inv.serviceDepartment || 'General Medicine')}</strong></div>
            <div><span style="color:var(--text-secondary);">Collecting Counter:</span> <strong>${escapeActionHtml(inv.collectingCounter || 'Reception Counter 1 (OPD Front Desk)')}</strong></div>
            <div><span style="color:var(--text-secondary);">Total Payable:</span> <strong class="text-mono">GHS ${total.toFixed(2)}</strong></div>
            <div><span style="color:var(--text-secondary);">Total Paid / Outstanding:</span> <strong class="text-mono" style="color:#15803D;">GHS ${paid.toFixed(2)}</strong> / <strong class="text-mono" style="color:${bal > 0 ? '#B91C1C' : '#15803D'};">GHS ${bal.toFixed(2)}</strong></div>
          </div>

          <div class="table-responsive" style="border:1px solid #DDDDDD; border-radius:6px;">
            <table class="table" style="margin-bottom:0; font-size:12px;">
              <thead><tr><th>Receipt #</th><th>Transaction Ref</th><th>Date &amp; Time</th><th>Method</th><th>Cashier / Counter / Shift</th><th style="text-align:right;">Amount Paid</th></tr></thead>
              <tbody>
                ${history.map(h => `
                  <tr>
                    <td class="text-mono" style="font-weight:700;">${escapeActionHtml(h.receiptNumber || latestReceiptNo)}</td>
                    <td class="text-mono" style="font-weight:600;">${escapeActionHtml(h.reference)}</td>
                    <td style="white-space:nowrap;">${escapeActionHtml(h.date)}</td>
                    <td>${escapeActionHtml(h.method)}</td>
                    <td style="font-size:11px;">
                      <div>${escapeActionHtml(h.recordedBy)}</div>
                      <div style="color:var(--text-secondary);">${escapeActionHtml(h.collectingCounter || inv.collectingCounter || 'Reception Counter 1')} · <span class="text-mono">${escapeActionHtml(h.shiftId || inv.shiftId || 'SHF-2026-AM-01')}</span></div>
                    </td>
                    <td class="text-mono" style="text-align:right; font-weight:700;">GHS ${parseFloat(h.amount || 0).toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="font-size:11px; color:var(--text-secondary);">
            <strong>Central Billing Consistency:</strong> Receipt number <span class="text-mono">${escapeActionHtml(latestReceiptNo)}</span> and transaction reference are synchronized identically to Central Billing Receipt History and Patient Ledger. Reprinting or downloading never creates duplicate payments.
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-secondary" onclick="MedoraActions.downloadReceiptAction('${inv.id}')">Download Receipt</button>
        <button class="btn btn-primary" onclick="MedoraActions.printReceiptSlip('${inv.id}')">${icons.get('printer')} Print Receipt</button>
      `,
      sizeClass: 'modal-lg'
    });
  }

  function downloadReceiptAction(invoiceId) {
    const store = window.MedoraStore;
    const inv = (store.getState().invoices || []).find(i => i.id === invoiceId);
    if (!inv || (parseFloat(inv.paidAmount) || 0) <= 0) {
      components.showToast('No confirmed payment receipt available to download.', 'warning');
      return null;
    }
    const fac = store.getActiveFacility();
    const latest = Array.isArray(inv.paymentHistory) && inv.paymentHistory[0] ? inv.paymentHistory[0] : null;
    const receiptNo = (latest && latest.receiptNumber) || inv.receiptNumber || `REC-${inv.id.replace('INV-', '')}`;
    const txnRef = (latest && latest.reference) || inv.paymentReference || 'PAY-RECORDED';
    const cashier = (latest && latest.recordedBy) || inv.cashier || inv.recordedBy || 'Sarah Boateng (CSH-2026-004)';
    const counter = (latest && latest.collectingCounter) || inv.collectingCounter || 'Reception Counter 1 (OPD Front Desk)';
    const shiftId = (latest && latest.shiftId) || inv.shiftId || 'SHF-2026-AM-01';
    const payDate = (latest && latest.date) || inv.paymentDate || inv.date;

    const receiptText = [
      '============================================================',
      `${(fac.name || 'ST. JUDE MEDICAL CENTER').toUpperCase()}`,
      'OFFICIAL PAYMENT RECEIPT (RECEPTION & CENTRAL BILLING COPY)',
      '============================================================',
      `Receipt Number      : ${receiptNo}`,
      `Transaction Ref     : ${txnRef}`,
      `Invoice Reference   : ${inv.id}`,
      `Billing Category    : ${inv.billingCategory === 'Inpatient' ? 'IPD (Inpatient)' : 'OPD (Outpatient)'}`,
      `Patient Name        : ${inv.patientName}`,
      `Patient ID / MRN    : ${inv.patientId} / ${inv.mrn}`,
      inv.appointmentId ? `Appointment / Enc   : ${inv.appointmentId} / ${inv.encounterId || 'N/A'}` : '',
      `Service Department  : ${inv.serviceDepartment || 'General Medicine'}`,
      `Billing Description : ${inv.billingType}`,
      '------------------------------------------------------------',
      `Total Payable       : GHS ${(parseFloat(inv.totalAmount) || 0).toFixed(2)}`,
      `Amount Paid         : GHS ${(parseFloat(inv.paidAmount) || 0).toFixed(2)}`,
      `Outstanding Balance : GHS ${(parseFloat(inv.outstandingAmount) || 0).toFixed(2)}`,
      `Payment Status      : ${inv.status}`,
      `Payment Method      : ${inv.paymentMethod}`,
      `Payment Date & Time : ${payDate}`,
      '------------------------------------------------------------',
      `Collecting Cashier  : ${cashier}`,
      `Payment Counter     : ${counter}`,
      `Cashier Shift       : ${shiftId}`,
      '============================================================'
    ].filter(Boolean).join('\n');

    try {
      if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL && document.body) {
        const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${receiptNo}_${inv.id}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 500);
      }
    } catch (e) { /* non-browser test environment */ }

    store.addAuditLog('Billing & Payments', 'Download Receipt (Read-Only Reprint)', `${receiptNo} (${inv.id})`, 'No duplicate payment created');
    components.showToast(`Official receipt ${receiptNo} downloaded.`, 'success');
    return { receiptNumber: receiptNo, paymentReference: txnRef, content: receiptText };
  }

  function openCentralBillingHandoffModal() {
    const store = window.MedoraStore;
    const snap = store.getCentralBillingSnapshot ? store.getCentralBillingSnapshot() : null;
    if (!snap) return;
    const dash = snap.billingDashboard;

    components.showModal({
      title: 'Central Billing Integration & Reception Shift Handoff (Read-Only View)',
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; font-size:12px; color:#222222;">
            <strong>Automated Central Billing Handoff (Prototype Shared Store):</strong> Every confirmed Reception payment atomically updates Central Patient Ledger, Invoice Management, Payment History, Receipt History, Billing Dashboard, Department-wise Collections, Reception Counter Collections, Cashier Shift Records, Outstanding Payments, and Audit Logs — preserving original Service Department and actual Collecting Counter separately.
          </div>

          <!-- Billing Dashboard Totals -->
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; font-size:12px;">
            <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px;">
              <div style="color:var(--text-secondary); font-size:11px;">Total Billed (GHS)</div>
              <div class="text-mono" style="font-size:15px; font-weight:700;">GHS ${dash.totalBilled.toFixed(2)}</div>
              <div style="font-size:10.5px; color:var(--text-secondary);">${dash.invoiceCount} facility invoices</div>
            </div>
            <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px;">
              <div style="color:var(--text-secondary); font-size:11px;">Total Collected (GHS)</div>
              <div class="text-mono" style="font-size:15px; font-weight:700; color:#15803D;">GHS ${dash.totalCollected.toFixed(2)}</div>
              <div style="font-size:10.5px; color:var(--text-secondary);">OPD: ${dash.opdCollected.toFixed(2)} · IPD: ${dash.ipdCollected.toFixed(2)}</div>
            </div>
            <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px;">
              <div style="color:var(--text-secondary); font-size:11px;">Outstanding Payments</div>
              <div class="text-mono" style="font-size:15px; font-weight:700; color:#B91C1C;">GHS ${dash.totalOutstanding.toFixed(2)}</div>
              <div style="font-size:10.5px; color:var(--text-secondary);">${dash.outstandingCount} open invoice(s)</div>
            </div>
            <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px;">
              <div style="color:var(--text-secondary); font-size:11px;">Receipts / Failed Attempts</div>
              <div class="text-mono" style="font-size:15px; font-weight:700;">${dash.receiptCount} / ${dash.failedPaymentCount}</div>
              <div style="font-size:10.5px; color:var(--text-secondary);">Synced to Central Receipt History</div>
            </div>
          </div>

          <!-- Separate Department-wise Collections vs Reception Counter Collections -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div style="border:1px solid #DDDDDD; border-radius:6px; overflow:hidden;">
              <div style="background:#F5F5F5; padding:8px 12px; font-weight:700; font-size:12px; border-bottom:1px solid #DDDDDD;">Department-wise Collections (Original Service Dept)</div>
              <table class="table" style="margin-bottom:0; font-size:11.5px;">
                <thead><tr><th>Service Department</th><th>Txns</th><th style="text-align:right;">Collected (GHS)</th></tr></thead>
                <tbody>
                  ${snap.departmentCollections.map(d => `
                    <tr>
                      <td style="font-weight:600;">${escapeActionHtml(d.department)}</td>
                      <td>${d.txnCount}</td>
                      <td class="text-mono" style="text-align:right; font-weight:700;">GHS ${d.totalAmount.toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div style="border:1px solid #DDDDDD; border-radius:6px; overflow:hidden;">
              <div style="background:#F5F5F5; padding:8px 12px; font-weight:700; font-size:12px; border-bottom:1px solid #DDDDDD;">Reception Counter &amp; Cashier Shift Collections</div>
              <table class="table" style="margin-bottom:0; font-size:11.5px;">
                <thead><tr><th>Cashier / Counter / Shift</th><th>Txns (Fail)</th><th style="text-align:right;">Collected</th></tr></thead>
                <tbody>
                  ${snap.cashierShifts.map(s => `
                    <tr>
                      <td>
                        <div style="font-weight:600;">${escapeActionHtml(s.cashier)}</div>
                        <div style="font-size:10.5px; color:var(--text-secondary);">${escapeActionHtml(s.counter)} · <span class="text-mono">${escapeActionHtml(s.shiftId)}</span></div>
                      </td>
                      <td>${s.txnCount} (${s.failedCount})</td>
                      <td class="text-mono" style="text-align:right; font-weight:700;">GHS ${s.totalCollected.toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Central Patient Ledger Preview -->
          <div style="border:1px solid #DDDDDD; border-radius:6px; overflow:hidden;">
            <div style="background:#F5F5F5; padding:8px 12px; font-weight:700; font-size:12px; border-bottom:1px solid #DDDDDD;">Central Patient Ledger &amp; Receipt Handoff (${snap.patientLedger.length} entries)</div>
            <div class="table-responsive" style="max-height:170px; overflow-y:auto;">
              <table class="table" style="margin-bottom:0; font-size:11.5px;">
                <thead><tr><th>Receipt # / Txn Ref</th><th>Patient &amp; Invoice</th><th>Service Dept</th><th>Collecting Counter</th><th style="text-align:right;">Credit (Paid)</th></tr></thead>
                <tbody>
                  ${snap.patientLedger.slice(0, 10).map(l => `
                    <tr>
                      <td class="text-mono"><strong>${escapeActionHtml(l.receiptNumber)}</strong><div style="font-size:10px; color:var(--text-secondary);">${escapeActionHtml(l.paymentReference)}</div></td>
                      <td><strong>${escapeActionHtml(l.patientName)}</strong> <span class="text-mono" style="font-size:10.5px;">(${escapeActionHtml(l.invoiceId)})</span></td>
                      <td>${escapeActionHtml(l.serviceDepartment)}</td>
                      <td style="font-size:11px;">${escapeActionHtml(l.collectingCounter)}</td>
                      <td class="text-mono" style="text-align:right; font-weight:700;">GHS ${parseFloat(l.credit || 0).toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`,
      sizeClass: 'modal-xl'
    });
  }

  function printDischargeBill(admissionId) {
    const store = window.MedoraStore;
    const bill = store.calculateAdmissionBill ? store.calculateAdmissionBill(admissionId) : null;
    if (!bill) return;
    const fac = store.getActiveFacility();

    const slipHtml = `
      <div class="printable-slip" style="max-width:640px;">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div class="slip-title">Consolidated Final Discharge Bill</div>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:12px;">
          <div>
            <div><strong>Patient:</strong> ${escapeActionHtml(bill.patientName)}</div>
            <div><strong>Hospital ID:</strong> ${escapeActionHtml(bill.hospitalPatientId)}</div>
            <div><strong>Medora ID:</strong> ${escapeActionHtml(bill.medoraId || 'Pending / Temporary')}</div>
            <div><strong>Assigned Doctor:</strong> ${escapeActionHtml(bill.assignedDoctor)}</div>
          </div>
          <div style="text-align:right;">
            <div><strong>Invoice #:</strong> ${escapeActionHtml(bill.invoiceId)}</div>
            <div><strong>Admission ID:</strong> ${escapeActionHtml(bill.admissionId)}</div>
            <div><strong>Ward / Bed:</strong> ${escapeActionHtml(bill.ward)} (${escapeActionHtml(bill.bed)})</div>
            <div><strong>Stay:</strong> ${escapeActionHtml(bill.admissionDate)} &rarr; ${escapeActionHtml(bill.dischargeDate)}</div>
          </div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:14px;">
          <thead>
            <tr style="border-bottom:2px solid #222; text-align:left;">
              <th style="padding:6px 4px;">Service / Bed Description</th>
              <th style="padding:6px 4px;">Qty / Days</th>
              <th style="padding:6px 4px;">Unit Price</th>
              <th style="padding:6px 4px; text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${bill.allLineItems.map(i => `
              <tr style="border-bottom:1px solid #DDD;">
                <td style="padding:6px 4px;">${escapeActionHtml(i.description)}</td>
                <td style="padding:6px 4px;">${escapeActionHtml(i.qty)}</td>
                <td style="padding:6px 4px;">GHS ${parseFloat(i.unitPrice).toFixed(2)}</td>
                <td style="padding:6px 4px; text-align:right;">GHS ${parseFloat(i.amount).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="slip-row"><span class="slip-label">Bed Charges:</span><span class="slip-val">GHS ${bill.bedChargesTotal.toFixed(2)}</span></div>
        <div class="slip-row"><span class="slip-label">Consultation Charges:</span><span class="slip-val">GHS ${(bill.consultationChargesTotal || 0).toFixed(2)}</span></div>
        <div class="slip-row"><span class="slip-label">Diagnostic Charges (Lab &amp; Radiology):</span><span class="slip-val">GHS ${(bill.diagnosticChargesTotal || 0).toFixed(2)}</span></div>
        <div class="slip-row"><span class="slip-label">Procedure &amp; Other Charges:</span><span class="slip-val">GHS ${((bill.procedureChargesTotal || 0) + (bill.otherChargesTotal || 0)).toFixed(2)}</span></div>
        <div class="slip-row"><span class="slip-label">Total Invoice Amount:</span><span class="slip-val">GHS ${bill.totalCharges.toFixed(2)}</span></div>
        <div class="slip-row"><span class="slip-label">Previously Recorded Payments:</span><span class="slip-val">GHS ${bill.paymentsRecorded.toFixed(2)}</span></div>
        <div class="slip-total-box"><span>Outstanding Balance (${bill.paymentStatus}):</span><span>GHS ${bill.outstandingBalance.toFixed(2)}</span></div>
        <div class="slip-footer">All service &amp; daily bed rates are administrator-configured (read-only). Issued by St. Jude Medical Center Reception Desk.</div>
      </div>
    `;
    components.printSlip(slipHtml);
  }

  function openAddInpatientServiceModal(admissionId) {
    const store = window.MedoraStore;
    const pricing = store.getFacilityPricingCatalog();
    const services = pricing.inpatientServices || [];

    components.showModal({
      title: `Record Inpatient Service — ${admissionId}`,
      bodyHtml: `
        <form id="add-ipd-srv-form">
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
            Prices are fetched read-only from the Facility Administrator catalog. Only <strong>Completed / Billable</strong> services add charges to the inpatient billing account; <strong>Ordered</strong> and <strong>Cancelled</strong> records remain unbilled until completed.
          </div>
          <div class="form-group">
            <label class="form-label">Select Configured Inpatient Service <span class="required">*</span></label>
            <select class="form-control" id="ipd-srv-code" required>
              ${services.map(s => `<option value="${s.code}" data-price="${s.unitPrice}">${s.category}: ${s.description} — GHS ${s.unitPrice.toFixed(2)}</option>`).join('')}
            </select>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Service Status <span class="required">*</span></label>
              <select class="form-control" id="ipd-srv-status" required>
                <option value="Completed" selected>Completed (Billable)</option>
                <option value="Ordered">Ordered (Not Yet Completed — Unbilled)</option>
                <option value="Cancelled">Cancelled (Excluded from Billing)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Quantity</label>
              <input type="number" class="form-control" id="ipd-srv-qty" value="1" min="1" max="20" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Configured Unit Price (Read-Only)</label>
            <input type="text" class="form-control text-mono" id="ipd-srv-price" value="GHS ${services[0] ? services[0].unitPrice.toFixed(2) : '0.00'}" readonly style="background:#EEEEEE;" />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraActions.openInpatientBillingDetailsModal('${admissionId}')">Back to Account</button>
        <button class="btn btn-primary" id="btn-save-ipd-srv">Record Inpatient Service</button>
      `
    });

    const srvSel = document.getElementById('ipd-srv-code');
    const priceInp = document.getElementById('ipd-srv-price');
    if (srvSel && priceInp) {
      srvSel.onchange = () => {
        const p = parseFloat(srvSel.options[srvSel.selectedIndex].getAttribute('data-price')) || 0;
        priceInp.value = `GHS ${p.toFixed(2)}`;
      };
    }

    document.getElementById('btn-save-ipd-srv').onclick = () => {
      try {
        const srvStatus = document.getElementById('ipd-srv-status').value;
        store.addInpatientServiceCharge(admissionId, srvSel.value, document.getElementById('ipd-srv-qty').value, srvStatus);
        components.showToast(`Inpatient service recorded as ${srvStatus}.`, 'success');
        if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
        openInpatientBillingDetailsModal(admissionId);
      } catch (err) {
        components.showToast(err.message, 'error');
      }
    };
  }

  function openPricingCatalogModal() {
    const store = window.MedoraStore;
    const pricing = store.getFacilityPricingCatalog();

    components.showModal({
      title: 'Administrator Service & Bed Rate Card (Read-Only)',
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; font-size:12px;">
            <strong>Read-Only Reception View:</strong> All rates below are managed centrally by the Facility Administrator in the Admin Portal and cannot be modified in the Reception Portal.
          </div>

          <div>
            <h4 style="font-size:13px; font-weight:700; margin-bottom:6px;">Daily Inpatient Bed Rates</h4>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:12px;">
              ${Object.entries(pricing.bedRates || {}).map(([cat, rate]) => `
                <div style="padding:8px 12px; border:1px solid #DDDDDD; border-radius:4px; display:flex; justify-content:space-between;">
                  <span>${escapeActionHtml(cat)}</span>
                  <strong class="text-mono">GHS ${parseFloat(rate).toFixed(2)} / day</strong>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            <h4 style="font-size:13px; font-weight:700; margin-bottom:6px;">Outpatient Services</h4>
            <div class="table-responsive" style="border:1px solid #DDDDDD; border-radius:4px;">
              <table class="table" style="margin-bottom:0;">
                <thead><tr><th>Code</th><th>Category</th><th>Service Description</th><th style="text-align:right;">Configured Price</th></tr></thead>
                <tbody>
                  ${(pricing.outpatientServices || []).map(s => `
                    <tr>
                      <td class="text-mono" style="font-size:11.5px;">${s.code}</td>
                      <td>${s.category}</td>
                      <td>${s.description}</td>
                      <td class="text-mono" style="text-align:right; font-weight:600;">GHS ${s.unitPrice.toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `,
      footerHtml: `<button class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`,
      sizeClass: 'modal-lg'
    });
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
    const pricing = store.getFacilityPricingCatalog ? store.getFacilityPricingCatalog() : { outpatientServices: [], configuredPaymentMethods: ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer'] };
    const opdServices = pricing.outpatientServices || [];
    const paymentMethods = pricing.configuredPaymentMethods || ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer'];
    const isRegFee = preselectedType && (preselectedType.toLowerCase().includes('reg') || preselectedType === 'registration');

    const bodyHtml = `
      <form id="modal-invoice-form">
        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:#333333;">
          <strong>Outpatient Billing (Admin Read-Only Rates):</strong> Select one or more outpatient services configured by the Facility Administrator. Prices cannot be modified by reception staff.
        </div>

        <div class="form-group">
          <label class="form-label">Select Registered Patient <span class="required">*</span></label>
          <select class="form-control" id="inv-patient-select" required>
            ${patients.map(p => `<option value="${p.id}" data-name="${p.name}" data-mrn="${p.hospitalPatientId || p.mrn}">${p.name} (${p.hospitalPatientId || p.mrn}) ${p.medoraId ? '— ' + p.medoraId : ''}</option>`).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Select Outpatient Services (Configured Admin Pricing — Read-Only) <span class="required">*</span></label>
          <div style="border:1px solid #DDDDDD; border-radius:6px; max-height:210px; overflow-y:auto; padding:8px 12px; background:#FAFAFA; display:flex; flex-direction:column; gap:6px;">
            ${opdServices.map((srv, idx) => {
              const checked = isRegFee ? (srv.code === 'OPD-REG-01') : (idx === 0);
              return `
                <label style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; background:#FFFFFF; border:1px solid #EEEEEE; border-radius:4px; cursor:pointer; font-size:12px;">
                  <span style="display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" class="inv-srv-checkbox" value="${srv.code}" data-price="${srv.unitPrice}" ${checked ? 'checked' : ''} />
                    <span><strong>${srv.category}:</strong> ${srv.description}</span>
                  </span>
                  <span class="text-mono" style="font-weight:700; color:#111111;">GHS ${srv.unitPrice.toFixed(2)}</span>
                </label>
              `;
            }).join('')}
          </div>
          <div class="form-hint">Duplicate selection of the same service is prevented.</div>
        </div>

        <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:12.5px; font-weight:600;">Total Configured Outpatient Charges (Read-Only):</span>
          <span class="text-mono" id="inv-readonly-total" style="font-size:16px; font-weight:700; color:#111111;">GHS 0.00</span>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Configured Payment Method</label>
            <select class="form-control" id="inv-method-select">
              ${paymentMethods.map(m => `<option value="${m}">${m}</option>`).join('')}
            </select>
          </div>

          <div class="form-group" style="display:flex; flex-direction:column; justify-content:center;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; font-weight:600;">
              <input type="checkbox" id="inv-paid-check" />
              <span>Record Full Payment Immediately</span>
            </label>
            <div class="form-hint">Leave unchecked to create an Unpaid invoice for later collection.</div>
          </div>
        </div>
      </form>
    `;

    components.showModal({
      title: 'Create Outpatient Invoice (Admin Read-Only Rates)',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-invoice">
          ${icons.get('check')} Generate Outpatient Invoice
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const totalDisplay = document.getElementById('inv-readonly-total');
    function recalcTotal() {
      const checkedBoxes = Array.from(document.querySelectorAll('.inv-srv-checkbox:checked'));
      const sum = checkedBoxes.reduce((acc, cb) => acc + (parseFloat(cb.getAttribute('data-price')) || 0), 0);
      if (totalDisplay) totalDisplay.textContent = `GHS ${sum.toFixed(2)}`;
      return { codes: checkedBoxes.map(cb => cb.value), sum };
    }

    document.querySelectorAll('.inv-srv-checkbox').forEach(cb => {
      cb.onchange = recalcTotal;
    });
    recalcTotal();

    document.getElementById('btn-submit-invoice').onclick = () => {
      const { codes } = recalcTotal();
      if (!codes.length) {
        components.showToast('Please select at least one outpatient service.', 'error');
        return;
      }
      const pSel = document.getElementById('inv-patient-select');
      const opt = pSel.options[pSel.selectedIndex];
      const paymentMethod = document.getElementById('inv-method-select').value;
      const paidImmediate = document.getElementById('inv-paid-check').checked;

      const newInv = store.generateInvoice({
        billingCategory: 'Outpatient',
        patientId: pSel.value,
        patientName: opt.getAttribute('data-name'),
        mrn: opt.getAttribute('data-mrn'),
        serviceCodes: codes,
        paymentMethod,
        paidImmediate
      });

      components.closeModal();
      components.showToast(`Outpatient Invoice ${newInv.id} generated for GHS ${newInv.totalAmount.toFixed(2)} (${newInv.status}).`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
    };
  }

  function openReceivePaymentModal(invoiceId) {
    const store = window.MedoraStore;
    const inv = store.getState().invoices.find(i => i.id === invoiceId);
    if (!inv) return;
    const pricing = store.getFacilityPricingCatalog ? store.getFacilityPricingCatalog() : { configuredPaymentMethods: ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer'] };
    const methods = pricing.configuredPaymentMethods || ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer'];
    const session = store.getReceptionCashierSession ? store.getReceptionCashierSession() : {
      cashierLabel: 'Sarah Boateng (CSH-2026-004)',
      cashierName: 'Sarah Boateng',
      cashierStaffId: 'CSH-2026-004',
      counter: 'Reception Counter 1 (OPD Front Desk)',
      shiftId: 'SHF-2026-AM-01',
      shiftLabel: 'SHF-2026-AM-01 (Morning Shift)',
      authorizedCashiers: [{ name: 'Sarah Boateng', staffId: 'CSH-2026-004', role: 'Reception Cashier' }],
      paymentCounters: ['Reception Counter 1 (OPD Front Desk)']
    };
    const outstanding = Math.max(0, (parseFloat(inv.totalAmount) || 0) - (parseFloat(inv.paidAmount) || 0));
    const catCode = inv.billingCategory === 'Inpatient' ? 'IPD' : 'OPD';
    const now = new Date();
    const defaultStamp = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const defaultRef = `PAY-2026-${Math.floor(1000 + Math.random() * 8999)}`;

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:6px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div>
              <div style="font-weight:700; font-size:14px;">${escapeActionHtml(inv.patientName)} (<span class="text-mono">${inv.id}</span>) <span class="badge badge-neutral" style="font-size:10px;">${catCode}</span></div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                ${escapeActionHtml(inv.consultationType || inv.billingType)}
                · Dept: <strong>${escapeActionHtml(inv.serviceDepartment || 'General Medicine')}</strong>
                ${inv.admissionId ? ` · Admission: <strong class="text-mono">${escapeActionHtml(inv.admissionId)}</strong>` : ''}
                ${inv.appointmentId ? ` · Appt: <strong class="text-mono">${escapeActionHtml(inv.appointmentId)}</strong>` : ''}
              </div>
            </div>
            <span class="badge ${inv.status === 'Paid' ? 'badge-success' : (inv.status === 'Partially Paid' ? 'badge-warning' : 'badge-critical')}">${inv.status === 'Unpaid' ? 'Pending' : inv.status}</span>
          </div>
          <div style="display:flex; gap:18px; margin-top:10px; font-size:12px; flex-wrap:wrap;">
            <div>Total Payable: <strong class="text-mono">GHS ${(parseFloat(inv.totalAmount) || 0).toFixed(2)}</strong></div>
            <div>Already Paid: <strong class="text-mono">GHS ${(parseFloat(inv.paidAmount) || 0).toFixed(2)}</strong></div>
            <div>Outstanding Amount: <strong class="text-mono" style="color:#B91C1C;">GHS ${outstanding.toFixed(2)}</strong></div>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Configured Payment Method <span class="required">*</span></label>
            <select class="form-control" id="pay-method-select">
              ${methods.map(m => `<option value="${m}">${m}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Payment Amount (GHS) <span class="required">*</span></label>
            <input type="number" class="form-control text-mono" id="pay-amount-input" value="${outstanding.toFixed(2)}" min="0.01" max="${outstanding.toFixed(2)}" step="0.01" required />
            <div class="form-hint">Full or partial payment per authorized hospital billing rules.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Transaction Reference</label>
            <input type="text" class="form-control text-mono" id="pay-ref-input" value="${defaultRef}" placeholder="MoMo / Card / Bank Transaction Ref" />
          </div>

          <div class="form-group">
            <label class="form-label">Payment Date &amp; Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="pay-datetime-input" value="${defaultStamp}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Collecting Cashier</label>
            <select class="form-control" id="pay-cashier-select">
              ${(session.authorizedCashiers || []).map(c => `<option value="${escapeActionHtml(c.name)} (${escapeActionHtml(c.staffId)})" ${c.staffId === session.cashierStaffId ? 'selected' : ''}>${escapeActionHtml(c.name)} (${escapeActionHtml(c.staffId)}) — ${escapeActionHtml(c.role)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Assigned Payment Counter</label>
            <select class="form-control" id="pay-counter-select">
              ${(session.paymentCounters || []).map(ctr => `<option value="${escapeActionHtml(ctr)}" ${ctr === session.counter ? 'selected' : ''}>${escapeActionHtml(ctr)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:6px; padding:8px 12px; font-size:11.5px; color:var(--text-secondary); display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <span><strong>Active Cashier Shift:</strong> <span class="text-mono">${escapeActionHtml(session.shiftLabel || session.shiftId)}</span></span>
          <span>Receipt is generated <strong>only</strong> after confirmed collection; syncs automatically to Central Billing &amp; Doctor Queue.</span>
        </div>
      </div>
    `;

    components.showModal({
      title: `Collect ${catCode} Payment — ${inv.id}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-secondary" id="btn-record-failed-payment" title="Log a declined/failed electronic payment attempt without issuing a receipt">
          Record Failed Attempt
        </button>
        <button class="btn btn-primary" id="btn-confirm-payment">
          ${icons.get('check')} Collect Payment
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    document.getElementById('btn-confirm-payment').onclick = () => {
      const method = document.getElementById('pay-method-select').value;
      const amt = parseFloat(document.getElementById('pay-amount-input').value);
      const refVal = document.getElementById('pay-ref-input') ? document.getElementById('pay-ref-input').value.trim() : '';
      const dtVal = document.getElementById('pay-datetime-input') ? document.getElementById('pay-datetime-input').value.trim() : '';
      const cashierLabel = document.getElementById('pay-cashier-select') ? document.getElementById('pay-cashier-select').value : session.cashierLabel;
      const collectingCounter = document.getElementById('pay-counter-select') ? document.getElementById('pay-counter-select').value : session.counter;

      if (isNaN(amt) || amt <= 0) {
        components.showToast('Please enter a valid payment amount greater than zero.', 'error');
        return;
      }

      if (store.setReceptionCashierSession) {
        const staffIdMatch = cashierLabel.match(/\(([^)]+)\)/);
        store.setReceptionCashierSession({
          cashierStaffId: staffIdMatch ? staffIdMatch[1] : session.cashierStaffId,
          counter: collectingCounter
        });
      }

      const res = store.receivePayment(invoiceId, method, amt, refVal, dtVal, {
        cashierLabel,
        collectingCounter,
        shiftId: session.shiftId
      });
      if (!res.ok) {
        components.showToast(res.error || 'Payment could not be completed.', 'error');
        return;
      }
      components.showToast(`Payment ${res.paymentReference} confirmed (${res.receiptNumber} · GHS ${amt.toFixed(2)} via ${method}). Synced to Central Billing & Doctor Queue.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
      openViewReceiptModal(invoiceId);
    };

    const failBtn = document.getElementById('btn-record-failed-payment');
    if (failBtn) {
      failBtn.onclick = () => {
        const method = document.getElementById('pay-method-select').value;
        const amt = parseFloat(document.getElementById('pay-amount-input').value) || outstanding;
        const refVal = document.getElementById('pay-ref-input') ? document.getElementById('pay-ref-input').value.trim() : '';
        const dtVal = document.getElementById('pay-datetime-input') ? document.getElementById('pay-datetime-input').value.trim() : '';
        const cashierLabel = document.getElementById('pay-cashier-select') ? document.getElementById('pay-cashier-select').value : session.cashierLabel;
        const collectingCounter = document.getElementById('pay-counter-select') ? document.getElementById('pay-counter-select').value : session.counter;

        const failRes = store.recordFailedPayment(invoiceId, method, amt, `${method} authorization declined / timed out`, refVal, dtVal, {
          cashierLabel,
          collectingCounter,
          shiftId: session.shiftId
        });
        if (failRes && failRes.ok) {
          components.closeModal();
          components.showToast(`Failed payment attempt ${failRes.attempt.reference} logged. No receipt generated and balance remains GHS ${outstanding.toFixed(2)}.`, 'warning');
          if (window.MedoraRouter && window.MedoraRouter.refresh) window.MedoraRouter.refresh();
        }
      };
    }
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

  // Deterministic Code 128-B style linear barcode SVG (reused from Laboratory Portal)
  function generateCode128Svg(text) {
    const str = String(text || 'MEDORA');
    const modules = [2, 1, 1, 2, 1, 4];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      const b1 = (code % 3) + 1;
      const s1 = ((code >> 2) % 2) + 1;
      const b2 = ((code >> 3) % 3) + 1;
      const s2 = ((code >> 4) % 2) + 1;
      const b3 = 1 + ((code + i) % 2);
      const s3 = Math.max(1, 11 - (b1 + s1 + b2 + s2 + b3));
      modules.push(b1, s1, b2, s2, b3, s3);
    }
    modules.push(2, 3, 3, 1, 1, 1, 2);
    const quiet = 8;
    const totalUnits = modules.reduce((sum, w) => sum + w, 0) + quiet * 2;
    let x = quiet;
    let rects = '';
    for (let i = 0; i < modules.length; i++) {
      const w = modules[i];
      if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="42" fill="#171717"/>`;
      x += w;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalUnits} 42" width="100%" height="42" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barcode ${escapeActionHtml(str)}">${rects}</svg>`;
  }

  function formatDobSlash(rawDob) {
    if (!rawDob) return null;
    const s = String(rawDob).trim();
    if (!s || ['unknown', 'n/a', 'na', 'null', 'undefined', 'pending'].includes(s.toLowerCase())) return null;
    const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T12:00:00Z') : new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getUTCFullYear()}`;
  }

  // --- PRINTABLE PATIENT STICKER GENERATOR (Lab Portal Sample Sticker visual reference) ---
  function printPatientSticker(patientId, apptId = null) {
    const store = window.MedoraStore;
    const patient = store.getState().patients.find(p => p.id === patientId);
    if (!patient) {
      components.showToast('Patient record not found for sticker.', 'error');
      return;
    }
    const appt = apptId ? store.getState().appointments.find(a => a.id === apptId) : null;
    const fac = store.getActiveFacility();

    const rawName = String(patient.name || '').trim();
    const rawPatId = String(patient.hospitalPatientId || patient.id || '').trim();
    const rawMrn = String(patient.mrn || '').trim();
    const dobSlash = formatDobSlash(patient.dob);

    const missingFields = [];
    if (!rawName) missingFields.push('Patient Full Name');
    if (!dobSlash) missingFields.push('Date of Birth (DD/MM/YYYY)');
    if (!rawPatId && !rawMrn) missingFields.push('Patient ID / MRN');
    const isBlocked = missingFields.length > 0;

    const hospitalName = escapeActionHtml(((fac && fac.name) || 'MEDORA HOSPITAL').toUpperCase());
    const patName = escapeActionHtml(rawName || 'Not Available');
    const patId = escapeActionHtml(rawPatId || '—');
    const mrn = escapeActionHtml(rawMrn || '—');
    const ageGender = escapeActionHtml(`${patient.age != null && patient.age !== '' ? patient.age : '—'} / ${patient.gender || '—'}`);

    const apptType = appt ? escapeActionHtml(appt.appointmentCategory || appt.type || 'Appointment') : 'Registration Only';
    const deptName = appt ? escapeActionHtml(appt.department || 'Not Assigned') : 'Not Assigned';
    const doctorName = appt && appt.doctorName ? escapeActionHtml(appt.doctorName) : 'Not Assigned';
    const serviceDesc = appt ? escapeActionHtml(appt.serviceName || appt.type || 'Outpatient Visit') : 'New Patient Registration';
    const dateTime = appt ? escapeActionHtml(`${appt.date || ''} ${appt.time || ''}`.trim()) : '';
    const refId = appt ? String(appt.id || '') : (rawMrn || rawPatId || 'UNASSIGNED');
    const barcodeSvg = generateCode128Svg(refId);

    const buildStickerCard = () => `
      <div class="medora-patient-sticker" style="width:100%; max-width:70mm; min-height:40mm; background:#FFFFFF; border:1px dashed #6B7280; padding:3mm 3.5mm; font-family:Inter, Arial, sans-serif; color:#111111; box-sizing:border-box; margin:0 auto;">
        <div style="font-size:10px; font-weight:800; letter-spacing:0.03em; border-bottom:1.2px solid #111111; padding-bottom:1.5mm; margin-bottom:1.8mm; text-transform:uppercase;">
          ${hospitalName}
        </div>
        <div style="font-size:8.5px; line-height:1.38;">
          <div><strong>Patient:</strong> ${patName}</div>
          <div><strong>DOB:</strong> ${dobSlash ? escapeActionHtml(dobSlash) : '<span style="color:#B91C1C;font-weight:700;">DOB Not Available</span>'}</div>
          <div><strong>Age/Gender:</strong> ${ageGender} &nbsp; <strong>ID/MRN:</strong> ${patId}${rawMrn && rawMrn !== rawPatId ? ' / ' + mrn : ''}</div>
          <div><strong>Type:</strong> ${apptType} &nbsp; <strong>Dept:</strong> ${deptName}</div>
          <div><strong>Doctor:</strong> ${doctorName}</div>
          <div><strong>Service:</strong> ${serviceDesc}</div>
          ${dateTime ? `<div><strong>Date &amp; Time:</strong> ${dateTime}</div>` : ''}
          <div><strong>${appt ? 'Appointment ID' : 'MRN Ref'}:</strong> <span style="font-family:monospace;">${escapeActionHtml(refId)}</span></div>
        </div>
        <div style="margin-top:2mm; text-align:center;">
          ${barcodeSvg}
          <div style="font-family:monospace; font-size:7.5px; font-weight:600; letter-spacing:0.04em; margin-top:0.6mm;">${escapeActionHtml(refId)}</div>
        </div>
      </div>
    `;

    const bodyHtml = `
      <div>
        ${isBlocked ? `
          <div style="background:#FEF2F2; border:1px solid #FECACA; color:#991B1B; border-radius:6px; padding:10px 12px; font-size:12px; margin-bottom:12px; line-height:1.45;">
            <strong>Verification Required:</strong> Missing ${escapeActionHtml(missingFields.join(', '))}.
            Please update the patient's registration record before printing or saving this sticker.
          </div>
        ` : ''}
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
          <label for="rec-sticker-size" style="font-size:12px; font-weight:600; color:#374151;">Label Size:</label>
          <select id="rec-sticker-size" class="form-control" style="width:190px; height:34px; font-size:12px;">
            <option value="70x40" selected>70 × 40 mm (Standard)</option>
            <option value="50x30">50 × 30 mm (Compact)</option>
            <option value="80x50">80 × 50 mm (Wide)</option>
          </select>
          <input type="text" id="rec-reprint-reason" class="form-control" placeholder="Reprint reason (optional)" style="flex:1; min-width:160px; height:34px; font-size:12px;" />
        </div>
        <div style="background:#F8F9FA; border:1px solid #E5E7EB; border-radius:8px; padding:18px; display:flex; align-items:center; justify-content:center;">
          ${buildStickerCard()}
        </div>
        <div style="font-size:11px; color:#6B7280; margin-top:10px;">
          Machine-readable Code 128-B barcode (${appt ? 'Appointment ID' : 'MRN'}). No clinical diagnoses or lab specimen fields included.
        </div>
      </div>
    `;

    const footerHtml = `
      <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      <button type="button" class="btn btn-primary" id="btn-rec-print-sticker" ${isBlocked ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
        ${icons.get('printer')} Print / Save Sticker PDF
      </button>
    `;

    components.showModal({
      title: `Patient Sticker Generator — ${escapeActionHtml(refId)}`,
      bodyHtml,
      footerHtml,
      sizeClass: 'modal-md'
    });

    const sizeSel = document.getElementById('rec-sticker-size');
    const previewCard = document.querySelector('#app-modal-overlay .medora-patient-sticker');
    if (sizeSel && previewCard) {
      sizeSel.onchange = () => {
        const [w, h] = sizeSel.value.split('x');
        previewCard.style.maxWidth = w + 'mm';
        previewCard.style.minHeight = h + 'mm';
      };
    }

    const printBtn = document.getElementById('btn-rec-print-sticker');
    if (printBtn && !isBlocked) {
      printBtn.onclick = () => {
        const [w, h] = (sizeSel ? sizeSel.value : '70x40').split('x');
        const printWindow = window.open('', '_blank', 'width=460,height=360');
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
              <title>Patient Sticker — ${escapeActionHtml(refId)}</title>
              <style>
                @page { size: ${w}mm ${h}mm; margin: 0; }
                html, body { margin: 0; padding: 0; background: #FFFFFF; color: #111111; }
                .medora-patient-sticker { width: ${w}mm !important; max-width: ${w}mm !important; min-height: ${h}mm !important; border: 1px dashed #6B7280; box-sizing: border-box; }
                @media print { .medora-patient-sticker { border: none; } }
              </style>
            </head>
            <body>
              ${buildStickerCard()}
              <script>window.onload = function() { window.print(); };</script>
            </body>
            </html>
          `);
          printWindow.document.close();
        } else {
          components.showToast('Pop-up blocked. Allow pop-ups to print or save sticker PDF.', 'warning');
        }
      };
    }
  }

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
    if (!inv || (parseFloat(inv.paidAmount) || 0) <= 0) {
      components.showToast('Cannot print receipt: no confirmed payment recorded for this invoice.', 'warning');
      return;
    }
    const fac = store.getActiveFacility();
    const latest = Array.isArray(inv.paymentHistory) && inv.paymentHistory[0] ? inv.paymentHistory[0] : null;
    const receiptNo = (latest && latest.receiptNumber) || inv.receiptNumber || `REC-${inv.id.replace('INV-', '')}`;
    const txnRef = (latest && latest.reference) || inv.paymentReference || 'PAY-RECORDED';
    const cashier = (latest && latest.recordedBy) || inv.cashier || inv.recordedBy || 'Sarah Boateng (CSH-2026-004)';
    const counter = (latest && latest.collectingCounter) || inv.collectingCounter || 'Reception Counter 1 (OPD Front Desk)';
    const shiftId = (latest && latest.shiftId) || inv.shiftId || 'SHF-2026-AM-01';
    const payDate = (latest && latest.date) || inv.paymentDate || inv.date;

    const slipHtml = `
      <div class="printable-slip">
        <div class="slip-header">
          <div class="slip-hospital-name">${fac.name.toUpperCase()}</div>
          <div style="font-size:11px; color:#777777;">Patient Financial Accounts • ${escapeActionHtml(counter)}</div>
          <div class="slip-title">Official Payment Receipt</div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:12px;">
          <div><strong>Receipt #:</strong> ${escapeActionHtml(receiptNo)}</div>
          <div><strong>Date:</strong> ${escapeActionHtml(payDate)}</div>
        </div>

        <div class="slip-row">
          <span class="slip-label">Invoice / Transaction Ref:</span>
          <span class="slip-val text-mono">${escapeActionHtml(inv.id)} / ${escapeActionHtml(txnRef)}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Patient Name:</span>
          <span class="slip-val">${escapeActionHtml(inv.patientName)}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Patient ID / MRN:</span>
          <span class="slip-val text-mono">${escapeActionHtml(inv.patientId)} / ${escapeActionHtml(inv.mrn)}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Service Department:</span>
          <span class="slip-val">${escapeActionHtml(inv.serviceDepartment || 'General Medicine')}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Billing Type / Service:</span>
          <span class="slip-val">${escapeActionHtml(inv.billingType)}</span>
        </div>
        <div class="slip-row">
          <span class="slip-label">Payment Method:</span>
          <span class="slip-val">${escapeActionHtml(inv.paymentMethod)}</span>
        </div>

        <div class="slip-total-box">
          <span>Amount Paid:</span>
          <span>GHS ${(parseFloat(inv.paidAmount) || 0).toFixed(2)}</span>
        </div>

        <div style="font-size:11.5px; color:#777777; margin-top:8px; display:flex; justify-content:space-between;">
          <span>Remaining Balance:</span>
          <span>GHS ${(parseFloat(inv.outstandingAmount) || 0).toFixed(2)}</span>
        </div>

        <div class="slip-footer">
          Cashier: ${escapeActionHtml(cashier)} • Counter: ${escapeActionHtml(counter)} • Shift: ${escapeActionHtml(shiftId)} • Reprint does not duplicate payment.
        </div>
      </div>
    `;

    store.addAuditLog('Billing & Payments', 'Print Receipt (Read-Only)', `${receiptNo} (${inv.id})`, 'No duplicate payment created');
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
    const rawPrio = qItem.priority || 'Normal';
    const currentPrio = rawPrio === 'Routine' ? 'Normal' : (rawPrio === 'Urgent' ? 'Priority' : rawPrio);

    const bodyHtml = `
      <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:#333333;">
        <strong>Administrative Scope Notice:</strong> Queue priority updates follow hospital administrative policy only. Reception staff are NOT permitted to perform clinical triage or assign clinical severity independently of authorized clinical staff.
      </div>
      <div class="form-group">
        <label class="form-label">Administrative Queue Priority for Token <strong>${token}</strong> (${qItem.patientName || 'Patient'})</label>
        <select class="form-control" id="select-new-priority">
          <option value="Normal" ${currentPrio === 'Normal' ? 'selected' : ''}>Normal (Standard Queue Order)</option>
          <option value="Priority" ${currentPrio === 'Priority' ? 'selected' : ''}>Priority (Accelerated Administrative Queue)</option>
          <option value="Emergency" ${currentPrio === 'Emergency' ? 'selected' : ''}>Emergency (Immediate Administrative Flag)</option>
        </select>
      </div>
      <div class="form-group" style="margin-top:10px;">
        <label class="form-label">Reason for Priority Change <span class="required">*</span></label>
        <input type="text" class="form-control" id="input-priority-reason" value="${qItem.priorityReason || ''}" placeholder="e.g. Elderly patient, nurse-directed priority, emergency intake..." required />
      </div>
    `;

    components.showModal({
      title: `Assign Administrative Queue Priority — ${token}`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-priority">Update Priority</button>
      `
    });

    document.getElementById('btn-save-priority').onclick = () => {
      const newPrio = document.getElementById('select-new-priority').value;
      const reason = document.getElementById('input-priority-reason').value.trim();
      if (!reason) {
        components.showToast('Please enter a reason for the priority change.', 'error');
        return;
      }
      store.updateQueuePriority(token, newPrio, reason);
      components.closeModal();
      components.showToast(`Token ${token} priority updated to ${newPrio}.`, 'success');
      if (window.MedoraRouter && window.MedoraRouter.refresh) {
        window.MedoraRouter.refresh();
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
    const res = window.MedoraStore.updateQueueStatus(token, status);
    if (res && res.blocked) {
      window.MedoraComponents.showToast(res.error, 'warning');
      return;
    }
    window.MedoraComponents.showToast(`Token ${token} updated to ${status}.`, 'success');
    if (window.MedoraRouter && window.MedoraRouter.refresh) {
      window.MedoraRouter.refresh();
    }
  }

  function openTransferQueueModal(token) {
    const store = window.MedoraStore;
    const qItem = store.getState().queue.find(q => q.token === token);
    if (!qItem) return;
    if (!['Waiting', 'Called'].includes(qItem.status)) {
      components.showToast(`Cannot transfer token ${token} because its status is ${qItem.status}.`, 'warning');
      return;
    }

    const doctors = store.getFacilityDoctors().filter(d => d.id !== qItem.doctorId);

    const bodyHtml = `
      <form id="transfer-queue-form">
        <div style="background:#F5F5F5; padding:12px 14px; border-radius:6px; border:1px solid #DDDDDD; margin-bottom:14px;">
          <div style="font-weight:700; font-size:13px; color:#111111;">
            Transfer Token ${token} — ${escapeActionHtml(qItem.patientName)}
          </div>
          <div style="font-size:12px; color:#555555; margin-top:4px;">
            Current Doctor: <strong>${escapeActionHtml(qItem.doctorName)}</strong> · Current Department: <strong>${escapeActionHtml(qItem.department)}</strong>
          </div>
          <div style="font-size:11px; color:var(--text-secondary); margin-top:3px;">
            Original visit and queue history will be preserved. No duplicate visit or active queue entry will be created.
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">New Available Doctor (St. Jude Medical Center) <span class="required">*</span></label>
            <select class="form-control" id="transfer-queue-doctor" required>
              ${doctors.map(d => `
                <option value="${d.id}" data-dept="${d.department}">${d.name} (${d.department} — ${d.status})</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Destination Department</label>
            <input type="text" class="form-control" id="transfer-queue-dept" value="${doctors[0] ? doctors[0].department : qItem.department}" readonly style="background:#F5F5F5;" />
          </div>

          <div class="form-group">
            <label class="form-label">Transfer Reason <span class="required">*</span></label>
            <select class="form-control" id="transfer-queue-reason" required>
              <option value="Doctor Unavailable / Delayed">Doctor Unavailable / Delayed</option>
              <option value="Specialty Consultation Reassignment">Specialty Consultation Reassignment</option>
              <option value="Queue Load Balancing">Queue Load Balancing</option>
              <option value="Patient Request">Patient Request</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Queue Priority</label>
            <select class="form-control" id="transfer-queue-priority">
              <option value="Normal" ${qItem.priority === 'Normal' || qItem.priority === 'Routine' ? 'selected' : ''}>Normal</option>
              <option value="Priority" ${qItem.priority === 'Priority' || qItem.priority === 'Urgent' ? 'selected' : ''}>Priority</option>
              <option value="Emergency" ${qItem.priority === 'Emergency' ? 'selected' : ''}>Emergency</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-top:8px;">
          <label class="form-label">Additional Note (Optional)</label>
          <input type="text" class="form-control" id="transfer-queue-note" placeholder="Optional handover note for destination doctor queue" />
        </div>
      </form>
    `;

    components.showModal({
      title: 'Transfer Patient to Another Doctor',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-transfer-queue">
          ${icons.get('check')} Confirm Doctor Transfer
        </button>
      `,
      sizeClass: 'modal-lg'
    });

    const docSel = document.getElementById('transfer-queue-doctor');
    const deptInp = document.getElementById('transfer-queue-dept');
    if (docSel && deptInp) {
      docSel.onchange = () => {
        const opt = docSel.options[docSel.selectedIndex];
        if (opt) deptInp.value = opt.getAttribute('data-dept') || '';
      };
    }

    document.getElementById('btn-confirm-transfer-queue').onclick = () => {
      const docId = docSel.value;
      const dept = deptInp.value;
      const priority = document.getElementById('transfer-queue-priority').value;
      const reason = document.getElementById('transfer-queue-reason').value;
      const note = document.getElementById('transfer-queue-note').value.trim();

      const fullReason = note ? `${reason} — ${note}` : reason;
      const res = store.transferQueue(token, dept, docId, fullReason, priority);
      if (res && !res.ok) {
        components.showToast(res.error || 'Transfer failed.', 'error');
        return;
      }
      components.closeModal();
      components.showToast(`Token ${token} transferred to ${res.item.doctorName} (${dept}). Source & destination queues updated.`, 'success');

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
    const activeInpatient = (store.getFacilityAdmissions ? store.getFacilityAdmissions() : []).find(a => a.patientId === appt.patientId && a.status !== 'Discharged');
    const hasConsentRestrictions = (patient.consentRestrictions && patient.consentRestrictions.length > 0) || (patient.consentStatus === 'Restricted');

    const bodyHtml = `
      <div>
        <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px; margin-bottom:14px;">
          <div style="font-size:15px; font-weight:700;">${appt.patientName}</div>
          <div class="text-mono" style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Appointment Ref: ${appt.id} • ${appt.department} • Consulting Doctor: ${appt.doctorName}
          </div>
          ${activeInpatient ? `
            <div style="margin-top:10px; padding:8px 12px; background:#FEF3C7; border:1px solid #FCD34D; border-radius:4px; font-size:11.5px; color:#92400E;">
              <strong>Outpatient Check-out Only:</strong> This patient also has an active inpatient admission (<span class="text-mono">${activeInpatient.id}</span> · ${activeInpatient.ward} / ${activeInpatient.bed}). Checking out this outpatient visit will <strong>NOT</strong> discharge the inpatient admission.
            </div>
          ` : ''}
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
          <div style="margin-bottom:6px;"><strong>National ID / Ghana Card:</strong> <span class="text-mono" style="font-weight:700; color:var(--heading-color);">${patient.ghanaCardId || 'GHA-718294012-3'}</span></div>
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
    openGenerateTokenModal,
    handleCallNextPatient,
    callSpecificPatient,
    openCreateAdmissionModal,
    openProcessAdmissionRequestModal,
    openTransferBedModal,
    openProcessTransferRequestModal,
    openViewDischargeSummaryModal,
    openProcessDischargeModal,
    openCompleteDischargeConfirmModal,
    coordinateDischargeAction,
    openAdministrativeDischargeModal,
    updateBedStatusAction,
    openFinalDischargeBillModal,
    openInpatientBillingDetailsModal,
    updateInpatientServiceStatusAction,
    openGenerateConsultationBillModal,
    openViewBillModal,
    openViewReceiptModal,
    downloadReceiptAction,
    openCentralBillingHandoffModal,
    printDischargeBill,
    openAddInpatientServiceModal,
    openPricingCatalogModal,
    openEmergencyRegistrationModal,
    openRegisterExistingMedoraModal,
    openUpdateTemporaryPatientModal,
    openLinkTemporaryToMedoraModal,
    openReceiveReferralModal,
    openGenerateInvoiceModal,
    openReceivePaymentModal,
    openCareProgramPaymentModal,
    openPackagePaymentModal,
    openSubscriptionPaymentModal,
    printRegistrationSlip,
    printPatientSticker,
    openRegistrationSuccessModal,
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
