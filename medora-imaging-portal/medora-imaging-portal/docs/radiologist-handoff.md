# MEDORA Imaging handoff

Use [imaging-shared-data.json](../data/imaging-shared-data.json) as the 4 December 2026 fictional seed snapshot for the Radiologist Portal. The Imaging demo runs from the corresponding seed in js/data.js and saves workstation edits locally. The snapshot contains the original seed identities and omits document bodies, image bytes, and diagnostic findings. A later workstation change does not update the snapshot.

## Keys and ownership

| Record | Stable key and relationships | Owner |
| --- | --- | --- |
| Facility / department | Facility ID and department ID identify the organization and operational scope | Facility Administrator |
| Patient / encounter | Patient ID is the primary join. Local MRN and Universal Medora ID identify the patient in their respective scopes. Encounter ID links the patient and facility to the visit | Reception and patient registry |
| Order | Imaging Order ID links the patient, encounter, referring doctor, and any requesting nurse. Preserve the original nurse identity after authorization | Doctor and authorized Nurse workflow |
| Appointment | Appointment ID links the same order and patient with a date, room and technician. Preserve the ID when rescheduling | Imaging |
| Examination / study | Examination ID identifies the examination represented in the seed by EXAM- plus the existing Study ID. Study ID identifies the acquisition and stays fixed through transfer, assignment, and reporting | Imaging |
| PACS and series | PACS reference identifies the transferred study. Series references join via Study ID. Seed file IDs are demonstration references | PACS integration |
| Radiologist assignment | Study ID and assigned Radiologist ID identify the handoff | Imaging |
| Report | Report ID and version belong to a study. Version is null where the source did not supply it | Radiologist |
| Critical alert | Alert ID links to the order and, when verified, the study. Two legacy source alerts retain their historical reference in legacyStudyReference and have no resolved Study ID | Radiologist and clinical acknowledgement workflow |
| Billing | Invoice number and service reference join to the imaging order and encounter | Billing |
| Consent | Consent ID joins the patient and applicable orders. A separate access request carries requester, department, order, encounter, procedure, category, decision, and expiry | Patient consent workflow |

## Seed study worklist

The seed uses one St. Jude facility and Radiology & Imaging department for the studies below. Examination IDs are EXAM- followed by the listed Study ID. The JSON contains the clinical indications, modality, referring and assigned professional IDs, and consent links.

| Study | Patient / patient ID / MRN | Encounter / order | Examination / priority | Referrer / assignment | Date | PACS / series | Reporting / report ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| STD-2026-401 | David Kim / P-10419 / MRN-10419 | ENC-OPD-2026-103 / IMG-ORD-2026-103 | Chest X-Ray follow-up / Routine | Sarah Bennett / RAD-01 | 2026-12-04 | — | Not Ready |
| STD-2026-402 | Marcus Vance / P-10294 / MRN-10294 | ENC-IPD-2026-101 / IMG-ORD-2026-101 | CT pulmonary angiography / Urgent | Sarah Bennett / RAD-01 | 2026-12-04 | — / FIL-101 | Not Ready / CF-2026-901 alert linked |
| STD-2026-403 | Samuel Mensah / P-10822 / MRN-10822 | ENC-OPD-2026-106 / IMG-ORD-2026-106 | Right knee X-Ray / Routine | Michael Taylor / RAD-02 | 2026-12-04 | PACS-STD-2026-403 / FIL-102 | Ready for Reporting |
| STD-2026-404 | Elena Rostova / P-10382 / MRN-10382 | ENC-OPD-2026-099 / IMG-ORD-2026-099 | Prior cervical spine MRI / Routine | Emily Stone / RAD-02 | 2026-12-03 | PACS-STD-2026-404 / FIL-103 | Pending Verification / RPT-2026-502 |
| STD-2026-405 | Olivia Wilson / P-10711 / MRN-10711 | ENC-OPD-2026-105 / IMG-ORD-2026-105 | Neck and parathyroid ultrasound / Routine | Sarah Bennett / RAD-01 | 2026-12-03 | PACS-STD-2026-405 / FIL-104 | Final / RPT-2026-501 |
| STD-2026-409 | Unknown Emergency Patient / TEMP-ER-2026-01 / TEMP-ER-2026-01 | ENC-ER-2026-901 / IMG-ORD-2026-109 | Emergency head and C-spine CT / STAT | Michael Taylor / RAD-01 | 2026-12-04 | — | Not Ready |

RAD-01 is Dr. Karen Zhao and RAD-02 is Dr. Kwame Boateng. The seed includes no transferred In Progress, Draft, or Addendum records. The unfinished scan with preliminary data remains Not Ready.

## Status and integration contract

- Acquisition stages are Awaiting Scan, In Progress, and Completed Scan. Image quality is Not Reviewed, Needs Review, or Passed. PACS is Pending, Failed, or Transferred. A failed attempt can be retried against the same Study ID. Only a completed, quality-approved, transferred study enters the reporting worklist.
- Reporting stages are Not Ready, Ready for Reporting, In Progress, Draft, Pending Verification, Final, and Addendum. The Radiologist service supplies subsequent reporting state, verified timestamps, signed report references, and amendments. Imaging consumes these events and tracks progress.
- Access requests can be Pending, Approved, Rejected, Expired, or Revoked. An approved decision is evaluated against the specific professional, department, patient, encounter, order, task, data categories, and expiry. Procedure consent and clinical-record access are distinct. Evaluate access independently for each Radiologist.
- The browser demo stores fictional records and simulated workflow events. Production needs authenticated registry and ordering APIs, signed consent decisions, server-enforced role and task authorization, durable audit and notifications, equipment and roster availability, billing and invoice events, DICOM/PACS transfer receipts and series identifiers, and authenticated Radiologist assignment, report and acknowledgement events. Independent deployments need a shared service or explicit API exchange.
- Keep concurrent scheduling and assignment operations atomic. Deduplicate PACS acknowledgements and external events by source event ID. Retain source timestamps, versions, and actor IDs for audit. A simulated transfer or acknowledgement has no external delivery or clinical authority.
