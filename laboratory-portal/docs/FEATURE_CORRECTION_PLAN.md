# Medora Laboratory Portal — Feature Correction Plan (Final)

> **Source of Truth:** Original Laboratory Role Functionality Sheet (`LAB-P1-001` – `LAB-P1-027`, plus `Help & Support` as an additional feature).  
> **Shell Preservation:** Existing 11-item sidebar, menu names/order/icons, global header, and `Settings → Profile Settings` remain **completely unchanged**.  
> **Prototype Integrity:** All mock digital signatures, simulated notifications, demo authentication, and browser `localStorage` audit storage are prototype-level mechanisms—not production clinical validation or regulatory compliance.

---

## 1. LAB-P1-003 — Dashboard (Phase A — Implemented & Verified)

- **Layout Preserved:** 4 primary KPI cards, 6-stage `Laboratory Workflow` stepper, `Today's Work Queue` (5 filters, role-sorted & role-permitted actions), and `Attention Required` (6 clickable rows). All 13 workload categories are individually accessible and deep-link with filters auto-applied.
- **No 13-Chip Strip & No Sidebar Restructuring:** Verified at `1440×900` with zero console errors.

---

## 2. LAB-P1-004 — Laboratory Order Management (`Orders & Queue → Lab Orders`, Phase B)

- Add inline/modal **Update Order Priority** (`Routine`, `Urgent`, `STAT`) that propagates automatically to `Dashboard`, `Orders & Queue → Work Queue`, `Notifications`, and `Audit Log`.
- Preserve `Create New Lab Order`, `RPM Triggered` source filter, mandatory rejection reason, and Pathologist-only cancellation (`canCancelOrders`).
- **Persistent Context:** Clicking `Collect Sample` from `Orders & Queue` opens the exact patient and order directly in `Samples → Sample Collection`.

---

## 3. LAB-P1-007 — Laboratory Test Processing & Centralized QC (`Testing & Results → Test Processing`, Phase C)

### Centralized Prototype QC Workflow Rules (Subject to Clinical Approval Before Production)
Enforced across all action handlers, direct navigation, state transitions, and publication via `TestingResultsModule.assertQcAllows(order, targetAction)`:
- **`QC Not Started`:** Draft entry permitted; completion, submission, and publication **blocked**.
- **`Pending Final QC`:** Draft entry permitted; completion, submission, and publication **blocked**.
- **`QC Failed`:** Re-testing required; completion, submission, and publication **blocked**.
- **`QC Passed`:** Authorized workflow may proceed, subject to remaining validations.
- **Never Auto-Pass:** Remove automatic `"QC Passed"` assignment inside `completeTest()`.
- **Authorized Clearance & Audit:** Clearing `QC Failed` requires authorized MLS/Pathologist role + mandatory documented corrective/re-test note; every QC change is logged in `Settings → Audit Log`.

---

## 4. LAB-P1-008 & LAB-P1-013 — Result Entry & Clinical Data Integrity (`Testing & Results` & `Reports & Catalogue`, Phase C & E)

- **Full-Width Workspace:** `Testing & Results → Result Entry` and `Result Verification` remain dedicated full-width workspaces with the active order pre-selected.
- **Immediate Critical Value Escalation (Detection Stage):** When critical thresholds are breached during `Result Entry` submission (or `Test Processing` detection), `Critical Results` (`LAB-P1-010`) and `Clinical Alerts` (`LAB-P1-027`) are triggered **immediately at detection**—never waiting for final report verification.
- **Audible Critical Alert Accounting:** Per prior user instruction in `PHASE1_FEATURE_CHECKLIST.md`, the intrusive continuous acoustic alarm (`Play Alarm` / speaker mute button) was removed as an approved exception, while high-visibility pulsing crimson banners, non-dismissible critical escalation queues, and mandatory verbatim read-back acknowledgement remain enforced. (Optional single Web Audio chime on new critical detection can be gated by browser autoplay rules if re-enabled.)
- **Historical Range & Threshold Versioning:** Updating reference ranges or critical thresholds in `Reports & Catalogue → Test Catalogue` preserves the historical range/threshold snapshots on previously finalized reports—never retroactively altering published reports.

---

## 5. LAB-P1-011 & LAB-P1-025 — Patient Information & RPM Integration (`Patients & Care → Patient Information`, Phase D)

