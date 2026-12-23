/**
 * SYNC-CENTRE.JS — MODULES 20 & 21: OFFLINE QUEUE, SYNC STATUS & CENTRE
 * Task IDs: CHW-P1-020 & CHW-P1-021
 * Internal tabs: Pending | Failed | Completed | Conflicts
 */

const SyncCentre = {
  _tab: "pending", // pending | failed | completed | conflicts

  render(container, tab = "pending") {
    if (!container) return;
    if (tab === "history") tab = "completed";
    if (["pending", "failed", "completed", "conflicts"].includes(tab)) this._tab = tab;

    const s = DataStore.getSyncState();
    const offline = DataStore.isEffectivelyOffline();
    const esc = DataStore.escapeHtml;
    const pendingList = s.pendingQueue || [];
    const failedList = s.failedQueue || [];
    const completedList = s.syncHistory || [];
    const conflictList = s.conflicts || [];

    const statusMsg = offline
      ? "Waiting for internet connection"
      : (failedList.length ? "Upload failed. Please retry." : (conflictList.length ? "Information updated elsewhere. Review required." : (pendingList.length ? "Changes queued for synchronization." : "All records synchronized successfully.")));

    let bodyHtml = "";
    if (this._tab === "pending") {
      bodyHtml = pendingList.length ? `
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Record Type</th><th>Record Reference</th><th>Created Date &amp; Time</th><th>Last Sync Attempt</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${pendingList.map(q => `
            <tr>
              <td>${esc(q.entity)}</td>
              <td class="font-mono" style="font-size:12px;">${esc(q.recordId)}</td>
              <td>${esc(DataStore.formatDateTime(q.createdAt))}</td>
              <td>${esc(q.lastAttemptAt || "Not attempted yet")}</td>
              <td><span class="chw-pill warning">Pending Sync</span></td>
              <td><button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="App.triggerSync()">Sync Now</button></td>
            </tr>`).join("")}
          </tbody>
        </table></div>
      ` : `<div class="chw-empty-state chw-settings-panel"><strong>No pending uploads</strong><span>All records synchronized successfully.</span></div>`;
    } else if (this._tab === "failed") {
      bodyHtml = failedList.length ? `
        <div style="margin-bottom:10px; text-align:right;">
          <button type="button" class="btn btn-primary" onclick="SyncCentre.retryAll()">Retry All Failed</button>
        </div>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Record Type</th><th>Record Reference</th><th>Created Date &amp; Time</th><th>Last Sync Attempt</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${failedList.map(q => `
            <tr>
              <td>${esc(q.entity)}</td>
              <td class="font-mono" style="font-size:12px;">${esc(q.recordId)}</td>
              <td>${esc(DataStore.formatDateTime(q.createdAt))}</td>
              <td>${esc(q.lastAttemptAt || "—")}</td>
              <td><span class="chw-pill danger">Upload Failed</span><br><span class="secondary-info">${esc(q.error || "Upload failed. Please retry.")}</span></td>
              <td><button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="SyncCentre.retryOne('${esc(q.mutationId)}')">Retry Upload</button></td>
            </tr>`).join("")}
          </tbody>
        </table></div>
      ` : `<div class="chw-empty-state chw-settings-panel"><strong>No failed uploads</strong></div>`;
    } else if (this._tab === "conflicts") {
      bodyHtml = conflictList.length ? `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${conflictList.map(c => `
            <div class="chw-settings-panel">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                <strong>${esc(c.entity)} &bull; ${esc(c.recordId)}</strong>
                <span class="chw-pill danger">Conflict Detected</span>
              </div>
              <div class="chw-form-grid" style="margin-bottom:10px;">
                <div class="chw-info-tile"><div class="label">Server Version</div><div class="sub" style="color:var(--text-primary);">${esc(c.serverSummary || "Updated on server")}</div></div>
                <div class="chw-info-tile"><div class="label">Offline Changes</div><div class="sub" style="color:var(--text-primary);">${esc(c.localSummary || "Local modification")}</div></div>
              </div>
              <div class="chw-visit-actions">
                <button type="button" class="btn btn-secondary" onclick="SyncCentre.resolve('${esc(c.id)}', 'server')">Keep Server Info</button>
                <button type="button" class="btn btn-secondary" onclick="SyncCentre.resolve('${esc(c.id)}', 'local')">Apply Local Changes</button>
                <button type="button" class="btn btn-primary" onclick="SyncCentre.resolve('${esc(c.id)}', 'review')">Send for Review</button>
              </div>
            </div>`).join("")}
        </div>
      ` : `<div class="chw-empty-state chw-settings-panel"><strong>No conflicts requiring review</strong></div>`;
    } else {
      bodyHtml = completedList.length ? `
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Record Type</th><th>Record Reference</th><th>Created Date &amp; Time</th><th>Last Sync Attempt</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${completedList.map(h => `
            <tr>
              <td>${esc(h.entity)}</td>
              <td class="font-mono" style="font-size:12px;">${esc(h.recordId)}</td>
              <td>${esc(h.syncedAt)}</td>
              <td>${esc(h.syncedAt)}</td>
              <td><span class="chw-pill success">${esc(h.status)}</span></td>
              <td><span class="secondary-info">${esc(h.action)}</span></td>
            </tr>`).join("")}
          </tbody>
        </table></div>
      ` : `<div class="chw-empty-state chw-settings-panel"><strong>No completed uploads yet</strong></div>`;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            <h1 class="page-heading">Sync Centre</h1>
            <p class="body-text">${esc(statusMsg)} &bull; Last successful sync: <strong>${esc(DataStore.formatDateTime(s.lastSyncedAt))}</strong></p>
          </div>
          <div class="chw-visit-actions">
            <span class="chw-demo-tag">Simulated Sync</span>
            <button type="button" class="btn btn-primary" onclick="App.triggerSync()">Sync Now</button>
          </div>
        </div>

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <div class="chw-table-wrap"><table class="chw-table"><tbody>
            <tr><td style="color:var(--text-secondary);">Connectivity</td><td><strong>${offline ? "Offline" : "Online"}</strong></td><td style="color:var(--text-secondary);">Pending Uploads</td><td><strong>${pendingList.length}</strong></td></tr>
            <tr><td style="color:var(--text-secondary);">Failed Uploads</td><td><strong>${failedList.length}</strong></td><td style="color:var(--text-secondary);">Completed Uploads</td><td><strong>${completedList.length}</strong></td></tr>
            <tr><td style="color:var(--text-secondary);">Conflicts Requiring Review</td><td><strong>${conflictList.length}</strong></td><td style="color:var(--text-secondary);">Last Sync</td><td><strong>${esc(DataStore.formatDateTime(s.lastSyncedAt))}</strong></td></tr>
          </tbody></table></div>
        </div>

        ${offline ? `<div class="alert-box danger" style="margin-bottom:12px;"><i data-lucide="wifi-off"></i><span><strong>Alert not delivered. Use the approved emergency contact method immediately.</strong> Local work is safely queued offline.</span></div>` : ""}

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'pending' ? 'active' : ''}" onclick="SyncCentre.switchTab('pending')">Pending (${pendingList.length})</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'failed' ? 'active' : ''}" onclick="SyncCentre.switchTab('failed')">Failed (${failedList.length})</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'completed' ? 'active' : ''}" onclick="SyncCentre.switchTab('completed')">Completed (${completedList.length})</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'conflicts' ? 'active' : ''}" onclick="SyncCentre.switchTab('conflicts')">Conflicts (${conflictList.length})</button>
        </div>

        ${bodyHtml}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    window.location.hash = `#sync-centre/${tab}`;
  },

  retryOne(mutationId) {
    DataStore.retryFailedSync(mutationId);
    App.updateSyncUI();
    App.showToast("Queued for Retry", "Item moved back to Pending queue.", "info");
    this.render(document.getElementById("mainContent"), "pending");
  },

  retryAll() {
    DataStore.retryAllFailedSync();
    App.updateSyncUI();
    App.triggerSync();
  },

  resolve(conflictId, choice) {
    DataStore.resolveConflict(conflictId, choice);
    App.updateSyncUI();
    App.showToast("Conflict Updated", `Action applied: ${choice}.`, "success");
    this.render(document.getElementById("mainContent"), "conflicts");
  }
};

window.SyncCentre = SyncCentre;
