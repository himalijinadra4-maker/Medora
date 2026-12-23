/**
 * MEDORA BILLING PORTAL — REAL BROWSER EXPORT ENGINE
 * Generates valid CSV, Excel (SpreadsheetML .xls), and valid PDF 1.4 documents from filtered data.
 */

window.MedoraExport = (function() {
  'use strict';

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 250);
  }

  function exportCSV(filename, headers, rows) {
    const escapeCsv = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      if (/[",\n\r]/.test(str)) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };
    const lines = [headers.map(escapeCsv).join(',')];
    rows.forEach(r => lines.push(r.map(escapeCsv).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.csv') ? filename : filename + '.csv');
  }

  function exportExcel(filename, sheetName, headers, rows) {
    const escXml = (v) => String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const headerCells = headers.map(h => `<Cell ss:StyleID="hdr"><Data ss:Type="String">${escXml(h)}</Data></Cell>`).join('');
    const dataRows = rows.map(r => {
      const cells = r.map(val => {
        const isNum = typeof val === 'number' && !Number.isNaN(val);
        return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escXml(val)}</Data></Cell>`;
      }).join('');
      return `<Row>${cells}</Row>`;
    }).join('');

    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="hdr"><Font ss:Bold="1"/><Interior ss:Color="#E1F0EA" ss:Pattern="Solid"/></Style>
 </Styles>
 <Worksheet ss:Name="${escXml((sheetName || 'Report').slice(0, 31))}">
  <Table>
   <Row>${headerCells}</Row>
   ${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.xls') ? filename : filename + '.xls');
  }

  // Minimal valid PDF 1.4 generator (Helvetica text lines, paginated)
  function exportPDF(filename, title, subtitle, headers, rows) {
    const escPdf = (s) => String(s === null || s === undefined ? '' : s)
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

    const colWidths = headers.map((h, idx) => {
      let max = String(h).length;
      rows.forEach(r => {
        const len = String(r[idx] === undefined || r[idx] === null ? '' : r[idx]).length;
        if (len > max) max = len;
      });
      return Math.min(26, Math.max(8, max + 2));
    });

    const formatLine = (arr) => arr.map((v, i) => {
      const s = String(v === undefined || v === null ? '' : v).slice(0, colWidths[i] - 1);
      return s.padEnd(colWidths[i], ' ');
    }).join(' ');

    const lines = [
      `MEDORA BILLING PORTAL — ${title}`,
      subtitle || `Generated: ${new Date().toLocaleString()}`,
      '-'.repeat(92),
      formatLine(headers),
      '-'.repeat(92),
      ...rows.map(r => formatLine(r))
    ];

    const linesPerPage = 48;
    const pages = [];
    for (let i = 0; i < lines.length; i += linesPerPage) {
      pages.push(lines.slice(i, i + linesPerPage));
    }
    if (pages.length === 0) pages.push(['No records.']);

    const objects = [];
    const addObj = (body) => { objects.push(body); return objects.length; };

    const fontId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>');
    const pageIds = [];
    const pagesIdPlaceholder = objects.length + 1 + pages.length * 2;

    pages.forEach(pageLines => {
      let stream = 'BT\n/F1 8 Tf\n40 760 Td\n13 TL\n';
      pageLines.forEach((ln, idx) => {
        stream += idx === 0 ? `(${escPdf(ln)}) Tj\n` : `T* (${escPdf(ln)}) Tj\n`;
      });
      stream += 'ET';
      const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(`<< /Type /Page /Parent ${pagesIdPlaceholder} 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`);
      pageIds.push(pageId);
    });

    const kidsStr = pageIds.map(id => `${id} 0 R`).join(' ');
    const pagesId = addObj(`<< /Type /Pages /Kids [${kidsStr}] /Count ${pageIds.length} >>`);
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((obj, idx) => {
      offsets.push(pdf.length);
      pdf += `${idx + 1} 0 obj\n${obj}\nendobj\n`;
    });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const blob = new Blob([pdf], { type: 'application/pdf' });
    triggerDownload(blob, filename.endsWith('.pdf') ? filename : filename + '.pdf');
  }

  return { exportCSV, exportExcel, exportPDF };
})();
