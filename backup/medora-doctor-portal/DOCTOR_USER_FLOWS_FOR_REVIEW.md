# MEDORA Doctor Portal — Comprehensive Doctor User Flows & Clinical UX Specification

> **Document Purpose**: This document details the end-to-end user journeys, architectural flows, screen states, and clinical interaction paradigms of the **MEDORA Doctor Portal**. Provide this entire document to ChatGPT / AI Reviewer to evaluate the **smoothness, ergonomics, clinical safety, cognitive load, click efficiency, and overall usability** of the physician experience.

---

## 1. System Overview & Physician Persona

### 1.1 Clinical Persona
- **User Role**: Dr. Sarah Bennett, MD (Attending Physician / Clinical Lead).
- **Practice Environment**: Multi-facility hospital network (Primary: *St. Jude Medical Center*; Secondary: *Mercy General Hospital*, *Hope Valley Clinic*).
- **Core Clinical Goals**:
  1. Rapid morning triage of high-risk physiological alerts, scheduled appointments, and pending prescription refills.
  2. High-throughput, low-friction patient documentation using structured SOAP templates without repetitive data re-entry.
  3. Seamless virtual care encounters via Telemedicine with concurrent live video and real-time clinical charting on one screen.
  4. Population health management through cohort Care Programs and individual Care Plans.
  5. Strict patient data safety, consent governance, and unsaved documentation loss prevention.

### 1.2 UX Principles of the MEDORA Architecture
- **Zero Page Reloads**: Hash-based single-page application (`#dashboard`, `#patients`, `#telemedicine`, `#prescriptions`, etc.) with instant client-side routing.
- **Context Preservation**: Opening modals (e.g., e-Prescription, Lab Order, Care Plan) automatically inherits the active patient's context (`patientId`, `name`, `mrn`, `conditions`, `allergies`) without losing current screen state or terminating active video calls.
- **Defensive Safeguards**: Dialog confirmation protections prevent accidental abandonment of unsaved SOAP clinical notes or abrupt video call termination.
- **Status & Facility Fluidity**: Real-time physician Online/Offline availability and multi-facility switching available persistently on the top bar across all 15 clinical modules.

---

## 2. Core Doctor User Flows (Step-by-Step Journeys)

```mermaid
flowchart TD
    Login["1. Secure Authentication & Check-In"] --> TopBar["2. Top Bar Status & Facility Context"]
    TopBar --> Dashboard["3. Morning Triage & Clinical Dashboard"]
    
    Dashboard --> PatientsDir["4. Patients Directory & Profiling"]
    Dashboard --> Appointments["5. Appointment Scheduling & Triage"]
    Dashboard --> Prescriptions["6. e-Prescription Generation & Refills"]
    Dashboard --> Diagnostics["7. Diagnostic & Lab Ordering"]
    
    PatientsDir --> Consultations["8. In-Person SOAP Consultations"]
    PatientsDir --> TelemedicineFlow["9. Virtual Telehealth Flow"]
    
    TelemedicineFlow --> PreCheck["Pre-Call Device Check"]
    PreCheck --> LiveRoom["Live Teleconsultation Screen"]
    LiveRoom --> QuickActions["Concurrent Quick Actions (Rx, Labs, Notes)"]
    LiveRoom --> RightSOAP["Simultaneous Right-Side SOAP Charting"]
    
    PatientsDir --> CareMgmt["10. Care Plans & Care Programs"]
    PatientsDir --> RPM["11. Remote Patient Monitoring (RPM)"]
    TopBar --> Messaging["12. Inter-Departmental Messaging"]
    TopBar --> AuditConsent["13. Consent & Audit Governance"]
```

---

### Flow 1: Physician Authentication & Daily Availability Check-In

1. **Sign-In**:
   - Doctor accesses portal (`/#auth`).
   - One-click demo credentials chip (*Dr. Sarah Bennett, MD — Doctor2026!*) allows instant verification or standard input.
   - Successful auth validates onboarding status, sets session token in `MedoraStore`, and navigates to `/#dashboard`.
2. **Top Bar Status Management (Online / Offline)**:
   - Located at the top right of the application shell.
   - Doctor views active availability status (Green dot + "Online" or Gray dot + "Offline").
   - **Click Action**: Clicking the status indicator triggers an immediate popover dropdown:
     - `Online` (Green status dot)
     - `Offline` (Gray status dot)
   - Selecting a status updates the top bar dot and label instantly, persists to `localStorage`, emits a reactive state notification, and triggers an unobtrusive toast notice.
   - *Safety invariant*: Switching to Offline never logs the physician out, never terminates active video calls, and never cancels booked appointments.
