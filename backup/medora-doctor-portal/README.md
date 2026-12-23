# MEDORA — Complete Doctor Portal Web Application

## Overview
**MEDORA Doctor Portal** is an enterprise-grade, high-fidelity healthcare management web application engineered for physicians, specialists, and clinical directors. Built strictly using **HTML5, CSS3, and Vanilla JavaScript**, it delivers a responsive, modular, and interactive frontend demonstration across 15 clinical and governance modules and 3 integrated healthcare facilities.

---

## Key Credentials for Demonstration
The application includes a standalone secure authentication screen with pre-filled demonstration credentials and a **Quick Demo One-Click Sign In**:

- **Medical License ID / Username:** `MD-684920-IL`
- **Institutional Email:** `sarah.bennett@stjude-health.org`
- **Password:** `Doctor2026!`
- **Physician:** Dr. Sarah Bennett, MD, FACP, FACC (Senior Attending Physician)

---

## Three Healthcare Facilities
Doctors can seamlessly switch contexts using the facility dropdown in the top bar:
1. **St. Jude Medical Center** (Tertiary Teaching Hospital)
2. **Metro General Hospital** (Acute Inpatient Center)
3. **Medora Highland Clinic** (Ambulatory Specialty Clinic)

Each facility features independent datasets of patients, appointments, consultation records, e-prescriptions, diagnostic orders, care plans, clinical tasks, referrals, telemedicine sessions, remote patient monitoring devices, messages, and clinical alerts.

---

## 15 Independent Sidebar Modules
1. **Dashboard (`#dashboard`)**: Clinical overview, 4 summary metrics, scheduled consultations, critical alerts desk, recent labs, and activity feed.
2. **Appointments (`#appointments`)**: Schedule overview, check-ins, walk-in triage registrations, booking modal with conflict checks, reschedule and cancellation workflows.
3. **Patients (`#patients`)**: Consent-aware patient EHR directory, barcode / QR wristband scanning simulator, full patient chart with 7 clinical tabs.
4. **Consultations (`#consultations`)**: Overview table and full SOAP clinical workspace (`#consultations/workspace`), simulated Clinical AI Copilot with ICD-10 suggestions, vitals panel, and e-prescribing triggers.
5. **Prescriptions (`#prescriptions`)**: Digital e-prescriptions with unique immutable Rx codes, multi-medication creation modal, safety review checks, print-ready formal Rx layout, and cancel & reissue workflow.
6. **Diagnostic Orders (`#diagnostic-orders`)**: Laboratory pathology and PACS radiology order requisitions, test values with normal/abnormal/critical flags, and physician sign-off.
7. **Care Management (`#care-management`)**: Longitudinal care plans, progress bars, care team assignments, and milestone tracking (`#care-management/details`).
8. **Tasks & Referrals (`#tasks-referrals`)**: Dual sub-tab workflow for multidisciplinary task delegations and internal/external specialist referrals.
9. **Telemedicine (`#telemedicine`)**: Virtual clinic overview, pre-call camera/mic check, and live simulated video consultation room with duration timer, PIP stream, and chat.
10. **Remote Patient Monitoring (`#remote-patient-monitoring`)**: Cellular IoT medical device telemetry (Dexcom G7, Omron BP, Masimo Oximeter, Withings Scales) with reactive time-range trend charts (Today, 7D, 30D).
11. **Messages (`#messages`)**: 2-column clinical communication layout with incoming/outgoing bubbles, attachments simulation, unread filters, and composer.
12. **Clinical Alerts (`#clinical-alerts`)**: Patient safety triage desk with critical alert acknowledging, clinical resolution notes, and reactive top-bar alert banner.
13. **Settings (`#settings`)**: Physician profile, availability hours, notification threshold switches, 2FA security demo, and display preferences.
14. **Audit & Activity (`#audit-activity`)**: Immutable chronological activity log with event details and functional Export CSV capability.
15. **Help & Support (`#help-support`)**: Searchable knowledge base, accordion FAQs, documentation categories, and issue ticketing.

---

## Architecture & Code Structure
```
medora-doctor-portal/
├── index.html
├── README.md
├── css/
│   ├── styles.css        # Base variables, reset, typography
│   ├── layout.css        # Responsive desktop shell, sidebar, topbar, alert banner
│   ├── components.css    # Cards, tables, badges, buttons, modals, toasts
│   └── pages.css         # SOAP workspace, telemedicine room, printable Rx, chat
├── js/
│   ├── data.js           # Multi-facility initial fictional demonstration dataset
│   ├── store.js          # Centralized reactive state & LocalStorage persistence
│   ├── router.js         # Hash-based client router with sub-route support
│   ├── components.js     # Lucide outline SVG icons, avatars, topbar, sidebar, modals
│   ├── actions.js        # Action handlers for modals, forms, and clinical operations
│   ├── pages/            # 15 standalone page rendering modules
│   │   ├── dashboard.js
│   │   ├── appointments.js
│   │   ├── patients.js
│   │   ├── consultations.js
│   │   ├── prescriptions.js
│   │   ├── diagnostics.js
│   │   ├── care-management.js
│   │   ├── tasks-referrals.js
│   │   ├── telemedicine.js
│   │   ├── remote-monitoring.js
│   │   ├── messages.js
│   │   ├── clinical-alerts.js
│   │   ├── settings.js
│   │   ├── audit.js
│   │   └── support.js
│   └── app.js            # Authentication controller & application bootstrap
└── assets/
    ├── images/
    ├── icons/
    └── logo/
```

---

## How to Run the Application
1. Open a terminal in the project directory:
   ```powershell
   cd C:\Users\admin\.gemini\antigravity\scratch\medora-doctor-portal
   ```
2. Start any local static web server (e.g. Python):
   ```powershell
   python -m http.server 8080
   ```
3. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```
4. Click **Quick Demo One-Click Sign In** or enter `MD-684920-IL` and `Doctor2026!` to access the portal.
