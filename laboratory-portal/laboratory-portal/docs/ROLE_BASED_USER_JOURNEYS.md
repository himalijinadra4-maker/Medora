# Medora Laboratory Portal — Role-Based User Journeys (Preserved 11-Item Sidebar)

> **Scope:** End-to-end daily operational journeys, role permission matrix, and Mermaid normal + exception flowcharts for the three core Laboratory Portal roles (`Phlebotomy & Accessioning Tech`, `Medical Laboratory Scientist`, `Pathologist`) using the existing 11-item sidebar.

---

## 1. Role Visibility & Restriction Matrix

| Capability / Module (Existing Sidebar) | Phlebotomy & Accessioning Tech (`LAB-2088`) | Medical Laboratory Scientist (`LAB-2042`) | Pathologist (`LAB-2001`) |
|---|---|---|---|
| **Authentication MFA (`LAB-P1-001`)** | Optional in Demo | **Enforced (OTP)** | **Enforced (OTP)** |
| **Dashboard (`LAB-P1-003`)** | Role-prioritized Queue (`Collect`/`Recollect`) | Role-prioritized Queue (`Process`/`Enter`) | Role-prioritized Queue (`Verify & Sign`) |
| **Orders & Queue (`LAB-P1-004` / `014` / `017`)** | Create, Accept, Reject, Update Priority, Appointments | Create, Accept, Reject, Update Priority, Appointments | All + **Cancel Order (`canCancelOrders`)** |
| **Samples (`LAB-P1-005` / `006`)** | **Primary Owner** (Collect, Barcode, Receive, Reject) | Allowed | Allowed |
| **Testing & Results — Processing & QC (`LAB-P1-007`)** | View-only | **Primary Owner** (cannot bypass QC blocks) | Allowed (Authorized QC clearance) |
| **Testing & Results — Result Entry (`LAB-P1-008`)** | **Restricted** | **Primary Owner** (Full-width workspace) | Allowed |
| **Testing & Results — Verification (`LAB-P1-009`)** | **Blocked** | **Blocked** (Read-only status view) | **Allowed (`canVerifyResults`, Prototype Sign-Off)** |
| **Messages & Alerts (`LAB-P1-010` / `015` / `016` / `021` / `027`)** | Doctor/Patient Comms, Notifications | Critical/Clinical Alerts Ack, MD/Patient Comms | **Primary Owner** (Critical/Clinical Alerts + Custodian Notify) |
| **Patients & Care (`LAB-P1-011` / `024` / `025`)** | Consent-filtered Patient Info & RPM | Consent-filtered Patient Info, RPM & Care Programs | Consent-filtered Patient Info, RPM & Care Programs |
| **Reports & Catalogue (`LAB-P1-012` / `013` / `020`)** | View/Print/PDF verified reports; Catalogue Read-only | View/Print/PDF verified reports; Operational Reports | Full access + **Edit Test Catalogue** |
| **Inventory & Billing (`LAB-P1-018` / `019`)** | Basic Inventory Requests; **Billing Read-Only** | Basic Inventory Requests; **Billing Read-Only** | Basic Inventory Requests; **Billing Read-Only** |
| **Consent Management (`LAB-P1-026`)** | View & Request Access | View & Request Access | View & Request Access |
| **Settings — Profile Settings (`LAB-P1-002`)** | **Unchanged** (View/Edit Own Profile & Photo) | **Unchanged** (View/Edit Own Profile & Photo) | **Unchanged** (View/Edit Own Profile & Photo) |
| **Settings — Prefs, Language & Audit (`LAB-P1-022` / `023`)** | Own Prefs, Printers, Language; Scoped Audit | Own Prefs, Printers, Language; Read-only Audit | Own Prefs, Printers, Language; Read-only Audit |

---

## 2. Journey A — Phlebotomy & Accessioning Technician (`LAB-2088`)

1. **Shift Start (`Dashboard`):** Sees `Pending Sample Collection` and `Today's Work Queue` prioritized with `Recollection Required`, `Sample Pending`, and `New` orders (`View` on analytical/verification rows).
2. **Order & Appointment Triage (`Orders & Queue`):** Accepts new orders or checks in scheduled draws in `Appointments`, then clicks `Collect Sample` → automatically opens `Samples → Sample Collection` (Step 3) with patient and order pre-filled.
3. **Collection & Tracking (`Samples`):** Confirms 2 patient identifiers, prints SVG Barcode/QR label, and marks `Received` in `Sample Management` (or rejects hemolyzed/QNS specimens with mandatory reason to trigger recollection).

