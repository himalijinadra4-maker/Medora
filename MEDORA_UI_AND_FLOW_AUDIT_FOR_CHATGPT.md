# MEDORA Hospital Management System — UI, Sidebar, Dashboard, Settings & Workflow Audit

> **Purpose:** Give this file to ChatGPT to generate a precise, prioritized prompt for standardizing **Sidebar, Top Header, Dashboard, and Settings/Profile** across all **21 portals** to match the **Nurse Portal** reference design, and connecting cross-portal workflows.

**Generated:** 2026-12-23T06:37:48.205Z  
**Root Directory:** `S:\medora`  
**Total Portals Audited:** 21 (plus root Nurse Portal copy)  
**Reference Standard (Gold Standard UI):** `nurse-portal`

---

## 1. Nurse Portal Reference Baseline (`nurse-portal`)

- **Sidebar Background:** `#242424`
- **Sidebar Width:** `var(--sidebar-`
- **Top Header Height:** `64px`
- **Primary Button / Accent:** `#1D211F`
- **Workspace Background:** `#FFFFFF`
- **Font Family:** `inherit`
- **Icons:** Lucide (`lucide-icons`)
- **Sidebar Menu Count:** 11 items
- **Settings Pattern:** `settings-v2` (left nav + right panel with Profile, Security, Password, Preferences, Availability)
- **Header Elements:** Collapse Toggle, Breadcrumb/Page Title, Hospital Badge, Online Status Pill, Notification Bell, Profile Pill & Dropdown

---

## 2. Visual & Shell Comparison Table (All 21 Portals vs Nurse Portal)

| Portal | Sidebar BG | Width | Header H | Primary | Body BG | Font | Nav # | Shared CSS | Settings v2 | Profile | Lucide | Facility Switcher |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `chw-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | JetBrains Mono | 13 | NO | YES | YES | YES | NO |
| `core-platform-engines` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | inherit | 6 | NO | YES | NO | YES | YES (note) |
| `department-lead-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | inherit | 7 | NO | YES | NO | YES | NO |
| `executive-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `var(--app-bg)` | inherit | 6 | NO | YES | NO | YES | NO |
| `hr-payroll-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `var(--app-bg)` | inherit | 15 | NO | YES | NO | YES | NO |
| `identity-steward` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | inherit | 9 | NO | YES | NO | YES | NO |
| `insurance` | `unknown` | `unknown` | `unknown` | `unknown` | `unknown` | inherit | 10 | YES | YES | YES | YES | NO |
| `laboratory-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `var(--app-bg)` | inherit | 11 | NO | YES | YES | YES | YES (note) |
| `medical-director-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `var(--app-bg)` | inherit | 12 | NO | YES | NO | YES | NO |
| `medora-ahp-portal` | `#1F1F1F` | `unknown` | `unknown` | `#262626 !important` | `#FAFCFD` | ui-monospace | 0 | NO | NO | YES | NO | YES (note) |
| `medora-billing-portal` | `#272A28` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | inherit | 0 | NO | NO | NO | NO | NO |
| `medora-compliance-quality-portal` | `var(--facility-sidebar)` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | ui-monospace | 0 | NO | NO | NO | NO | YES (note) |
| `medora-doctor-portal` | `linear-gradient(180deg, #082` | `unknown` | `unknown` | `var(--primary-btn)` | `#FFFFFF` | inherit | 0 | NO | NO | NO | YES | NO |
| `medora-facility-admin-portal` | `#262626` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | Inter | 0 | NO | NO | YES | YES | YES (note) |
| `medora-imaging-portal` | `#272A28` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | inherit | 0 | NO | NO | YES | NO | NO |
| `medora-platform-support-portal` | `#222222` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | inherit | 0 | NO | NO | NO | NO | YES (note) |
| `MEDORA-Radiologist-Portal` | `#272A28` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | inherit | 0 | NO | NO | YES | NO | NO |
| `medora-reception-portal` | `#262626` | `unknown` | `unknown` | `var(--primary-btn)` | `var(--app-bg)` | Inter | 0 | NO | NO | YES | YES | YES (note) |
| `nurse-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | inherit | 11 | NO | YES | YES | YES | YES (note) |
| `nurse-portal-live` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | inherit | 11 | NO | YES | YES | YES | YES (note) |
| `procurement-portal` | `#242424` | `var(--sidebar-` | `64px` | `#1D211F` | `#FFFFFF` | inherit | 7 | NO | YES | YES | YES | YES (note) |

