# Medora Laboratory Portal — Phase 1 Module

> **System Name:** Medora Hospital Management System (HMS) — Laboratory Portal  
> **Scope:** Complete Phase 1 UI/UX Functional Suite (`LAB-P1-001` through `LAB-P1-027`)  
> **Architecture:** Modular Vanilla HTML5 / CSS3 / ES6+ JavaScript SPA (Zero-Build, Static Netlify-Ready)  
> **Design System:** Sibling-consistent with Medora Nurse Portal Monochrome Enterprise Design System + Laboratory Reference Split-Screen Auth/MFA UI

---

## Quick Start

1. Double-click `run-portal.bat`, or run in PowerShell:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File "s:\medora\laboratory-portal\server.ps1"
   ```
2. Open `http://localhost:8081/` in your browser.
3. Select any local demo laboratory role on the left panel and click **Login** (Pathologist & MLS require the displayed 6-digit demo MFA OTP).

---

## Demo Roles (`LAB-P1-001`)

| Role | Name | Username | Demo Password | MFA | Key Privileges |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Pathologist** | Dr. Hannah Sterling, MD | `hannah.sterling` | `LabDir#2026` | Yes (`482910`) | Full digital sign-off (`LAB-P1-009`), authorized order cancel (`LAB-P1-004`) |
| **Medical Lab Scientist (MLS)** | Marcus Chen, MLS | `marcus.chen` | `LabMls#2026` | Yes (`739204`) | Sample management, test processing, result entry, critical escalation |
| **Phlebotomy & Accessioning Tech** | Elena Morales, PBT | `elena.morales` | `LabPhleb#2026` | No | Sample collection, barcode/QR label printing, appointments, work queue |

---

## Module Architecture (10-Module Sidebar Shell Covering All 27 Tasks)

| File | Responsibility | Task IDs |
| :--- | :--- | :--- |
| `js/data.js` | Multi-facility `localStorage` DataStore, consent helpers, critical value evaluator, SHA-256 audit chain | Core Infrastructure |
| `js/auth.js` | Split-screen Login, Role Auto-Fill, Register Staff, Forgot Password, 6-Digit OTP/MFA, Change Password, Logout | `LAB-P1-001` |
| `js/navigation.js` | Hash router, 10-module sidebar controller, live badge counts, `.portal-tabs` renderer | Shell & Routing |
| `js/app.js` | Facility context switcher, `Ctrl+K` global search, notification bell drawer, modals, toasts, Web Audio alarm | Global Shell |
| `js/dashboard.js` | 12-KPI Laboratory Overview Dashboard + Laboratory Profile & Photo Upload | `LAB-P1-002`, `LAB-P1-003` |
| `js/orders-samples.js` | Lab Order Management, Work Queue, Appointments, Sample Collection (SVG Barcode/QR), Sample Management | `LAB-P1-004`, `005`, `006`, `014`, `017` |
| `js/testing-results.js` | Test Processing & QC, Result Entry (Auto-Flag/Delta/Attachments), Digital Verification Sign-Off, Lab Reports & Trends, Test Catalogue | `LAB-P1-007`, `008`, `009`, `012`, `013` |
| `js/safety-clinical.js` | Critical Result Management, Clinical Alerts Queue, Consent-Masked Patient Info, Care Program Lab, RPM Integration, Consent Management | `LAB-P1-010`, `011`, `024`, `025`, `026`, `027` |
| `js/ops-admin.js` | Doctor Chat, Patient Comms, Prioritized Notifications, Inventory Requests, Read-Only Billing, Operational Reports (Chart.js), Immutable SHA-256 Audit Log, Settings | `LAB-P1-015`, `016`, `018`, `019`, `020`, `021`, `022`, `023` |

---

## Mandatory Clinical Safety & Compliance Controls

- **Consent Masking (`LAB-P1-003`, `005`, `011`, `016`, `021`, `026`):** Restricted categories (e.g., Diagnosis, Allergies, Wearable, Direct Contact) are cleanly masked with a lock chip and `Request Access` trigger—never crashing or leaking restricted fields.
- **High-Visibility Critical Safety (`LAB-P1-010`, `027`):** Pulsing crimson alert banner, Web Audio API acoustic chime (with mute toggle), mandatory notification timestamping, and read-back acknowledgment modal (no silent dismissal).
- **RPM Provenance Distinction (`LAB-P1-025`):** Explicitly differentiates `DEVICE-SOURCED (Home IoT)` readings from `CLINICALLY-VERIFIED (In-Facility)` readings.
- **Immutable Audit Ledger (`LAB-P1-022`):** Read-only append-only log with deterministic hash chain verification and zero edit/delete actions.