```mermaid
flowchart TD
  P1["Login (LAB-2088)"] --> P2["Dashboard: Click 'Pending Sample Collection'"]
  P2 --> P3["Orders & Queue / Samples (Pre-filled Context)"]
  P3 --> P4{"Order Accepted?"}
  P4 -->|New| P5["Order Drawer -> Accept -> Collect Sample"]
  P4 -->|Sample Pending| P6["Samples -> Sample Collection (Step 3 Pre-filled)"]
  P5 -->|Pre-analytical issue| PE1["Exception: Reject Order (Mandatory Reason)"]
  P5 --> P6
  P6 --> P7["Confirm 2 IDs + Tube -> Print Barcode Label"]
  P7 --> P8["Samples -> Sample Management: Receive"]
  P8 --> P9{"Specimen Quality OK?"}
  P9 -->|Yes| P10["Queued in Testing & Results"]
  P9 -->|Hemolyzed / QNS| PE2["Exception: Reject Specimen\n-> Auto-create Recollection Request"]
  PE2 --> P3
```

---

## 3. Journey B — Medical Laboratory Scientist (`LAB-2042`)

1. **Shift Start (`Dashboard`):** Logs in with MFA OTP; clicks `Tests In Processing` or `Pending Result Entry` → lands in `Testing & Results` with filter auto-applied.
2. **Bench Processing & Centralized QC (`Testing & Results → Test Processing`):** Starts run; `QC Not Started`, `Pending Final QC`, and `QC Failed` block completion, submission, and publication (QC is never auto-passed). Only after `QC Passed` can the run complete.
3. **Full-Width Result Entry & Immediate Critical Detection (`Testing & Results → Result Entry`):** Active order carries over automatically into full-width `Result Entry`. Enters numeric/qualitative values validated against `Test Catalogue`, saves/reopens drafts, attaches traces/PDFs, and submits. **If critical thresholds are breached, `Critical Results` (`LAB-P1-010`) and `Clinical Alerts` (`LAB-P1-027`) escalate immediately at detection—without waiting for final verification.**

```mermaid
flowchart TD
  M1["Login + MFA OTP (LAB-2042)"] --> M2["Dashboard: Click 'Test Processing'"]
  M2 --> M3["Testing & Results: Start Analytical Run"]
  M3 --> M4{"Centralized QC Status?"}
  M4 -->|Not Started / Pending Final QC| ME2["BLOCKED: Draft Entry Allowed;\nCompletion, Submission & Publication Blocked"]
  ME2 --> M4
  M4 -->|QC Failed| ME1["HARD BLOCK: Re-testing Required\nCompletion, Submission & Publication Blocked + Audit"]
  ME1 --> M3
  M4 -->|QC Passed| M5["Complete Run -> Carry Order to Full-Width Result Entry"]
  M5 --> M6["Enter Values + Attachments + Delta Check"]
  M6 --> M7{"Critical Value Detected?"}
  M7 -->|Yes| ME3["IMMEDIATE ESCALATION AT DETECTION\nCritical Results (010) & Clinical Alerts (027)\n+ Pin for Pathologist Verification"]
  M7 -->|No| M8["Queued in Result Verification"]
```

---

## 4. Journey C — Pathologist (`LAB-2001`)

1. **Shift Start (`Dashboard`):** Logs in with MFA OTP; sees `Critical Alert Banner`, `Today's Work Queue` (`Verify & Sign` actions prioritized), and `Attention Required`.
2. **Full-Width Verification & Critical Escalation (`Testing & Results → Result Verification` + `Messages & Alerts`):** Reviews side-by-side results, delta %, `QC Passed` status, and attachments. Acknowledges critical results/alerts (including **Care Plan Custodian Notifications** under `LAB-P1-027`, kept strictly separate from notification read status; continuous audio alarm removed per approved exception while high-visibility crimson alerts remain mandatory). Executes prototype digital sign-off (`canVerifyResults`) or returns for correction / rejects with mandatory reason.
3. **Reports, Catalogue, RPM & Governance:** Downloads direct `.pdf` reports and tabular Trend Reports in `Reports & Catalogue → Laboratory Reports`; updates `Test Catalogue` thresholds without altering historical published report snapshots; reviews `Patients & Care → Patient Information` (including restored RPM Data `LAB-P1-025`); views read-only `Billing Status` (`LAB-P1-019`), submits basic `Inventory Requests` (`LAB-P1-018`) *(no procurement/approval)*, and manages own profile in `Settings → Profile Settings` (`LAB-P1-002`).

```mermaid
flowchart TD
  D1["Login + MFA OTP (LAB-2001)"] --> D2["Dashboard: Click 'Result Verification' or Critical Banner"]
  D2 --> D3["Testing & Results -> Full-Width Verification"]
  D3 --> D4["Inspect Values, Delta %, QC Passed, Attachments"]
  D4 --> D5{"Decision?"}
  D5 -->|Error / Clerical Issue| DE1["Return for Correction / Reject (Mandatory Reason)"]
  D5 -->|Critical Escalation| DE2["Messages & Alerts: Log MD Read-Back (010)\n& Care Plan Custodian Notify (027)"]
  DE2 --> D6["Attest & Prototype Digital Sign-Off (canVerifyResults)"]
  D5 -->|Verified OK| D6
  D6 --> D7["Reports & Catalogue: Direct .pdf Download\n& Consent-Safe Patient Notice"]
```