---

## 3. Header & Dashboard Consistency Matrix

| Portal | Sidebar | Collapse | Search | Notif Bell | Profile Pill | Online Status | Hospital Badge | Dashboard KPI/v2 | Charts | Settings Page |
|---|---|---|---|---|---|---|---|---|---|---|
| `chw-portal` | YES | YES | YES | YES | YES | NO | YES | YES | NO | YES |
| `core-platform-engines` | YES | YES | YES | YES | YES | YES | YES | YES | NO | YES |
| `department-lead-portal` | YES | YES | YES | YES | YES | YES | YES | YES | NO | YES |
| `executive-portal` | YES | YES | YES | YES | YES | NO | NO | YES | YES | YES |
| `hr-payroll-portal` | YES | YES | YES | YES | YES | YES | YES | YES | NO | YES |
| `identity-steward` | YES | YES | YES | YES | YES | YES | YES | YES | NO | YES |
| `insurance` | YES | YES | YES | YES | YES | YES | YES | YES | YES | YES |
| `laboratory-portal` | YES | YES | YES | YES | YES | NO | YES | YES | YES | YES |
| `medical-director-portal` | YES | YES | YES | YES | YES | NO | YES | YES | NO | YES |
| `medora-ahp-portal` | NO | NO | YES | YES | NO | NO | NO | YES | NO | YES |
| `medora-billing-portal` | NO | NO | YES | YES | NO | YES | NO | YES | NO | YES |
| `medora-compliance-quality-portal` | NO | NO | YES | YES | NO | NO | NO | YES | NO | YES |
| `medora-doctor-portal` | NO | NO | YES | YES | NO | YES | NO | YES | NO | YES |
| `medora-facility-admin-portal` | NO | NO | YES | YES | NO | YES | NO | YES | NO | YES |
| `medora-imaging-portal` | NO | NO | YES | YES | NO | YES | NO | YES | NO | YES |
| `medora-platform-support-portal` | NO | NO | YES | YES | NO | YES | NO | YES | NO | YES |
| `MEDORA-Radiologist-Portal` | NO | NO | YES | YES | NO | NO | NO | YES | NO | YES |
| `medora-reception-portal` | NO | NO | YES | YES | NO | YES | NO | YES | NO | YES |
| `nurse-portal` | YES | YES | YES | YES | YES | YES | YES | YES | YES | YES |
| `nurse-portal-live` | YES | YES | YES | YES | YES | YES | YES | YES | YES | YES |
| `procurement-portal` | YES | YES | YES | YES | YES | YES | YES | YES | NO | YES |

---

## 4. Workflow & Data Connectivity Matrix