3. **Multi-Facility Workspace Switcher**:
   - Located on the left top bar. Doctor clicks facility dropdown to toggle between *St. Jude Medical Center*, *Mercy General Hospital*, and *Hope Valley Clinic*.
   - Switching facility instantly re-filters all local patient cohorts, appointments, alerts, and care metrics without page reload.

---

### Flow 2: Morning Triage & Clinical Dashboard

1. **Critical Alert Banner**:
   - If critical telemetry or lab values trigger (e.g. *Ethan Brooks — Acute Telemetry Blood Pressure Elevation 146/92 mmHg*), a high-visibility, top-pinned alert banner renders.
   - Doctor can click **"Review Patient"** (navigates directly to the patient's remote monitoring chart) or **"Acknowledge Alert"** (dismisses banner after logging audit trace).
2. **Summary Metrics Cards**:
   - Overview of: *Active Patients*, *Today's Appointments*, *Pending Consultations*, *Critical Alerts*, *Pending Rx Requests*, and *Unread Messages*.
3. **Today's Clinical Agenda**:
   - Interactive schedule displaying: Time, Patient Avatar, Patient ID/MRN, Consultation Type (In-Person / Video / Follow-up), Chief Reason, and dynamic Status Badge.
   - **Actions**:
     - In-person appointment: `Start Consultation` → opens comprehensive SOAP workspace.
     - Video appointment: `Join Call` → launches Telemedicine Device Pre-Check modal.
4. **Global Search (`Ctrl + K`)**:
   - Available on top bar across the portal. Doctor presses `Ctrl + K` or types in search input.
   - Live debounced search across patient names, MRNs, medications, diagnostic orders, and clinical notes with instant dropdown navigation.

---

### Flow 3: Patients Directory & Longitudinal Clinical Chart

1. **Patients Clinical Directory Navigation**:
   - Route: `/#patients`.
   - Horizontal navigation tabs with real-time badges:
     - `All Patients` (Total facility cohort)
     - `Recent Patients` (Last 5 accessed records)
     - `Favorite Patients` (Physician starred list)
     - `Consultations` (Centralized encounter log)
     - `Telemedicine` (Virtual encounter waiting rooms)
     - `Document Management` (Centralized lab, imaging, and clinical PDF library)
   - **Filters**: Real-time keyword search (Name, ID, MRN, phone, diagnosis) and clinical flag filter (*All Flags, High Risk, Diabetic, Hypertension, Post-Surgical*).
   - Top-right action: **"Scan Barcode / QR"** button triggers simulated barcode intake scanner.
2. **Entering Patient Profile (The 8-Tab Chart)**:
   - Doctor clicks any patient row or name.
   - URL updates cleanly to `/#patients?patientId=P-XXXXX`.
   - Displays patient banner: Avatar, Name, Age/Gender, Blood Group, MRN, National ID, Verified Clinical Flags, Allergy Alert box, and Quick Action buttons.
   - **Primary Patient Tabs**:
     1. *Overview*: Vitals cards, chronic conditions chip list, current medications, latest lab results summary.
     2. *Records*: Longitudinal medical history, past surgical notes, family history, chronic allergies.
     3. *Consultations*: Historical SOAP encounters, active workspace, previous visit summaries.
     4. *Vitals*: Recorded vitals grid, previous readings comparison, trend analysis trajectories, and Home RPM readings.
     5. *Treatment*: Active prescriptions, diagnostic lab/imaging orders, personalized care plans.
     6. *Documents*: Categorized medical records with preview, download, and upload capabilities.
     7. *Follow-ups*: Scheduled follow-up dates, clinical rationale, reminders, and outcome tracking.
     8. *Consent*: Patient data-sharing agreements, authorized categories, and access audit log.

---

### Flow 4: Clinical Consultations & SOAP Note Documentation

```mermaid
sequenceDiagram
    autonumber
    actor Dr as Dr. Sarah Bennett
    participant UI as Consultations Workspace
    participant Store as Local Data Store

    Dr->>UI: Selects Patient & Clicks "Start Consultation"
    UI->>UI: Loads Patient Vitals, Active Conditions & Allergies
    Dr->>UI: Enters Chief Complaint & Present Illness
    Dr->>UI: Reviews / Edits Recorded Encounter Vitals
    Dr->>UI: Enters Subjective (S), Objective (O), Assessment (A), Plan (P)
    Dr->>UI: Adds / Modifies Multiple Diagnoses (ICD-10)
    Dr->>UI: Enters Treatment Plan & Follow-up Instructions
    alt Save Draft
        Dr->>UI: Clicks "Save Draft"
        UI->>Store: Updates status as 'Draft'
        UI-->>Dr: Toast: Draft saved (workspace stays open)
    else Finalize & Sign
        Dr->>UI: Clicks "Complete & Sign Consultation"
        UI->>Store: Validates Chief Complaint, saves status as 'Completed'
        UI->>Store: Persists new vitals to patient baseline & updates appointment
        UI-->>Dr: Toast: Consultation finalized & signed
        UI->>Dr: Redirects to Patient Consultation History
    end
```

1. **Status-Based Table Actions** (in Consultations directory):
   - *Scheduled*: `View Details` (eye icon) | `Start Consultation`
   - *In Progress*: `View Details` | `Resume Consultation`
   - *Draft*: `View Details` | `Edit Consultation`
   - *Completed*: `View Details` | `View Clinical Notes` | Compact 3-dot menu (`Add Follow-up`, `Add Addendum`)
   - *Cancelled*: `View Details` | `View Cancellation Reason`
2. **Consultation Workspace Layout**:
   - Header banner with complete patient identifiers and high-visibility allergy warnings.
   - **SOAP Form Sections**:
     - **CC (Chief Complaint)**: Presenting symptoms, duration input (e.g. `3 days`).
     - **VE (Vitals & Physical Exam)**: 6-parameter vitals grid (BP, HR, Temp, SpO2, Resp Rate, Blood Glucose) with "Quick Add Vitals" modal.
     - **S (Subjective)**: Patient statements, pain scale, symptom progression.
     - **O (Objective)**: Clinical examination observations, system-by-system findings.
     - **A (Assessment)**: Clinical impression, differential diagnoses, multiple ICD-10 diagnostic chips with add/remove controls.
     - **P (Plan)**: Pharmacotherapy recommendations, lab orders, diet/activity, patient education.
     - **Follow-up**: Explicit return instructions and next follow-up calendar date picker.
   - **Action Controls**:
     - `Save Draft`: Persists state without signing, allowing doctor to pause and resume anytime.
     - `Complete & Sign Consultation`: Enforces completion validation, writes encounter to patient's official medical record, logs physician signature, updates appointment status, and navigates smoothly to patient chart.

---

### Flow 5: Telemedicine Virtual Encounter (Live Teleconsultation Room)

This is one of the most critical clinical workflows. The sequence must provide immediate access to documentation without obscuring the live patient video stream.

```mermaid
flowchart LR
    A["Patients Directory"] -->|Clicks Telemedicine Tab| B["Telemedicine Waiting Room Table"]
    B -->|Clicks 'Join Call'| C["Device & Connectivity Pre-Check Modal"]
    C -->|Mic / Camera Check & 'Join Consultation Room'| D["Live Teleconsultation Screen"]
    
    subgraph D ["Live Teleconsultation Screen"]
        E["Left Column: Video Stage"]
        F["Right Column: Simultaneous SOAP Form"]
        G["Top Quick Actions: Notes / Rx / Lab / Care Plan"]
    end
    
    E -->|Mic/Cam Toggle, Fullscreen, In-Call Chat| E
    G -->|Overlays Modal without leaving video call| G
    F -->|Enters SOAP, Diagnoses, Plan & Saves Draft/Complete| F
    D -->|Clicks 'End Call' / 'Return'| H{"Unsaved Notes Check"}
    H -->|Has Unsaved Changes| I["Confirm Save & Exit Dialog"]
    H -->|No Unsaved Changes| J["Confirm Conclude Encounter"]
    I --> K["Return to Telemedicine Waiting Room"]
    J --> K
```

1. **Entry Point (`Patients → Telemedicine`)**:
   - Doctor visits `/#patients` and clicks the **Telemedicine** tab (5th tab).
   - Alternatively navigates via sidebar to Telemedicine.
   - Table displays virtual waiting room: Patient Details, Appointment Time, Virtual Room ID, Waiting Status (e.g., *Patient Ready in Waiting Room — Connected 6 min ago*), Encounter Status badge, and **"Join Call"** button.
2. **Device & Connectivity Pre-Check Modal**:
   - Doctor clicks **"Join Call"** on patient row (e.g., *David Kim — TEL-801*).
   - Modal dialog opens:
     - Doctor self-camera preview box with "HD Stream Ready" indicator.
     - Interactive hardware test toggles: `Mic Active / Mic Muted` and `Camera Active / Camera Off`.
     - Patient verification card: Name, ID, Reason for visit, and waiting status.
     - Action button: **"Join Consultation Room"**.
3. **Entering Live Teleconsultation Screen**:
   - Doctor clicks **"Join Consultation Room"**.
   - URL updates cleanly to `/#telemedicine/room?id=TEL-801&patientId=P-10419`.
   - **Guaranteed Zero Error State**: The routing and store safely resolve both session ID and patient ID; *no "Patient record not found" error is displayed*.
4. **Live Teleconsultation Screen Composition**:
   - **Top Context Bar**:
     - Patient name, ID, MRN, Age/Gender.
     - Doctor: *Dr. Sarah Bennett, MD*.
     - Live call badge: `Live Telehealth Encounter · Encrypted (WebRTC)` with pulsing green dot.
     - Running call duration timer (`00:00`, incrementing every second).
     - `Return to Patients` button.
   - **Left Column: Video Stage**:
     - Main video frame displaying simulated live patient camera feed with dynamic audio visualizer waveforms and patient name banner.
     - Picture-in-picture (PIP) box showing doctor's live preview in the bottom-right corner.
     - Bottom floating controls bar:
       - Microphone toggle (`On / Muted`) with instant toast feedback.
       - Camera toggle (`On / Off`) with doctor PIP opacity toggle.
       - Fullscreen toggle button.
       - In-call Chat button: opens slide-over consultation chat drawer with real-time text exchange for transmitting links or dosage instructions during the call.
       - Red End Call button (`phoneOff` icon).
   - **Right Column: Simultaneous Consultation Documentation Form**:
     - Independently scrollable panel aligned side-by-side with the video stream.
     - Top Patient Banner: Allergies alert box, active chronic conditions, and consent verification badge (`Consent: Approved`).
     - **Quick Clinical Action Bar** (Pinned at the top of the panel):
       - `Notes`: Opens patient's past clinical notes and consultation history in modal overlay.
       - `Rx`: Opens digital e-Prescription modal with this patient pre-populated.
       - `Order Lab`: Opens diagnostic order modal with this patient pre-populated.
       - `Care Plan`: Opens care plan creation modal with this patient pre-populated.
       - *Ergonomic benefit*: Doctor can prescribe or order tests mid-call without disconnecting video or leaving the room.
     - **Compact SOAP Form Fields**:
       - *Chief Complaint*: Pre-populated from appointment reason, fully editable.
       - *Subjective Observations*: Textarea for symptoms and patient statements.
       - *Objective Observations*: Textarea for physical exam notes + compact remote vitals reading bar.
       - *Clinical Assessment*: Diagnostic impression.
       - *Multiple Diagnoses*: Interactive chip container with `+ Add` input and `✕` removal tags.
       - *Treatment Plan*: Medication plan and lifestyle directives.
       - *Clinical Notes*: Permanent record chart documentation.
       - *Follow-up Instructions & Next Follow-up Date*: Calendar date picker.
     - **Bottom Actions**:
       - `Save Draft`: Persists draft encounter to `MedoraStore` while doctor continues the call.
       - `Save Consultation`: Completes documentation and updates patient chart.
5. **Call Conclude & Data Loss Prevention Guard**:
   - When doctor clicks `End Call` or `Return to Patients`:
     - If form has unsaved text inputs, an alert dialog appears: *"You have unsaved consultation notes for this encounter. Would you like to save them before ending the session?"* with options to `Save & Exit` or continue editing.
     - If notes are saved, confirmation dialog prompts: *"Are you sure you want to conclude this telemedicine encounter with David Kim? Saved consultation notes are preserved in the patient chart."*
     - On conclusion: Call timer stops, encounter status updates to `Completed`, appointment status updates, and doctor is returned to the Telemedicine table.

---

### Flow 6: Digital e-Prescription Generation & Refill Renewals

1. **Opening Prescription Workflow**:
   - Accessible via:
     - Sidebar `Prescriptions` (`/#prescriptions`).
     - Patients chart `Treatment → Prescriptions → + New Prescription`.
     - Live Teleconsultation quick action button `+ Rx`.
2. **Generate Digital e-Prescription Form**:
   - Patient select input (pre-selected when opened from patient profile or call).
   - Medication section containing **independent fields per medication**:
     - *Medication Name & Formulation* (Searchable auto-suggest catalog e.g., Metformin, Lisinopril, Atorvastatin).
     - *Strength / Dosage* (e.g., `500 mg`, `10 mg`).
     - *Route* (`Oral`, `Subcutaneous`, `Intravenous`, `Topical`, `Inhalation`).
     - *Frequency* (`Once daily`, `Twice daily`, `Every 8 hours`, `As needed`).
     - *Duration* (e.g., `30 Days`, `90 Days`).
     - *Dispense Quantity* & *Refill Count*.
     - **Drug Intake Instructions (Dedicated Independent Field)**:
       - Dropdown options: *Before Food*, *After Food*, *With Food*, *Empty Stomach*, *With or Without Food*, *As Directed*, *Custom Instructions*.
       - When *Custom Instructions* is selected, an editable text input renders immediately.
     - *Medication-Specific Clinical Notes*.
   - **Adding Multiple Medications**: Clicking `+ Add Medication` appends a brand new empty medication card with its own independent intake instructions and dosage fields.
   - **Safety Interactions**: System runs simulated drug-allergy and drug-duplicate checks against patient profile.
3. **Signing & Dispatch**:
   - Doctor selects target dispensing pharmacy from local directory.
   - Clicking `Sign & Transmit e-Prescription` applies digital physician signature, saves record in store, updates patient active medications, and renders a printable e-prescription modal.
4. **Refill Renewal Triage**:
   - Prescriptions tab 2: *Refill Requests*.
   - Doctor reviews incoming refill requests (*Marcus Vance, Ethan Brooks, Olivia Wilson*).
   - One-click `Approve Refill` signs renewal; `Decline` prompts for mandatory clinical reason.

---

### Flow 7: Diagnostic & Laboratory Ordering

1. **Ordering Modal**:
   - Triggered from Diagnostic Orders module (`/#diagnostic-orders`), patient chart, or teleconsultation quick action.
   - Patient context is inherited automatically.
2. **Panel Selection**:
   - Category selector: *Laboratory Tests* vs *Diagnostic Radiology / Imaging*.
   - Multi-select test panels:
     - Labs: *Comprehensive Metabolic Panel (CMP)*, *Lipid Panel*, *HbA1c*, *CBC with Differential*, *Urinalysis*, *TSH*.
     - Imaging: *Chest X-Ray (2 Views)*, *Transthoracic Echocardiogram*, *Renal Ultrasound*, *CT Head without contrast*.
   - Urgency priority: `Routine`, `Urgent`, or `STAT (Emergency)`.
   - Clinical Indication / ICD-10 justification text.
3. **Tracking & Results Review**:
   - Orders table with status tracking: `Order Placed` → `Sample Collected` → `In Analysis` → `Results Ready`.
   - Results review modal displays: Reference range comparison, critical out-of-range flags (red highlighting), lab technician notes, and doctor review sign-off button.

---

### Flow 8: Care Management — Care Plans vs Care Programs

1. **Navigation & Dynamic Header Button**:
   - Route: `/#care-management`.
   - Three dedicated tabs with live count badges:
     - `All Care Plans` | `Active Plans` | `Care Programs`
   - **Dynamic Context Button (Top-Right)**:
     - When on `All Care Plans` or `Active Plans`: Button displays **`+ Create Care Plan`** (opens individual patient care plan modal).
     - When switching to `Care Programs`: Button immediately updates label and click handler to **`+ Create Care Program`** (opens cohort care program modal).
2. **Individual Care Plan Workflow**:
   - Created for a specific patient.
   - Medical condition, clinical title, care team assignment, milestone targets, review frequency.
   - Status transitions: `Active`, `Under Review`, `Completed`, `Closed` (requires mandatory closure rationale: *Goals Achieved, Treatment Completed, Plan Replaced, Patient Discontinued, Other*).
3. **Cohort Care Program Workflow**:
   - Dedicated multi-patient program creation form:
     - *Program Information*: Auto-generated ID (`CP-PROG-0X`), Program Name, Condition, Duration, Dates.
     - *Goals & Eligibility*: Clinical targets, expected outcomes, patient inclusion criteria.
     - *Multi-Patient Enrollment*: Real-time patient search checklist, multi-selection with checkboxes, selected patient chip container with `✕` removal buttons, and duplicate enrollment prevention.
     - *Care Team*: Program Owner, Assigned Physicians, Care Coordinators.
     - *Review Schedule & Milestones*: Periodic milestone timeline with target dates.
4. **Care Program Details Screen**:
   - Displays cohort health analytics: Enrolled patients table with individual progress bars, cohort On Track / Needs Review counts derived from real records, milestone timeline, review history, and action buttons (`Edit Program`, `Enroll Additional Patients`, `Review Program`).

---

### Flow 9: Remote Patient Monitoring (RPM) & Physiological Telemetry

1. **RPM Directory**:
   - Route: `/#remote-patient-monitoring`.
   - Displays all active telemetry streams: Blood Pressure, Cellular Scale Weight, Blood Glucose, SpO2, Continuous ECG.
2. **Home Vitals & Reading History**:
   - Clean, tabular presentation (clean replacement of charts) with columns: *Date & Time, Vital Type, Current Reading, Previous Reading, Delta, Reference Range, Trend Direction, Clinical Status (Normal / Warning / Critical), Data Source, Verification Status, Actions*.
   - Filterable by *Today*, *Last 7 Days*, *Last 30 Days*, and *Status*.
3. **Telemetry Triage Actions**:
   - `Review & Verify`: Doctor signs off on home readings.
   - `Add Clinical Note`: Documents physiological trend assessment.
   - `Escalate / Medication Titration`: Launches prescription titration workflow in response to telemetry spikes.

---

### Flow 10: Clinical Communications & Inter-Departmental Messaging

1. **Messaging Hub (`/#messages`)**:
   - Categorized communication channels: *Physicians (Doctor-to-Doctor)*, *Nursing Staff*, *Administration & Referrals*.
   - Unread message count badges.
2. **Communication Workflow**:
   - Threaded conversation list with patient reference tags.
   - Real-time message composition with clinical attachment support.
   - `New Conversation` modal with recipient directory lookup by specialty and role.

---

### Flow 11: Patient Consent & Access Control Governance

1. **Pending Consent Requests (`/#appointments` or `/#consent-management`)**:
   - Dedicated consent table displaying: *Request Date & Time, Patient Name, MRN & Identifiers, Consultation Type, Consent Purpose (Teleconsultation Consent, Medical Record Access, Imaging Access, Treatment Consent), Requested Data Categories, Consent Status, Actions*.
2. **Doctor Actions**:
   - Pending state: `View Details` | `Send Reminder`.
   - Restricted state: `View Permissions` | `Request Additional Access` (opens justification modal).
   - Approved state: `View Audit Log` | `Export Consent Record`.

---

### Flow 12: Practice Governance, Audit Trails & Settings

1. **Audit & Compliance (`/#settings?section=audit`)**:
   - Immutable audit trail recording every clinical event: Timestamp, Physician Name, Action (`Booked Appointment`, `Signed Prescription`, `Completed Telemedicine Call`, `Updated Care Plan`), Module, Patient ID, Result (`Success`).
2. **Doctor Availability & Clinic Scheduling**:
   - Doctor configures regular clinic hours, appointment slot durations (15/20/30 min), telemedicine toggle, and planned leave dates.

---

## 3. ChatGPT Review Prompt & Evaluation Framework

> **Instructions for the Reviewer (ChatGPT)**:
> Please review the doctor-side user flows described above for the **MEDORA Doctor Portal**. Evaluate the design across the following clinical UX criteria and provide actionable, structured feedback.

### Key Evaluation Criteria

1. **Clinical Ergonomics & Workflow Smoothness**:
   - Is the sequence of actions natural for a practicing physician during a busy clinic day?
   - How smooth is the transition from finding a patient to documenting a visit, prescribing medication, and ordering diagnostics?
2. **Cognitive Load & Click Depth**:
   - Are there unnecessary clicks, redundant confirmation steps, or excessive modal nesting?
   - Is patient context preserved properly across sub-workflows, or does the doctor have to re-select patients?
3. **Telemedicine & Concurrent Documentation UX**:
   - Evaluate the user flow: `Patients → Telemedicine → Join Call → Pre-Check → Live Room → Simultaneous SOAP Documentation & Quick Actions`.
   - Does this layout reduce screen switching compared to traditional telehealth platforms?
   - Is the unsaved note protection mechanism effective?
4. **Safety & Compliance Invariants**:
   - Are allergy alerts, consent checks, and prescription intake instructions prominently and safely handled?
   - Does the Online/Offline status toggle design prevent accidental patient abandonment?
5. **High-Impact Recommendations**:
   - Where are the remaining friction points?
   - What micro-interactions, keyboard shortcuts, or UX refinements would make this doctor portal feel even faster, cleaner, and more intuitive?

---

*End of Specification Document — MEDORA Doctor Portal (Physician User Flows)*
