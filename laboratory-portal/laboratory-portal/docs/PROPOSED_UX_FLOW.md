# Medora Laboratory Portal — Screen-by-Screen UX Flow (Preserved 11-Item Sidebar)

> **Scope:** Screen-by-screen UX flow across all **11 preserved sidebar menus**, covering **all 27 original modules (`LAB-P1-001` – `LAB-P1-027`)** + `Help & Support`, the **15-stage connected workflow**, and the **Compact Order Detail Drawer + Full-Width Workbench** pattern.

---

## 1. Screen-by-Screen UX Flow (Existing 11-Item Sidebar)

### 1.1 `Dashboard` (`LAB-P1-003`)
- **Screens:** `Laboratory Overview`
- **Flow:** Header (`Facility`, `Date`, `Shift`, `+ New Lab Order`) → Compact Critical Alert Banner → 4 Primary KPI Cards → 6-Stage `Laboratory Workflow` Stepper → `Today's Work Queue` (5 filters, role-sorted, role-permitted next action) + `Attention Required` (6 clickable rows). Every workload count navigates directly to the filtered target module.

### 1.2 `Orders & Queue` (`LAB-P1-004`, `LAB-P1-014`, `LAB-P1-017`)
- **Preserved Tabs:** `Lab Orders`, `Work Queue`, `Appointments`
- **Internal UX Improvements:**
  - Clicking any order opens the **Compact Order Detail Drawer** (Patient identity, Order ID, Stage, Priority, Assigned staff, Mandatory validations, 1 primary next-step action, Exception actions, Collapsible supporting info).
  - Inline/quick **Update Priority** (`Routine`, `Urgent`, `STAT`) updates Dashboard, Work Queue, Notifications, and Audit Log.
  - Clicking **Accept** or **Collect Sample** from `Lab Orders`, `Work Queue`, or `Appointments` Check-In passes `?orderId=...&patientId=...` directly into `Samples → Sample Collection` (Step 3) without re-selecting patient/order.
  - `Work Queue` preserves all 10 original filter pills; `Appointments` preserves scheduling, walk-ins, home collection, Care Program appointments, rescheduling, and cancellation.

### 1.3 `Samples` (`LAB-P1-005`, `LAB-P1-006`)
- **Preserved Tabs:** `Sample Collection`, `Sample Management`
- **Internal UX Improvements:**
  - When launched with `?orderId=...`, `Sample Collection` skips Steps 1–2 and opens Step 3 pre-filled with Patient, Test, and Consent status (walk-in 3-step Patient-First flow remains intact).
  - Mandatory 2-identifier verification, tube/container selection, and inline SVG Barcode/QR Label Printing preserved.
  - `Sample Management` preserves `Received` / `In Testing` / `Stored` transitions, storage location, sample history timeline, and mandatory-reason specimen rejection (auto-creating Recollection Request).

### 1.4 `Testing & Results` (`LAB-P1-007`, `LAB-P1-008`, `LAB-P1-009`)
- **Preserved Tabs:** `Test Processing`, `Result Entry`, `Result Verification`
- **Internal UX Improvements:**
  - **Persistent Order Carry-Over:** Selected order carries seamlessly across `Test Processing` → `Result Entry` → `Result Verification`.
  - **Centralized QC Rules (`Test Processing`):** Remove duplicate `Set Bench Status...` dropdown; enforce `QC Not Started`, `Pending Final QC`, and `QC Failed` blocks on completion, submission, and publication (draft entry allowed except `QC Failed` requires re-testing + authorized clearance + corrective note). Never auto-mark QC Passed.
  - **Full-Width `Result Entry` & `Result Verification`:** Always render full-width with order pre-selected; `Result Entry` validates numeric/qualitative inputs against `Test Catalogue` ranges, saves/reopens drafts, persists/previews attachments, and triggers **immediate critical value escalation upon detection/submission** (not waiting for verification).

### 1.5 `Reports & Catalogue` (`LAB-P1-012`, `LAB-P1-013`, `LAB-P1-020`)
- **Preserved Tabs:** `Laboratory Reports`, `Operational Reports`, `Test Catalogue`
- **Internal UX Improvements:**
  - `Laboratory Reports`: Preserves Individual & Multi-Test Combined Reports, `Share Report to Patient Record`, and `Print Report`; replaces `.html` export with **Direct `.pdf` Download**; adds dedicated **Tabular Trend Report** (no Chart.js) with Patient/Test/Date filters, Change %, trend direction, flags, Print, and Trend PDF.
  - `Test Catalogue`: Updating reference/critical ranges preserves historical range snapshots on previously finalized reports.
  - `Operational Reports`: Preserves all 9 report types, date/status filters, tabular breakdown, and CSV export.

