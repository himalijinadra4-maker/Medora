# Medora Nurse Portal — Comprehensive System Architecture & Module Analysis

> **Application URL:** [https://coruscating-cucurucho-37d7a4.netlify.app/#dashboard](https://coruscating-cucurucho-37d7a4.netlify.app/#dashboard)  
> **System Name:** Medora Hospital Management System (HMS) — Nurse Portal  
> **Architectural Pattern:** Modular Vanilla JavaScript (ES6+), Event-Driven Architecture, LocalStorage Persistence  
> **Design Language:** Monochrome Enterprise Clinical Design System (Matching Medora Reception Portal)  
> **Documentation Version:** 4.2.0 (Clinical Enterprise Grade)  

---

## 1. Executive Summary & Product Architecture

The **Medora Nurse Portal** is a production-grade, web-based clinical workspace engineered specifically for inpatient ward nurses, triage staff, charge nurses, and ambulatory care practitioners. It streamlines complex healthcare workflows, including patient triage, bedside vitals recording, electronic Medication Administration Record (eMAR), doctor order verification, phlebotomy/laboratory tracking, remote patient monitoring (RPM), SBAR shift handovers, and emergency clinical alerting.

The portal is organized into **10 Unified Primary Modules** (housing **25 distinct clinical sub-workspaces**) within a single cohesive, responsive application shell.

```
                              MEDORA NURSE PORTAL
                               [Global App Shell]
 ┌───────────────────────────────────────┬──────────────────────────────────────┐
 │ Top Header:                           │ Left Navigation Sidebar:             │
 │ • Hospital Facility Switcher          │ • 1. Dashboard (Nursing Overview)    │
 │ • Centered Global Search (Ctrl+K)     │ • 2. Patients & Clinical Records     │
 │ • On-Duty Shift Status Pill           │ • 3. Appointments & Queue            │
 │ • Emergency Notifications Bell        │ • 4. Clinical Care & Vitals          │
 │ • Nurse Profile & Session Switcher    │ • 5. Medication & Laboratory         │
 ├───────────────────────────────────────┤ • 6. Care Plans & Monitoring         │
 │ Main Dynamic Workspace (JS Hash Route)│ • 7. Tasks & Inpatient Care          │
 │ • Tab Controller (.portal-tabs)       │ • 8. Messages & Clinical Alerts      │
 │ • Dynamic Modals System (#modalBox)   │ • 9. Help & Clinical Support         │
 │ • Toast Alert Engine (#toastContainer)│ • 10. System & Nurse Settings        │
 └───────────────────────────────────────┴──────────────────────────────────────┘
```

---

## 2. Technology Stack & Design System

| Layer | Technologies / Libraries | Architectural Role |
| :--- | :--- | :--- |
| **Core Runtime** | HTML5, CSS3, Vanilla ES6+ JavaScript | Zero-build client runtime; instantly deployable via any static CDN (Netlify). |
| **Icons & Visuals** | [Lucide Icons CDN](https://unpkg.com/lucide) | Scalable SVG iconography configured dynamically via `lucide.createIcons()`. |
| **Data Visualization** | [Chart.js CDN](https://cdn.jsdelivr.net/npm/chart.js) | Interactive clinical time-series charts (Vitals trends, Blood Pressure curves, SpO2 levels). |
| **Typography** | Inter (`font-family: 'Inter', sans-serif`) | High-legibility clinical typography optimized for high information density. |
| **Persistence** | Browser `localStorage` (`medora_nurse_portal_data_v4`) | Full client-side offline persistence, transaction logging, and state recovery. |
| **Session Control** | `sessionStorage` (`medora_nurse_auth_session`) | Zero-friction evaluation mode with active nurse credentials (`Sarah Johnson, RN`). |

### The Monochrome Clinical Design System
Adhering to Medora's clinical ergonomics standard, the portal utilizes a clean high-contrast monochrome aesthetic:
* **Background Surface:** `#FAFAFA` (App canvas), `#FFFFFF` (Cards, panels, modal boxes).
* **Borders & Dividers:** High-definition `#E5E5E5` and `#D4D4D4` for crisp legibility in clinical lighting.
* **Semantic Clinical Badges:**
  * `.status-ready` / `.status-completed`: Normal observations and completed milestones.
  * `.status-pending` / `.status-waiting`: Pending interventions, vitals due, triage queue.
  * `.status-critical`: Emergency alerts, telemetry breaches, abnormal lab results, acute NEWS2 scores.
  * `.status-restricted`: HIPAA-restricted charts requiring Break-Glass consent.

---

## 3. Global Application Shell & Cross-Cutting Infrastructure

### 3.1. Routing & Sub-Routing Engine (`js/navigation.js`)
* **Hash-Based Client Router:** Listens to `window.location.hash`, supporting paths such as `#dashboard`, `#patients`, `#clinical-care/vitals`, `#tasks-inpatient/shift`, and query strings (e.g. `#patient-detail?id=PT-1001`).
* **Sub-Tab Navigation (`portal-tabs`):** Grouped modules render secondary navigation tabs dynamically without full page reloads.
* **Legacy Route Mapping:** Automatically converts legacy 25-route deep links into unified 10-module views:
  ```javascript
  "queue"         -> { page: "appointments-queue", tab: "queue" }
  "vitals"        -> { page: "clinical-care", tab: "vitals" }
  "medications"   -> { page: "medication-laboratory", tab: "medications" }
  "shift"         -> { page: "tasks-inpatient", tab: "shift" }
  "emergency"     -> { page: "messages-alerts", tab: "emergency" }
  ```
* **Real-Time Sidebar Badging:** Automatically updates badge counts across the sidebar (Assigned Patients, Live Queue, Overdue Vitals, Scheduled Meds, Pending Tasks, Critical Alerts).

### 3.2. Top Header Controls (`js/app.js`)
1. **Facility Switcher (`#hospitalSelect`):** Seamless multi-hospital switching between **City General Hospital** and **Medora Medical Center**. Switching dynamically filters patients, ward beds, doctors, and staff rosters.
2. **Global Omnibox Search (`Ctrl + K`):** Instant search over active patients, MRNs, bed assignments, and scheduled appointments with keyboard shortcuts (`Esc` to dismiss).
3. **Shift Duty Indicator:** Live badge reflecting the nurse's active shift status (`On Duty: 07:00 – 15:30 Day Shift`).
4. **Emergency Notification Bell & Drawer:** Live dropdown displaying unread clinical notifications with a single-click "Mark All Read" action.
5. **Nurse Profile Menu:** Quick profile overview for `Sarah Johnson, RN (NUR-1024)`, with direct links to Shift Info, Credentials, and Session Sign-Out.

### 3.3. Dialog & Notification Architecture
* **Global Modal Dialog (`#modalOverlay`):** Single reusable modal controller (`App.openModal(title, bodyHtml, footerHtml)`) supporting dynamic forms, validation, and multi-step dialogs.
* **Toast Notification Engine (`#toastContainer`):** Floating feedback toasts (`App.showToast(title, message, type)`) for clinical event confirmations (`success`, `info`, `warning`, `error`).

---

## 4. Deep-Dive Analysis of the 10 Primary Modules

```
===================================================================================
 MODULE 1: DASHBOARD (NURSING OVERVIEW) — `#dashboard`
===================================================================================
```
The central cockpit for the on-duty nurse, aggregating real-time clinical activity across the ward.

* **Priority Alert Banner:** Renders automatically at the top when any unacknowledged critical telemetry breach or patient alert is detected. Provides immediate inline "Acknowledge" and "Open Alerts Desk" triggers.
* **8 Clinical KPI Metric Cards:**
  1. *Today's Assigned Patients:* Inpatient caseload for the active ward.
  2. *Patients in Queue:* Triage queue count awaiting consultation.
  3. *Pending Nursing Tasks:* Outstanding shift tasks and checklists.
  4. *Medication Due:* Doses scheduled across the current shift round.
  5. *Vitals Pending:* Patients with overdue routine observation cycles.
  6. *Care Plan Follow-ups:* Active interventions requiring nurse assessment.
  7. *Assigned Appointments:* Outpatient clinic appointments scheduled today.
  8. *Critical Alerts:* Real-time telemetry breaches requiring immediate action.
* **Core Main Column (74% Grid):**
  * *Assigned Patients Quick Table:* Real-time bed, patient MRN, assigned physician, vitals status, and direct shortcuts to Record Vitals or View Details.
  * *Today's Assigned Appointments:* Scheduled times, physician, specialty, and status.
  * *Pending Nursing Tasks:* High-priority shift checklist items with inline "Start Task" / "Complete" action.
  * *Medication Administration Snapshot:* Immediate doses due with inline "Administer" modal.
* **Clinical Utility Sidebar (26% Grid):**
  * *Attention Required Widget:* Aggregated summary of overdue observations.
  * *Critical Patient Alerts Desk:* Live panic alerts with Acknowledge / Escalate triggers.
  * *Remote Monitoring (RPM) Feeds:* Bluetooth telemetry sync status for home/ward devices.
  * *Recent Clinical Activity Log:* Audit trail of recent shift actions.
  * *Current Shift Roster:* Ward assignment, station info, and handover shortcuts.

```
===================================================================================
 MODULE 2: PATIENTS & CLINICAL RECORDS — `#patients` & `#patient-detail`
===================================================================================
```
Comprehensive electronic medical record (EMR) index and deep clinical profile.

* **Directory Sub-Tabs:**
  * `all`: Complete patient master index with multi-column filtering.
  * `inpatient`: Ward 2 admitted patients with bed allocation.
  * `outpatient`: Outpatient clinic arrivals and triage waiting list.
  * `critical`: Patients categorized as high-acuity or NEWS2 $\ge 5$.
  * `discharged`: Patients discharged during the current 24-hour cycle.
  * `documents`: Clinical document repository (discharge summaries, imaging, labs).
  * `consent`: Patient consent register with HIPAA compliance tracking.
* **Patient Registration Modal:** Allows instant on-ward admission and bed assignment.
* **In-Depth Patient Clinical Profile (`#patient-detail?id=...`):**
  * *Demographics & Safety Header:* Name, MRN, Age/Gender, Blood Group, Ward & Bed, Primary Attending Doctor, Chronic Program, and prominent **Allergy Warning Banner**.
  * *Tab 1: Overview:* Medical history, current diagnoses, physician orders, and active medications.
  * *Tab 2: Vitals History & Trends:* Tabular record of observations alongside an interactive **Chart.js blood pressure and heart rate trend graph**.
  * *Tab 3: eMAR & Active Medications:* Comprehensive administration history, dosage timings, routes, and prescribing physician details.
  * *Tab 4: Laboratory & Diagnostics:* Diagnostic orders, specimen collection timestamps, reference ranges, and critical value flags.
  * *Tab 5: Nursing Care Plan:* NANDA-I nursing diagnoses, SMART goals, active interventions, and evaluation history.
  * *Tab 6: Clinical Notes & Logs:* Multidisciplinary progress notes (Nurse notes, Physician rounds, Consults) with structured SBAR formatting.
  * *Tab 7: Documents & Consents:* Surgical consents, treatment authorizations, and an **Emergency Break-Glass Override** protocol for restricted records.

```
===================================================================================
 MODULE 3: APPOINTMENTS & CONSULTATION QUEUE — `#appointments-queue`
===================================================================================
```
Manages outpatient arrival flow, clinic triage, and physician consultation scheduling.

* **Sub-Tab 1: Nurse Consultation & Triage Queue (`tab=queue`):**
  * Real-time tracking of patients across 5 standardized triage stages:
    1. `Waiting`: Patient checked in at reception; awaiting nursing assessment.
    2. `Vitals Pending`: Nurse must record initial baseline observations.
    3. `Ready for Consultation`: Vitals cleared; queued for physician evaluation.
    4. `In Consultation`: Patient currently in exam room with doctor.
    5. `Completed`: Consultation and orders finished.
  * One-click stage transition buttons: "Mark Ready", "Call Patient", "Complete".
  * Consultation Details Modal: View visit reason, doctor notes, and vitals summary.
* **Sub-Tab 2: Scheduled Appointments (`tab=appointments`):**
  * Comprehensive clinic schedule filtered by Doctor, Department, or Date.
  * Appointment cards display patient details, booking reference, visit category, and scheduled time slot.
  * Physician Profile Modal: View physician credentials, specialty, clinic room, and contact info.

```
===================================================================================
 MODULE 4: CLINICAL CARE & VITALS — `#clinical-care`
===================================================================================
```
The bedside observation and nursing assessment engine.

* **Sub-Tab 1: Vitals Recording Engine (`tab=vitals`):**
  * *Patient Selector:* Automatically loads previous baseline observations for comparison.
  * *Core Clinical Parameters:*
    * Blood Pressure (Systolic & Diastolic in mmHg)
    * Pulse / Heart Rate (bpm)
    * Body Temperature (°F / °C conversion)
    * Oxygen Saturation ($\text{SpO}_2$ %)
    * Respiratory Rate (breaths/min)
    * Blood Glucose Level (mg/dL)
    * Pain Severity Score (0–10 Wong-Baker visual analog scale)
    * Height (cm) & Weight (kg) with **real-time automatic BMI computation**.
    * Neurological Consciousness Scale: AVPU (Alert, Voice, Pain, Unresponsive).
  * *NEWS2 (National Early Warning Score) Calculator:* Automates acute illness severity calculation, triggering clinical escalation warnings for scores $\ge 5$.
  * *Save Draft & Historical Trend Plotting:* Integrated Chart.js visualization of vital trajectories.
* **Sub-Tab 2: Nursing Physical Assessment (`tab=assessment`):**
  * Structured head-to-toe clinical assessment:
    * Neurological & Mental Status
    * Cardiovascular & Peripheral Perfusion
    * Respiratory & Breath Sounds
    * Gastrointestinal & Nutritional Intake
    * Integumentary / Skin & Wound Integrity (Braden Scale scoring)
    * Morse Fall Risk Assessment
* **Sub-Tab 3: Doctor's Orders Execution (`tab=doctor-orders`):**
  * Comprehensive tracking of physician orders (Medications, IV fluids, Diagnostics, Nursing care, Dietary).
  * Status lifecycles: `Pending` $\rightarrow$ `Acknowledged` $\rightarrow$ `Administered` $\rightarrow$ `Completed`.
  * Order execution modal with co-signature and timestamp verification.

```
===================================================================================
 MODULE 5: MEDICATION & LABORATORY — `#medication-laboratory`
===================================================================================
```
Electronic Medication Administration Record (eMAR) and phlebotomy tracking.

* **Sub-Tab 1: eMAR (Electronic Medication Administration Record) (`tab=medications`):**
  * Implements the **Five Rights of Medication Administration**: Right Patient, Right Drug, Right Dose, Right Route, Right Time.
  * Scheduled administration rounds (08:00, 12:00, 18:00, 22:00, PRN).
  * High-Alert Medication Warnings: Visual indicators for Heparin, Insulin, Narcotics, Concentrated Electrolytes, and Chemotherapy.
  * Cross-Checks Known Allergies: Automatic warning banner displayed when prescribed medication matches patient's allergy profile.
  * Administration Workflow Modal:
    * Action types: `Given`, `Held` (with clinical rationale, e.g. low BP), `Refused`.
    * Batch administration for multi-drug regimens.
    * Nurse verification and audit logging.
* **Sub-Tab 2: Laboratory & Phlebotomy Workflow (`tab=laboratory`):**
  * End-to-end specimen lifecycle tracking:
    1. `Ordered`: Physician order received.
    2. `Sample Collected`: Nurse collects specimen at bedside, verifies patient ID, and records collection time.
    3. `Sample Sent`: Specimen dispatched to central laboratory.
    4. `Processing`: Lab analysis in progress.
    5. `Results Ready`: Diagnostic report available for clinical review.
  * Panic / Critical Lab Value Alerts: Automatic highlighting for severe electrolyte disturbances or abnormal cardiac troponins.
  * Integrated Lab Report Viewer Modal: Detailed view of test parameters, results, units, and reference ranges.

```
===================================================================================
 MODULE 6: CARE PLANS & MONITORING — `#care-monitoring`
===================================================================================
```
Longitudinal care planning, chronic disease management, and remote telemetry.

* **Sub-Tab 1: Nursing Care Plans (`tab=careplans`):**
  * Standardized NANDA-I nursing diagnoses (e.g., *Risk for Unstable Blood Pressure*, *Ineffective Airway Clearance*).
  * SMART Clinical Goals (Specific, Measurable, Achievable, Relevant, Time-bound).
  * Nursing Interventions: Prescribed nursing actions, frequencies, and clinical rationales.
  * Evaluation & Progress Tracking: Status tracking (`In Progress`, `Achieved`, `Modified`).
  * Add Care Plan Note Modal: Allows appending longitudinal clinical evaluations.
* **Sub-Tab 2: Chronic Care Programs (`tab=care-programs`):**
  * Manages specialized disease management tracks:
    * Cardiometabolic Care Program (Hypertension & Type 2 Diabetes)
    * Post-MI Cardiac Rehabilitation
    * Chronic Obstructive Pulmonary Disease (COPD) Management
    * Orthopedic Post-Op Mobility Pathway
* **Sub-Tab 3: Remote Patient Monitoring (RPM) (`tab=rpm`):**
  * Ingests continuous telemetry from connected medical devices:
    * Bluetooth Pulse Oximeters
    * Smart Blood Pressure Cuffs
    * Continuous Glucose Monitors (CGM)
  * Real-time threshold monitoring with anomaly alerts (e.g., $\text{SpO}_2 < 92\%$, Blood Pressure $> 160/100$).
* **Sub-Tab 4: Patient Education & Discharge Instructions (`tab=education`):**
  * Education materials catalog: Insulin self-administration, low-sodium diet, wound care, anticoagulant precautions.
  * Teach-Back verification logging to confirm patient/family comprehension prior to discharge.

```
===================================================================================
 MODULE 7: TASKS & INPATIENT CARE — `#tasks-inpatient`
===================================================================================
```
Ward operational cockpit, bed census, admissions, discharges, and shift handovers.

* **Sub-Tab 1: Shift Tasks & Nursing Checklists (`tab=tasks`):**
  * Interactive task board filtered by priority (`All`, `Urgent`, `High`, `Routine`, `Completed`).
  * Task categories: Medication rounds, Vitals checks, Wound dressings, Specimen collection, Intake/Output (I&O) recording, Patient repositioning.
  * "Create Task" Modal: Allows assigning tasks to specific patients with due times.
* **Sub-Tab 2: Ward Admissions & Bed Management (`tab=admissions`):**
  * Interactive Bed Board across wards (General Medicine Ward 2, Cardiac Ward, ICU, Post-Op).
  * Bed Status Visualization: `Occupied`, `Available`, `Cleaning / Disinfection`, `Reserved`.
  * Inpatient Admission Modal: Assign arriving patients directly to vacant beds.
* **Sub-Tab 3: Discharge Planning & Workflow (`tab=discharge`):**
  * Multi-Disciplinary Discharge Checklist:
    * [x] Attending Physician Discharge Order signed
    * [x] Medication reconciliation & take-home prescriptions dispensed
    * [x] Follow-up appointments scheduled
    * [x] Wound care & lifestyle instructions provided (Teach-back verified)
    * [x] Transport / family pickup coordinated
  * Finalize Discharge Action: Updates patient status to `Discharged` and frees the inpatient bed for housekeeping.
* **Sub-Tab 4: Shift Handover & SBAR Report (`tab=shift`):**
  * Generates standardized **SBAR (Situation, Background, Assessment, Recommendation)** clinical handover reports for incoming shift staff.
  * Timeline of the active 8-hour shift.
  * Formal "Start Shift" and "End Shift" attestation actions.

```
===================================================================================
 MODULE 8: MESSAGES & CLINICAL ALERTS — `#messages-alerts`
===================================================================================
```
Inter-professional communication, tele-nursing, and emergency incident response.

* **Sub-Tab 1: Inter-Professional Clinical Chat (`tab=messages`):**
  * Secure messaging channels: Ward Station, Attending Physicians, Pharmacy, Laboratory.
  * Real-time message sending with message timestamps and read receipts.
  * "New Message" modal with recipient lookup.
* **Sub-Tab 2: System Notifications (`tab=notifications`):**
  * Chronological notifications feed with read/unread status toggling and bulk clearing.
* **Sub-Tab 3: Emergency Clinical Alerts Desk (`tab=emergency`):**
  * Manages acute emergency events: **Code Blue (Cardiac Arrest)**, **Sepsis Alert**, **Rapid Response Team (RRT)**, and **Telemetry Arrhythmia Breaches**.
  * Visual flashing alert banner and audible priority warning.
  * Alert Escalation Modal: Immediate dispatch of emergency alerts to the on-call physician and critical care response team.
  * Historical incident log with timestamps, attending responder, and clinical resolution.
* **Sub-Tab 4: Telemedicine Virtual Consultation (`tab=telemedicine`):**
  * Remote video consultation interface for ambulatory and quarantined patients.
  * Virtual exam room modal with simulated two-way video feed, camera/mic controls, and in-call clinical note taking.
* **Sub-Tab 5: Clinical Referrals (`tab=referrals`):**
  * Inbound and outbound specialist referral tracking (Cardiology, Physical Therapy, Nephrology, Social Work).

```
===================================================================================
 MODULE 9: HELP & CLINICAL SUPPORT — `#help`
===================================================================================
```
On-duty clinical knowledge base, reference manuals, and technical support.

* **Hospital Clinical Practice Guidelines:** Instant access to institutional protocols (Sepsis resuscitation bundles, ACLS algorithms, fall prevention, pressure ulcer staging).
* **Nursing Drug Reference & IV Compatibility:** Quick lookup for high-alert drug dosing, dilution guidelines, and Y-site IV drug compatibility charts.
* **Emergency Code Directory:** Emergency telephone extensions for Code Blue, Fire/Code Red, Security, and Pharmacy.
* **IT Support Helpdesk:** Quick ticket submission form for workstation or barcode scanner issues.

```
===================================================================================
 MODULE 10: SYSTEM & NURSE SETTINGS — `#settings`
===================================================================================
```
Nurse credentialing, system preferences, and compliance audit trail.

* **Sub-Tab 1: Nurse Profile & Credentialing (`tab=profile`):**
  * Displays certified qualifications: B.Sc. Nursing, RN license number (`RN-8942-NY`), issuing state, expiry date, ACLS/BLS certifications.
  * Affiliated hospital privileges and default ward assignments.
  * "Edit Profile" modal with persistent updates to `localStorage`.
* **Sub-Tab 2: HIPAA Compliance & Clinical Activity Audit Log (`tab=audit`):**
  * Detailed, immutable activity stream recording every clinical interaction:
    * Chart accesses & record views
    * Vitals modifications & draft saves
    * eMAR medication administration timestamps
    * Emergency "Break-Glass" consent overrides
    * Inpatient admissions, transfers, and discharges
* **System Preferences:**
  * Audio alerts toggle for critical telemetry breaches.
  * Table information density controls (Standard vs. Compact).
  * Auto-refresh intervals for live ward queues.

---

## 5. Data Architecture & LocalStorage Schema

All application state is managed by the unified `DataStore` module in `js/data.js` and persisted in the browser via key `medora_nurse_portal_data_v4`.

### Key Data Entities & Relationship Schema

```
 ┌──────────────────────┐         1:N         ┌──────────────────────┐
 │      Hospitals       │ ──────────────────> │        Wards         │
 └──────────────────────┘                     └──────────────────────┘
            │ 1:N                                        │ 1:N
            ▼                                            ▼
 ┌──────────────────────┐         1:N         ┌──────────────────────┐
 │       Patients       │ <────────────────── │      Ward Beds       │
 └──────────────────────┘                     └──────────────────────┘
    │  │  │  │  │
    │  │  │  │  └──> 1:N ──> VitalsLog (Time-series BP, HR, SpO2, Temp, NEWS2)
    │  │  │  └─────> 1:N ──> Medications / eMAR (Doses, Status, Times, Allergies)
    │  │  └────────> 1:N ──> LabOrders (Specimens, Processing, Results)
    │  └───────────> 1:N ──> DoctorOrders (Physician instructions & sign-offs)
    └──────────────> 1:N ──> CarePlans (NANDA diagnoses, Goals, Interventions)
```

### Complete Schema Specification
```json
{
  "hospitals": [ { "id": "hosp-1", "name": "City General Hospital", "wards": [...] } ],
  "doctors": [ { "id": "DOC-01", "name": "Dr. Rajesh Mehta", "spec": "Senior Consultant", ... } ],
  "nurseProfile": { "id": "NUR-1024", "name": "Sarah Johnson", "title": "RN", "licenseNo": "RN-8942-NY", ... },
  "patients": [
    {
      "id": "PT-1001",
      "hospital": "City General Hospital",
      "name": "Rahul Sharma",
      "age": 48,
      "gender": "Male",
      "bloodGroup": "B+",
      "department": "General Medicine",
      "ward": "Ward 2 (Male)",
      "room": "204-A",
      "assignedDoctor": "Dr. Rajesh Mehta",
      "status": "Waiting",
      "queueNo": "Q-01",
      "allergies": ["Penicillin", "Sulfa drugs"],
      "consentRestricted": false,
      "rpmActive": true,
      "vitalsPending": true,
      "lastVitals": { "bp": "168/102", "pulse": 88, "temp": 98.6, "spo2": 97, "resp": 18, "glucose": 178 },
      "currentMedications": ["Amlodipine 5mg OD", "Metformin 500mg BD"]
    }
  ],
  "tasks": [ ... ],
  "doctorOrders": [ ... ],
  "labOrders": [ ... ],
  "carePlans": [ ... ],
  "appointments": [ ... ],
  "medications": [ ... ],
  "vitalsLog": [ ... ],
  "criticalAlerts": [ ... ],
  "alertHistory": [ ... ],
  "notifications": [ ... ],
  "activities": [ ... ],
  "documents": [ ... ],
  "auditLogs": [ ... ],
  "conversations": [ ... ],
  "settings": { ... }
}
```

---

## 6. Clinical Safety, Risk Controls & Compliance

1. **Allergy Protection Safeguard:** eMAR cross-references prescribed medications with the patient's verified allergy list (`patients[i].allergies`), rendering prominent warnings and requiring nurse override confirmation.
2. **National Early Warning Score (NEWS2):** Bedside vitals entry automatically scores physiological parameters (Respiratory Rate, Oxygen Saturation, Blood Pressure, Pulse, Temperature, Consciousness) to detect clinical deterioration early and alert the Rapid Response Team.
3. **Emergency "Break-Glass" Protocol:** Restricted patient charts are shielded behind privacy locks. In emergency resuscitation scenarios, nurses can initiate a documented "Break-Glass" override, granting temporary chart access while logging an immutable HIPAA audit entry with timestamp and justification.
4. **Five Rights eMAR Verification:** Medication administrations require explicit dose verification, route selection, and status confirmation (`Given`, `Held`, `Refused`) with nurse credentials stamped on every transaction.
5. **Multi-Facility Data Isolation:** Switching hospital facilities via the top header strictly scopes the patient index, bed census, and physician rosters to prevent cross-facility clinical errors.

---

## 7. Directory Structure of the Web Application

```
medora/
├── index.html                  # Single Page Application HTML shell
├── README.md                   # Complete architectural analysis & system documentation
├── css/
│   ├── style.css               # Core styling, color tokens, and base typography
│   ├── layout.css              # App shell, responsive grid, sidebar, and header layout
│   ├── components.css          # Cards, tables, badges, tabs, buttons, and modals
│   └── responsive.css          # Mobile and tablet breakpoints (<=1024px, <=768px, <=480px)
└── js/
    ├── data.js                 # DataStore, mock clinical database, and localStorage persistence
    ├── auth.js                 # Authentication session and login-free evaluation controller
    ├── navigation.js           # Hash routing engine, legacy route mapping, and sidebar badging
    ├── dashboard.js            # Module 1: Nursing Overview dashboard & KPI cards
    ├── patients.js             # Module 2 & 3: Patients & Clinical Records, Appointments & Queue
    ├── clinical.js             # Module 4 & 5: Clinical Care, Vitals, Assessment, eMAR, Laboratory
    ├── tasks.js                # Module 6, 7, 8, 9, 10: Care Plans, Inpatient, Messages, Help, Settings
    └── app.js                  # Global application lifecycle, header controls, search, toasts, modals
```

---

## 8. Local Setup & Verification Guide

Because the application is built entirely on native web standards with zero compilation requirements, running it locally is instantaneous:

### Prerequisites
* Any modern web browser (Google Chrome, Mozilla Firefox, Microsoft Edge, Apple Safari).
* Optional: Python, Node.js, or any static file server for local HTTP serving.

### Quick Start (Local Server)

1. **Using Python 3:**
   ```bash
   cd s:\medora
   python -m http.server 8080
   ```
   Open your browser and navigate to:  
   `http://localhost:8080/#dashboard`

2. **Using Node.js (`npx serve` or `http-server`):**
   ```bash
   npx serve .
   ```

3. **Direct File Execution:**  
   You can also open `index.html` directly in your browser. All styles, CDN scripts, and modules are self-contained and run locally.

### Resetting Demo Data
To reset the portal data back to its factory default state at any time:
1. Open your browser DevTools (`F12` or `Ctrl + Shift + I`).
2. Go to the **Console** tab and run:
   ```javascript
   localStorage.removeItem("medora_nurse_portal_data_v4");
   location.reload();
   ```
   The portal will instantly re-seed all 15 clinical records, bed rosters, medications, and tasks.
