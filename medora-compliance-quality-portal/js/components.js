/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — REUSABLE UI COMPONENTS
 */
window.MedoraComponents = (function() {
  'use strict';

  function getIcon(name) {
    return window.MedoraIcons ? window.MedoraIcons.get(name) : '';
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderBadge(status) {
    const s = String(status || '').toLowerCase();
    let cls = 'badge-neutral';
    if (s.includes('critical') || s.includes('overdue') || s.includes('dismissed') || s.includes('missing') || s.includes('flagged') || s.includes('high')) {
      cls = s.includes('high') ? 'badge-warning' : 'badge-critical';
    } else if (s.includes('resolved') || s.includes('closed') || s.includes('verified') || s.includes('acknowledged') || s.includes('published') || s.includes('accredited') || s.includes('authorized') || s.includes('fulfilled') || s.includes('compliant') || s.includes('submitted') || s.includes('success')) {
      cls = 'badge-success';
    } else if (s.includes('pending') || s.includes('awaiting') || s.includes('due') || s.includes('medium') || s.includes('under review') || s.includes('in progress')) {
      cls = 'badge-warning';
    } else if (s.includes('new') || s.includes('open') || s.includes('assigned') || s.includes('generated') || s.includes('ready') || s.includes('under investigation')) {
      cls = 'badge-info';
    }
    return `<span class="badge ${cls}">${esc(status)}</span>`;
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('medora-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'medora-toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span>${esc(message)}</span>`;
    container.appendChild(t);
    setTimeout(() => { t.remove(); }, 3800);
  }

  function showModal({ title, bodyHtml, footerHtml = '', size = 'md', onOpen = null }) {
    closeModal();
    const backdrop = document.createElement('div');
    backdrop.id = 'medora-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    const sizeCls = size === 'lg' ? 'modal-lg' : size === 'sm' ? 'modal-sm' : '';
    backdrop.innerHTML = `
      <div class="modal-dialog ${sizeCls}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title">${esc(title)}</div>
          <button type="button" class="modal-close-btn" id="medora-modal-close" aria-label="Close">
            ${getIcon('close')}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#medora-modal-close').onclick = closeModal;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    if (typeof onOpen === 'function') onOpen(backdrop);
    return backdrop;
  }

  function closeModal() {
    const existing = document.getElementById('medora-modal-backdrop');
    if (existing) existing.remove();
  }

  function renderEmptyState(title, subtitle = 'Try adjusting your search or filter criteria.') {
    return `
      <div class="empty-state">
        <div class="empty-state-title">${esc(title)}</div>
        <div class="text-sub">${esc(subtitle)}</div>
      </div>
    `;
  }

  // Reusable Searchable Dropdown
  function mountSearchableSelect(containerEl, { options, value, placeholder = 'Select...', onChange }) {
    if (!containerEl) return;
    let isOpen = false;
    let query = '';
    const selectedOpt = options.find(o => o.value === value);

    function draw() {
      const currentOpt = options.find(o => o.value === value);
      const filtered = options.filter(o => o.label.toLowerCase().includes(query.toLowerCase()));
      containerEl.innerHTML = `
        <div class="searchable-select">
          <button type="button" class="searchable-select-trigger">
            <span style="overflow:hidden; text-overflow:ellipsis;">${esc(currentOpt ? currentOpt.label : placeholder)}</span>
            <span style="display:flex; color:var(--text-muted);">${getIcon('chevronDown')}</span>
          </button>
          ${isOpen ? `
            <div class="searchable-select-menu">
              <input type="text" class="searchable-select-input" placeholder="Search..." value="${esc(query)}" />
              <div class="searchable-select-list">
                ${filtered.length ? filtered.map(o => `
                  <div class="searchable-select-option ${o.value === value ? 'selected' : ''}" data-val="${esc(o.value)}">
                    ${esc(o.label)}
                  </div>
                `).join('') : '<div style="padding:8px; font-size:12px; color:var(--text-muted);">No matches</div>'}
              </div>
            </div>
          ` : ''}
        </div>
      `;

      const trig = containerEl.querySelector('.searchable-select-trigger');
      trig.onclick = (e) => {
        e.stopPropagation();
        isOpen = !isOpen;
        draw();
        if (isOpen) {
          const inp = containerEl.querySelector('.searchable-select-input');
          if (inp) inp.focus();
        }
      };

      if (isOpen) {
        const inp = containerEl.querySelector('.searchable-select-input');
        inp.onclick = e => e.stopPropagation();
        inp.oninput = e => {
          query = e.target.value;
          const list = containerEl.querySelector('.searchable-select-list');
          const matches = options.filter(o => o.label.toLowerCase().includes(query.toLowerCase()));
          list.innerHTML = matches.length ? matches.map(o => `
            <div class="searchable-select-option ${o.value === value ? 'selected' : ''}" data-val="${esc(o.value)}">${esc(o.label)}</div>
          `).join('') : '<div style="padding:8px; font-size:12px; color:var(--text-muted);">No matches</div>';
          list.querySelectorAll('.searchable-select-option').forEach(el => {
            el.onclick = () => {
              value = el.dataset.val;
              isOpen = false;
              query = '';
              draw();
              if (onChange) onChange(value);
            };
          });
        };
        containerEl.querySelectorAll('.searchable-select-option').forEach(el => {
          el.onclick = () => {
            value = el.dataset.val;
            isOpen = false;
            query = '';
            draw();
            if (onChange) onChange(value);
          };
        });
      }
    }

    document.addEventListener('click', function outside(e) {
      if (isOpen && !containerEl.contains(e.target)) {
        isOpen = false;
        draw();
      }
    });

    draw();
  }

  function exportCSV(filename, headers, rows) {
    const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`, 'success');
  }

  function printOrDownloadPDF(title, htmlContent) {
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) {
      window.print();
      return;
    }
    w.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${esc(title)}</title>
        <style>
          body { font-family: Inter, Arial, sans-serif; color: #17201D; padding: 28px; font-size: 13px; }
          h1 { font-size: 20px; margin: 0 0 6px 0; }
          .meta { color: #5B6461; font-size: 12px; margin-bottom: 18px; border-bottom: 1px solid #DFE4E1; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border: 1px solid #DFE4E1; padding: 8px 10px; text-align: left; font-size: 12px; }
          th { background: #F8FAFA; }
        </style>
      </head>
      <body>
        <h1>${esc(title)}</h1>
        <div class="meta">MEDORA Compliance & Quality Officer Portal · Generated ${new Date().toLocaleString()} (Simulated Demonstration Output)</div>
        ${htmlContent}
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `);
    w.document.close();
  }

  return {
    getIcon,
    esc,
    renderBadge,
    showToast,
    showModal,
    closeModal,
    renderEmptyState,
    mountSearchableSelect,
    exportCSV,
    printOrDownloadPDF
  };
})();
