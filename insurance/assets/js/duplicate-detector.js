/**
 * Medora Insurance Claims Portal - INS-P1-020 Duplicate Claim Detection Engine
 * Centralized deterministic duplicate detection, comparison, exception handling, and audit logging.
 */
window.DuplicateDetector = (function () {
  'use strict';

  const HISTORY_KEY = 'medora_ins_duplicate_history';

  const CATEGORIES = {
    EXACT_ID: 'Exact Claim / Reference Duplicate',
    SAME_VISIT_POLICY: 'Same Visit & Policy Duplicate',
    SERVICE_LINE_OVERLAP: 'Overlapping Service Line Duplicate',
    SAME_DAY_PROVIDER: 'Same Day, Patient & Provider Duplicate',
    RESUBMISSION_CONFLICT: 'Active Version / Resubmission Conflict',
    PREAUTH_OVERLAP: 'Pre-Authorization Overlap Duplicate',
    SETTLED_DUPLICATE: 'Previously Settled / Paid Claim Duplicate'
  };

  function getHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (e) {}
  }

  function recordHistory(entry) {
    const list = getHistory();
    list.unshift({
      id: 'DUP-' + Date.now().toString().slice(-6) + '-' + Math.floor(Math.random() * 90 + 10),
      timestamp: new Date().toISOString(),
      officer: (window.Auth && Auth.getCurrentUser && Auth.getCurrentUser()?.name) || 'Insurance Officer',
      ...entry
    });
    saveHistory(list);
  }

  function getAllClaims() {
    if (window.ClaimCreationData && typeof ClaimCreationData.getCreatedClaims === 'function') {
      return ClaimCreationData.getCreatedClaims() || [];
    }
    return [];
  }

  function normalizeStr(v) {
    return String(v || '').trim().toUpperCase();
  }

  function extractLineKeys(claim) {
    const lines = Array.isArray(claim.services) ? claim.services : (Array.isArray(claim.billingLines) ? claim.billingLines : []);
    return lines.map(l => normalizeStr(l.billingLineId || l.lineId || l.code || l.serviceCode || l.name || l.description)).filter(Boolean);
  }

  function isSupersededOrCancelled(c) {
    const st = normalizeStr(c.claimStatus || c.status);
    return st === 'CANCELLED' || st === 'SUPERSEDED' || c.isSuperseded === true;
  }

  function isRejectedOrClosedForResubmit(c) {
    const st = normalizeStr(c.claimStatus || c.status || c.trackingStatus);
    return st === 'REJECTED' || st === 'SUPERSEDED';
  }

  function isSettledOrPaid(c) {
    const st = normalizeStr(c.trackingStatus || c.claimStatus || c.status);
    return st === 'PAID' || st === 'SETTLED' || st === 'APPROVED' || st === 'PARTIALLY APPROVED';
  }

  /**
   * Core centralized duplicate detection engine.
   * @param {Object} targetClaim - Claim object (or draft/candidate) to check
   * @param {Object} options - { excludeClaimId, context, recordAudit }
   */
  function detectDuplicateClaims(targetClaim, options = {}) {
    if (!targetClaim) {
      return { status: 'Clear', matches: [], blockingCount: 0, warningCount: 0, checkedAt: new Date().toISOString(), summary: 'No claim data provided.' };
    }

    const allClaims = getAllClaims();
    const targetId = normalizeStr(targetClaim.claimId || options.excludeClaimId);
    const targetPatient = normalizeStr(targetClaim.patientId);
    const targetVisit = normalizeStr(targetClaim.visitId);
    const targetPolicy = normalizeStr(targetClaim.policyNumber || targetClaim.policyId);
    const targetProvider = normalizeStr(targetClaim.insuranceProvider);
    const targetPreAuth = normalizeStr(targetClaim.preAuthId || targetClaim.authorizationNumber);
    const targetDos = normalizeStr((targetClaim.serviceCompletionDate || targetClaim.visitDate || targetClaim.createdDate || '').slice(0, 10));
    const targetAmount = Number(targetClaim.insuranceClaimAmount || targetClaim.totalServiceCharges || 0);
    const targetLines = extractLineKeys(targetClaim);
    const targetIdemKey = normalizeStr(targetClaim.submissionIdempotencyKey);

    const matches = [];

    for (const candidate of allClaims) {
      const candId = normalizeStr(candidate.claimId);
      if (targetId && candId === targetId) continue;
      if (isSupersededOrCancelled(candidate)) continue;

      // Legitimate exception: target is a newer version/resubmission of a Rejected/Superseded parent
      const isParentVersion = normalizeStr(targetClaim.parentClaimId) === candId || normalizeStr(targetClaim.originalClaimId) === candId;
      if (isParentVersion && isRejectedOrClosedForResubmit(candidate)) {
        continue;
      }

      const candPatient = normalizeStr(candidate.patientId);
      const candVisit = normalizeStr(candidate.visitId);
      const candPolicy = normalizeStr(candidate.policyNumber || candidate.policyId);
      const candProvider = normalizeStr(candidate.insuranceProvider);
      const candPreAuth = normalizeStr(candidate.preAuthId || candidate.authorizationNumber);
      const candDos = normalizeStr((candidate.serviceCompletionDate || candidate.visitDate || candidate.createdDate || '').slice(0, 10));
      const candAmount = Number(candidate.insuranceClaimAmount || candidate.totalServiceCharges || 0);
      const candLines = extractLineKeys(candidate);
      const candIdemKey = normalizeStr(candidate.submissionIdempotencyKey);

      const reasons = [];
      let category = '';
      let severity = 'Warning'; // Blocking | Warning

      // 1. Exact idempotency / reference duplicate
      if (targetIdemKey && candIdemKey && targetIdemKey === candIdemKey) {
        category = CATEGORIES.EXACT_ID;
        severity = 'Blocking';
        reasons.push('Identical submission idempotency key');
      }

      // 2. Settled / Paid duplicate
      if (candPatient && candPatient === targetPatient && candVisit && candVisit === targetVisit && isSettledOrPaid(candidate)) {
        category = category || CATEGORIES.SETTLED_DUPLICATE;
        severity = 'Blocking';
        reasons.push('Existing claim for this visit is already ' + (candidate.trackingStatus || candidate.claimStatus));
      }

      // 3. Overlapping service lines
      const overlappingLines = targetLines.filter(l => candLines.includes(l));
      if (candPatient && candPatient === targetPatient && overlappingLines.length > 0 && (!targetDos || !candDos || targetDos === candDos)) {
        category = category || CATEGORIES.SERVICE_LINE_OVERLAP;
        severity = 'Blocking';
        reasons.push(`Overlapping service lines (${overlappingLines.slice(0, 3).join(', ')})`);
      }

      // 4. Same Visit & Policy
      if (candPatient && candPatient === targetPatient && candVisit && candVisit === targetVisit && candPolicy && candPolicy === targetPolicy) {
        if (targetLines.length > 0 && candLines.length > 0 && overlappingLines.length === 0) {
          // Legitimate split billing if no overlapping lines
          if (!category) {
            category = CATEGORIES.SAME_VISIT_POLICY;
            severity = 'Warning';
            reasons.push('Same visit & policy with distinct service lines (verify split billing)');
          }
        } else {
          category = category || CATEGORIES.SAME_VISIT_POLICY;
          severity = 'Blocking';
          reasons.push('Same Patient, Visit ID, and Insurance Policy');
        }
      }

      // 5. Resubmission conflict (active non-rejected version exists for same root claim)
      if (targetClaim.parentClaimId && candId === normalizeStr(targetClaim.parentClaimId) && !isRejectedOrClosedForResubmit(candidate)) {
        category = category || CATEGORIES.RESUBMISSION_CONFLICT;
        severity = 'Blocking';
        reasons.push('Parent claim version is still active (' + (candidate.trackingStatus || candidate.claimStatus) + ')');
      }

      // 6. Pre-Auth Overlap
      if (targetPreAuth && candPreAuth && targetPreAuth === candPreAuth && candPatient === targetPatient) {
        category = category || CATEGORIES.PREAUTH_OVERLAP;
        if (severity !== 'Blocking') severity = 'Warning';
        reasons.push('Shares Pre-Authorization reference ' + (candidate.preAuthId || candidate.authorizationNumber));
      }

      // 7. Same Day, Patient & Provider & Amount
      if (candPatient && candPatient === targetPatient && targetDos && candDos === targetDos && targetProvider && candProvider === targetProvider && Math.abs(targetAmount - candAmount) < 1) {
        category = category || CATEGORIES.SAME_DAY_PROVIDER;
        if (severity !== 'Blocking') severity = 'Warning';
        reasons.push('Identical service date, insurer, and claim amount');
      }

      if (reasons.length > 0) {
        matches.push({
          matchingClaimId: candidate.claimId,
          patientId: candidate.patientId,
          patientName: candidate.patientName,
          visitId: candidate.visitId,
          insuranceProvider: candidate.insuranceProvider,
          policyNumber: candidate.policyNumber,
          claimAmount: candAmount,
          claimStatus: candidate.trackingStatus || candidate.claimStatus || 'Draft',
          createdDate: candidate.createdDate,
          submittedDate: candidate.submittedDate || null,
          category,
          severity,
          reasons,
          overlappingLines
        });
      }
    }

    // Check if an authorized Legitimate Exception override exists on the targetClaim
    const resolution = targetClaim.duplicateResolution;
    const isExceptionApproved = resolution && resolution.decision === 'Legitimate Exception';

    let blockingCount = matches.filter(m => m.severity === 'Blocking').length;
    let warningCount = matches.filter(m => m.severity === 'Warning').length;

    let status = 'Clear';
    if (matches.length > 0) {
      if (isExceptionApproved) {
        status = 'Legitimate Exception';
        blockingCount = 0;
      } else if (blockingCount > 0) {
        status = 'Confirmed Duplicate';
      } else {
        status = 'Potential Duplicate';
      }
    }

    const result = {
      status,
      matches,
      blockingCount,
      warningCount,
      checkedAt: new Date().toISOString(),
      resolution: resolution || null,
      summary: matches.length === 0
        ? 'No duplicate or conflicting claims detected.'
        : isExceptionApproved
          ? `Legitimate Exception documented by ${resolution.resolvedBy || 'Officer'}: ${resolution.reason}`
          : `${matches.length} potential duplicate match(es) found (${blockingCount} blocking, ${warningCount} warning).`
    };

    if (options.recordAudit && window.AuditService && typeof AuditService.logAuditEvent === 'function') {
      AuditService.logAuditEvent({
        module: 'Duplicate Detection',
        category: 'Compliance',
        action: 'DUPLICATE_CHECK_EXECUTED',
        entityType: 'Claim',
        entityId: targetClaim.claimId || 'DRAFT',
        claimId: targetClaim.claimId || 'DRAFT',
        newState: status,
        outcome: blockingCount > 0 ? 'Warning' : 'Success',
        source: options.context || 'Validation',
        remarks: result.summary
      });
    }

    return result;
  }

  function resolveDuplicateIssue(claimId, decision, reason, notes) {
    if (!window.ClaimCreationData) return false;
    const claims = ClaimCreationData.getCreatedClaims();
    const idx = claims.findIndex(c => c.claimId === claimId);
    if (idx === -1) return false;

    const officer = (window.Auth && Auth.getCurrentUser && Auth.getCurrentUser()?.name) || 'Insurance Officer';
    const prev = claims[idx].duplicateResolution ? claims[idx].duplicateResolution.decision : 'Unresolved';

    claims[idx].duplicateResolution = {
      decision, // 'Legitimate Exception' | 'Cancel Duplicate' | 'Merge / Revise Lines'
      reason,
      notes: notes || '',
      resolvedBy: officer,
      resolvedAt: new Date().toISOString()
    };

    if (decision === 'Cancel Duplicate') {
      claims[idx].claimStatus = 'Cancelled';
      claims[idx].cancellationReason = reason || 'Cancelled as duplicate claim';
    }

    ClaimCreationData.saveCreatedClaims(claims);

    recordHistory({
      claimId,
      decision,
      reason,
      notes,
      previousState: prev
    });

    if (window.AuditService && typeof AuditService.logAuditEvent === 'function') {
      AuditService.logAuditEvent({
        module: 'Duplicate Detection',
        category: 'Compliance',
        action: 'DUPLICATE_ISSUE_RESOLVED',
        entityType: 'Claim',
        entityId: claimId,
        claimId,
        previousState: prev,
        newState: decision,
        outcome: 'Success',
        source: 'Duplicate Claim Validation',
        remarks: `${decision}: ${reason}`
      });
    }

    return true;
  }

  function renderCompareModal(claimId, matchingClaimId) {
    const claims = getAllClaims();
    const c1 = claims.find(c => c.claimId === claimId);
    const c2 = claims.find(c => c.claimId === matchingClaimId);
    if (!c1 || !c2) {
      if (window.Utils) Utils.showToast('Unable to locate both claims for comparison.', 'error');
      return;
    }

    const esc = Utils.escapeHtml;
    const rows = [
      ['Claim ID', esc(c1.claimId), esc(c2.claimId)],
      ['Patient Name / ID', `${esc(c1.patientName)} (${esc(c1.patientId)})`, `${esc(c2.patientName)} (${esc(c2.patientId)})`],
      ['Visit ID / Type', `${esc(c1.visitId)} (${esc(c1.visitType || '-')})`, `${esc(c2.visitId)} (${esc(c2.visitType || '-')})`],
      ['Insurance Provider', esc(c1.insuranceProvider), esc(c2.insuranceProvider)],
      ['Policy Number', esc(c1.policyNumber), esc(c2.policyNumber)],
      ['Pre-Auth Reference', esc(c1.preAuthId || c1.authorizationNumber || 'None'), esc(c2.preAuthId || c2.authorizationNumber || 'None')],
      ['Service Date', esc(Utils.formatDate(c1.serviceCompletionDate || c1.createdDate)), esc(Utils.formatDate(c2.serviceCompletionDate || c2.createdDate))],
      ['Claim Amount', Utils.formatINR(c1.insuranceClaimAmount || c1.totalServiceCharges || 0), Utils.formatINR(c2.insuranceClaimAmount || c2.totalServiceCharges || 0)],
      ['Current Status', esc(c1.trackingStatus || c1.claimStatus || 'Draft'), esc(c2.trackingStatus || c2.claimStatus || 'Draft')],
      ['Service Lines', String((c1.services || []).length), String((c2.services || []).length)]
    ];

    const html = `
      <div class="ins-compare-wrap">
        <div class="ins-alert-banner info" style="margin-bottom:14px;">
          <i data-lucide="git-compare" style="width:16px;height:16px;"></i>
          <span>Side-by-side comparison to determine whether <strong>${esc(c1.claimId)}</strong> is a true duplicate or a legitimate exception.</span>
        </div>
        <table class="ins-table" style="margin-bottom:16px;">
          <thead>
            <tr>
              <th>Field</th>
              <th>Target Claim (${esc(c1.claimId)})</th>
              <th>Matching Claim (${esc(c2.claimId)})</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => {
              const diff = r[1] === r[2] ? 'background:rgba(245,158,11,0.08);' : '';
              return `<tr style="${diff}"><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button class="btn btn-outline" onclick="AppLayout.closeModal()">Close</button>
          <button class="btn btn-primary" onclick="AppLayout.closeModal(); DuplicateDetector.openResolutionModal('${esc(c1.claimId)}')">Resolve Duplicate</button>
        </div>
      </div>
    `;

    if (window.AppLayout && AppLayout.openModal) {
      AppLayout.openModal(`Compare Claims: ${c1.claimId} vs ${c2.claimId}`, html, '');
      if (window.lucide) lucide.createIcons();
    }
  }

  function openResolutionModal(claimId) {
    const claims = getAllClaims();
    const claim = claims.find(c => c.claimId === claimId);
    if (!claim) return;
    const esc = Utils.escapeHtml;

    const html = `
      <form id="dupResolveForm" onsubmit="DuplicateDetector.handleResolveSubmit(event, '${esc(claimId)}')">
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Resolution Decision <span class="required">*</span></label>
          <select id="dupDecision" class="form-control" required>
            <option value="">Select resolution...</option>
            <option value="Legitimate Exception">Document Legitimate Exception (Allow Submission)</option>
            <option value="Cancel Duplicate">Cancel Duplicate Claim</option>
            <option value="Merge / Revise Lines">Mark for Service Line Revision</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Justification / Reason <span class="required">*</span></label>
          <input type="text" id="dupReason" class="form-control" placeholder="e.g., Separate clinical encounter / distinct billing lines / split-bill approved" required />
        </div>
        <div class="form-group" style="margin-bottom:16px;">
          <label class="form-label">Compliance Notes</label>
          <textarea id="dupNotes" class="form-control" rows="2" placeholder="Optional supporting reference or supervisor approval..."></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-outline" onclick="AppLayout.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Resolution</button>
        </div>
      </form>
    `;

    if (window.AppLayout && AppLayout.openModal) {
      AppLayout.openModal(`Resolve Duplicate Finding — ${claimId}`, html, '');
    }
  }

  function handleResolveSubmit(e, claimId) {
    e.preventDefault();
    const decision = document.getElementById('dupDecision').value;
    const reason = document.getElementById('dupReason').value.trim();
    const notes = document.getElementById('dupNotes').value.trim();
    if (!decision || !reason) return;

    resolveDuplicateIssue(claimId, decision, reason, notes);
    AppLayout.closeModal();
    if (window.Utils) Utils.showToast(`Duplicate resolution saved for ${claimId}`, 'success');
    if (window.ClaimValidationModule && typeof ClaimValidationModule.refreshCurrentView === 'function') {
      ClaimValidationModule.refreshCurrentView();
    }
  }

  return {
    CATEGORIES,
    detectDuplicateClaims,
    resolveDuplicateIssue,
    getHistory,
    renderCompareModal,
    openResolutionModal,
    handleResolveSubmit
  };
})();
