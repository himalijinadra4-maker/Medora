/**
 * CORE-P1-001 — MOCK DATA PROVIDER (DEMO ONLY)
 * Clearly separated from production integration adapters.
 *
 * Provides a realistic, referentially consistent FHIR R4 server snapshot
 * covering all 6 mapped clinical domains:
 *  - Patient -> Patient
 *  - Appointments -> Appointment
 *  - Lab Orders -> ServiceRequest
 *  - Lab Results -> Observation & DiagnosticReport
 *  - Medications -> Medication & MedicationRequest
 *  - Vital Signs -> Observation (category: vital-signs)
 *
 * No public FHIR endpoints are exposed.
 */

(function (global) {
  "use strict";

  const PROVIDER_MODE = "mock-demo";

  /**
   * Builds a deep-cloned FHIR R4 server snapshot so mutations never corrupt the seed.
   */
  function buildServerSeed() {
    const baseTime = "2026-12-21T08:00:00Z";

    return {
      Patient: [
        {
          resourceType: "Patient",
          id: "PAT-1001",
          meta: { versionId: "3", lastUpdated: "2026-12-21T08:15:00Z", source: "mock-server" },
          identifier: [{ system: "urn:medora:mrn", value: "MRN-2026-1001" }],
          active: true,
          name: [{ use: "official", family: "Patel", given: ["Aarav"] }],
          gender: "male",
          birthDate: "1984-05-14",
          telecom: [{ system: "phone", value: "+91-98200-10001", use: "mobile" }],
          managingOrganization: { display: "Medora Hospital" }
        },
        {
          resourceType: "Patient",
          id: "PAT-1002",
          meta: { versionId: "2", lastUpdated: "2026-12-21T08:10:00Z", source: "mock-server" },
          identifier: [{ system: "urn:medora:mrn", value: "MRN-2026-1002" }],
          active: true,
          name: [{ use: "official", family: "Nair", given: ["Priya"] }],
          gender: "female",
          birthDate: "1991-11-03",
          telecom: [{ system: "phone", value: "+91-98200-10002", use: "mobile" }],
          managingOrganization: { display: "Medora Hospital" }
        },
        {
          resourceType: "Patient",
          id: "PAT-1003",
          meta: { versionId: "2", lastUpdated: "2026-12-21T07:55:00Z", source: "mock-server" },
          identifier: [{ system: "urn:medora:mrn", value: "MRN-2026-1003" }],
          active: true,
          name: [{ use: "official", family: "Mehta", given: ["Rohan"] }],
          gender: "male",
          birthDate: "1968-02-27",
          telecom: [{ system: "phone", value: "+91-98200-10003", use: "mobile" }],
          managingOrganization: { display: "Medora Hospital" }
        }
      ],

      Appointment: [
        {
          resourceType: "Appointment",
          id: "APT-2001",
          meta: { versionId: "2", lastUpdated: "2026-12-21T08:20:00Z", source: "mock-server" },
          status: "booked",
          serviceCategory: [{ coding: [{ system: "urn:medora:dept", code: "CARD", display: "Cardiology" }] }],
          description: "Follow-up lipid and blood pressure review",
          start: "2026-12-21T09:30:00Z",
          end: "2026-12-21T10:00:00Z",
          participant: [
            { actor: { reference: "Patient/PAT-1001", display: "Aarav Patel" }, status: "accepted" }
          ]
        },
        {
          resourceType: "Appointment",
          id: "APT-2002",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "arrived",
          serviceCategory: [{ coding: [{ system: "urn:medora:dept", code: "GENMED", display: "General Medicine" }] }],
          description: "HbA1c and endocrine consultation",
          start: "2026-12-21T10:15:00Z",
          end: "2026-12-21T10:45:00Z",
          participant: [
            { actor: { reference: "Patient/PAT-1002", display: "Priya Nair" }, status: "accepted" }
          ]
        },
        {
          resourceType: "Appointment",
          id: "APT-2003",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "booked",
          serviceCategory: [{ coding: [{ system: "urn:medora:dept", code: "PULM", display: "Pulmonology" }] }],
          description: "Routine respiratory check",
          start: "2026-12-21T11:00:00Z",
          end: "2026-12-21T11:30:00Z",
          participant: [
            { actor: { reference: "Patient/PAT-1003", display: "Rohan Mehta" }, status: "accepted" }
          ]
        }
      ],

      ServiceRequest: [
        {
          resourceType: "ServiceRequest",
          id: "SR-3001",
          meta: { versionId: "2", lastUpdated: "2026-12-21T08:05:00Z", source: "mock-server" },
          status: "completed",
          intent: "order",
          priority: "routine",
          category: [{ coding: [{ system: "http://snomed.info/sct", code: "108252007", display: "Laboratory procedure" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "24331-1", display: "Lipid Panel" }], text: "Lipid Panel" },
          subject: { reference: "Patient/PAT-1001", display: "Aarav Patel" },
          authoredOn: "2026-12-20T09:00:00Z"
        },
        {
          resourceType: "ServiceRequest",
          id: "SR-3002",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "active",
          intent: "order",
          priority: "urgent",
          category: [{ coding: [{ system: "http://snomed.info/sct", code: "108252007", display: "Laboratory procedure" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "4548-4", display: "Hemoglobin A1c" }], text: "HbA1c" },
          subject: { reference: "Patient/PAT-1002", display: "Priya Nair" },
          authoredOn: "2026-12-21T07:30:00Z"
        },
        {
          resourceType: "ServiceRequest",
          id: "SR-3003",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "completed",
          intent: "order",
          priority: "routine",
          category: [{ coding: [{ system: "http://snomed.info/sct", code: "108252007", display: "Laboratory procedure" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "58410-2", display: "CBC panel - Blood" }], text: "Complete Blood Count" },
          subject: { reference: "Patient/PAT-1003", display: "Rohan Mehta" },
          authoredOn: "2026-12-20T14:00:00Z"
        }
      ],

      Observation: [
        // Lab Results Observations
        {
          resourceType: "Observation",
          id: "OBS-4001",
          meta: { versionId: "2", lastUpdated: "2026-12-21T08:12:00Z", source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "2093-3", display: "Total Cholesterol" }], text: "Total Cholesterol" },
          subject: { reference: "Patient/PAT-1001", display: "Aarav Patel" },
          basedOn: [{ reference: "ServiceRequest/SR-3001" }],
          effectiveDateTime: "2026-12-21T06:45:00Z",
          valueQuantity: { value: 192, unit: "mg/dL", system: "http://unitsofmeasure.org", code: "mg/dL" }
        },
        {
          resourceType: "Observation",
          id: "OBS-4002",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "13457-7", display: "LDL Cholesterol" }], text: "LDL Cholesterol" },
          subject: { reference: "Patient/PAT-1001", display: "Aarav Patel" },
          basedOn: [{ reference: "ServiceRequest/SR-3001" }],
          effectiveDateTime: "2026-12-21T06:45:00Z",
          valueQuantity: { value: 112, unit: "mg/dL", system: "http://unitsofmeasure.org", code: "mg/dL" }
        },
        {
          resourceType: "Observation",
          id: "OBS-4003",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "718-7", display: "Hemoglobin" }], text: "Hemoglobin" },
          subject: { reference: "Patient/PAT-1003", display: "Rohan Mehta" },
          basedOn: [{ reference: "ServiceRequest/SR-3003" }],
          effectiveDateTime: "2026-12-21T07:05:00Z",
          valueQuantity: { value: 13.8, unit: "g/dL", system: "http://unitsofmeasure.org", code: "g/dL" }
        },
        // Vital Signs Observations
        {
          resourceType: "Observation",
          id: "OBS-4101",
          meta: { versionId: "1", lastUpdated: "2026-12-21T08:18:00Z", source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs", display: "Vital Signs" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "85354-9", display: "Blood pressure panel" }], text: "Blood Pressure" },
          subject: { reference: "Patient/PAT-1001", display: "Aarav Patel" },
          effectiveDateTime: "2026-12-21T08:10:00Z",
          component: [
            {
              code: { coding: [{ system: "http://loinc.org", code: "8480-6", display: "Systolic blood pressure" }] },
              valueQuantity: { value: 124, unit: "mmHg", system: "http://unitsofmeasure.org", code: "mm[Hg]" }
            },
            {
              code: { coding: [{ system: "http://loinc.org", code: "8462-4", display: "Diastolic blood pressure" }] },
              valueQuantity: { value: 80, unit: "mmHg", system: "http://unitsofmeasure.org", code: "mm[Hg]" }
            }
          ]
        },
        {
          resourceType: "Observation",
          id: "OBS-4102",
          meta: { versionId: "1", lastUpdated: "2026-12-21T08:19:00Z", source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs", display: "Vital Signs" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "8867-4", display: "Heart rate" }], text: "Heart Rate" },
          subject: { reference: "Patient/PAT-1002", display: "Priya Nair" },
          effectiveDateTime: "2026-12-21T08:12:00Z",
          valueQuantity: { value: 76, unit: "beats/min", system: "http://unitsofmeasure.org", code: "/min" }
        },
        {
          resourceType: "Observation",
          id: "OBS-4103",
          meta: { versionId: "1", lastUpdated: "2026-12-21T08:21:00Z", source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs", display: "Vital Signs" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "2708-6", display: "Oxygen saturation" }], text: "SpO2" },
          subject: { reference: "Patient/PAT-1003", display: "Rohan Mehta" },
          effectiveDateTime: "2026-12-21T08:14:00Z",
          valueQuantity: { value: 98, unit: "%", system: "http://unitsofmeasure.org", code: "%" }
        }
      ],

      DiagnosticReport: [
        {
          resourceType: "DiagnosticReport",
          id: "DR-5001",
          meta: { versionId: "2", lastUpdated: "2026-12-21T08:13:00Z", source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0074", code: "LAB", display: "Laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "24331-1", display: "Lipid Panel" }], text: "Lipid Panel Report" },
          subject: { reference: "Patient/PAT-1001", display: "Aarav Patel" },
          basedOn: [{ reference: "ServiceRequest/SR-3001" }],
          effectiveDateTime: "2026-12-21T06:45:00Z",
          issued: "2026-12-21T07:40:00Z",
          result: [
            { reference: "Observation/OBS-4001", display: "Total Cholesterol" },
            { reference: "Observation/OBS-4002", display: "LDL Cholesterol" }
          ],
          conclusion: "Borderline lipid values; routine follow-up scheduled."
        },
        {
          resourceType: "DiagnosticReport",
          id: "DR-5002",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0074", code: "LAB", display: "Laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "58410-2", display: "CBC panel - Blood" }], text: "CBC Report" },
          subject: { reference: "Patient/PAT-1003", display: "Rohan Mehta" },
          basedOn: [{ reference: "ServiceRequest/SR-3003" }],
          effectiveDateTime: "2026-12-21T07:05:00Z",
          issued: "2026-12-21T07:50:00Z",
          result: [
            { reference: "Observation/OBS-4003", display: "Hemoglobin" }
          ],
          conclusion: "Hemoglobin within normal reference interval."
        }
      ],

      Medication: [
        {
          resourceType: "Medication",
          id: "MED-6001",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          code: { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "83367", display: "Atorvastatin 10 MG" }], text: "Atorvastatin 10 mg Tablet" },
          status: "active",
          form: { text: "Oral tablet" }
        },
        {
          resourceType: "Medication",
          id: "MED-6002",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          code: { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "860975", display: "Metformin 500 MG" }], text: "Metformin 500 mg Tablet" },
          status: "active",
          form: { text: "Oral tablet" }
        }
      ],

      MedicationRequest: [
        {
          resourceType: "MedicationRequest",
          id: "MRX-7001",
          meta: { versionId: "2", lastUpdated: "2026-12-21T08:16:00Z", source: "mock-server" },
          status: "active",
          intent: "order",
          medicationReference: { reference: "Medication/MED-6001", display: "Atorvastatin 10 mg Tablet" },
          subject: { reference: "Patient/PAT-1001", display: "Aarav Patel" },
          authoredOn: "2026-12-19T11:30:00Z",
          dosageInstruction: [{ text: "Take 1 tablet orally once nightly." }]
        },
        {
          resourceType: "MedicationRequest",
          id: "MRX-7002",
          meta: { versionId: "1", lastUpdated: baseTime, source: "mock-server" },
          status: "active",
          intent: "order",
          medicationReference: { reference: "Medication/MED-6002", display: "Metformin 500 mg Tablet" },
          subject: { reference: "Patient/PAT-1002", display: "Priya Nair" },
          authoredOn: "2026-12-18T10:00:00Z",
          dosageInstruction: [{ text: "Take 1 tablet orally twice daily with meals." }]
        }
      ]
    };
  }

  function _clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Mock provider contract. A future production adapter must implement the same
   * pullServerSnapshot() and pushChanges() methods against an internal backend API.
   */
  const MockDataProvider = {
    mode: PROVIDER_MODE,
    isMock: true,
    _serverState: buildServerSeed(),

    pullServerSnapshot() {
      return _clone(this._serverState);
    },

    /**
     * Simulate server receiving updates. Because server data takes priority,
     * any record whose incoming versionId is older than the server versionId
     * is rejected as a conflict and the server copy is returned.
     */
    pushChanges(pendingChanges = []) {
      const accepted = [];
      const conflicts = [];

      for (const change of pendingChanges) {
        const type = change.resourceType;
        const incoming = change.resource;
        if (!type || !incoming || !incoming.id) continue;

        if (!Array.isArray(this._serverState[type])) {
          this._serverState[type] = [];
        }
        const idx = this._serverState[type].findIndex(r => r.id === incoming.id);
        if (idx === -1) {
          const saved = _clone(incoming);
          saved.meta = Object.assign({}, saved.meta, {
            versionId: "1",
            lastUpdated: new Date().toISOString(),
            source: "mock-server"
          });
          this._serverState[type].push(saved);
          accepted.push({ resourceType: type, id: saved.id, action: "created" });
        } else {
          const serverRec = this._serverState[type][idx];
          const serverVer = parseInt((serverRec.meta && serverRec.meta.versionId) || "1", 10);
          const localVer = parseInt((incoming.meta && incoming.meta.versionId) || "0", 10);
          if (localVer < serverVer) {
            conflicts.push({
              resourceType: type,
              id: incoming.id,
              resolution: "server_wins",
              serverVersion: serverVer,
              localVersion: localVer,
              resolvedAt: new Date().toISOString()
            });
          } else {
            const saved = _clone(incoming);
            saved.meta = Object.assign({}, saved.meta, {
              versionId: String(serverVer + 1),
              lastUpdated: new Date().toISOString(),
              source: "mock-server"
            });
            this._serverState[type][idx] = saved;
            accepted.push({ resourceType: type, id: saved.id, action: "updated" });
          }
        }
      }

      return {
        accepted,
        conflicts,
        snapshot: _clone(this._serverState),
        syncedAt: new Date().toISOString()
      };
    },

    reset() {
      this._serverState = buildServerSeed();
    }
  };

  global.CoreMockDataProvider = MockDataProvider;
})(window);
