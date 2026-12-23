# Core Platform Engines — Medora Ecosystem

Standalone portal reusing the exact Nurse Portal design system (`css/` copied verbatim).

## Final Sidebar Structure
1. Dashboard (4 clickable KPI cards, critical alert banner, stale data warning, offline safe-state notice)
2. Professionals (`CORE-P1-004`)
3. Consent & Privacy (`CORE-P1-003`)
4. Data Management (`CORE-P1-016`)
5. Settings (includes `Platform Preferences` & `CORE-P1-006` Audit Log)
6. Help & Support (includes shared `CORE-P1-017` Support Tickets)

## All 18 Shared Platform Engines (`js/engine/`)
- `CORE-P1-001` — FHIR R4 Internal Data Model (`fhir-schema.js`, `mock-data-provider.js`, `sync-engine.js`, `clinical-data-service.js`)
- `CORE-P1-002` — Context Engine (`context-engine.js`, navbar)
- `CORE-P1-003` — Consent & Privacy Engine (`consent-engine.js`)
- `CORE-P1-004` — Professional Identity & Permissions (`identity-permissions-engine.js`)
- `CORE-P1-005` — Patient Identity & Deduplication (`deduplication-engine.js`)
- `CORE-P1-006` — Audit & Compliance Engine (`audit-engine.js`)
- `CORE-P1-007` — Escalation & Alert Engine (`escalation-engine.js`)
- `CORE-P1-008` — Task & Workflow Engine (`task-workflow-engine.js`)
- `CORE-P1-009` — Billing & Revenue Engine (`billing-revenue-engine.js`)
- `CORE-P1-010` — SaMD Core regulated clinical logic (`samd-core.js`)
- `CORE-P1-011` — Offline & Resilience Layer (`offline-resilience-engine.js`)
- `CORE-P1-012` — Anonymized AI & Aggregation Layer (`ai-aggregation-engine.js`, infrastructure only)
- `CORE-P1-013` — Referral Framework (`referral-engine.js`)
- `CORE-P1-014` — Multi-Tenant Data Isolation (`tenant-isolation-engine.js`, infrastructure only)
- `CORE-P1-015` — API Authentication — OAuth 2.0 (`oauth-api-engine.js`, infrastructure only)
- `CORE-P1-016` — Data Warehouse Management (`data-warehouse-engine.js`)
- `CORE-P1-017` — Shared Platform Services (`shared-platform-services.js`)
- `CORE-P1-018` — Shared Inventory Forecasting & Replenishment Engine (`inventory-forecasting-engine.js`)

## Demo Notice
Client-side mock simulation only (`localStorage`/`sessionStorage`). Does not claim production security, backend enforcement, or regulatory compliance.

## Local Run
Run `run-portal.bat` or `powershell -ExecutionPolicy Bypass -File server.ps1` (default port `8090`).
