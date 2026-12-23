/**
 * CORE-P1-001 — FHIR R4 COMPATIBLE INTERNAL DATA MODEL & VALIDATOR
 * Module: CORE-P1-001 | Priority: High | Phase: P1-F | Owner: Platform Architecture Team
 *
 * Background platform engine with NO public FHIR HTTP endpoints.
 * Keeps resource IDs, references, and clinical relationships consistent.
 * Includes explicit adapter boundaries for future integrations and CORE-5 dependency
 * without inventing CORE-5 scope.
 */

(function (global) {
  "use strict";

  const FHIR_VERSION = "4.0.1";

  /**
   * Canonical mapping from Medora internal domains to FHIR R4 resources.
   */
  const DOMAIN_RESOURCE_MAP = Object.freeze({
    patients: { domainLabel: "Patient", fhirResources: ["Patient"] },
    appointments: { domainLabel: "Appointments", fhirResources: ["Appointment"] },
    labOrders: { domainLabel: "Lab Orders", fhirResources: ["ServiceRequest"] },
    labResults: { domainLabel: "Lab Results", fhirResources: ["Observation", "DiagnosticReport"] },
    medications: { domainLabel: "Medications", fhirResources: ["Medication", "MedicationRequest"] },
    vitalSigns: { domainLabel: "Vital Signs", fhirResources: ["Observation"] }
  });

  const SUPPORTED_RESOURCE_TYPES = Object.freeze([
    "Patient",
    "Appointment",
    "ServiceRequest",
    "Observation",
    "DiagnosticReport",
    "Medication",
    "MedicationRequest"
  ]);

  /**
   * Consistent ID prefixes per resource type (Medora internal convention).
   */
  const ID_PREFIXES = Object.freeze({
    Patient: "PAT",
    Appointment: "APT",
    ServiceRequest: "SR",
    Observation: "OBS",
    DiagnosticReport: "DR",
    Medication: "MED",
    MedicationRequest: "MRX"
  });

  /**
   * Dependency boundary for CORE-5.
   * Scope of CORE-5 is intentionally NOT invented here.
   * Future CORE-5 module can register its contract via registerProvider().
   */
  const Core5DependencyBoundary = {
    dependencyId: "CORE-5",
    status: "pending_external_definition",
    _provider: null,

    registerProvider(provider) {
      if (provider && typeof provider === "object") {
        this._provider = provider;
        this.status = "connected";
      }
    },

    getStatus() {
      return {
        dependencyId: this.dependencyId,
        status: this.status,
        note: this._provider
          ? "CORE-5 provider connected."
          : "Awaiting CORE-5 specification. Boundary reserved without assumed scope."
      };
    }
  };

  /**
   * Internal integration readiness boundaries (no public endpoints exposed).
   */
  const IntegrationBoundaries = {
    insurance: {
      channel: "insurance",
      status: "ready_adapter_slot",
      adapterRegistered: false,
      note: "Prepared for future FHIR-compatible insurance & claims adapter."
    },
    externalLaboratory: {
      channel: "external_laboratory",
      status: "ready_adapter_slot",
      adapterRegistered: false,
      note: "Prepared for future external LIS/lab ServiceRequest & DiagnosticReport exchange."
    },
    hospitalSystems: {
      channel: "hospital_systems",
      status: "ready_adapter_slot",
      adapterRegistered: false,
      note: "Prepared for future inter-hospital ADT/clinical sync adapter."
    },
    registerAdapter(channel, adapterFn) {
      if (this[channel] && typeof adapterFn === "function") {
        this[channel].adapterRegistered = true;
        this[channel].status = "connected";
        this[channel]._adapter = adapterFn;
        return true;
      }
      return false;
    },
    getSummary() {
      return [
        this.insurance,
        this.externalLaboratory,
        this.hospitalSystems
      ].map(({ channel, status, adapterRegistered, note }) => ({
        channel,
        status,
        adapterRegistered,
        note
      }));
    }
  };

  function makeReference(resourceType, id, display) {
    if (!SUPPORTED_RESOURCE_TYPES.includes(resourceType) || !id) {
      throw new Error(`Invalid FHIR reference: ${resourceType}/${id}`);
    }
    const ref = { reference: `${resourceType}/${id}` };
    if (display) ref.display = String(display);
    return ref;
  }

  function parseReference(refObj) {
    const raw = typeof refObj === "string" ? refObj : (refObj && refObj.reference);
    if (!raw || !raw.includes("/")) return null;
    const [resourceType, id] = raw.split("/");
    if (!resourceType || !id) return null;
    return { resourceType, id };
  }

  function makeMeta(versionId = "1", source = "medora-internal", lastUpdated) {
    return {
      versionId: String(versionId),
      lastUpdated: lastUpdated || new Date().toISOString(),
      source
    };
  }

  function generateId(resourceType, sequence) {
    const prefix = ID_PREFIXES[resourceType] || "RES";
    return `${prefix}-${String(sequence).padStart(4, "0")}`;
  }

  /**
   * Required top-level fields and reference paths for structural validation.
   */
  const RESOURCE_RULES = {
    Patient: {
      required: ["resourceType", "id", "meta", "identifier", "name", "gender", "birthDate"],
      refs: []
    },
    Appointment: {
      required: ["resourceType", "id", "meta", "status", "start", "end", "participant"],
      refs: ["participant[].actor"]
    },
    ServiceRequest: {
      required: ["resourceType", "id", "meta", "status", "intent", "category", "code", "subject"],
      refs: ["subject"]
    },
    Observation: {
      required: ["resourceType", "id", "meta", "status", "category", "code", "subject", "effectiveDateTime"],
      refs: ["subject", "basedOn[]"]
    },
    DiagnosticReport: {
      required: ["resourceType", "id", "meta", "status", "category", "code", "subject", "result"],
      refs: ["subject", "basedOn[]", "result[]"]
    },
    Medication: {
      required: ["resourceType", "id", "meta", "code", "status"],
      refs: []
    },
    MedicationRequest: {
      required: ["resourceType", "id", "meta", "status", "intent", "medicationReference", "subject"],
      refs: ["subject", "medicationReference"]
    }
  };

  function _extractRefs(resource, pathSpec) {
    if (!resource || !pathSpec) return [];
    const parts = pathSpec.split(".");
    let current = [resource];
    for (const part of parts) {
      const isArray = part.endsWith("[]");
      const key = isArray ? part.slice(0, -2) : part;
      const next = [];
      for (const node of current) {
        if (!node || node[key] === undefined || node[key] === null) continue;
        if (isArray && Array.isArray(node[key])) {
          next.push(...node[key]);
        } else if (!isArray) {
          next.push(node[key]);
        }
      }
      current = next;
    }
    return current.filter(Boolean);
  }

  function validateResource(resource) {
    const errors = [];
    if (!resource || typeof resource !== "object") {
      return { valid: false, errors: ["Resource must be an object."] };
    }
    const rule = RESOURCE_RULES[resource.resourceType];
    if (!rule) {
      return { valid: false, errors: [`Unsupported resourceType: ${resource.resourceType}`] };
    }
    for (const field of rule.required) {
      const val = resource[field];
      if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
        errors.push(`Missing required field '${field}' on ${resource.resourceType}/${resource.id || "unknown"}`);
      }
    }
    return { valid: errors.length === 0, errors };
  }

  /**
   * Checks cross-resource referential integrity across an entire in-memory store.
   * Store format: { Patient: [...], Appointment: [...], ... }
   */
  function validateStoreIntegrity(store) {
    const idIndex = new Map();
    const schemaErrors = [];
    const brokenRefs = [];
    let totalResources = 0;
    let totalRefsChecked = 0;

    for (const type of SUPPORTED_RESOURCE_TYPES) {
      const list = Array.isArray(store[type]) ? store[type] : [];
      for (const res of list) {
        totalResources++;
        const key = `${res.resourceType}/${res.id}`;
        if (idIndex.has(key)) {
          schemaErrors.push(`Duplicate resource ID detected: ${key}`);
        }
        idIndex.set(key, res);

        const check = validateResource(res);
        if (!check.valid) {
          schemaErrors.push(...check.errors);
        }
      }
    }

    for (const type of SUPPORTED_RESOURCE_TYPES) {
      const rule = RESOURCE_RULES[type];
      const list = Array.isArray(store[type]) ? store[type] : [];
      for (const res of list) {
        for (const refPath of rule.refs) {
          const refObjs = _extractRefs(res, refPath);
          for (const refObj of refObjs) {
            const parsed = parseReference(refObj);
            if (!parsed) continue;
            // Only validate internal references pointing to supported clinical resource types.
            if (!SUPPORTED_RESOURCE_TYPES.includes(parsed.resourceType)) continue;
            totalRefsChecked++;
            const targetKey = `${parsed.resourceType}/${parsed.id}`;
            if (!idIndex.has(targetKey)) {
              brokenRefs.push({
                source: `${res.resourceType}/${res.id}`,
                path: refPath,
                target: targetKey
              });
            }
          }
        }
      }
    }

    return {
      fhirVersion: FHIR_VERSION,
      valid: schemaErrors.length === 0 && brokenRefs.length === 0,
      totalResources,
      totalRefsChecked,
      schemaErrors,
      brokenRefs,
      checkedAt: new Date().toISOString()
    };
  }

  /**
   * Categorize an Observation resource (vital-signs vs laboratory vs other).
   */
  function getObservationKind(obs) {
    if (!obs || obs.resourceType !== "Observation") return "unknown";
    const codings = (obs.category || []).flatMap(c => c.coding || []);
    if (codings.some(c => c.code === "vital-signs")) return "vital-signs";
    if (codings.some(c => c.code === "laboratory")) return "laboratory";
    return "other";
  }

  global.CoreFhirSchema = {
    FHIR_VERSION,
    DOMAIN_RESOURCE_MAP,
    SUPPORTED_RESOURCE_TYPES,
    ID_PREFIXES,
    Core5DependencyBoundary,
    IntegrationBoundaries,
    makeReference,
    parseReference,
    makeMeta,
    generateId,
    validateResource,
    validateStoreIntegrity,
    getObservationKind
  };
})(window);
