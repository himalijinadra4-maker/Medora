/**
 * CORE-P1-005 — PATIENT IDENTITY & DEDUPLICATION ENGINE
 * Priority: High | Dependency: CORE-1
 *
 * Shared background engine (no separate sidebar menu).
 * Reuses the existing Identity Steward workflow for review and merging.
 * - Ghana Card number matching
 * - Name, DOB, gender, phone matching
 * - Probabilistic weighted scoring + Soundex phonetic matching
 * - Configurable thresholds: Green / Yellow / Red confidence zones
 * - Offline policy: read-only only; registration & merge blocked offline.
 * - Never automatically merges patient records.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_dedup_reviews_v1";

  const DEFAULT_CONFIG = {
    thresholds: {
      redMinScore: 80,    // >= 80: Strong duplicate match (Hold & suggest existing)
      yellowMinScore: 45  // 45..79: Possible duplicate (Human review required)
    },
    weights: {
      ghanaCard: 50,
      phone: 20,
      dob: 15,
      namePhonetic: 10,
      gender: 5
    }
  };

  const DEFAULT_PENDING_REVIEWS = [
    {
      id: "IDRV-201",
      candidateName: "Aarav K. Patel",
      candidateGhanaCard: "GHA-724819302-4",
      candidateDob: "1984-05-14",
      candidateGender: "male",
      candidatePhone: "+91-98200-10001",
      matchedPatientId: "PAT-1001",
      matchedPatientName: "Aarav Patel",
      matchedGhanaCard: "GHA-724819302-4",
      matchedDob: "1984-05-14",
      matchedGender: "male",
      matchedPhone: "+91-98200-10001",
      confidenceScore: 95,
      zone: "Red",
      status: "Pending Identity Steward Review",
      createdAt: "2026-12-21T09:15:00Z",
      reasons: ["Exact Ghana Card match", "Exact Phone match", "Exact DOB match", "Phonetic name match"]
    },
    {
      id: "IDRV-202",
      candidateName: "Priya Nayar",
      candidateGhanaCard: "GHA-883012445-9",
      candidateDob: "1991-11-03",
      candidateGender: "female",
      candidatePhone: "+91-98200-19999",
      matchedPatientId: "PAT-1002",
      matchedPatientName: "Priya Nair",
      matchedGhanaCard: "GHA-883012445-1",
      matchedDob: "1991-11-03",
      matchedGender: "female",
      matchedPhone: "+91-98200-10002",
      confidenceScore: 55,
      zone: "Yellow",
      status: "Pending Identity Steward Review",
      createdAt: "2026-12-21T10:05:00Z",
      reasons: ["Exact DOB match", "Phonetic name match (Nair / Nayar)", "Gender match"]
    }
  ];

  // Lightweight Soundex phonetic encoder
  function soundex(str) {
    const s = String(str || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (!s) return "";
    const map = { B:1, F:1, P:1, V:1, C:2, G:2, J:2, K:2, Q:2, S:2, X:2, Z:2, D:3, T:3, L:4, M:5, N:5, R:6 };
    let code = s[0];
    let prev = map[s[0]] || 0;
    for (let i = 1; i < s.length && code.length < 4; i++) {
      const curr = map[s[i]] || 0;
      if (curr && curr !== prev) code += curr;
      prev = curr;
    }
    return code.padEnd(4, "0");
  }

  function _norm(v) {
    return String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function _digits(v) {
    return String(v || "").replace(/\D/g, "");
  }

  const DeduplicationEngine = {
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
    _reviews: null,
    _mergeHistory: [],
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this._reviews = parsed.reviews || DEFAULT_PENDING_REVIEWS.slice();
          this._mergeHistory = parsed.mergeHistory || [];
        } else {
          this._reviews = JSON.parse(JSON.stringify(DEFAULT_PENDING_REVIEWS));
          this._mergeHistory = [];
        }
      } catch (e) {
        this._reviews = JSON.parse(JSON.stringify(DEFAULT_PENDING_REVIEWS));
        this._mergeHistory = [];
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          reviews: this._reviews,
          mergeHistory: this._mergeHistory
        }));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    soundex,

    /**
     * Evaluate a candidate patient record against an existing patient record.
     */
    compareRecords(candidate, existing) {
      let score = 0;
      const matches = [];
      const differences = [];
      const w = this.config.weights;

      const cGha = _norm(candidate.ghanaCard);
      const eGha = _norm(existing.ghanaCard);
      if (cGha && eGha) {
        if (cGha === eGha) {
          score += w.ghanaCard;
          matches.push("Ghana Card Number (Exact)");
        } else {
          differences.push("Ghana Card Number");
        }
      }

      const cPhone = _digits(candidate.phone);
      const ePhone = _digits(existing.phone);
      if (cPhone && ePhone) {
        if (cPhone === ePhone) {
          score += w.phone;
          matches.push("Phone Number (Exact)");
        } else {
          differences.push("Phone Number");
        }
      }

      const cDob = _norm(candidate.dob || candidate.birthDate);
      const eDob = _norm(existing.dob || existing.birthDate);
      if (cDob && eDob) {
        if (cDob === eDob) {
          score += w.dob;
          matches.push("Date of Birth (Exact)");
        } else {
          differences.push("Date of Birth");
        }
      }

      const cName = _norm(candidate.name);
      const eName = _norm(existing.name);
      if (cName && eName) {
        const cSdx = cName.split(" ").map(soundex).join("-");
        const eSdx = eName.split(" ").map(soundex).join("-");
        if (cName === eName) {
          score += w.namePhonetic;
          matches.push("Full Name (Exact)");
        } else if (cSdx === eSdx || soundex(cName.split(" ").pop()) === soundex(eName.split(" ").pop())) {
          score += Math.round(w.namePhonetic * 0.8);
          matches.push("Name (Phonetic Soundex Match)");
        } else {
          differences.push("Name");
        }
      }

      const cGen = _norm(candidate.gender);
      const eGen = _norm(existing.gender);
      if (cGen && eGen) {
        if (cGen === eGen) {
          score += w.gender;
          matches.push("Gender (Exact)");
        } else {
          differences.push("Gender");
        }
      }

      const clamped = Math.min(100, score);
      const zone = this.classifyZone(clamped);
      return { score: clamped, zone, matches, differences };
    },

    classifyZone(score) {
      if (score >= this.config.thresholds.redMinScore) {
        return { level: "Red", icon: "alert-octagon", label: "Strong duplicate match", action: "Hold registration & refer to Identity Steward" };
      }
      if (score >= this.config.thresholds.yellowMinScore) {
        return { level: "Yellow", icon: "alert-triangle", label: "Possible duplicate", action: "Human review required before proceeding" };
      }
      return { level: "Green", icon: "check-circle", label: "No likely duplicate", action: "Registration allowed if other checks pass" };
    },

    /**
     * Duplicate check before registration. Pulls existing Patient resources
     * from CORE-P1-001 (CoreClinicalService) when available.
     */
    checkBeforeRegistration(candidate) {
      this.init();
      if (this._isOffline()) {
        return { ok: false, reason: "offline_read_only", message: "Registration deduplication check is blocked offline." };
      }
      const existingPatients = (global.CoreClinicalService && CoreClinicalService.listResources)
        ? CoreClinicalService.listResources("Patient").map(p => ({
            id: p.id,
            name: (p.name && p.name[0]) ? `${(p.name[0].given || []).join(" ")} ${p.name[0].family || ""}`.trim() : p.id,
            dob: p.birthDate || "",
            gender: p.gender || "",
            phone: (p.telecom && p.telecom[0]) ? p.telecom[0].value : "",
            ghanaCard: (p.identifier || []).find(i => i.system === "urn:medora:ghana-card")?.value || ""
          }))
        : [];

      const results = existingPatients.map(existing => ({
        existing,
        comparison: this.compareRecords(candidate, existing)
      })).sort((a, b) => b.comparison.score - a.comparison.score);

      const best = results[0] || null;
      const zone = best ? best.comparison.zone : this.classifyZone(0);

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-005 Deduplication",
          action: "Pre-Registration Duplicate Check",
          recordRef: candidate.name || "Candidate",
          status: zone.level,
          details: `Top score: ${best ? best.comparison.score : 0}% (${zone.label}).`
        });
      }

      return {
        ok: true,
        zone,
        topScore: best ? best.comparison.score : 0,
        matches: results.filter(r => r.comparison.score >= this.config.thresholds.yellowMinScore)
      };
    },

    getPendingReviews() {
      this.init();
      return (this._reviews || []).filter(r => r.status === "Pending Identity Steward Review");
    },

    getAllReviews() {
      this.init();
      return (this._reviews || []).slice();
    },

    /**
     * Refer a duplicate case to the existing Identity Steward workflow.
     * Never auto-merges. Blocked when offline.
     */
    resolveReview(reviewId, outcome, notes = "") {
      this.init();
      if (this._isOffline()) {
        return { ok: false, message: "Merging or resolving duplicates is blocked while offline." };
      }
      const review = (this._reviews || []).find(r => r.id === reviewId);
      if (!review) return { ok: false, message: "Review case not found." };

      review.status = outcome;
      review.resolvedAt = new Date().toISOString();
      review.notes = notes;
      this._save();

      if (outcome.includes("Merge")) {
        this._mergeHistory.unshift({
          id: "MRG-" + (100 + this._mergeHistory.length + 1),
          reviewId: review.id,
          masterPatientId: review.matchedPatientId,
          duplicateName: review.candidateName,
          timestamp: new Date().toISOString(),
          notes: notes || "Confirmed via shared Identity Steward workflow (no auto-merge)."
        });
        this._save();
      }

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-005 Deduplication",
          action: `Duplicate Review: ${outcome}`,
          recordRef: `${review.id} / ${review.matchedPatientId}`,
          status: "Logged",
          reason: notes || "Authorized human review decision",
          details: `${review.candidateName} compared against ${review.matchedPatientName} (${review.confidenceScore}%).`
        });
      }

      return { ok: true, review };
    }
  };

  global.CoreDeduplicationEngine = DeduplicationEngine;
})(window);
