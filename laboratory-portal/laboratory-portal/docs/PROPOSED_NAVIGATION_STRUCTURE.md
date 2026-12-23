# Medora Laboratory Portal — Preserved Navigation Structure (11-Item Sidebar)

> **Scope:** Strictly preserves the existing 11-item sidebar, menu names, menu order, icons, width, styling, badges, collapse functionality, global header, and Profile UI/location (`index.html`, `js/navigation.js`).  
> **Goal:** Improve internal UX and cross-module persistent order/patient context **without** restructuring or renaming any sidebar navigation item.

---

## 1. Preserved 11-Item Sidebar Architecture (Unchanged)

| # | Sidebar Menu (Exact) | Existing Internal Tabs / Views (Preserved) | Mapped Requirement IDs | Permitted Roles |
|---:|---|---|---|---|
| 1 | **Dashboard** | `Laboratory Overview` (4 KPIs, `Laboratory Workflow` 6-stage stepper, `Today's Work Queue`, `Attention Required`) | `LAB-P1-003` | All 3 Roles |
| 2 | **Orders & Queue** | `Lab Orders`, `Work Queue`, `Appointments` | `LAB-P1-004`, `LAB-P1-014`, `LAB-P1-017` | All 3 Roles (Cancel Order: Pathologist only) |
| 3 | **Samples** | `Sample Collection`, `Sample Management` | `LAB-P1-005`, `LAB-P1-006` | Phlebotomy Tech, MLS, Pathologist |
| 4 | **Testing & Results** | `Test Processing`, `Result Entry`, `Result Verification` | `LAB-P1-007`, `LAB-P1-008`, `LAB-P1-009` | Phlebotomy (View), MLS (Processing & Entry), Pathologist (All + Sign-Off) |
| 5 | **Reports & Catalogue** | `Laboratory Reports` (+ Tabular Trend Report), `Operational Reports`, `Test Catalogue` | `LAB-P1-012`, `LAB-P1-020`, `LAB-P1-013` | All 3 Roles (Test Catalogue Edit: Pathologist) |
| 6 | **Patients & Care** | `Patient Information` (+ restored RPM Data), `Care Programs` | `LAB-P1-011`, `LAB-P1-025`, `LAB-P1-024` | All 3 Roles (Consent-gated; Care Program updates: MLS & Pathologist) |
| 7 | **Messages & Alerts** | `Doctor Chat`, `Patient Comms`, `Notifications`, `Critical Results`, `Clinical Alerts` | `LAB-P1-015`, `LAB-P1-016`, `LAB-P1-021`, `LAB-P1-010`, `LAB-P1-027` | All 3 Roles (Critical/Alert Ack: MLS & Pathologist) |
| 8 | **Inventory & Billing** | `Inventory Requests`, `Billing Status` | `LAB-P1-018`, `LAB-P1-019` | All 3 Roles submit basic Inventory Requests; `Billing Status` is **strictly read-only** for all roles |
| 9 | **Consent Management** | Standalone Consent Permissions Matrix, Pending Requests, Consent History | `LAB-P1-026` | All 3 Roles |
| 10 | **Settings** | `Profile Settings` (unchanged), `Notification Preferences`, `Language`, `Printers & Reports`, `Change Password`, `Audit Log`, `Logout` | `LAB-P1-002`, `LAB-P1-023`, `LAB-P1-022` | All 3 Roles (`Profile Settings` unchanged; `Audit Log` read-only) |
| 11 | **Help & Support** | SOP Quick Reference, Keyboard Shortcuts (`Ctrl+K`), LIS Helpdesk | *Additional Feature* (non-P1 replacement) | All 3 Roles |

---

## 2. Internal Cross-Module Navigation & Persistent Context Rules

1. **Zero Sidebar or Header Changes:**
   - All 11 sidebar items, their order, icons, badges, collapse toggle, global header, and Profile dropdown/page remain completely unchanged.
2. **Compact Contextual Order Detail Drawer (`App.openOrderDrawer(orderId)`):**
   - Opens from any order row in `Dashboard`, `Orders & Queue`, `Samples`, `Testing & Results`, `Messages & Alerts`, or `Ctrl+K` Global Search for quick inspection and single next-step/exception actions.
   - Displays: Patient identity, Order ID, Current stage, Priority, Assigned staff, Mandatory validations (QC status, consent locks), One primary next-step action, Relevant exception actions, and Collapsible supporting info.
   - Complex tasks (`Result Entry` and `Result Verification`) always open in their **dedicated full-width workspace** inside `Testing & Results` with the order pre-selected.
3. **Persistent Order & Patient Context (`?orderId=...&patientId=...`):**
   - Clicking `Collect Sample` from `Orders & Queue` automatically opens the exact patient and order in `Samples → Sample Collection` (Step 3), without forcing repeated selection.
   - Moving between `Test Processing` → `Result Entry` → `Result Verification` inside `Testing & Results` automatically carries the selected order.
   - Clicking `Request Additional Access` on a consent-masked field can trigger a contextual consent request without losing the user's place, while keeping `Consent Management` in its existing standalone sidebar location.
4. **Automatic Dashboard Filter Deep Links:**
   - Every KPI card, `Laboratory Workflow` stage, and `Attention Required` row on `Dashboard` navigates directly to its existing module (`Orders & Queue`, `Samples`, `Testing & Results`, `Reports & Catalogue`, `Patients & Care`, `Messages & Alerts`, `Consent Management`) with the matching filter automatically applied.
5. **Contextual Back Navigation:**
   - Cross-module jumps preserve prior filter state and provide a clear `← Back` context link when returning.
