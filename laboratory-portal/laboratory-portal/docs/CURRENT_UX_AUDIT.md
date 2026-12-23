# Medora Laboratory Portal — Current UX Audit

> **Scope:** Comprehensive internal UX inspection of `s:\medora\laboratory-portal\` (`index.html`, `css/*.css`, `js/*.js`).  
> **Constraint:** Strictly preserve the existing 11-item sidebar, global header, and Profile UI/functionality. Focus exclusively on **internal screen UX improvements**, persistent order/patient context, and functional corrections.

---

## 1. Executive Summary

The Medora Laboratory Portal covers all 27 required modules across its 11-item sidebar (`Dashboard`, `Orders & Queue`, `Samples`, `Testing & Results`, `Reports & Catalogue`, `Patients & Care`, `Messages & Alerts`, `Inventory & Billing`, `Consent Management`, `Settings`, `Help & Support`), but internal screen friction slows down daily laboratory work:

1. **Disconnected Order & Patient Context:** Clicking `Collect Sample` from `Orders & Queue` or moving between `Test Processing`, `Result Entry`, and `Result Verification` in `Testing & Results` often forces staff to re-select the same patient or order.
2. **High Click Counts for Routine Actions:** Simple tasks open unnecessary modals (`Assign Tech`, `Record Notes`, post-completion jump modal) or require 4–6 action buttons per table row.
3. **Overloaded Tables & Eager Secondary Info:** Queue tables pack too many stacked lines and buttons per cell, while secondary notes/attachments take full height before needed.
4. **Broken/Incomplete Workflow Gates:** `Test Processing` allows `Complete Test` even when QC is `Not Started`, `Pending Final QC`, or `QC Failed`; `Laboratory Reports` downloads `.html` instead of `.pdf`; `RPM Data` is missing from `Patients & Care → Patient Information`; `Settings` has only 5 of 10 notification toggles and non-functional `Language` translation.

---

## 2. Internal UX Problem Analysis & Proposed Solutions

### 2.1 Unnecessary Navigation Steps & Missing Filter Carry-Over
- **Current Problem:** Users jumping from `Dashboard` or `Orders & Queue` to `Samples` or `Testing & Results` often land on unfiltered screens or Step 1 patient pickers.
- **Proposed Solution:** Preserve the 11-item sidebar and apply automatic URL hash filter & order context carry-over (`?orderId=...&patientId=...&source=...&status=...`) across `Dashboard`, `Orders & Queue`, `Samples`, `Testing & Results`, `Patients & Care`, and `Messages & Alerts`.

### 2.2 Repeated Patient & Order Selection
- **Current Problem:** `Samples → Sample Collection`, `Testing & Results → Result Entry`, `Testing & Results → Result Verification`, and `Patients & Care → Patient Information` each require re-picking a patient/order from scratch when entered without deep-link parameters.
- **Proposed Solution:** Maintain persistent active patient/order context across workflow transitions. Clicking `Collect Sample` in `Orders & Queue` opens the exact patient and order directly in `Samples → Sample Collection` (Step 3); moving across `Test Processing` → `Result Entry` → `Result Verification` carries the selected order automatically.

### 2.3 Lack of Quick Order Inspection vs. Heavy Modals
- **Current Problem:** Inspecting an order's full status opens a static modal (`openOrderDetailsModal`), while simple inline actions (`Assign Tech`, `Record Notes`) also pop modals, and `Complete Test` pops an extra confirmation modal after already showing a toast.
- **Proposed Solution:**
  - Introduce a **Compact Contextual Order Detail Drawer** (Patient identity, Order ID, Current stage, Priority, Assigned staff, Mandatory validations, One primary next-step action, Relevant exception actions, Collapsible supporting info) for quick inspection and simple actions.
  - Keep **dedicated full-width workspaces** for complex tasks (`Testing & Results → Result Entry` and `Result Verification`) with the order pre-selected.
  - Replace unnecessary single-field modals with compact inline/popover controls where safe, while preserving all mandatory validation modals (Reject Reason, Cancel Reason, Critical Read-Back).

### 2.4 Excessive Row Buttons & Overloaded Tables
- **Current Problem:** Table rows in `Lab Orders`, `Test Processing`, and `Result Verification` display 4–6 buttons per cell and multi-line stacked text, crowding `1440×900` screens.
- **Proposed Solution:** Display **one primary next-step button** per row tailored to the logged-in role, move secondary/exception actions (`Reject`, `Cancel`, `Notes`, `History`) into a compact `⋯` contextual menu or the Order Detail Drawer, and keep tables clean and scannable.

### 2.5 Confusing Status & QC Transitions
- **Current Problem:** `Testing & Results → Test Processing` renders both a `Set Bench Status...` dropdown and `Start`/`Pause`/`Complete` buttons, and `completeTest()` auto-sets `QC Passed` if `Not Started` while failing to block `QC Failed` or `Pending Final QC`.
- **Proposed Solution:** Remove the duplicate `Set Bench Status...` dropdown and enforce centralized QC rules: `QC Not Started`, `Pending Final QC`, and `QC Failed` allow draft entry (`QC Failed` requires re-testing) and **hard-block** completion, submission, and publication. Never auto-mark QC as Passed.

### 2.6 Dead-End Screens & Inconsistent Back Navigation
- **Current Problem:** Terminal actions (`Accept Order`, `Approve & Publish`) leave users without a clear next-step prompt or `← Back` link when jumping between modules.
- **Proposed Solution:** Add clear next-step action links in toasts/banners (`Accept → Collect Sample`, `Approve & Publish → Download PDF`) and preserve filter state + contextual `← Back` navigation on cross-module jumps.

### 2.7 Missing / Incomplete Functional Requirements
- **`LAB-P1-011` & `LAB-P1-025` (RPM Data):** Restore RPM vitals and RPM-triggered lab requests inside `Patients & Care → Patient Information` (no new sidebar item), distinguishing `Device-Sourced` vs. `Clinically Verified` readings while enforcing consent.
- **`LAB-P1-012` (Direct PDF & Tabular Trend):** Replace `.html` download with genuine direct `.pdf` download (keeping `Print Report` separate) and add a dedicated tabular Trend Report inside `Reports & Catalogue → Laboratory Reports` (preserving historical reference range snapshots on finalized reports).
- **`LAB-P1-022` (Audit Log):** Keep inside `Settings → Audit Log` (read-only), label `localStorage` + client hash chain honestly as prototype-level, and provide a separate server-side append-only architecture recommendation.
- **`LAB-P1-023` (Settings):** Keep `Settings → Profile Settings` completely unchanged; complete all 10 Notification Preferences (`Critical alerts` locked ON, separate from read status) and implement active multi-language UI translation without altering sidebar structure/icons/menu meanings.