- Restore RPM Monitoring inside **`Patients & Care → Patient Information`** (explicitly accounting for both `LAB-P1-011` and `LAB-P1-025`; **no** new top-level sidebar item).
- Display Blood Pressure, Blood Glucose, Heart Rate, SpO2, Body Temperature, Weight, Reading Date & Time, Reading Source, home monitoring context, and linked **RPM-Triggered Lab Requests**.
- Visually distinguish **`Device-Sourced`** readings from **`Clinically Verified`** readings and maintain patient consent restrictions (`rpmData`).

---

## 6. LAB-P1-012 — Laboratory Reports (`Reports & Catalogue → Laboratory Reports`, Phase E)

- **A. Direct `.pdf` Download:** Replace `.html` download with genuine client-side `.pdf` generation (no manual Save-as-PDF dialog) containing all 13 required fields, keeping `Print Report` separate. Preserve individual & multiple/combined reports and `Share Report to Patient Record`.
- **B. Dedicated Tabular Trend Report:** Purely tabular (no Chart.js) inside `Reports & Catalogue → Laboratory Reports` with `Test Name`, `Analyte Name`, `Current Result`, `Previous Results`, `Result Dates`, `Reference Range`, `Unit`, `Change %`, `Increasing / Decreasing / Stable` indicators, `Abnormal/Critical` flags, Patient/Test/Date filters, `Print`, and `Download Trend PDF`.

---

## 7. LAB-P1-022 — Audit Log (`Settings → Audit Log`, Phase E)

- Keep inside `Settings → Audit Log` (strictly read-only, zero edit/delete controls).
- Record `userId`, `role`, `action`, `timestamp`, `affectedRecord`, and `previousValue`/`newValue` for Auth, Sample collection/rejection, Result entry/correction/verification/publication, QC changes, Consent changes, Critical alert acknowledgements, and Order cancellation/priority changes.
- Label `localStorage` + client hash chain honestly as **prototype-level** (not genuinely immutable).
- **Recommended Production Server-Side Append-Only Audit Architecture:**
  1. Authenticated backend API deriving `userId`, `role`, `IP`, and `UTC timestamp` from verified JWT/mTLS claims.
  2. Append-only/WORM storage (PostgreSQL with `REVOKE UPDATE, DELETE` or AWS QLDB / S3 Object Lock Compliance Mode / Azure Immutable Blob).
  3. Server `HMAC-SHA256` hash chaining with external SIEM / Merkle root anchoring.

---

## 8. LAB-P1-023 — Settings (`Settings → Notification Preferences` & `Language`, Phase E)

- **Keep `Settings → Profile Settings` (`LAB-P1-002`) completely unchanged** for all 3 staff roles.
- **10 Notification Preferences:** `New laboratory orders`, `Sample collection reminders`, `Result verification requests`, `Doctor messages`, `Patient communication`, `Care Program alerts`, `Consent updates`, `Recollection requests`, `Routine reminders`, and **`Critical alerts` (locked ON — cannot be silently disabled)**. Persist across refresh and keep notification read status separate from clinical critical acknowledgement.
- **Active Multi-Language UI Translation:** Translate page headings, tabs, buttons, labels, table headers, statuses, validations, modals, and settings (and UI labels without altering sidebar structure, icons, or menu meanings), preserving clinical identifiers, patient names, and clinical records.

---

## 9. Preserved Scopes & Controlled Implementation Sequence

- **`LAB-P1-019` Billing Status (`Inventory & Billing → Billing Status`):** Strictly **read-only** for all roles.
- **`LAB-P1-018` Inventory Requests (`Inventory & Billing → Inventory Requests`):** Basic request submission scope only (no unapproved approval, procurement fulfillment, or automatic reagent consumption).
- **Controlled Implementation Sequence:**
  - **Phase A:** Dashboard improvements only *(Implemented & Verified)*.
  - **Phase B:** Internal `Orders & Queue` and `Samples` UX improvements with persistent patient/order context + compact Order Detail Drawer.
  - **Phase C:** Internal `Testing & Results` improvements, centralized QC enforcement, `Result Entry`, and `Result Verification`.
  - **Phase D:** Internal `Patients & Care` (RPM restore, Care Programs), `Messages & Alerts` (Doctor/Patient Comms, Notifications, Critical Results, Clinical Alerts + `LAB-P1-027` Care Plan Custodian Notifications), and `Consent Management` improvements.
  - **Phase E:** Internal `Reports & Catalogue` (Direct PDF, Tabular Trend, historical range snapshots), `Inventory & Billing`, and selected `Settings` corrections (`Profile Settings` untouched).
  - **Phase F:** Complete requirement-level (`199` requirements) and role-based end-to-end testing.