| Portal | HTML | JS | Auth/Login | Logout | LocalStorage Keys | Shared Lab Flow | Core Engines | fetch() API | Status |
|---|---|---|---|---|---|---|---|---|---|
| `chw-portal` | 1 | 17 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `core-platform-engines` | 1 | 31 | YES | YES | 1 | NO | YES | NO | Uses Core Engines |
| `department-lead-portal` | 1 | 13 | YES | YES | 2 | NO | NO | NO | Isolated LocalStorage |
| `executive-portal` | 1 | 10 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `hr-payroll-portal` | 1 | 13 | YES | YES | 1 | NO | NO | NO | Isolated LocalStorage |
| `identity-steward` | 1 | 3 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `insurance` | 2 | 45 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `laboratory-portal` | 1 | 14 | YES | YES | 1 | YES | NO | YES | Connected (Lab) |
| `medical-director-portal` | 1 | 12 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `medora-ahp-portal` | 1 | 19 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `medora-billing-portal` | 1 | 24 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `medora-compliance-quality-portal` | 1 | 18 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `medora-doctor-portal` | 1 | 24 | YES | YES | 2 | NO | NO | NO | Isolated LocalStorage |
| `medora-facility-admin-portal` | 1 | 25 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `medora-imaging-portal` | 1 | 21 | YES | YES | 1 | NO | NO | NO | Isolated LocalStorage |
| `medora-platform-support-portal` | 1 | 17 | YES | YES | 1 | NO | NO | NO | Isolated LocalStorage |
| `MEDORA-Radiologist-Portal` | 1 | 7 | YES | YES | 0 | NO | NO | NO | Static/In-Memory |
| `medora-reception-portal` | 1 | 45 | YES | YES | 1 | NO | NO | NO | Isolated LocalStorage |
| `nurse-portal` | 1 | 12 | YES | YES | 4 | YES | NO | YES | Connected (Lab) |
| `nurse-portal-live` | 1 | 12 | YES | YES | 4 | YES | NO | YES | Connected (Lab) |
| `procurement-portal` | 1 | 13 | YES | YES | 1 | NO | YES | NO | Uses Core Engines |

---

## 5. Specific Mismatches Found (Actionable Notes for ChatGPT Prompt)

### A. Missing Nurse-Style `settings-v2` Settings Page (9 portals)
These portals do **not** use the Nurse Portal `settings-v2` layout (two-column card with avatar banner, left vertical preferences nav, Profile / Security / Password / Notifications / Appearance tabs):
- `medora-ahp-portal`
- `medora-billing-portal`
- `medora-compliance-quality-portal`
- `medora-doctor-portal`
- `medora-facility-admin-portal`
- `medora-imaging-portal`
- `medora-platform-support-portal`
- `MEDORA-Radiologist-Portal`
- `medora-reception-portal`

### B. Sidebar Color / Width / Header Height Mismatches (10 portals differ in Sidebar BG)
- `insurance`: sidebar BG = `unknown`, width = `unknown`, header = `unknown`, primary = `unknown` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-ahp-portal`: sidebar BG = `#1F1F1F`, width = `unknown`, header = `unknown`, primary = `#262626 !important` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-billing-portal`: sidebar BG = `#272A28`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-compliance-quality-portal`: sidebar BG = `var(--facility-sidebar)`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-doctor-portal`: sidebar BG = `linear-gradient(180deg, #082`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-facility-admin-portal`: sidebar BG = `#262626`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-imaging-portal`: sidebar BG = `#272A28`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-platform-support-portal`: sidebar BG = `#222222`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `MEDORA-Radiologist-Portal`: sidebar BG = `#272A28`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)
- `medora-reception-portal`: sidebar BG = `#262626`, width = `unknown`, header = `unknown`, primary = `var(--primary-btn)` (Nurse Portal: BG `#242424`, width `var(--sidebar-`, header `64px`, primary `#1D211F`)

### C. Top Header Element Mismatches (13 portals missing standard Nurse Portal header items)
- `chw-portal`: missing Online Status Pill
- `executive-portal`: missing Online Status Pill
- `laboratory-portal`: missing Online Status Pill
- `medical-director-portal`: missing Online Status Pill
- `medora-ahp-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown, Online Status Pill
- `medora-billing-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown
- `medora-compliance-quality-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown, Online Status Pill
- `medora-doctor-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown
- `medora-facility-admin-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown
- `medora-imaging-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown
- `medora-platform-support-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown
- `MEDORA-Radiologist-Portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown, Online Status Pill
- `medora-reception-portal`: missing Sidebar Collapse Toggle, Profile Pill/Dropdown

### D. Multi-Facility / Context Switcher Present (10 portals — review for single-hospital requirement)
- `core-platform-engines`
- `laboratory-portal`
- `medora-ahp-portal`
- `medora-compliance-quality-portal`
- `medora-facility-admin-portal`
- `medora-platform-support-portal`
- `medora-reception-portal`
- `nurse-portal`
- `nurse-portal-live`
- `procurement-portal`

