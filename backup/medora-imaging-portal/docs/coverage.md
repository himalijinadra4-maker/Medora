# MEDORA Imaging coverage and verification

## Local demonstration

Run `node server.js` and open `http://localhost:8686`. The demo coordinator is IMG-2026-018 and the technician is IMG-2026-019. Both initially use Imaging2026! and demo verification code 482910. Technician sign-in opens the assigned worklist. Password updates are scoped to the current browser session.

The existing MEDORA logo, grayscale shell, component and form styles, profile, settings and support layouts were reused. Doctor, Reception, Billing and Facility Administrator are available as sibling projects. The shell and consent patterns were compared with the available implementations, including Doctor and Reception consent screens. Nurse and Pharmacy project sources and separate brief and swimlane files were unavailable in the workspace. The two supplied specifications drove this implementation.

## Original client coverage

| Requirement | Imaging page | Coverage | Functional evidence | Required integration |
| --- | --- | --- | --- | --- |
| IMG-P1-001 Authentication | Login, registration, recovery, Settings | Partial | Coordinator sign-in, logout, technician demo MFA and role restriction checked in a browser | Identity provider, approval, MFA, OTP and password services |
| IMG-P1-002 Staff Profile | Profile, top bar | Implemented in demo | Profile renders. Editing workflow retained | Facility staff registry |
| IMG-P1-003 Dashboard | Dashboard | Implemented in demo | Browser navigation and linked metric rendering passed. Individual card targets need a browser pass | Registry and operational events |
| IMG-P1-004 Appointment Management | Appointments, Calendar, Check-in & Preparation | Implemented in demo | Schedule, reschedule, cancellation, and check-in passed through page handlers. Walk-in UI retained | Shared schedule, availability, and Reception |
| IMG-P1-005 Patient Verification | Check-in & Preparation | Partial | Identity, order, preparation and procedure-consent verification passed for a doctor order. Procedure policy and external consent confirmation remain dependencies | Registry, approved protocols, and consent service |
| IMG-P1-006 Critical Findings | Messages & Alerts → Priority Alerts | Partial | Existing alert list renders. Operational notification, escalation, and history use linked alert IDs | External alert receipt, verified clinician acknowledgements |
| IMG-P1-007 Patient Information | Linked Patient Details, Imaging Order Details | Partial | Scoped grant and negative cases tested. Full per-field browser verification pending | Master patient index and server-side category filtering |
| IMG-P1-008 Doctor Communication | Clarify Order, Messages & Alerts | Partial | Existing linked conversation flow retained. External delivery and full interaction test pending | Doctor messaging |
| IMG-P1-009 Patient Communication | Messages & Alerts, appointment notifications | Partial | Existing templates retained and local notifications tested. External delivery pending | Patient messaging and report-publication events |
| IMG-P1-010 Billing Status | Billing Coordination | Partial | Linked billing record produced at scan completion. Billing screen renders | Billing-owned invoice, price, credit, payment and IPD events |
| IMG-P1-011 Reports | Reports, Radiologist Coordination | Partial | Tracking readiness and report state joins passed. Operational report screen renders and turnaround uses recorded timestamps. Filter and export browser pass pending | Signed report and finalization events |
| IMG-P1-012 Notifications | Top bar, Messages & Alerts | Partial | PACS and consent notifications asserted. All top-bar routes and unread interactions need browser verification | Authenticated notification delivery |
| IMG-P1-013 Audit Log | Settings → Audit Logs | Partial | Consent request and handoff events asserted. Audit is local browser data | Durable append-only audit and retention |
| IMG-P1-014 Settings | Settings | Implemented in demo | Settings renders. Password handling updated. Preference and interaction browser pass pending | Identity and centrally managed preferences |

## Latest Imaging and consent requirements

| Screen | Local disposition and verification |
| --- | --- |
| Dashboard | Added Total Orders, Scans In Progress, Patients Waiting and Equipment Availability. Render smoke passed |
| Imaging Orders | Added receipt, verification, nurse source, authorization and filters. Doctor and nurse gates passed |
| Appointments | Schedule, reschedule, cancel, history, and seven-day calendar. Core handlers passed |
| Check-in & Preparation | Dedicated queue route with procedure consent and separate clinical access display. Current workflow supports verification after arrival. Pre-arrival preparation workflow remains partial |
| Technician Worklist | Assigned examinations and priority indicators. Role scope tested. Technician shift and modality credential enforcement remain partial |
| Scan Management | Existing acquisition workspace and preview, with a separate quality and simulated PACS step. Completion and transfer failure/retry passed |
| Equipment Management | Room availability, reservations, occupancy and maintenance state. Scheduling uses room compatibility and slot conflict checks. Equipment registration and maintenance scheduling remain partial |
| Radiologist Coordination | Study assignment, readiness, and read-only report tracking. Study ID continuity passed. Live handoff and reporting event ingestion remain pending |
| Messages & Alerts | Messaging, templates, notifications and priority alerts. Render smoke passed. External communication and acknowledgements remain pending |
| Billing Coordination | Existing coordination view and pricing-linked service completion. Record linkage passed |
| Reports | Existing report outputs retained and timestamp calculations corrected. Full export and advanced filter verification pending |
| Staff Management | Configured coordinator, technician and radiologist roster views with workloads and operational links. Shift availability and credential synchronization remain pending |
| Consent Management | Separate governance screen, pending requests and decision status filters, links from orders and verification. Request, scope, expiry, revocation, masking gates and audit/notification behavior tested. Live approval, rejection, revocation and their audit events depend on the authorized consent service |
| Settings | Existing layout and audit history retained. Render smoke passed |
| Help & Support | Existing layout and support workflows retained. Render smoke passed |

## Verification scope

Run `node --test tests/workflow.test.js`. Eight tests cover order receipt and verification, scheduling through billing linkage, appointment changes, nurse authorization gating, simulated PACS quality and failure/retry, same-study handoff and persistence, scoped consent requests and approval enforcement, authentication gate, representative screen rendering, and canonical seed consistency. These tests invoke application handlers with a small DOM test fixture. A local browser pass opened all 15 sidebar routes and checked their active highlights. Coordinator sign-in, logout, technician demo MFA, the technician restriction on Imaging Orders, sidebar collapse and expansion, and submission of a fictional consent request were observed. The browser reported no console errors on the checked paths. Exhaustive interactive coverage, responsive layout, and live integration testing remain open.

## Modified files

- Shell and routing — index.html, js/app.js, js/router.js, js/components.js.
- Store, seed, and operational logic — js/store.js, js/data.js, js/workflow.js.
- Page changes — js/pages/auth.js, dashboard.js, imaging-orders.js, appointments.js, patients.js, imaging-reports.js, billing-status.js, critical-findings.js, messages-alerts.js, consent-management.js, reports.js, and settings.js.
- Deliverables — [shared dataset](../data/imaging-shared-data.json), [Radiologist handoff](radiologist-handoff.md), and [workflow tests](../tests/workflow.test.js).