### 1.6 `Patients & Care` (`LAB-P1-011`, `LAB-P1-024`, `LAB-P1-025`)
- **Preserved Tabs:** `Patient Information`, `Care Programs` *(Appointments remain in `Orders & Queue`)*
- **Internal UX Improvements:**
  - `Patient Information`: Restores **RPM Data** (`LAB-P1-025`) alongside `LAB-P1-011` demographics, consent-masked clinical fields, and order history—showing BP, Blood Glucose, Heart Rate, SpO2, Body Temp, Weight, Timestamp, Source, `Device-Sourced` vs. `Clinically Verified` badges, and linked RPM-triggered lab requests (consent-gated).
  - `Care Programs`: Preserves Care Program test requests, status updates, and `View Timeline` modal.

### 1.7 `Messages & Alerts` (`LAB-P1-010`, `LAB-P1-015`, `LAB-P1-016`, `LAB-P1-021`, `LAB-P1-027`)
- **Preserved Tabs:** `Doctor Chat`, `Patient Comms`, `Notifications`, `Critical Results`, `Clinical Alerts`
- **Internal UX Improvements:**
  - Contextual quick-links from `Testing & Results`, `Patients & Care`, and Order Detail Drawer open the relevant thread or alert directly with `← Back` navigation.
  - `Critical Results` (`LAB-P1-010`) and `Clinical Alerts` (`LAB-P1-027`, including **Care Plan Custodian Notifications**) require mandatory documented acknowledgement, strictly separate from `Notifications` (`LAB-P1-021`) read status.

### 1.8 `Inventory & Billing` (`LAB-P1-018`, `LAB-P1-019`)
- **Preserved Tabs:** `Inventory Requests`, `Billing Status`
- **Preserved Scopes:** Basic inventory stock view & all 5 request modals preserved (no unapproved approval/consumption); `Billing Status` remains **strictly read-only** for all roles.

### 1.9 `Consent Management` (`LAB-P1-026`)
- **Preserved Location:** Standalone sidebar module (`#consent`) with contextual `Request Access` triggers from any consent-masked field in `Patient Information` or `Result Verification`.

### 1.10 `Settings` (`LAB-P1-002`, `LAB-P1-022`, `LAB-P1-023`)
- **Preserved Tabs:** `Profile Settings` (unchanged), `Notification Preferences`, `Language`, `Printers & Reports`, `Change Password`, `Audit Log`, `Logout`
- **Internal UX Improvements:** `Profile Settings` (`LAB-P1-002`) remains untouched; `Notification Preferences` expanded to all 10 categories (`Critical alerts` locked ON); `Language` actively translates UI text while preserving clinical records/IDs and sidebar structure; `Audit Log` (`LAB-P1-022`) remains read-only with structured metadata and prototype disclaimer.

### 1.11 `Help & Support` (*Additional Feature*)
- **Preserved Location:** Existing 11th sidebar item (`#help`), unchanged.

---

## 2. Connected 15-Stage End-to-End Workflow (Preserving Existing Sidebar)

```mermaid
flowchart LR
  S1["1. Order Received\n(Orders & Queue)"] --> S2["2. Triage & Accept\n(Order Drawer)"]
  S2 --> S3["3. Appointment\n(Orders & Queue)"]
  S3 --> S4["4. Sample Collection\n(Samples - Pre-filled)"]
  S4 --> S5["5. Sample Receipt\n(Samples -> Management)"]
  S5 -->|Rejected| S4R["Redraw Request"] --> S4
  S5 -->|Accepted| S6["6. Bench Start\n(Testing & Results)"]
  S6 --> S7["7. Centralized QC Gate\n(Not Started/Pending/Failed Block)"]
  S7 -->|Failed| S6
  S7 -->|QC Passed| S8["8. Result Entry\n(Full-Width Workspace)"]
  S8 --> S9["9. Critical Detection"]
  S9 -->|Critical Breach| S10["10. Immediate Escalation\n(Messages & Alerts)"]
  S9 -->|Normal/Abnormal| S11["11. Verification & Sign-Off\n(Full-Width Workspace)"]
  S10 --> S11
  S11 -->|Correction| S8
  S11 -->|Signed| S12["12. Direct PDF & Trend\n(Reports & Catalogue)"]
  S12 --> S13["13. MD & Patient Comms\n(Messages & Alerts)"]
  S13 --> S14["14. Read-Only Billing\n(Inventory & Billing)"]
  S14 --> S15["15. Prototype Audit Log\n(Settings -> Audit Log)"]
```
