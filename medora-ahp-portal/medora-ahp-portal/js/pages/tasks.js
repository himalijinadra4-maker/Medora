/**
 * MEDORA AHP PORTAL — TASK MANAGEMENT (AHP-P1-009)
 * Workflow: Assigned → Accepted / In Progress → Completed.
 * Overdue is dynamically derived from dueDate and completion status.
 */

window.TasksPage = (function() {
  'use strict';

  let activeTab = 'Assigned';

  function render(container, params) {
    if (params && params.id) {
      const t = MedoraStore.getTasks().find(x => x.id === params.id);
      if (t) openTaskModal(t);
    }

    const esc = MedoraComponents.esc;
    const all = MedoraStore.getTasks();
    const list = all.filter(t => {
      if (activeTab === 'Overdue') return t.isOverdue;
      return t.status === activeTab;
    });

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Task Management</h1>
          <div class="text-sub">Tasks assigned by authorized care team members. Overdue status is derived automatically from due dates.</div>
        </div>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'Assigned' ? 'active' : ''}" onclick="TasksPage.setTab('Assigned')">Assigned Tasks (${all.filter(t => t.status === 'Assigned').length})</button>
          <button class="ahp-tab ${activeTab === 'In Progress' ? 'active' : ''}" onclick="TasksPage.setTab('In Progress')">In Progress (${all.filter(t => t.status === 'In Progress').length})</button>
          <button class="ahp-tab ${activeTab === 'Overdue' ? 'active' : ''}" onclick="TasksPage.setTab('Overdue')">Overdue (${all.filter(t => t.isOverdue).length})</button>
          <button class="ahp-tab ${activeTab === 'Completed' ? 'active' : ''}" onclick="TasksPage.setTab('Completed')">Completed (${all.filter(t => t.status === 'Completed').length})</button>
        </div>

        ${list.length === 0 ? `<div class="ahp-empty-state">No ${activeTab.toLowerCase()} tasks in this context.</div>` : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Task ID</th><th>Task Title</th><th>Patient</th><th>Assigned By</th><th>Priority</th><th>Assigned</th><th>Due Date</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>
                ${list.map(t => `
                  <tr>
                    <td class="text-mono">${esc(t.id)}</td>
                    <td class="semibold">${esc(t.title)}</td>
                    <td>${esc(t.patientName)}</td>
                    <td>${esc(t.assignedBy)}</td>
                    <td>${MedoraComponents.renderBadge(t.priority)}</td>
                    <td>${esc(t.assignedDate)}</td>
                    <td>${esc(t.dueDate)}</td>
                    <td>${MedoraComponents.renderBadge(t.isOverdue ? 'Overdue' : t.status)}</td>
                    <td style="text-align:right;"><button class="btn btn-secondary btn-sm" onclick="TasksPage.openById('${t.id}')">View Task</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function openById(id) {
    const t = MedoraStore.getTasks().find(x => x.id === id);
    if (t) openTaskModal(t);
  }

  function openTaskModal(t) {
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: `Task Details — ${t.id}`,
      body: `
        <div class="ahp-form-grid">
          <div class="ahp-form-full"><span class="text-sub">Task Title</span><div class="semibold" style="font-size:14px;">${esc(t.title)}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Description / Instructions</span><div>${esc(t.description)}</div></div>
          <div><span class="text-sub">Assigned By</span><div class="semibold">${esc(t.assignedBy)}</div></div>
          <div><span class="text-sub">Patient Context</span><div class="semibold">${esc(t.patientName)}</div></div>
          <div><span class="text-sub">Related Care Plan</span><div class="text-mono">${esc(t.relatedCarePlan || '—')}</div></div>
          <div><span class="text-sub">Due Date &amp; Priority</span><div>${esc(t.dueDate)} · ${MedoraComponents.renderBadge(t.priority)}</div></div>
        </div>
        <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border-light);">
          <strong style="font-size:12.5px;">Task Notes (${(t.notes || []).length})</strong>
          <div style="margin:6px 0;">${(t.notes || []).map(n => `<div style="padding:6px 8px; background:#F8FAFC; border:1px solid var(--border-light); border-radius:4px; margin-bottom:4px; font-size:12px;">${esc(n)}</div>`).join('') || '<div class="text-sub">No notes yet.</div>'}</div>
          <div class="flex gap-2">
            <input class="form-control" id="tsk-note-input" placeholder="Add task update note..." />
            <button class="btn btn-secondary btn-sm" id="btn-add-tsk-note">Add Note</button>
          </div>
        </div>
      `,
      footer: `
        ${t.status === 'Assigned' ? `<button class="btn btn-primary" id="btn-accept-tsk">Accept Task</button>` : ''}
        ${t.status === 'In Progress' ? `<button class="btn btn-mint" id="btn-complete-tsk">Complete Task</button>` : ''}
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });

    document.getElementById('btn-add-tsk-note').onclick = () => {
      const v = document.getElementById('tsk-note-input').value.trim();
      if (!v) return;
      MedoraStore.addTaskNote(t.id, v);
      MedoraComponents.showToast('Task note added.', 'success');
      openById(t.id);
    };
    const acc = document.getElementById('btn-accept-tsk');
    if (acc) acc.onclick = () => { MedoraStore.updateTaskStatus(t.id, 'In Progress'); MedoraComponents.closeModal(); MedoraComponents.showToast('Task accepted (In Progress).', 'success'); MedoraRouter.resolve(); };
    const cmp = document.getElementById('btn-complete-tsk');
    if (cmp) cmp.onclick = () => { MedoraStore.updateTaskStatus(t.id, 'Completed'); MedoraComponents.closeModal(); MedoraComponents.showToast('Task completed.', 'success'); MedoraRouter.resolve(); };
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }

  return { render, setTab, openById };
})();