### E. Icon Library Mismatch (6 portals do not use Lucide icons)
- `medora-ahp-portal`
- `medora-billing-portal`
- `medora-compliance-quality-portal`
- `medora-imaging-portal`
- `medora-platform-support-portal`
- `MEDORA-Radiologist-Portal`

### F. Isolated Portal Data Stores (16 portals have NO shared cross-portal bridge)
Only `nurse-portal`, `nurse-portal-live`, and `laboratory-portal` share `medora_shared_lab_orders_v1` (`SCHEMA_VERSION: 4`). All other portals currently operate on independent `localStorage` keys or in-memory mock data:
- `chw-portal` (0 localStorage keys)
- `department-lead-portal` (2 localStorage keys: `medora_dl_online_status`, `medora_published_staff_tasks_v1`)
- `executive-portal` (0 localStorage keys)
- `hr-payroll-portal` (1 localStorage keys: `medora_hr_online_status`)
- `identity-steward` (0 localStorage keys)
- `insurance` (0 localStorage keys)
- `medical-director-portal` (0 localStorage keys)
- `medora-ahp-portal` (0 localStorage keys)
- `medora-billing-portal` (0 localStorage keys)
- `medora-compliance-quality-portal` (0 localStorage keys)
- `medora-doctor-portal` (2 localStorage keys: `medora_reception_store_v6`, `medora_doctor_online_status`)
- `medora-facility-admin-portal` (0 localStorage keys)
- `medora-imaging-portal` (1 localStorage keys: `medora_imaging_portal_state_v2`)
- `medora-platform-support-portal` (1 localStorage keys: `medora_psup_remember_id`)
- `MEDORA-Radiologist-Portal` (0 localStorage keys)
- `medora-reception-portal` (1 localStorage keys: `medora_auth_session`)

### G. Missing / Duplicate Portals in `S:\medora`
- **Missing entirely (not in local or GitHub):** Patient Portal, Pharmacy Portal, Master Admin (separate from Facility Admin).
- **Duplicate Nurse Portal copies (3 copies):** `S:\medora\` (root), `S:\medora\nurse-portal\`, and `S:\medora\nurse-portal-live\` (all now synced to `shared-lab-flow.js` `SCHEMA_VERSION: 4`).
- **Insurance Portal (`insurance/`):** Login (`index.html`) + restored `dashboard.html` now load all 43 module JS files; needs visual alignment to Nurse Portal `settings-v2` and header/sidebar polish.

---

## 6. Already Verified Healthy (Do Not Break)

- All **22 entry points** (21 portal folders + root) pass `node --check` with **0 JS syntax errors**.
- **0 missing `<script>`, `<link>`, or local `<a href>` references.**
- **0 missing `.html` redirect targets.**
- **0 unloaded JS files.**
- **0 missing inline/template event handlers.**
- **0 top-level global function collisions** across the 8 GitHub team portals.
- GitHub backup snapshot of all 21 portals is safely preserved at `himalijinadra4-maker/Medora/backup/` (`e78062f`).

---

## 7. Instructions You Can Give ChatGPT

Paste this prompt into ChatGPT along with this file:

```text
Using this MEDORA_UI_AND_FLOW_AUDIT_FOR_CHATGPT.md report, write a step-by-step
engineering prompt for my coding agent (Antigravity) to:
1. Standardize the Sidebar, Top Header, Dashboard layout, and Settings/Profile page
   across all mismatched Medora portals so they match the Nurse Portal (nurse-portal)
   design system and settings-v2 layout strictly.
2. Keep all existing portal business logic, data, authentication, and permissions intact.
3. Remove/hide unnecessary multi-facility switchers where single-hospital UI is required.
4. Design and wire a lightweight shared localStorage demo bridge (using consistent IDs)
   between key connected portals (Reception -> Doctor -> Nurse -> Lab -> Imaging ->
   Radiologist -> Billing -> Insurance) without clearing existing user data.
5. Verify every edit with syntax checks and reference validation, skipping Playwright/screenshots.
```