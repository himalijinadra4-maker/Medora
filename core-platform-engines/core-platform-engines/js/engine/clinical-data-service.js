/**
 * CORE-P1-001 — INTERNAL CLINICAL DATA SERVICE
 * Module ID: CORE-P1-001 | Priority: High | Phase: P1-F | Owner: Platform Architecture Team
 *
 * Strictly INTERNAL service layer for Medora portals and background engines.
 * Does NOT expose any public FHIR REST endpoints.
 */

(function (global) {
  "use strict";

  const MODULE_META = Object.freeze({
    id: "CORE-P1-001",
    name: "FHIR-Compatible Internal Data Model",
    priority: "High",
    phase: "P1-F",
    owner: "Platform Architecture Team",
    fhirVersion: "4.0.1",
    publicEndpointsExposed: false,
    hasDedicatedUI: false
  });

  function _clone(obj) {
    return obj === undefined ? undefined : JSON.parse(JSON.stringify(obj));
  }

  function _getStore() {
    if (!global.CoreSyncEngine) {
      throw new Error("CoreSyncEngine is not initialized.");
    }
    return global.CoreSyncEngine.getCache();
  }

  const ClinicalDataService = {
    meta: MODULE_META,
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      if (global.CoreSyncEngine && global.CoreMockDataProvider) {
        global.CoreSyncEngine.init(global.CoreMockDataProvider);
      }
      return this;
    },

    /**
     * Read a single FHIR R4 resource from the internal cache.
     */
    getResource(resourceType, id) {
      if (!global.CoreFhirSchema.SUPPORTED_RESOURCE_TYPES.includes(resourceType)) {
        return null;
      }
      const list = _getStore()[resourceType] || [];
      const found = list.find(r => r.id === id);
      return found ? _clone(found) : null;
    },

    /**
     * List resources of a given FHIR R4 resource type with optional filter function.
     */
    listResources(resourceType, predicate) {
      if (!global.CoreFhirSchema.SUPPORTED_RESOURCE_TYPES.includes(resourceType)) {
        return [];
      }
      const list = _getStore()[resourceType] || [];
      const filtered = typeof predicate === "function" ? list.filter(predicate) : list;
      return _clone(filtered);
    },

    /**
     * Retrieve a patient-centered internal clinical bundle with all related resources.
     */
    getPatientBundle(patientId) {
      const store = _getStore();
      const patient = (store.Patient || []).find(p => p.id === patientId);
      if (!patient) return null;
      const patientRef = `Patient/${patientId}`;

      const appointments = (store.Appointment || []).filter(a =>
        (a.participant || []).some(p => p.actor && p.actor.reference === patientRef)
      );
      const labOrders = (store.ServiceRequest || []).filter(sr =>
        sr.subject && sr.subject.reference === patientRef
      );
      const allObservations = (store.Observation || []).filter(o =>
        o.subject && o.subject.reference === patientRef
      );
      const labObservations = allObservations.filter(o =>
        global.CoreFhirSchema.getObservationKind(o) === "laboratory"
      );
      const vitalSigns = allObservations.filter(o =>
        global.CoreFhirSchema.getObservationKind(o) === "vital-signs"
      );
      const diagnosticReports = (store.DiagnosticReport || []).filter(dr =>
        dr.subject && dr.subject.reference === patientRef
      );
      const medicationRequests = (store.MedicationRequest || []).filter(mr =>
        mr.subject && mr.subject.reference === patientRef
      );
      const medIds = new Set(
        medicationRequests
          .map(mr => global.CoreFhirSchema.parseReference(mr.medicationReference))
          .filter(Boolean)
          .map(r => r.id)
      );
      const medications = (store.Medication || []).filter(m => medIds.has(m.id));

      return _clone({
        resourceType: "Bundle",
        type: "collection",
        internalOnly: true,
        patient,
        appointments,
        labOrders,
        labResults: {
          observations: labObservations,
          diagnosticReports
        },
        medications: {
          definitions: medications,
          requests: medicationRequests
        },
        vitalSigns
      });
    },

    /**
     * Write a validated FHIR R4 resource through the sync engine.
     * Blocked automatically when offline (read-only offline behavior).
     */
    writeResource(resourceType, resource) {
      if (!resource || resource.resourceType !== resourceType) {
        return { ok: false, reason: "type_mismatch", message: "Resource type mismatch." };
      }
      const validation = global.CoreFhirSchema.validateResource(resource);
      if (!validation.valid) {
        return { ok: false, reason: "validation_failed", errors: validation.errors };
      }
      return global.CoreSyncEngine.recordWrite(resourceType, resource);
    },

    /**
     * Validate structural schema and cross-resource reference integrity.
     */
    validateIntegrity() {
      return global.CoreFhirSchema.validateStoreIntegrity(_getStore());
    },

    /**
     * Counts per FHIR R4 resource type and per Medora clinical domain.
     */
    getResourceCounts() {
      const store = _getStore();
      const byType = {};
      for (const type of global.CoreFhirSchema.SUPPORTED_RESOURCE_TYPES) {
        byType[type] = Array.isArray(store[type]) ? store[type].length : 0;
      }
      const observations = store.Observation || [];
      const vitalCount = observations.filter(o => global.CoreFhirSchema.getObservationKind(o) === "vital-signs").length;
      const labObsCount = observations.filter(o => global.CoreFhirSchema.getObservationKind(o) === "laboratory").length;

      return {
        total: Object.values(byType).reduce((sum, n) => sum + n, 0),
        byType,
        byDomain: {
          patients: byType.Patient || 0,
          appointments: byType.Appointment || 0,
          labOrders: byType.ServiceRequest || 0,
          labResults: labObsCount + (byType.DiagnosticReport || 0),
          medications: (byType.Medication || 0) + (byType.MedicationRequest || 0),
          vitalSigns: vitalCount
        }
      };
    },

    /**
     * Combined internal status snapshot used by the Dashboard overview.
     */
    getEngineStatus() {
      const counts = this.getResourceCounts();
      const integrity = this.validateIntegrity();
      const sync = global.CoreSyncEngine ? global.CoreSyncEngine.getStatus() : null;
      const core5 = global.CoreFhirSchema.Core5DependencyBoundary.getStatus();
      const integrations = global.CoreFhirSchema.IntegrationBoundaries.getSummary();

      return {
        module: MODULE_META,
        counts,
        integrity,
        sync,
        core5,
        integrations
      };
    },

    /**
     * Internal-only read snapshot (never exposed over HTTP/public FHIR endpoints).
     */
    exportInternalSnapshot() {
      return _clone({
        module: MODULE_META.id,
        fhirVersion: MODULE_META.fhirVersion,
        internalOnly: true,
        mode: global.CoreSyncEngine ? global.CoreSyncEngine.getStatus().mode : "mock-demo",
        exportedAt: new Date().toISOString(),
        resources: _getStore()
      });
    },

    /**
     * Search across internal FHIR resources for the header Ctrl+K quick search.
     */
    searchInternal(query) {
      const q = String(query || "").trim().toLowerCase();
      if (!q) return [];
      const store = _getStore();
      const hits = [];

      (store.Patient || []).forEach(p => {
        const name = p.name && p.name[0] ? `${(p.name[0].given || []).join(" ")} ${p.name[0].family || ""}`.trim() : p.id;
        const mrn = p.identifier && p.identifier[0] ? p.identifier[0].value : "";
        if (`${p.id} ${name} ${mrn}`.toLowerCase().includes(q)) {
          hits.push({ resourceType: "Patient", id: p.id, title: name, subtitle: `Patient/${p.id} · ${mrn}` });
        }
      });

      (store.Appointment || []).forEach(a => {
        const txt = `${a.id} ${a.description || ""} ${a.status || ""}`;
        if (txt.toLowerCase().includes(q)) {
          hits.push({ resourceType: "Appointment", id: a.id, title: a.description || a.id, subtitle: `Appointment/${a.id} · ${a.status}` });
        }
      });

      (store.ServiceRequest || []).forEach(sr => {
        const label = sr.code && sr.code.text ? sr.code.text : sr.id;
        if (`${sr.id} ${label} ${sr.status}`.toLowerCase().includes(q)) {
          hits.push({ resourceType: "ServiceRequest", id: sr.id, title: label, subtitle: `ServiceRequest/${sr.id} · ${sr.status}` });
        }
      });

      (store.Observation || []).forEach(o => {
        const label = o.code && o.code.text ? o.code.text : o.id;
        const kind = global.CoreFhirSchema.getObservationKind(o);
        if (`${o.id} ${label} ${kind}`.toLowerCase().includes(q)) {
          hits.push({ resourceType: "Observation", id: o.id, title: label, subtitle: `Observation/${o.id} · ${kind}` });
        }
      });

      (store.DiagnosticReport || []).forEach(dr => {
        const label = dr.code && dr.code.text ? dr.code.text : dr.id;
        if (`${dr.id} ${label} ${dr.conclusion || ""}`.toLowerCase().includes(q)) {
          hits.push({ resourceType: "DiagnosticReport", id: dr.id, title: label, subtitle: `DiagnosticReport/${dr.id} · ${dr.status}` });
        }
      });

      (store.Medication || []).forEach(m => {
        const label = m.code && m.code.text ? m.code.text : m.id;
        if (`${m.id} ${label}`.toLowerCase().includes(q)) {
          hits.push({ resourceType: "Medication", id: m.id, title: label, subtitle: `Medication/${m.id} · ${m.status}` });
        }
      });

      (store.MedicationRequest || []).forEach(mr => {
        const label = (mr.medicationReference && mr.medicationReference.display) || mr.id;
        if (`${mr.id} ${label} ${mr.status}`.toLowerCase().includes(q)) {
          hits.push({ resourceType: "MedicationRequest", id: mr.id, title: label, subtitle: `MedicationRequest/${mr.id} · ${mr.status}` });
        }
      });

      return hits.slice(0, 8);
    }
  };

  global.CoreClinicalService = ClinicalDataService;
})(window);
