/**
 * PDF-EXPORT.JS — Zero-Dependency Client-Side PDF 1.4 Generator (LAB-P1-012)
 * Generates valid binary .pdf files directly without opening browser print dialog.
 */
const PdfExport = {
  _escPdf(str) {
    return String(str == null ? "" : str)
      .replace(/[^\x20-\x7E]/g, (ch) => {
        if (ch === "\u2013" || ch === "\u2014") return "-";
        if (ch === "\u2022") return "*";
        if (ch === "\u2191") return "^";
        if (ch === "\u2193") return "v";
        if (ch === "\u2192") return "->";
        if (ch === "\u00B0") return "deg";
        return " ";
      })
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  },

  _wrapText(str, maxChars) {
    const s = String(str == null ? "" : str).trim();
    if (!s) return [""];
    const words = s.split(/\s+/);
    const lines = [];
    let cur = "";
    words.forEach((w) => {
      if (!cur) {
        cur = w;
      } else if ((cur + " " + w).length <= maxChars) {
        cur += " " + w;
      } else {
        lines.push(cur);
        cur = w;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  },

  buildPdfString(docSpec) {
    const pageW = 612;
    const pageH = 792;
    const margin = 42;
    const maxW = pageW - margin * 2;
    const pages = [];
    let ops = [];
    let y = pageH - margin;

    const newPage = () => {
      if (ops.length) pages.push(ops.join("\n"));
      ops = [];
      y = pageH - margin;
    };

    const ensureSpace = (needed) => {
      if (y - needed < margin + 24) {
        newPage();
      }
    };

    const drawText = (x, yy, text, size = 10, bold = false, rgb = "0.09 0.09 0.09") => {
      ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${this._escPdf(text)}) Tj ET`);
    };

    const drawLine = (x1, y1, x2, y2, width = 0.6, rgb = "0.82 0.84 0.86") => {
      ops.push(`${rgb} RG ${width} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
    };

    const fillRect = (x, yy, w, h, rgb = "0.95 0.96 0.97") => {
      ops.push(`${rgb} rg ${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    };

    // Header Banner
    fillRect(margin, y - 38, maxW, 40, "0.09 0.09 0.09");
    drawText(margin + 12, y - 16, docSpec.facilityName || "Medora Clinical Laboratory", 12, true, "1 1 1");
    drawText(margin + 12, y - 30, docSpec.subtitle || "Clinical Laboratory Report", 9, false, "0.85 0.85 0.85");
    y -= 52;

    // Metadata Key-Value Rows
    if (Array.isArray(docSpec.metaPairs) && docSpec.metaPairs.length) {
      docSpec.metaPairs.forEach((pair) => {
        ensureSpace(16);
        drawText(margin, y, `${pair[0]}:`, 9, true, "0.35 0.35 0.35");
        drawText(margin + 135, y, String(pair[1] || "—"), 9, false, "0.1 0.1 0.1");
        y -= 14;
      });
      y -= 4;
      drawLine(margin, y, pageW - margin, y, 0.8, "0.75 0.77 0.80");
      y -= 14;
    }

    // Sections (Tables or Text Blocks)
    (docSpec.sections || []).forEach((sec) => {
      ensureSpace(34);
      if (sec.heading) {
        drawText(margin, y, sec.heading, 11, true, "0.07 0.07 0.07");
        y -= 14;
      }

      if (sec.meta && sec.meta.length) {
        sec.meta.forEach((m) => {
          ensureSpace(13);
          drawText(margin, y, m, 8.5, false, "0.3 0.3 0.3");
          y -= 12;
        });
        y -= 4;
      }

      if (sec.columns && sec.rows) {
        const cols = sec.columns;
        const totalRatio = cols.reduce((acc, c) => acc + (c.w || 1), 0);
        const colWidths = cols.map((c) => ((c.w || 1) / totalRatio) * maxW);

        // Table Header
        ensureSpace(22);
        fillRect(margin, y - 14, maxW, 17, "0.94 0.95 0.96");
        let cx = margin + 4;
        cols.forEach((c, idx) => {
          drawText(cx, y - 9, c.label, 8, true, "0.25 0.25 0.25");
          cx += colWidths[idx];
        });
        y -= 18;

        // Table Rows
        sec.rows.forEach((row) => {
          const wrappedCells = cols.map((c, idx) => {
            const maxChars = Math.max(8, Math.floor((colWidths[idx] - 8) / 4.8));
            return this._wrapText(row[idx] || "—", maxChars);
          });
          const maxLines = Math.max(1, ...wrappedCells.map((arr) => arr.length));
          const rowH = maxLines * 11 + 6;
          ensureSpace(rowH + 4);

          if (row._critical) {
            fillRect(margin, y - rowH + 3, maxW, rowH, "1.0 0.96 0.96");
          }
          let rx = margin + 4;
          wrappedCells.forEach((lines, idx) => {
            lines.forEach((ln, li) => {
              const color = row._critical && idx === cols.length - 1 ? "0.75 0.1 0.1" : "0.1 0.1 0.1";
              drawText(rx, y - 9 - li * 11, ln, 8.2, idx === 0, color);
            });
            rx += colWidths[idx];
          });
          y -= rowH;
          drawLine(margin, y + 3, pageW - margin, y + 3, 0.4, "0.90 0.91 0.92");
        });
        y -= 10;
      }

      if (sec.notes && sec.notes.length) {
        sec.notes.forEach((n) => {
          const lines = this._wrapText(n, 92);
          lines.forEach((ln) => {
            ensureSpace(13);
            drawText(margin, y, ln, 8.5, false, "0.22 0.22 0.22");
            y -= 12;
          });
        });
        y -= 6;
      }
    });

    // Footer Signature / Timestamp
    if (docSpec.footerLines && docSpec.footerLines.length) {
      ensureSpace(docSpec.footerLines.length * 13 + 18);
      drawLine(margin, y, pageW - margin, y, 0.8, "0.75 0.77 0.80");
      y -= 14;
      docSpec.footerLines.forEach((fl, idx) => {
        drawText(margin, y, fl, 8.5, idx === 0, "0.2 0.2 0.2");
        y -= 12;
      });
    }

    if (ops.length) pages.push(ops.join("\n"));

    // Assemble PDF objects
    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj("");
    const pagesId = addObj("");
    const fontRegId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

    const pageIds = [];
    pages.forEach((streamText) => {
      const contentId = addObj(`<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    });

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((objBody, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${objBody}\nendobj\n`;
    });
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    return pdf;
  },

  downloadPdf(docSpec, filename) {
    const pdfStr = this.buildPdfString(docSpec);
    const bytes = new Uint8Array(pdfStr.length);
    for (let i = 0; i < pdfStr.length; i++) {
      bytes[i] = pdfStr.charCodeAt(i) & 0xff;
    }
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    return bytes.length;
  }
};

window.PdfExport = PdfExport;
